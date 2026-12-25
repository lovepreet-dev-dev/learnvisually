/* Practice engine core (no DOM): checking + scoring with GATE negative marking, seeded random, topic sets,
   the mock-paper generator, and localStorage progress. Works in the browser (window.LVPCore) and in node
   (module.exports) so it can be tested with plain `node`. */
(function (root, factory) {
  var api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.LVPCore = api;
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  /* ---------- seeded random (mulberry32) ---------- */
  function hashStr(s) {
    var h = 2166136261 >>> 0;
    for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
    return h >>> 0;
  }
  function rng(seed) {
    var a = (typeof seed === "string" ? hashStr(seed) : seed) >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) >>> 0;
      var t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function shuffle(arr, rand) {
    var a = arr.slice();
    for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(rand() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; }
    return a;
  }

  /* ---------- checking + scoring ---------- */
  function isAnswered(q, ans) {
    if (ans == null) return false;
    if (q.type === "MSQ") return Array.isArray(ans) && ans.length > 0;
    if (q.type === "NAT") return /^-?(\d+\.?\d*|\.\d+)$/.test(String(ans).trim());
    return typeof ans === "number";
  }
  function isCorrect(q, ans) {
    if (!isAnswered(q, ans)) return false;
    if (q.type === "NAT") {
      var v = parseFloat(ans), lo = q.nat[0], hi = q.nat.length > 1 ? q.nat[1] : q.nat[0];
      return v >= Math.min(lo, hi) - 1e-9 && v <= Math.max(lo, hi) + 1e-9;
    }
    if (q.type === "MSQ") {
      var want = (Array.isArray(q.answer) ? q.answer : [q.answer]).slice().sort().join(",");
      return ans.slice().sort().join(",") === want;
    }
    return ans === q.answer;
  }
  /* marks used for scoring: the paper's marks, or 1 when the paper's marks are not on record */
  function marksOf(q) { return q.marks === 2 ? 2 : 1; }
  /* GATE: a wrong MCQ loses a third of its marks. Other exams carry their own penalty in q.neg (UGC NET 0, IBPS SO 1/4). */
  function penaltyOf(q) { return q.type !== "MCQ" ? 0 : q.neg != null ? q.neg : /^UGC NET/.test(q.exam || q.label || "") ? 0 : marksOf(q) / 3; }

  function score(questions, answers) {
    var res = { total: 0, max: 0, right: 0, wrong: 0, skipped: 0, items: [], bySubject: {}, byTopic: {} };
    questions.forEach(function (q, i) {
      var a = answers[i], m = marksOf(q), st, got;
      if (!isAnswered(q, a)) { st = "skip"; got = 0; res.skipped++; }
      else if (isCorrect(q, a)) { st = "right"; got = m; res.right++; }
      else { st = "wrong"; got = 0 - penaltyOf(q) || 0; res.wrong++; }
      res.total += got; res.max += m;
      res.items.push({ id: q.id, state: st, got: got, marks: m });
      [["bySubject", q.subject], ["byTopic", q.subject + "/" + q.topic]].forEach(function (p) {
        var b = res[p[0]][p[1]] || (res[p[0]][p[1]] = { right: 0, wrong: 0, skip: 0, got: 0, max: 0 });
        b[st]++; b.got += got; b.max += m;
      });
    });
    res.total = Math.round(res.total * 100) / 100;
    return res;
  }

  /* ---------- topic sets: a topic's questions in a fixed order, cut into sets of `size` ---------- */
  function topicSets(list, size) {
    size = size || 10;
    var sorted = list.slice().sort(function (a, b) { return hashStr(a.id) - hashStr(b.id); });
    var sets = [];
    for (var i = 0; i < sorted.length; i += size) sets.push(sorted.slice(i, i + size));
    if (sets.length > 1 && sets[sets.length - 1].length < Math.ceil(size / 2)) {
      var last = sets.pop(); sets[sets.length - 1] = sets[sets.length - 1].concat(last);
    }
    return sets;
  }

  /* sets of the other exams keep the order in which papers were added (same as cut() in tools/build_topic_pages.py) */
  function orderedSets(list, size) {
    size = size || 10;
    var sets = [];
    for (var i = 0; i < list.length; i += size) sets.push(list.slice(i, i + size));
    if (sets.length > 1 && sets[sets.length - 1].length < Math.ceil(size / 2)) { var last = sets.pop(); sets[sets.length - 1] = sets[sets.length - 1].concat(last); }
    return sets;
  }

  /* ---------- mock generator ---------- */
  var MOCK_SUBJECTS = ["ga", "maths", "dl", "coa", "prog", "ds", "algo", "toc", "cd", "os", "dbms", "cn"];

  /* split each subject's target marks into (one-mark count a, two-mark count b) with Σa = 25, Σb = 30 for CS */
  function splitMarks(target, rand) {
    var cs = MOCK_SUBJECTS.filter(function (s) { return s !== "ga"; }), plan = {};
    cs.forEach(function (s) {
      var T = target[s] || 0, b = Math.round(T * 30 / 85);
      if (2 * b > T) b = Math.floor(T / 2);
      plan[s] = { one: T - 2 * b, two: b };
    });
    var guard = 0;
    while (guard++ < 500) {
      var sb = cs.reduce(function (n, s) { return n + plan[s].two; }, 0);
      if (sb === 30) break;
      var order = shuffle(cs, rand), moved = false;
      for (var i = 0; i < order.length && !moved; i++) {
        var p = plan[order[i]];
        if (sb < 30 && p.one >= 2) { p.one -= 2; p.two += 1; moved = true; }
        else if (sb > 30 && p.two >= 1) { p.two -= 1; p.one += 2; moved = true; }
      }
      if (!moved) break;
    }
    plan.ga = { one: 5, two: 5 };
    return plan;
  }

  /* vary the subject targets a little from mock to mock (real papers do), keeping the CS total at 85 */
  function varyTargets(base, blueprint, rand) {
    var t = {}, cs = MOCK_SUBJECTS.filter(function (s) { return s !== "ga"; });
    MOCK_SUBJECTS.forEach(function (s) { t[s] = base[s] || 0; });
    var ranges = {};
    (blueprint.subjects || []).forEach(function (s) { if (s.marks) ranges[s.id] = s.marks; });
    for (var k = 0; k < 3; k++) {
      var from = cs[Math.floor(rand() * cs.length)], to = cs[Math.floor(rand() * cs.length)];
      var rf = ranges[from], rt = ranges[to];
      if (from === to || !rf || !rt) continue;
      if (t[from] - 1 >= rf.min && t[to] + 1 <= rt.max) { t[from]--; t[to]++; }
    }
    return t;
  }

  /* questions: GATE questions with known marks; returns {ready, missing, mocks:[{n, questions}]} */
  function generateMocks(questions, blueprint, count, seed) {
    count = count || 10;
    seed = seed || "lv-gate-mock-v3";
    var pool = {};
    MOCK_SUBJECTS.forEach(function (s) { pool[s] = { 1: [], 2: [] }; });
    questions.forEach(function (q) {
      if (!/^GATE/.test(q.exam) || (q.marks !== 1 && q.marks !== 2)) return;
      var s = q.mockSubject || q.subject;
      if (pool[s]) pool[s][q.marks].push(q);
    });
    var used = {}, mocks = [], missing = {};
    for (var n = 1; n <= count; n++) {
      var rand = rng(seed + ":" + n);
      var plan = splitMarks(varyTargets(blueprint.mockTargetMarks || {}, blueprint, rand), rand);
      var paper = [];
      MOCK_SUBJECTS.forEach(function (s) {
        [1, 2].forEach(function (m) {
          var need = m === 1 ? plan[s].one : plan[s].two;
          var avail = pool[s][m].filter(function (q) { return !used[q.id]; });
          var picked = pickWithTypes(avail, need, s === "ga" ? null : (blueprint.recentTypes || {})[m], count - n + 1, rand);
          if (picked.length < need) missing[s + "/" + m + "-mark"] = (missing[s + "/" + m + "-mark"] || 0) + need - picked.length;
          picked.forEach(function (q) { used[q.id] = true; paper.push(q); });
        });
      });
      paper.sort(function (a, b) {
        var ga = (a.mockSubject || a.subject) === "ga" ? 0 : 1, gb = (b.mockSubject || b.subject) === "ga" ? 0 : 1;
        return ga - gb || a.marks - b.marks || MOCK_SUBJECTS.indexOf(a.mockSubject || a.subject) - MOCK_SUBJECTS.indexOf(b.mockSubject || b.subject);
      });
      mocks.push({ n: n, questions: paper, plan: plan });
    }
    return { ready: Object.keys(missing).length === 0, missing: missing, mocks: mocks };
  }

  /* frozen mocks (practice/data/mocks.json, written by practice/tools/make_mocks.js) → same shape as generateMocks.
     ready only if every listed id is still in the bank, so a renamed id never yields a short paper. */
  function mocksFromFile(file, questions) {
    var byId = {}, missing = {};
    questions.forEach(function (q) { byId[q.id] = q; });
    var mocks = ((file && file.mocks) || []).map(function (m) {
      var qs = [];
      m.ids.forEach(function (r) { var q = byId[r.id || r]; if (q) qs.push(q); else missing[r.id || r] = 1; });
      return { n: m.n, questions: qs };
    });
    return { ready: mocks.length > 0 && Object.keys(missing).length === 0, missing: missing, mocks: mocks, frozen: true };
  }

  /* draw `need` questions: topic chosen with weight ∝ (its count)^0.7, then a random question of that topic */
  /* Keep the MCQ / MSQ / NAT mix of recent papers: draw how many of the `need` questions are MSQ / NAT, capped by an even
     share of the stock left for the remaining mocks, then draw the topics inside each type. */
  function pickWithTypes(avail, need, mix, mocksLeft, rand) {
    if (!mix) return pickByTopic(avail, need, rand);
    var out = [], left = need;
    ["MSQ", "NAT"].forEach(function (t) {
      var stock = avail.filter(function (q) { return q.type === t; });
      var want = Math.min(need * (mix[t] || 0), stock.length / mocksLeft);
      var k = Math.min(left, stock.length, Math.floor(want) + (rand() < want - Math.floor(want) ? 1 : 0));
      pickByTopic(stock, k, rand).forEach(function (q) { out.push(q); left--; });
    });
    var mcq = pickByTopic(avail.filter(function (q) { return q.type === "MCQ"; }), left, rand);
    out = out.concat(mcq); left -= mcq.length;
    if (left > 0) out = out.concat(pickByTopic(avail.filter(function (q) { return out.indexOf(q) < 0; }), left, rand));
    return out;
  }

  function pickByTopic(avail, need, rand) {
    var byT = {}, out = [];
    avail.forEach(function (q) { (byT[q.topic] = byT[q.topic] || []).push(q); });
    Object.keys(byT).forEach(function (t) { byT[t] = shuffle(byT[t].sort(function (a, b) { return a.id < b.id ? -1 : 1; }), rand); });
    while (out.length < need) {
      var topics = Object.keys(byT).filter(function (t) { return byT[t].length; }).sort();
      if (!topics.length) break;
      var w = topics.map(function (t) { return Math.pow(byT[t].length, 0.7); });
      var sum = w.reduce(function (a, b) { return a + b; }, 0), r = rand() * sum, i = 0;
      while (i < topics.length - 1 && r >= w[i]) { r -= w[i]; i++; }
      out.push(byT[topics[i]].pop());
    }
    return out;
  }

  /* ---------- storage (localStorage, key prefix lv-practice-) ---------- */
  var P = "lv-practice-";
  function memStore() { var m = {}; return { getItem: function (k) { return k in m ? m[k] : null; }, setItem: function (k, v) { m[k] = String(v); }, removeItem: function (k) { delete m[k]; } }; }
  var ls = null;
  function store() {
    if (ls) return ls;
    try { ls = window.localStorage; ls.setItem(P + "probe", "1"); ls.removeItem(P + "probe"); }
    catch (e) { ls = memStore(); }
    return ls;
  }
  function get(k, d) { try { var v = store().getItem(P + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } }
  function put(k, v) { try { store().setItem(P + k, JSON.stringify(v)); return true; } catch (e) { return false; /* full or blocked */ } }

  function saveAttempt(att) {
    var list = get("attempts", []);
    list.push(att);
    if (!put("attempts", list)) return false;
    var qs = get("questions", {});
    countAttempt(qs, att);
    put("questions", qs);
    changed();
    return true;
  }

  /* ---------- profile: which exam, how many questions a day (synced; the newer copy wins) ---------- */
  var EXAMS = { gate: "GATE CSE", net: "UGC NET", isro: "ISRO", bank: "Bank SO IT" };
  function profile() {
    var p = get("profile", null) || {};
    return { exam: EXAMS[p.exam] ? p.exam : "gate", goal: p.goal >= 1 && p.goal <= 200 ? Math.round(p.goal) : 10, at: p.at || "" };
  }
  function saveProfile(change) {
    var p = profile();
    if (change.exam) p.exam = change.exam;
    if (change.goal) p.goal = change.goal;
    p.at = new Date().toISOString();
    put("profile", p); changed();
    return profile();
  }

  /* ---------- unfinished sets and tests: { key: state }, one per set. A finished one leaves a small "done" mark, so that
     another device does not bring it back. ---------- */
  var KEEP_OPEN = 12, KEEP_DONE_MS = 30 * 864e5;
  function trimResume(m, now) {
    var open = [], out = {};
    Object.keys(m).forEach(function (k) {
      var x = m[k];
      if (!x || !x.at) return;
      if (x.done) { if (now - Date.parse(x.at) < KEEP_DONE_MS) out[k] = x; } else open.push(k);
    });
    open.sort(function (a, b) { return m[a].at < m[b].at ? 1 : -1; }).slice(0, KEEP_OPEN).forEach(function (k) { out[k] = m[k]; });
    return out;
  }
  function mergeResume(a, b, now) {
    var out = {};
    [a || {}, b || {}].forEach(function (m) { Object.keys(m).forEach(function (k) { if (m[k] && (!out[k] || (m[k].at || "") > (out[k].at || ""))) out[k] = m[k]; }); });
    return trimResume(out, now == null ? Date.now() : now);
  }
  function resumeAll() { return get("resume", {}); }
  function resumeOf(key) { var x = resumeAll()[key]; return x && !x.done ? x : null; }
  function saveResume(key, state) { var m = resumeAll(); state.at = new Date().toISOString(); m[key] = state; put("resume", trimResume(m, Date.now())); put("resume-at", Date.now()); changed(true); }
  function endResume(key) { var m = resumeAll(); m[key] = { at: new Date().toISOString(), done: true }; put("resume", trimResume(m, Date.now())); put("resume-at", Date.now()); }
  function openResumes() {
    var m = resumeAll();
    return Object.keys(m).filter(function (k) { return !m[k].done; }).map(function (k) { return m[k]; }).sort(function (a, b) { return a.at < b.at ? 1 : -1; });
  }

  /* ---------- days: questions answered per local day, streak. An answer counts on the day it was given: items carry "d" if that
     is not the day the set was finished, and the checked answers of unfinished sets have their day in state.days. ---------- */
  function dayKey(d) { d = new Date(d); return d.getFullYear() + "-" + ("0" + (d.getMonth() + 1)).slice(-2) + "-" + ("0" + d.getDate()).slice(-2); }
  function dayCounts(attempts, open) {
    var out = {};
    function add(k, n) { if (n) out[k] = (out[k] || 0) + n; }
    attempts.forEach(function (a) {
      var k = dayKey(a.finished), moved = 0;
      (a.items || []).forEach(function (i) { if (i.d && i.state !== "skip") { add(i.d, 1); moved++; } });
      add(k, (+a.right || 0) + (+a.wrong || 0) - moved);
    });
    (open || []).forEach(function (r) { Object.keys(r.days || {}).forEach(function (i) { add(r.days[i], 1); }); });
    return out;
  }
  /* days in a row with at least one answer; today not being done yet does not break the streak */
  function streak(counts, now) {
    var d = new Date(now == null ? Date.now() : now), n = 0;
    d.setHours(12, 0, 0, 0);
    if (!counts[dayKey(d)]) d.setDate(d.getDate() - 1);
    while (counts[dayKey(d)]) { n++; d.setDate(d.getDate() - 1); }
    return n;
  }
  function today() { return dayCounts(get("attempts", []), openResumes()); }
  function countAttempt(qs, att) {
    att.items.forEach(function (it) {
      var r = qs[it.id] || (qs[it.id] = { right: 0, wrong: 0, skip: 0, s: it.s, t: it.t });
      r[it.state]++; r.last = it.state; r.at = att.finished; r.s = it.s; r.t = it.t;
    });
  }
  /* per-question results recomputed from the attempts (oldest first); entries of `keep` that no attempt covers stay */
  function questionsFrom(attempts, keep) {
    var qs = {};
    attempts.slice().sort(byFinished).forEach(function (a) { countAttempt(qs, a); });
    Object.keys(keep || {}).forEach(function (id) { if (!qs[id]) qs[id] = keep[id]; });
    return qs;
  }
  function byFinished(a, b) { return a.finished < b.finished ? -1 : a.finished > b.finished ? 1 : 0; }
  /* cloud.js sets api.onChange to sync soon after a change; without it nothing happens */
  function changed(later) { if (api.onChange) api.onChange(later); }

  /* ---------- account sync: what to send, fetch and remove (pure; practice/assets/cloud.js does the requests) ----------
     base = what this browser and the account agreed on after the last sync: { user, attempts: [ids], bookmarks: [ids] }.
     In base but gone from the account → removed on another device → remove here. Not in base → new here → send.
     Attempts missing here are always fetched again (only "Clear all" deletes them), so a damaged browser copy cannot
     wipe the account; bookmarks missing here were un-starred here, unless the list itself is unreadable (null).
     A base of another user means someone else used this browser: their synced items are removed here, never sent. */
  function syncPlan(attempts, marks, base, user, remoteIds, remoteMarks) {
    function set(list) { var o = {}; (list || []).forEach(function (x) { o[x] = 1; }); return o; }
    var own = base && base.user === user, readable = !!marks;
    var bA = set(base && base.attempts), bB = set(base && base.bookmarks), rA = set(remoteIds), rB = set(remoteMarks.map(idOf));
    var lA = set(attempts.map(idOf)), lB = set((marks || []).map(idOf));
    return {
      push: attempts.filter(function (a) { return !rA[a.id] && !bA[a.id]; }),
      pull: remoteIds.filter(function (id) { return !lA[id]; }),
      drop: attempts.map(idOf).filter(function (id) { return bA[id] && !rA[id]; }),
      markAdd: (marks || []).filter(function (b) { return !rB[b.id] && !bB[b.id]; }),
      markDel: own && readable ? remoteMarks.map(idOf).filter(function (id) { return bB[id] && !lB[id]; }) : [],
      markPull: remoteMarks.filter(function (b) { return !lB[b.id] && !(own && readable && bB[b.id]); }),
      markDrop: (marks || []).map(idOf).filter(function (id) { return bB[id] && !rB[id]; })
    };
  }
  function idOf(x) { return x.id; }
  function wrongIds() {
    var qs = get("questions", {});
    return Object.keys(qs).filter(function (id) { return qs[id].last === "wrong"; })
      .map(function (id) { return { id: id, s: qs[id].s, t: qs[id].t }; });
  }
  function bookmarks() { return get("bookmarks", []); }
  function toggleBookmark(q) {
    var b = bookmarks(), i = -1;
    b.forEach(function (x, k) { if (x.id === q.id) i = k; });
    if (i >= 0) b.splice(i, 1); else b.push({ id: q.id, s: q.subject, t: q.topic });
    put("bookmarks", b);
    changed();
    return i < 0;
  }
  function isBookmarked(id) { return bookmarks().some(function (x) { return x.id === id; }); }
  function exportAll() {
    return { app: "learnvisually-practice", version: 1, exported: new Date().toISOString(),
      attempts: get("attempts", []), questions: get("questions", {}), bookmarks: get("bookmarks", []),
      profile: get("profile", null), resume: resumeAll() };
  }
  /* what comes from another address or from the account is checked before pages draw it: only the expected kinds of values */
  var SAFE = /^[a-z0-9-]+$/i, STATE = /^(right|wrong|skip)$/;
  function cleanAttempt(a) {
    if (!a || typeof a.id !== "string" || !Array.isArray(a.items) || isNaN(Date.parse(a.finished))) return null;
    ["right", "wrong", "skipped", "total", "max", "timeUsed"].forEach(function (k) { a[k] = +a[k] || 0; });
    a.key = String(a.key); a.title = String(a.title);
    a.items = a.items.filter(function (i) { return i && SAFE.test(i.s) && SAFE.test(i.t) && STATE.test(i.state); });
    a.items.forEach(function (i) { i.id = String(i.id); i.got = +i.got || 0; i.time = +i.time || 0; });
    return a.items.length ? a : null;
  }
  function cleanResume(m) {
    var out = {};
    Object.keys(m || {}).forEach(function (k) {
      var x = m[k];
      if (!x || isNaN(Date.parse(x.at))) return;
      if (x.done) { out[k] = { at: x.at, done: true }; return; }
      if (!Array.isArray(x.answers) || !Array.isArray(x.refs) || x.refs.length !== x.answers.length || String(x.url)[0] !== "?") return;
      if (!x.refs.every(function (r) { return r && SAFE.test(r.s) && SAFE.test(r.t); })) return;
      if (x.states) x.states = x.answers.map(function (a, i) { return STATE.test(x.states[i]) ? x.states[i] : null; });
      x.title = String(x.title); if (x.exam) x.left = +x.left || 0;
      out[k] = x;
    });
    return out;
  }
  /* another person signs in on this browser: what the one before had not sent yet waits here until they come back */
  function setAside(user) {
    put("aside-" + user, exportAll());
    ["attempts", "questions", "bookmarks", "resume", "resume-at", "profile", "sync"].forEach(remove);
  }
  function takeBack(user) {
    var x = get("aside-" + user, null);
    if (!x) return false;
    remove("aside-" + user); importAll(x);
    return true;
  }
  function importAll(data) {
    if (!data || data.app !== "learnvisually-practice") throw new Error("Not a Learn Visually practice export");
    var have = get("attempts", []), ids = {};
    have.forEach(function (a) { ids[a.id] = 1; });
    (data.attempts || []).map(cleanAttempt).forEach(function (a) { if (a && !ids[a.id]) have.push(a); });
    have.sort(function (a, b) { return a.finished < b.finished ? -1 : 1; });
    put("attempts", have);
    var qs = get("questions", {});
    Object.keys(data.questions || {}).forEach(function (id) {
      var x = data.questions[id], y = qs[id];
      if (x && SAFE.test(x.s) && SAFE.test(x.t) && STATE.test(x.last) && (!y || (x.at || "") > (y.at || ""))) qs[id] = x;
    });
    put("questions", qs);
    var b = get("bookmarks", []), bid = {};
    b.forEach(function (x) { bid[x.id] = 1; });
    (data.bookmarks || []).forEach(function (x) { if (x && SAFE.test(x.s) && SAFE.test(x.t) && !bid[x.id]) b.push({ id: String(x.id), s: x.s, t: x.t }); });
    put("bookmarks", b);
    if (data.profile && (data.profile.at || "") > profile().at) put("profile", data.profile);
    put("resume", mergeResume(resumeAll(), cleanResume(data.resume)));
    changed();
    return have.length;
  }
  function remove(k) { try { store().removeItem(P + k); } catch (e) { /* ignore */ } }
  function clearAll() {
    ["attempts", "questions", "bookmarks", "inprogress", "resume", "resume-at", "daily"].forEach(remove);
    var base = get("sync", null);
    if (base) put("sync", { user: base.user, clear: true, attempts: [], bookmarks: [] }); // cloud.js empties the account next
  }

  /* ---------- calculator: safe arithmetic evaluator (no eval) ---------- */
  function calc(expr) {
    var s = String(expr).replace(/×/g, "*").replace(/÷/g, "/").replace(/−/g, "-").replace(/\s+/g, ""), i = 0;
    function peek() { return s[i]; }
    function num() {
      var m = /^(\d+\.?\d*|\.\d+)(e[+-]?\d+)?/i.exec(s.slice(i));
      if (!m) throw new Error("bad number");
      i += m[0].length; return parseFloat(m[0]);
    }
    function factor() {
      var c = peek(), v;
      if (c === "-") { i++; return -factor(); }
      if (c === "+") { i++; return factor(); }
      if (s.slice(i, i + 4) === "sqrt") { i += 4; v = factor(); if (v < 0) throw new Error("√ of negative"); v = Math.sqrt(v); }
      else if (s.slice(i, i + 3) === "log") { i += 3; v = Math.log10(factor()); }
      else if (s.slice(i, i + 2) === "ln") { i += 2; v = Math.log(factor()); }
      else if (c === "(") { i++; v = expr0(); if (peek() !== ")") throw new Error("missing )"); i++; }
      else v = num();
      while (peek() === "^") { i++; v = Math.pow(v, factor()); }
      while (peek() === "!") { i++; if (v < 0 || v > 170 || v % 1) throw new Error("bad !"); var f = 1; for (var k = 2; k <= v; k++) f *= k; v = f; }
      return v;
    }
    function term() {
      var v = factor();
      while (peek() === "*" || peek() === "/" || peek() === "%") {
        var op = s[i++], r = factor();
        v = op === "*" ? v * r : op === "/" ? v / r : v % r;
      }
      return v;
    }
    function expr0() {
      var v = term();
      while (peek() === "+" || peek() === "-") { var op = s[i++], r = term(); v = op === "+" ? v + r : v - r; }
      return v;
    }
    var out = expr0();
    if (i !== s.length) throw new Error("unexpected " + s[i]);
    return out;
  }

  var api = {
    rng: rng, hashStr: hashStr, shuffle: shuffle,
    isAnswered: isAnswered, isCorrect: isCorrect, marksOf: marksOf, penaltyOf: penaltyOf, score: score,
    topicSets: topicSets, orderedSets: orderedSets, splitMarks: splitMarks, generateMocks: generateMocks, mocksFromFile: mocksFromFile, MOCK_SUBJECTS: MOCK_SUBJECTS,
    get: get, put: put, remove: remove, questionsFrom: questionsFrom, syncPlan: syncPlan, byFinished: byFinished, saveAttempt: saveAttempt, wrongIds: wrongIds, bookmarks: bookmarks,
    toggleBookmark: toggleBookmark, EXAMS: EXAMS, profile: profile, saveProfile: saveProfile, mergeResume: mergeResume, resumeAll: resumeAll,
    resumeOf: resumeOf, saveResume: saveResume, endResume: endResume, openResumes: openResumes, dayKey: dayKey, cleanAttempt: cleanAttempt, cleanResume: cleanResume, setAside: setAside, takeBack: takeBack, dayCounts: dayCounts,
    streak: streak, today: today, isBookmarked: isBookmarked, exportAll: exportAll, importAll: importAll,
    clearAll: clearAll, calc: calc
  };
  return api;
});

/* Account sync (cloud.js) is loaded only where it can be needed: on the pages with a sign-in panel (home, progress), and on every
   practice page while signed in. Visitors who never sign in make no request to it from the question pages. */
(function () {
  if (typeof document === "undefined" || !document.currentScript) return;
  var src = document.currentScript.src.replace("practice-core.js", "cloud.js");
  function load() {
    var signedIn = !!window.LVPCore.get("auth", null), page = document.body.getAttribute("data-lvp-page");
    if (!signedIn && ["home", "progress"].indexOf(page) < 0) return;
    var s = document.createElement("script"); s.src = src; document.head.appendChild(s);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", load); else load();
})();
