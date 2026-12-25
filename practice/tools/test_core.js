/* Tests for practice/assets/practice-core.js — run from the repo root:  node practice/tools/test_core.js */
"use strict";
var fs = require("fs"), path = require("path"), assert = require("assert");
var C = require("../assets/practice-core.js");
var ROOT = path.join(__dirname, "..", "..");
var ok = 0;
function t(name, fn) { fn(); ok++; console.log("ok  " + name); }

/* ---- scoring on hand-made answer sheets ---- */
var qs = [
  { id: "a", type: "MCQ", marks: 1, answer: 2, subject: "os", topic: "x" },
  { id: "b", type: "MCQ", marks: 2, answer: 0, subject: "os", topic: "x" },
  { id: "c", type: "MSQ", marks: 2, answer: [0, 3], subject: "dbms", topic: "y" },
  { id: "d", type: "NAT", marks: 1, nat: [2.4, 2.6], subject: "dbms", topic: "y" },
  { id: "e", type: "NAT", marks: 2, nat: [7], subject: "algo", topic: "z" },
  { id: "f", type: "MCQ", marks: null, answer: 1, subject: "algo", topic: "z" }
];
t("all right = full marks", function () {
  var r = C.score(qs, [2, 0, [3, 0], "2.5", "7", 1]);
  assert.strictEqual(r.total, 9); assert.strictEqual(r.max, 9); assert.strictEqual(r.right, 6);
});
t("MCQ negative 1/3 and 2/3; MSQ partial = 0; NAT out of range = 0", function () {
  var r = C.score(qs, [1, 3, [0], "2.7", "6.9", 0]);
  // -1/3 -2/3 0 0 0 -1/3 = -4/3
  assert.strictEqual(r.total, -1.33); assert.strictEqual(r.wrong, 6);
  assert.strictEqual(r.items[2].got, 0); assert.strictEqual(r.items[3].got, 0);
});
t("unattempted = 0, NAT range edges inclusive, MSQ extra option wrong", function () {
  var r = C.score(qs, [null, undefined, [0, 3, 1], "2.4", "", null]);
  assert.strictEqual(r.skipped, 4); assert.strictEqual(r.right, 1); assert.strictEqual(r.total, 1);
  assert.strictEqual(C.score(qs, [null, null, null, "2.6", null, null]).total, 1);
});
t("per-subject and per-topic tables", function () {
  var r = C.score(qs, [2, 3, [0, 3], null, "7", null]);
  assert.deepStrictEqual(r.bySubject.os, { right: 1, wrong: 1, skip: 0, got: 1 - 2 / 3, max: 3 });
  assert.strictEqual(r.byTopic["dbms/y"].right, 1); assert.strictEqual(r.byTopic["dbms/y"].skip, 1);
});
t("calculator", function () {
  assert.strictEqual(C.calc("2+3*4"), 14); assert.strictEqual(C.calc("(2+3)×4"), 20);
  assert.strictEqual(C.calc("2^10"), 1024); assert.strictEqual(C.calc("sqrt(16)+5!"), 124);
  assert.strictEqual(C.calc("-3+10/4"), -0.5);
  assert.throws(function () { C.calc("2+alert(1)"); });
});
t("topic sets: fixed order, sets of 10, tiny last set merged", function () {
  var list = []; for (var i = 0; i < 23; i++) list.push({ id: "q" + i });
  var s1 = C.topicSets(list, 10), s2 = C.topicSets(list.slice().reverse(), 10);
  assert.deepStrictEqual(s1.map(function (s) { return s.length; }), [10, 13]);
  assert.deepStrictEqual(s1[0].map(function (q) { return q.id; }), s2[0].map(function (q) { return q.id; }));
});

/* ---- mock generator on a synthetic full bank ---- */
var bp = JSON.parse(fs.readFileSync(path.join(ROOT, "practice/data/blueprint.json"), "utf8"));
var fake = [];
C.MOCK_SUBJECTS.forEach(function (s) {
  for (var i = 0; i < 120; i++) fake.push({ id: s + i, exam: "GATE CS", subject: s, topic: s + "-t" + (i % 7), marks: i % 2 ? 2 : 1, type: "MCQ", answer: 0 });
});
t("10 mocks: 65 Q, 100 marks, GA 5+5, CS 25+30, blueprint split, no repeats", function () {
  var g = C.generateMocks(fake, bp, 10);
  assert.ok(g.ready, JSON.stringify(g.missing));
  var seen = {};
  g.mocks.forEach(function (m) {
    var q = m.questions, marks = q.reduce(function (a, x) { return a + x.marks; }, 0);
    assert.strictEqual(q.length, 65); assert.strictEqual(marks, 100);
    var ga = q.filter(function (x) { return x.subject === "ga"; });
    assert.strictEqual(ga.filter(function (x) { return x.marks === 1; }).length, 5);
    assert.strictEqual(ga.filter(function (x) { return x.marks === 2; }).length, 5);
    var cs = q.filter(function (x) { return x.subject !== "ga"; });
    assert.strictEqual(cs.filter(function (x) { return x.marks === 1; }).length, 25);
    assert.strictEqual(cs.filter(function (x) { return x.marks === 2; }).length, 30);
    bp.subjects.forEach(function (s) {
      if (s.id === "ga" || !s.marks) return;
      var got = q.filter(function (x) { return x.subject === s.id; }).reduce(function (a, x) { return a + x.marks; }, 0);
      assert.ok(got >= s.marks.min && got <= s.marks.max, s.id + " " + got + " outside " + s.marks.min + "–" + s.marks.max);
    });
    q.forEach(function (x) { assert.ok(!seen[x.id], "repeat " + x.id); seen[x.id] = 1; });
  });
});
t("deterministic for a seed, different for another seed", function () {
  var a = C.generateMocks(fake, bp, 3, "s1").mocks[2].questions.map(function (q) { return q.id; }).join();
  var b = C.generateMocks(fake, bp, 3, "s1").mocks[2].questions.map(function (q) { return q.id; }).join();
  var c = C.generateMocks(fake, bp, 3, "s2").mocks[2].questions.map(function (q) { return q.id; }).join();
  assert.strictEqual(a, b); assert.notStrictEqual(a, c);
});
t("topics vary between mocks (some topic in one mock, not in another)", function () {
  var g = C.generateMocks(fake, bp, 10), sets = g.mocks.map(function (m) {
    return m.questions.filter(function (q) { return q.subject === "os"; }).map(function (q) { return q.topic; }).sort().join();
  });
  assert.ok(new Set(sets).size > 3);
});

/* ---- account sync rules (syncPlan) ---- */
function A(id, state, at) { return { id: id, finished: at || "2026-12-01T00:00:0" + id.slice(1) + "Z", items: [{ id: "q1", s: "os", t: "x", state: state || "right" }] }; }
function B(id) { return { id: id, s: "os", t: "x" }; }
function brief(p) { return { push: p.push.map(function (a) { return a.id; }), pull: p.pull, drop: p.drop, markAdd: p.markAdd.map(function (b) { return b.id; }), markDel: p.markDel, markPull: p.markPull.map(function (b) { return b.id; }), markDrop: p.markDrop }; }
var NONE = { push: [], pull: [], drop: [], markAdd: [], markDel: [], markPull: [], markDrop: [] };
function plan(want, a, m, base, ra, rm) { assert.deepStrictEqual(brief(C.syncPlan(a, m, base, "me", ra, rm)), Object.assign({}, NONE, want)); }
t("sync: first sign-in joins browser and account", function () {
  plan({ push: ["a1"], pull: ["a2"], markAdd: ["b1"], markPull: ["b2"] }, [A("a1")], [B("b1")], null, ["a2"], [B("b2")]);
});
t("sync: nothing to do when both agree", function () {
  plan({}, [A("a1")], [B("b1")], { user: "me", attempts: ["a1"], bookmarks: ["b1"] }, ["a1"], [B("b1")]);
});
t("sync: removed on another device is removed here, not sent back", function () {
  plan({ drop: ["a1"], markDrop: ["b1"], push: ["a2"] }, [A("a1"), A("a2")], [B("b1")], { user: "me", attempts: ["a1"], bookmarks: ["b1"] }, [], []);
});
t("sync: bookmark removed here is removed from the account", function () {
  plan({ markDel: ["b1"] }, [], [], { user: "me", attempts: [], bookmarks: ["b1"] }, [], [B("b1")]);
});
t("sync: a lost or damaged browser copy never deletes from the account", function () {
  plan({ pull: ["a1"], markPull: ["b1"] }, [], null, { user: "me", attempts: ["a1"], bookmarks: ["b1"] }, ["a1"], [B("b1")]);
});
t("sync: another person's synced progress is not sent to my account", function () {
  plan({ drop: ["a1"], markDrop: ["b1"], push: ["a2"], pull: ["a3"], markPull: ["b3"] }, [A("a1"), A("a2")], [B("b1")],
    { user: "other", attempts: ["a1"], bookmarks: ["b1"] }, ["a3"], [B("b3")]);
});
t("question results are recomputed from attempts in time order", function () {
  var q = C.questionsFrom([A("a2", "wrong"), A("a1", "right")], { q9: { last: "right" }, q1: { last: "skip" } });
  assert.strictEqual(q.q1.last, "wrong"); assert.strictEqual(q.q1.right + q.q1.wrong, 2); assert.strictEqual(q.q9.last, "right");
});

/* ---- unfinished sets, days, streak ---- */
t("resume: newest state of each set wins, a finished set does not come back", function () {
  var now = Date.parse("2026-12-25T10:00:00Z");
  var here = { "set:a": { at: "2026-12-25T09:00:00Z", cur: 3 }, "set:b": { at: "2026-12-25T09:30:00Z", done: true } };
  var far = { "set:a": { at: "2026-12-25T08:00:00Z", cur: 1 }, "set:b": { at: "2026-12-25T08:00:00Z", cur: 5 }, "set:c": { at: "2026-12-24T08:00:00Z", cur: 2 } };
  var m = C.mergeResume(here, far, now);
  assert.strictEqual(m["set:a"].cur, 3); assert.ok(m["set:b"].done); assert.strictEqual(m["set:c"].cur, 2);
  assert.deepStrictEqual(C.mergeResume(far, here, now), m);
});
t("resume: old finished marks go, at most 12 open sets stay", function () {
  var now = Date.parse("2026-12-25T10:00:00Z"), m = { old: { at: "2026-10-01T00:00:00Z", done: true } };
  for (var i = 10; i < 25; i++) m["s" + i] = { at: "2026-12-24T00:00:" + i + "Z", cur: 0 };
  var r = C.mergeResume(m, null, now);
  assert.ok(!r.old); assert.strictEqual(Object.keys(r).length, 12); assert.ok(r.s24 && !r.s10);
});
t("streak: counts back from today, or from yesterday while today is empty", function () {
  var now = new Date(2026, 11, 25, 9), day = function (n) { return C.dayKey(new Date(2026, 11, n, 12)); }, c = {};
  c[day(24)] = 4; c[day(23)] = 1; c[day(21)] = 9;
  assert.strictEqual(C.streak(c, now), 2); c[day(25)] = 1; assert.strictEqual(C.streak(c, now), 3);
  assert.strictEqual(C.streak({}, now), 0); var o = {}; o[day(23)] = 3; assert.strictEqual(C.streak(o, now), 0);
});
t("days: skipped questions do not count, an unfinished set's answers do", function () {
  var at = new Date(2026, 11, 25, 9).toISOString(), k = C.dayKey(at), y = "2026-12-24", it = [{ state: "right", d: y }, { state: "skip", d: y }, { state: "wrong" }];
  assert.strictEqual(C.dayCounts([{ finished: at, right: 3, wrong: 2, skipped: 5 }], [])[k], 5);
  assert.strictEqual(C.dayCounts([{ finished: at, right: 3, wrong: 2, skipped: 5 }], [{ days: { 0: k, 4: k, 5: y } }])[k], 7);
  var c = C.dayCounts([{ finished: at, right: 1, wrong: 1, skipped: 1, items: it }], []); assert.strictEqual(c[k], 1); assert.strictEqual(c[y], 1);
});
t("numbers: only a whole number counts as an answer; old UGC NET questions have no negative marks", function () {
  var n = { type: "NAT", nat: [5, 5] };
  ["5-3", "5.0.7", "5-", "-", ".", "", "1e3"].forEach(function (x) { assert.ok(!C.isAnswered(n, x), x); });
  ["5", "5.", "-5", ".5", " 5 "].forEach(function (x) { assert.ok(C.isAnswered(n, x), x); });
  assert.strictEqual(C.penaltyOf({ type: "MCQ", exam: "UGC NET CS", marks: 2 }), 0); assert.ok(C.penaltyOf({ type: "MCQ", exam: "GATE CS", marks: 1 }) > .3);
});
t("data from outside: odd values are dropped or turned into numbers", function () {
  var ok = { id: "a", key: "k", title: "T", finished: "2026-12-25T00:00:00Z", right: "<b>", items: [{ id: "q", s: "os", t: "x", state: "right" }, { id: "q", s: "<img>", t: "x", state: "right" }] };
  var a = C.cleanAttempt(ok); assert.strictEqual(a.right, 0); assert.strictEqual(a.items.length, 1); assert.strictEqual(C.cleanAttempt({ id: "a", finished: ok.finished }), null);
  var r = C.cleanResume({ x: { at: ok.finished, url: "?a", title: "T", answers: [1, null], refs: [{ s: "os", t: "x" }, { s: "os", t: "x" }], states: ["<img>", "right"] }, y: { at: ok.finished, url: "https://e.example", answers: [], refs: [] } });
  assert.deepStrictEqual(r.x.states, [null, "right"]); assert.ok(!r.y);
});

/* ---- real bank: every record valid; report mock readiness ---- */
var idx = JSON.parse(fs.readFileSync(path.join(ROOT, "practice/data/index.json"), "utf8")), all = [], ids = {};
idx.forEach(function (e) {
  JSON.parse(fs.readFileSync(path.join(ROOT, "practice/data", e.subject, e.topic + ".json"), "utf8")).forEach(function (q) { all.push(q); });
});
t("real bank records are valid (" + all.length + ")", function () {
  all.forEach(function (q) {
    assert.ok(q.id && !ids[q.id], "dup id " + q.id); ids[q.id] = 1;
    assert.ok(["MCQ", "MSQ", "NAT"].indexOf(q.type) >= 0);
    if (q.type === "NAT") assert.ok(Array.isArray(q.nat) && q.nat.length >= 1, q.id);
    else {
      assert.ok(Array.isArray(q.options) && q.options.length >= 2, q.id);
      var ans = Array.isArray(q.answer) ? q.answer : [q.answer];
      ans.forEach(function (a) { assert.ok(a >= 0 && a < q.options.length, q.id + " answer index"); });
      if (q.type === "MSQ") assert.ok(Array.isArray(q.answer));
    }
    assert.ok(q.label && q.exam && q.subject && q.topic);
  });
});
t("frozen mocks.json resolves against the bank: 10 × 65 Q / 100 marks, no repeats", function () {
  var f = JSON.parse(fs.readFileSync(path.join(ROOT, "practice/data/mocks.json"), "utf8"));
  var g = C.mocksFromFile(f, all), seen = {};
  assert.ok(g.ready, "missing ids " + Object.keys(g.missing).slice(0, 5));
  assert.strictEqual(g.mocks.length, 10);
  g.mocks.forEach(function (m) {
    assert.strictEqual(m.questions.length, 65);
    assert.strictEqual(m.questions.reduce(function (a, q) { return a + q.marks; }, 0), 100);
    m.questions.forEach(function (q) { assert.ok(!seen[q.id]); seen[q.id] = 1; assert.ok(q.year >= 1996, q.id + " has no published key"); });
    var n = function (t) { return m.questions.filter(function (q) { return q.type === t; }).length; };
    assert.ok(n("MSQ") >= 6 && n("NAT") >= 8, "mock " + m.n + " type mix: " + n("MSQ") + " MSQ, " + n("NAT") + " NAT");
    bp.subjects.forEach(function (s) {
      var got = m.questions.filter(function (q) { return q.subject === s.id; }).reduce(function (a, q) { return a + q.marks; }, 0);
      assert.ok(got >= s.marks.min && got <= s.marks.max, "mock " + m.n + " " + s.id + " " + got);
    });
  });
  var g2 = C.mocksFromFile({ mocks: [{ n: 1, ids: [{ id: "nope" }] }] }, all);
  assert.ok(!g2.ready && g2.missing.nope);
});
var real = C.generateMocks(all, bp, 10);
console.log("real bank → mocks ready: " + real.ready + "; short by: " + JSON.stringify(real.missing));
console.log(ok + " tests passed");
