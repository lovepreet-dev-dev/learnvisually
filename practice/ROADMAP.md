# GATE practice — queue + run log

Plan: `cs/PRACTICE-PLAN.md`. Statuses: `[ ]` to do · `[~] note` started · `[x] (commit)` done.
Built by scheduled task `gate-pyq-practice` (state in `~/.claude/scheduled-tasks/gate-pyq-practice/`).

## P1 · Question bank
- [x] (d2ec3f4) `practice/tools/build_bank.py` — migrates `cs/data/pyq/*.js` + real-exam inline `pyq-data` items into
  `practice/data/<subject>/<topic>.json` (924 PYQs, 91 topics; Practice items stay on the pages only).
  Marks from the paper's question number on papers whose numbering checks out (2010–13 GA-last, 2016-1, 2017–23, 2025);
  264 known, rest `marks: null` (list in `practice/tools/marks-unknown.txt`).
- [ ] marks for 2014–2015, 2024 and pre-2010 papers (official keys on IIT sites give question numbers + marks) → fewer nulls
- [ ] 31 bank items not matched to a pool row (`practice/tools/pool-unmatched.txt`): check by hand
- [ ] topic pages read `practice/data` instead of `cs/data/pyq` (today both exist; build_bank regenerates practice/data — re-run it after editing a cs bank)

## P2 · GATE pattern
- [x] (d2ec3f4) `practice/tools/blueprint.py` → `practice/data/blueprint.json` (subject questions/marks mean + range from 2014–2026,
  type mix, GfG subtopic counts, mock target marks GA 15 · maths 13 · DL 6 · COA 9 · C 8 · DS 5 · algo 7 · TOC 10 · CD 5 · OS 7 · DBMS 7 · CN 8)
- [ ] marks only from 6 fully numbered papers — recompute when more paper marks are known

## P3 · Engine
- [x] (554d9eb) `practice/assets/practice-core.js` (scoring, generator, sets, storage, calculator) + `node practice/tools/test_core.js` (10 tests)
- [x] (c042d4a) pages: index (hub, topic sets, subject test, redo wrong, bookmarks, export/import), test (runner), mock, history;
  Practice link in all topbars; sitemap
- [ ] full mocks open automatically once the bank has enough marked GATE PYQs per subject (mock.html lists what is short)

## P4 · All PYQs for topics already on the site
- [x] (227ff48) os/disk-scheduling +14 (new bank file, page loads it)
- [x] (c7ee5f2) os/page-replacement +13 (new bank file), os/virtual-memory-page-faults +2
- [x] (dc0ab6a) ds/bst-counting +1; os deadlock topics checked — already complete (1 skip)
- [ ] next: dbms (relational-algebra, indexing-bplus-trees, normal-forms…), toc (dfa-*), algo, remaining os (fork-ipc, io-dma)
- [ ] helper used: a scratch script lists pool rows of a subject not close (token Jaccard ≥ 0.4) to any bank item — it is weak against
      rewording, so ALWAYS grep the labels of the topic's bank before adding (IT 2005 / 1997 BST items were already there)
- [ ] go topic by topic through the pool (index.json, subj + meta), add every missing GATE PYQ (reworded, solved, checked)
      into `cs/data/pyq/<s>/<slug>.js`, then re-run build_bank.py

## P5 · Question-only topics for subjects not on the site
- [x] (dc0ab6a) mechanism: `practice/bank/<subject>/<topic>.json` = {"title", "questions": [same item format as cs banks]} → build_bank;
  hub shows them as "questions only" (no page link). DS started: heaps 9, hashing 5, stacks-queues 5, linked-lists 2, avl-trees 3
- [ ] DS image questions still open (see practice/tools/skipped.txt "todo (images)")
- [ ] General Aptitude · Engineering + Discrete Maths · Digital Logic · Computer Networks · C programming · missing DS/TOC/CD/COA topics
      (bank files go straight into `practice/data/<subject>/<topic>.json`; topic sets list them; no explainer pages)

## P6 · Later
- [ ] ISRO and UGC NET year-labelled papers (official PDFs + keys)

## Run log
- 2026-12-22 21:42–22:10 · P1–P3 · first run (user started it by hand; asked for night windows to run from the start — SKILL.md gate updated until 2026-12-23 10:30): bank migrated (924 PYQs / 91 topics, 264 with paper marks), blueprint computed, engine + 4 pages built · checks: node --check all JS, test_core.js 10/10, JSON parse, Claude Browser: set test started/answered/marked/submitted (score 0.67 = 1 − ⅓ ✓), redo-wrong shows 1, history + trend, calculator 2^10+sqrt(16)=1028, dark + 375 px no overflow, console clean · next: P4 (more PYQs per topic) / P5 (GA, maths, DL, CN, C — mocks need them) · 5h usage 21 % · not pushed (no push-ok.txt)
- 2026-12-22 22:00–22:20 · P4/P5 · disk-scheduling +14, page-replacement +13, virtual-memory +2, bst-counting +1, DS question-only topics +24 (heaps 9, hashing 5, stacks-queues 5, linked-lists 2, AVL 3); bank now 978 PYQs / 96 topics (306 with paper marks) · checks: every numerical simulated in /private/tmp scratch scripts (disk SSTF/LOOK, page replacement FIFO/LRU/OPT/look-ahead, heaps, hashing, BST), node --check, test_core 10/10, Claude Browser: disk + page-replacement pages render all cards (2025 frame table redrawn as HTML), hashing question-only set runs, console clean · skips in practice/tools/skipped.txt (4 disputed + image todo) · next: P4 dbms/toc/algo, then P5 GA/maths/DL/CN/C · 5h usage 26 % · not pushed (no push-ok.txt)
