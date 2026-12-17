# Learn Visually (learnvisually.fun) — agent context

## What this is
Static site of interactive lessons, deployed by GitHub Pages from `main` of
`lovepreet-dev-dev/learnvisually` (custom domain learnvisually.fun — **pushing main = going live**).
Two parts: the original **Machine Learning Studio** (ML pages) and, since 2026-12-16, a **Computer Science**
section under `cs/` for GATE CS / UGC NET / bank SO IT aspirants, built from the owner's digitized notes
(source repo `~/Desktop/gate notes`, read-only from here).

## Five rules
1. Run: `python3 serve.py` → http://localhost:4173. Checks: `node --check` on every JS file you touched
   (inline scripts: extract to a temp file first) + open the page in a browser (console clean, labs step, dark theme, 375 px).
2. Never touch: `neural/` (prototype provenance), `ad/`, `.git/`.
3. Ask before adding a new package or dependency.
4. Naming/style: kebab-case file names; vanilla JS in IIFEs, no frameworks/build step.
   Colours only through CSS variables from `assets/styles.css` (no inline hex colours), works in light + dark.
5. Run the tests before you say it's done.

## Layout
- `index.html`, `pages/*.html`, `assets/*` — ML Studio (see README.md). Only change made by the CS work:
  a "Computer Science" topbar link + sitemap entries.
- `cs/ROADMAP.md` — CS topic queue with statuses (`[ ]`, `[~] note`, `[x] (commit)`) and the run log.
- `cs/assets/cs-catalog.js` — `window.CSCatalog` {subjects, topics}; set `built:true` when a page is finished.
- `cs/assets/cs.css` — CS styles on top of `assets/styles.css` tokens (responsive, reduced motion).
- `cs/assets/cs.js` — injects topbar + breadcrumbs + theme toggle, subject sidebar, on-page contents
  (from `section[id] > h2`), prev/next among built topics, `CS.Stepper` (Step/Play/Pause/Reset/speed, ←/→),
  and the PYQ widget: merges the page's inline `<script type="application/json" class="pyq-data">` with the shared bank
  `window.CSPyqBank["<subject>/<slug>"]`; filter chips with counts; real papers sorted by exam then newest year;
  MCQ, MSQ (answer array) and NAT (`"nat":[min,max]` → input box) questions.
- `cs/data/pyq/<subject>/<slug>.js` — the PYQ bank for one topic (GATE questions from the internet, reworded, answers
  checked). A page loads it with `<script defer src="../../cs/data/pyq/<subject>/<slug>.js?v=…">` before cs.js.
- `cs/assets/sync-lab.js` — shared two-process synchronization lab `CSSync.lab(el, {algos, start})` + engine `CSSync.make(algo)`:
  algorithms are small line programs (rem / set / spin / go / cs); "Check all three requirements" explores every reachable
  state and reports mutual exclusion / progress / bounded waiting with a replayable counterexample. Used by
  software-sync-peterson (lock/turn/flag/Peterson/GATE 2010) and hardware-sync-tsl (TSL/Swap/GATE 2012 FAA/ticket lock).
  Its styles (`.ps-*`) live in cs.css. Other sync/deadlock/memory pages keep their (small) engines inline.
- `cs/assets/sched.js` — shared CPU-scheduling engine `CSSched.run(procs, algo, {q, high})` (fcfs, sjf, srtf, ljf,
  lrtf, prio, prio-p, rr, hrrn) + `CSSched.lab(el, cfg)` widget (editable table, presets, animated Gantt, per-step
  "why" log, CT/TAT/WT/RT table). Port of the notes' `notes-src/os2/sched.py`: same tie rules (key, then arrival, then
  list order; RR queues new arrivals before the preempted process). Used by every scheduling page.
- `cs/index.html` hub, `cs/<subject>/index.html` topic lists (subjects: os, dbms, algo, ds, toc, cd, coa),
  `cs/<subject>/<slug>.html` topic pages (body `data-cs-root="../../" data-cs-subject data-cs-slug`, content in `.cs-layout > .cs-main`).

## Key decisions
- CS pages do not load the ML `site-nav.js` (it is driven by the ML catalog); `cs.js` has its own topbar/theme toggle
  using the same `mls-theme` localStorage key.
- PYQ honesty: a question gets an exam + year label only if it comes from the verified notes or is certain;
  everything else is grouped as "Practice — exam style (not from a paper)".
- PYQs from the internet (user, 2026-12-16): every page carries ALL PYQs of its topic. GATE CS 1996–2026 + GATE IT
  2004–2008 papers were bulk-downloaded from GeeksforGeeks' year-wise GATE quizzes (year comes from the paper) into the
  task folder `~/.claude/scheduled-tasks/learnvisually-cs-pages/pyq/` (private; not in this repo), indexed and sorted
  into topics. Questions are REWORDED (no third-party text or solutions copied), keep the paper's numbers/options, and are
  solved + checked here before going into the bank. GATE Overflow is behind a Cloudflare bot check — not used.
  UGC NET/ISRO/bank papers: still from the notes only; a year-labelled online source is an open item.
- Built by the scheduled task `learnvisually-cs-pages` (every 30 min, stops near usage limits); it pushes only when
  `~/.claude/scheduled-tasks/learnvisually-cs-pages/push-ok.txt` exists.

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

## Git
Work on `main`, one commit per finished page, never rewrite history or force-push.
