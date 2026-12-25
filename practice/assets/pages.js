/* Home, subject, topic, mock tests and progress pages. The HTML is complete without this file (made by
   tools/build_topic_pages.py, so search engines and no-JS visitors get every link and question); this adds the student's
   own state: what is done, what is next, streak, goal, chosen exam. Page: <body data-lvp-page="…">. */
(function () {
  "use strict";
  var C = window.LVPCore, U = window.LV, $ = U.$, $$ = U.$$, esc = U.esc;

  function setKey(s, t, k) { return "set:" + s + "/" + t + "/" + k; }
  function setState(key, best) { return best[key] ? "full" : C.resumeOf(key) || C.resumeOf(key + ":timed") ? "part" : ""; }
  function newId() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }
  /* has(exam) says whether this page shows anything for it. If not for the student's exam, the first exam that has something
     is shown, without changing the student's choice. */
  function exams(changed, has) {
    var box = $(".exams"); if (!box) return;
    var radios = $$("input", box), mine = C.profile().exam;
    function usable(i) { return !has || has(i.value); }
    var on = radios.filter(function (i) { return i.value === mine && usable(i); })[0] || radios.filter(usable)[0] || radios[0];
    radios.forEach(function (i) {
      i.checked = i === on;
      i.addEventListener("change", function () { C.saveProfile({ exam: i.value }); changed(i.value); });
    });
    if (on) changed(on.value);
  }

  /* =============== home =============== */
  function home() {
    var data = null;
    today();
    U.catalog().then(function (cat) {
      data = cat;
      if (C.get("attempts", []).length || C.openResumes().length) now(cat);
      else starter();
      exams(sheet);
    }).catch(function () { starter(); });

    function sheet(exam) {
      var best = U.bests(), html = "";
      data.list.forEach(function (s) {
        var tops = s.topics.filter(function (t) { return U.setNames(t, exam).length; });
        if (!tops.length) return;
        var sets = 0, done = 0, n = 0;
        var marks = tops.map(function (t) {
          var names = U.setNames(t, exam), d = 0, open = false;
          names.forEach(function (k) { var st = setState(setKey(s.id, t.topic, k), best); if (st === "full") d++; if (st === "part") open = true; });
          sets += names.length; done += d; n += U.questionCount(t, exam);
          return d === names.length ? "full" : d || open ? "part" : "";
        });
        html += '<li><a class="sheet-row" href="' + U.BASE + s.id + '/index.html"><span class="name">' + esc(s.title) + "</span>" + U.strip(marks) +
          '<span class="count num">' + (done ? done + " of " + U.many(sets, "set") : U.many(n, "question")) + "</span></a></li>";
      });
      $("#sheet").innerHTML = html;
    }

    function now(cat) {
      var box = $("#now"), open = C.openResumes(), r = open[0], html;
      if (r) {
        var states = r.states || r.answers.map(function (a) { return a == null ? null : "full"; }), n = states.filter(Boolean).length;
        html = "<h1>" + esc(r.title) + '</h1><div class="now-set">' + U.strip(states.map(function (x) { return x || ""; }), states.length > 20 ? "many" : "") + '<p class="num">' + n + " of " + states.length + " answered" + (r.exam ? ", " + U.time(r.left) + " left on the clock" : "") + "</p></div>" +
          '<div class="row"><a class="btn btn-ink btn-big" href="' + U.BASE + "test.html" + esc(r.url) + '">Continue</a></div>' +
          (open.length > 1 ? '<p class="muted" style="margin-top:22px">Also unfinished: ' + open.slice(1, 4).map(function (x) { return '<a href="' + U.BASE + "test.html" + esc(x.url) + '">' + esc(x.title) + "</a>"; }).join(", ") + "</p>" : "");
      } else {
        var x = suggest(cat); if (!x) return starter();
        html = "<h1>" + esc(x.title) + '</h1><p class="lede">' + esc(U.subjectTitle(x.s)) + ", " + esc(U.setLabel(x.k).replace(/^Set/, "set")) + ". " + x.why + '</p><div class="now-set">' + U.strip(new Array(10).fill("")) + "</div>" +
          '<div class="row"><a class="btn btn-ink btn-big" href="' + U.setUrl(x.s, x.t, x.k) + '">Start this set</a><a class="btn btn-quiet btn-big" href="' + U.BASE + x.s + "/" + x.t + '.html">See the topic</a></div>';
      }
      box.innerHTML = html;
    }
    /* next set: same topic as last time, then the same subject, then the first subject with something left */
    function suggest(cat) {
      var exam = C.profile().exam, best = U.bests(), last = null;
      C.get("attempts", []).forEach(function (a) {
        var m = /^set:([^/]+)\/([^/]+)\//.exec(a.key);
        if (m) last = { s: m[1], t: m[2] };
        else if (a.key === "first" && a.items[0]) last = a.items[0]; // the question on the home page
      });
      function firstLeft(s, t) { var k = U.setNames(t, exam).filter(function (k) { return !best[setKey(s, t.topic, k)]; })[0]; return k ? { s: s, t: t.topic, k: k, title: t.title } : null; }
      var lastTopic = last && cat.tops[last.s + "/" + last.t], x = lastTopic && firstLeft(last.s, lastTopic);
      if (x) { x.why = "More from the topic you did last."; return x; }
      var order = cat.list.slice().sort(function (a, b) { return (last && b.id === last.s ? 1 : 0) - (last && a.id === last.s ? 1 : 0); });
      for (var i = 0; i < order.length; i++) for (var j = 0; j < order[i].topics.length; j++) {
        x = firstLeft(order[i].id, order[i].topics[j]);
        if (x) { x.why = last && order[i].id === last.s ? "The next topic in this subject." : "A new subject to start."; return x; }
      }
      return null;
    }

    /* first visit: one real question, answered on the spot; it already counts for the streak */
    function starter() {
      var src = $("#starter-data"); if (!src) return;
      var q = JSON.parse(src.textContent), box = $("#starter"), val = null, t0 = Date.now(), btn = $("#starter-go");
      $("#starter-ans").innerHTML = U.answerHTML(q, { name: "first" });
      btn.hidden = false; btn.disabled = true;
      U.watchAnswer(q, $("#starter-ans"), function (v) { val = v; btn.disabled = v == null; });
      btn.addEventListener("click", function () {
        if (val == null) return;
        var ok = C.isCorrect(q, val), r = C.score([q], [val]), sec = Math.min(600, Math.round((Date.now() - t0) / 1000)), it = r.items[0];
        C.saveAttempt({ id: newId(), key: "first", title: "First question", mode: "practice", started: new Date(t0).toISOString(), finished: new Date().toISOString(),
          total: r.total, max: r.max, right: r.right, wrong: r.wrong, skipped: 0, timeUsed: sec, items: [{ id: q.id, s: q.subject, t: q.topic, state: it.state, got: it.got, time: sec, a: val }] });
        $("#starter-ans").innerHTML = U.answerHTML(q, { name: "first", value: val, result: true });
        btn.remove();
        box.insertAdjacentHTML("beforeend", U.explainHTML(q) + '<p class="verdict" style="margin:28px 0 16px"><span class="hl">' + (ok ? "Right. Day 1 of your streak." : "That is one you will not miss again. Day 1 of your streak.") + '</span></p><div class="row"><a class="btn btn-ink btn-big" href="' + U.setUrl(q.subject, q.topic, "1") + '">Do 10 more like this</a><a class="btn btn-quiet btn-big" href="#syllabus">Choose a topic</a></div>');
        today();
      });
    }
  }

  function today() {
    var box = $("#today"); if (!box) return;
    var p = C.profile(), c = C.today(), n = c[C.dayKey(Date.now())] || 0, days = "", d = new Date(), wrong = C.wrongIds().length, marks = C.bookmarks().length, sizes = [5, 10, 20, 30, 50], dots = [], i;
    if (sizes.indexOf(p.goal) < 0) sizes = sizes.concat(p.goal).sort(function (a, b) { return a - b; });
    d.setHours(12, 0, 0, 0); d.setDate(d.getDate() - 6);
    for (i = 0; i < 7; i++) {
      var k = c[C.dayKey(d)] || 0;
      days += '<div class="' + (i === 6 ? "is-today" : "") + '">' + U.bub(k >= p.goal ? "full" : k ? "part" : "") + d.toLocaleDateString("en", { weekday: "short" }) + '<span class="sr">, ' + U.many(k, "question") + "</span></div>";
      d.setDate(d.getDate() + 1);
    }
    for (i = 0; i < p.goal; i++) dots.push(i < n ? "full" : "");
    box.innerHTML = "<div><h2>" + (n >= p.goal ? '<span class="hl">Goal done for today</span>' : "Today’s goal") + "</h2>" + (p.goal <= 30 ? U.strip(dots) : "") +
      '<p class="goalline num">' + n + ' of <label class="goalpick"><span class="sr">Questions a day</span><select id="goal">' + sizes.map(function (g) { return "<option" + (g === p.goal ? " selected" : "") + ">" + g + "</option>"; }).join("") + "</select></label> questions</p></div>" +
      '<div><h2>Last 7 days</h2><div class="week">' + days + "</div></div>" +
      (wrong || marks ? '<ul class="linklist">' + (wrong ? '<li><a href="' + U.BASE + 'test.html?mode=wrong"><b>Fix ' + U.many(wrong, "mistake") + "</b></a></li>" : "") + (marks ? '<li><a href="' + U.BASE + 'test.html?mode=bookmarks">' + U.many(marks, "bookmarked question") + "</a></li>" : "") + "</ul>" : "");
    $("#goal").addEventListener("change", function () { C.saveProfile({ goal: +this.value }); today(); $("#goal").focus(); });
  }

  /* =============== subject =============== */
  function subject() {
    var best = U.bests();
    $$(".setlink").forEach(function (a) {
      var key = a.getAttribute("data-key"), st = setState(key, best), b = best[key];
      if (st) a.classList.add(st);
      if (b) a.title = "Best: " + b.right + " of " + b.items.length;
    });
    exams(function (exam) {
      var none = true;
      $$(".sheet > li").forEach(function (li) {
        var on = 0;
        $$(".setlink", li).forEach(function (a) { a.hidden = a.getAttribute("data-exam") !== exam; if (!a.hidden) on++; });
        li.hidden = !on; if (on) none = false;
        $$("[data-n]", li).forEach(function (x) { x.hidden = x.getAttribute("data-n") !== exam; });
      });
      if ($("#none")) $("#none").hidden = !none;
      if ($("#subject-test")) $("#subject-test").hidden = exam !== "gate"; // the random subject test is made of GATE questions
    }, function (exam) { return !!$('.setlink[data-exam="' + exam + '"]'); });
  }

  /* =============== topic =============== */
  function topic() {
    var s = document.body.getAttribute("data-s"), t = document.body.getAttribute("data-t"), qs = C.get("questions", {}), best = U.bests();
    var mine = $('.setgroup[data-exam="' + C.profile().exam + '"]'), first = $(".setgroup"), timed = null;
    if (mine && mine !== first) { first.parentNode.insertBefore(mine, first); first = mine; }
    if (first) {
      first.insertAdjacentHTML("beforebegin", '<div class="exams"><label><input type="checkbox" id="timed" /> Timed, with answers only at the end</label></div>');
      timed = $("#timed"); timed.addEventListener("change", draw);
      draw();
    }
    function draw() {
      var on = timed.checked, rows = $$(".sheet-set").map(function (row) {
        var k = row.getAttribute("data-set"), key = setKey(s, t, k);
        return { el: row, k: k, best: best[key], open: C.resumeOf(key + (on ? ":timed" : "")), ids: $$("#set-" + k + " [data-id]").map(function (a) { return a.getAttribute("data-id"); }) };
      });
      var next = rows.filter(function (r) { return r.open; })[0] || rows.filter(function (r) { return !r.best; })[0]; // the one solid button
      rows.forEach(function (r) {
        var states = r.open && (r.open.states || r.open.answers.map(function (a) { return a == null ? "" : "full"; })), btn = $(".btn", r.el);
        $(".strip", r.el).innerHTML = r.ids.map(function (id, i) { return U.bub(states ? states[i] || "" : qs[id] ? qs[id].last : ""); }).join("");
        $(".count", r.el).textContent = r.open && on ? U.time(r.open.left) + " left" : states ? states.filter(function (x) { return !x; }).length + " to go" : r.best ? "Best " + r.best.right + " / " + r.best.items.length : U.many(r.ids.length, "question");
        btn.textContent = r.open ? "Continue" : r.best ? "Do again" : "Start";
        btn.href = U.setUrl(s, t, r.k) + (on ? "&style=exam" : "");
        btn.classList.toggle("btn-ink", r === next); btn.classList.toggle("btn-quiet", r !== next);
        btn.setAttribute("aria-label", btn.textContent + ", " + U.setLabel(r.k) + (on ? ", timed" : ""));
      });
    }
    function openReader() { // links to one question (#q-…) or one set (#set-…) open the reading list
      if (!/^#(q|set)-/.test(location.hash)) return;
      var x = document.getElementById(decodeURIComponent(location.hash.slice(1)));
      if (x) { $(".reader details").open = true; x.scrollIntoView(); }
    }
    openReader(); window.addEventListener("hashchange", openReader);
  }

  /* =============== mock tests =============== */
  function tests() {
    var best = {};
    C.get("attempts", []).forEach(function (a) { if (!best[a.key] || a.total > best[a.key].total) best[a.key] = a; });
    $$(".mocks a").forEach(function (a) {
      var k = a.getAttribute("data-key"), b = best[k], r = C.resumeOf(k), small = $("small", a);
      if (b) { $(".dial", a).style.setProperty("--v", Math.max(0, U.pct(b.total, b.max))); small.textContent = "Best " + U.num(b.total); }
      if (r) small.textContent = U.time(r.left) + " left";
    });
    $("#test-form").addEventListener("submit", function (e) {
      e.preventDefault();
      location.href = U.BASE + "test.html?mode=subject&s=" + $("#test-s").value + "&count=" + $("#test-n").value;
    });
  }

  /* =============== progress =============== */
  /* last result of every question that was really tried. "I don't know" in practice counts as not right; a question left open
     in a timed test says nothing about the topic, so it is left out. */
  function tried(attempts) {
    var out = {}, seen = {}, all = C.get("questions", {});
    attempts.forEach(function (a) { a.items.forEach(function (i) { seen[i.id] = 1; if (i.state !== "skip" || a.mode === "practice") out[i.id] = { s: i.s, t: i.t, last: i.state }; }); });
    Object.keys(all).forEach(function (id) { if (!seen[id] && all[id].last !== "skip") out[id] = all[id]; }); // from an old export
    return out;
  }
  function progress() {
    var at = C.get("attempts", []), qs = tried(at), ids = Object.keys(qs), counts = C.today(), total = 0;
    var right = ids.filter(function (k) { return qs[k].last === "right"; }).length;
    Object.keys(counts).forEach(function (k) { total += counts[k]; });
    $("#facts").innerHTML = "<div><dt>different questions tried</dt><dd>" + ids.length + "</dd></div><div><dt>right on the last try</dt><dd>" + (ids.length ? U.pct(right, ids.length) + "%" : "–") + "</dd></div><div><dt>answers in total</dt><dd>" + total + "</dd></div><div><dt>day streak</dt><dd>" + C.streak(counts) + "</dd></div>";
    calendar(counts);
    dataTools();
    if (!at.length) {
      $("#mine").innerHTML = '<section class="sec"><h2>Nothing to measure yet</h2><p class="muted" style="margin:10px 0 22px">Finish one set of 10 and this page will show your weakest topics, time per question and every score.</p><a class="btn btn-ink" href="' + U.BASE + 'index.html">Start a set</a></section>';
      return;
    }
    U.catalog().then(function (cat) {
      var by = {}, sub = {};
      ids.forEach(function (id) {
        var x = qs[id], k = x.s + "/" + x.t, a = by[k] || (by[k] = { s: x.s, t: x.t, n: 0, r: 0 }), b = sub[x.s] || (sub[x.s] = { n: 0, r: 0, time: 0, timed: 0 });
        a.n++; b.n++; if (x.last === "right") { a.r++; b.r++; }
      });
      at.forEach(function (a) { a.items.forEach(function (i) { if (i.time > 0 && i.state !== "skip" && sub[i.s]) { sub[i.s].time += i.time; sub[i.s].timed++; } }); });
      var weak = Object.keys(by).map(function (k) { return by[k]; }).filter(function (x) { return x.n >= 4 && x.r / x.n < .8; }).sort(function (a, b) { return a.r / a.n - b.r / b.n || b.n - a.n; }).slice(0, 5);
      $("#weak").innerHTML = weak.length ? '<ul class="weak">' + weak.map(function (x) { return "<li><span><b>" + esc(U.topicTitle(x.s, x.t)) + '</b> <span class="muted">' + esc(U.subjectTitle(x.s)) + ", " + x.r + " of " + x.n + ' right</span></span><a class="btn btn-quiet" href="' + U.BASE + x.s + "/" + x.t + '.html">Practise</a></li>'; }).join("") + "</ul>"
        : '<p class="muted">No weak topic so far. A topic shows here once you have tried 4 of its questions and fewer than 80% are right.</p>';
      $("#subjects").innerHTML = '<div class="scroll"><table class="table num"><thead><tr><th>Subject</th><th class="r">Tried</th><th class="r">Right</th><th class="r">Time per question</th></tr></thead><tbody>' +
        cat.list.filter(function (s) { return sub[s.id]; }).map(function (s) {
          var b = sub[s.id], n = s.topics.reduce(function (a, t) { return a + t.count + (t.extra || []).reduce(function (c, x) { return c + x.count; }, 0); }, 0);
          return '<tr><td><a href="' + U.BASE + s.id + '/index.html">' + esc(s.title) + '</a></td><td class="r">' + b.n + " of " + n + '</td><td class="r"><b>' + U.pct(b.r, b.n) + '%</b></td><td class="r">' + (b.timed ? U.time(b.time / b.timed) : "–") + "</td></tr>";
        }).join("") + "</tbody></table></div>";
    }).catch(function (e) { $("#weak").innerHTML = '<p class="err">' + esc(e.message) + "</p>"; });
    var shown = 20, list = at.slice().reverse();
    (function rows() {
      $("#history").innerHTML = '<div class="scroll"><table class="table num"><thead><tr><th>Set or test</th><th>When</th><th class="r">Right</th><th class="r">Marks</th><th class="r">Time</th></tr></thead><tbody>' + list.slice(0, shown).map(function (a) {
        return '<tr><td><a href="' + U.BASE + "test.html?mode=review&id=" + encodeURIComponent(a.id) + '">' + esc(a.title) + "</a></td><td>" + esc(new Date(a.finished).toLocaleString([], { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" })) + '</td><td class="r">' + a.right + " / " + a.items.length + '</td><td class="r">' + U.num(a.total) + " / " + U.num(a.max) + '</td><td class="r">' + (a.timeUsed ? U.time(a.timeUsed) : "–") + "</td></tr>";
      }).join("") + "</tbody></table></div>" + (list.length > shown ? '<button type="button" class="btn btn-quiet" style="margin-top:18px" id="more">Show older</button>' : "");
      if ($("#more")) $("#more").addEventListener("click", function () { shown += 50; rows(); });
    })();
  }
  function calendar(counts) {
    var goal = C.profile().goal, weeks = window.innerWidth < 720 ? 13 : 26, d = new Date(), html = "", end = C.dayKey(d), active = 0;
    d.setHours(12, 0, 0, 0);
    d.setDate(d.getDate() - ((d.getDay() + 6) % 7) - 7 * (weeks - 1)); // start on a Monday
    for (var i = 0; i < weeks * 7; i++) {
      var k = C.dayKey(d), n = counts[k] || 0;
      if (n) active++;
      html += '<i class="bub ' + (k > end ? "void" : n >= goal ? "l3" : n >= goal / 2 ? "l2" : n ? "l1" : "") + '" title="' + d.toLocaleDateString("en", { day: "numeric", month: "short" }) + ": " + U.many(n, "question") + '"></i>';
      d.setDate(d.getDate() + 1);
    }
    var box = $("#cal"); box.innerHTML = html; box.scrollLeft = box.scrollWidth;
    box.setAttribute("aria-label", U.many(active, "day") + " with practice in the last " + weeks + " weeks.");
  }
  function dataTools() {
    $("#export").addEventListener("click", function () {
      var a = document.createElement("a");
      a.href = URL.createObjectURL(new Blob([JSON.stringify(C.exportAll(), null, 1)], { type: "application/json" })); a.download = "learnvisually-practice-" + new Date().toISOString().slice(0, 10) + ".json";
      document.body.appendChild(a); a.click(); a.remove();
    });
    $("#import").addEventListener("change", function (e) {
      var f = e.target.files[0]; if (!f) return;
      f.text().then(function (txt) { return C.importAll(JSON.parse(txt)); }).then(function () { location.reload(); }, function (err) { $("#data-note").textContent = "This file could not be read: " + err.message + "."; e.target.value = ""; });
    });
    $("#clear").addEventListener("click", function () {
      U.ask("Delete all your progress?", "<p>Every score, answer, bookmark and unfinished set is deleted from this browser" + (C.get("sync", null) ? " and from your account" : "") + ". This cannot be undone. Export first if you want a copy.</p>", [["Delete everything", 1, "btn-danger"], ["Keep it", 0]])
        .then(function (v) { if (v) { C.clearAll(); location.reload(); } });
    });
  }

  function init() { ({ home: home, subject: subject, topic: topic, tests: tests, progress: progress }[document.body.getAttribute("data-lvp-page")] || function () {})(); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();
