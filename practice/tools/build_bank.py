#!/usr/bin/env python3
"""Build the practice question bank (practice/data/<subject>/<topic>.json) from the PYQs already on the site.

Inputs (all inside this repo, plus the private GfG pool for metadata only):
  - cs/data/pyq/<subject>/<slug>.js        GATE PYQ banks (reworded, solved, checked)
  - inline <script class="pyq-data"> blocks in cs/<subject>/<slug>.html — only real exam items
    (GATE / UGC NET / ISRO); the "Practice" items stay on the topic pages and never enter the bank.
  - POOL (optional, private): ~/.claude/scheduled-tasks/learnvisually-cs-pages/pyq/raw/<quiz>.json
    used only to find the paper's question number → marks. No pool text is copied.

Bank items may carry "pool": "<GfG row id>" to pin the pool row (used when two rows of a paper look alike).

Marks rules (from the paper's question number):
  GA first (GATE 2016+): Q1–5 = 1, Q6–10 = 2 (GA), Q11–35 = 1, Q36–65 = 2.
  GA last (GATE 2010–2013): Q1–25 = 1, Q26–55 = 2, Q56–60 = 1, Q61–65 = 2 (GA).
They are used only for papers whose numbering checks out (all GA questions sit in the GA block, numbers unique);
otherwise "marks": null and the question is listed in practice/tools/marks-unknown.txt.

Marks that the pool cannot give come from practice/tools/official_marks.json (built by official_marks.py from the
official master question papers); such records carry "marks_src".

Run from the repo root:  python3 practice/tools/build_bank.py [POOL_DIR]
"""
import glob, html, json, os, re, sys, hashlib, collections

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
POOL = sys.argv[1] if len(sys.argv) > 1 else os.path.expanduser(
    "~/.claude/scheduled-tasks/learnvisually-cs-pages/pyq")
OUT = os.path.join(ROOT, "practice", "data")

# Papers whose GfG question numbers were checked to follow the paper (GA in Q1–10, no duplicate numbers).
# 2016 Set 2 (run 13): GA in Q1–10; its one duplicate (two "Q41", the XOR-count row is really Q18) stays marks-unknown.
NUMBERED_PAPERS = {
    "gate-cs-2016-set-1-gq", "gate-cs-2016-set-2-gq", "gate-cs-2017-set-1-gq", "gate-cs-2017-set-2-gq", "gate-cs-2018", "gate-cs-2019",
    "gate-cs-2020", "gate-cs-2021-set-1-2", "gate-cs-2021-set-2-2", "gate-cs-2022-23", "gate-cse-2023-6",
    "gate-cs-2025-set-1", "gate-cs-2025-set-2",
}
GA_LAST_PAPERS = {"gate-cs-2010-gq", "gate-cs-2011-gq", "gate-2012-gq", "gate-cs-2013-gq"}
# Pre-2010 papers (no GA section): slug → (last 1-mark question, last question). Official layouts: 2003–05 and IT 2004–05
# 90 Q = 30 × 1 + 60 × 2; 2006–08 and IT 2006–08 85 Q = 20 × 1 + 65 × 2; 2009 60 Q = 20 × 1 + 40 × 2. GfG numbering checked
# (run 5): common-data / linked-answer pairs sit at consecutive numbers inside the 2-mark block (e.g. 2006 76/77 … 80/81,
# 2008 76–85), 1-mark block questions are shorter (median ~250 vs ~380 chars). Duplicate numbers still → marks unknown.
OLD_PAPERS = {
    "gate-cs-2003-gq": (30, 90), "gate-cs-2004-gq": (30, 90), "gate-cs-2005-gq": (30, 90),
    "gate-it-2004-3-gq": (30, 90), "gate-it-2005-gq": (30, 90),
    "gate-cs-2006-gq": (20, 85), "gate-cs-2007-gq": (20, 85), "gate-cs-2008-gq": (20, 85),
    "gate-it-2006-gq": (20, 85), "gate-it-2007-2-gq": (20, 85), "gate-it-2008-gq": (20, 85),
    "gate-cs-2009-gq": (20, 60),
    # 1996–2002 (2026-12-23): section sizes from the original papers ("(25 x 1 = 25)", "ONE MARKS QUESTIONS (1-25)",
    # "TWO MARKS QUESTIONS (24-49)" …); GfG numbering checked against tesseract placements of each question in the
    # paper (practice/tools/old_marks.py): 1996 / 1997 / 1999 / 2000 / 2001 / 2002 agree on every placed question.
    # Numbers past the two-mark part are Section B (5-mark descriptive) → marks unknown. 1998 is NOT here: its GfG
    # numbering does not follow the paper, so its marks come from OCR placements in official_marks.json.
    "gate-cs-1996": (25, 50), "gate-cs-1997": (25, 50), "gate-cs-1999": (25, 50),
    "gate-cs-2000-gq": (23, 49), "gate-cs-2001-gq": (25, 50), "gate-cs-2002-gq": (25, 50),
}


def strip(s):
    s = re.sub(r"<[^>]+>", " ", s or "")
    s = html.unescape(s)
    return re.sub(r"\s+", " ", s).strip().lower()


def tokens(s):
    return set(re.findall(r"[a-z]{3,}|\d+(?:\.\d+)?", strip(s)))


def qno_marks(title, ga_last=False, old=None):
    m = re.search(r"Question\s*(\d+)", title.replace("\xa0", " "))
    if not m:
        return None, None
    n = int(m.group(1))
    if old:
        return n, (1 if 1 <= n <= old[0] else 2 if n <= old[1] else None)
    if ga_last:
        return n, (1 if n <= 25 or 56 <= n <= 60 else 2 if n <= 65 else None)
    if 1 <= n <= 5 or 11 <= n <= 35:
        return n, 1
    if 6 <= n <= 10 or 36 <= n <= 65:
        return n, 2
    return n, None


CONFLICTS = []


def load_pool():
    pool = {}
    for f in glob.glob(os.path.join(POOL, "raw", "*.json")):
        slug = os.path.basename(f)[:-5]
        try:
            d = json.load(open(f))
        except Exception:
            continue
        rows = []
        nums = collections.Counter()
        for q in d.get("questions", []):
            n, mk = qno_marks(q.get("title", ""), slug in GA_LAST_PAPERS, OLD_PAPERS.get(slug))
            nums[n] += 1
            opts = q.get("opts") or []
            text = q.get("q", "") + " " + " ".join(o.get("html", "") for o in opts if isinstance(o, dict))
            m2 = re.search(r"\b([12])[- ]?mark", q.get("title", ""), re.I)
            tm = int(m2.group(1)) if m2 else None
            if "2026" in slug:  # GATE 2026 rows often tag the marks inside the stem: "[GATE 2026 || SET-2 MCQ || 1-mark]"
                m3 = re.search(r"\(?\b([12])[- ]?marks?\b\s*\)?\s*\]?\s*$", strip(q.get("q", "")).replace("–", "-"), re.I)
                if m3:
                    qm = int(m3.group(1))
                    if tm is None:
                        tm = qm
                    elif tm != qm:  # title and stem disagree: keep the title (frozen mocks use it), list it for a hand check
                        CONFLICTS.append(f"{q.get('id')} {slug}: title {tm} mark(s), stem {qm} mark(s)")
            rows.append({"id": str(q.get("id")), "title": q.get("title", ""), "n": n, "marks": mk,
                         "tmarks": tm, "tok": tokens(text)})
        for r in rows:  # duplicate numbers → not trustworthy
            if slug not in NUMBERED_PAPERS | GA_LAST_PAPERS | set(OLD_PAPERS) or nums[r["n"]] > 1:
                r["marks"] = None
            if r["tmarks"]:  # the title (or a 2026 stem tag) states the marks (GATE 2026 quizzes)
                r["marks"] = r["tmarks"]
        pool[slug] = rows
    return pool


def match(item, rows):
    t = tokens(item["q"] + " " + " ".join(map(str, item.get("options", []))))
    best, second, br = 0, 0, None
    for r in rows:
        if not r["tok"]:
            continue
        j = len(t & r["tok"]) / max(1, len(t | r["tok"]))
        if j > best:
            best, second, br = j, best, r
        elif j > second:
            second = j
    if br and best >= 0.12 and best - second >= 0.03:
        return br, best
    return None, best


def kind(item):
    if "nat" in item:
        return "NAT"
    return "MSQ" if isinstance(item.get("answer"), list) else "MCQ"


def neg(k, marks):
    if k != "MCQ" or marks is None:
        return 0 if k != "MCQ" else None
    return round(marks / 3, 4)


def exam_of(item):
    e = (item.get("exam") or "").upper()
    if e.startswith("GATE IT") or (item.get("label") or "").upper().startswith("GATE IT"):
        return "GATE IT"
    if e.startswith("GATE"):
        return "GATE CS"
    if "NET" in e:
        return "UGC NET"
    if "ISRO" in e:
        return "ISRO"
    return None


def parse_set(label):
    m = re.search(r"Set\s*(\d)", label or "")
    return int(m.group(1)) if m else None


def main():
    pool = load_pool()
    banks = collections.defaultdict(list)
    unknown, unmatched = [], []
    seen, hids = set(), set()

    def add(subject, topic, item, origin):
        ex = exam_of(item)
        if not ex:
            return
        key = strip(item["q"])[:160]  # kept for stable hash ids
        # full stem + options: linked-answer pairs share a long stem and differ only after 160 chars / in options
        full = strip(item["q"]) + " || " + " | ".join(strip(str(o)) for o in item.get("options", [])) + " || " + json.dumps(item.get("nat"))
        if (subject, topic, full) in seen:
            return
        seen.add((subject, topic, full))
        k = kind(item)
        src = item.get("src", origin)
        marks, poolid, n, score = None, None, None, 0
        if src.startswith("gfg:"):
            hint = [x for x in pool.get(src[4:], []) if item.get("pool") and x["id"] == str(item["pool"])]
            r, score = (hint[0], 1.0) if hint else match(item, pool.get(src[4:], []))
            score = score if r else 0
            if r:
                marks, poolid, n = r["marks"], r["id"], r["n"]
            else:
                unmatched.append(f"{subject}/{topic} {item.get('label')} score={score:.2f} {strip(item['q'])[:70]}")
        if marks is None and src.startswith("official:") and item.get("marks") in (1, 2):
            marks = item["marks"]  # taken from an official master question paper (src names paper + question)
        year = item.get("year")
        if not year:
            m = re.search(r"(19|20)\d\d", item.get("label", ""))
            year = int(m.group(0)) if m else None
        st = parse_set(item.get("label"))
        base = re.sub(r"[^a-z]", "", ex.lower())
        hid = f"{base}-{year or 'x'}-{hashlib.sha1(key.encode()).hexdigest()[:8]}"
        if hid in hids:  # two different questions with the same first 160 chars
            hid = f"{base}-{year or 'x'}-{hashlib.sha1(full.encode()).hexdigest()[:8]}"
        hids.add(hid)
        if poolid:
            qid = f"{base}-{year}{'-s%d' % st if st else ''}-{poolid}"
        else:
            qid = hid
        rec = {"id": qid, "exam": ex, "label": item.get("label") or ex, "year": year, "set": st,
               "subject": subject, "topic": topic, "type": k, "marks": marks, "negative": neg(k, marks),
               "q": item["q"]}
        if k == "NAT":
            rec["nat"] = item["nat"]
        else:
            rec["options"] = item["options"]
            rec["answer"] = item["answer"]
        rec["solution"] = item.get("solution", [])
        rec["src"] = src
        if n:
            rec["qno"] = n
        rec["verified"] = item.get("verified") or ("solved and checked when the topic page was built ("
                                                   + ("GATE key via GfG quiz" if src.startswith("gfg:") else "notes") + ")")
        if marks is None and ex.startswith("GATE"):
            unknown.append(f"{qid} {rec['label']} {subject}/{topic}")
        rec["_score"], rec["_hid"], rec["_tok"] = (score if poolid else 0), hid, tokens(item["q"])
        rec["_item"], rec["_slug"], rec["_base"] = item, (src[4:] if src.startswith("gfg:") else None), base
        banks[(subject, topic)].append(rec)

    for f in sorted(glob.glob(os.path.join(ROOT, "cs", "data", "pyq", "*", "*.js"))):
        subject = os.path.basename(os.path.dirname(f))
        topic = os.path.basename(f)[:-3]
        m = re.search(r"\]\s*=\s*(\[.*\])\s*;?\s*$", open(f).read(), re.S)
        for it in json.loads(m.group(1)):
            add(subject, topic, it, "site-bank")
    # question-only topics (no explainer page): practice/bank/<subject>/<topic>.json = {"title": ..., "questions": [...]}
    titles = {}
    for f in sorted(glob.glob(os.path.join(ROOT, "practice", "bank", "*", "*.json"))):
        subject = os.path.basename(os.path.dirname(f))
        topic = os.path.basename(f)[:-5]
        d = json.load(open(f))
        titles[(subject, topic)] = d.get("title")
        for it in d.get("questions", []):
            add(subject, topic, it, "practice-bank")
    for f in sorted(glob.glob(os.path.join(ROOT, "cs", "*", "*.html"))):
        subject = os.path.basename(os.path.dirname(f))
        topic = os.path.basename(f)[:-5]
        if topic == "index":
            continue
        for b in re.findall(r'<script type="application/json" class="pyq-data">(.*?)</script>', open(f).read(), re.S):
            for it in json.loads(b).get("questions", []):
                if isinstance(it, dict) and it.get("exam") != "Practice":
                    add(subject, topic, it, "note:" + subject + "/" + topic)

    # one pool row ↔ one question: the same question on two topic pages is kept once (first topic, "also" lists
    # the others); a different question that matched the same row loses the row (hash id, marks unknown).
    groups = collections.defaultdict(list)
    for recs in banks.values():
        for r in recs:
            groups[r["id"]].append(r)
    drop, rematched = set(), []
    for qid, rs in list(groups.items()):
        if len(rs) < 2:
            continue
        rs.sort(key=lambda r: -r["_score"])
        top = rs[0]
        for r in rs[1:]:
            j = len(r["_tok"] & top["_tok"]) / max(1, len(r["_tok"] | top["_tok"]))
            same_page = (r["subject"], r["topic"]) == (top["subject"], top["topic"])
            if j >= 0.45 and not same_page:  # the same question on two topic pages
                top.setdefault("also", []).append(r["subject"] + "/" + r["topic"])
                drop.add(id(r))
                continue
            # a different question (often the other half of a linked-answer pair): try the paper's other rows
            claimed = {g.rsplit("-", 1)[-1] for g in groups}
            rows = [x for x in pool.get(r["_slug"] or "", []) if x["id"] not in claimed]
            alt, sc = match(r["_item"], rows) if rows else (None, 0)
            if alt:  # suggestion only — score alone picked wrong rows (run 5); verify, then pin with "pool" in the source item
                rematched.append(f"{r['label']} {r['subject']}/{r['topic']} → maybe row {alt['id']} (score {sc:.2f}) | {strip(r['q'])[:90]}")
            r["id"], r["marks"], r["negative"] = r["_hid"], None, neg(r["type"], None)
            r.pop("qno", None)
            if r["exam"].startswith("GATE"):
                unknown.append(f"{r['id']} {r['label']} {r['subject']}/{r['topic']} (pool row clash)")
    # marks read from the OFFICIAL master question papers (practice/tools/official_marks.py) fill what the pool can't;
    # entries with "force": true also override the pool (GATE 2026 rows whose GfG title and stem disagreed)
    offp = os.path.join(ROOT, "practice", "tools", "official_marks.json")
    official = json.load(open(offp)) if os.path.exists(offp) else {}
    filled = set()
    for recs in banks.values():
        for r in recs:
            o = official.get(r["id"])
            if o and (r["marks"] is None or (o.get("force") and r["marks"] != o["marks"])) and id(r) not in drop:
                r["marks"], r["negative"] = o["marks"], neg(r["type"], o["marks"])
                r["marks_src"] = f"{o['paper']} {o['qno']}"
                filled.add(r["id"])
    unknown = [u for u in unknown if u.split()[0] not in filled]
    for key in list(banks):
        banks[key] = [r for r in banks[key] if id(r) not in drop]
        for r in banks[key]:
            for k in ("_score", "_hid", "_tok", "_item", "_slug", "_base"):
                r.pop(k, None)
    index = []
    for (subject, topic), recs in sorted(banks.items()):
        recs.sort(key=lambda r: (r["exam"], -(r["year"] or 0), r["id"]))
        os.makedirs(os.path.join(OUT, subject), exist_ok=True)
        with open(os.path.join(OUT, subject, topic + ".json"), "w") as fh:
            json.dump(recs, fh, ensure_ascii=False, indent=0)
        entry = {"subject": subject, "topic": topic}
        if titles.get((subject, topic)):
            entry["title"] = titles[(subject, topic)]
            entry["page"] = False
        else:
            entry["page"] = os.path.exists(os.path.join(ROOT, "cs", subject, topic + ".html"))
        index.append(dict(entry, **{"count": len(recs),
                      "gate": sum(r["exam"].startswith("GATE") for r in recs),
                      "marks1": sum(r["marks"] == 1 for r in recs), "marks2": sum(r["marks"] == 2 for r in recs)}))
    with open(os.path.join(OUT, "index.json"), "w") as fh:
        json.dump(index, fh, indent=1)
    with open(os.path.join(ROOT, "practice", "tools", "marks-unknown.txt"), "w") as fh:
        fh.write("# GATE questions whose marks could not be read from the paper (marks: null)\n" + "\n".join(unknown) + "\n")
    with open(os.path.join(ROOT, "practice", "tools", "marks-conflicts.txt"), "w") as fh:
        fh.write("# GATE 2026 pool rows whose GfG title and stem tag give different marks (title kept; check against the official paper)\n"
                 + "\n".join(sorted(set(CONFLICTS))) + "\n")
    with open(os.path.join(ROOT, "practice", "tools", "pool-unmatched.txt"), "w") as fh:
        fh.write("# bank items not matched to a pool row (no qno/marks)\n" + "\n".join(unmatched) + "\n")
    tot = sum(i["count"] for i in index)
    print("pool-row clashes (check by hand, pin with \"pool\"):\n  " + "\n  ".join(rematched) if rematched else "no pool-row clashes")
    print(f"{len(index)} topics, {tot} questions; marks known {sum(i['marks1']+i['marks2'] for i in index)}; "
          f"marks unknown (GATE) {len(unknown)}; unmatched {len(unmatched)}")


if __name__ == "__main__":
    main()
