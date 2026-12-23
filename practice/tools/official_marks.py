#!/usr/bin/env python3
"""Fill "marks" for bank PYQs from the OFFICIAL GATE question papers (IISc / IITR / IITG archives).

  python3 practice/tools/official_marks.py PAPER.txt "GATE CS 2014" [--set N] [--write]

PAPER = `pdftotext -bbox` output (best) or `pdftotext` text (no -layout) of an official master question paper. Each section of such a paper says which
questions carry one or two marks ("Q. 1 – Q. 25 carry one mark each"); a question's marks come from that line,
never from a guess. The paper may hold several sets (2014: SET-1/2/3 headers above each CS page) — the set comes from
the "SET-n ... COMPUTER" header, or from --set when the file is a single set.

Bank items (practice/data) of that paper with "marks": null are matched to the official questions by shared words,
numbers and option text (the bank text is reworded, so a match needs score ≥ MIN and a clear lead over the second best).
With --write the matches go into practice/tools/official_marks.json  {record id: {"marks", "qno", "paper", "score"}};
build_bank.py applies them. Without --write it only prints the matches and the doubtful ones for a hand check.
"""
import glob, html, json, os, re, sys

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
OUT = os.path.join(ROOT, "practice", "tools", "official_marks.json")
MIN, LEAD = 0.30, 0.10
STOP = set("the and following which one what are for that with this from given be is of to in a an let its has have "
           "into each than then them they there these those will would can should value number consider".split())


def toks(s):
    s = html.unescape(re.sub(r"<[^>]+>", " ", s or "")).lower()
    return {t for t in re.findall(r"[a-z]{3,}|\d+(?:\.\d+)?", s) if t not in STOP}


def parse(txt, fixed_set=None):
    """→ list of {set, block, qno, marks, text}. block = 'GA' or 'CS'.
    Use `pdftotext` WITHOUT -layout: every "Q.n" then starts its own line. A question can come a line before its
    section's "Q. 6 – Q. 10 carry two marks each" line, so marks are given per block once the whole block is read."""
    blocks, cur, st, nga = [], None, fixed_set, 0
    for line in txt.splitlines():
        line = line.strip()
        if re.fullmatch(r"[()GATE0-9S ]{1,5}", line):  # "(GATE 2014)" watermark split into fragments
            continue
        h = re.search(r"SET\s*-\s*(\d+)\s+COMPUTER", line)
        if h and not fixed_set:
            st = int(h.group(1))
        line = re.sub(r"^Question\s+Number\s*:\s*(\d+).*", r"Q.\1", line)  # CBT printouts (2015): "Question Number : 11"
        rs = list(re.finditer(r"Q\.?\s*(\d+)\s*(?:to|[–—-])+\s*Q\.?\s*(\d+)\s*\d?\s*(?:carry|carries)\s*(one|two|1|2)", line, re.I))
        for r in rs:
            a, b = int(r.group(1)), int(r.group(2))
            mk = 1 if r.group(3).lower() in ("one", "1") else 2
            if a == 1 or not blocks:  # a new block: GA Q1–5, or CS Q1–25 in papers that number CS from 1
                kind = "GA" if b <= 5 else "CS"
                if kind == "GA" and not fixed_set:  # each set opens with its GA section
                    nga += 1
                    st = nga
                blocks.append({"kind": kind, "set": st, "ranges": [], "qs": []})
            elif a >= 11 and blocks[-1]["kind"] == "GA":  # one-numbering papers (2016+): CS starts at Q.11
                blocks.append({"kind": "CS", "set": blocks[-1]["set"], "ranges": [], "qs": []})
            blocks[-1]["ranges"].append((a, b, mk))
        if rs:
            cur = None
            continue
        m = re.match(r"Q\.\s*(\d{1,2})(?!\d)\.?(?:S0\d?)?\s*(.*)", line)  # "Q.38S0Suppose": watermark glued on
        if m and blocks and not re.match(r"Q\.?\s*\d+\s*(?:to|[–—-])", line):
            cur = {"qno": int(m.group(1)), "text": m.group(2)}
            blocks[-1]["qs"].append(cur)
            continue
        if cur is not None:
            cur["text"] += " " + line
    best = {}
    for bl in blocks:
        for q in bl["qs"]:
            mk = next((x[2] for x in bl["ranges"] if x[0] <= q["qno"] <= x[1]), None)
            if mk is None:
                continue
            k = (bl["set"], bl["kind"], q["qno"])
            rec = {"set": bl["set"], "block": bl["kind"], "qno": q["qno"], "marks": mk, "text": q["text"]}
            if k not in best or len(rec["text"]) > len(best[k]["text"]):
                best[k] = rec
    return list(best.values())


def bbox_lines(raw):
    """`pdftotext -bbox` output → text lines in true top-to-bottom order on each page (the plain text stream can put a
    question's words after the next question's number). Words split inside by glyph spacing ("quickso rt") are joined
    again when the gap between them is under 1.2 pt."""
    out = []
    for page in re.findall(r"<page[^>]*>(.*?)</page>", raw, re.S):
        ws = [(float(a), float(b), float(c), html.unescape(t)) for a, b, c, t in
              re.findall(r'<word xMin="([\d.]+)" yMin="([\d.]+)" xMax="([\d.]+)"[^>]*>(.*?)</word>', page)]
        ws.sort(key=lambda w: (w[1], w[0]))
        lines, line, y0 = [], [], None
        for w in ws:
            if y0 is not None and abs(w[1] - y0) > 3:
                lines.append(line)
                line = []
            if not line:
                y0 = w[1]
            line.append(w)
        if line:
            lines.append(line)
        for ln in lines:
            ln.sort()
            txt, prev = "", None
            for x, y, x2, t in ln:
                txt += t if prev is not None and x - prev < 1.2 else (" " + t if txt else t)
                prev = x2
            out.append(txt)
    return "\n".join(out)


def bank_items(label):
    out = []
    for f in glob.glob(os.path.join(ROOT, "practice", "data", "*", "*.json")):
        if os.path.basename(f) in ("index.json", "blueprint.json", "mocks.json"):
            continue
        for r in json.load(open(f)):
            if r.get("marks") is None and r["label"].startswith(label):
                out.append(r)
    return out


def main():
    a = sys.argv[1:]
    paper, label = a[0], a[1]
    fixed = int(a[a.index("--set") + 1]) if "--set" in a else None
    raw = open(paper).read()
    qs = parse(bbox_lines(raw) if "<word " in raw else raw, fixed)
    for q in qs:
        q["tok"] = toks(q["text"])
    print(f"{len(qs)} official questions parsed; per set/block:",
          sorted({(str(q['set']), q['block']): 0 for q in qs}))
    items = bank_items(label + (f" Set {fixed}" if fixed else ""))
    if fixed is None and not re.search(r"Set \d", label):
        items = [r for r in items]
    done = json.load(open(OUT)) if os.path.exists(OUT) else {}
    pool = {}  # original wording of the GfG pool row (closer to the official text than our reworded bank text)
    pf = os.path.expanduser("~/.claude/scheduled-tasks/learnvisually-cs-pages/pyq/index.json")
    if os.path.exists(pf):
        pool = {str(x["id"]): x for x in json.load(open(pf))}
    good, doubt = {}, []
    for r in items:
        st = r.get("set")
        st = int(st) if st not in (None, "") else None
        row = pool.get(r["id"].rsplit("-", 1)[-1])
        if row:
            t = toks((row.get("q") or "") + " " + " ".join(o if isinstance(o, str) else (o.get("html") or "") for o in (row.get("opts") or [])))
        else:
            t = toks(r["q"] + " " + " ".join(r.get("options") or []) + " " + " ".join(map(str, r.get("nat") or [])))
        cand = [q for q in qs if st is None or q["set"] in (st, None)]
        sc = sorted(((len(t & q["tok"]) / (len(t | q["tok"]) or 1), q) for q in cand), key=lambda x: -x[0])
        if not sc:
            continue
        (s1, q1), s2 = sc[0], (sc[1][0] if len(sc) > 1 else 0)
        line = f"{r['id']:28s} {s1:.2f}/{s2:.2f} → set {q1['set']} {q1['block']} Q.{q1['qno']} ({q1['marks']}) | {re.sub(r'<[^>]+>', '', r['q'])[:60]} || {q1['text'][:60]}"
        if s1 >= MIN and s1 - s2 >= LEAD:
            good[r["id"]] = {"marks": q1["marks"], "qno": f"{q1['block']} Q.{q1['qno']}",
                             "paper": f"{label}{' Set %s' % q1['set'] if q1['set'] else ''} (official master paper)",
                             "score": round(s1, 2)}
            print("OK ", line)
        else:
            doubt.append(line)
    print(f"\nmatched {len(good)} of {len(items)}; doubtful {len(doubt)}:")
    print("\n".join("?? " + d for d in doubt))
    if "--write" in a:
        done.update(good)
        json.dump(done, open(OUT, "w"), ensure_ascii=False, indent=0, sort_keys=True)
        print(f"wrote {len(done)} entries to {OUT}")


if __name__ == "__main__":
    main()
