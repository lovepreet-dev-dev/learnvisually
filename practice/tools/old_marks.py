#!/usr/bin/env python3
"""Marks for GATE CS 1996–2002 PYQs from the original papers (sections, not question numbers).

  python3 practice/tools/old_marks.py OCR.txt "GATE CS 1999" --two "REGEX" [--b "REGEX"] [--one "REGEX"] [--write]

OCR.txt = tesseract --psm 1 text of the original paper (reading order kept; the margin numbers "1.7" are often lost).
Those papers state their sections in words: "This question consists of 25 … each carrying one mark", then a two-mark
question, then SECTION B (5-mark descriptive). The regexes mark where the two-mark part (--two) and Section B (--b)
start; --one where the one-mark part starts (default: start of text). Run without --write first: it prints every
header match so the right ones can be chosen (use --two-nth / --b-nth N to pick the N-th match, 1-based).

Each bank item of the year (practice/data, marks null) is located by its distinctive word trigrams (from the GfG pool's
original wording when the item has a pool row, else the bank text): median position of trigrams that occur at most
twice in the paper. Accepted only with ≥ MIN_HITS hits, a tight spread, and a position ≥ MARGIN words away from a
section boundary. Section one → 1 mark, two → 2 marks, Section B → left unknown. --write adds the accepted ones to
practice/tools/official_marks.json (as for the 2003+ papers; build_bank.py applies them).
"""
import glob, html, json, os, re, statistics as st, sys

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
OUT = os.path.join(ROOT, "practice", "tools", "official_marks.json")
MIN_HITS, MAX_IQR, MARGIN = 3, 120, 15


def words_with_pos(text):
    return [(m.group(0), m.start()) for m in re.finditer(r"[a-z]{3,}|\d+", text.lower())]


def words(text):
    return re.findall(r"[a-z]{3,}|\d+", html.unescape(re.sub(r"<[^>]+>", " ", text or "")).lower())


def main():
    a = sys.argv[1:]
    ocr, label = a[0], a[1]
    opt = lambda k, d=None: a[a.index(k) + 1] if k in a else d
    text = open(ocr).read()
    wp = words_with_pos(text)
    pw = [w for w, _ in wp]
    charpos = [p for _, p in wp]

    def anchor(rx, nth):
        if not rx:
            return None
        ms = list(re.finditer(rx, text, re.I | re.S))
        for i, m in enumerate(ms, 1):
            w = sum(1 for p in charpos if p < m.start())
            print(f"  {'*' if i == nth else ' '} {rx!r} match {i} at word {w}: …{text[max(0, m.start() - 60):m.end() + 40]!r}")
        if not ms or nth > len(ms):
            return None
        return sum(1 for p in charpos if p < ms[nth - 1].start())

    one = anchor(opt("--one"), int(opt("--one-nth", 1))) or 0
    two = anchor(opt("--two"), int(opt("--two-nth", 1)))
    sb = anchor(opt("--b"), int(opt("--b-nth", 1)))
    if two is None:
        sys.exit("two-mark header not found")
    sb = sb if sb is not None else len(pw)
    print(f"sections (word index): one {one}–{two}, two {two}–{sb}, B {sb}–{len(pw)}")
    tri = {}
    for i in range(len(pw) - 2):
        tri.setdefault(tuple(pw[i:i + 3]), []).append(i)
    pf = os.path.expanduser("~/.claude/scheduled-tasks/learnvisually-cs-pages/pyq/index.json")
    pool = {str(x["id"]): x for x in json.load(open(pf))} if os.path.exists(pf) else {}
    items = []
    for f in glob.glob(os.path.join(ROOT, "practice", "data", "*", "*.json")):
        if os.path.basename(f) in ("index.json", "blueprint.json", "mocks.json"):
            continue
        items += [r for r in json.load(open(f)) if r["label"].startswith(label) and r.get("marks") is None]
    good, doubt = {}, []
    for r in items:
        row = pool.get(r["id"].rsplit("-", 1)[-1])
        w = words((row.get("q") or "") + " " + " ".join(o if isinstance(o, str) else (o.get("html") or "") for o in (row.get("opts") or []))) if row else []
        w2 = words(r["q"] + " " + " ".join(r.get("options") or []))
        pos = [p for seq in (w, w2) for i in range(len(seq) - 2) for p in tri.get(tuple(seq[i:i + 3]), [])
               if len(tri.get(tuple(seq[i:i + 3]), [])) <= 2]
        tag = re.sub(r"<[^>]+>", "", r["q"])[:60]
        if len(pos) < MIN_HITS:
            doubt.append(f"{r['id']:26s} hits {len(pos)} | {tag}")
            continue
        q1, med, q3 = (st.quantiles(pos, n=4) if len(pos) >= 4 else (min(pos), st.median(pos), max(pos)))
        sec = "one" if med < two else ("two" if med < sb else "B")
        edge = min(abs(med - two), abs(med - sb), abs(med - one))
        line = f"{r['id']:26s} hits {len(pos):3d} pos {int(med):5d} iqr {int(q3 - q1):4d} → {sec:3s} | {tag}"
        if q3 - q1 > MAX_IQR or edge < MARGIN or sec == "B":
            doubt.append(line)
        else:
            good[r["id"]] = {"marks": 1 if sec == "one" else 2, "qno": f"section {sec}-mark",
                             "paper": f"{label} (original paper, section headers)", "score": len(pos)}
            print("OK ", line)
    print(f"\nmatched {len(good)} of {len(items)}; doubtful {len(doubt)}:")
    print("\n".join("?? " + d for d in doubt))
    if "--write" in a:
        done = json.load(open(OUT)) if os.path.exists(OUT) else {}
        done.update(good)
        json.dump(done, open(OUT, "w"), ensure_ascii=False, indent=0, sort_keys=True)
        print(f"wrote {len(done)} entries")


if __name__ == "__main__":
    main()
