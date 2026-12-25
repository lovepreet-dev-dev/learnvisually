#!/usr/bin/env python3
"""Build every page of the practice app as static HTML (the design lives in practice/assets/app.css).

  python3 practice/tools/build_topic_pages.py        (run after build_bank.py / build_extra.py)

Writes (all generated: edit this script, not the pages):
  index.html + practice/index.html  the home page, from one template: a real first question, the exam choice and the subject sheet.
                                    The site root also gets the Lessons section, the Search Console tag and the AdSense scripts.
  practice/<subject>/index.html     the subject's topics with their sets.
  practice/<subject>/<topic>.html   the topic's sets (GATE sets split as LVPCore.topicSets, other exams as LVPCore.orderedSets) and,
                                    below, every question with options, answer and explanation (crawlable, works without JS).
  practice/mock.html, stats.html, test.html, history.html   mock tests, progress, the solver's empty shell, old address of progress.
  practice/topics.json              subjects and topics with counts (read by practice/assets/ui.js) + the list of pages.
  cs/<subject>/<topic>.html         (the "learn" pages) get a static link block to their practice page, between
                                    <!-- practice-link:start/end --> markers.
  practice/sitemap.xml, robots.txt  for the practice domain (the main site keeps its own sitemap.xml, without practice pages).

A page may only load files inside practice/ (relative) and link outside it with absolute addresses, so that practice/ can be
served as the root of its own domain, https://mock.learnvisually.fun (a second Vercel project with root directory practice/).
On the main site /practice/* redirects there (vercel.json), except the files its home page loads. Raise V after changing practice/assets/.
"""
import glob, html, json, os, re, datetime

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
DATA = os.path.join(ROOT, "practice", "data")
SITE = "https://www.learnvisually.fun"            # the main site: lessons, privacy, social image
PRACTICE_SITE = "https://mock.learnvisually.fun"  # canonical address of the practice app, no slash at the end
# the picture shown when a link is forwarded (WhatsApp, Telegram …). These apps remember a picture by its address: give a changed one a new name
SHARE = f"{PRACTICE_SITE}/assets/share-practice.jpg"
V = "20261226b"
EXTRA_DIR = os.path.join(ROOT, "practice", "extra")
# exams: id → name shown (same ids and names as LVPCore.EXAMS)
EXAMS = {"gate": "GATE CSE", "net": "UGC NET", "isro": "ISRO", "bank": "Bank SO IT"}
# extra exams, in the order used in topics.json: id → (long name, short name)
XGROUPS = {"net": ("UGC NET Computer Science", "NET"), "bank": ("Bank SO IT (SBI and IBPS)", "Bank"),
           "isro": ("ISRO Computer Science", "ISRO"), "unverified": ("Practice (unverified)", "Extra")}
EXTRA = {"ga": "General Aptitude", "maths": "Engineering & Discrete Maths", "dl": "Digital Logic",
         "prog": "C Programming", "cn": "Computer Networks"}
ORDER = ["ga", "maths", "dl", "coa", "prog", "ds", "algo", "toc", "cd", "os", "dbms", "cn"]
# only on the site root: Search Console ownership (removing it un-verifies the site) and AdSense
ROOT_HEAD = ('<meta name="google-site-verification" content="8XcYJZqQY--6aCE0Ac1tsZg6eQW9CNWaH0Ir372o58E" />',
             '<script defer src="./assets/adsense-config.js?v=20260827120000"></script>',
             '<script defer src="./assets/adsense.js?v=20260827120000"></script>')
STARTER = ("cn", "application-layer", "gatecs-2026-s2-221471")  # the question on the home page for a first visit


def catalog():
    raw = open(os.path.join(ROOT, "cs", "assets", "cs-catalog.js")).read()
    return json.loads(raw[raw.index("{"):raw.rindex("}") + 1])


def fnv(s):  # same as LVPCore.hashStr (FNV-1a over UTF-16 code units; ids are ASCII)
    h = 2166136261
    for ch in s:
        h ^= ord(ch)
        h = (h * 16777619) & 0xFFFFFFFF
    return h


def topic_sets(items, size=10):  # same as LVPCore.topicSets
    srt = sorted(items, key=lambda q: fnv(q["id"]))
    sets = [srt[i:i + size] for i in range(0, len(srt), size)]
    if len(sets) > 1 and len(sets[-1]) < (size + 1) // 2:
        last = sets.pop()
        sets[-1] = sets[-1] + last
    return sets


def esc(s):
    return html.escape(str(s), quote=True)


def plain(s, n=None):
    t = re.sub(r"\s+", " ", html.unescape(re.sub(r"<[^>]+>", " ", s or ""))).strip()
    return t if n is None or len(t) <= n else t[:n - 1].rsplit(" ", 1)[0] + "…"


def many(n, one, more=None):
    return f"{n:,} {one if n == 1 else more or one + 's'}"


def head(title, desc, url, assets, ld=None, scripts=("pages.js",), extra="", robots="", share=None):
    """assets = relative path from the page to practice/assets/; share = (title, text) shown when the link is forwarded"""
    stitle, sdesc = share or (title.replace(" | Learn Visually", ""), desc)
    ld_tag = f'\n    <script type="application/ld+json">{jsafe(ld)}</script>' if ld else ""
    js = "".join(f'\n    <script defer src="{assets}{f}?v={V}"></script>' for f in ("practice-core.js", "ui.js") + tuple(scripts))
    icon = ("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Ccircle cx='16' cy='16' r='14' "
            "fill='%232335b5'/%3E%3C/svg%3E")
    return f"""<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover" />
    <title>{esc(title)}</title>{extra}
    <!-- meta:start -->
    <meta name="description" content="{esc(desc)}" />
    <meta name="author" content="Learn Visually" />{robots}
    <meta name="theme-color" content="#2335b5" />
    <link rel="canonical" href="{url}" />
    <link rel="icon" href="{icon}" />
    <meta property="og:type" content="website" />
    <meta property="og:site_name" content="Learn Visually" />
    <meta property="og:title" content="{esc(stitle)}" />
    <meta property="og:description" content="{esc(sdesc)}" />
    <meta property="og:url" content="{url}" />
    <meta property="og:image" content="{SHARE}" />
    <meta property="og:image:width" content="1200" />
    <meta property="og:image:height" content="630" />
    <meta property="og:image:alt" content="Learn Visually: real exam questions for GATE CSE, UGC NET, ISRO and bank SO IT, explained" />
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:title" content="{esc(stitle)}" />
    <meta name="twitter:description" content="{esc(sdesc)}" />
    <meta name="twitter:image" content="{SHARE}" />
    <!-- meta:end -->{ld_tag}
    <script>
      (function () {{
        try {{
          var s = localStorage.getItem("mls-theme");
          var d = s ? s === "dark" : window.matchMedia("(prefers-color-scheme: dark)").matches;
          document.documentElement.setAttribute("data-theme", d ? "dark" : "light");
          if (/"id"|"refs"|true/.test((localStorage.getItem("lv-practice-attempts") || "") + (localStorage.getItem("lv-practice-resume") || "") + (localStorage.getItem("lv-practice-moved-away") || ""))) document.documentElement.classList.add("known");
        }} catch (e) {{ document.documentElement.setAttribute("data-theme", "light"); }}
      }})();
    </script>
    <link rel="stylesheet" href="{assets}app.css?v={V}" />{js}
  </head>
"""


def jsafe(x):
    return json.dumps(x, ensure_ascii=False).replace("</", "<\\/")


def page(head_html, name, main, app, attrs="", note=""):
    """app = relative path from the page to practice/"""
    return (head_html + f'  <body data-lvp-page="{name}"{attrs}>\n    <a class="skip" href="#main">Go to the content</a>\n'
            f'    <main id="main"><div class="wrap">\n{main}\n    </div></main>\n' + footer(app, note) + "  </body>\n</html>\n")


def footer(app, note=""):
    return (f'    <footer class="foot"><div class="wrap">\n{note}<nav aria-label="More"><a href="{app}index.html">Practice</a> '
            f'<a href="{app}mock.html">Mock tests</a> <a href="{app}stats.html">Progress</a> <a href="{SITE}/cs/index.html">Computer science lessons</a> '
            f'<a href="{SITE}/ml.html">Machine learning lessons</a> <a href="{SITE}/privacy.html">Privacy</a></nav>\n    </div></footer>\n')


SOURCES = ("<p>GATE questions come from the official papers. UGC NET and ISRO questions come from the official papers where we have them, otherwise from "
           "published collections. SBI and IBPS do not publish papers, so bank questions are as candidates recalled them. All are reworded. Answers follow the "
           "official keys where they exist; otherwise they are worked out here. Every explanation is our own.</p>\n")


def crumbs_ld(items):
    return {"@type": "BreadcrumbList", "itemListElement": [
        {"@type": "ListItem", "position": i + 1, "name": n, "item": u} for i, (n, u) in enumerate(items)]}


def answer_text(q):
    if q.get("nat"):
        lo, hi = q["nat"][0], q["nat"][-1]
        return f"{lo}" if lo == hi else f"{lo} to {hi}"
    a = q["answer"] if isinstance(q["answer"], list) else [q["answer"]]
    return ", ".join(chr(65 + k) for k in a)


def marks_text(q):  # same words as LV.marks
    m = q.get("marks")
    if not m:
        return "marks not on record"
    neg = q["neg"] if "neg" in q else (m / 3 if q["type"] == "MCQ" and not str(q.get("exam", "")).startswith("UGC NET") else 0)
    word = "⅓" if abs(neg - 1 / 3) < .01 else "⅔" if abs(neg - 2 / 3) < .01 else "¼" if neg == .25 else f"{neg:g}"
    return many(m, "mark") + (f", −{word} if wrong" if q["type"] == "MCQ" and neg else ", no negative marks")


SCRIBBLE = ('<svg viewBox="0 0 36 36" aria-hidden="true"><path pathLength="1" '
            'd="M7 11 27 6 5 17 32 11 4 23 33 18 7 29 31 25 14 32 25 31"/></svg>')


def options_form(q, name):  # an MCQ exactly as LV.answerHTML draws it, so that nothing moves when the script takes over
    return ('<ul class="opts" role="radiogroup" aria-label="Options">' + "".join(
        f'<li><label class="opt"><input type="radio" name="{name}" value="{k}" /><span class="obub" aria-hidden="true">{chr(65 + k)}{SCRIBBLE}</span>'
        f'<span class="otext">{o}</span></label></li>' for k, o in enumerate(q["options"])) + "</ul>")


def question_html(q, n):
    h = [f'<article class="lvt-q" id="q-{esc(q["id"])}" data-id="{esc(q["id"])}">',
         f'<div class="q-meta"><b>Question {n}</b><span>{esc(q["label"])}</span><span>{marks_text(q)}</span></div>',
         f'<div class="q-text">{q["q"]}</div>']
    if q["type"] == "NAT":
        h.append('<p class="note">The answer is a number.</p>')
    else:
        if q["type"] == "MSQ":
            h.append('<p class="note">More than one option may be right.</p>')
        h.append('<ol class="lvt-opts">' + "".join(f"<li>{o}</li>" for o in q["options"]) + "</ol>")
    sol = "".join(f"<li>{x}</li>" for x in (q.get("solution") or []))
    h.append(f'<details class="lvt-ans"><summary>Show the answer</summary><div class="explain"><p><b>Answer: {esc(answer_text(q))}</b></p>'
             + (f"<ol>{sol}</ol>" if sol else "") + "</div></details>")
    h.append("</article>")
    return "\n".join(h)


def cut(items, size=10):  # sets of the other exams keep the order in which papers were added (LVPCore.orderedSets)
    sets = [items[i:i + size] for i in range(0, len(items), size)]
    if len(sets) > 1 and len(sets[-1]) < (size + 1) // 2:
        last = sets.pop()
        sets[-1] = sets[-1] + last
    return sets


def bubbles(n):
    return '<span class="strip" aria-hidden="true">' + '<i class="bub"></i>' * n + "</span>"


def exam_choice(have, legend):
    return (f'<fieldset class="exams"><legend class="sr">{legend}</legend>' + "".join(
        f'<label><input type="radio" name="exam" value="{g}"{" checked" if i == 0 else ""} />{EXAMS[g]}</label>'
        for i, g in enumerate(g for g in EXAMS if g in have)) + "</fieldset>")


def year_span(qs):
    y = sorted({int(q["year"]) for q in qs if str(q.get("year") or "").isdigit()})
    return "" if not y else str(y[0]) if len(y) == 1 else f"{y[0]} to {y[-1]}"


def join_and(parts):
    return parts[0] if len(parts) == 1 else ", ".join(parts[:-1]) + " and " + parts[-1]


def topic_page(s, t, title, stitle, items, learn, extras=()):
    sets = topic_sets(items)
    by_g = {g: [q for q in extras if q["group"] == g] for g in XGROUPS}
    xs = {g: cut(l) for g, l in by_g.items() if l}
    n, xn = len(items), len(extras)
    counts = ([f"{n} GATE"] if n else []) + [f"{len(by_g[g])} {EXAMS.get(g, XGROUPS[g][1])}" for g in xs]
    url = f"{PRACTICE_SITE}/{s}/{t}.html"
    span = year_span([q for q in items if str(q.get("exam", "")).startswith("GATE")])
    ptitle = f"{title}: {join_and(counts)} questions with solutions | Learn Visually"
    desc = (f"Practise {join_and(counts)} previous year questions on {title} ({stitle}" + (f", GATE {span}" if span else "") +
            ") in sets of 10. Every answer is checked at once and explained. Free, no sign-up needed.")
    exams = join_and((["GATE CSE"] if n else []) + [EXAMS.get(g, XGROUPS[g][1]) for g in xs])
    ld = {"@context": "https://schema.org", "@graph": [
        {"@type": "Quiz", "name": f"{title}: {exams} previous year questions", "about": title,
         "educationalLevel": exams, "numberOfQuestions": n + xn, "url": url, "inLanguage": "en",
         "isAccessibleForFree": True, "provider": {"@type": "Organization", "name": "Learn Visually", "url": SITE}},
        crumbs_ld([("Practice", f"{PRACTICE_SITE}/"), (stitle, f"{PRACTICE_SITE}/{s}/"), (title, url)])]}

    def row(k, st):
        num = k.split("-")[-1]
        href = f"../test.html?mode=set&amp;s={s}&amp;t={t}&amp;n={k}"
        label = f"set {num}" if "-" not in k else f"{EXAMS.get(k.split('-')[0], 'Extra')} set {num}"
        return (f'<li><div class="sheet-row sheet-set" data-set="{k}"><span class="name">Set {num}</span>{bubbles(len(st))}'
                f'<span class="acts"><span class="count num">{many(len(st), "question")}</span>'
                f'<a class="btn btn-ink" href="{href}" aria-label="Start {label}">Start</a></span></div></li>')

    def group(g, name, qs, keyed):
        yr = year_span(qs)
        return (f'<section class="setgroup" data-exam="{g}"><h2>{esc(name)}: {many(len(qs), "question")}{", " + yr if yr else ""}</h2>\n'
                f'<ol class="sheet">' + "\n".join(row(k, st) for k, st in keyed) + "</ol></section>")

    out = [f'<nav class="crumbs" aria-label="Breadcrumb"><a href="../index.html">Practice</a> / <a href="index.html">{esc(stitle)}</a></nav>',
           f'<header class="page-head"><h1>{esc(title)}</h1>',
           f'<p class="lede">Solve all questions of a set on one page or one by one, check any answer as you go, and submit for your score. {"Each set takes" if n + xn > 10 else "It takes"} about 15 minutes, and you can stop anywhere.</p>']
    if learn:
        out.append(f'<p style="margin-top:12px"><a href="{SITE}/cs/{s}/{t}.html">Read the lesson first</a> if this topic is new to you.</p>')
    out.append("</header>")
    if n:
        out.append(group("gate", "GATE CSE", items, [(str(i + 1), st) for i, st in enumerate(sets)]))
    for g, ss in xs.items():
        out.append(group(g, EXAMS.get(g, XGROUPS[g][0]), by_g[g], [(f"{g}-{i + 1}", st) for i, st in enumerate(ss)]))
    out.append(f'<section class="reader"><details><summary>Read all {n + xn} questions with answers</summary>')
    qn = 0
    for i, st in enumerate(sets):
        out.append(f'<section class="lvt-set" id="set-{i + 1}" data-set="{i + 1}"><h3>GATE CSE set {i + 1}</h3>')
        for q in st:
            qn += 1
            out.append(question_html(q, qn))
        out.append("</section>")
    for g, ss in xs.items():
        for i, st in enumerate(ss):
            out.append(f'<section class="lvt-set lvt-x" id="set-{g}-{i + 1}" data-set="{g}-{i + 1}"><h3>{esc(EXAMS.get(g, XGROUPS[g][0]))} set {i + 1}</h3>')
            out += [question_html(q, k + 1) for k, q in enumerate(st)]
            out.append("</section>")
    out.append("</details></section>")
    info = [{"id": g, "short": XGROUPS[g][1], "count": len(by_g[g]), "sets": len(ss)} for g, ss in xs.items()]
    h = head(ptitle, desc, url, "../assets/", ld)
    return page(h, "topic", "\n".join(out), "../", f' data-s="{s}" data-t="{t}"', SOURCES), len(sets), info


def totals(topics):
    c = {g: 0 for g in EXAMS}
    for x in topics:
        c["gate"] += x["count"]
        for g in x["extra"]:
            c[g["id"]] = c.get(g["id"], 0) + g["count"]
    return {g: n for g, n in c.items() if n}


def subject_page(s, stitle, topics):
    url = f"{PRACTICE_SITE}/{s}/"
    c = totals(topics)
    counts = join_and([f"{n:,} {EXAMS.get(g, 'extra').replace(' CSE', '')}" for g, n in c.items()])
    ptitle = f"{stitle}: {counts} questions by topic | Learn Visually"
    desc = f"{counts} previous year questions on {stitle} in {many(len(topics), 'topic')}, in sets of 10 with answers and explanations. Free practice, no sign-up needed."
    ld = {"@context": "https://schema.org", "@graph": [
        {"@type": "CollectionPage", "name": f"{stitle} previous year questions by topic", "url": url},
        crumbs_ld([("Practice", f"{PRACTICE_SITE}/"), (stitle, url)])]}
    rows = []
    for x in topics:
        keys = ([("gate", x["count"], x["sets"])] if x["count"] else []) + [(g["id"], g["count"], g["sets"]) for g in x["extra"]]
        sub = " ".join(f'<span data-n="{g}">{many(n, EXAMS.get(g, "Extra") + " question")}{", " + x["years"].replace("–", " to ") if g == "gate" and x["years"] != "0" else ""}</span>' for g, n, _ in keys)
        links = "".join(
            f'<a class="setlink num" href="../test.html?mode=set&amp;s={s}&amp;t={x["topic"]}&amp;n={k}" data-key="set:{s}/{x["topic"]}/{k}" data-exam="{g}" '
            f'aria-label="{esc(x["title"])}, {EXAMS.get(g, "Extra")} set {i}">Set {i}</a>'
            for g, _, m in keys for i in range(1, m + 1) for k in [str(i) if g == "gate" else f"{g}-{i}"])
        rows.append(f'<li><div class="sheet-row sheet-topic"><div><a class="name" href="{x["topic"]}.html">{esc(x["title"])}</a>'
                    f'<span class="sub num">{sub}</span></div><div class="setlinks">{links}</div></div></li>')
    test = (f'<a class="btn" id="subject-test" href="../test.html?mode=subject&amp;s={s}&amp;count=20">Timed test, {min(20, c["gate"])} random questions</a>' if c.get("gate") else "")
    main_html = (f'<nav class="crumbs" aria-label="Breadcrumb"><a href="../index.html">Practice</a></nav>\n'
                 f'<header class="page-head"><h1>{esc(stitle)}</h1><p class="lede">Open a topic, or start one of its sets of 10 straight away.</p></header>\n'
                 f'<section class="sec" style="margin-top:36px"><div class="sec-head">{exam_choice(c, "Show questions for")}{test}</div>\n'
                 f'<ul class="sheet">' + "\n".join(rows) + "</ul>\n"
                 f'<p id="none" class="muted" hidden>No {esc(stitle)} questions for this exam. Choose another exam above.</p></section>')
    return page(head(ptitle, desc, url, "../assets/", ld), "subject", main_html, "../", f' data-s="{s}"', SOURCES)


def sheet_static(subj, app):  # the subject sheet for GATE; pages.js redraws it for the chosen exam and with what is done
    rows = []
    for s in subj:
        c = totals(s["topics"])
        gate = [t for t in s["topics"] if t["count"]]
        tops, n = (gate, c["gate"]) if gate else (s["topics"], sum(c.values()))
        rows.append(f'<li><a class="sheet-row" href="{app}{s["id"]}/index.html"><span class="name">{esc(s["title"])}</span>{bubbles(len(tops))}'
                    f'<span class="count num">{many(n, "question")}</span></a></li>')
    return '<ul class="sheet" id="sheet">' + "\n".join(rows) + "</ul>"


def home_page(subj, root):
    app, url = ("practice/", f"{SITE}/") if root else ("", f"{PRACTICE_SITE}/")
    files = app + "assets/"
    if root:  # its links go straight to the practice domain; only its scripts and styles come from practice/
        app = f"{PRACTICE_SITE}/"
    c = totals([t for s in subj for t in s["topics"]])
    total = sum(c.values())
    q = next(x for x in json.load(open(os.path.join(DATA, STARTER[0], STARTER[1] + ".json"))) if x["id"] == STARTER[2])
    title = "GATE CSE, UGC NET, ISRO and bank SO practice: past questions and mock tests | Learn Visually"
    desc = (f"{total:,} past questions for GATE CSE, UGC NET, ISRO and bank SO IT, topic by topic in sets of 10, with every answer explained, "
            "10 full GATE mock tests and your progress saved. Free, no sign-up needed.")
    ld = {"@context": "https://schema.org", "@graph": [
        {"@type": "WebSite", "@id": f"{url}#website", "url": url, "name": "Learn Visually", "description": desc, "inLanguage": "en"},
        {"@type": "EducationalOrganization", "name": "Learn Visually", "url": f"{SITE}/", "logo": SHARE}]}
    tags = "".join("\n    " + x for x in (ROOT_HEAD if root else ROOT_HEAD[:1]))  # ownership proof on both domains, ads only on the main one
    starter = {k: q[k] for k in ("id", "label", "subject", "topic", "type", "marks", "q", "options", "answer", "solution")}
    main_html = f"""<div class="now">
<section class="now-main" id="now">
<h1>Start with one real exam question</h1>
<p class="lede">{total:,} past questions for GATE CSE, UGC NET, ISRO and bank SO, each one explained. Here is the first.</p>
<div id="starter" style="margin-top:32px">
<div class="q-meta"><span>{esc(q["label"])}</span><span>{marks_text(q)}</span></div>
<div class="q-text">{q["q"]}</div>
<div id="starter-ans">{options_form(q, "first")}</div>
<button type="button" class="btn btn-ink btn-big" id="starter-go" style="margin-top:20px" hidden>Check my answer</button>
</div>
<script type="application/json" id="starter-data">{jsafe(starter)}</script>
</section>
<aside class="today" id="today" aria-label="Today"></aside>
</div>
<section class="sec" id="syllabus">
<div class="sec-head"><h2>Your answer sheet</h2><p>One bubble for each topic. It fills as you finish its sets.</p></div>
<div style="margin-bottom:14px">{exam_choice(EXAMS, "I am preparing for")}</div>
{sheet_static(subj, app)}
</section>
<section class="sec">
<div class="sec-head"><div><h2>Sit a full GATE paper</h2><p style="margin-top:10px">10 mock tests of 65 real questions, 100 marks and 3 hours, on a screen that works like the real one. No question comes twice.</p></div>
<a class="btn" href="{app}mock.html">See the mock tests</a></div>
</section>"""
    if root:
        main_html += """
<section class="sec">
<div class="sec-head"><div><h2>Lessons</h2><p style="margin-top:10px">Stuck on an idea? <a href="cs/index.html">Computer science lessons</a> let you step through scheduling, paging, SQL, sorting and more.
<a href="ml.html">Machine Learning Studio</a> does the same for machine learning.</p></div></div>
</section>"""
    return page(head(title, desc, url, files, ld, extra=tags, share=(f"{total:,} real exam questions, explained",
                "GATE CSE, UGC NET, ISRO and bank SO IT. Solve in sets of 10, check each answer, get your score. Free, no sign-up needed.")), "home", main_html, app, "", SOURCES)


def mock_page(subj):
    bp = json.load(open(os.path.join(DATA, "blueprint.json")))
    mocks = json.load(open(os.path.join(DATA, "mocks.json")))["mocks"]
    names = {s["id"]: s["title"] for s in subj}
    target = sorted(bp["mockTargetMarks"].items(), key=lambda x: -x[1])
    top = target[0][1]
    bars = "\n".join(f'<div><span>{esc(names[s])}</span><span class="bar" aria-hidden="true"><i style="width:{100 * m / top:.0f}%"></i></span>'
                     f'<span class="v num">{m} marks</span></div>' for s, m in target)
    opts = "".join(f'<option value="{s["id"]}">{esc(s["title"])} ({totals(s["topics"])["gate"]})</option>' for s in subj if totals(s["topics"]).get("gate"))
    items = "\n".join(f'<li><a href="test.html?mode=mock&amp;m={m["n"]}" data-key="mock:{m["n"]}"><span class="dial num"><span class="sr">GATE CSE mock </span>{m["n"]}</span><small class="num">Not taken</small></a></li>' for m in mocks)
    main_html = f"""<header class="page-head"><h1>Mock tests</h1>
<p class="lede">Each full mock has 65 real GATE questions for 100 marks in 180 minutes. Everyone gets the same 10 papers, and no question comes twice.</p></header>
<section class="sec" style="margin-top:40px"><h2 class="sr">Full GATE CSE mocks</h2>
<ol class="mocks">
{items}
</ol></section>
<section class="sec"><div class="sec-head"><div><h2>Test one subject</h2><p style="margin-top:10px">Random GATE questions, 3 minutes each, marked like the real paper.</p></div></div>
<form class="form" id="test-form" action="test.html"><input type="hidden" name="mode" value="subject" />
<label>Subject<select id="test-s" name="s">{opts}</select></label>
<label>Questions<select id="test-n" name="count"><option>10</option><option selected>20</option><option>30</option><option>65</option></select></label>
<button type="submit" class="btn btn-ink">Start the test</button></form></section>
<section class="sec"><div class="sec-head"><div><h2>What a mock contains</h2><p style="margin-top:10px">Marks for each subject, taken from the GATE papers of 2014 to 2026. A mock may differ by a mark or two, as real papers do.</p></div></div>
<div class="bars">
{bars}
</div></section>"""
    url = f"{PRACTICE_SITE}/mock.html"
    title = "10 full GATE CSE mock tests from real past questions | Learn Visually"
    desc = ("Ten full GATE CSE mock tests built only from real previous year questions: 65 questions, 100 marks, 180 minutes, with negative marking, "
            "the real question palette and full solutions. Also timed tests for one subject.")
    return page(head(title, desc, url, "assets/"), "tests", main_html, "", "", SOURCES)


def stats_page():
    main_html = """<header class="page-head"><h1>Your progress</h1></header>
<dl class="facts num" id="facts" style="margin-top:32px"></dl>
<section class="sec" style="margin-top:44px"><h2 style="margin-bottom:16px">Days you practised</h2><div class="cal" id="cal" role="img" tabindex="0"></div></section>
<div id="mine">
<section class="sec"><div class="sec-head"><h2>Work on these next</h2></div><div id="weak"></div></section>
<section class="sec"><div class="sec-head"><h2>By subject</h2></div><div id="subjects"></div></section>
<section class="sec"><div class="sec-head"><h2>Sets and tests you finished</h2><p>Open one to see your answers again.</p></div><div id="history"></div></section>
</div>
<section class="sec" id="account"><h2>Keep your progress</h2></section>"""
    return page(head("Your progress | Learn Visually", "Your practice progress: streak, weakest topics, accuracy and time per question by subject, and every set and mock test you finished.",
                     f"{PRACTICE_SITE}/stats.html", "assets/"), "progress", main_html, "")


def test_page():
    return (head("Practice | Learn Visually", "Solve past GATE CSE, UGC NET, ISRO and bank SO questions one at a time with explanations, or as a timed test on a GATE-style screen.",
                 f"{PRACTICE_SITE}/test.html", "assets/", scripts=("player.js",)) +
            '  <body data-lvp-page="test">\n    <main id="run" style="padding:0"><p class="wrap muted" style="padding-top:40px">Loading the questions…</p></main>\n'
            '    <noscript><p class="wrap">Solving needs JavaScript. Every question with its answer is also on its <a href="index.html">topic page</a>.</p></noscript>\n  </body>\n</html>\n')


def history_page():  # the old address of the progress page
    url = f"{PRACTICE_SITE}/stats.html"
    return ('<!DOCTYPE html>\n<html lang="en">\n  <head>\n    <meta charset="UTF-8" />\n    <title>Your progress | Learn Visually</title>\n'
            f'    <meta name="robots" content="noindex" />\n    <link rel="canonical" href="{url}" />\n    <meta http-equiv="refresh" content="0; url=stats.html" />\n'
            '  </head>\n  <body><p>This page moved to <a href="stats.html">Your progress</a>.</p></body>\n</html>\n')


HERO_RE = re.compile(r"\s*<!-- practice-link:start -->.*?<!-- practice-link:end -->", re.S)


def link_learn_pages(by_s, stitles):
    """Write the practice links into every cs/<s>/<t>.html (idempotent: old blocks are replaced)."""
    count = {}
    for s, tl in by_s.items():
        for x in tl:
            count[(s, x["topic"])] = x
    done = 0
    for f in sorted(glob.glob(os.path.join(ROOT, "cs", "*", "*.html"))):
        s, t = os.path.basename(os.path.dirname(f)), os.path.basename(f)[:-5]
        if t == "index" or s not in by_s:
            continue
        raw = HERO_RE.sub("", open(f).read())
        x = count.get((s, t))
        if x and not x["count"]:
            xn = sum(g["count"] for g in x["extra"])
            href, text = f"../../practice/{s}/{t}.html", f"Practise {xn} UGC NET / bank SO IT / ISRO questions on {x['title']}"
            sub = "answers and step-by-step solutions"
            more = f'<p class="cs-practice-more"><a href="{href}">{esc(text)}</a> — answer, check each explanation, and get your score.</p>'
        elif x:
            href, text = f"../../practice/{s}/{t}.html", f"Practise all {x['count']} GATE PYQs on {x['title']}"
            sub = f"{x['sets']} set{'s' if x['sets'] > 1 else ''} of up to 10 · answers and step-by-step solutions"
            more = (f'<p class="cs-practice-more"><a href="{href}">Practise all {x["count"]} GATE PYQs on {esc(x["title"])}</a> '
                    f"in sets of 10 — answer, check each explanation, and get your score.</p>")
        else:
            n = sum(y["count"] for y in by_s[s])
            href, text = f"../../practice/{s}/", f"Practise {stitles.get(s, s)} GATE PYQs"
            sub = f"{n} previous year questions by topic"
            more = (f'<p class="cs-practice-more"><a href="{href}">Practise all {n} {esc(stitles.get(s, s))} GATE PYQs</a> '
                    f"topic by topic.</p>")
        hero = (f'\n        <!-- practice-link:start --><p class="cs-practice-cta"><a class="button primary" href="{href}">'
                f'{esc(text)} →</a> <span>{esc(sub)}</span></p><!-- practice-link:end -->')
        i = raw.find('<section class="page-hero">')
        j = raw.find("</section>", i)
        if i < 0 or j < 0:
            continue
        raw = raw[:j].rstrip() + hero + "\n      " + raw[j:]
        k = raw.find("<h2>Previous year questions</h2>")
        if k >= 0:
            k += len("<h2>Previous year questions</h2>")
            raw = raw[:k] + "\n            <!-- practice-link:start -->" + more + "<!-- practice-link:end -->" + raw[k:]
        open(f, "w").write(raw)
        done += 1
    return done


def main():
    cat = catalog()
    stitles = {x["id"]: x["title"] for x in cat["subjects"]}
    stitles.update({k: v for k, v in EXTRA.items() if k not in stitles})
    ttitles = {(x["subject"], x["slug"]): x["title"] for x in cat["topics"]}
    corder = {(x["subject"], x["slug"]): i for i, x in enumerate(cat["topics"])}
    idx = json.load(open(os.path.join(DATA, "index.json")))
    by_s, pages = {}, []
    xt, xidx = {}, {}
    if os.path.exists(os.path.join(EXTRA_DIR, "data", "index.json")):
        xt = json.load(open(os.path.join(EXTRA_DIR, "titles.json")))
        stitles.update({k: v for k, v in xt.items() if "/" not in k})
        xidx = {(e["subject"], e["topic"]): e for e in json.load(open(os.path.join(EXTRA_DIR, "data", "index.json")))}
    have = {(e["subject"], e["topic"]) for e in idx}
    idx += [{"subject": s, "topic": t, "title": e["title"], "page": e["learn"], "xonly": True} for (s, t), e in xidx.items() if (s, t) not in have]
    for e in idx:
        s, t = e["subject"], e["topic"]
        items = [] if e.get("xonly") else json.load(open(os.path.join(DATA, s, t + ".json")))
        extras = json.load(open(os.path.join(EXTRA_DIR, "data", s, t + ".json"))) if (s, t) in xidx else []
        if not items and not extras:  # keep every item (a few UGC NET / ISRO ones too): sets must match LVPCore.topicSets on the hub
            continue
        title = e.get("title") or ttitles.get((s, t)) or t.replace("-", " ").capitalize()
        learn = os.path.exists(os.path.join(ROOT, "cs", s, t + ".html"))
        out, nsets, info = topic_page(s, t, title, stitles.get(s, s), items, learn, extras)
        os.makedirs(os.path.join(ROOT, "practice", s), exist_ok=True)
        open(os.path.join(ROOT, "practice", s, t + ".html"), "w").write(out)
        years = sorted({int(q["year"]) for q in items if str(q.get("year") or "").isdigit()}) or [0]
        by_s.setdefault(s, []).append({"topic": t, "title": title, "count": len(items), "sets": nsets, "extra": info, "learn": learn,
                                       "years": f"{years[0]}–{years[-1]}" if len(years) > 1 else str(years[0]),
                                       "o": corder.get((s, t), 999)})
        pages.append(f"practice/{s}/{t}.html")
    for s, tl in by_s.items():
        tl.sort(key=lambda x: (x["o"], x["title"]))
        open(os.path.join(ROOT, "practice", s, "index.html"), "w").write(subject_page(s, stitles.get(s, s), tl))
        pages.append(f"practice/{s}/")
    subj = [{"id": s, "title": stitles.get(s, s), "topics": by_s[s]} for s in sorted(by_s, key=lambda s: ORDER.index(s) if s in ORDER else 99)]
    P = os.path.join(ROOT, "practice")
    for name, text in (("index.html", home_page(subj, False)), ("mock.html", mock_page(subj)), ("stats.html", stats_page()),
                       ("test.html", test_page()), ("history.html", history_page())):
        open(os.path.join(P, name), "w").write(text)
    if os.path.exists(os.path.join(ROOT, "ml.html")):  # until the old ML home has moved there, the site root is not replaced
        text = home_page(subj, True)
        open(os.path.join(ROOT, "index.html"), "w").write(text)
    else:
        print("ml.html is missing: root index.html not written")
    subj = [{"id": x["id"], "title": x["title"], "topics": [{k: t[k] for k in ("topic", "title", "count", "sets") + (("extra",) if t["extra"] else ()) + (("learn",) if t["learn"] else ())}
                                                            for t in x["topics"]]} for x in subj]
    json.dump({"pages": pages, "subjects": subj}, open(os.path.join(ROOT, "practice", "topics.json"), "w"),
              ensure_ascii=False, indent=0)
    # the practice domain has its own sitemap and robots.txt; the main site's sitemap lists only the main site
    today = datetime.date.today().isoformat()
    urls = [f"{PRACTICE_SITE}/", f"{PRACTICE_SITE}/mock.html"] + [f"{PRACTICE_SITE}/{p[len('practice/'):]}" for p in pages]
    open(os.path.join(P, "sitemap.xml"), "w").write(
        '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + "".join(
            f"  <url><loc>{u}</loc><lastmod>{today}</lastmod><changefreq>monthly</changefreq><priority>{0.9 if i < 2 else 0.7}</priority></url>\n"
            for i, u in enumerate(urls)) + "</urlset>\n")
    open(os.path.join(P, "robots.txt"), "w").write(f"User-agent: *\nAllow: /\n\nSitemap: {PRACTICE_SITE}/sitemap.xml\n")
    sm = os.path.join(ROOT, "sitemap.xml")
    raw = open(sm).read()
    open(sm, "w").write(re.sub(r"  <!-- practice-topics:start -->.*?<!-- practice-topics:end -->\n", "", raw, flags=re.S))
    print(f"learn pages linked: {link_learn_pages(by_s, stitles)}")
    print(f"{len(pages)} pages ({sum(len(v) for v in by_s.values())} topics, {len(by_s)} subjects)")


if __name__ == "__main__":
    main()
