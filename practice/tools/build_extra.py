#!/usr/bin/env python3
"""Extra exams (UGC NET CS, bank SO IT …) → practice/extra/data/<subject>/<topic>.json + index.json

  python3 practice/tools/build_extra.py && python3 practice/tools/build_topic_pages.py

Source: practice/extra/papers/<name>.json, one file per paper:
  {"group": "net"|"bank"|"isro"|"unverified", "label": "UGC NET CS June 2013 Paper II", "year": 2013, "marks": 2, "neg": 0,
   "source": "...", "skipped": {"12": "why"}, "questions": [
     {"no": 1, "s": subject, "t": topic, "q": html, "options": [...], "answer": index | [indexes] | "nat": [lo, hi],
      "solution": [html steps], "check": how the answer was checked, "also": [labels of other papers with the same question]}]}
practice/extra/order.json: paper names in the order they were added — append only, so existing sets never change.
practice/extra/titles.json: {"<subject>": title, "<subject>/<topic>": title} for subjects / topics GATE does not have.

These questions are kept apart from practice/data on purpose: they never enter the GATE sets, the blueprint or the mocks."""
import collections, glob, html, json, os, re, shutil, sys

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
X = os.path.join(ROOT, "practice", "extra")
GROUPS = ("net", "bank", "isro", "unverified")
KNOWN = {"ga", "maths", "dl", "coa", "prog", "ds", "algo", "toc", "cd", "os", "dbms", "cn"}
TAGS = ("pre", "code", "table", "tr", "td", "th", "b", "i", "sub", "sup", "svg", "ul", "ol", "li")


def norm(s):
    return re.sub(r"\W+", " ", html.unescape(re.sub(r"<[^>]+>", " ", s))).lower().strip()


def main():
    order = json.load(open(os.path.join(X, "order.json")))
    titles = json.load(open(os.path.join(X, "titles.json")))
    gate = {(e["subject"], e["topic"]) for e in json.load(open(os.path.join(ROOT, "practice", "data", "index.json")))}
    learn = {tuple(f[:-5].split(os.sep)[-2:]) for f in glob.glob(os.path.join(ROOT, "cs", "*", "*.html"))}
    files = {os.path.basename(f)[:-5] for f in glob.glob(os.path.join(X, "papers", "*.json"))}
    errors, out, ids, texts = [], collections.defaultdict(list), set(), {}
    if files != set(order):
        errors.append(f"order.json and papers/ differ: {sorted(files ^ set(order))}")
    for name in [n for n in order if n in files]:
        p = json.load(open(os.path.join(X, "papers", name + ".json")))
        g = p["group"]
        if g not in GROUPS:
            errors.append(f"{name}: unknown group {g}")
        if g == "unverified":
            if p.get("year") or re.search(r"(19|20)\d\d", p["label"]):
                errors.append(f"{name}: unverified questions must not carry a year")
        elif str(p["year"]) not in p["label"] or str(p["year"]) not in name:
            errors.append(f"{name}: year does not match label / file name")
        for q in p["questions"]:
            qid = f"{name}-{q['no']}"
            bad = lambda m: errors.append(f"{qid}: {m}")
            if qid in ids:
                bad("number used twice")
            ids.add(qid)
            key = (q["s"], q["t"])
            if q["s"] not in KNOWN and q["s"] not in titles:
                bad(f"subject {q['s']} has no title")
            if key not in gate and key not in learn and "/".join(key) not in titles:
                bad(f"topic {'/'.join(key)} has no title")
            if not q.get("q") or not q.get("solution") or not q.get("check"):
                bad("q, solution or check missing")
            rec = {"id": qid, "group": g, "exam": {"net": "UGC NET", "bank": "Bank SO IT", "isro": "ISRO"}.get(g, "Practice (unverified)"),
                   "label": " · ".join([p["label"]] + q.get("also", [])) + (" (memory-based)" if g == "bank" else ""),
                   "year": p.get("year"), "subject": q["s"], "topic": q["t"], "marks": p["marks"], "neg": p["neg"], "q": q["q"]}
            if "nat" in q:
                rec["type"], rec["nat"] = "NAT", q["nat"]
            else:
                o, a = q.get("options", []), q.get("answer")
                rec["type"] = "MSQ" if isinstance(a, list) else "MCQ"
                if len(o) < 3 or len({norm(x) or x for x in o}) != len(o) and len(set(o)) != len(o):
                    bad("needs 3+ different options")
                if any(not isinstance(k, int) or not 0 <= k < len(o) for k in (a if isinstance(a, list) else [a])):
                    bad("answer outside the options")
                rec["options"], rec["answer"] = o, a
            rec["solution"], rec["verified"], rec["src"] = q["solution"], q["check"], f"paper:{name} Q{q['no']}"
            blob = " ".join([q["q"]] + q.get("options", []) + q["solution"])
            for t in TAGS:
                if len(re.findall(rf"<{t}(?=[\s>])", blob)) != blob.count(f"</{t}>"):
                    bad(f"<{t}> not balanced")
            if re.search(r"<(?!/?(?:pre|code|table|tr|td|th|b|i|sub|sup|svg|br|ul|ol|li|rect|line|circle|path|polygon|polyline|text|ellipse|g)\b)", blob):
                bad("unescaped <")
            full = norm(q["q"]) + "|" + "|".join(norm(x) or x for x in q.get("options", []))
            if full in texts:
                bad(f"same question as {texts[full]} — merge with \"also\"")
            texts[full] = qid
            out[key].append(rec)
    if errors:
        sys.exit("\n".join(errors) + f"\n{len(errors)} errors — nothing written")
    shutil.rmtree(os.path.join(X, "data"), ignore_errors=True)  # generated folder
    index = []
    for (s, t), items in sorted(out.items()):
        os.makedirs(os.path.join(X, "data", s), exist_ok=True)
        with open(os.path.join(X, "data", s, t + ".json"), "w") as fh:
            json.dump(items, fh, ensure_ascii=False, indent=0)
        index.append({"subject": s, "topic": t, "title": titles.get(f"{s}/{t}"), "gate": (s, t) in gate, "learn": (s, t) in learn,
                      "groups": dict(collections.Counter(q["group"] for q in items))})
    with open(os.path.join(X, "data", "index.json"), "w") as fh:
        json.dump(index, fh, ensure_ascii=False, indent=1)
    tot = collections.Counter(q["group"] for v in out.values() for q in v)
    print(f"{sum(tot.values())} extra questions {dict(tot)} from {len(order)} papers in {len(index)} topics "
          f"({sum(not e['gate'] for e in index)} topics without GATE questions)")


if __name__ == "__main__":
    main()
