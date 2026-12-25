// Account sync end to end without the internet: node practice/tools/cloud_test.mjs
// Runs the real practice-core.js + cloud.js as two "devices" against a small in-memory copy of the Supabase tables
// (per-user rows, primary keys, only the granted actions) and checks what each device and the account hold.
import fs from "node:fs"; import vm from "node:vm"; import assert from "node:assert";
const read = f => fs.readFileSync(new URL("../assets/" + f, import.meta.url), "utf8");
const CORE = read("practice-core.js"), CLOUD = read("cloud.js");
const PK = { practice_attempts: "id", practice_bookmarks: "question_id", practice_profile: "user_id" };
const db = { practice_attempts: [], practice_bookmarks: [], practice_profile: [] }, log = [];
let down = false;

async function server(url, opt = {}) {
  if (down) throw new Error("offline");
  const u = new URL(url), h = opt.headers || {}, m = opt.method || "GET", user = (h.Authorization || "").replace("Bearer token-", "");
  const res = (status, body, range) => ({ ok: status < 300, status, text: async () => body == null ? "" : JSON.stringify(body), headers: { get: k => k === "content-range" ? range || null : null } });
  if (u.pathname.startsWith("/auth/")) return res(204);
  const t = u.pathname.replace("/rest/v1/", ""); assert.ok(db[t], "unknown table " + t); assert.ok(user, "request without a user");
  log.push(m + " " + t);
  const mine = r => r.user_id === user, filter = r => [...u.searchParams].every(([k, v]) => {
    if (["select", "order", "limit", "offset", "on_conflict"].includes(k)) return true;
    if (v.startsWith("eq.")) return String(r[k]) === v.slice(3);
    if (v.startsWith("in.(")) return JSON.parse("[" + v.slice(4, -1) + "]").includes(r[k]);
    throw new Error("filter " + v);
  });
  if (m === "GET") {
    const off = +(u.searchParams.get("offset") || 0), all = db[t].filter(r => mine(r) && filter(r));
    const cols = u.searchParams.get("select").split(",").map(c => c.split(":")).map(c => [c[0], c[1] || c[0]]);
    return res(200, all.slice(off, off + 1000).map(r => Object.fromEntries(cols.map(([a, b]) => [a, r[b] ?? null]))), `0-${all.length}/${all.length}`);
  }
  if (m === "DELETE") { db[t] = db[t].filter(r => !(mine(r) && filter(r))); return res(204); }
  for (const row of [].concat(JSON.parse(opt.body))) {
    const full = { ...row, user_id: user }, i = db[t].findIndex(r => mine(r) && r[PK[t]] === full[PK[t]]);
    if (i < 0) db[t].push(full);
    else if (h.Prefer.includes("merge-duplicates")) { assert.strictEqual(t, "practice_profile", "only the profile may be updated"); db[t][i] = { ...db[t][i], ...full }; }
  }
  return res(201);
}
function device(user, store = {}) {
  const ls = { getItem: k => k in store ? store[k] : null, setItem: (k, v) => { store[k] = String(v); }, removeItem: k => { delete store[k]; } };
  const load = () => {
    const w = { localStorage: ls, fetch: server, console, URLSearchParams, TextEncoder, crypto: globalThis.crypto, btoa, setTimeout: f => { w.later = f; return 1; }, clearTimeout() {}, navigator: {}, confirm: () => true,
      location: { search: "", hash: "", pathname: "/", origin: "http://x", reload() { w.reloaded = true; } }, document: { body: { getAttribute: () => "test" }, getElementById: () => null } };
    w.window = w.self = w; vm.createContext(w); vm.runInContext(CORE, w); vm.runInContext(CLOUD, w); return w;
  };
  const d = { store, set(k, v) { ls.setItem("lv-practice-" + k, JSON.stringify(v)); }, get(k) { return JSON.parse(ls.getItem("lv-practice-" + k) || "null"); },
    async open() { d.w = load(); await settle(); return d.w.LVPCore; }, async change() { d.w.later(); await settle(); } };
  if (user) d.set("auth", { access: "token-" + user, refresh: "r", expires: Date.now() + 1e9, user: { id: user, email: user + "@x" } });
  return d;
}
const settle = async () => { for (let i = 0; i < 200; i++) await new Promise(r => setImmediate(r)); };
const attempt = (id, state, a) => ({ id, key: "set:os/x/1", title: "T", mode: "practice", started: "2026-12-25T08:00:00.000Z", finished: "2026-12-25T08:05:00.000Z", total: 1, max: 1, right: state === "right" ? 1 : 0, wrong: state === "wrong" ? 1 : 0, skipped: 0, timeUsed: 42, peeked: 0,
  items: [{ id: "q-" + id, s: "os", t: "x", state, got: 1, time: 42, a }] });
let n = 0; const ok = m => { n++; console.log("ok ", m); };

const out = device(null); let C = await out.open(); C.saveAttempt(attempt("a0", "right", 1));
if (out.w.later) await out.change();
assert.strictEqual(log.length, 0); ok("signed out: nothing is sent");

const A = device("ann"); C = await A.open();
C.saveAttempt(attempt("a1", "wrong", [0, 2])); C.toggleBookmark({ id: "q9", subject: "os", topic: "x" }); C.saveProfile({ exam: "net", goal: 20 });
C.saveResume("set:os/x/2", { key: "set:os/x/2", title: "T", url: "?mode=set", states: ["right", null], answers: [1, null], refs: [{ id: "q1", s: "os", t: "x" }, { id: "q2", s: "os", t: "x" }] });
await A.change();
assert.deepStrictEqual([db.practice_attempts.length, db.practice_bookmarks.length, db.practice_profile.length], [1, 1, 1]);
assert.deepStrictEqual(db.practice_attempts[0].items[0].a, [0, 2]); assert.strictEqual(db.practice_attempts[0].items[0].time, 42); assert.strictEqual(db.practice_profile[0].exam, "net");
ok("signed in: attempt with answer and time, bookmark, exam, goal and unfinished set are stored");

const B = device("ann"); C = await B.open();
assert.deepStrictEqual(B.get("attempts")[0].items, A.get("attempts")[0].items); assert.strictEqual(C.wrongIds()[0].id, "q-a1"); assert.ok(C.isBookmarked("q9"));
assert.strictEqual(C.profile().goal, 20); assert.strictEqual(C.resumeOf("set:os/x/2").answers[0], 1); ok("second device gets all of it, and the mistakes list is rebuilt");

log.length = 0; await B.open(); assert.strictEqual(log.length, 0); ok("nothing new: opening another page sends no request");

C.endResume("set:os/x/2"); C = await B.open(); A.set("synced-at", 0); const CA = await A.open();
assert.strictEqual(CA.resumeOf("set:os/x/2"), null); ok("a set finished on one device does not come back on the other");

down = true; CA.saveAttempt(attempt("a2", "right", 3)); await A.change(); assert.strictEqual(A.get("attempts").length, 2); down = false;
await A.open(); assert.strictEqual(db.practice_attempts.length, 2); ok("offline answer is kept here and sent at the next page");

const Z = device("bob"); C = await Z.open(); assert.strictEqual(Z.get("attempts"), null); assert.strictEqual(C.profile().exam, "gate"); ok("another user sees none of it");

// Ann's sign-in ran out with an unsent answer; Bob signs in on the same browser, later Ann comes back
A.set("synced-at", 0); let S = await A.open(); down = true; S.saveAttempt(attempt("a3", "wrong", 0)); await A.change(); down = false;
A.set("auth", { access: "token-bob", refresh: "r", expires: Date.now() + 1e9, user: { id: "bob", email: "b@x" } }); await A.open();
assert.ok(!db.practice_attempts.some(r => r.user_id === "bob")); assert.strictEqual((A.get("attempts") || []).length, 0);
A.set("auth", { access: "token-ann", refresh: "r", expires: Date.now() + 1e9, user: { id: "ann", email: "a@x" } }); await A.open();
assert.ok(db.practice_attempts.some(r => r.user_id === "ann" && r.id === "a3")); assert.strictEqual(A.get("attempts").length, 3); ok("two people on one browser: nothing is mixed, and an unsent answer waits for its owner");

const CA2 = await A.open(); CA2.clearAll(); await A.open();
assert.strictEqual(db.practice_attempts.length + db.practice_bookmarks.length, 0); assert.ok(!db.practice_profile.some(r => r.user_id === "ann" && Object.keys(r.resume).length));
B.set("synced-at", 0); await B.open(); assert.strictEqual(B.get("attempts").length, 0); ok("clear all: gone from the account and from the other device");
console.log(n + " sync checks passed");
