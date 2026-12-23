/* Freeze the 10 fixed GATE CSE mocks into practice/data/mocks.json (run from the repo root):
     node practice/tools/make_mocks.js          → writes the file (refuses if the bank cannot fill them)
   The pages use this list, so adding PYQs to the bank later does not change Mock 1–10 under anyone's history.
   Re-run only on purpose (e.g. a new mock series); bump SEED then, and say so in practice/ROADMAP.md. */
"use strict";
var fs = require("fs"), path = require("path"), assert = require("assert");
var C = require("../assets/practice-core.js");
var ROOT = path.join(__dirname, "..", ".."), D = path.join(ROOT, "practice", "data");
var SEED = "lv-gate-mock-v3"; // v2 2026-12-23: official GATE 2026 marks corrected 8 questions (3 were in v1 mocks); v2 never went live
// v3 2026-12-23: blueprint from 18 papers instead of 6 (maths 14, algo 9, toc 8, prog 6 …) and the MCQ/MSQ/NAT mix of the 2021+ papers
var FIRST_YEAR = 1996; // 1991–1995 papers have no official or published key → topic sets only, not in the mocks
var bp = JSON.parse(fs.readFileSync(path.join(D, "blueprint.json"), "utf8"));
var all = [];
JSON.parse(fs.readFileSync(path.join(D, "index.json"), "utf8")).forEach(function (e) {
  JSON.parse(fs.readFileSync(path.join(D, e.subject, e.topic + ".json"), "utf8")).forEach(function (q) { if (q.year >= FIRST_YEAR) all.push(q); });
});
var g = C.generateMocks(all, bp, 10, SEED);
assert.ok(g.ready, "bank cannot fill the mocks: " + JSON.stringify(g.missing));
var seen = {};
g.mocks.forEach(function (m) {
  var marks = m.questions.reduce(function (a, q) { return a + q.marks; }, 0);
  var ga = m.questions.filter(function (q) { return q.subject === "ga"; });
  assert.strictEqual(m.questions.length, 65); assert.strictEqual(marks, 100);
  assert.strictEqual(ga.length, 10); assert.strictEqual(ga.filter(function (q) { return q.marks === 1; }).length, 5);
  m.questions.forEach(function (q) { assert.ok(/^GATE/.test(q.exam), q.id); assert.ok(!seen[q.id], "repeat " + q.id); seen[q.id] = 1; });
});
var out = { seed: SEED, made: new Date().toISOString().slice(0, 10), note: "10 fixed GATE CSE mocks: real GATE PYQs only, 65 Q / 100 marks each, no repeats",
  mocks: g.mocks.map(function (m) { return { n: m.n, ids: m.questions.map(function (q) { return { id: q.id, s: q.subject, t: q.topic }; }) }; }) };
fs.writeFileSync(path.join(D, "mocks.json"), JSON.stringify(out) + "\n");
console.log("wrote practice/data/mocks.json: " + out.mocks.length + " mocks, " + Object.keys(seen).length + " distinct questions");
