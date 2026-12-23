"""Helper for writing practice/extra/papers/<name>.json from a short Python file (kept outside the repo):

    import sys; sys.path.insert(0, "<repo>/practice/tools"); from paper_lib import Paper
    p = Paper("net-2013-06-p2", "net", "UGC NET CS June 2013 Paper II", 2013, 2, 0, total=50, key="<key pdf>")
    p.q(1, "se/estimation-metrics", "question html", "opt A | opt B | opt C | opt D", "B", "step ;; step", "how checked")
    p.skip(12, "why it is left out"); p.save()

Options: "a | b | c" or a list; None → taken from the paper's text ("text=" file with "Q1. … (a) … (b) … Ans.(c)").
gfg="<raw/slug.json>" takes options and key from a saved GfG quiz (key not official: the source text must say so).
The answer letter is compared with the official key (key=pdf) or the text file's "Ans.(x)"; every difference must be explained
with differs="reason", otherwise save() refuses. Numbers neither written nor skipped are listed."""
import html, json, os, re, subprocess

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
X = os.path.join(ROOT, "practice", "extra")


def read_key(pdf):
    t = subprocess.run(["pdftotext", "-layout", os.path.expanduser(pdf), "-"], capture_output=True, text=True).stdout
    if "| QNO |" in t:
        return {int(n): k for n, k in re.findall(r"\|\s*(\d+)\s*\|\s*([A-DX*#]+)\s*(?=\|)", t)}
    return {int(n): k for n, k in re.findall(r"(?<!\S)(\d{1,2})\s+([A-D]{1,4}|\*)(?!\S)", t.split("Answer", 1)[-1])}


def read_text(f):
    t = open(os.path.expanduser(f)).read()
    opts, ans = {}, {}
    for m in re.finditer(r"^\f?\s*Q(\d+)\.(.*?)Ans\.\s*\((\w)\)", t, re.S | re.M):
        body = re.split(r"^\s*\(a\)|^\s*A\.\s", m[2], maxsplit=1, flags=re.M)
        o = re.split(r"^\s*\([b-e]\)", body[1], flags=re.M) if len(body) == 2 else []
        o = [re.sub(r"\s+", " ", re.sub(r"\n\s*\d{1,2}\s*(?=\n|$)", "\n", x)).strip().replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;") for x in o]
        opts[int(m[1])], ans[int(m[1])] = o, m[3].upper()
    return opts, ans


def clean(h):
    """option / question html of a GfG quiz row → short safe html (keeps sub, sup, pre, br)"""
    h = re.sub(r"<!--.*?-->", "", h, flags=re.S)
    h = re.sub(r"<(/?)(sub|sup)\b[^>]*>", "\x01\\1\\2\x02", h)
    h = re.sub(r"<img[^>]*?src=[\"']([^\"']*)[^>]*>", r"[IMG \1]", h)
    h = re.sub(r"</(p|div|li|tr)>|<br[^>]*>", "\n", h)
    h = html.unescape(re.sub(r"<[^>]+>", "", h)).replace("\xa0", " ")
    h = h.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;").replace("\x01", "<").replace("\x02", ">")
    return re.sub(r"[ \t]*\n\s*", "\n", re.sub(r"[ \t]+", " ", h)).strip()


def read_gfg(f):
    """raw/<slug>.json saved by the quiz scraper → {no: options}, {no: key}, {no: question}"""
    opts, ans, qs = {}, {}, {}
    for i, r in enumerate(json.load(open(os.path.expanduser(f)))["questions"], 1):
        m = re.search(r"Question (\d+)", r["title"] or "")
        n = int(m[1]) if m else i
        if n in qs:
            n = 1000 + i
        opts[n] = [clean(o["html"]).replace("\n", "<br>") for o in r["opts"]]
        ans[n] = "".join("ABCDEFG"[k] for k, o in enumerate(r["opts"]) if o["correct"])
        qs[n] = clean(r["q"])
    return opts, ans, qs


class Paper:
    def __init__(self, name, group, label, year, marks, neg, total, key=None, text=None, source="", first=1, gfg=None):
        self.name, self.total, self.first = name, total, first
        self.d = {"group": group, "label": label, "year": year, "marks": marks, "neg": neg, "source": source, "skipped": {}, "questions": []}
        self.opts, self.key = read_text(text) if text else ({}, read_key(key) if key else {})
        if gfg:
            self.opts, self.key, _ = read_gfg(gfg)
        self.err = []

    def q(self, no, topic, q, opts, ans, sol, check=None, also=None, differs=None, nat=None):
        s, t = topic.split("/")
        o = self.opts.get(no) if opts is None else [x.strip() for x in opts.split(" | ")] if isinstance(opts, str) else opts
        it = {"no": no, "s": s, "t": t, "q": q.strip()}
        if nat is not None:
            it["nat"] = nat
        else:
            if not o:
                self.err.append(f"Q{no}: no options")
            a = ["ABCDE".index(c) for c in ans]
            it["options"], it["answer"] = o, a[0] if len(a) == 1 else a
            k = self.key.get(no)
            if k and k != ans and not differs:
                self.err.append(f"Q{no}: answer {ans}, key {k}")
        it["solution"] = [x.strip() for x in sol.split(";;") if x.strip()]
        it["check"] = (check or "solved here") + ("; key differs: " + differs if differs else "; agrees with the key" if self.key.get(no) == ans else "")
        if also:
            it["also"] = also
        self.d["questions"].append(it)

    def skip(self, no, why):
        self.d["skipped"][str(no)] = why

    def save(self):
        have = {x["no"] for x in self.d["questions"]} | {int(k) for k in self.d["skipped"]}
        left = [n for n in range(self.first, self.first + self.total) if n not in have]
        if self.err:
            raise SystemExit(self.name + "\n  " + "\n  ".join(self.err))
        os.makedirs(os.path.join(X, "papers"), exist_ok=True)
        json.dump(self.d, open(os.path.join(X, "papers", self.name + ".json"), "w"), ensure_ascii=False, indent=1)
        of = os.path.join(X, "order.json")
        order = json.load(open(of)) if os.path.exists(of) else []
        if self.name not in order:
            json.dump(order + [self.name], open(of, "w"), indent=0)
        print(f"{self.name}: {len(self.d['questions'])} questions, {len(self.d['skipped'])} skipped" + (f", NOT COVERED {left}" if left else ""))
