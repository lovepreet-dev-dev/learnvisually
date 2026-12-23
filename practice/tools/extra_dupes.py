#!/usr/bin/env python3
"""List look-alike questions: extra vs extra and extra vs the GATE bank (same topic; word overlap of stem + options).
  python3 practice/tools/extra_dupes.py [threshold=0.6]      — read each pair; keep one, add the other label with also=[…]"""
import glob, html, json, os, re, sys
R = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
T = float(sys.argv[1]) if len(sys.argv) > 1 else 0.6
STOP = set("the a an of is in to and which what are for with that this it be on by or how many from as at following one has have does do not no its when can these none true false only both".split())
tok = lambda q: {w for w in re.findall(r"[a-z0-9₀-₉]+", html.unescape(re.sub(r"<[^>]+>", " ", q["q"] + " " + " ".join(map(str, q.get("options", []))))).lower()) if w not in STOP}
n = 0
for f in sorted(glob.glob(os.path.join(R, "practice", "extra", "data", "*", "*.json"))):
    s, t = f[:-5].split(os.sep)[-2:]
    x = [(q, tok(q)) for q in json.load(open(f))]
    g = os.path.join(R, "practice", "data", s, t + ".json")
    gate = [(q, tok(q)) for q in json.load(open(g))] if os.path.exists(g) else []
    for i, (a, ta) in enumerate(x):
        for b, tb in x[i + 1:] + gate:
            j = len(ta & tb) / max(1, len(ta | tb))
            if j >= T:
                n += 1
                print(f"{j:.2f} {s}/{t}  {a['id']} | {b['id']} ({b['label'][:28]})\n     {re.sub('<[^>]+>', ' ', a['q'])[:105]}\n     {re.sub('<[^>]+>', ' ', b['q'])[:105]}")
print(n, "pairs")
