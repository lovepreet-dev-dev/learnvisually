/* test.html: solving questions. Two ways to solve:
     practice  all questions on one page or one by one; each can be checked at once, Submit gives the score (sets, mistakes, bookmarks)
     exam      timed, nothing shown until the end, with the question palette of the real GATE screen (mocks, subject tests,
               and any set with &style=exam)
   URL: ?mode=set&s=&t=&n=  |  subject&s=&count=  |  mock&m=  |  wrong  |  fix&id=  |  bookmarks  |  review&id=<attempt id>
   Every answer is kept at once (LVPCore.saveResume), so a closed tab loses nothing. */
(function () {
  "use strict";
  var C = window.LVPCore, U = window.LV, $ = U.$, $$ = U.$$, esc = U.esc, host;
  var P = new URLSearchParams(location.search), HOME = U.BASE + "index.html";
  var still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function refsOf(qs) { return qs.map(function (q) { return { id: q.id, s: q.subject, t: q.topic }; }); }
  function sum(l) { return l.reduce(function (a, b) { return a + b; }, 0); }
  function fill(n, v) { var a = []; while (a.length < n) a.push(v); return a; }
  function newId() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }
  function buzz(ms) { if (!still && navigator.vibrate && (!navigator.userActivation || navigator.userActivation.hasBeenActive)) navigator.vibrate(ms); }

  /* ---------- what to solve ---------- */
  function job() {
    var mode = P.get("mode") || "set", s = P.get("s"), t = P.get("t"), exam = P.get("style") === "exam";
    if (mode === "set") {
      var k = P.get("n") || "1", key = "set:" + s + "/" + t + "/" + k, m = /^([a-z]+)-(\d+)$/.exec(k);
      return (m ? U.loadExtra(s, t) : U.loadTopic(s, t)).then(function (list) {
        var sets = m ? C.orderedSets(list.filter(function (q) { return q.group === m[1]; })) : C.topicSets(list, 10), qs = sets[(m ? +m[2] : +k) - 1] || [];
        var next = sets.length > (m ? +m[2] : +k) ? (m ? m[1] + "-" : "") + ((m ? +m[2] : +k) + 1) : "";
        return { key: key + (exam ? ":timed" : ""), saveKey: key, title: U.topicTitle(s, t) + ", " + U.setLabel(k), questions: qs, exam: exam, minutes: Math.max(10, qs.length * 3),
          back: U.BASE + s + "/" + t + ".html", next: next ? { url: U.setUrl(s, t, next) + (exam ? "&style=exam" : ""), name: U.setLabel(next) } : null };
      });
    }
    if (mode === "subject") {
      var seed = P.get("seed"), count = Math.min(65, Math.max(5, +P.get("count") || 20));
      if (!seed) { seed = Date.now().toString(36); P.set("seed", seed); history.replaceState(null, "", "?" + P); }
      return U.catalog().then(function (cat) {
        return Promise.all(((cat.subs[s] || {}).topics || []).filter(function (x) { return x.count; }).map(function (x) { return U.loadTopic(s, x.topic); }));
      }).then(U.flat).then(function (list) {
        list.sort(function (a, b) { return a.id < b.id ? -1 : 1; });
        var qs = C.shuffle(list, C.rng(seed)).slice(0, count);
        return { key: "subject:" + s + ":" + seed, saveKey: "subject:" + s, title: U.subjectTitle(s) + " test", questions: qs, exam: true, minutes: Math.max(10, qs.length * 3), back: U.BASE + "mock.html" };
      });
    }
    if (mode === "fix") { // the questions missed in one attempt
      var from = C.get("attempts", []).filter(function (a) { return a.id === P.get("id"); })[0];
      return U.loadRefs(from ? from.items.filter(function (x) { return x.state !== "right"; }) : []).then(function (qs) {
        return { key: "fix:" + P.get("id"), saveKey: "wrong", title: "Fix your mistakes", questions: qs, back: HOME, empty: "These questions are not saved in this browser." };
      });
    }
    if (mode === "wrong" || mode === "bookmarks") {
      var refs = mode === "wrong" ? C.wrongIds() : C.bookmarks(), all = refs.length;
      if (mode === "wrong") refs = refs.slice(0, 10);
      return U.loadRefs(refs).then(function (qs) {
        return { key: mode, title: mode === "wrong" ? "Fix your mistakes" + (all > 10 ? ", 10 of " + all : "") : "Bookmarked questions", questions: qs, back: HOME,
          empty: mode === "wrong" ? "No mistakes to fix right now." : "You have not bookmarked any question yet. Use the bookmark button while solving." };
      });
    }
    if (mode === "mock") {
      var n = +P.get("m") || 1;
      return U.getJSON("data/mocks.json").then(function (f) {
        var mk = f.mocks.filter(function (x) { return x.n === n; })[0];
        if (!mk) throw new Error("There is no mock " + n + ".");
        return U.loadRefs(mk.ids).then(function (qs) {
          if (qs.length !== mk.ids.length) throw new Error("Some questions of this mock could not be loaded.");
          return { key: "mock:" + n, title: "GATE CSE mock " + n, questions: qs, exam: true, minutes: 180, mock: true, back: U.BASE + "mock.html" };
        });
      });
    }
    return Promise.reject(new Error("This link does not name a set or a test."));
  }

  function start() {
    host = $("#run");
    U.moved.then(U.catalog).then(function () { // progress coming over from the main site has to be here first
      if (P.get("mode") === "review") return review(P.get("id"));
      return job().then(function (cfg) {
        cfg.saveKey = cfg.saveKey || cfg.key; cfg.url = "?" + P;
        var saved = C.resumeOf(cfg.key);
        document.title = cfg.title + " | Learn Visually";
        if (saved && saved.refs) { // the saved questions win: "mistakes" may have changed since
          return U.loadRefs(saved.refs).then(function (qs) {
            if (qs.length === saved.refs.length) cfg.questions = qs; else { saved = null; C.endResume(cfg.key); }
            go(cfg, saved);
          });
        }
        go(cfg, null);
      });
    }).catch(function (e) { message("This did not load", e.message.replace(/\.$/, "") + ". Check your connection and try again."); });
  }
  function go(cfg, saved) {
    if (!cfg.questions.length) return message("Nothing here yet", cfg.empty || "This set has no questions.");
    if (cfg.exam) intro(cfg, saved); else practice(cfg, saved);
  }
  function message(title, text) {
    host.innerHTML = '<div class="intro"><h1>' + esc(title) + '</h1><p class="lede" style="margin:16px 0 28px">' + esc(text) + '</p><div class="row"><a class="btn btn-ink" href="' + HOME + '">Go to practice</a><button type="button" class="btn btn-quiet" id="again">Try again</button></div></div>';
    $("#again").addEventListener("click", function () { location.reload(); });
  }

  function save(cfg, qs, st, r, extra) {
    var a = { id: newId(), key: cfg.saveKey, title: cfg.title, mode: cfg.exam ? "exam" : "practice", started: st.started, finished: new Date().toISOString(),
      total: r.total, max: r.max, right: r.right, wrong: r.wrong, skipped: r.skipped, timeUsed: Math.round(sum(st.times)),
      items: r.items.map(function (it, i) {
        var x = { id: it.id, s: qs[i].subject, t: qs[i].topic, state: it.state, got: it.got, time: Math.round(st.times[i]) };
        if (st.answers[i] != null) x.a = st.answers[i];
        if (st.days && st.days[i] && st.days[i] !== C.dayKey(Date.now())) x.d = st.days[i]; // answered on an earlier day
        return x;
      }) };
    Object.keys(extra || {}).forEach(function (k) { a[k] = extra[k]; });
    var stored = C.saveAttempt(a);
    if (stored) C.endResume(cfg.key); // storage full: the unfinished set stays, so nothing is lost
    a.unsaved = !stored;
    return a;
  }

  /* the same set open in two tabs: the one used last wins, the other one stops before it can overwrite newer answers */
  function onlyHere(cfg, st, stop) {
    st.run = newId();
    window.addEventListener("storage", function (e) {
      if (e.key !== "lv-practice-resume") return;
      var m = C.resumeAll()[cfg.key];
      if (m && (m.done || (m.run && m.run !== st.run)) && stop()) message("This is open in another tab", "Continue there, or press Try again to go on here with the newest answers.");
    });
  }

  /* =============== practice: all questions on one page, or one by one ===============
     Both views draw the same state, so a student can switch in the middle. answers[i] is what is picked; states[i] is set once
     the question was checked ("right" / "wrong"; "skip" only in sets begun before the end of 2026) and then locks it.
     Checking is optional: Submit scores everything that is picked. */
  function practice(cfg, saved) {
    var qs = cfg.questions, N = qs.length, run = 0, last = Date.now(), before = C.today(), over = false, watcher = null;
    var view = C.get("view", "list") === "one" ? "one" : "list";
    var st = saved || { key: cfg.key, title: cfg.title, url: cfg.url, refs: refsOf(qs), answers: fill(N, null), states: fill(N, null), times: fill(N, 0), started: new Date().toISOString() };
    var at = 0;
    if (saved) { // back to the question that was open, or the next one without an answer if that one is done
      at = st.cur >= 0 && st.cur < N ? st.cur : 0;
      if (st.states[at]) { var rest = open(), after = rest.filter(function (i) { return i > at; }); at = after.length ? after[0] : rest.length ? rest[0] : N - 1; }
    }
    host.innerHTML = '<div class="solve"><div class="solve-top"><div class="wrap"><button type="button" class="iconbtn" id="leave" aria-label="Save and leave">' + U.ICON.close + '</button><nav id="prog" aria-label="Questions"></nav><button type="button" class="iconbtn" id="calcbtn" aria-label="Calculator" aria-expanded="false">' + U.ICON.calc + "</button></div></div>" +
      '<div class="solve-body"><div class="solve-head"><h1>' + esc(cfg.title) + "</h1>" + (N > 1 ? '<div class="seg" id="view" role="group" aria-label="How to solve"><button type="button" data-v="list">All questions</button><button type="button" data-v="one">One by one</button></div>' : "") + '</div><div id="q"></div></div><div class="dock" id="dock"><div class="wrap"><div id="say" role="status"></div><div class="row" id="acts"></div></div></div></div>';
    calculator($("#calcbtn"));
    $("#leave").addEventListener("click", function () { track(); keep(); if (C.onChange) C.onChange(); location.href = cfg.back; });

    $("#prog").addEventListener("click", function (e) { var i = e.target.getAttribute("data-i"); if (i != null) goTo(+i); });
    if ($("#view")) $("#view").addEventListener("click", function (e) { var v = e.target.getAttribute("data-v"); if (v && v !== view) { track(); keep(); view = v; C.put("view", v); draw(); } });
    document.addEventListener("visibilitychange", function () { if (document.hidden) { track(); keep(); } else last = Date.now(); });
    window.addEventListener("pagehide", keep);
    document.addEventListener("keydown", keys);
    onlyHere(cfg, st, function () { if (over) return false; over = true; if (watcher) watcher.disconnect(); document.removeEventListener("keydown", keys); return true; });

    function open() { return qs.map(function (q, i) { return i; }).filter(function (i) { return st.answers[i] == null && !st.states[i]; }); }
    function track() { if (!over && !st.states[at]) st.times[at] += Math.min((Date.now() - last) / 1000, 600); last = Date.now(); }
    function keep() { if (over) return; st.cur = at; if (st.answers.some(function (a) { return a != null; }) || st.states.some(Boolean)) C.saveResume(cfg.key, st); }
    function progress() {
      $("#prog").innerHTML = '<span class="strip' + (N > 14 ? " many" : "") + '">' + qs.map(function (q, i) {
        var s = st.states[i], picked = st.answers[i] != null;
        return '<button type="button" class="bub ' + (s || (picked ? "full" : "")) + (i === at ? " cur" : "") + '" data-i="' + i + '" aria-label="Question ' + (i + 1) + ", " + ({ right: "correct", wrong: "wrong", skip: "not answered" }[s] || (picked ? "answered" : "not answered yet")) + '"' + (i === at ? ' aria-current="true"' : "") + "></button>";
      }).join("") + "</span>";
    }
    function meta(i) { var q = qs[i]; return '<div class="q-meta"><b tabindex="-1">Question ' + (i + 1) + "</b><span>" + esc(q.label) + "</span><span>" + U.marks(q) + '</span><span class="q-star">' + U.starButton(q) + "</span></div>"; }
    function verdict(i) {
      var s = st.states[i], right = " The right answer is " + esc(U.correctText(qs[i])) + ".";
      return s === "right" ? "Correct" : s === "wrong" ? "Wrong." + right : "Not answered." + right;
    }
    function draw() {
      if (watcher) { watcher.disconnect(); watcher = null; }
      $$("#view button").forEach(function (b) { b.setAttribute("aria-pressed", String(b.getAttribute("data-v") === view)); });
      $("#dock").hidden = view === "list";
      if (view === "list") drawList(); else drawOne(at);
    }
    function goTo(i) {
      if (view === "one" && !over) { track(); drawOne(i); keep(); return; }
      var li = $("#lq-" + i); if (li) li.scrollIntoView({ behavior: still ? "auto" : "smooth" });
    }
    function watch(i, root, after) { U.watchAnswer(qs[i], root, function (v) { track(); at = i; st.answers[i] = v; keep(); progress(); after(v); }); }
    function mark(i) { // check one question now
      track();
      var s = st.states[i] = C.isCorrect(qs[i], st.answers[i]) ? "right" : "wrong";
      (st.days = st.days || {})[i] = C.dayKey(Date.now());
      run = s === "right" ? run + 1 : 0;
      keep(); progress(); buzz(s === "right" ? 12 : [18, 50, 18]);
    }

    /* ----- all questions on one page ----- */
    function drawList() {
      $("#q").innerHTML = '<ol class="lqs">' + qs.map(function (q, i) { return '<li class="lq" id="lq-' + i + '">' + meta(i) + '<div class="q-text">' + q.q + '</div><div class="lq-ans"></div><div class="lq-say" role="status"></div><div class="lq-why"></div></li>'; }).join("") + "</ol>" +
        '<div id="end"><button type="button" class="btn btn-ink btn-big" id="submit">Submit</button><p class="muted">Submit shows your score and the right answer to every question.</p></div>';
      qs.forEach(function (q, i) { U.wireStar($("#lq-" + i + " [data-star]"), q); card(i); });
      $("#submit").addEventListener("click", finish);
      progress();
      if (at > 0) $("#lq-" + at).scrollIntoView(); else window.scrollTo(0, 0);
      if (window.IntersectionObserver) { // the question in the middle of the screen is the one being solved (for its time)
        watcher = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting && !over) { track(); at = +e.target.id.slice(3); progress(); } }); }, { rootMargin: "-45% 0px -54% 0px" });
        $$(".lq").forEach(function (li) { watcher.observe(li); });
      }
    }
    function card(i) {
      var li = $("#lq-" + i), q = qs[i], s = st.states[i], box = $(".lq-ans", li);
      box.innerHTML = U.answerHTML(q, { name: "a" + i, value: st.answers[i], result: !!s }) + (s ? "" : '<button type="button" class="btn lq-check"' + (st.answers[i] == null ? " disabled" : "") + ' aria-label="Check now, question ' + (i + 1) + '">Check now</button>');
      $(".lq-say", li).innerHTML = s ? '<p class="verdict v-' + s + '">' + verdict(i) + "</p>" : "";
      $(".lq-why", li).innerHTML = s ? U.explainHTML(q, "h3") : "";
      if (s) return;
      var btn = $(".lq-check", li);
      function check() { track(); at = i; mark(i); card(i); $("b", li).focus({ preventScroll: true }); }
      watch(i, box, function (v) { btn.disabled = v == null; });
      btn.addEventListener("click", check);
      if (q.type === "NAT") $("input", box).addEventListener("keydown", function (e) { if (e.key === "Enter" && !btn.disabled) check(); });
    }

    /* ----- one by one ----- */
    function drawOne(i) {
      at = i; last = Date.now();
      var q = qs[i], s = st.states[i], end = i === N - 1;
      progress();
      $("#q").innerHTML = meta(i) + '<div class="q-text">' + q.q + '</div><div id="ans">' + U.answerHTML(q, { name: "a", value: st.answers[i], result: !!s }) + '</div><div id="why">' + (s ? U.explainHTML(q) : "") + "</div>";
      U.wireStar($("#q [data-star]"), q);
      $("#dock").className = "dock" + (s ? (s === "right" ? " ok" : " no") : "");
      $("#say").innerHTML = s ? '<p class="verdict">' + (s === "right" && run >= 3 ? '<span class="hl">' + run + " in a row</span>" : verdict(i)) + "</p>" : "";
      $("#acts").innerHTML = (s ? "" : '<button type="button" class="btn" id="check"' + (st.answers[i] == null ? " disabled" : "") + ">Check</button>") + '<button type="button" class="btn btn-ink" id="on">' + (end ? "Submit" : "Continue") + "</button>";
      if (!s) {
        watch(i, $("#ans"), function (v) { $("#check").disabled = v == null; });
        $("#check").addEventListener("click", function () {
          mark(i); drawOne(i); $("#on").focus({ preventScroll: true });
          if (st.states[i] !== "right") $("#why").scrollIntoView({ block: "nearest", behavior: still ? "auto" : "smooth" });
        });
      }
      $("#on").addEventListener("click", function () { track(); if (end) finish(); else { drawOne(i + 1); keep(); } });
      window.scrollTo(0, 0);
      if (!s && q.type === "NAT" && window.innerWidth > 900) $("#ans input").focus(); else $("#q .q-meta b").focus({ preventScroll: true });
    }
    function keys(e) {
      if (view !== "one" || e.metaKey || e.ctrlKey || e.altKey || $("dialog[open]") || !$(".calc").hidden) return;
      var box = $("#ans .opts:not(.locked)"), k = /^[a-e]$/i.test(e.key) ? e.key.toLowerCase().charCodeAt(0) - 97 : /^[1-5]$/.test(e.key) ? +e.key - 1 : -1;
      if (box && k >= 0) { var inp = $$("input", box)[k]; if (inp) { inp.click(); inp.focus(); e.preventDefault(); } }
      else if (e.key === "Enter" && !/^(BUTTON|A)$/.test(e.target.tagName)) { var b = $("#check") || $("#on"); if (b && !b.disabled) { e.preventDefault(); b.click(); } }
    }

    /* ----- submit: everything picked is scored, checked before or not ----- */
    function finish() {
      var left = open(), n = left.length;
      if (!n) return submit();
      U.ask(U.many(n, "question") + (n === 1 ? " has" : " have") + " no answer", "<p>Go back to " + (n === 1 ? "it" : "them") + ", or submit now and see your score.</p>", [["Go back", 0, "btn-ink"], ["Submit now", 1]]).then(function (v) {
        if (v === 1) submit(); else if (v === 0) goTo(left[0]);
      });
    }
    function submit() {
      if (over) return;
      track(); over = true;
      if (watcher) watcher.disconnect();
      document.removeEventListener("keydown", keys);
      var prev = U.bests()[cfg.saveKey], r = C.score(qs, st.answers), a = save(cfg, qs, st, r);
      if (view === "one") return setResult(cfg, qs, a, prev, before);
      st.states = r.items.map(function (x) { return x.state; });
      progress(); if ($("#view")) $("#view").remove();
      qs.forEach(function (q, i) { card(i); });
      $("#end").className = "lq-score"; $("#end").innerHTML = scoreHTML(cfg, a, prev, "h2");
      wireScore(cfg, qs, a, before);
      $("#end").scrollIntoView(); $("#end h2").focus({ preventScroll: true });
    }
    draw();
  }

  function setResult(cfg, qs, a, prev, before) {
    host.innerHTML = '<div class="finish">' + scoreHTML(cfg, a, prev, "h1") + '<section class="sec"><h2>Your answers</h2><div id="sols"></div></section></div>';
    window.scrollTo(0, 0);
    solutions($("#sols"), qs, a);
    wireScore(cfg, qs, a, before);
    $(".finish h1").focus({ preventScroll: true });
  }
  function wireScore(cfg, qs, a, before) {
    var k = C.dayKey(Date.now()), goal = C.profile().goal;
    if ((before[k] || 0) < goal && (C.today()[k] || 0) >= goal) buzz([20, 60, 20, 60, 40]);
    if ($("#fix")) $("#fix").addEventListener("click", function () { // its own address and saved state, so that a reload or another run does not mix with it
      var url = "?mode=fix&id=" + encodeURIComponent(a.id);
      history.replaceState(null, "", url);
      practice({ key: "fix:" + a.id, saveKey: "wrong", url: url, title: "Fix your mistakes", questions: qs.filter(function (q, i) { return a.items[i].state !== "right"; }), back: cfg.back, next: cfg.next }, null);
    });
  }
  /* score, marks, goal and what to do next: below the questions (all on one page) or on top of its own page (one by one) */
  function scoreHTML(cfg, a, prev, h) {
    var N = a.items.length, missed = N - a.right, goal = C.profile().goal, done = C.today()[C.dayKey(Date.now())] || 0;
    var days = C.streak(C.today()), better = /^set:/.test(cfg.saveKey) && prev && a.right > prev.right && prev.items.length === N;
    var head = a.right === N ? (N < 3 ? "Done." : "Every one right.") : a.right >= N * .8 ? "Strong set." : a.right >= N * .5 ? "More than half. Fix the rest now, while it is fresh." : "This topic needs another go, and now you know where.";
    return '<p class="big">' + a.right + "<span>/" + N + "</span></p><" + h + ' tabindex="-1">' + head + "</" + h + '><p class="muted" style="margin-top:8px">' + esc(cfg.title) + "</p>" +
      U.strip(a.items.map(function (x) { return x.state; }), "reveal" + (N > 14 ? " many" : "")) +
      '<dl class="facts num"><div><dt>marks</dt><dd>' + U.num(a.total) + " / " + a.max + "</dd></div><div><dt>time</dt><dd>" + U.time(a.timeUsed) + "</dd></div><div><dt>today’s goal</dt><dd>" + (done >= goal ? '<span class="hl">' + done + " / " + goal + "</span>" : done + " / " + goal) + "</dd></div><div><dt>" + (days === 1 ? "day streak, come back tomorrow" : "day streak") + "</dt><dd>" + days + "</dd></div></dl>" +
      (better ? '<p style="margin:-12px 0 28px"><span class="hl">Your best so far.</span> Last best: ' + prev.right + " / " + N + ".</p>" : "") +
      '<div class="row">' + (missed ? '<button type="button" class="btn btn-ink btn-big" id="fix">Fix ' + (missed === 1 ? "this one" : "these " + missed) + " now</button>" : "") +
      (cfg.next ? '<a class="btn btn-big ' + (missed ? "btn-quiet" : "btn-ink") + '" href="' + cfg.next.url + '">Next: ' + esc(cfg.next.name) + "</a>" : "") +
      '<a class="btn btn-big btn-quiet" href="' + cfg.back + '">' + (cfg.back === HOME ? "Back to practice" : "All sets") + "</a></div>" +
      (a.unsaved ? '<p class="tip">This score could not be saved, because this browser has no space left for the site. Free some space and open the set again: your answers are still there.</p>' : C.get("auth", null) ? "" : '<p class="tip">This score is saved only in this browser. <a href="' + U.BASE + 'stats.html#account">Sign in with Google</a> to keep it and your streak on every device.</p>');
  }

  /* every question with the given answer, the right one and the explanation; filter by result */
  function solutions(box, qs, a) {
    var n = { all: qs.length, wrong: a.wrong, skip: a.skipped, right: a.right }, word = { right: "Right", wrong: "Wrong", skip: "Not answered" };
    var first = a.wrong ? "wrong" : "all";
    box.innerHTML = '<div class="seg" role="group" aria-label="Show">' + [["all", "All"], ["wrong", "Wrong"], ["skip", "Not answered"], ["right", "Right"]].filter(function (f) { return n[f[0]]; })
      .map(function (f) { return '<button type="button" data-f="' + f[0] + '" aria-pressed="' + (f[0] === first) + '">' + f[1] + " " + n[f[0]] + "</button>"; }).join("") + '</div><ol class="sols">' +
      qs.map(function (q, i) {
        var it = a.items[i];
        return '<li data-st="' + it.state + '"><div class="q-meta"><b>Question ' + (i + 1) + '</b><b class="st-' + it.state + '">' + word[it.state] + (it.got ? ", " + (it.got > 0 ? "+" : "") + U.num(it.got) : "") + "</b><span>" + esc(q.label) + "</span>" + (it.time ? "<span>" + U.time(it.time) + "</span>" : "") + '<span style="margin-left:auto">' + U.starButton(q) + '</span></div><div class="q-text">' + q.q + "</div>" +
          U.answerHTML(q, { name: "s" + i, value: it.a, result: true }) + U.explainHTML(q, "h3") + "</li>";
      }).join("") + "</ol>";
    var lis = $$(".sols > li", box);
    function filter(f) { lis.forEach(function (li) { li.hidden = f !== "all" && li.getAttribute("data-st") !== f; }); $$(".seg button", box).forEach(function (b) { b.setAttribute("aria-pressed", String(b.getAttribute("data-f") === f)); }); }
    $(".seg", box).addEventListener("click", function (e) { var f = e.target.getAttribute("data-f"); if (f) filter(f); });
    lis.forEach(function (li, i) { U.wireStar($("[data-star]", li), qs[i]); });
    filter(first);
  }

  /* =============== exam: timed, GATE screen =============== */
  function intro(cfg, saved) {
    var qs = cfg.questions, marks = sum(qs.map(C.marksOf)), types = {}, neg = qs.some(function (q) { return C.penaltyOf(q) > 0; });
    qs.forEach(function (q) { types[q.type] = (types[q.type] || 0) + 1; });
    var gate = qs.every(function (q) { return q.neg == null; });
    host.innerHTML = '<div class="intro"><h1>' + esc(cfg.title) + '</h1><dl class="facts num"><div><dt>questions</dt><dd>' + qs.length + "</dd></div><div><dt>marks</dt><dd>" + marks + "</dd></div><div><dt>minutes</dt><dd>" + cfg.minutes + "</dd></div></dl>" +
      '<h2>How it is marked</h2><ul class="rules">' +
      (types.MCQ ? "<li><b>" + U.many(types.MCQ, "question") + " with one right option.</b> " + (!neg ? "No negative marks." : gate ? "A wrong answer loses ⅓ of its marks." + (qs.some(function (q) { return q.type === "MCQ" && !C.penaltyOf(q); }) ? " The UGC NET ones have no negative marks." : "") : "A wrong answer loses " + (qs[0].neg === .25 ? "¼" : "⅓") + " mark.") + "</li>" : "") +
      (types.MSQ ? "<li><b>" + U.many(types.MSQ, "question") + " with one or more right options.</b> Full marks only for exactly the right options. No negative marks.</li>" : "") +
      (types.NAT ? "<li><b>" + U.many(types.NAT, "question") + " where you type a number.</b> No negative marks.</li>" : "") +
      "<li>The clock runs until you submit. If you leave, it stops and you can continue later.</li><li>Answers and explanations come after you submit.</li></ul>" +
      '<div class="row">' + (saved ? '<button type="button" class="btn btn-ink btn-big" id="resume">Continue, ' + U.time(saved.left) + " left</button>" : "") +
      '<button type="button" class="btn btn-big ' + (saved ? "btn-quiet" : "btn-ink") + '" id="start">' + (saved ? "Start again" : "Start the test") + '</button><a class="btn btn-big btn-quiet" href="' + cfg.back + '">Back</a></div></div>';
    $("#start").addEventListener("click", function () { exam(cfg, null); });
    if (saved) $("#resume").addEventListener("click", function () { exam(cfg, saved); });
  }

  function exam(cfg, saved) {
    var qs = cfg.questions, N = qs.length, over = false, clock, draft = null, shown = false, last = Date.now(), beat = 0;
    var st = saved || { key: cfg.key, title: cfg.title, url: cfg.url, exam: true, refs: refsOf(qs), answers: fill(N, null), review: fill(N, false), visited: fill(N, false), times: fill(N, 0),
      left: cfg.minutes * 60, cur: 0, started: new Date().toISOString() };
    host.innerHTML = '<div class="exam-top"><div class="wrap"><h1>' + esc(cfg.title) + '</h1><span class="timer" role="timer" id="clock"></span><button type="button" class="iconbtn" id="calcbtn" aria-label="Calculator" aria-expanded="false">' + U.ICON.calc + '</button><button type="button" class="btn btn-quiet palbtn" id="palbtn" aria-expanded="false">Questions</button><button type="button" class="btn" id="submit">Submit</button></div></div>' +
      '<div class="exam-grid"><section id="q"></section><aside class="palette" id="palette" aria-label="All questions"><h2>All questions</h2><div class="pal" id="pal"></div><ul class="key" id="key"></ul><button type="button" class="btn btn-ink palbtn" id="palclose" style="margin-top:24px;width:100%">Back to the question</button></aside></div>' +
      '<div class="dock exam-dock"><div class="wrap"><div class="row"><button type="button" class="btn btn-quiet" id="prev" aria-label="Previous question"><span class="lg">Previous</span><span class="sm">Back</span></button><button type="button" class="btn btn-quiet" id="clear">Clear</button></div><div class="row"><button type="button" class="btn btn-quiet" id="rev" aria-label="Mark for review and go to the next question"><span class="lg">Mark for review</span><span class="sm">Mark</span></button><button type="button" class="btn btn-ink" id="next"><span class="lg">Save and next</span><span class="sm">Next</span></button></div></div></div>';
    calculator($("#calcbtn"));
    onlyHere(cfg, st, function () { if (over) return false; over = true; clearInterval(clock); return true; });
    function keep() { if (over) return; if (shown) commit(); C.saveResume(cfg.key, st); }
    function face() { $("#clock").textContent = U.time(st.left); $("#clock").classList.toggle("low", st.left < 300); }
    function tick() {
      var now = Date.now(), d = (now - last) / 1000; last = now;
      if (d > 90) d = 1; // the computer slept: the clock stops while away, as when the page is closed
      st.left -= d; st.times[st.cur] += d; face();
      if (++beat % 5 === 0) keep();
      if (st.left <= 0) finish(true);
    }
    function show(i) {
      if (shown) commit(); // whatever was picked is kept, also when jumping with the palette or going back
      shown = true; st.cur = i; st.visited[i] = true; draft = st.answers[i];
      var q = qs[i];
      $("#q").innerHTML = '<div class="q-meta"><b tabindex="-1">Question ' + (i + 1) + " of " + N + "</b><span>" + U.marks(q) + "</span><span>" + esc(q.label) + '</span><span style="margin-left:auto">' + U.starButton(q) + '</span></div><div class="q-text">' + q.q + '</div><div id="ans">' + U.answerHTML(q, { name: "a", value: draft }) + "</div>" +
        (q.type === "NAT" ? '<div class="keypad" aria-label="Number keys">' + ["7", "8", "9", "4", "5", "6", "1", "2", "3", "−", "0", ".", "⌫"].map(function (k) { return '<button type="button" data-k="' + k + '"' + (k === "⌫" ? ' aria-label="Delete last digit"' : "") + ">" + k + "</button>"; }).join("") + "</div>" : "");
      U.wireStar($("#q [data-star]"), q);
      U.watchAnswer(q, $("#ans"), function (v) { draft = v; });
      if (q.type === "NAT") $(".keypad").addEventListener("click", function (e) {
        var k = e.target.getAttribute("data-k"), inp = $("#ans input"); if (!k) return;
        inp.value = k === "⌫" ? inp.value.slice(0, -1) : k === "−" ? (inp.value[0] === "-" ? inp.value.slice(1) : "-" + inp.value) : inp.value + k; draft = U.readAnswer(q, $("#ans"));
      });
      $("#prev").disabled = i === 0;
      $("#next").innerHTML = i === N - 1 ? "Save" : '<span class="lg">Save and next</span><span class="sm">Next</span>';
      $("#next").setAttribute("aria-label", i === N - 1 ? "Save" : "Save and next");
      palette(); window.scrollTo(0, 0); $("#q .q-meta b").focus({ preventScroll: true });
    }
    function kind(i) { var a = C.isAnswered(qs[i], st.answers[i]); return !st.visited[i] ? "nv" : st.review[i] ? (a ? "revans" : "rev") : a ? "ans" : "nans"; }
    var NAMES = { ans: "Answered", nans: "Not answered", rev: "Marked for review", revans: "Answered and marked", nv: "Not visited" };
    function counts() { var c = { ans: 0, nans: 0, rev: 0, revans: 0, nv: 0 }; qs.forEach(function (q, i) { c[kind(i)]++; }); return c; }
    function palette() {
      var c = counts();
      $("#pal").innerHTML = qs.map(function (q, i) { var k = kind(i); return '<button type="button" class="' + k + (i === st.cur ? " cur" : "") + '" data-i="' + i + '" aria-label="Question ' + (i + 1) + ", " + NAMES[k].toLowerCase() + '">' + (i + 1) + "</button>"; }).join("");
      $("#key").innerHTML = Object.keys(NAMES).map(function (k) { return '<li><i class="' + k + '">' + c[k] + "</i>" + NAMES[k] + "</li>"; }).join("");
    }
    function drawer(open) { // on phones the question list covers the test: nothing below it may be reached meanwhile
      if (open === $("#palette").classList.contains("open")) return;
      $("#palette").classList.toggle("open", open); $("#palbtn").setAttribute("aria-expanded", String(open));
      [$(".exam-top"), $("#q"), $(".exam-dock")].forEach(function (x) { x.inert = open; });
      (open ? $("#pal .cur") : $("#palbtn")).focus({ preventScroll: true });
    }
    $("#palette").addEventListener("keydown", function (e) { if (e.key === "Escape") drawer(false); });
    function commit() { st.answers[st.cur] = draft; }
    function move(d) { keep(); var i = st.cur + d; if (i >= 0 && i < N) show(i); else palette(); }
    $("#palbtn").addEventListener("click", function () { commit(); palette(); drawer(true); }); $("#palclose").addEventListener("click", function () { drawer(false); });
    $("#pal").addEventListener("click", function (e) { var i = e.target.getAttribute("data-i"); if (i != null) { drawer(false); show(+i); keep(); } });
    $("#next").addEventListener("click", function () { commit(); st.review[st.cur] = false; move(1); });
    $("#rev").addEventListener("click", function () { commit(); st.review[st.cur] = true; move(1); });
    $("#clear").addEventListener("click", function () { draft = null; st.answers[st.cur] = null; st.review[st.cur] = false; show(st.cur); });
    $("#prev").addEventListener("click", function () { move(-1); });
    $("#submit").addEventListener("click", function () {
      commit(); palette();
      var c = counts();
      U.ask("Submit the test?", "<table>" + Object.keys(NAMES).map(function (k) { return "<tr><td>" + NAMES[k] + "</td><td>" + c[k] + "</td></tr>"; }).join("") + '</table><p class="muted" style="margin-top:14px">' + U.time(st.left) + " left. You cannot change answers after this.</p>",
        [["Submit", 1, "btn-ink"], ["Keep solving", 0]]).then(function (v) { if (v && !over) finish(false); });
    });
    function finish(timeUp) {
      over = true; clearInterval(clock); window.removeEventListener("pagehide", keep);
      commit(); // draft is always what the current question shows, also when it was emptied
      if ($("dialog[open]")) $("dialog[open]").close();
      var r = C.score(qs, st.answers), a = save(cfg, qs, st, r);
      examResult(cfg, qs, a, timeUp);
    }
    window.addEventListener("pagehide", keep);
    show(st.cur); face(); keep();
    clock = setInterval(tick, 1000);
  }

  /* marks, where they were lost, time; also the page for looking at an old attempt */
  function examResult(cfg, qs, a, timeUp) {
    var by = {}, lost = 0, gain = 0;
    qs.forEach(function (q, i) {
      var k = cfg.mock || cfg.key.indexOf("subject:") < 0 ? q.mockSubject || q.subject : q.subject + "/" + q.topic, b = by[k] || (by[k] = { name: k.indexOf("/") > 0 ? U.topicTitle(q.subject, q.topic) : U.subjectTitle(k), got: 0, max: 0, right: 0, n: 0, time: 0 }), it = a.items[i];
      b.got += it.got; b.max += C.marksOf(q); b.n++; b.time += it.time || 0; if (it.state === "right") b.right++;
      if (it.got < 0) lost -= it.got; if (it.state !== "right") gain += C.marksOf(q);
    });
    var rows = Object.keys(by).map(function (k) { return by[k]; }).sort(function (x, y) { return (y.max - y.got) - (x.max - x.got); });
    var slow = a.items.map(function (it, i) { return { i: i, t: it.time || 0, s: it.state }; }).filter(function (x) { return x.t > 240 && x.s !== "right"; });
    host.innerHTML = '<div class="finish">' + (timeUp ? '<p class="tip" style="margin:0 0 28px">Time is up. Your answers were submitted as they were.</p>' : "") +
      '<p class="big">' + U.num(a.total) + "<span>/" + a.max + "</span></p><h1 tabindex=\"-1\">" + esc(a.title) + "</h1>" + U.strip(a.items.map(function (x) { return x.state; }), "reveal" + (qs.length > 14 ? " many" : "")) +
      '<dl class="facts num"><div><dt>right</dt><dd>' + a.right + "</dd></div><div><dt>wrong</dt><dd>" + a.wrong + "</dd></div><div><dt>not answered</dt><dd>" + a.skipped + "</dd></div><div><dt>accuracy</dt><dd>" + U.pct(a.right, a.right + a.wrong) + "%</dd></div>" + (a.timeUsed ? "<div><dt>time used</dt><dd>" + U.time(a.timeUsed) + "</dd></div>" : "") + "</dl>" +
      (lost > 0 ? "<p>Negative marking took " + U.num(lost) + " marks.</p>" : "") + (slow.length ? "<p>" + U.many(slow.length, "question") + " took over 4 minutes without a right answer: " + slow.slice(0, 6).map(function (x) { return x.i + 1; }).join(", ") + ".</p>" : "") +
      '<div class="row" style="margin-top:28px">' + (a.wrong ? '<a class="btn btn-ink btn-big" href="?mode=wrong">Fix my mistakes</a>' : "") + '<a class="btn btn-quiet btn-big" href="' + cfg.back + '">Back</a></div>' +
      (rows.length > 1 ? '<section class="sec"><h2 style="margin-bottom:12px">Where the marks went</h2><div class="scroll"><table class="table num"><thead><tr><th>' + (rows.length && cfg.key.indexOf("subject:") === 0 ? "Topic" : "Subject") + '</th><th class="r">Marks</th><th class="r">Right</th><th class="r">Time</th></tr></thead><tbody>' +
        rows.map(function (b) { return "<tr><td>" + esc(b.name) + '</td><td class="r"><b>' + U.num(b.got) + "</b> / " + b.max + '</td><td class="r">' + b.right + " / " + b.n + '</td><td class="r">' + (b.time ? U.time(b.time) : "–") + "</td></tr>"; }).join("") + "</tbody></table></div></section>" : "") +
      '<section class="sec"><h2>Solutions</h2><div id="sols"></div></section></div>';
    window.scrollTo(0, 0);
    solutions($("#sols"), qs, a);
    $(".finish h1").focus({ preventScroll: true });
  }

  function review(id) {
    var a = C.get("attempts", []).filter(function (x) { return x.id === id; })[0];
    if (!a) return message("This attempt is not here", "It may be saved in another browser. Sign in on the progress page to bring your history here.");
    return U.loadRefs(a.items).then(function (qs) {
      var have = {}; qs.forEach(function (q) { have[q.id] = 1; });
      var b = Object.assign({}, a, { items: a.items.filter(function (x) { return have[x.id]; }) });
      document.title = a.title + " | Learn Visually";
      examResult({ key: a.key, mock: /^mock:/.test(a.key), back: U.BASE + "stats.html" }, qs, b, false);
    });
  }

  /* ---------- calculator (GATE allows an on-screen one) ---------- */
  function calculator(btn) {
    var box = document.createElement("div");
    box.className = "calc"; box.hidden = true; box.setAttribute("role", "dialog"); box.setAttribute("aria-label", "Calculator");
    box.innerHTML = '<header>Calculator<button type="button" class="iconbtn" data-c="close" aria-label="Close calculator">' + U.ICON.close + '</button></header><input type="text" aria-label="Sum" autocomplete="off"' + (window.matchMedia("(pointer: coarse)").matches ? ' inputmode="none"' : "") + ' /><output>0</output><div class="calc-keys">' +
      ["7", "8", "9", "÷", "sqrt(", "4", "5", "6", "×", "^", "1", "2", "3", "−", "(", "0", ".", "!", "+", ")", "log(", "ln(", "%", "C", "="].map(function (k) { return '<button type="button" data-c="' + k + '">' + (k === "sqrt(" ? "√" : k.replace("(", k.length > 1 ? "" : "(")) + "</button>"; }).join("") + "</div>";
    host.appendChild(box);
    var inp = $("input", box), out = $("output", box);
    function toggle(open) { box.hidden = !open; btn.setAttribute("aria-expanded", String(open)); (open ? inp : btn).focus(); }
    function run() { try { var v = C.calc(inp.value || "0"); out.textContent = isFinite(v) ? String(+v.toPrecision(12)) : "Not a number"; } catch (e) { out.textContent = "Check the sum"; } }
    btn.addEventListener("click", function () { toggle(box.hidden); });
    box.addEventListener("click", function (e) {
      var b = e.target.closest("[data-c]"), k = b && b.getAttribute("data-c"); if (!k) return;
      if (k === "close") toggle(false); else if (k === "C") { inp.value = ""; out.textContent = "0"; } else if (k === "=") run(); else { inp.value += k; inp.focus(); }
    });
    box.addEventListener("keydown", function (e) { if (e.key === "Enter" && e.target === inp) { e.preventDefault(); run(); } if (e.key === "Escape") toggle(false); });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start); else start();
})();
