// Browser check of the UGC NET / bank SO IT / ISRO sets: node practice/tools/extra_check.mjs [outdir] [--all]
// Headless Chrome, own file server on :4192 (browsers block 4190). For each exam, solves sample sets in practice mode and one as a timed test (3 right, 2 wrong, rest
// not answered) and compares the marks with a hand calculation from the paper's own marking; then opens sets in 4 tabs at 375 px dark and
// checks that every question draws without sideways overflow. Without --all: 40 sets; --all: every set.
import { spawn } from "node:child_process";
import fs from "node:fs";
import http from "node:http";
const args = process.argv.slice(2), SITE = new URL("../..", import.meta.url).pathname, OUT = args.find(a => !a.startsWith("--")) || "/private/tmp/lvp-extra-check", PORT = 4192, DBG = 9340, U = `http://localhost:${PORT}/practice/`;
fs.mkdirSync(OUT, { recursive: true });
const sleep = t => new Promise(r => setTimeout(r, t)), errs = [];
let bad = 0; const ok = (c, m) => { if (!c) bad++; console.log((c ? "ok   " : "FAIL ") + m); };
const prof = fs.mkdtempSync(`${OUT}/prof-`);
// own small file server: serve.py answers one connection at a time and refuses some of Chrome's parallel ones
const MIME = { html: "text/html", js: "text/javascript", css: "text/css", json: "application/json", jpg: "image/jpeg" };
const srv = http.createServer((q, r) => { let f = decodeURIComponent(new URL(q.url, "http://x").pathname); if (f.endsWith("/")) f += "index.html";
  fs.readFile(SITE + f, (e, b) => { r.writeHead(e ? 404 : 200, { "Content-Type": (MIME[f.split(".").pop()] || "text/plain") + "; charset=utf-8", "Cache-Control": "no-store" }); r.end(b || ""); }); }).listen(PORT);
const chrome = spawn("/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", ["--headless=new", "--disable-gpu", "--no-first-run", `--remote-debugging-port=${DBG}`, `--user-data-dir=${prof}`, "about:blank"], { stdio: "ignore" });
function stop() { chrome.kill("SIGKILL"); srv.close(); srv.closeAllConnections(); }
const guard = setTimeout(() => { console.log("FAIL gave up after 90 s"); stop(); process.exit(1); }, 90000);
process.on("SIGINT", () => { stop(); process.exit(1); }); process.on("SIGTERM", () => { stop(); process.exit(1); });
async function tab() {
  let t; for (let i = 0; i < 100 && !t; i++) { try { await fetch(U); t = await (await fetch(`http://127.0.0.1:${DBG}/json/new?about:blank`, { method: "PUT" })).json(); } catch { await sleep(100); } }
  const ws = new WebSocket(t.webSocketDebuggerUrl), P = {}; let n = 0; await new Promise(r => ws.onopen = r);
  const c = (method, params = {}) => new Promise(r => { P[++n] = r; ws.send(JSON.stringify({ id: n, method, params })); });
  ws.onmessage = e => { const m = JSON.parse(e.data); if (m.id) P[m.id](m.result || m.error);
    if (m.method === "Runtime.exceptionThrown") errs.push(m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text);
    if (m.method === "Runtime.consoleAPICalled" && m.params.type === "error") errs.push(m.params.args.map(a => a.value || a.description).join(" "));
    if (m.method === "Log.entryAdded" && m.params.entry.level === "error" && !/favicon/.test(m.params.entry.url)) errs.push(m.params.entry.text + " " + m.params.entry.url); };
  for (const d of ["Runtime", "Log", "Page"]) await c(d + ".enable");
  const ev = async x => { const r = await c("Runtime.evaluate", { expression: x, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description); return r.result.value; };
  const until = async (x, what) => { for (let i = 0; i < 200; i++) { try { if (await ev(`!!(${x})`)) return; } catch { /* page is changing */ } await sleep(40); } throw new Error("waited 8 s for " + (what || x) + "; page shows: " + String(await ev("document.body.innerText")).slice(0, 200).replace(/\n+/g, " | ")); };
  return { c, ev, until,
    size: (w, h) => c("Emulation.setDeviceMetricsOverride", { width: w, height: h, deviceScaleFactor: 1, mobile: w < 700 }),
    go: async (u, ready) => { await ev("window.__old=1"); await c("Page.navigate", { url: U + u }); await until(`!window.__old && document.readyState==='complete' && (${ready || "window.LV"})`, u); },
    click: s => ev(`(()=>{const x=document.querySelector(${JSON.stringify(s)});if(!x||x.disabled)throw new Error("cannot click "+${JSON.stringify(s)});x.click()})()`),
    key: async k => { const p = k === "Enter" ? { key: "Enter", code: "Enter", windowsVirtualKeyCode: 13, text: "\r" } : { key: k, text: k }; await c("Input.dispatchKeyEvent", { type: "keyDown", ...p }); await c("Input.dispatchKeyEvent", { type: "keyUp", ...p }); },
    text: s => ev(`(document.querySelector(${JSON.stringify(s)})||{innerText:""}).innerText`),
    shot: async f => fs.writeFileSync(`${OUT}/${f}.png`, Buffer.from((await c("Page.captureScreenshot", { format: "png" })).data, "base64")) };
}
/* the answer to give: right or wrong, for any question type */
const pick = (q, right) => q.type === "NAT" ? String(right ? (q.nat[0] + q.nat[q.nat.length - 1]) / 2 : Math.max(...q.nat) + 1000)
  : q.type === "MSQ" ? (right ? q.answer : [q.options.findIndex((o, k) => !q.answer.includes(k))].filter(k => k >= 0).concat(q.answer.length === q.options.length ? [0] : [])) : right ? q.answer : (q.answer + 1) % q.options.length;
const give = (T, v) => T.ev(`(()=>{const v=${JSON.stringify(v)};if(typeof v==="string"){const i=document.querySelector("#ans .nat input");i.value=v;i.dispatchEvent(new Event("input"))}else [].concat(v).forEach(k=>document.querySelectorAll("#ans .opts input")[k].click())})()`);
const read = p => JSON.parse(fs.readFileSync(SITE + "practice/" + p)), shown = s => parseFloat(s.replace("−", "-")), round = x => Math.round(x * 100) / 100;
const cut = l => { const o = []; for (let i = 0; i < l.length; i += 10) o.push(l.slice(i, i + 10)); if (o.length > 1 && o[o.length - 1].length < 5) { const x = o.pop(); o[o.length - 1] = o[o.length - 1].concat(x); } return o; };
const ALL = read("topics.json").subjects.flatMap(s => s.topics.flatMap(t => (t.extra || []).flatMap(x => cut(read(`extra/data/${s.id}/${t.topic}.json`).filter(q => q.group === x.id)).map((qs, i) => ({ s: s.id, t: t.topic, g: x.id, n: i + 1, qs, sets: x.sets })))));
const url = (x, more = "") => `test.html?mode=set&s=${x.s}&t=${x.t}&n=${x.g}-${x.n}${more}`;
try {
  ok(ALL.length === read("topics.json").subjects.flatMap(s => s.topics.flatMap(t => t.extra || [])).reduce((a, x) => a + x.sets, 0), `${ALL.length} sets listed in topics.json, same as cutting the data`);
  const T = await tab(); await T.size(1100, 1000); let n = 0;
  await T.go("stats.html", `window.LVPCore`); await T.ev(`LVPCore.put("view","one")`);
  for (const g of ["net", "bank", "isro"]) {
    const full = ALL.filter(x => x.g === g && x.qs.length >= 8);
    for (const [x, timed] of [[full[0], false], [full[Math.floor(full.length / 2)], false], [full[full.length - 1], true]]) {
      let want = 0; n++;
      await T.go(url(x, timed ? "&style=exam" : ""), timed ? `document.querySelector("#start")` : `document.querySelector("#check")`);
      if (timed) { await T.click("#start"); await T.until(`document.querySelector("#next")`); }
      for (let i = 0; i < (timed ? 5 : x.qs.length); i++) {
        const q = x.qs[i]; if (i < 5) { await give(T, pick(q, i < 3)); want += i < 3 ? (q.marks === 2 ? 2 : 1) : -q.neg; }
        if (timed) await T.click("#next"); else { if (i < 5) await T.click("#check"); await T.click("#on"); }
      }
      if (timed) { await T.click("#submit"); await T.until(`document.querySelector("dialog[open]")`); await T.click("dialog .btn-ink"); }
      else if (x.qs.length > 5) { await T.until(`document.querySelector("dialog[open]")`); await T.click('dialog [data-i="1"]'); }
      await T.until(`document.querySelector(".finish .big")`);
      const a = await T.ev(`JSON.parse(localStorage.getItem("lv-practice-attempts")).pop()`), marks = shown(timed ? await T.text(".finish .big") : (await T.text(".facts dd")));
      ok(Math.abs(marks - round(want)) < .006 && a.total === round(want) && a.right === 3 && a.wrong === 2 && a.items.map(i => i.id).join() === x.qs.map(q => q.id).join() && a.key === `set:${x.s}/${x.t}/${g}-${x.n}`,
        `${g} ${x.s}/${x.t} set ${x.n}${timed ? " timed" : ""}: ${marks} marks, by hand ${round(want)} (−${round(x.qs[0].neg)} each wrong)`);
    }
  }
  ok(await T.ev(`LVPCore.wrongIds().length`) === n * 2, `${n * 2} wrong answers wait in Fix your mistakes`);
  await T.go("test.html?mode=wrong", `document.querySelector("#check")`); ok(await T.ev(`document.querySelectorAll("#prog .bub").length`) === 10, "mistakes from other exams load, 10 at a time");

  // every question of a set in one page: the review of an attempt draws them all
  const step = Math.max(1, Math.floor(ALL.length / 40)), list = args.includes("--all") ? ALL : ALL.filter((x, i) => i % step === 0).slice(0, 40);
  const queue = list.slice(), idOf = x => `${x.s}-${x.t}-${x.g}-${x.n}`; let wide = 0, seen = 0;
  const atts = list.map(x => ({ id: idOf(x), key: "k", title: idOf(x), finished: new Date().toISOString(), total: 0, max: 1, right: 0, wrong: 0, skipped: x.qs.length, items: x.qs.map(q => ({ id: q.id, s: x.s, t: x.t, state: "skip", got: 0 })) }));
  await T.ev(`localStorage.setItem("lv-practice-attempts", ${JSON.stringify(JSON.stringify(atts))}); localStorage.setItem("mls-theme","dark")`); // once, before the tabs open
  await Promise.all([0, 1, 2, 3].map(async () => {
    const V = await tab(); await V.size(375, 812);
    for (let x; (x = queue.shift());) {
      const id = idOf(x);
      await V.go("test.html?mode=review&id=" + encodeURIComponent(id), `document.querySelector(".sols li, .intro")`);
      const r = await V.ev(`[document.querySelectorAll(".sols > li").length, document.documentElement.scrollWidth]`); seen++;
      if (r[0] !== x.qs.length || r[1] > 375) { wide++; console.log("     " + id, "shows", r[0], "of", x.qs.length, "questions,", r[1], "px"); }
    }
  }));
  ok(!wide, `${seen} sets at 375 px dark: all questions shown, no sideways overflow`);
} catch (e) { ok(false, "stopped: " + e.message); }
finally { ok(!errs.length, "console clean" + (errs.length ? ": " + [...new Set(errs)].slice(0, 5).join(" | ") : "")); stop(); clearTimeout(guard); await sleep(300); console.log(bad ? bad + " FAILED" : "all passed"); process.exit(bad ? 1 : 0); }
