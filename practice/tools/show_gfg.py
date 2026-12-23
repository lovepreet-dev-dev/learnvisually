#!/usr/bin/env python3
"""Compact reading view of a saved GfG quiz: python3 practice/tools/show_gfg.py raw/<slug>.json [from] [to]"""
import sys
from paper_lib import read_gfg
o, a, q = read_gfg(sys.argv[1])
lo, hi = int(sys.argv[2]) if len(sys.argv) > 2 else 1, int(sys.argv[3]) if len(sys.argv) > 3 else 9999
for n in sorted(q):
    if lo <= n <= hi:
        print(f"{n}. {q[n]}\n   " + " | ".join(o[n]) + f"  => {a[n]}")
