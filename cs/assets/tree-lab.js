/* tree-lab.js — shared tree engine for the Data Structures pages (cs/ds/*).
   Pure functions + an SVG drawer; no DOM access except in svg(). Works in node (module.exports) for tests.
   Tree node: { id, v (label), kids: [child|null, ...] } — binary trees always have kids.length === 2 (null = missing child).
   Text formats:
     nested:  A(B(D,E),C(,F))   — "(" after a label lists children; empty slot = missing child. Binary if every list has ≤ 2 slots.
     general: same syntax, any number of children (binary = false). */
(function () {
  "use strict";
  var uid = 0;
  function node(v, kids) { return { id: ++uid, v: String(v), kids: kids || [] }; }

  function parse(text, binary) {
    var s = String(text).replace(/\s+/g, ""), i = 0;
    if (!s) throw new Error("type a tree, e.g. A(B(D,E),C(,F))");
    function label() {
      var m = /^[A-Za-z0-9_+\-*\/^%.]+/.exec(s.slice(i));
      if (!m) throw new Error("expected a node label at position " + (i + 1) + " (got \"" + (s[i] || "end") + "\")");
      i += m[0].length; return m[0];
    }
    function one() {
      var n = node(label());
      if (s[i] === "(") {
        i++;
        var kids = [];
        while (true) {
          if (s[i] === "," || s[i] === ")") kids.push(null); else kids.push(one());
          if (s[i] === ",") { i++; continue; }
          if (s[i] === ")") { i++; break; }
          throw new Error("expected , or ) at position " + (i + 1));
        }
        if (binary && kids.length > 2) throw new Error("node " + n.v + " has " + kids.length + " children — a binary tree allows at most 2");
        n.kids = kids;
      }
      if (binary) { while (n.kids.length < 2) n.kids.push(null); }
      else n.kids = n.kids.filter(function (k) { return k; });
      return n;
    }
    var root = one();
    if (i !== s.length) throw new Error("unexpected \"" + s[i] + "\" at position " + (i + 1));
    var c = count(root); if (c > 40) throw new Error("keep it to 40 nodes or fewer (got " + c + ")");
    return root;
  }
  function toText(n) {
    if (!n) return "";
    var ks = n.kids || [];
    if (!ks.some(function (k) { return k; })) return n.v;
    var parts = ks.map(toText); while (parts.length && parts[parts.length - 1] === "") parts.pop();
    return n.v + "(" + parts.join(",") + ")";
  }
  function walk(n, f, depth, parent) { if (!n) return; f(n, depth || 0, parent || null); (n.kids || []).forEach(function (k) { walk(k, f, (depth || 0) + 1, n); }); }
  function count(n) { var c = 0; walk(n, function () { c++; }); return c; }
  function kidsOf(n) { return (n.kids || []).filter(function (k) { return k; }); }
  function height(n) { if (!n) return -1; var h = -1; kidsOf(n).forEach(function (k) { h = Math.max(h, height(k)); }); return h + 1; }
  function info(root) {
    var list = [], byId = {};
    walk(root, function (n, d, p) { var o = { n: n, depth: d, parent: p, deg: kidsOf(n).length, h: height(n) }; list.push(o); byId[n.id] = o; });
    list.forEach(function (o) { var c = 0; walk(o.n, function () { c++; }); o.desc = c; var a = [], p = o.parent; while (p) { a.push(p); p = byId[p.id].parent; } o.anc = a; });
    var leaves = list.filter(function (o) { return !o.deg; }).length;
    return { list: list, byId: byId, n: list.length, leaves: leaves, internal: list.length - leaves, height: height(root), maxDeg: Math.max.apply(null, list.map(function (o) { return o.deg; })) };
  }
  // traversals: return arrays of nodes; binary trees use kids[0]/kids[1]
  function pre(n, out) { out = out || []; if (!n) return out; out.push(n); (n.kids || []).forEach(function (k) { pre(k, out); }); return out; }
  function post(n, out) { out = out || []; if (!n) return out; (n.kids || []).forEach(function (k) { post(k, out); }); out.push(n); return out; }
  function inorder(n, out) { out = out || []; if (!n) return out; var ks = n.kids || []; inorder(ks[0], out); out.push(n); for (var i = 1; i < ks.length; i++) inorder(ks[i], out); return out; }
  function level(n) { var out = [], q = n ? [n] : []; while (q.length) { var x = q.shift(); out.push(x); kidsOf(x).forEach(function (k) { q.push(k); }); } return out; }
  // left-child right-sibling view of a general tree as a binary tree
  function lcrs(g) {
    function conv(n, sibs) {
      if (!n) return null;
      var ks = kidsOf(n), b = node(n.v, [null, null]); b.src = n.id;
      b.kids[0] = ks.length ? conv(ks[0], ks.slice(1)) : null;
      b.kids[1] = sibs.length ? conv(sibs[0], sibs.slice(1)) : null;
      return b;
    }
    return conv(g, []);
  }
  // BST helpers (numeric keys)
  function bstInsert(root, key, log) {
    var n = node(key, [null, null]); n.key = key;
    if (!root) { if (log) log.push({ path: [], msg: "Tree is empty — " + key + " becomes the root." }); return { root: n, node: n, path: [] }; }
    var cur = root, path = [];
    while (true) {
      path.push(cur);
      if (key === cur.key) { if (log) log.push({ path: path.slice(), dup: true, msg: key + " is already in the tree — not inserted again." }); return { root: root, node: null, path: path }; }
      var side = key < cur.key ? 0 : 1;
      if (!cur.kids[side]) { cur.kids[side] = n; if (log) log.push({ path: path.slice(), msg: path.map(function (p) { return p.key; }).join(" → ") + ": " + key + (side ? " > " : " < ") + cur.key + ", so it becomes the " + (side ? "right" : "left") + " child of " + cur.key + "." }); return { root: root, node: n, path: path }; }
      cur = cur.kids[side];
    }
  }
  function bstFrom(keys) { var r = null; keys.forEach(function (k) { r = bstInsert(r, k).root; }); return r; }
  function clone(n) { if (!n) return null; var c = { id: n.id, v: n.v, key: n.key, kids: (n.kids || []).map(clone) }; return c; }

  // layout: binary → inorder x; general → leaves left to right
  function layout(root, binary) {
    var pos = {}, x = 0, maxD = 0;
    if (binary) {
      (function go(n, d) { if (!n) return; maxD = Math.max(maxD, d); go(n.kids[0], d + 1); pos[n.id] = [x++, d]; go(n.kids[1], d + 1); })(root, 0);
    } else {
      (function go(n, d) { maxD = Math.max(maxD, d); var ks = kidsOf(n); if (!ks.length) { pos[n.id] = [x++, d]; return; } ks.forEach(function (k) { go(k, d + 1); }); pos[n.id] = [(pos[ks[0].id][0] + pos[ks[ks.length - 1].id][0]) / 2, d]; })(root, 0);
    }
    return { pos: pos, cols: Math.max(1, x), depth: maxD };
  }
  // SVG string. opts: { binary, cls: {id: "class"}, sub: {id: "text"}, edgeCls: {childId: "class"}, minW, r }
  function svg(root, opts) {
    opts = opts || {};
    if (!root) return { svg: "", w: 300, h: 60 };
    var L = layout(root, opts.binary !== false), r = opts.r || 18, gap = Math.max(2 * r + 12, 46), sy = opts.sy || 62;
    var W = Math.max(opts.minW || 320, L.cols * gap + 40), H = 40 + L.depth * sy + 40, sx = L.cols > 1 ? (W - 60) / (L.cols - 1) : 0;
    function P(id) { var p = L.pos[id]; return [L.cols > 1 ? 30 + p[0] * sx : W / 2, 30 + p[1] * sy]; }
    var g = "";
    walk(root, function (n) { kidsOf(n).forEach(function (k) { var a = P(n.id), b = P(k.id), dx = b[0] - a[0], dy = b[1] - a[1], len = Math.sqrt(dx * dx + dy * dy) || 1; g += '<line class="tl-e' + (opts.edgeCls && opts.edgeCls[k.id] ? " " + opts.edgeCls[k.id] : "") + '" x1="' + (a[0] + dx / len * r).toFixed(1) + '" y1="' + (a[1] + dy / len * r).toFixed(1) + '" x2="' + (b[0] - dx / len * r).toFixed(1) + '" y2="' + (b[1] - dy / len * r).toFixed(1) + '"/>'; }); });
    walk(root, function (n) { var p = P(n.id), c = opts.cls && opts.cls[n.id] ? " " + opts.cls[n.id] : ""; var fs = n.v.length > 3 ? 10 : n.v.length > 2 ? 12 : 14; g += '<circle class="tl-n' + c + '" cx="' + p[0].toFixed(1) + '" cy="' + p[1] + '" r="' + r + '"/><text class="tl-v" x="' + p[0].toFixed(1) + '" y="' + (p[1] + 5) + '" text-anchor="middle" style="font-size:' + fs + 'px">' + esc(n.v) + "</text>"; if (opts.sub && opts.sub[n.id] !== undefined) g += '<text class="tl-s" x="' + (p[0] + r - 2).toFixed(1) + '" y="' + (p[1] - r + 1) + '">' + esc(String(opts.sub[n.id])) + "</text>"; });
    return { svg: g, w: W, h: H };
  }
  function esc(s) { return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;"); }
  function draw(el, root, opts) {
    var o = svg(root, opts);
    el.setAttribute("viewBox", "0 0 " + o.w + " " + o.h);
    el.style.minWidth = Math.min(o.w, opts && opts.maxMin || 760) + "px";
    el.innerHTML = o.svg;
  }

  var api = { parse: parse, toText: toText, walk: walk, count: count, kidsOf: kidsOf, height: height, info: info, pre: pre, post: post, inorder: inorder, level: level, lcrs: lcrs, bstInsert: bstInsert, bstFrom: bstFrom, clone: clone, layout: layout, svg: svg, draw: draw, node: node };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else window.TreeLab = api;
})();
