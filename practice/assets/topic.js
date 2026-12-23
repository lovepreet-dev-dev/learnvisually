/* Topic practice pages (practice/<s>/<t>.html), subject pages (practice/<s>/index.html) and the stats page
   (practice/stats.html). The pages are static HTML made by practice/tools/build_topic_pages.py; this script adds:
   one set shown at a time, answer picking, "Show answer & explanation" tracking, Submit → score out of the set size +
   the wrong ones, attempts saved through window.LVPCore (localStorage, prefix lv-practice-). Without JS the page is a
   plain list of questions with their answers in <details>. */
(function () {
  "use strict";
  var C = window.LVPCore;
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function pct(a, b) { return b ? Math.round(100 * a / b) : 0; }
  function best(key) {
    var b = null;
    C.get("attempts", []).forEach(function (a) { if (a.key === key && (!b || a.total / a.max > b.total / b.max)) b = a; });
    return b;
  }
  function letter(k) { return String.fromCharCode(65 + k); }

  /* ================= topic page ================= */
  function topicPage(body) {
    var s = body.getAttribute("data-lvt-s"), t = body.getAttribute("data-lvt-t"), title = body.getAttribute("data-lvt-title");
    var sets = $$(".lvt-set"), nav = $$(".lvt-setnav a");
    document.documentElement.classList.add("lvt-js");

    function markNav() {
      nav.forEach(function (a) {
        var k = a.getAttribute("data-set"), b = best("set:" + s + "/" + t + "/" + k);
        a.classList.toggle("done", !!b);
        var old = $(".lvp-setpct", a); if (old) old.remove();
        if (b) a.insertAdjacentHTML("beforeend", ' <span class="lvp-setpct">' + b.right + "/" + b.items.length + "</span>");
      });
    }
    var keys = sets.map(function (sec) { return sec.getAttribute("data-set"); }); // "1", "2" … (GATE), "net-1", "bank-1" … (extra exams)
    function show(k, scroll) {
      if (keys.indexOf(k) < 0) k = keys[0];
      sets.forEach(function (sec) { sec.hidden = sec.getAttribute("data-set") !== k; });
      nav.forEach(function (a) {
        var on = a.getAttribute("data-set") === k;
        a.classList.toggle("current", on);
        if (on) a.setAttribute("aria-current", "true"); else a.removeAttribute("aria-current");
      });
      if (scroll) { var h = $("#set-" + k + "-h"); if (h) h.scrollIntoView({ block: "start" }); }
    }
    function fromHash(scroll) {
      var m = /^#set-([a-z0-9-]+)/.exec(location.hash), q = /^#q-(.+)/.exec(location.hash);
      if (m) return show(m[1], scroll);
      if (q) { var art = document.getElementById(decodeURIComponent(location.hash.slice(1))); if (art) { show(art.closest(".lvt-set").getAttribute("data-set")); art.scrollIntoView(); return; } }
      show(keys[0], false);
    }
    window.addEventListener("hashchange", function () { fromHash(true); });

    sets.forEach(function (sec) {
      var k = sec.getAttribute("data-set"), at = keys.indexOf(k), name = sec.getAttribute("data-name") || "Set " + k, arts = $$(".lvt-q", sec), result = $(".lvt-result", sec);
      arts.forEach(function (art) {
        var d = $(".lvt-ans", art);
        d.addEventListener("toggle", function () { if (d.open && !sec.classList.contains("lvt-done")) art.classList.add("lvt-peeked"); });
      });
      function question(art) {
        var q = JSON.parse(art.getAttribute("data-q"));
        q.id = art.getAttribute("data-id"); q.subject = s; q.topic = t; q.marks = +art.getAttribute("data-marks") || 1;
        if (art.hasAttribute("data-neg")) q.neg = +art.getAttribute("data-neg");
        return q;
      }
      function answerOf(art, q) {
        if (q.type === "NAT") { var v = $(".lvt-nat input", art).value.trim(); return v === "" ? null : v; }
        var picked = $$("input:checked", art).map(function (i) { return +i.value; });
        if (q.type === "MSQ") return picked.length ? picked : null;
        return picked.length ? picked[0] : null;
      }
      $(".lvt-submit", sec).addEventListener("click", function () {
        var qs = arts.map(question), ans = arts.map(function (a, i) { return answerOf(a, qs[i]); });
        var un = ans.filter(function (a, i) { return !C.isAnswered(qs[i], a); }).length;
        if (un && !confirm(un + " question(s) are not answered. Submit anyway?")) return;
        var r = C.score(qs, ans), lines = [];
        arts.forEach(function (art, i) {
          var q = qs[i], st = r.items[i].state, a = ans[i];
          art.classList.remove("lvt-right", "lvt-wrong", "lvt-skip");
          art.classList.add("lvt-" + st);
          $$("input", art).forEach(function (inp) { inp.disabled = true; });
          if (q.type !== "NAT") {
            var want = [].concat(q.answer);
            $$(".lvt-opts li", art).forEach(function (li, j) {
              li.classList.toggle("lvt-ok", want.indexOf(j) >= 0);
              li.classList.toggle("lvt-no", want.indexOf(j) < 0 && [].concat(a == null ? [] : a).indexOf(j) >= 0);
            });
          }
          var mark = $(".lvt-verdict", art) || art.insertBefore(document.createElement("p"), $(".lvt-ans", art));
          mark.className = "lvt-verdict lvt-v-" + st;
          mark.textContent = st === "right" ? "Correct" : st === "wrong" ? "Wrong — open the explanation below" : "Not answered";
          if (st !== "right") {
            var no = $(".lvt-qno", art).textContent;
            var yours = !C.isAnswered(q, a) ? "not answered" : "your answer " + (q.type === "NAT" ? a : [].concat(a).map(letter).join(", "));
            lines.push('<li><a href="#q-' + encodeURIComponent(q.id) + '">' + esc(no) + "</a> — " + esc(yours) +
              (art.classList.contains("lvt-peeked") ? " (answer seen)" : "") + "</li>");
          }
        });
        sec.classList.add("lvt-done");
        var peeked = arts.filter(function (a) { return a.classList.contains("lvt-peeked"); }).length;
        result.innerHTML = '<div class="lvt-score"><b>' + r.right + " / " + arts.length + "</b><span>correct</span></div>" +
          '<p>' + r.wrong + " wrong · " + r.skipped + " not answered" + (peeked ? " · answer seen before submitting on " + peeked : "") +
          ". " + (sec.getAttribute("data-marking") || "With GATE marking (−⅓ / −⅔ for a wrong MCQ)") + ": <b>" + r.total + " / " + r.max + "</b> marks.</p>" +
          (lines.length ? '<p class="lvt-wronghead">Check these:</p><ul class="lvt-wronglist">' + lines.join("") + "</ul>" : "<p>All correct — well done.</p>") +
          '<p class="lvt-next">' + (at < sets.length - 1 ? '<a class="button primary" href="#set-' + keys[at + 1] + '">Next: ' + esc(sets[at + 1].getAttribute("data-name") || "Set " + keys[at + 1]) + "</a> " : "") +
          '<a class="button" href="../stats.html">Your progress</a></p>';
        var att = { id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), key: "set:" + s + "/" + t + "/" + k,
          title: title + " — " + name, mode: "practice",
          started: sec.getAttribute("data-started") || new Date().toISOString(), finished: new Date().toISOString(),
          total: r.total, max: r.max, right: r.right, wrong: r.wrong, skipped: r.skipped, timeUsed: 0, peeked: peeked,
          items: r.items.map(function (it, i) { return { id: it.id, s: s, t: t, state: it.state, got: it.got, time: 0 }; }) };
        C.saveAttempt(att);
        markNav();
        result.focus && result.setAttribute("tabindex", "-1"); result.focus();
      });
      $(".lvt-reset", sec).addEventListener("click", function () {
        sec.classList.remove("lvt-done"); result.innerHTML = "";
        sec.setAttribute("data-started", new Date().toISOString());
        arts.forEach(function (art) {
          art.classList.remove("lvt-right", "lvt-wrong", "lvt-skip", "lvt-peeked");
          $$("input", art).forEach(function (inp) { inp.disabled = false; if (inp.type === "text") inp.value = ""; else inp.checked = false; });
          $$(".lvt-opts li", art).forEach(function (li) { li.classList.remove("lvt-ok", "lvt-no"); });
          var v = $(".lvt-verdict", art); if (v) v.remove();
          $(".lvt-ans", art).open = false;
        });
      });
      sec.setAttribute("data-started", new Date().toISOString());
    });
    markNav();
    fromHash(false);
  }

  /* ================= subject page ================= */
  function subjectPage() {
    $$("a[data-key]").forEach(function (a) {
      var b = best(a.getAttribute("data-key"));
      if (b) { a.classList.add("done"); a.insertAdjacentHTML("beforeend", ' <span class="lvp-setpct">' + b.right + "/" + b.items.length + "</span>"); }
    });
  }

  /* ================= stats page ================= */
  function statsPage(host) {
    fetch("topics.json").then(function (r) { return r.json(); }).then(function (data) {
      var qs = C.get("questions", {}), att = C.get("attempts", []);
      var seen = {}; Object.keys(qs).forEach(function (id) { var x = qs[id]; (seen[x.s + "/" + x.t] = seen[x.s + "/" + x.t] || []).push(x); });
      var tot = 0, solved = 0, right = 0, tTot = 0, tCov = 0, rows = "", rest = "";
      data.subjects.forEach(function (sub) {
        var n = 0, sv = 0, rt = 0, cov = 0, left = [];
        sub.topics.forEach(function (tp) {
          var list = seen[sub.id + "/" + tp.topic] || [];
          var all = tp.count + (tp.extra || []).reduce(function (a, x) { return a + x.count; }, 0);
          n += all; sv += Math.min(list.length, all);
          rt += list.filter(function (x) { return x.last === "right"; }).length;
          if (list.length) cov++; else left.push('<a href="' + sub.id + "/" + tp.topic + '.html">' + esc(tp.title) + "</a>");
        });
        tot += n; solved += sv; right += rt; tTot += sub.topics.length; tCov += cov;
        rows += "<tr><td><a href=\"" + sub.id + "/index.html\">" + esc(sub.title) + "</a></td><td>" + sv + " / " + n +
          '<span class="lvt-bar" aria-hidden="true"><i style="width:' + pct(sv, n) + '%"></i></span></td><td>' + (n - sv) + "</td><td>" + cov + " / " + sub.topics.length +
          "</td><td>" + (sv ? pct(rt, sv) + "%" : "–") + "</td></tr>";
        if (left.length) rest += "<details class=\"lvp-subject\"><summary><span>" + esc(sub.title) + '</span><span class="lvp-muted">' + left.length +
          " topics not started</span></summary><p class=\"lvt-left\">" + left.join(" · ") + "</p></details>";
      });
      host.innerHTML =
        '<div class="lvp-stats">' +
        st(solved, "questions solved") + st(tot - solved, "questions left") + st(tCov + " / " + tTot, "topics started") +
        st(tTot - tCov, "topics remaining") + st(solved ? pct(right, solved) + "%" : "–", "right on last try") + st(att.length, "sets and tests taken") + "</div>" +
        "<h2>By subject</h2><div class=\"lvp-scroll\"><table class=\"lvp-table\"><thead><tr><th>Subject</th><th>Solved</th><th>Left</th><th>Topics started</th><th>Accuracy</th></tr></thead><tbody>" +
        rows + "</tbody></table></div>" +
        "<h2>Topics you have not started</h2>" + (rest || "<p>None — every topic has been started.</p>") +
        '<p class="lvp-muted">Saved only in this browser. <a href="history.html">History, export and import</a>.</p>';
    }).catch(function (e) { host.innerHTML = '<p class="lvp-err">Could not load the topic list (' + esc(e.message) + ").</p>"; });
    function st(v, l) { return '<div class="lvp-stat"><b>' + v + "</b><span>" + l + "</span></div>"; }
  }

  function init() {
    if (!C) return;
    var b = document.body;
    if (b.hasAttribute("data-lvt-t")) topicPage(b);
    else if (b.hasAttribute("data-lvt-subject")) subjectPage();
    var sh = document.getElementById("lvt-stats");
    if (sh) statsPage(sh);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();
