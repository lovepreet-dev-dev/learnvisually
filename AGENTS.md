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
  and the PYQ widget (renders `<script type="application/json" class="pyq-data">`).
- `cs/index.html` hub, `cs/<subject>/index.html` topic lists (subjects: os, dbms, algo, ds, toc, cd, coa),
  `cs/<subject>/<slug>.html` topic pages (body `data-cs-root="../../" data-cs-subject data-cs-slug`, content in `.cs-layout > .cs-main`).

## Key decisions
- CS pages do not load the ML `site-nav.js` (it is driven by the ML catalog); `cs.js` has its own topbar/theme toggle
  using the same `mls-theme` localStorage key.
- PYQ honesty: a question gets an exam + year label only if it comes from the verified notes or is certain;
  everything else is grouped as "Practice — exam style (not from a paper)".
- Built by the scheduled task `learnvisually-cs-pages` (every 30 min, stops near usage limits); it pushes only when
  `~/.claude/scheduled-tasks/learnvisually-cs-pages/push-ok.txt` exists.

## Status
- 2026-12-16: cs/ scaffold (roadmap, catalog with 114 topics, shared CSS/JS, hub + 7 subject indexes) committed
  locally, not pushed. No topic page built yet. Next: os/kernel-shell-system-calls.

## Git
Work on `main`, one commit per finished page, never rewrite history or force-push.
