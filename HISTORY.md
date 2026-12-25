# History: run logs up to 2026-12-24

Moved here unchanged from `AGENTS.md` on 2026-12-25 to keep that file short. Read it only when you need to know how a lesson page or a question
source was made or checked. "Next" items in here are old: the current plan is in `AGENTS.md`. Names from before the 2026-12-25 redesign
(`practice.js`, `topic.js`, `practice.css`, `lvp-*` / `lvt-*` classes) no longer exist.

## Status
- 2026-12-16 R1: cs/ scaffold (roadmap, catalog with 114 topics, shared CSS/JS, hub + 7 subject indexes).
- 2026-12-16 R2: 13 OS pages built and verified — kernel-shell-system-calls, user-mode-kernel-mode, os-structures,
  types-of-os, process-and-pcb, process-states-schedulers, context-switch, cpu-scheduling-basics, fcfs, sjf-srtf,
  priority-scheduling, round-robin, hrrn, multilevel-queues (own MLFQ simulator inline), real-time-scheduling
  (RM/EDF simulator inline, port of gate-notes youtube/_shared/rt_sched.py) — plus `cs/assets/sched.js`.
  All commits local; **not pushed** (no push-ok.txt).
- 2026-12-16 R4 (first half): OS race-condition-critical-section … multilevel-paging (sync, deadlock, threads, fork,
  memory). Every lab engine was first run in node against the notes' verified answers / GATE answers (e.g. GATE 2013 x = 2,
  GATE 2003 only option B prints 001100110011, banker GATE 2014 only REQ2, textbook 16 safe sequences, GATE 2015 best fit).
  Not pushed (no push-ok.txt).
- R4 (cont.): all 36 OS topics are now built (threads … io-dma added: fork-tree, contiguous allocation, paging/TLB,
  multilevel paging, segmentation, demand paging, page replacement + Belady chart, working set, disk scheduling, inode
  calculator, DMA) and DBMS 1–4 (dbms-vs-file-system, three-schema-architecture, er-model, relationships-cardinality).
  Each page keeps its small engine inline; engines were checked in node against notes/GATE answers before use
  (e.g. textbook FIFO/LRU/OPT 15/12/9, GATE 2016 LIFO−OPT = 1, GATE 2014 MRU = OPT = 260, disk GATE 2009 = 119,
  GATE 2016 C-LOOK = 346, inode GATE 2012 = 35 KB, GATE 2019 ≈ 4.0 GB, best-fit GATE 2015 leaves 200 & 300 KB).
- R5b: DBMS 5 weak-entity-er-to-tables (ER DSL → tables converter; presets match the notes' 3/3/3/6 table counts), checked in
  the Claude Browser (stepper, PYQs, dark, 375 px, console clean). 41 of 114 pages built.
- R5c/R6: relational-model-keys, foreign-keys-integrity, relational-algebra, sql-basics, joins-division, sql-joins,
  sql-group-by-having, toc/strings-languages, toc/dfa-basics, algo/asymptotic-notation, loop-analysis,
  recurrences-master-theorem built (R6 used 4 parallel helper agents briefed by TASK FOLDER/AGENT-BRIEF.md; the
  coordinator checked each page in the Claude Browser — lab steps, PYQ card count = bank + inline, console clean — then
  updated catalog/sitemap/roadmap and committed). GATE PYQ banks (cs/data/pyq/) now on 33/36 OS pages. 53 of 129 pages built.
- R7 (2026-12-16 evening): 9 pages — toc/dfa-design (pattern → built → Moore-minimised DFA, brute-force check),
  dbms/tuple-relational-calculus (own TRC parser + row-by-row evaluator with ∃/∀ trace, unsafe-query detection),
  sql-subqueries and sql-nulls-views (generated with TASK FOLDER/pyq/dbms-sql-kit/gen.py + MiniSQL; frags saved in the kit),
  functional-dependencies-closure, candidate-keys, minimal-cover-equivalence, normal-forms, lossless-dependency-preserving
  (inline FD engines: closure, smallest-first key search, minimal cover, per-FD NF classification + partial-dependency
  scan, chase tableau + preservation test). Every engine was run in node against the notes / fdlib.py / GATE answers first.
  The FD-family PYQ split is recorded in TASK FOLDER/pyq/assign-dbms.md. 62 of 129 pages built.
- R8 (2026-12-17 night): 15 pages — all remaining DBMS (transactions-acid, schedules-serializability,
  recoverability, locking-2pl, timestamp-ordering, deadlock-wait-die-wound-wait, log-based-recovery,
  isolation-levels-mvcc, indexing-bplus-trees, hashing, NEW query-processing-join-cost) + algo simple-sorts,
  merge-sort, quick-sort, heap-sort. Each has its own inline engine (2-txn executor with crash/undo log; precedence
  graph + view-serializability brute force + schedule counter; reads-from/recoverability classifier; 2PL lock manager
  with 4 variants + deadlock detection; R-TS/W-TS + Thomas rule; wait-die/wound-wait/detection simulator; crash
  recovery with checkpoint and undo/redo lists; MVCC at 4 isolation levels; B+ tree insert/range query + order
  calculator; static/extendible hashing; join-cost calculator + block-read player; bar/tree sort steppers).
  All 77 GATE answers used were reproduced by these engines in node first. The DBMS subject is complete (31 pages).
  PYQ split recorded in TASK FOLDER/pyq/assign-dbms.md and assign-algo.md. 77 of 130 pages built.
- R8 skips (left out, key convention-dependent or ambiguous): GATE 2009 B+ tree max leaf splits (3 or 5 by split
  convention, key 4), GATE IT 2007 strict-2PL lock schemes (option images unclear), GATE 2006 query-plan comparison,
  GATE IT 2008 radix sort Θ(n log n) (base-dependent), GATE 1999 subjective B-tree derivation.
- R10 (2026-12-17 morning, no run-log line written): algo/growth-rate-ranking, floyd-warshall.
- R11 (2026-12-17 11:05–11:45): 7 algo pages — dynamic-programming-intro (Fibonacci call tree with/without memo +
  subset-sum / 0-1 knapsack / coin-change table filler), lcs (table + arrows + trace + all distinct LCSs + substring
  mode), matrix-chain (m/s tables by diagonal, every split k listed, Catalan count), minimum-spanning-tree (Kruskal with
  union-find components / Prim with crossing edges, brute-force MST counter; 42 GATE PYQs, figures redrawn as edge
  lists), backtracking-branch-bound (N-Queens board + FIFO B&B job-sequencing tree; no GATE question is mainly on it —
  practice only, says so), sum-of-subsets-graph-colouring (subset tree with both bounds, m-colouring + "find χ"; 16 GATE).
  Every engine was compared in node with brute force (random cases) and the notes' answers before use. 85 of 130 built.
- Next: algo/articulation-points-topological-sort, max-flow, then the syllabus algo pages (BFS/DFS, Dijkstra,
  greedy), DS, TOC, CD, COA; three-schema-architecture backfill done in R9; OS backfill for page-replacement,
  file-systems, disk-scheduling still open (see cs/ROADMAP.md).
- Skipped PYQ: GATE 2002 "which test identifies the BCNF vs the 3NF decomposition" (pool key 'lossless-join' is disputed).
- Open: `<pre>` code inside PYQ cards can widen the page on phones; some pages fix it locally
  (`.pyq-q pre { white-space: pre-wrap }`, `#pyq .pyq-card * { min-width: 0 }`) — move into cs.css with a version bump.
- PYQ honesty notes: questions whose year I'm not sure of are labelled "GATE CS (year not verified)" or carry no year;
  pages without a certain past-paper question say so and use "Practice — exam style".
- Gotcha: `CS.Stepper` renders once in its constructor — create it only after the data its render() reads exists.

- 2026-12-17 R12: ds/expression-trees committed (left uncommitted by a cut-off run); checked with node --check + headless Chrome only (Claude Browser denied this run — lab stepping, PYQ clicks and dark theme not checked interactively). Next: ds/bst-operations. Not pushed (no push-ok.txt).
- 2026-12-17 R13: ds/bst-operations (search/insert/delete succ|pred/range stepper, 17 GATE PYQs incl. GATE 2015 successor Q from the ds1 notes) and ds/bst-counting (search-path range checker + insertion-order/Catalan counter, 11 GATE PYQs). Checked: node --check, engines in node vs notes and brute force (all GATE answers reproduced), Claude Browser (labs stepped, PYQ answer + solution, dark, 375 px no overflow, console clean). The BST PYQs already on tree-from-traversals / binary-tree-formulas / growth-rate / recurrences / indexing pages were not duplicated. Stopped at weekly 88 %. Next: ds/arrays-address-calculation. Not pushed (no push-ok.txt).
## Verified (and how)
- Engine: node script compared `CSSched.run` with the notes' Python simulator on 21 notebook + GATE cases
  (Gantt + CT + RT identical); LRTF re-checked on GATE 2006 (avg TAT 13).
- R4 pages (Claude Browser was refused in the unattended run): verified with headless Chrome driven over CDP by a scratch
  script (`pagecheck.mjs`, reusing gate-notes youtube/_shared/cdp.mjs): it clicks the lab controls, steps the steppers to
  the end, reads the logs/results back as text, clicks a PYQ option, collects console errors (`window.__errs`), checks
  375 px overflow and takes light/dark/mobile screenshots that were looked at. Same coverage as before, no human browser.
- R2 pages: `node --check` on extracted inline scripts; opened in the Claude Browser at localhost:4173 —
  labs stepped to the end with numbers compared to the notes' worked examples / GATE answers, PYQ options and
  solutions clicked, dark theme screenshot, 375 px width has no horizontal overflow, console clean.
- R7 pages: node --check on extracted inline JS + bank files; Claude Browser at localhost:4173 — every preset stepped to
  the end and its result read back and compared, PYQ card count = bank + inline, PYQ option/NAT feedback clicked on some
  pages, dark theme + 375 px (scrollWidth 375) with screenshots, console clean (one NF-page crash found and fixed this way).
- R8 pages: same as R7 (node engine runs vs notes/GATE first; Claude Browser: presets stepped, PYQ cards = bank +
  inline, dark + 375 px scrollWidth 375, console clean). Bugs found this way and fixed: hashing SVG quote error,
  wait-die livelock in the scheduler (fair round-robin), recoverability verdict wording, input widths (cs.css sets
  `.cs-lab input[type=text]{width:64px}` — pages must override with `.cs-lab .x input[type=text]`).
- R11 pages: node --check on extracted inline JS + bank files; engines vs brute force in node (subset/knapsack 300 random,
  LCS all-distinct 200 random, MCM all bracketings, Kruskal = Prim = brute force 200 random graphs, job B&B 300 random,
  subset tree 300 random); every image-based GATE figure was downloaded, looked at, redrawn and re-solved by script.
  Claude Browser: presets stepped to the end and compared with notes/GATE answers, PYQ card count = bank + inline,
  NAT/option feedback clicked, dark + 375 px (scrollWidth = innerWidth), console clean. Bugs found and fixed: Stepper
  rendered before data (N-Queens), board column collapse, hidden label shown (display:flex beats [hidden]), narrow
  selects on phones, 3-char vertex-name limit.
- Not checked: real phones/Safari; keyboard-only use beyond ←/→ in labs; AdSense rendering.
- Page conventions: each topic page = hero + "Imagine" story + one SVG picture + 1–2 labs (CS.Stepper) +
  idea cards + why/practical/real-system box + common mistakes (incl. notebook corrections) + recap + PYQs last.
  Practice questions whose answers come from a lab state that in the solution, so the lab doubles as a check.

## Git rule and question-bank runs
Work on `main`, one commit per finished page, never rewrite history or force-push.

- 2026-12-22 (gate-pyq-practice run 1): practice/ engine + bank (924 PYQs) + blueprint built and checked in the Claude Browser;
  topbars got a "Practice" link (cs.js + ML pages), cs.js version bumped to 20261222a everywhere. Not pushed (no push-ok.txt).
  Same run, later: +54 PYQs (os disk-scheduling/page-replacement/virtual-memory, DS question-only topics) → 978 PYQs.
  Next: more PYQs per topic (P4), then GA / maths / DL / CN / C question-only topics (P5) so the full mocks can open.
  After editing any cs/data/pyq bank or practice/bank file: `python3 practice/tools/build_bank.py` (then the tests).
- 2026-12-22 (gate-pyq-practice run 3, 22:25–): question-only subjects started (P5): Computer Networks 11 topics / 192 PYQs and
  Digital Logic 3 topics / 108 PYQs in `practice/bank/cn|dl/` → bank 1278 PYQs / 110 topics. Gotchas: two items with the same
  first 160 chars of `q` in one topic are merged by build_bank (make each question text specific); GfG rows carrying a
  "(GATE 20xx | MCQ)" tag inside another year's quiz are mislabelled — skipped (practice/tools/skipped.txt).
  Later in run 3: General Aptitude (ga/ 3 topics, 181), Engineering + Discrete Maths (maths/ 7 topics, ~320), C programming
  (prog/c-programming, 64) → bank 1818 PYQs / 121 topics. Mocks still blocked by COA, CD, TOC (and a few 2-mark gaps):
  CD and COA have NO topic pages (cs/cd, cs/coa only have index.html) → their PYQs go into practice/bank/cd|coa/ as
  question-only topics; TOC got question-only topics decidability + grammars-cfl. End of run 3: 1920 PYQs / 123 topics.
  Verification scratch scripts live in /private/tmp/pyqcn (not kept); numpy is available via "gate notes/youtube/.venv/bin/python".
- 2026-12-23 (gate-pyq-practice run 4): CD question-only topics (practice/bank/cd/, 5 topics, 97) and COA (practice/bank/coa/, 4 topics,
  168) + dl/computer-arithmetic-floating-point (17) → 2202 PYQs / 133 topics. Bank items may carry `"pool": "<GfG row id>"` to pin
  the pool row (look-alike rows of one paper otherwise match the wrong row and get merged/dropped). Mocks are now blocked mainly by
  missing paper marks (only 12 papers have trusted question numbers) — short ~32 marked items. Browser check needs the site
  server: start preview "studio" from a session whose folder is this repo (a session in the notes repo cannot).
- 2026-12-23 (gate-pyq-practice run 5): **the 10 full mocks are open** (frozen in practice/data/mocks.json, 650 distinct PYQs).
  Marks for 2003–2009 CS + IT 2004–08 now come from those papers' official layouts (build_bank OLD_PAPERS: 90 Q = 30×1 + 60×2,
  85 Q = 20×1 + 65×2, 2009 60 Q = 20×1 + 40×2; GfG numbering checked by linked-answer pairs). build_bank no longer drops the
  second half of linked-answer pairs (dedup on full stem + options) and lists pool-row clashes for hand pinning
  (`python3 practice/tools/pin_pool.py FILE "text" ROWID`). Helpers: `practice/tools/append_js.py` (add items to a cs page bank,
  creates it with the header) and `append_bank.py` (question-only topics). New topics: os/file-systems bank (page now loads it),
  algo/np-completeness, algo/searching (question-only). GfG sometimes turns a NAT into MCQ with made-up options — write it as
  NAT when the paper had a blank (e.g. 2022 Q62/63). End of run 5: bank 2463 PYQs / 135 topics, 1521 with paper marks;
  the pool's remaining unused rows are mostly image questions and descriptive / out-of-syllabus ones (see practice/ROADMAP.md P4).
- 2026-12-23 (gate-pyq-practice run 6): `practice/tools/browser_check.mjs` = headless-Chrome (CDP) end-to-end check — starts serve.py on
  :4189, runs mock 1 (answer/mark/submit), compares the shown score with a hand calculation, checks history, redo-wrong, 375 px dark.
  Use it when the Claude Browser preview "studio" is not reachable (sessions opened in the notes repo). First run: all passed.
- 2026-12-23 (run 7): +49 DL image PYQs (figures viewed, redrawn as K-map/truth tables or described in words, answers by script) →
  bank 2521 PYQs / 135 topics, 1562 with paper marks (run 8, 2026-12-23: +4 disk-timing → 2525 / 1564; run 9: +18 CD, +23 COA, +56 maths/GA image PYQs → 2622 / 1631; run 10: +32 pre-2011 maths, +22 GA charts/tables, +3 DL image PYQs → 2679 / 1676; run 11: +109 PYQs (TOC/CN/algo/DS/C image rows, text leftovers, 1996–99) and 56 pins → 2788 / 1803; run 12: +11 (DBMS comparison count, TOC NFA figure, COA control/bbs/program, C by-reference, NP, grammars, DL switch) → 2799 / 1812; run 13: GATE CS 2016 Set 2 numbering checked → 1872 with marks; then official papers (IISc/IITR/IITG sites + Internet Archive copies of the IITKGP/IITK archives, saved in ~/.claude/scheduled-tasks/gate-pyq-practice/official-papers/) read by `practice/tools/official_marks.py` → `practice/tools/official_marks.json` → 2332 with marks (records carry "marks_src"); then (user links) every official CS paper 2007–2026 (IIT Madras Drive) + original papers 1991–2008 and official keys 2011–2025 (GfG page) saved in official-papers/iitm and gfg-originals; +47 PYQs from them → bank 2846, marks known 2379; `practice/tools/official_missing.py` lists official questions not in the bank. 2003–2026 + IT 2004–08 are complete except out-of-syllabus (SE/web/numerical), spatial GA puzzles and a few key disagreements (skipped.txt). Later the same day: learn pages link to their practice pages; GATE 2026 marks conflicts fixed from the official papers (mocks re-made, seed lv-gate-mock-v2); 1996–2002 marks from the original papers via `practice/tools/old_marks.py` → 2650 with marks (173 unknown). Open: GATE 1991–1995 (not in any pool, no official keys); most leftover pool rows are unpinned duplicates — check label + topic first). Skips with reasons in practice/tools/skipped.txt.
- 2026-12-23 (run 14): bank 3025 PYQs / 135 topics, 2761 with paper marks. +136 GATE CS 1991–1995 and +19 GATE IT 2004–08 from the original papers
  (`src: official:GATE <year> … original paper (scan) Q.n`; no official keys exist before 1996, so these are solved here, shown on topic pages and never used
  in the mocks), +24 figure questions. `blueprint.py` takes marks + subject from the bank (run build_bank.py first) → 18 papers; `recentTypes` = MCQ/MSQ/NAT shares
  of the 2021+ papers, used by `pickWithTypes` in practice-core.js. Mocks re-made with seed lv-gate-mock-v3. The pool and the original papers are used up:
  no GATE item is open since run 16 (last 9 GA spatial figures added → bank 3040; run 15 added 6, figures as inline currentColor SVG inside `q`, lettered shapes + options "Shape A"…); then the Bank SO IT phase (cs/BANK-SO-PLAN.md).
- 2026-12-23 (run 11): `practice/tools/pin_pool.py` also pins items inside inline `pyq-data` blocks of `cs/<s>/<t>.html` (sets the gfg src and "Set n" from the pool row, keeps the one-item-per-line layout). build_bank reads GATE 2026 stem marks tags; title/stem conflicts keep the title (frozen mocks) and go to `practice/tools/marks-conflicts.txt`. The GfG pool is nearly used up: what is left is software engineering, descriptive 1996–99 rows, 8085/numerical methods and ~40 hard image rows.
