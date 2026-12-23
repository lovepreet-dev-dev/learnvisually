#!/usr/bin/env python3
"""List the questions of an OFFICIAL GATE paper that are not in the bank yet.

  python3 practice/tools/official_missing.py PAPER "GATE CS 2016" [--set N] [--json OUT.json]

PAPER = `pdftotext -bbox` output (or plain text / OCR text) of an official master paper (see official_marks.py).
Every official question is compared with EVERY bank item of that year (any set): its reworded bank text and, when the
item has a GfG pool row, the pool's original wording; the best Jaccard score over words/numbers is kept. A question with
best score < MISS is reported as missing (and between MISS and SURE as "check by hand").
"""
import glob, json, os, re, sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import official_marks as om  # noqa: E402

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
MISS, SURE = 0.20, 0.30


def main():
    a = sys.argv[1:]
    paper, label = a[0], a[1]
    fixed = int(a[a.index("--set") + 1]) if "--set" in a else None
    raw = open(paper).read()
    qs = om.parse(om.bbox_lines(raw) if "<word " in raw else raw, fixed)
    year = re.search(r"(19|20)\d\d", label).group(0)
    pf = os.path.expanduser("~/.claude/scheduled-tasks/learnvisually-cs-pages/pyq/index.json")
    pool = {str(x["id"]): x for x in json.load(open(pf))} if os.path.exists(pf) else {}
    toks = []
    for f in glob.glob(os.path.join(ROOT, "practice", "data", "*", "*.json")):
        if os.path.basename(f) in ("index.json", "blueprint.json", "mocks.json"):
            continue
        for r in json.load(open(f)):
            if str(r.get("year")) != year or not r["label"].startswith("GATE"):
                continue
            t = [om.toks(r["q"] + " " + " ".join(r.get("options") or []))]
            row = pool.get(r["id"].rsplit("-", 1)[-1])
            if row:
                t.append(om.toks((row.get("q") or "") + " " + " ".join(
                    o if isinstance(o, str) else (o.get("html") or "") for o in (row.get("opts") or []))))
            toks.append((r["id"], t))
    out = []
    for q in sorted(qs, key=lambda q: (str(q["set"]), q["block"] != "GA", q["qno"])):
        qt = om.toks(q["text"])
        best, bid = 0, None
        for rid, ts in toks:
            for t in ts:
                s = len(qt & t) / (len(qt | t) or 1)
                if s > best:
                    best, bid = s, rid
        if best < SURE:
            tag = "MISSING" if best < MISS else "check"
            out.append({"paper": label + (f" Set {q['set']}" if q["set"] else ""), "block": q["block"], "qno": q["qno"],
                        "marks": q["marks"], "status": tag, "best": round(best, 2), "best_id": bid, "text": q["text"][:400]})
            print(f"{tag:7s} {out[-1]['paper']:20s} {q['block']} Q.{q['qno']:<2} ({q['marks']}m) best {best:.2f} {bid} | {q['text'][:80]}")
    print(f"{len(qs)} official questions; missing {sum(o['status'] == 'MISSING' for o in out)}, check {sum(o['status'] == 'check' for o in out)}")
    if "--json" in a:
        p = a[a.index("--json") + 1]
        old = json.load(open(p)) if os.path.exists(p) else []
        old = [o for o in old if not o["paper"].startswith(label)] + out
        json.dump(old, open(p, "w"), ensure_ascii=False, indent=1)


if __name__ == "__main__":
    main()
