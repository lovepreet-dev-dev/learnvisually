/* Shared code for the Computer Science pages.
   - CS.init(): topbar, breadcrumbs, theme toggle, subject sidebar, on-page contents, prev/next
   - CS.renderHub() / CS.renderSubject(id): hub and subject index lists from CSCatalog
   - CS.Stepper: reusable Step / Play / Pause / Reset / speed player with ←/→ keys
   - PYQ widget: renders every <script type="application/json" class="pyq-data"> block
   Pages set <body data-cs-subject="os" data-cs-slug="fcfs"> and the root path in data-cs-root. */
(function () {
  "use strict";
  var cat = window.CSCatalog || { subjects: [], topics: [] };

  function el(tag, attrs, html) {
    var n = document.createElement(tag);
    if (attrs) Object.keys(attrs).forEach(function (k) { n.setAttribute(k, attrs[k]); });
    if (html != null) n.innerHTML = html;
    return n;
  }
  function esc(s) {
    return String(s).replace(/[&<>"]/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c];
    });
  }
  function subjectById(id) {
    return cat.subjects.filter(function (s) { return s.id === id; })[0];
  }
  function topicsOf(id) {
    return cat.topics.filter(function (t) { return t.subject === id; });
  }
  function rootPath() { return document.body.getAttribute("data-cs-root") || "../../"; }
  function csPath() { return rootPath() + "cs/"; }

  /* ---------- theme ---------- */
  function applyTheme(theme) {
    document.documentElement.setAttribute("data-theme", theme);
    try { localStorage.setItem("mls-theme", theme); } catch (e) { /* private mode */ }
    var b = document.getElementById("theme-toggle");
    if (b) {
      b.textContent = theme === "dark" ? "☀" : "☾";
      b.setAttribute("aria-label", theme === "dark" ? "Switch to light theme" : "Switch to dark theme");
    }
    window.dispatchEvent(new CustomEvent("mls:themechange", { detail: { theme: theme } }));
  }

  /* ---------- topbar ---------- */
  function buildTopbar() {
    var r = rootPath();
    var bar = el("header", { "class": "topbar" });
    bar.appendChild(el("div", { "class": "brand" }, "Learn Visually"));
    var nav = el("nav", { "class": "nav-links", "aria-label": "Main navigation" });
    nav.innerHTML =
      '<a href="' + r + 'index.html">Home</a>' +
      '<a href="' + r + 'pages/introduction.html">Machine Learning</a>' +
      '<a href="' + r + 'cs/index.html" aria-current="page">Computer Science</a>';
    bar.appendChild(nav);
    var t = el("button", { "class": "theme-toggle", id: "theme-toggle", type: "button" });
    t.addEventListener("click", function () {
      applyTheme(document.documentElement.getAttribute("data-theme") === "dark" ? "light" : "dark");
    });
    bar.appendChild(t);
    return bar;
  }

  function buildCrumbs(subject, topic) {
    var c = el("nav", { "class": "cs-crumbs", "aria-label": "Breadcrumbs" });
    var parts = ['<a href="' + csPath() + 'index.html">Computer Science</a>'];
    if (subject) {
      var s = subjectById(subject);
      parts.push(topic ? '<a href="' + csPath() + subject + '/index.html">' + esc(s.title) + "</a>" : esc(s.title));
    }
    if (topic) parts.push("<span>" + esc(topic.title) + "</span>");
    c.innerHTML = parts.join(' <span aria-hidden="true">›</span> ');
    return c;
  }

  /* ---------- sidebar + toc + pager on topic pages ---------- */
  function buildSidebar(subject, slug) {
    var s = subjectById(subject);
    var aside = el("aside", { "class": "cs-side", "aria-label": s.title + " topics" });
    var html = '<div class="cs-side-title">' + esc(s.title) + "</div><ol>";
    topicsOf(subject).forEach(function (t) {
      var cur = t.slug === slug ? ' aria-current="page"' : "";
      html += t.built
        ? '<li><a href="' + t.slug + '.html"' + cur + ">" + esc(t.title) + "</a></li>"
        : '<li class="soon"' + cur + ">" + esc(t.title) + "</li>";
    });
    aside.innerHTML = html + "</ol>";
    return aside;
  }

  function buildToc(main) {
    var hs = main.querySelectorAll("section[id] > h2");
    if (!hs.length) return null;
    var nav = el("nav", { "class": "cs-toc", "aria-label": "On this page" });
    var html = "<b>On this page</b><ol>";
    Array.prototype.forEach.call(hs, function (h) {
      html += '<li><a href="#' + h.parentNode.id + '">' + esc(h.textContent) + "</a></li>";
    });
    nav.innerHTML = html + "</ol>";
    return nav;
  }

  function buildPager(subject, slug) {
    var built = cat.topics.filter(function (t) { return t.built; });
    var i = -1;
    built.forEach(function (t, k) { if (t.subject === subject && t.slug === slug) i = k; });
    var nav = el("nav", { "class": "cs-pager", "aria-label": "Previous and next topic" });
    function link(t, label) {
      var href = (t.subject === subject ? "" : "../" + t.subject + "/") + t.slug + ".html";
      return '<a href="' + href + '"><small>' + label + "</small>" + esc(t.title) + "</a>";
    }
    nav.innerHTML = (i > 0 ? link(built[i - 1], "← Previous") : "<span></span>") +
      (i >= 0 && i < built.length - 1 ? link(built[i + 1], "Next →") : "<span></span>");
    return nav;
  }

  /* ---------- hub + subject index ---------- */
  function renderHub(target) {
    target.innerHTML = cat.subjects.map(function (s) {
      var ts = topicsOf(s.id), b = ts.filter(function (t) { return t.built; }).length;
      return '<a class="cs-card cs-c-' + s.color + '" href="' + s.id + '/index.html"><h3>' + esc(s.title) +
        "</h3><p>" + esc(s.blurb) + '</p><span class="cs-count">' + b + " built · " + (ts.length - b) +
        " planned</span></a>";
    }).join("");
  }
  function renderSubject(id, target) {
    target.innerHTML = '<ol class="cs-topic-list">' + topicsOf(id).map(function (t) {
      return t.built
        ? '<li><a href="' + t.slug + '.html"><b>' + esc(t.title) + "</b><span>" + esc(t.summary || "") + "</span></a></li>"
        : '<li class="soon"><b>' + esc(t.title) + "</b><span>Coming soon</span></li>";
    }).join("") + "</ol>";
  }

  /* ---------- Stepper ----------
     new CS.Stepper(container, { total: () => n, render: (i) => {}, speed: 900 })
     i runs 0..total; 0 = initial state. */
  function Stepper(container, opts) {
    var self = this, timer = null;
    self.i = 0;
    self.opts = opts;
    container.classList.add("cs-stepper");
    container.innerHTML =
      '<button type="button" data-a="reset">⟲ Reset</button>' +
      '<button type="button" data-a="back" aria-label="Step back">◂</button>' +
      '<button type="button" data-a="play" class="primary">▶ Play</button>' +
      '<button type="button" data-a="step">Step ▸</button>' +
      '<label>Speed <input type="range" min="200" max="2000" step="100" value="' +
      (2200 - (opts.speed || 900)) + '"></label><span class="cs-step-count"></span>';
    var playBtn = container.querySelector('[data-a="play"]');
    var range = container.querySelector("input");
    var count = container.querySelector(".cs-step-count");
    function draw() {
      var n = opts.total();
      if (self.i > n) self.i = n;
      count.textContent = "step " + self.i + " / " + n;
      opts.render(self.i);
    }
    function stop() { clearInterval(timer); timer = null; playBtn.textContent = "▶ Play"; }
    self.stop = stop;
    self.go = function (k) { self.i = Math.max(0, Math.min(opts.total(), k)); draw(); };
    self.reset = function () { stop(); self.go(0); };
    self.redraw = draw;
    function play() {
      if (self.i >= opts.total()) self.i = 0;
      playBtn.textContent = "❚❚ Pause";
      timer = setInterval(function () {
        if (self.i >= opts.total()) { stop(); return; }
        self.go(self.i + 1);
      }, 2200 - Number(range.value));
    }
    container.addEventListener("click", function (e) {
      var a = e.target.getAttribute && e.target.getAttribute("data-a");
      if (a === "reset") self.reset();
      if (a === "step") { stop(); self.go(self.i + 1); }
      if (a === "back") { stop(); self.go(self.i - 1); }
      if (a === "play") { if (timer) stop(); else play(); }
    });
    range.addEventListener("input", function () { if (timer) { stop(); play(); } });
    var host = container.closest(".cs-lab") || container;
    host.setAttribute("tabindex", host.getAttribute("tabindex") || "0");
    host.addEventListener("keydown", function (e) {
      if (/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return;
      if (e.key === "ArrowRight") { stop(); self.go(self.i + 1); e.preventDefault(); }
      if (e.key === "ArrowLeft") { stop(); self.go(self.i - 1); e.preventDefault(); }
    });
    draw();
  }

  /* ---------- PYQ widget ----------
     JSON: { "questions": [ { "exam": "GATE CS" | "UGC NET CS" | "Bank SO IT" | "ISRO" | "Practice",
              "label": "GATE CS 2014", "q": "html", "options": ["..",".."], "answer": 1 (index or array),
              "solution": ["step html", ...] } ] } */
  var GROUPS = ["GATE CS", "UGC NET CS", "Bank SO IT", "ISRO"];
  function renderPyq(block) {
    var data;
    try { data = JSON.parse(block.textContent); } catch (e) { console.error("pyq-data JSON", e); return; }
    var host = el("div", { "class": "pyq" });
    var present = GROUPS.filter(function (g) { return data.questions.some(function (q) { return q.exam === g; }); });
    var chips = el("div", { "class": "pyq-chips", role: "group", "aria-label": "Filter by exam" });
    ["All"].concat(present).forEach(function (g, k) {
      var b = el("button", { type: "button", "aria-pressed": k === 0 ? "true" : "false", "data-g": g }, esc(g));
      chips.appendChild(b);
    });
    host.appendChild(chips);
    var real = el("div", { "class": "pyq-list" }), prac = el("div", { "class": "pyq-list" });
    data.questions.forEach(function (q, n) {
      var card = el("article", { "class": "pyq-card", "data-g": q.exam });
      var ans = [].concat(q.answer);
      var html = '<div class="pyq-head"><span class="pyq-badge">' + esc(q.label || q.exam) + "</span>" +
        (ans.length > 1 ? "<small>more than one correct</small>" : "") + "</div>" +
        '<div class="pyq-q">' + q.q + '</div><div class="pyq-opts">';
      (q.options || []).forEach(function (o, k) {
        html += '<button type="button" data-k="' + k + '"><b>' + String.fromCharCode(65 + k) + "</b> " + o + "</button>";
      });
      html += '</div><p class="pyq-verdict" aria-live="polite"></p>' +
        '<details class="pyq-sol"><summary>Show solution</summary><ol>' +
        (q.solution || []).map(function (s) { return "<li>" + s + "</li>"; }).join("") + "</ol></details>";
      card.innerHTML = html;
      card.querySelector(".pyq-opts").addEventListener("click", function (e) {
        var b = e.target.closest("button");
        if (!b) return;
        var k = Number(b.getAttribute("data-k")), ok = ans.indexOf(k) >= 0;
        b.classList.add(ok ? "right" : "wrong");
        card.querySelector(".pyq-verdict").textContent = ok ? "Correct!" : "Not this one — try again or open the solution.";
      });
      (q.exam === "Practice" ? prac : real).appendChild(card);
      void n;
    });
    if (real.children.length) host.appendChild(real);
    if (prac.children.length) {
      host.appendChild(el("h3", { "class": "pyq-prac-title" }, "Practice — exam style (not from a paper)"));
      host.appendChild(prac);
    }
    chips.addEventListener("click", function (e) {
      var b = e.target.closest("button");
      if (!b) return;
      var g = b.getAttribute("data-g");
      Array.prototype.forEach.call(chips.children, function (c) { c.setAttribute("aria-pressed", c === b ? "true" : "false"); });
      Array.prototype.forEach.call(host.querySelectorAll(".pyq-card"), function (c) {
        var cg = c.getAttribute("data-g");
        c.hidden = !(g === "All" || cg === g || cg === "Practice");
      });
    });
    block.parentNode.insertBefore(host, block.nextSibling);
  }

  /* ---------- init ---------- */
  function init() {
    var body = document.body;
    var shell = document.querySelector(".site-shell");
    var subject = body.getAttribute("data-cs-subject");
    var slug = body.getAttribute("data-cs-slug");
    var topic = slug ? cat.topics.filter(function (t) { return t.subject === subject && t.slug === slug; })[0] : null;
    shell.insertBefore(buildTopbar(), shell.firstChild);
    shell.insertBefore(buildCrumbs(subject, topic), shell.children[1]);
    applyTheme(document.documentElement.getAttribute("data-theme") || "light");
    var hub = document.getElementById("cs-hub");
    if (hub) renderHub(hub);
    var list = document.getElementById("cs-subject-list");
    if (list) renderSubject(subject, list);
    var main = document.querySelector(".cs-main");
    if (main && subject && slug) {
      var layout = main.parentNode;
      layout.insertBefore(buildSidebar(subject, slug), main);
      var toc = buildToc(main);
      if (toc) main.insertBefore(toc, main.querySelector("section"));
      main.appendChild(buildPager(subject, slug));
    }
    Array.prototype.forEach.call(document.querySelectorAll("script.pyq-data"), renderPyq);
  }

  window.CS = { init: init, Stepper: Stepper, esc: esc, el: el, catalog: cat };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
