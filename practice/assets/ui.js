/* Shared by every practice page: top bar + phone tabs, theme, data loading, titles, and the drawing of bubbles, questions
   and explanations. window.LV. Needs practice-core.js. All paths start from the folder this file is in, so practice/ works
   both under www.learnvisually.fun/practice/ and as the root of its own domain. */
(function () {
  "use strict";
  var C = window.LVPCore, FILES = new URL("../", document.currentScript.src).href, WWW = "https://www.learnvisually.fun/", MOCK = "https://mock.learnvisually.fun/";
  // links: on the main site they lead to the practice domain, so that progress is kept in one place; anywhere else (local, preview) they stay
  var BASE = /^(www\.)?learnvisually\.fun$/.test(location.hostname) ? MOCK : FILES;

  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function pct(a, b) { return b ? Math.round(100 * a / b) : 0; }
  function num(x) { return String(Math.round(x * 100) / 100).replace("-", "−"); }
  function many(n, one, more) { return n + " " + (n === 1 ? one : more || one + "s"); }
  function letter(k) { return String.fromCharCode(65 + k); }
  function time(sec) {
    sec = Math.max(0, Math.round(sec));
    var h = Math.floor(sec / 3600), m = Math.floor(sec % 3600 / 60), s = sec % 60;
    return (h ? h + ":" + (m < 10 ? "0" : "") : "") + m + ":" + (s < 10 ? "0" : "") + s;
  }
  function icon(d) { return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + d + "</svg>"; }
  var ICON = {
    practice: icon('<rect x="5" y="3" width="14" height="18" rx="2"/><circle cx="9.5" cy="9" r="1.6"/><circle cx="14.5" cy="9" r="1.6" fill="currentColor"/><circle cx="9.5" cy="15" r="1.6" fill="currentColor"/><circle cx="14.5" cy="15" r="1.6"/>'),
    tests: icon('<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 2M9.5 2h5"/>'),
    progress: icon('<path d="M4 20V11M10 20V4M16 20v-7M21 20H3"/>'),
    sun: icon('<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>'),
    moon: icon('<path d="M20 14.5A8.5 8.5 0 0 1 9.5 4 8.5 8.5 0 1 0 20 14.5z"/>'),
    close: icon('<path d="M5 5l14 14M19 5L5 19"/>'),
    star: icon('<path d="M6 3h12v18l-6-4.5L6 21z"/>'),
    calc: icon('<rect x="5" y="2.5" width="14" height="19" rx="2"/><path d="M8.5 7h7M8.5 12h.01M12 12h.01M15.5 12h.01M8.5 16.5h.01M12 16.5h.01M15.5 16.5h.01"/>')
  };

  /* ---------- top bar ---------- */
  function shell() {
    var page = document.body.getAttribute("data-lvp-page");
    if (page === "test") return;
    var at = page === "tests" ? "tests" : page === "progress" ? "progress" : "practice", counts = C.today(), n = C.streak(counts);
    var links = [["practice", "index.html", "Practice"], ["tests", "mock.html", "Mock tests"], ["progress", "stats.html", "Progress"]];
    function nav(withIcon) {
      return links.map(function (l) { return '<a href="' + BASE + l[1] + '"' + (l[0] === at ? ' aria-current="page"' : "") + ">" + (withIcon ? ICON[l[0]] : "") + l[2] + "</a>"; }).join("");
    }
    var top = document.createElement("header");
    top.className = "top";
    top.innerHTML = '<div class="wrap"><a class="brand" href="' + BASE + 'index.html"><svg viewBox="0 0 50 20" aria-hidden="true"><g fill="none" stroke="var(--line)" stroke-width="2"><circle cx="9" cy="10" r="7"/><circle cx="41" cy="10" r="7"/></g><circle cx="25" cy="10" r="8" fill="var(--ink)"/></svg>Learn Visually</a>' +
      '<nav class="nav" aria-label="Main">' + nav(false) + "</nav>" +
      '<div class="top-end"><a class="streak' + (n ? "" : " none") + '" href="' + BASE + 'stats.html">' + (n ? '<span class="lg">' + n + '-day streak</span><span class="sm">' + many(n, "day") + "</span>" : "No streak yet") + "</a>" +
      '<button type="button" class="iconbtn" id="theme"></button></div></div>';
    document.body.insertBefore(top, document.body.firstChild);
    var tabs = document.createElement("nav");
    tabs.className = "tabs"; tabs.setAttribute("aria-label", "Main"); tabs.innerHTML = nav(true);
    document.body.appendChild(tabs);
    var b = $("#theme");
    function paint() { var d = document.documentElement.getAttribute("data-theme") === "dark"; b.innerHTML = d ? ICON.sun : ICON.moon; b.setAttribute("aria-label", d ? "Use the light theme" : "Use the dark theme"); }
    b.addEventListener("click", function () {
      var t = document.documentElement.getAttribute("data-theme") === "dark" ? "light" : "dark";
      document.documentElement.setAttribute("data-theme", t);
      try { localStorage.setItem("mls-theme", t); } catch (e) { /* blocked */ }
      paint();
    });
    paint();
  }

  /* ---------- progress saved on the main site (practice lived there until 25 Dec 2026, and its home page still has the first
     question): a browser keeps it per address, so fetch it once through www…/move.html, and again when coming from there ---------- */
  var arrived, moved = new Promise(function (ok) { arrived = ok; }); // settled when old progress is here, or there is none to wait for
  function fetchOld() {
    if (location.origin + "/" !== MOCK || (C.get("moved", false) && document.referrer.indexOf(WWW) !== 0)) return arrived();
    setTimeout(arrived, 2500);
    var f = document.createElement("iframe");
    f.hidden = true; f.title = "Moving your progress"; f.src = WWW + "move.html";
    window.addEventListener("message", function (e) {
      if (e.origin + "/" !== WWW || e.source !== f.contentWindow || !e.data) return;
      if (e.data === "cleared") return done(true);
      if (e.data.app !== "learnvisually-practice") return;
      var n = (e.data.attempts || []).length + (e.data.bookmarks || []).length + Object.keys(e.data.resume || {}).length;
      if (((e.data.profile || {}).at || "") > C.profile().at) n++; // only the exam or the goal was chosen there
      try { if (n) C.importAll(e.data); } catch (err) { return; } // not taken over: it stays on the main site
      C.put("moved", true);
      if (!n) return done(false);
      f.contentWindow.postMessage("taken", WWW.slice(0, -1)); // it answers "cleared"; closing the frame before that would leave the old copy there
      setTimeout(function () { done(true); }, 3000);
    });
    var over = false;
    function done(news) {
      if (over) return;
      over = true; f.remove(); arrived();
      if (news && document.body.getAttribute("data-lvp-page") !== "test") location.reload(); // draw the page with the new numbers
    }
    document.body.appendChild(f);
  }

  /* ---------- data ---------- */
  var cache = {}, map = null;
  function getJSON(path) {
    if (!cache[path]) {
      cache[path] = fetch(FILES + path).then(function (r) { if (!r.ok) throw new Error("Could not load " + path + " (" + r.status + ")"); return r.json(); });
      cache[path].catch(function () { delete cache[path]; });
    }
    return cache[path];
  }
  /* topics.json → {list, subject(id), topic(s, t)} */
  function catalog() {
    return getJSON("topics.json").then(function (d) {
      if (map) return map;
      var subs = {}, tops = {};
      d.subjects.forEach(function (s) { subs[s.id] = s; s.topics.forEach(function (t) { t.s = s.id; tops[s.id + "/" + t.topic] = t; }); });
      map = { list: d.subjects, subs: subs, tops: tops };
      return map;
    });
  }
  function subjectTitle(s) { return map && map.subs[s] ? map.subs[s].title : s; }
  function topicTitle(s, t) { var x = map && map.tops[s + "/" + t]; return x ? x.title : t.charAt(0).toUpperCase() + t.slice(1).replace(/-/g, " "); }
  function lesson(s, t) { var x = map && map.tops[s + "/" + t]; return x && x.learn ? WWW + "cs/" + s + "/" + t + ".html" : ""; }
  function flat(l) { return [].concat.apply([], l); }
  function loadTopic(s, t) { return getJSON("data/" + s + "/" + t + ".json"); }
  function loadExtra(s, t) { return getJSON("extra/data/" + s + "/" + t + ".json"); }
  /* [{id, s, t}] → the questions, in the same order; ids that are not in the bank any more are left out. GATE questions are
     in data/; the other exams are in extra/data/, and a few old ones in data/ too, so for those both files are read. */
  function loadRefs(refs) {
    return catalog().then(function (m) {
      var jobs = {}, lost = null;
      refs.forEach(function (r) {
        var k = r.s + "/" + r.t, t = m.tops[k];
        if (!t) return;
        if (t.count) jobs["g:" + k] = function () { return loadTopic(r.s, r.t); };
        if (t.extra && !/^gate/.test(r.id)) jobs["x:" + k] = function () { return loadExtra(r.s, r.t); };
      });
      var keys = Object.keys(jobs);
      return Promise.all(keys.map(function (k) { return jobs[k]().catch(function (e) { lost = e; return []; }); })).then(function (lists) {
        var by = {}, out; flat(lists).forEach(function (q) { by[q.id] = q; });
        out = refs.map(function (r) { return by[r.id]; }).filter(Boolean);
        if (lost && out.length < refs.length) throw lost; // a network problem must not quietly shorten a test
        return out;
      });
    });
  }

  /* ---------- sets ---------- */
  /* names of a topic's sets for one exam: gate → "1", "2" …; others → "net-1" … (the last part of attempt keys) */
  function setNames(t, exam) {
    var n = exam === "gate" ? t.sets : ((t.extra || []).filter(function (x) { return x.id === exam; })[0] || {}).sets || 0, out = [];
    if (exam === "gate" && !t.count) n = 0;
    for (var k = 1; k <= n; k++) out.push(exam === "gate" ? String(k) : exam + "-" + k);
    return out;
  }
  function questionCount(t, exam) { return exam === "gate" ? t.count : ((t.extra || []).filter(function (x) { return x.id === exam; })[0] || {}).count || 0; }
  function setLabel(k) { var m = /^([a-z]+)-(\d+)$/.exec(k); return m ? (C.EXAMS[m[1]] || "Extra") + " set " + m[2] : "Set " + k; }
  function setUrl(s, t, k) { return BASE + "test.html?mode=set&s=" + s + "&t=" + t + "&n=" + k; }
  /* best result per attempt key */
  function bests() {
    var b = {};
    C.get("attempts", []).forEach(function (a) { if (!b[a.key] || a.right / a.items.length > b[a.key].right / b[a.key].items.length) b[a.key] = a; });
    return b;
  }

  /* ---------- drawing ---------- */
  function bub(cls, i) { return '<i class="bub ' + esc(cls || "") + '"' + (i == null ? "" : ' style="--i:' + i + '"') + "></i>"; }
  function strip(states, cls) { return '<span class="strip ' + (cls || "") + '" aria-hidden="true">' + states.map(function (s, i) { return bub(s, i); }).join("") + "</span>"; }
  var SCRIBBLE = '<svg viewBox="0 0 36 36" aria-hidden="true"><path pathLength="1" d="M7 11 27 6 5 17 32 11 4 23 33 18 7 29 31 25 14 32 25 31"/></svg>';
  function marks(q) {
    var m = C.marksOf(q), p = C.penaltyOf(q);
    return many(m, "mark") + ", " + (p ? "−" + (Math.abs(p - 1 / 3) < .01 ? "⅓" : Math.abs(p - 2 / 3) < .01 ? "⅔" : p === .25 ? "¼" : num(p)) + " if wrong" : "no negative marks");
  }
  /* o: {name, value, result: true → show right and wrong} */
  function answerHTML(q, o) {
    var v = o.value, done = !!o.result;
    if (q.type === "NAT") {
      var ok = done && C.isCorrect(q, v);
      return '<label class="nat ' + (done && C.isAnswered(q, v) ? (ok ? "ok" : "no") : "") + '">Type your answer<input type="text" inputmode="decimal" autocomplete="off" name="' + o.name + '" value="' + esc(v == null ? "" : v) + '"' + (done ? " readonly" : "") + " /></label>" +
        (done && !ok ? '<p class="note">Correct answer: <b>' + esc(correctText(q)) + "</b></p>" : "");
    }
    var multi = q.type === "MSQ", want = [].concat(q.answer), mine = v == null ? [] : [].concat(v);
    return (multi && !done ? '<p class="note" style="margin-top:18px">Pick every correct option.</p>' : "") +
      '<ul class="opts' + (multi ? " multi" : "") + (done ? " locked" : "") + '" role="' + (multi ? "group" : "radiogroup") + '" aria-label="Options">' + q.options.map(function (t, k) {
        var on = mine.indexOf(k) >= 0, right = want.indexOf(k) >= 0, cls = (on ? " on" : "") + (done ? (right ? " ok" : on ? " no" : "") : "");
        return '<li><label class="opt' + cls + '"><input type="' + (multi ? "checkbox" : "radio") + '" name="' + o.name + '" value="' + k + '"' + (on ? " checked" : "") + (done ? " disabled" : "") + " />" +
          '<span class="obub" aria-hidden="true">' + (done && right ? "✓" : done && on ? "✕" : letter(k)) + SCRIBBLE + '</span><span class="otext"><span class="sr">' + letter(k) + ". </span>" + t +
          (done && (right || on) ? '<span class="tag">' + letter(k) + (right ? (on ? ", your answer, is correct" : " is the right answer") : ", your answer, is wrong") + "</span>" : "") + "</span></label></li>";
      }).join("") + "</ul>";
  }
  /* current value of the inputs drawn by answerHTML */
  function readAnswer(q, root) {
    if (q.type === "NAT") { var s = $(".nat input", root).value.trim(); return C.isAnswered(q, s) ? s : null; }
    var on = $$(".opts input:checked", root).map(function (x) { return +x.value; });
    return on.length ? (q.type === "MSQ" ? on : on[0]) : null;
  }
  function watchAnswer(q, root, changed) {
    $$("input", root).forEach(function (inp) {
      inp.addEventListener(q.type === "NAT" ? "input" : "change", function () {
        if (q.type === "NAT") { var c = inp.value.replace(/−/g, "-").replace(/[^0-9.\-]/g, ""); if (c !== inp.value) inp.value = c; }
        else $$(".opt", root).forEach(function (l) { l.classList.toggle("on", $("input", l).checked); });
        changed(readAnswer(q, root));
      });
    });
  }
  function correctText(q) {
    if (q.type === "NAT") { var a = q.nat[0], b = q.nat[q.nat.length - 1]; return a === b ? String(a) : a + " to " + b; }
    return [].concat(q.answer).map(letter).join(", ");
  }
  function explainHTML(q, h) {
    var url = lesson(q.subject, q.topic);
    return '<section class="explain"><' + (h || "h2") + ">Why</" + (h || "h2") + "><ol>" + (q.solution || []).map(function (s) { return "<li>" + s + "</li>"; }).join("") + "</ol>" +
      (url ? '<p class="more">Not clear? <a href="' + url + '" target="_blank" rel="noopener">Read the lesson on ' + esc(topicTitle(q.subject, q.topic)) + "</a></p>" : "") + "</section>";
  }
  function starButton(q) { var on = C.isBookmarked(q.id); return '<button type="button" class="iconbtn" data-star aria-pressed="' + on + '" aria-label="Bookmark this question">' + ICON.star + "</button>"; }
  function wireStar(btn, q) { btn.addEventListener("click", function () { btn.setAttribute("aria-pressed", String(C.toggleBookmark(q))); }); }

  /* ask(title, html, [[label, value, class]]) → Promise of the value, null when dismissed */
  function ask(title, html, buttons) {
    return new Promise(function (done) {
      var d = document.createElement("dialog"), val = null;
      d.setAttribute("aria-labelledby", "ask-t");
      d.innerHTML = '<h2 id="ask-t">' + esc(title) + "</h2>" + html + '<div class="row">' + buttons.map(function (b, i) { return '<button type="button" class="btn ' + (b[2] || "btn-quiet") + '" data-i="' + i + '">' + esc(b[0]) + "</button>"; }).join("") + "</div>";
      document.body.appendChild(d);
      d.addEventListener("click", function (e) { var i = e.target.getAttribute("data-i"); if (i != null) { val = buttons[+i][1]; d.close(); } });
      d.addEventListener("close", function () { d.remove(); done(val); });
      d.showModal();
    });
  }

  window.LV = { moved: moved, $: $, $$: $$, esc: esc, pct: pct, num: num, many: many, letter: letter, time: time, ICON: ICON, BASE: BASE, WWW: WWW, getJSON: getJSON, catalog: catalog,
    subjectTitle: subjectTitle, topicTitle: topicTitle, loadTopic: loadTopic, loadExtra: loadExtra, loadRefs: loadRefs, flat: flat, setNames: setNames, questionCount: questionCount,
    setLabel: setLabel, setUrl: setUrl, bests: bests, bub: bub, strip: strip, marks: marks, answerHTML: answerHTML, readAnswer: readAnswer, watchAnswer: watchAnswer, correctText: correctText,
    explainHTML: explainHTML, starButton: starButton, wireStar: wireStar, ask: ask };
  function init() { shell(); fetchOld(); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();
