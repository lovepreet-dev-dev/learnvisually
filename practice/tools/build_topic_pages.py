#!/usr/bin/env python3
"""Build one static, indexable practice page per subtopic + one page per subject.

  python3 practice/tools/build_topic_pages.py        (run after build_bank.py)

Writes (all generated — edit this script, not the pages):
  practice/<subject>/<topic>.html  every PYQ of the topic, in sets of 10 (same split as LVPCore.topicSets), with
                                   options, answer and step-by-step solution in the HTML (crawlable, works without JS).
                                   practice/assets/topic.js turns each set into practice mode: pick answers, "Show answer
                                   & explanation" per question, Submit → score out of the set size + the wrong ones,
                                   attempt saved in the browser (key set:<s>/<t>/<n>, same as the hub/runner).
  practice/<subject>/index.html    the subject's topics with question counts and set links.
  practice/topics.json             list of generated pages (used by sitemap update below).
  cs/<subject>/<topic>.html        (the "learn" pages) get a static link block to their practice page — in the hero and
                                   under "Previous year questions" — between <!-- practice-link:start/end --> markers;
                                   learn pages without a PYQ topic link to their subject's practice page.
  sitemap.xml                      <url> entries for every generated page are kept between
                                   <!-- practice-topics:start --> and <!-- practice-topics:end -->.
"""
import glob, html, json, os, re, datetime

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
DATA = os.path.join(ROOT, "practice", "data")
SITE = "https://www.learnvisually.fun"
V = "20261223c"
EXTRA_DIR = os.path.join(ROOT, "practice", "extra")
# extra exams: id → (name in headings, short name on set buttons, text shown with the score)
XGROUPS = {"net": ("UGC NET Computer Science", "NET", "With UGC NET marking (2 marks each, no negative marks)"),
           "bank": ("Bank SO IT — SBI and IBPS", "Bank", "With bank marking (1 mark each, −¼ for a wrong answer)"),
           "isro": ("ISRO Computer Science", "ISRO", "With ISRO marking (−⅓ for a wrong answer)"),
           "unverified": ("Practice (unverified)", "Extra", "One mark each, no negative marks")}
EXTRA = {"ga": "General Aptitude", "maths": "Engineering & Discrete Maths", "dl": "Digital Logic",
         "prog": "C Programming", "cn": "Computer Networks"}
ORDER = ["ga", "maths", "dl", "coa", "prog", "ds", "algo", "toc", "cd", "os", "dbms", "cn"]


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


def head(title, desc, url, depth, extra_ld):
    r = "../" * depth
    return f"""<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>{esc(title)}</title>
    <!-- meta:start -->
    <meta name="description" content="{esc(desc)}" />
    <meta name="author" content="Learn Visually" />
    <meta name="theme-color" content="#0d7a72" />
    <link rel="canonical" href="{url}" />
    <meta property="og:type" content="website" />
    <meta property="og:site_name" content="Learn Visually" />
    <meta property="og:title" content="{esc(title)}" />
    <meta property="og:description" content="{esc(desc)}" />
    <meta property="og:url" content="{url}" />
    <meta property="og:image" content="{SITE}/assets/og-image.jpg" />
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:title" content="{esc(title)}" />
    <meta name="twitter:description" content="{esc(desc)}" />
    <!-- meta:end -->
    <script type="application/ld+json">{json.dumps(extra_ld, ensure_ascii=False)}</script>
    <script>
      (function () {{
        try {{
          var s = localStorage.getItem("mls-theme");
          var d = s ? s === "dark" : window.matchMedia("(prefers-color-scheme: dark)").matches;
          document.documentElement.setAttribute("data-theme", d ? "dark" : "light");
        }} catch (e) {{ document.documentElement.setAttribute("data-theme", "light"); }}
      }})();
    </script>
    <link rel="stylesheet" href="{r}assets/styles.css?v=20261005180000" />
    <link rel="stylesheet" href="{r}cs/assets/cs.css?v=20261217a" />
    <link rel="stylesheet" href="{r}practice/assets/practice.css?v={V}" />
    <script defer src="{r}cs/assets/cs-catalog.js?v=20261217y9"></script>
    <script defer src="{r}cs/assets/cs.js?v=20261222a"></script>
    <script defer src="{r}practice/assets/practice-core.js?v={V}"></script>
    <script defer src="{r}practice/assets/topic.js?v={V}"></script>
  </head>
"""


def crumbs(items):
    return {"@type": "BreadcrumbList", "itemListElement": [
        {"@type": "ListItem", "position": i + 1, "name": n, "item": u} for i, (n, u) in enumerate(items)]}


def kind(q):
    return "NAT" if q.get("nat") else ("MSQ" if isinstance(q.get("answer"), list) else "MCQ")


def answer_text(q):
    if q.get("nat"):
        lo, hi = q["nat"][0], q["nat"][-1]
        return f"{lo}" if lo == hi else f"{lo} to {hi}"
    a = q["answer"] if isinstance(q["answer"], list) else [q["answer"]]
    return ", ".join(f"({chr(65 + k)})" for k in a)


def question_html(q, n):
    k = kind(q)
    marks = f"{q['marks']} mark{'s' if q['marks'] == 2 else ''}" if q.get("marks") else "marks not on record"
    data = {"type": k}
    if k == "NAT":
        data["nat"] = q["nat"]
    else:
        data["answer"] = q["answer"]
    h = [f'<article class="lvt-q" id="q-{esc(q["id"])}" data-id="{esc(q["id"])}" data-q=\'{esc(json.dumps(data))}\' '
         f'data-marks="{q.get("marks") or 1}"' + (f' data-neg="{q["neg"]}"' if "neg" in q else "") + ">",
         f'<header class="lvt-qhead"><span class="lvt-qno">Q{n}</span><span class="lvt-tag">{esc(q["label"])}</span>'
         f'<span class="lvt-tag">{k} · {marks}</span></header>',
         f'<div class="lvt-qtext">{q["q"]}</div>']
    if k == "NAT":
        h.append('<label class="lvt-nat">Your answer <input type="text" inputmode="decimal" autocomplete="off" '
                 f'aria-label="Your numerical answer for question {n}" /></label>')
    else:
        typ = "checkbox" if k == "MSQ" else "radio"
        if k == "MSQ":
            h.append('<p class="lvp-muted lvt-hint">More than one option may be correct.</p>')
        h.append('<ol class="lvt-opts">')
        for i, o in enumerate(q["options"]):
            h.append(f'<li><label><input type="{typ}" name="a-{esc(q["id"])}" value="{i}" />'
                     f'<span class="lvt-letter">{chr(65 + i)}</span><span class="lvt-otext">{o}</span></label></li>')
        h.append("</ol>")
    sol = "".join(f"<li>{s}</li>" for s in (q.get("solution") or []))
    h.append(f'<details class="lvt-ans"><summary>Show answer &amp; explanation</summary>'
             f'<p class="lvt-correct"><b>Answer:</b> {esc(answer_text(q))}</p>'
             + (f"<ol>{sol}</ol>" if sol else "") + "</details>")
    h.append("</article>")
    return "\n".join(h)


def cut(items, size=10):  # extra sets keep the order in which papers were added, so older sets never change
    sets = [items[i:i + size] for i in range(0, len(items), size)]
    if len(sets) > 1 and len(sets[-1]) < (size + 1) // 2:
        last = sets.pop()
        sets[-1] = sets[-1] + last
    return sets


def extra_sets(extras):
    """[(group id, set number, items)] in XGROUPS order"""
    return [(g, k + 1, st) for g in XGROUPS for k, st in enumerate(cut([q for q in extras if q["group"] == g]))]


def names_of(extras):
    have = {q["group"] for q in extras}
    return " and ".join(n for g, n in (("net", "UGC NET CS"), ("bank", "SBI / IBPS SO IT"), ("isro", "ISRO")) if g in have) or "exam"


def topic_page(s, t, title, stitle, items, cs_page, extras=()):
    sets = topic_sets(items)
    years = sorted({int(q["year"]) for q in items if str(q.get("year", "")).isdigit() and str(q.get("exam", "")).startswith("GATE")})
    yr = f"{years[0]}–{years[-1]}" if len(years) > 1 else (str(years[0]) if years else "")
    other = sum(not str(q.get("exam", "")).startswith("GATE") for q in items)
    ng = len(items) - other
    m1 = sum(q.get("marks") == 1 for q in items)
    m2 = sum(q.get("marks") == 2 for q in items)
    n = len(items)
    xs, xn, xname = extra_sets(extras), len(extras), names_of(extras)
    url = f"{SITE}/practice/{s}/{t}.html"
    ptitle = f"{title} GATE PYQs ({n} questions, {yr}) with solutions | Learn Visually"
    desc = (f"Practise all {n} GATE CSE previous year questions on {title} ({stitle}, {yr}) in sets of 10. "
            f"Answer, check each answer with a step-by-step explanation, submit for your score. Free, no sign-up.")
    if xn and n:
        ptitle = f"{title} PYQs: {n} GATE + {xn} {xname} questions | Learn Visually"
        desc = (f"Practise {n} GATE CSE and {xn} {xname} previous questions on {title} ({stitle}) in sets of 10. "
                f"Check each answer with a step-by-step explanation, submit for your score. Free, no sign-up.")
    elif xn:
        ptitle = f"{title}: {xn} {xname} questions with solutions | Learn Visually"
        desc = (f"Practise {xn} {xname} previous questions on {title} ({stitle}) in sets of 10. "
                f"Check each answer with a step-by-step explanation, submit for your score. Free, no sign-up.")
    exams = "GATE CSE" if n and not xn else f"GATE CSE, {xname}" if n else xname
    ld = {"@context": "https://schema.org", "@graph": [
        {"@type": "Quiz", "name": f"{title} — {exams} previous year questions", "about": title,
         "educationalLevel": exams, "numberOfQuestions": n + xn, "url": url, "inLanguage": "en",
         "isAccessibleForFree": True, "provider": {"@type": "Organization", "name": "Learn Visually", "url": SITE}},
        crumbs([("Practice", f"{SITE}/practice/"), (stitle, f"{SITE}/practice/{s}/"), (title, url)])]}
    out = [head(ptitle, desc, url, 2, ld),
           f'  <body data-cs-root="../../" data-lvt="topic" data-lvt-s="{s}" data-lvt-t="{t}" data-lvt-title="{esc(title)}">',
           '    <div class="site-shell">', '      <section class="section lvt-page">',
           f'<nav class="lvt-crumbs" aria-label="Breadcrumb"><a href="../index.html">GATE practice</a> › '
           f'<a href="index.html">{esc(stitle)}</a> › <span aria-current="page">{esc(title)}</span></nav>',
           f"<h1>{esc(title)} — {'GATE ' if n else ''}previous year questions</h1>",
           f'<p class="lvt-lede">GATE papers have not asked this topic. Here are {xn} {esc(xname)} question{"s" if xn > 1 else ""} on '
           f"<b>{esc(title)}</b>, reworded with our own step-by-step solutions, in sets of up to 10. Your scores stay in this browser.</p>"
           if not n else f'<p class="lvt-lede">All {ng} GATE CSE questions on <b>{esc(title)}</b> from {yr} '
           f"({m1} one-mark, {m2} two-mark{', ' + str(ng - m1 - m2) + ' marks not on record' if ng - m1 - m2 > 0 else ''}), "
           + (f"plus {other} UGC NET / ISRO question{'s' if other > 1 else ''}, " if other else "") + f"reworded with our own step-by-step solutions. Pick a set of 10, answer the questions, open "
           f"<i>Show answer &amp; explanation</i> under any question, or answer all of them and press <i>Submit</i> "
           f"for your score. Your scores stay in this browser.</p>"
           + (f'<p class="lvt-lede">Below the GATE sets: {xn} {esc(xname)} question{"s" if xn > 1 else ""} on the same topic, in their own sets.</p>' if xn else "")]
    if cs_page:
        out.append(f'<p class="lvt-learn">New to this topic? <a href="../../cs/{s}/{t}.html">Learn {esc(title)} '
                   f"visually</a> first.</p>")
    gate_nav = '<span class="lvt-setgroup">GATE</span>' if xs and sets else ""
    xnav = ""
    for g, k, st in xs:
        xnav += (f'<span class="lvt-setgroup">{esc(XGROUPS[g][0])}</span>' if k == 1 else "") + (
            f'<a class="lvp-set lvp-xset" href="#set-{g}-{k}" data-set="{g}-{k}">{XGROUPS[g][1]} set {k}<span class="lvt-setn">{len(st)} Q</span></a>')
    out.append('<nav class="lvt-setnav" aria-label="Question sets">' + gate_nav + "".join(
        f'<a class="lvp-set" href="#set-{k + 1}" data-set="{k + 1}">Set {k + 1}'
        f'<span class="lvt-setn">{len(st)} Q</span></a>' for k, st in enumerate(sets)) + xnav + "</nav>")
    qn = 0
    for k, st in enumerate(sets):
        out.append(f'<section class="lvt-set" id="set-{k + 1}" data-set="{k + 1}" aria-labelledby="set-{k + 1}-h">')
        out.append(f'<h2 id="set-{k + 1}-h">Set {k + 1} <span class="lvp-muted">· questions {qn + 1}–{qn + len(st)}</span></h2>')
        for q in st:
            qn += 1
            out.append(question_html(q, qn))
        out.append(f'<div class="lvt-submitbar"><button type="button" class="button primary lvt-submit">Submit set {k + 1}'
                   f'</button><button type="button" class="button lvt-reset">Clear answers</button></div>'
                   f'<div class="lvt-result" aria-live="polite"></div>')
        out.append("</section>")
    for g, k, st in xs:
        name = f"{XGROUPS[g][1]} set {k}"
        out.append(f'<section class="lvt-set lvt-x" id="set-{g}-{k}" data-set="{g}-{k}" data-name="{name}" '
                   f'data-marking="{XGROUPS[g][2]}" aria-labelledby="set-{g}-{k}-h">')
        out.append(f'<h2 id="set-{g}-{k}-h">{esc(XGROUPS[g][0])} — set {k} <span class="lvp-muted">· {len(st)} question{"s" if len(st) > 1 else ""}</span></h2>')
        for i, q in enumerate(st):
            out.append(question_html(q, i + 1))
        out.append(f'<div class="lvt-submitbar"><button type="button" class="button primary lvt-submit">Submit {name}'
                   f'</button><button type="button" class="button lvt-reset">Clear answers</button></div>'
                   f'<div class="lvt-result" aria-live="polite"></div>')
        out.append("</section>")
    foot = []
    if any(q["group"] == "net" for q in extras):
        foot.append("UGC NET questions are from the official papers, reworded; answers checked against the official final keys where they exist.")
    if any(q["group"] == "bank" for q in extras):
        foot.append("SBI and IBPS do not publish their papers: bank questions are recalled by candidates (memory-based), reworded and solved here.")
    if foot:
        out.append(f'<p class="lvp-muted lvt-foot">{" ".join(foot)}</p>')
    if not n:
        out.append(f'<p class="lvp-muted lvt-foot"><a href="index.html">More {esc(stitle)} topics</a> · <a href="../stats.html">Your progress</a></p>')
    else:
        out.append(f'<p class="lvp-muted lvt-foot">GATE questions are from the official GATE CSE papers, reworded; answers checked '
               f'against the official keys where they exist (none were published for 1991–1995; those are solved and checked here). Labels give the paper and year. <a href="index.html">More {esc(stitle)} topics</a> · '
               f'<a href="../stats.html">Your progress</a></p>')
    out += ["      </section>", "    </div>", "  </body>", "</html>", ""]
    info = []
    for g in XGROUPS:
        c = [len(st) for gg, k, st in xs if gg == g]
        if c:
            info.append({"id": g, "short": XGROUPS[g][1], "count": sum(c), "sets": len(c)})
    return "\n".join(out), len(sets), info


def subject_page(s, stitle, topics):
    url = f"{SITE}/practice/{s}/"
    n = sum(x["count"] for x in topics)
    xn = sum(g["count"] for x in topics for g in x["extra"])
    ptitle = f"{stitle} GATE PYQs by topic ({n} questions) | Learn Visually"
    if xn:
        ptitle = f"{stitle} PYQs by topic: " + (f"{n} GATE + " if n else "") + f"{xn} UGC NET / bank SO IT / ISRO | Learn Visually"
    desc = ("" if n else f"{xn} UGC NET and bank SO IT questions on {stitle}, topic by topic, in sets of 10 with answers and step-by-step "
            f"solutions. Free practice; scores saved in your browser.") or (f"{n} GATE CSE previous year questions on {stitle}, topic by topic, in sets of 10 with answers and "
            f"step-by-step solutions. Free practice; scores saved in your browser.")
    ld = {"@context": "https://schema.org", "@graph": [
        {"@type": "CollectionPage", "name": f"{stitle} GATE PYQs by topic", "url": url},
        crumbs([("Practice", f"{SITE}/practice/"), (stitle, url)])]}
    out = [head(ptitle, desc, url, 2, ld),
           f'  <body data-cs-root="../../" data-lvt="subject" data-lvt-subject="{s}">', '    <div class="site-shell">',
           '      <section class="section lvt-page">',
           f'<nav class="lvt-crumbs" aria-label="Breadcrumb"><a href="../index.html">GATE practice</a> › '
           f'<span aria-current="page">{esc(stitle)}</span></nav>',
           f"<h1>{esc(stitle)} — {'GATE ' if n else ''}PYQs by topic</h1>",
           f'<p class="lvt-lede">' + " and ".join(([f"{n} GATE"] if n else []) + ([f"{xn} UGC NET / bank SO IT / ISRO"] if xn else [])) +
           f' previous year questions in {len(topics)} topics. Open a topic to practise its '
           f"questions in sets of 10.</p>", '<ul class="lvt-topiclist">']
    for x in topics:
        sets = "".join(f'<a class="lvp-set" href="{x["topic"]}.html#set-{k}" data-key="set:{s}/{x["topic"]}/{k}">Set {k}</a>'
                       for k in range(1, x["sets"] + 1))
        sets += "".join(f'<a class="lvp-set lvp-xset" href="{x["topic"]}.html#set-{g["id"]}-{k}" data-key="set:{s}/{x["topic"]}/{g["id"]}-{k}">{g["short"]} {k}</a>'
                        for g in x["extra"] for k in range(1, g["sets"] + 1))
        meta = [f'{x["count"]} GATE PYQs · {x["years"]}'] if x["count"] else []
        meta += [f'{g["count"]} {g["short"]}' for g in x["extra"]]
        out.append(f'<li><div class="lvp-topic-name"><a href="{x["topic"]}.html">{esc(x["title"])}</a>'
                   f'<span class="lvp-muted">{" · ".join(meta)}</span></div>'
                   f'<div class="lvp-setrow">{sets}</div></li>')
    out += ["</ul>", "      </section>", "    </div>", "  </body>", "</html>", ""]
    return "\n".join(out)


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
        page, nsets, info = topic_page(s, t, title, stitles.get(s, s), items, e.get("page", True) is not False, extras)
        os.makedirs(os.path.join(ROOT, "practice", s), exist_ok=True)
        open(os.path.join(ROOT, "practice", s, t + ".html"), "w").write(page)
        years = sorted({int(q["year"]) for q in items if str(q.get("year", "")).isdigit()}) or [0]
        by_s.setdefault(s, []).append({"topic": t, "title": title, "count": len(items), "sets": nsets, "extra": info,
                                       "years": f"{years[0]}–{years[-1]}" if len(years) > 1 else str(years[0]),
                                       "o": corder.get((s, t), 999)})
        pages.append(f"practice/{s}/{t}.html")
    for s, tl in by_s.items():
        tl.sort(key=lambda x: (x["o"], x["title"]))
        open(os.path.join(ROOT, "practice", s, "index.html"), "w").write(subject_page(s, stitles.get(s, s), tl))
        pages.append(f"practice/{s}/")
    subj = [{"id": s, "title": stitles.get(s, s), "topics": [{k: x[k] for k in ("topic", "title", "count", "sets") + (("extra",) if x["extra"] else ())} for x in by_s[s]]}
            for s in sorted(by_s, key=lambda s: ORDER.index(s) if s in ORDER else 99)]
    json.dump({"pages": pages, "subjects": subj}, open(os.path.join(ROOT, "practice", "topics.json"), "w"),
              ensure_ascii=False, indent=0)
    # sitemap block
    sm = os.path.join(ROOT, "sitemap.xml")
    raw = open(sm).read()
    today = datetime.date.today().isoformat()
    block = "  <!-- practice-topics:start -->\n" + "".join(
        f"  <url><loc>{SITE}/{p}</loc><lastmod>{today}</lastmod><changefreq>monthly</changefreq><priority>0.7</priority></url>\n"
        for p in pages + ["practice/stats.html"]) + "  <!-- practice-topics:end -->\n"
    if "<!-- practice-topics:start -->" in raw:
        raw = re.sub(r"  <!-- practice-topics:start -->.*?<!-- practice-topics:end -->\n", lambda m: block, raw, flags=re.S)
    else:
        raw = raw.replace("</urlset>", block + "</urlset>")
    open(sm, "w").write(raw)
    print(f"learn pages linked: {link_learn_pages(by_s, stitles)}")
    print(f"{len(pages)} pages ({sum(len(v) for v in by_s.values())} topics, {len(by_s)} subjects)")


if __name__ == "__main__":
    main()
