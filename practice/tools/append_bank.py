"""Append GATE PYQ items to a question-only topic:  python3 practice/tools/append_bank.py practice/bank/<s>/<t>.json items.json
Refuses duplicates (same q)."""
import json, sys

f, new = sys.argv[1], json.load(open(sys.argv[2]))
d = json.load(open(f))
have = {it["q"] for it in d["questions"]}
for it in new:
    if it["q"] in have:
        sys.exit("duplicate: " + it["q"][:60])
d["questions"] += new
open(f, "w").write(json.dumps(d, ensure_ascii=False, indent=1) + "\n")
print(f"{f}: +{len(new)} → {len(d['questions'])}")
