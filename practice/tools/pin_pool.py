"""Pin a bank item to its GfG pool row:  python3 practice/tools/pin_pool.py FILE "unique text in q" ROWID
FILE = cs/data/pyq/<s>/<t>.js or practice/bank/<s>/<t>.json. Adds "pool": "ROWID" to the one item whose q contains the text
(case-insensitive); refuses if 0 or >1 items match. build_bank.py then uses that row for id, question number and marks."""
import json, re, sys

f, text, row = sys.argv[1], sys.argv[2].lower(), sys.argv[3]
raw = open(f).read()
if f.endswith(".js"):
    m = re.search(r"(\]\s*=\s*)(\[.*\])(\s*;?\s*)$", raw, re.S)
    items = json.loads(m.group(2))
else:
    d = json.loads(raw)
    items = d["questions"]
hits = [it for it in items if text in it["q"].lower()]
if len(hits) != 1:
    sys.exit(f"{len(hits)} items match {text!r} in {f}")
hits[0]["pool"] = row
if f.endswith(".js"):
    sep = (",", ":") if '{"exam":"' in raw else (", ", ": ")  # keep the file's own JSON spacing
    body = "[\n" + ",\n".join(" " + json.dumps(it, ensure_ascii=False, separators=sep) for it in items) + "\n]"
    open(f, "w").write(raw[:m.start(2)] + body + m.group(3))
else:
    open(f, "w").write(json.dumps(d, ensure_ascii=False, indent=1) + "\n")
print(f"pinned {row} in {f}")
