# GATE practice — queue + run log

Plan: `cs/PRACTICE-PLAN.md`. Statuses: `[ ]` to do · `[~] note` started · `[x] (commit)` done.
Built by scheduled task `gate-pyq-practice` (state in `~/.claude/scheduled-tasks/gate-pyq-practice/`).

## P1 · Question bank
- [x] (d2ec3f4) `practice/tools/build_bank.py` — migrates `cs/data/pyq/*.js` + real-exam inline `pyq-data` items into
  `practice/data/<subject>/<topic>.json` (924 PYQs, 91 topics; Practice items stay on the pages only).
  Marks from the paper's question number on papers whose numbering checks out (2010–13 GA-last, 2016-1, 2017–23, 2025);
  264 known, rest `marks: null` (list in `practice/tools/marks-unknown.txt`).
- [x] (0fc1bbb) marks for 2003–2009 CS + IT 2004–08 from the official paper layouts (numbering checked) → marks known 806 → 1389
- [ ] marks for 2014–2015 and 2024 papers (GfG numbering does not follow the paper there; needs official question papers) and 1996–2002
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
- [x] (a8cdc19, 22c7ed7) the 10 full mocks are open and FROZEN in practice/data/mocks.json (make_mocks.js; test_core checks they resolve)
- [x] (cbf6437) build_bank keeps both halves of linked-answer pairs (+10 recovered); pool-row clashes listed for pinning (pin_pool.py)
- [x] (this run) browser check of a full mock: `node practice/tools/browser_check.mjs [outdir]` (headless Chrome via CDP + serve.py :4189) —
  mock 1 started, 4 right / 4 wrong / 1 marked, submitted: 1.67 / 100 = hand-computed 4 − ⅓ − 3×⅔ ✓, attempt saved, history row, redo-wrong (4), 375 px dark no overflow

## P4 · All PYQs for topics already on the site
- [x] (227ff48) os/disk-scheduling +14 (new bank file, page loads it)
- [x] (c7ee5f2) os/page-replacement +13 (new bank file), os/virtual-memory-page-faults +2
- [x] (dc0ab6a) ds/bst-counting +1; os deadlock topics checked — already complete (1 skip)
- [x] (d72820e, 8e7efdd) OS +14 (new file-systems bank 10, page-replacement, disk-scheduling, io-dma); DBMS +4 (normal forms, lossless)
- [x] (7eccadf, 4e89a1b) TOC +25 (dfa-basics 9, dfa-design 4, grammars-cfl 12)
- [x] (3cc4234) algo/DS +10 (new algo/searching topic, sorts, arrays, DP, asymptotic); (7dbd383) new algo/np-completeness 7
- [x] (d35329e … 854a650) DS stacks-queues +11, linked-lists +3, hashing +7 (→ 16), trees/arrays +6; CN security/base64 +2; DL arithmetic +3
- [x] (3242ab6 … 8ab8468) C programming +37 (2000–2017, IT 2004–07; all compiled with clang or traced) → 131
- [x] (47e77af) GATE CS 2026 rows left over: +15 (CN 8, maths 4, C 3)
- [x] (26f3634, ead1d1b, 0b06b76, 49ee3f7) GATE CS 1996–1999 MCQs: +66 (maths ~35, DL ~12, CD ~9, TOC, DBMS, OS, DS, algo)
- [ ] what is left in the pool is mostly IMAGE rows (~300: download, look, redraw) and descriptive / out-of-syllabus rows (8085, numerical
      methods, software engineering) — method to list them: compare pool ids with the trailing id of practice/data records, minus
      skipped.txt, then a same-year token-similarity check (hash-id records hide some already-used rows, so grep the topic first)
- [ ] helper used: a scratch script lists pool rows of a subject not close (token Jaccard ≥ 0.4) to any bank item — it is weak against
      rewording, so ALWAYS grep the labels of the topic's bank before adding (IT 2005 / 1997 BST items were already there)
- [ ] go topic by topic through the pool (index.json, subj + meta), add every missing GATE PYQ (reworded, solved, checked)
      into `cs/data/pyq/<s>/<slug>.js`, then re-run build_bank.py

## P5 · Question-only topics for subjects not on the site
- [x] (dc0ab6a) mechanism: `practice/bank/<subject>/<topic>.json` = {"title", "questions": [same item format as cs banks]} → build_bank;
  hub shows them as "questions only" (no page link). DS started: heaps 9, hashing 5, stacks-queues 5, linked-lists 2, avl-trees 3
- [x] (6bf9f7d, 2dabcf2) DS heaps +23 (→ 32), hashing +4 (→ 9)
- [ ] DS image questions still open (see practice/tools/skipped.txt "todo (images)")
- [x] (f7750a7 … ec9f9b1) Computer Networks: 11 question-only topics, 192 GATE PYQs — ip-addressing-subnetting 21, ip-fragmentation 10,
  flow-control-sliding-window 20, tcp-congestion-control 10, tcp-udp 19, mac-ethernet 24, framing-error-detection 14,
  network-layer-routing 25, application-layer 30, delays-switching 11, network-security 8 (all numericals by script in /private/tmp/pyqcn)
- [x] (this run) CN image rows +9: 2003 3076, 2004 6612/6613, 2007 3063, 2013 157654, 2014 3067, 2021 3163, 2022 9937, 2025 144479 (figures viewed,
      redrawn as tables/words; numericals in check.py); skipped 3066, 144502 (disputed), 3070/3071 (figure) — see skipped.txt
- [ ] CN image questions left (~10: routing tables/DV figures 7600 10407 13868 7857 8241 4888 4839 6671 10409 3615/3616, bridges 3070/3071,
      2003 3076, 2004 6612/6613, 2007 3063, 2013 157654, 2014 3066/3067, 2021 3163 Hamming, 2022 9937, 2025 144502/144479, IT 2008 3095/6697/6741)
- [x] (4082f43, 2b988d1, 911237e) Digital Logic: number-systems 43, boolean-algebra-minimization 31, circuits 34 (108 PYQs; truth tables /
  Quine–McCluskey / simulation by script)
- [~] (1dff9da, 73b5f66) DL image questions: 49 of 64 added (circuits 36, boolean/K-maps 9, arithmetic 3, number systems 1); left: 5602 5607 5610 5587 5569
      144507 12053 (disputed/unclear, skipped.txt), 5802 8242 8258 (picture options), 5629 5643 5644 8223 8228 not viewed; + 5 whose figure is missing from the text
- [x] (9f6a27a, 3ad6148, 3b3403a) General Aptitude: quantitative-aptitude 75, logical-reasoning 34, verbal-aptitude 72 (181 PYQs from the
  2010–2025 GA sections; pre-2010 'aptitude' rows and CS-section numericals left for maths). GA now short only 2 two-mark items for mocks
- [ ] GA image questions (~50: spatial/charts) + truncated rows (skipped.txt)
- [x] (0b5c639 … 5646b99) Engineering + Discrete Maths: linear-algebra 48, probability 70, calculus 44, sets-relations-combinatorics 64,
  logic 33 (259 PYQs; numpy / fractions / enumeration / truth tables). Maths now short only 7 two-mark items for mocks
- [ ] Maths: graph theory (74 rows, many with figures) and group theory (21) still to add; maths image questions
- [~] (this run) maths image rows 2016–2025: +34 (linear-algebra 10, probability 7, calculus 6, sets-relations-combinatorics 5, logic 2,
      graph-theory 2, ga/quantitative-aptitude 2); ~66 pre-2016 maths image rows still to view (list: image rows with 'math' in meta, not in bank)
- [x] (6b87b8e) Maths graph-theory 48 + group-theory 18
- [~] (77be083, 02668b3) C programming: c-programming 64 PYQs (2014–2025; every output compiled + run with clang); pre-2014 C rows (~90) still to add
- [x] (af163d4) C programming +20 (2008–2013) → c-programming 83
- [x] (6b3045b, 4da78e0) TOC question-only topics: decidability 46, grammars-cfl 42 (TOC now short only 3 two-mark items)
- [x] (ee0e2d3) Compiler Design question-only topics: phases-lexical-runtime 21, parsing-top-down 20, parsing-bottom-up 26,
  syntax-directed-translation 11, intermediate-code-optimization 19 (97 PYQs; LR/LL tables, lexers, SDTs by script)
- [x] (99b6eea, 5171f3c) COA question-only topics: cache-memory 61, memory-io-interrupts-dma 26, pipelining-performance 46,
  instructions-addressing-control 35 (168 PYQs; cache/pipeline simulated) + DL computer-arithmetic-floating-point 17 (IEEE-754 via struct)
- [ ] mocks still short (marked GATE PYQs only): dl 2-mark 6, coa 1-mark 7, prog 1-mark 4 / 2-mark 2, ds 2-mark 4, cd 2-mark 3,
      toc 2-mark 3, ga 2-mark 2, maths 2-mark 1 → either add PYQs from the numbered papers (2016–2023, 2025, 2026) for these, or
      get paper question numbers for 2014–2015 / 2024 so more existing items get marks (1400 GATE items still "marks": null)
- [x] (d289fe6) COA disk-timing rows 157401 14021 8227 4072 → os/disk-scheduling bank (+4, now 20)
- [x] (this run) CD image rows: +18 (parsing-top-down 5, phases-lexical-runtime 4, intermediate-code-optimization 3,
      syntax-directed-translation 5, toc/grammars-cfl 1); skipped 6171 (disputed), 4807 (figure 404), 12046 (figure ≠ key)
- [x] (this run) COA image rows: +23 (instructions-addressing-control 9, pipelining-performance 6, cache-memory 4, memory-io 1,
      dl/computer-arithmetic-floating-point 3); skipped 5673 (figure 404), 8693, 7506, 7440 (dup), 8222 (garbled figure); 6393 4882 5801 were already skip-listed
- [~] (checked 2026-12-23: every non-image TOC DFA/regular row in the pool is already in the bank — 5847 5860 4676 5845 144622 144543 matched by label; left only 5889 1997 descriptive, 5965 2002 PDA tuple, 5817 2007 linked to an image row) TOC remaining rows: dfa-product-minimization 12, dfa-basics 6, dfa-design 3 (belong on existing toc pages → cs/data/pyq/toc/*.js), CYK
      (bank files go straight into `practice/data/<subject>/<topic>.json`; topic sets list them; no explainer pages)

## P6 · Later
- [ ] ISRO and UGC NET year-labelled papers (official PDFs + keys)

## Run log
- 2026-12-22 21:42–22:10 · P1–P3 · first run (user started it by hand; asked for night windows to run from the start — SKILL.md gate updated until 2026-12-23 10:30): bank migrated (924 PYQs / 91 topics, 264 with paper marks), blueprint computed, engine + 4 pages built · checks: node --check all JS, test_core.js 10/10, JSON parse, Claude Browser: set test started/answered/marked/submitted (score 0.67 = 1 − ⅓ ✓), redo-wrong shows 1, history + trend, calculator 2^10+sqrt(16)=1028, dark + 375 px no overflow, console clean · next: P4 (more PYQs per topic) / P5 (GA, maths, DL, CN, C — mocks need them) · 5h usage 21 % · not pushed (no push-ok.txt)
- 2026-12-22 22:00–22:20 · P4/P5 · disk-scheduling +14, page-replacement +13, virtual-memory +2, bst-counting +1, DS question-only topics +24 (heaps 9, hashing 5, stacks-queues 5, linked-lists 2, AVL 3); bank now 978 PYQs / 96 topics (306 with paper marks) · checks: every numerical simulated in /private/tmp scratch scripts (disk SSTF/LOOK, page replacement FIFO/LRU/OPT/look-ahead, heaps, hashing, BST), node --check, test_core 10/10, Claude Browser: disk + page-replacement pages render all cards (2025 frame table redrawn as HTML), hashing question-only set runs, console clean · skips in practice/tools/skipped.txt (4 disputed + image todo) · next: P4 dbms/toc/algo, then P5 GA/maths/DL/CN/C · 5h usage 26 % · not pushed (no push-ok.txt)
- 2026-12-22 22:25–22:55 · P5 · question-only subjects: CN 11 topics / 192 PYQs (ip-addressing 21, fragmentation 10, flow-control 20, tcp-congestion 10, tcp-udp 19, mac-ethernet 24, framing-error 14, network-layer 25, application-layer 30, delays 11, security 8), DL 3 topics / 108 (number-systems 43, boolean 31, circuits 34), GA 3 topics / 181 (quant 75, logical 34, verbal 72) → bank 1457 PYQs / 113 topics (515 with paper marks); mocks now short only in maths, COA, C, CD, TOC, DL 2-mark, DS 2-mark, GA 2-mark (2) · checks: every numerical by script in /private/tmp/pyqcn (subnetting via ipaddress, fragmentation/GBN/CSMA/CRC/Hamming simulators, truth tables + Quine–McCluskey, puzzles brute-forced), node test_core 10/10, JSON parse, Claude Browser: CN/GA/DL sets started, answered, submitted (+2 right 2-mark, −0.33 wrong 1-mark), redo-wrong (1), history rows, dark + 375 px no overflow, console clean; ~25 doubtful/mislabelled/truncated pool rows skipped (practice/tools/skipped.txt) · next: Engineering + Discrete Maths, then C programming, COA/CD/TOC 2-mark gaps · 5h usage 44 % · not pushed (no push-ok.txt)
- 2026-12-22 22:55–23:10 · P5 · maths: linear-algebra 48, probability 70, calculus 44, sets-relations-combinatorics 64, logic 33 → bank 1715 PYQs / 118 topics · checks: numpy (det/eig/rank/LU), exact fractions + enumeration, truth tables, test_core 10/10 · 4 more disputed rows skipped · 5h usage 52 % · not pushed
- 2026-12-22 23:10–23:30 · P5 · maths graph-theory 48 (10 merged into algo pages) + group-theory 18; C programming 64 (8 merged into ds/algo pages) → bank 1818 PYQs / 121 topics (653 with paper marks) · checks: clang compile+run of every C output (/private/tmp/pyqcn/c), brute-force graph counts, test_core 10/10, JSON parse · next: C pre-2014, then COA/CD/TOC 2-mark gaps (existing topic pages, P4) so the 10 mocks can open · 5h usage 58 % · not pushed (no push-ok.txt)
- 2026-12-22 23:30–23:45 · P5 · C +20 (2008–2013) → 83; TOC decidability 46 + grammars-cfl 42 → bank 1920 PYQs / 123 topics (699 with paper marks); run 3 total: +~860 PYQs (CN 192, DL 108, GA 181, maths ~320, C 83, TOC 88) · checks: clang compile+run, closure/Rice/pumping arguments, test_core 10/10, JSON parse, Claude Browser: C set renders <pre> code with no overflow (1009 px < 1024), console clean, earlier this run: set start/answer/submit/score, redo-wrong, history, dark + 375 px · ~45 rows skipped as disputed/truncated/mislabelled (practice/tools/skipped.txt) · next: CD + COA question-only topics so the 10 fixed mocks can open · 5h usage 62 % · not pushed (no push-ok.txt)
- 2026-12-22 23:40 – 12-23 00:40 · P5 · Compiler Design 5 question-only topics / 97 PYQs; COA 4 topics / 168 (cache 61, memory-io 26, pipelining 46, instructions 35); DL computer-arithmetic-floating-point 17 → bank 2202 PYQs / 133 topics (806 with paper marks); build_bank honours a pinned "pool" row id (two look-alike rows had merged) · checks: LR(0)/SLR/LR(1)/LALR item-set builder, LL(1) tables, parse-tree counter (ambiguity), regex lexers, cache/LRU simulator, pipeline timing simulator, IEEE-754 via struct, test_core 10/10, JSON parse, HTML balance + answer-index check on all 282 new records; Claude Browser NOT used (no server on :4173 and this session's launch.json is the notes repo's — nothing rendered/clicked this run) · ~25 rows skipped (key mismatch / figure / garbled, practice/tools/skipped.txt) · mocks short only ~32 marked items in 8 subject/mark cells · next: fill those cells or get 2014/15/2024 marks, then open mocks · 5h usage ~15 % · not pushed (no push-ok.txt)
- 2026-12-23 00:25–01:20 · P1/P3/P4/P5 · marks for 2003–09 + IT papers (806 → 1458 known); **10 full mocks open + frozen** (mocks.json); build_bank fixes (linked pairs kept, +10 recovered; clash list + pin_pool.py); +104 PYQs: OS 14 (file-systems bank 10), DBMS 4, TOC 25, algo 21 (np-completeness 7, searching 4), DS heaps 23 + hashing 4, C 5, GA 2 → 2306 PYQs / 135 topics · checks: test_core 11/11 (incl. frozen mocks 10 × 65 Q / 100 marks, no repeats, deterministic), node --check, JSON parse, every numerical by script (LRU, B+ splits, Myhill–Nerode, heaps, probing, binary search runs, clang); ~30 rows skipped as disputed/garbled (skipped.txt); Claude Browser NOT used (no studio server from this session) · next: DS stacks/queues/linked lists/trees rows, algo greedy/graph rows, image rows; browser check of a mock · 5h usage ~40 % · not pushed (no push-ok.txt)
- 2026-12-23 01:20–02:05 · P4/P5 (same run, continued) · +157 PYQs: DS stacks/queues/lists/hashing/trees 27, C 37, GATE 2026 15, 1996–99 66, misc 12 → bank 2463 PYQs / 135 topics (1521 with paper marks); run 5 total +261 PYQs, mocks open + frozen · checks: test_core 11/11 after every batch (frozen mocks still resolve), node --check on every touched JS, JSON parse + record-field check (0 bad), clang compile+run of every C output (/private/tmp/pyqcn/c5, c6), Python checks for every numeric (heaps, probing, CRC, CIDR, Booth, Hasse, tautologies, counting); ~35 more rows skipped as disputed/garbled/obsolete (skipped.txt) · browser NOT checked (this session cannot start the site server) · next: image rows; marks for 2014–15/2024; browser check of a mock from a session opened in this repo · 5h usage 53 % · not pushed (no push-ok.txt)
- 2026-12-23 01:40–01:55 · P3/P5 · new `practice/tools/browser_check.mjs` (headless Chrome via CDP + serve.py :4189): mock 1 started, Q1–4 right, Q5–8 wrong, Q7 marked, submitted → 1.67 / 100 = hand calc 4 − ⅓ − 3×⅔ ✓, attempt saved, history row, redo-wrong (4), 375 px dark scrollWidth 375, console clean (only favicon 404) — P3 browser item done; CN image rows +9 (flow-control 2, ip-fragmentation 2, network-layer-routing 2, delays-switching 1, framing-error-detection 1, ip-addressing-subnetting 1) → bank 2472 PYQs / 135 topics · checks: figures downloaded + viewed, numericals by script (throughput, fragments, window bits, store-and-forward, Hamming parity), build_bank, test_core 11/11 (frozen mocks resolve), JSON parse, headless render of the Hamming table (fixed uppercase th → bold td); skipped 3066 + 144502 (disputed keys), 3070/3071 (figure) · next: remaining CN/DL/GA/COA image rows; marks for 2014–15/2024 · 5h usage 58 % · not pushed (no push-ok.txt)
- 2026-12-23 02:10–02:30 · P5 · DL image rows: +49 PYQs (circuits 26+10, boolean-algebra-minimization 7+2, computer-arithmetic 2+1, number-systems 1; GATE CS 2000–2026 + IT 2005/06) → bank 2521 PYQs / 135 topics (1562 with paper marks) · checks: every figure downloaded (sips → png) and viewed, redrawn as K-map/truth tables or described in words; answers by script in /private/tmp/pyqdl/chk (truth tables, K-map cover + exact min-literal search, prime/essential implicants, flip-flop/MUX simulation, 3-bit carry and 4-bit overflow exhaustive), HTML balance + answer index check, build_bank, test_core 11/11 (frozen mocks resolve), browser_check.mjs headless: mock 1 = 1.67 hand calc, history, redo-wrong 4, 375 px dark, console clean (favicon 404 only); skipped 5602 (redrawn K-map gives 8 literals, key 10), 5607, 5610, 144507 (8 vs key 7), 12053 · next: last DL rows (5629 5643 5644 8223 8228, picture-option rows), then GA/maths/COA/CD image rows; marks for 2014–15/2024 · 5h usage 64 % · not pushed (no push-ok.txt)
- 2026-12-23 02:40–02:50 · P4 · os/disk-scheduling +4 (GATE CS 2024 Set 2, 2015 Set 2, 2008, IT 2007 disk-timing rows from COA) → bank 2525 PYQs / 135 topics (1564 with paper marks); TOC text rows checked — already all in the bank · checks: every timing by script (/private/tmp/pyqdisk: 6.11 ms, 30.06 s, 300.0 ms), node --check + load of the bank JS (20 items), build_bank, test_core 11/11 (frozen mocks resolve); browser not run (data-only change) · next: CD/COA/GA image rows, marks for 2014–15/2024 · 5h usage 74 % (short run: little room left before 80 %) · not pushed (no push-ok.txt)
- 2026-12-23 08:14–08:35 · P5 · CD image rows +18 (2007–2026: LL(1) table pair 2012, access links 2012, CFG liveness/available expressions 2015/2026×2, SDT values 2022/2024, parse-tree precedence 2018, inherited attributes 2019, type-check SDT 2021, ε-NFA for identifiers 2023, matches 2016/2017, left recursion 2016, FOLLOW 2019, parse trees 2007) → bank 2543 PYQs / 135 topics (1578 with paper marks) · checks: figures downloaded + viewed and redrawn as tables/pre/words; FIRST/FOLLOW/LL(1), liveness + available-expressions iteration, parse-tree counter and SDT evaluators in /private/tmp/pyqcd/chk/check.py — all 18 match the key; HTML balance, build_bank, test_core 11/11 (frozen mocks resolve), browser_check.mjs headless: mock 1 = 1.67 hand calc, history, redo-wrong 4, 375 px dark, console clean (favicon 404 only); skipped 6171 4807 12046 (skipped.txt) · next: COA image rows (33), GA/maths image rows, marks for 2014–15/2024 · 5h usage 11 % · not pushed (no push-ok.txt)
- 2026-12-23 08:35–08:55 · P5 · COA image rows +23 (2003–2025 + IT 2004–07: float formats 3, microprogram/data-path/control 9, pipelines/dependences/latency 6, caches 4, chip select 1) → bank 2566 PYQs / 135 topics (1598 with paper marks); run 9 total +41 PYQs (CD 18, COA 23) · checks: figures viewed and redrawn as tables/pre/words; encodings, cache/AMAT, program and pipeline simulations, dependence counts in /private/tmp/pyqcd/chk/check2.py — all 23 match the key; HTML balance, build_bank, test_core 11/11 (frozen mocks resolve), browser_check.mjs headless (mock 1 = 1.67, redo-wrong 4, 375 px dark, console clean) · next: GA/maths image rows, last DL rows, marks for 2014–15/2024 · 5h usage ~15 % · not pushed (no push-ok.txt)
- 2026-12-23 08:55–09:20 · P5 · maths image rows 2016–2025 +34 (linear algebra 10, probability 7, calculus 6, combinatorics/relations 5, logic 2, graph theory 2, GA 2) → bank 2600 PYQs / 135 topics (1626 with paper marks) · checks: figures viewed and redrawn (matrices as pre, tables, octagon graph as edge list); numpy determinants/ranks/eigenvectors, exact fractions, union-find for the f(n) classes, random-graph check of diam(G²), Pólya urn enumeration in /private/tmp/pyqcd/chk/check3.py — all 34 match the key; HTML balance, build_bank, test_core 11/11 (frozen mocks resolve) · next: pre-2016 maths image rows (~66), GA image rows · 5h usage ~20 % · not pushed (no push-ok.txt)
