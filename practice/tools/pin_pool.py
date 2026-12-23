"""Pin a bank item to its GfG pool row:  python3 practice/tools/pin_pool.py FILE "unique text in q" ROWID
FILE = cs/data/pyq/<s>/<t>.js, practice/bank/<s>/<t>.json or cs/<s>/<t>.html (inline pyq-data blocks). Adds "pool": "ROWID"
to the one item whose q contains the text (case-insensitive); refuses if 0 or >1 items match. If the item's src is not the
row's GfG quiz, src is set to it (and "Set n" is added to the label when the pool row has a set), so build_bank.py can use
that row for id, question number and marks."""
import json, os, re, sys

f, text, row = sys.argv[1], sys.argv[2].lower(), sys.argv[3]
raw = open(f).read()
POOL = os.path.expanduser("~/.claude/scheduled-tasks/learnvisually-cs-pages/pyq/index.json")
prow = next((r for r in json.load(open(POOL)) if str(r["id"]) == str(row)), None)
if not prow:
    sys.exit(f"pool row {row} not found")


def fix(it):
    it["pool"] = row
    if it.get("src") != "gfg:" + prow["slug"]:
        it["src"] = "gfg:" + prow["slug"]
        if prow.get("set") and "Set" not in it.get("label", ""):
            it["label"] = f"{it['label']} Set {prow['set']}"
            it["set"] = prow["set"]


if f.endswith(".html"):
    pat = re.compile(r'(<script type="application/json" class="pyq-data">)(.*?)(</script>)', re.S)
    hits = []
    for m in pat.finditer(raw):
        d = json.loads(m.group(2))
        hits += [(m, d, it) for it in d.get("questions", []) if isinstance(it, dict) and text in it.get("q", "").lower()]
    if len(hits) != 1:
        sys.exit(f"{len(hits)} items match {text!r} in {f}")
    m, d, it = hits[0]
    fix(it)
    inner = m.group(2)
    lead, trail = inner[:len(inner) - len(inner.lstrip())], inner[len(inner.rstrip()):]
    if list(d) == ["questions"]:  # keep the page's one-item-per-line layout
        body = '{"questions":[\n' + ",\n".join(" " + json.dumps(q, ensure_ascii=False, separators=(",", ":")) for q in d["questions"]) + "\n]}"
    else:
        body = json.dumps(d, ensure_ascii=False, separators=(",", ":"))
    body = body.replace("</script", "<\\/script")
    open(f, "w").write(raw[:m.start(2)] + lead + body + trail + raw[m.end(2):])
    print(f"pinned {row} in {f}")
    sys.exit(0)
if f.endswith(".js"):
    m = re.search(r"(\]\s*=\s*)(\[.*\])(\s*;?\s*)$", raw, re.S)
    items = json.loads(m.group(2))
else:
    d = json.loads(raw)
    items = d["questions"]
hits = [it for it in items if text in it["q"].lower()]
if len(hits) != 1:
    sys.exit(f"{len(hits)} items match {text!r} in {f}")
fix(hits[0])
if f.endswith(".js"):
    sep = (",", ":") if '{"exam":"' in raw else (", ", ": ")  # keep the file's own JSON spacing
    body = "[\n" + ",\n".join(" " + json.dumps(it, ensure_ascii=False, separators=sep) for it in items) + "\n]"
    open(f, "w").write(raw[:m.start(2)] + body + m.group(3))
else:
    open(f, "w").write(json.dumps(d, ensure_ascii=False, indent=1) + "\n")
print(f"pinned {row} in {f}")
