#!/usr/bin/env python3
"""Two-column exam PDF → one-column text:  python3 practice/tools/split_columns.py paper.pdf > paper.col.txt
Uses pdftotext -layout and cuts every page at the emptiest character column near the middle (first page = instructions, dropped).
Subscripts, matrices and figures do not survive: look at the page image (pdftoppm) for those questions."""
import re, subprocess, sys
out = []
for pg in subprocess.run(["pdftotext", "-layout", sys.argv[1], "-"], capture_output=True, text=True).stdout.split("\f")[1:]:
    L = [l.rstrip() for l in pg.split("\n")]
    w = max([len(l) for l in L] or [0])
    best = min(((sum(1 for l in L if len(l) > c and l[c] != " "), c) for c in range(int(w * .35), int(w * .62))), default=None)
    if not best or best[0] > 4:
        out += L
        continue
    c = best[1]
    out += [l[:c].rstrip() for l in L] + [re.sub(r"^\s{0,12}", "", l[c:]) for l in L]
print("\n".join(re.sub(r"\s{3,}", "  ", l) for l in out if l.strip()))
