> **Replaced on 2026-12-23 (evening):** the user asked for extra sets per topic instead. Bank questions now live in practice/extra/ and show as "Bank SO IT" sets on the practice topic pages; the dropdown below is not built. Kept for its source notes.

# Bank SO IT questions (IBPS SO IT + SBI SO IT) — plan

Asked by the user on 2026-12-23. Runs inside the scheduled task `gate-pyq-practice`, AFTER the GATE work.
Status and run log stay in `practice/ROADMAP.md` (section "P7 · Bank SO IT").

## Order (user's decision)
1. GATE PYQs and the exam engine come first.
2. Bank work opens only when the GATE items in ROADMAP P1, P3, P4 and P5 are finished: each one `[x]`, or closed with a
   written reason why nothing more can be added (e.g. official paper not available). P2 recounts and P6 do not block it.
3. Then go topic by topic. Before adding bank questions to a topic, check its GATE section is complete: every GATE
   question found for it (pool + official papers) is in the bank or listed in `practice/tools/skipped.txt`.
   If not, finish the GATE part of that topic first.

## What the user sees on a topic page
- Content → GATE questions → bank SO IT questions below them.
- Where the questions start there is a dropdown: **GATE** (default) or **SBI SO IT**.
  - GATE: GATE block on top, bank block below.
  - SBI SO IT: bank block on top, GATE block below.
  - It only swaps the order; both blocks always stay on the page.
- UGC NET, ISRO and the older "Practice" items stay inside the GATE block, as today.
- The dropdown appears only on pages that have bank questions. The choice is remembered (localStorage `lv-pyq-first`).
- Each bank card shows exam and year, e.g. "IBPS SO IT Mains 2024 (memory-based)" or "SBI SO IT 2016 (memory-based)".

## Data — kept apart from the GATE bank
- Source: `bank-so/papers/<exam>-<year>.json`, one file per paper. Fields: id, exam ("IBPS SO IT" / "SBI SO IT"), label,
  year, held, qno, subject, topic, q, options, answer, solution, src, verified; `"recalled": true` when no options were reported.
- `bank-so/build.py` checks the files and writes `cs/data/bank-so/<subject>/<slug>.js`
  (`window.CSBankSO["<subject>/<slug>"] = [...]`), and adds the script tag to the topic pages that need it (safe to re-run).
- Never put these in `cs/data/pyq`, `practice/data`, `practice/bank` or the GATE mocks. The mocks stay GATE only.
- `cs/assets/cs.js`: the existing `pyqCard` draws the bank cards; add the bank block + dropdown next to `renderPyq`;
  a `recalled` item has no option buttons, a note "options not reported", and "Show answer".
- Questions whose subject has no topic page (networks, security, software engineering, programming, web, cloud,
  data warehousing, COA, compilers): save them in `bank-so/papers/` with subject + topic, `"page": false`.
  Where to show them is NOT decided — ask the user, do not build pages for them.

## Sources
- Papers already collected: `~/.claude/scheduled-tasks/gate-pyq-practice/bank-so-papers/` — read its README.md first
  (what each file is, rejected sources, known bad questions, gaps still to search).
- IBPS and SBI do not publish question papers, so all bank questions are memory-based and must say so.
- Rules as for GATE: reword; keep numbers and options; own solution; solve it yourself (script for
  numericals and code); compare with the key when there is one; unsure → leave out and log. Never invent a year or options.
- Any source is allowed (user, 2026-12-23), so `sbi-2015-scan` (50 SBI questions from scanned book pages) is in use:
  reworded, own solutions, the scan itself is never published.
- Unverified questions (Prepp papers, "expected" questions) may be used since 2026-12-23, labelled "Practice (unverified)" with no
  exam or year, listed after the real recalled questions.
- The same question in two sittings → one card with both labels.

## Steps
- [ ] B1 `bank-so/build.py`, the bank block and the dropdown in cs.js / cs.css, tried on one topic (dbms/normal-forms)
- [ ] B2 Turn the papers into `bank-so/papers/*.json`: IBPS 2025, 2024, 2023, 2022, 2026 prelims, SBI 2015, IBPS 2013, 2012, then recall lists
- [ ] B3 Topic by topic, once that topic's GATE part is complete: DBMS → OS → DS → Algorithms → TOC
- [ ] B4 Search for the missing papers (SBI 2018–2023 and 2025 on; IBPS mains held Jan 2018 – Jan 2022)

## Checks before a step is ticked
- build.py: ids unique, answer inside the options, year matches the paper, no id shared with the GATE bank.
- `node --check` on touched JS; GATE counts, mocks and `test_core.js` unchanged.
- Browser: default order GATE → bank; dropdown swaps and swaps back; choice survives a reload; a page without bank
  questions looks as before; zero console errors; 375 px wide; dark theme.
