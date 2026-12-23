#!/usr/bin/env python3
"""Compute the GATE CSE paper blueprint (practice/data/blueprint.json) from the 2014–2026 papers in the private pool.

Reads only metadata of the pool (question titles = subject | subtopic | question number, option correct flags);
no question text goes into the output. Marks per question come from the paper's question number on papers whose
numbering was checked (same lists as build_bank.py), otherwise from the bank record of the same pool row
(practice/data, marks read from the official papers — run build_bank.py first). A paper enters the marks statistics
when at least 90 % of its questions have known marks; the few others count 1.5 marks each ("imputed" in perPaper).

Run from the repo root:  python3 practice/tools/blueprint.py [POOL_DIR]
"""
import collections, glob, json, os, re, statistics, sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from build_bank import NUMBERED_PAPERS, GA_LAST_PAPERS, qno_marks, POOL, ROOT  # noqa: E402

SUBJECTS = [  # id, title, GfG title words
    ("ga", "General Aptitude", ["aptitude", "verbal", "quantitative", "numerical", "analytical", "logical"]),
    ("maths", "Engineering & Discrete Mathematics", ["engineering math", "discrete math", "engineering  math",
                                                      "mathematics", "probability", "linear algebra", "calculus",
                                                      "graph theory", "set theory", "combinatorics"]),
    ("dl", "Digital Logic", ["digital logic"]),
    ("coa", "Computer Organization & Architecture", ["coa", "computer organization", "computer architecture"]),
    ("prog", "C Programming", ["c programming", "programming", "c prog"]),
    ("ds", "Data Structures", ["data structure"]),
    ("algo", "Algorithms", ["algorithm", "algo"]),
    ("toc", "Theory of Computation", ["toc", "theory of computation", "automata"]),
    ("cd", "Compiler Design", ["compiler"]),
    ("os", "Operating Systems", ["operating system", "| os |", "os"]),
    ("dbms", "DBMS", ["dbms", "database"]),
    ("cn", "Computer Networks", ["computer network", "network", "cn"]),
]


def subject_of(title):
    t = " " + title.lower().replace("\xa0", " ") + " "
    segs = [re.sub(r"^quiz", "", s.strip()) for s in re.split(r"\|\|?", t) if s.strip()]
    # skip the "GATE | CS | 2019 | Set 1" prefix
    segs = [s for s in segs if not re.fullmatch(r"gate|cs|it|cse|\d{4}|set\s*-?\s*\d|20\d\d (mcq|msq|nat)|[12]-mark|pyqs?|gate 20\d\d|technical questions?|mcq|msq|nat", s)]
    for seg in segs[:2]:
        for sid, _, words in SUBJECTS:
            for w in words:
                w2 = w.strip("| ").strip()
                if seg == w2 or seg.startswith(w2) or (len(w2) > 3 and w2 in seg):
                    return sid, (segs[segs.index(seg) + 1] if segs.index(seg) + 1 < len(segs) else "")
    return None, ""


def kind_of(q):
    opts = q.get("opts") or []
    if not opts:
        return "NAT"
    return "MSQ" if sum(1 for o in opts if isinstance(o, dict) and o.get("correct")) > 1 else "MCQ"


def bank_marks():
    """pool row id → (marks, subject), from the built bank (ids end in the pool row id)"""
    out = {}
    for f in glob.glob(os.path.join(ROOT, "practice", "data", "*", "*.json")):
        for r in json.load(open(f)):
            tail = r["id"].rsplit("-", 1)[-1]
            if r["exam"].startswith("GATE") and tail.isdigit() and tail != str(r["year"]):
                out[tail] = (r.get("marks"), r["subject"])
    return out


def recent_types(first=2021):
    """share of MSQ / NAT among the CS (non-GA) questions of the papers since `first`, per mark class, from the bank"""
    c = {1: collections.Counter(), 2: collections.Counter()}
    for f in glob.glob(os.path.join(ROOT, "practice", "data", "*", "*.json")):
        for r in json.load(open(f)):
            if r["exam"] == "GATE CS" and (r["year"] or 0) >= first and r["subject"] != "ga" and r["marks"] in (1, 2):
                c[r["marks"]][r["type"]] += 1
    return dict({str(m): {k: round(c[m][k] / sum(c[m].values()), 3) for k in ("MCQ", "MSQ", "NAT")} for m in c}, since=first)


def main():
    papers, known = {}, bank_marks()
    for f in sorted(glob.glob(os.path.join(POOL, "raw", "*.json"))):
        slug = os.path.basename(f)[:-5]
        m = re.search(r"(20(1[4-9]|2\d))", slug)
        if not m or "-it-" in slug or slug == "gate-cs-2015-gq":
            continue
        papers[slug] = json.load(open(f))
    per_paper = {}
    sub_topics = collections.defaultdict(collections.Counter)
    kinds = collections.defaultdict(collections.Counter)
    marks_mix = collections.defaultdict(collections.Counter)
    unknown = collections.Counter()
    for slug, d in papers.items():
        numbered = slug in NUMBERED_PAPERS or slug in GA_LAST_PAPERS
        nums = collections.Counter(qno_marks(q["title"])[0] for q in d["questions"])
        cnt, mk = collections.Counter(), collections.Counter()
        missing = 0
        for q in d["questions"]:
            sid, sub = subject_of(q["title"])
            bm, bs = known.get(str(q.get("id")), (None, None))
            sid = bs or sid  # the bank's subject wins: the mocks draw by it
            if not sid:
                unknown[q["title"][:60]] += 1
                sid = "other"
            cnt[sid] += 1
            if sub:
                sub_topics[sid][sub] += 1
            k = kind_of(q)
            kinds[sid][k] += 1
            n, m1 = qno_marks(q["title"], slug in GA_LAST_PAPERS)
            t = re.search(r"\b([12])-mark", q["title"])
            if t:
                m1 = int(t.group(1))
            elif not numbered or nums[n] > 1:
                m1 = None
            m1 = bm or m1
            if m1 is None:
                missing += 1
                mk[sid] += 1.5
            else:
                mk[sid] += m1
                marks_mix[sid][m1] += 1
        ok = missing <= 0.1 * len(d["questions"])
        per_paper[slug] = {"questions": dict(cnt), "marks": dict(mk) if ok else None, "imputed": missing}
    subjects = []
    for sid, title, _ in SUBJECTS:
        qs = [p["questions"].get(sid, 0) for p in per_paper.values() if sum(p["questions"].values()) >= 60]
        ms = [p["marks"].get(sid, 0) for k, p in per_paper.items() if p["marks"] and not (sid == "ga" and "2026" in k)]
        subjects.append({
            "id": sid, "title": title,
            "questions": {"mean": round(statistics.mean(qs), 1), "min": min(qs), "max": max(qs)},
            "marks": {"mean": round(statistics.mean(ms), 1), "min": min(ms), "max": max(ms), "papers": len(ms)} if ms else None,
            "types": dict(kinds[sid]), "markSplit": {str(k): v for k, v in sorted(marks_mix[sid].items())},
            "subtopics": dict(sub_topics[sid].most_common(25)),
        })
    # target marks per subject for a mock: GA fixed 15, CS 85 split by mean marks (rounded, sum forced to 85)
    cs = [s for s in subjects if s["id"] != "ga" and s["marks"]]
    tot = sum(s["marks"]["mean"] for s in cs)
    raw = {s["id"]: 85 * s["marks"]["mean"] / tot for s in cs}
    target = {k: int(v) for k, v in raw.items()}
    for k in sorted(raw, key=lambda k: raw[k] - int(raw[k]), reverse=True)[:85 - sum(target.values())]:
        target[k] += 1
    target["ga"] = 15
    out = {
        "exam": "GATE CSE",
        "pattern": {
            "questions": 65, "marks": 100, "minutes": 180,
            "sections": [
                {"id": "ga", "title": "General Aptitude", "questions": 10, "one": 5, "two": 5, "marks": 15},
                {"id": "cs", "title": "Computer Science", "questions": 55, "one": 25, "two": 30, "marks": 85},
            ],
            "negative": {"MCQ": {"1": 1 / 3, "2": 2 / 3}, "MSQ": 0, "NAT": 0},
            "msq": "all-or-nothing", "nat": "answer within the official range",
        },
        "computedFrom": {"papers": sorted(per_paper), "note":
                         "question counts from every 2014–2026 GATE CS paper in the pool (2026: technical part only); "
                         "marks from the paper's question numbers or the official papers, for papers with at least 90 % known marks (" +
                         str(sum(1 for p in per_paper.values() if p["marks"])) + " papers)."},
        "subjects": subjects,
        "mockTargetMarks": target,
        "recentTypes": recent_types(),
        "perPaper": per_paper,
    }
    path = os.path.join(ROOT, "practice", "data", "blueprint.json")
    with open(path, "w") as fh:
        json.dump(out, fh, indent=1)
    for s in subjects:
        print(f"{s['id']:6} Q {s['questions']}  marks {s['marks']}  target {target.get(s['id'])}")
    print("unclassified titles:", sum(unknown.values()), unknown.most_common(8))


if __name__ == "__main__":
    main()
