"""Append GATE PYQ items to a topic page bank:  python3 practice/tools/append_js.py cs/data/pyq/<s>/<t>.js items.json
Creates the file (with the usual header) if it does not exist; keeps the file's JSON spacing; refuses duplicates (same q)."""
import json, os, re, sys

f, new = sys.argv[1], json.load(open(sys.argv[2]))
key = os.path.basename(os.path.dirname(f)) + "/" + os.path.basename(f)[:-3]
if os.path.exists(f):
    raw = open(f).read()
    m = re.search(r"(\]\s*=\s*)(\[.*\])(\s*;?\s*)$", raw, re.S)
    items, head, tail = json.loads(m.group(2)), raw[:m.start(2)], m.group(3)
    sep = (",", ":") if '{"exam":"' in raw else (", ", ": ")
else:
    items, sep, tail = [], (", ", ": "), ";\n"
    head = (f"/* GATE PYQs for {key} — reworded from the official papers (found via the GfG year-wise GATE quizzes); "
            f"answers checked here. */\n(window.CSPyqBank = window.CSPyqBank || {{}})[\"{key}\"] = ")
have = {it["q"] for it in items}
for it in new:
    if it["q"] in have:
        sys.exit("duplicate: " + it["q"][:60])
items += new
items.sort(key=lambda it: (-(it.get("year") or 0), it.get("label", "")))
open(f, "w").write(head + "[\n" + ",\n".join(" " + json.dumps(it, ensure_ascii=False, separators=sep) for it in items) + "\n]" + tail)
print(f"{f}: +{len(new)} → {len(items)}")
