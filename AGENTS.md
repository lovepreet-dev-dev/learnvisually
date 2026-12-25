# Learn Visually: context for any agent or later session

Read this file first; it is enough to continue the work. `HISTORY.md` has the old run logs, `practice/ROADMAP.md` the question-bank queue (paused).

## What this is
An **exam question practice platform** for GATE CSE, UGC NET CS, ISRO CS and bank SO IT: 6,600 past questions (3,040 GATE bank + 3,560 other exams),
reworded, solved and explained, in 180 topics. Static HTML + vanilla JS, no build step, no framework; accounts through Supabase.
- **https://mock.learnvisually.fun**: the practice app (folder `practice/`). This is the product.
- **https://www.learnvisually.fun**: home page (same design, first question, then links to mock) and the older lessons:
  Computer Science (`cs/`) and the Machine Learning Studio (`ml.html`, `pages/`). `/practice/*` redirects to mock.
- The user sometimes says "learnably.fun"; the domain is learnvisually.fun.

**User's focus (2026-12-25): the design, feel and working of question pages; students should enjoy it and come back (as with Duolingo).
Do not extract new questions, do not redesign content pages, improve explanations later (they said they will come back to it).**

## Five rules
1. Run: `python3 serve.py` → http://localhost:4173 (practice app: /practice/). As its own domain: `python3 -m http.server 4180 --directory practice`.
   Tests: `node practice/tools/test_core.js`, `node practice/tools/cloud_test.mjs`, `node practice/tools/check_topic_pages.js`, and in headless Chrome
   `node practice/tools/browser_check.mjs [outdir]`, `node practice/tools/extra_check.mjs [outdir] [--all]`. Also `node --check` on every JS file you touched,
   and look at the page: light, dark, 375 px, console clean.
2. Never touch: `neural/` (prototype provenance), `ad/`, `.git/`. Never edit generated HTML in `practice/` or the root `index.html` by hand.
3. Ask before adding a new package or dependency.
4. Naming/style: kebab-case file names; vanilla JS in IIFEs, comments explain why.
   Colours only through CSS variables: `practice/assets/app.css` for the practice app, `assets/styles.css` for lessons; both work in light + dark.
5. Run the tests before you say it's done.

## Done (state on 2026-12-25)
- **Design**: every question page rebuilt (home, subject, topic, solver, timed exam, results, review of old attempts, mock tests, progress), light + dark + phone.
- **Two ways to solve a set** (user, second round on 2026-12-25; the switch is on top of the set and both share the same answers, `practice()` in `player.js`):
  *All questions* (default): every question on one page, "Check now" under each (optional), "Submit" at the end; the same page then shows Correct / Wrong with the
  right answer and the reason under every question, and the score out of 10 at the bottom. *One by one*: "Check" and "Continue" (also without an answer), then the score.
- **Progress page**: only "Sign out" for signed-in students; syncing is automatic (`onChange`, `catchUp` in `cloud.js`). Export, import and delete were removed at the
  user's wish (`exportAll` / `importAll` / `clearAll` stay in the core: `move.html` needs them).
- **Link preview**: `practice/assets/share-practice.jpg` (source `practice/tools/share-practice.html`, screenshot 1200×630), set as `SHARE` in the generator. ML pages keep theirs.
- **Working**: timed sets and mocks with the GATE palette; keyboard (A–E, 1–5, Enter) one by one; continue where you left;
  "Fix these now" and "Fix N mistakes"; daily goal, streak, bookmarks; weak topics, time per question; choice of exam filters everything.
- **Supabase**: tables live with Row Level Security, trial-tested for two users and signed-out visitors (all refused as they should). Stored: every attempt with
  each answer, time and marks; bookmarks; exam, daily goal, unfinished sets.
- **Live**: merged into `main`, pushed; both domains return 200, redirects checked, the first question answered on www arrived on mock with its
  streak. The old copy on www stayed at first; fixed in 85ca427 and confirmed on the live sites. Everything is on GitHub, `main` = what is live.
- **Extraction stopped**: no local or cloud scheduled task exists any more. The bank is as of commit 99cf7c3.

## Remaining (in this order)
1. Google sign-in on mock: **works** (2026-12-25). Supabase accepts `https://mock.learnvisually.fun/**` as a return address; a real account signed in and its first
   set arrived in `practice_attempts` with both answers and times, plus its `practice_profile`. (Google refuses or hinders logins inside Claude's browser pane: use a normal browser.)
2. Still to try with a real account: the same progress on a second device, sign-out, and the automatic sync of version site-v3 (tested only in `cloud_test.mjs`).
   Google's page names the app "aezonbcneaszikaktbol.supabase.co": the app name / a custom auth domain would look more trustworthy.
3. Browser checks: done, all pass on the present version (`browser_check` 48, `extra_check` 14, core 22, sync 8, topic pages).
4. **Pre-launch review** (`../PRACTICE-REVIEW.md`, private wrapper repo): 38 findings, all handled (live as `site-v4`) except two left on purpose:
   no. 3 (a test half done in the pre-25-December version is not carried over: a one-time case) and no. 36 (about 40 explanations mention "the notes", "the lab" or
   "GfG", which students cannot see: do it with the explanation work, in the bank sources). Numbers 19, 20, 21 and 24 went away with the export / delete buttons.
5. Known small things: the streak in the top bar does not refresh after answering the first question on the home page; `pages/algorithm.html?id=k-means`
   is 391 px wide on a 375 px phone (maybe old); not tested on real phones or Safari.
6. **Search engines (user's accounts):** add `https://mock.learnvisually.fun` in Google Search Console (the verification tag is already on its home page) and submit
   `https://mock.learnvisually.fun/sitemap.xml`; same in Bing. The practice URLs submitted on 23 December were the www ones, which now redirect.
7. Housekeeping: `feat/practice-platform` (local) and `claude/supabase-practice-progress` (GitHub) are fully merged into `main` and can be deleted.
8. When everything has run well for some days: set `"permanent": true` in `vercel.json` (now 307, so that it can be undone).

## Future (agreed direction, start only when the user asks)
1. **Explanations.** Measured 2026-12-25: every question has one, but GATE median 35 words, other exams 16 (ISRO 14, UGC NET 16, bank 20). 748 GATE and 2,908 other
   questions have a single line; only about 14% / 4% say why the wrong options are wrong (rough text search). Suggested order: ISRO + UGC NET one-liners,
   then General Aptitude and maths, then "why the others are wrong" for MCQs. Shape: the idea in one line, the steps with numbers, why each tempting option fails.
   Edit the sources (`practice/bank/`, `cs/data/pyq/`, `practice/extra/papers/`), never `practice/data/` or `practice/extra/data/`, then rebuild.
2. **Content pages** (`cs/`, `pages/`) in the new design: today they keep the old look; an automatic design check lists side stripes and text under 12 px there.
3. Practice ideas not built: spaced repetition of mistakes, mixed daily set, mocks for UGC NET / ISRO / bank, reminders, "report this question", share a score.
4. More questions only if the user asks: the open sources are listed in `practice/ROADMAP.md`.

## Deploying
- GitHub `lovepreet-dev-dev/learnvisually` (public), branch `main`. **Pushing `main` publishes both sites within a minute. Ask the user before pushing.**
- Vercel team `lovepreet1`, two projects on the same repo: `learnvisualy-github-io` (repo root → www) and `learnvisually-mock` (root directory `practice/` → mock;
  `practice/.vercelignore` keeps tools and sources out). DNS is at Vercel (wildcard record). `CNAME` is a GitHub Pages leftover.
- `vercel.json` redirects www `/practice/*` to mock, except `practice/assets/*` and `practice/topics.json`, which the www home page loads.
- Browsers keep progress per address. `move.html` (www, in a hidden frame opened by `fetchOld()` in `ui.js`) hands the old www progress to mock and then clears it.
- After changing anything in `practice/assets/`: raise `V` in `build_topic_pages.py` and run it, so browsers fetch the new files.
- **Going back to an earlier version.** Restore points are git tags on GitHub: `site-v1` (before 25 December: ML home page, old practice pages), `site-v2` (new design,
  one question at a time only), `site-v3` (all questions on one page or one by one, new link preview), `site-v4` (review fixes). Add a tag for every bigger change.
  - Fastest, no code: Vercel → each of the two projects → Deployments → the older one → "Promote to production" (or "Instant Rollback").
  - In git, keeping the history: `git restore --source=site-v2 --staged --worktree . && git commit -m "Back to site-v2"`, then push `main`.
  - `site-v1` has no mock subdomain: its practice pages work only under www, so mock would look broken. Students' progress in the browser and in Supabase stays in every case.

## Layout
- `practice/` — the practice app. **Self-contained: nothing in it may load a file from outside `practice/`** (it is the root of
  mock.learnvisually.fun); links to lessons are absolute.
  All its HTML and the root `index.html` are GENERATED by `python3 practice/tools/build_topic_pages.py` — edit the templates there.
  - `assets/app.css` design system · `assets/ui.js` (`window.LV`: top bar, data loading, bubbles, question + explanation markup) ·
    `assets/pages.js` home / subject / topic / tests / progress · `assets/player.js` `test.html`: practice (one by one, checked at once),
    exam (timed, GATE palette), results, review of an old attempt · `assets/practice-core.js` no DOM, node-testable: scoring, sets, storage
    `lv-practice-*`, streak, resume, sync rules · `assets/cloud.js` account sync.
  - Data `data/<subject>/<topic>.json` + `index.json` + `blueprint.json` + `mocks.json` (Mock 1–10, FROZEN; `node practice/tools/make_mocks.js` only on
    purpose) made by `build_bank.py` / `blueprint.py` from `cs/data/pyq` + `bank/`; other exams in `extra/` (below).
  - Design: an OMR answer sheet. Pink = the sheet's printed lines, ballpoint blue = what the student does, highlighter yellow = streaks and goals only,
    bubbles show state everywhere. Font Atkinson Hyperlegible (0/O and 1/l/I are easy to tell apart). Colours only as variables in `app.css`.
- `ml.html` (home of the ML Studio, was `index.html`), `pages/*.html`, `assets/*` — ML Studio (see README.md).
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

## Practice accounts: Google sign-in + Supabase sync
- Supabase project **learnvisually** (`aezonbcneaszikaktbol`, Mumbai, Free plan). Every schema change = a new file in `supabase/migrations/`,
  applied with `supabase db push --linked` from a scratch copy of `supabase/` (linking writes tool files). Row Level Security: a user reaches only their own rows.
- `practice_attempts`: every finished set / test with score, time, and per question the state, marks, seconds and **answer given** (`items[].a`).
  `practice_bookmarks`. `practice_profile` (2026-12-25): exam, daily goal, unfinished sets. Streak, accuracy, weak topics are computed from attempts, not stored; an answer counts
  on the day it was given (`items[].d`, `state.days`). Values from the account or from www pass `cleanAttempt` / `cleanResume` before a page draws them. If another person signs in
  on the same browser, unsent work of the first waits under `aside-<user>`.
- `assets/cloud.js` (plain fetch, no supabase-js — rule 3) syncs on every practice page while signed in; localStorage stays what the pages read, so practice
  works signed out or offline. Rules: `LVPCore.syncPlan` + `mergeResume` (pure, tested). A new attempt field must be added in `toRow`/`fromRow` and as a column.
- Dashboard settings it depends on (Authentication → URL Configuration): Google provider on, and a redirect URL for each address the app is served from.
  `https://mock.learnvisually.fun/**` is in place. For local tests: `http://localhost:4173/practice/**`.
- Free plan: a project with no traffic for about a week is paused; sync then stops (practice does not) until it is restored in the dashboard.

## Topic pages
- `practice/<subject>/<topic>.html` + `practice/<subject>/index.html`: the topic's sets on top, below them every question with answer and explanation as static,
  crawlable HTML. GATE sets are split exactly like `LVPCore.topicSets` (FNV hash order; a last set under 5 joins the one before), other exams like `orderedSets`.
  Run the generator after every `build_bank.py` / `build_extra.py`. It also writes `practice/sitemap.xml`, `robots.txt`, `topics.json` and the practice links on `cs/` lessons.

## Extra exams: UGC NET CS, SBI / IBPS SO IT (since 2026-12-23)
- Source `practice/extra/papers/<name>.json` (one file per paper; each question has subject, topic, reworded text, options, answer, own solution,
  how it was checked; `skipped` lists left-out numbers with the reason). `order.json` = papers in the order added (append only, so sets never change);
  `titles.json` = names of subjects / topics GATE does not have (se, sec, oop, web, dw, cloud, ai, cg, or, is …).
- Build: `python3 practice/tools/build_extra.py && python3 practice/tools/build_topic_pages.py` → `practice/extra/data/` (generated) and the pages:
  on `practice/<s>/<t>.html` the sets `#set-net-1`, `#set-bank-1` … follow the GATE sets; own marking per exam (`neg` in the data).
  These questions never enter `practice/data`, the blueprint or the mocks.
- Add a paper: write a short Python file with `paper_lib.Paper` (docstring there): it reads options / keys, compares every answer with the key and lists
  missing numbers. `split_columns.py` makes one-column text from a paper PDF, `sims.py` has simulators (paging, RR, disk, transportation …),
  `extra_dupes.py` lists look-alikes. Papers and official keys: `~/.claude/scheduled-tasks/gate-pyq-practice/net-papers/` and `bank-so-papers/` (READMEs there).
- Third source (2026-12-23): GeeksforGeeks year-wise UGC NET / ISRO quizzes, saved in `net-papers/gfg/raw/<slug>.json` (25 papers). Read them with
  `python3 practice/tools/show_gfg.py <raw.json> [from] [to]`; `Paper(..., gfg="<raw.json>")` takes options + key from the file. Careful: the keys are not official
  and often wrong (solve everything; `differs="why"`), and some rows were REPLACED by the site with invented questions — compare with the official paper text
  when there is one, and skip generic beginner questions that do not fit the paper. An option string is split at " | ": pass a list if an option contains it.
- ISRO marking: 1 mark, −1/3 (group "isro").
- State 2026-12-23 evening: 2947 questions (UGC NET 1906, ISRO 649, bank 392) from 57 papers in 175 topics. Papers without an official key say so in `source` / `check`.
  Text of the UGC NET papers 2017–2022 (Career Endeavour PDFs) and the last writing helpers: `net-papers/nta/`, `net-papers/work/` in the task folder. Next: `practice/ROADMAP.md` P8.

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

## Working rules
Work on a branch, then `main`; clear commit messages; never rewrite history or force-push. Update "Done" and "Remaining" above at the end of every session.
