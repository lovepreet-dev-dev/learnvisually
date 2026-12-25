# GATE CSE practice + mock-test plan (approved by the user 2026-12-22; status in practice/ROADMAP.md)

> The plan of 22 December 2026, kept for its reasons. The practice app was redesigned on 25 December and lives at mock.learnvisually.fun:
> the current state and next steps are in `AGENTS.md`.

Direction change (user, 2026-12-22): stop writing new explainer pages; make the site the place to PRACTISE GATE CSE.
Order: 1 extract questions → 2 learn the paper pattern → 3 build the engine → 4 fill existing topics → 5 question-only
pages for topics/subjects not on the site yet. Existing 98 topic pages stay.

## Where we start
- Site: 98 topic pages; on them 508 GATE, 25 UGC NET, 2 ISRO and 477 practice questions.
- Private pool (TASK FOLDER/pyq): ~3,200 GATE CS 1996–2026 + GATE IT 2004–08 questions, already tagged by subject;
  only the ~500 above are reworded, solved and checked so far.
- Not on the site at all: Computer Networks, Digital Logic, Engineering & Discrete Maths, General Aptitude, C programming.

## 1 · Question bank (one format for everything)
- Built (run 1): marks come from the paper's question number where the paper's numbering checks out; else `marks: null`
  (counted as 1 mark in sets/subject tests, never used in mocks). Run 5: pre-2010 papers (2003–2009, IT 2004–08) added from
  their official layouts (90 Q = 30 × 1 + 60 × 2; 85 Q = 20 × 1 + 65 × 2; 2009 = 20 × 1 + 40 × 2). In mocks these old
  2-mark questions count as today's 2-mark questions (today's negative marking applies).
  Run 11: GATE 2026 rows also take marks from the tag at the end of the stem ("[GATE 2026 … 1-mark]") when the GfG title has none;
  if title and stem disagree the title is kept (the frozen mocks were built with it) and the row is listed in practice/tools/marks-conflicts.txt.
- `practice/data/<subject>/<topic>.json`, one record per question:
  id, exam, year, set, subject, topic, type (MCQ/MSQ/NAT), marks (1/2), negative, q, options, answer / nat range,
  solution steps, source, verified (how it was checked), origin (pyq / practice).
- Migrate the 97 existing `cs/data/pyq/*.js` banks + inline blocks into it (pages keep working: they read the new files).
- Rules stay: reword (never copy), solve ourselves, check numericals with a script, never invent an exam or year.

## 2 · Sources (what is allowed)
- Official papers with answer keys: GATE (IIT organising sites), ISRO Scientist/Engineer CS (isro.gov.in),
  UGC NET (NTA papers + final keys). Year labels come from these papers first, otherwise from the source that names the paper.
- The GfG year-wise GATE quizzes already downloaded (to find + locate questions; text is reworded).
- Official GATE papers found (2026-12-23): IISc GATE 2024 media library (2014, 2019–2024), IITR GATE 2025 and IITG GATE 2026 sites, and Internet Archive copies of the official IITKGP/IITK archives (2007–2022, 2015 all shifts). Saved with a README in `~/.claude/scheduled-tasks/gate-pyq-practice/official-papers/`; `practice/tools/official_marks.py` reads them for marks and for the list of questions still missing. No official copies exist online for 1996–2002; 1991–2002 come from scans of the original papers (GfG). No official keys exist for 1991–1995.
- **Any source is allowed (user, 2026-12-23: "questions could be from any source")** — books, scans, coaching sites and PDFs,
  forums, recall lists. This replaces the older ban on coaching books / test-series PDFs / scanned books. Still true:
  every question is reworded with our own solution (no source text, scans or solutions republished); official
  papers win when sources disagree.
- **Unverified questions are allowed too (user, 2026-12-23: "remove these limits")** — e.g. Prepp's "memory-based" papers or "expected"
  questions — but labelled "Practice (unverified)", never with an exam + year, and never in the mocks.
- Sites that block automated access (GATE Overflow) are not bypassed; use another source for the same question.
- **Mocks and PYQ counts: only real previous-year questions (user, 2026-12-22: "no extra questions, only PYQs").** No self-written practice
  questions go into the bank, the topic sets or the mocks. The ~477 older self-written "Practice" items stay on the
  topic pages as they are (user, 2026-12-22: "Keep on topic pages"), never in the bank, sets or mocks.

## 3 · The GATE pattern (what the generator follows)
- 65 questions, 100 marks, 180 minutes. GA: 10 Q (5 × 1 mark, 5 × 2 marks) = 15. CS: 55 Q (25 × 1, 30 × 2) = 85.
- MCQ: −1/3 (1-mark), −2/3 (2-mark). MSQ and NAT: no negative marks; MSQ all-or-nothing.
- Subject weights computed from the tagged 2014–2026 papers (marks per subject per paper, mean and range); topic
  weights inside a subject from how often each topic appeared. Stored as `practice/data/blueprint.json`.
- First estimate (to be replaced by the computed one): GA 15 · Eng + Discrete Maths ~13 · Digital Logic ~6 ·
  COA ~9 · Programming + DS ~10 · Algorithms ~8 · TOC ~9 · Compiler ~6 · OS ~9 · DBMS ~8 · CN ~9.

## 4 · Engine (`practice/`, plain JS, no packages, works on GitHub Pages)
- Paper generator: seeded random → same mock for everyone. Fills each subject's marks from the blueprint, draws
  topics by their historical frequency (so some mocks have topic 1, some topic 2, some both — as in real years),
  keeps the MCQ/MSQ/NAT mix and 1/2-mark split of recent papers, no question twice across the 10 fixed mocks.
  The 10 mocks are FROZEN (run 5) in `practice/data/mocks.json`, so growing the bank never changes a mock someone has taken;
  a new mock series = new seed + re-run `practice/tools/make_mocks.js`, logged in the roadmap.
  Run 14: seed v3 (v2 never went live) — blueprint from 18 papers, MCQ/MSQ/NAT shares of the 2021+ papers, only questions from 1996 on.
- Exam screen in the GATE CBT style (own design): timer, question palette (answered / not answered / marked for
  review), NAT keypad, on-screen calculator, submit → score with negative marking, per-subject + per-topic table,
  time per question, solutions.
- Mocks are made only of real GATE PYQs (labelled with paper + year).
- Modes: 10 full mocks · subject test (pick subject → N random questions) · topic sets (each topic's pool split
  into sets of 10: Set 1, Set 2 …) · "redo my wrong ones" · bookmarks.
- Progress: first version keeps history in the browser (localStorage: attempts, right, wrong, unattempted, scores
  over time) with export/import. Real registration (accounts, sync across devices) needs a backend — proposal:
  Supabase free tier. **Agreed by the user and built 2026-12-24** (Google sign-in; see AGENTS.md "Practice accounts").
- Hosting: learnvisually.fun is served by **Vercel** (DNS → Vercel, response header `server: Vercel`), deployed from
  the GitHub repo; the `CNAME` file is a GitHub Pages leftover. Vercel can also run serverless functions, so no
  platform move is needed for accounts later.
- Built as a self-contained `practice/` folder so it can move to its own domain later.

## 5 · Filling order
1. Engine + blueprint + migration (uses the 1,000 questions we already have).
2. All remaining GATE PYQs from the pool for the 98 existing topics (target: every PYQ of each topic).
3. Question-only pages for missing subjects/topics (CN, DL, maths, GA, C, remaining DS/TOC/CD/COA topics) → this
   is what full mocks need for GA/maths/CN/DL.
4. 10 full PYQ mocks (once every subject has enough PYQs).
5. ISRO and UGC NET papers (year-labelled) for topic sets and subject tests, then other exams.
(No self-written practice questions — PYQs only.)

## 5b · Extra exams (user, 2026-12-23 evening)
"Improve our catalogue of CS questions; add SBI SO IT and NET CSE papers; make extra sets for these questions for each topic; also cover
extra topics that do not appear in GATE." → practice/extra/: UGC NET and SBI / IBPS SO IT questions as own sets below the GATE sets of each
topic; topics GATE does not ask get their own pages. Never in the GATE sets, blueprint or mocks. Queue: ROADMAP P8.

## 6 · Schedule (task `gate-pyq-practice`, set up 2026-12-22)
- Since 2026-12-23 evening (user): runs in every 5-hour window from its start until 80 % is used (weekly guard 85 %). Cron every 15 min.
- The old task `learnvisually-cs-pages` (new explainer pages) should be paused/replaced.
- Push live only with push-ok.txt (as now).

## 9 · Next phase — topic practice pages (user, 2026-12-23; start after the question extraction)
- One static, indexable page per subtopic: `practice/<subject>/<topic>.html` (own <title>, meta description,
  canonical, JSON-LD; questions + sets rendered so crawlers see the topic's PYQ list), linked from a GATE practice
  section that lists every subject → subtopic. All pages in sitemap.xml. Search Console / Brave Search submission is
  done by the user (needs their accounts) — write the steps in AGENTS.md.
- On a topic page: PYQs in sets of 10 (Set 1, Set 2 …). In a set: pick an option per question; a "Show answer &
  explanation" button under every question; or answer all 10 and press Submit → score out of 10 + which were wrong.
- Progress in the browser (localStorage, existing lv-practice- keys) for now; later accounts. Stats page: questions
  solved / left, topics covered / remaining, accuracy per subject and topic, history.
