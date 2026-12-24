/* Practice pages: hub (index.html), runner (test.html), mocks (mock.html), history (history.html).
   Page chosen by <body data-lvp-page="hub|test|mock|history">. Needs practice-core.js (window.LVPCore) and,
   for topic titles, cs/assets/cs-catalog.js. Data: practice/data/index.json + practice/data/<subject>/<topic>.json. */
(function () {
  "use strict";
  var C = window.LVPCore;
  var cat = window.CSCatalog || { subjects: [], topics: [] };
  var EXTRA = { ga: "General Aptitude", maths: "Engineering & Discrete Maths", dl: "Digital Logic", prog: "C Programming", cn: "Computer Networks" };
  var reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function $(sel, root) { return (root || document).querySelector(sel); }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function subjectTitle(id) {
    var s = cat.subjects.filter(function (x) { return x.id === id; })[0];
    return s ? s.title : (EXTRA[id] || id);
  }
  var idxTitles = {}, idxPage = {};
  function topicTitle(s, t) {
    if (idxTitles[s + "/" + t]) return idxTitles[s + "/" + t];
    var x = cat.topics.filter(function (y) { return y.subject === s && y.slug === t; })[0];
    return x ? x.title : t.charAt(0).toUpperCase() + t.slice(1).replace(/-/g, " ");
  }
  function topicLink(s, t) {
    var name = esc(topicTitle(s, t));
    return idxPage[s + "/" + t] === false ? name : '<a href="../cs/' + s + "/" + t + '.html">' + name + "</a>";
  }
  function fmtTime(sec) {
    sec = Math.max(0, Math.round(sec));
    var h = Math.floor(sec / 3600), m = Math.floor(sec % 3600 / 60), s = sec % 60;
    return (h ? h + ":" + (m < 10 ? "0" : "") : "") + m + ":" + (s < 10 ? "0" : "") + s;
  }
  function pct(a, b) { return b ? Math.round(100 * a / b) : 0; }
  function num(x) { return Math.round(x * 100) / 100; }

  /* ---------- data ---------- */
  var cache = {};
  function getJSON(url) {
    if (!cache[url]) cache[url] = fetch(url).then(function (r) { if (!r.ok) throw new Error(url + " " + r.status); return r.json(); });
    return cache[url];
  }
  function loadIndex() {
    return getJSON("data/index.json").then(function (idx) {
      idx.forEach(function (e) { if (e.title) idxTitles[e.subject + "/" + e.topic] = e.title; idxPage[e.subject + "/" + e.topic] = e.page; });
      return idx;
    });
  }
  /* extra exams (UGC NET, bank SO IT …) live in extra/data/<s>/<t>.json, never in data/ (GATE sets, tests and mocks) */
  function loadExtra(s, t) { return getJSON("extra/data/" + s + "/" + t + ".json").catch(function () { return []; }); }
  function loadTopic(s, t) { return getJSON("data/" + s + "/" + t + ".json"); }
  function loadSubject(s) {
    return loadIndex().then(function (idx) {
      return Promise.all(idx.filter(function (e) { return e.subject === s; }).map(function (e) { return loadTopic(e.subject, e.topic); }));
    }).then(flat);
  }
  function loadAll() {
    return loadIndex().then(function (idx) { return Promise.all(idx.map(function (e) { return loadTopic(e.subject, e.topic); })); }).then(flat);
  }
  function loadRefs(refs) {
    var files = {};
    refs.forEach(function (r) { if (r.s && r.t) files[r.s + "/" + r.t] = [r.s, r.t]; });
    var want = {};
    refs.forEach(function (r) { want[r.id] = 1; });
    return loadIndex().then(function () { return Promise.all(Object.keys(files).map(function (k) {
      var s = files[k][0], t = files[k][1], x = refs.some(function (r) { return r.s === s && r.t === t && !/^(gate|ugcnet|isro)[a-z]*-\d/.test(r.id); });
      return Promise.all([(s + "/" + t) in idxPage ? loadTopic(s, t).catch(function () { return []; }) : [], x ? loadExtra(s, t) : []]).then(flat);
    })); }).then(function (lists) { return flat(lists).filter(function (q) { return want[q.id]; }); });
  }
  function flat(lists) { return [].concat.apply([], lists); }
  /* the 10 fixed mocks: frozen list in data/mocks.json; if it is missing or stale, fall back to the seeded generator */
  function getMocks(bp, all) {
    return getJSON("data/mocks.json").then(function (f) {
      var g = C.mocksFromFile(f, all);
      return g.ready ? g : C.generateMocks(all, bp, 10);
    }, function () { return C.generateMocks(all, bp, 10); });
  }

  function bestFor(key) {
    var best = null;
    C.get("attempts", []).forEach(function (a) { if (a.key === key && (!best || a.total / a.max > best.total / best.max)) best = a; });
    return best;
  }

  /* ---------- shared bits ---------- */
  function exportButton(host) {
    var b = document.createElement("button");
    b.className = "button lvp-ghost"; b.type = "button"; b.textContent = "Export progress";
    b.addEventListener("click", function () {
      var blob = new Blob([JSON.stringify(C.exportAll(), null, 1)], { type: "application/json" });
      var a = document.createElement("a");
      a.href = URL.createObjectURL(blob); a.download = "learnvisually-practice-" + new Date().toISOString().slice(0, 10) + ".json";
      document.body.appendChild(a); a.click(); a.remove();
    });
    var lab = document.createElement("label");
    lab.className = "button lvp-ghost lvp-file"; lab.innerHTML = 'Import progress<input type="file" accept="application/json,.json" />';
    lab.querySelector("input").addEventListener("change", function (e) {
      var f = e.target.files[0]; if (!f) return;
      f.text().then(function (txt) {
        try { var n = C.importAll(JSON.parse(txt)); alert("Imported. You now have " + n + " attempts saved."); location.reload(); }
        catch (err) { alert("Could not import: " + err.message); }
      });
    });
    host.appendChild(b); host.appendChild(lab);
  }

  /* =============== HUB =============== */
  function hub() {
    var attempts = C.get("attempts", []), qs = C.get("questions", {});
    var ids = Object.keys(qs), right = ids.filter(function (k) { return qs[k].last === "right"; }).length;
    var wrong = C.wrongIds().length, bm = C.bookmarks().length;
    $("#lvp-stats").innerHTML =
      stat(attempts.length, "tests taken") + stat(ids.length, "questions tried") +
      stat(ids.length ? pct(right, ids.length) + "%" : "–", "right on last try") +
      stat(wrong, "to redo") + stat(bm, "bookmarked");
    $("#lvp-redo").innerHTML = wrong ? "Redo my wrong ones (" + wrong + ")" : "Redo my wrong ones (none yet)";
    if (!wrong) $("#lvp-redo").setAttribute("aria-disabled", "true");
    $("#lvp-bm").innerHTML = "Bookmarks (" + bm + ")";
    if (!bm) $("#lvp-bm").setAttribute("aria-disabled", "true");
    exportButton($("#lvp-io"));

    Promise.all([loadIndex(), getJSON("topics.json").catch(function () { return { subjects: [] }; })]).then(function (r) {
      var idx = r[0], extra = {}, tops = r[1].subjects;
      tops.forEach(function (sb) { sb.topics.forEach(function (t) { if (t.extra) extra[sb.id + "/" + t.topic] = t.extra; }); });
      var subs = {}, order = [];
      idx.forEach(function (e) { if (!subs[e.subject]) { subs[e.subject] = []; order.push(e.subject); } subs[e.subject].push(e); });
      var catOrder = cat.subjects.map(function (s) { return s.id; });
      order.sort(function (a, b) { return (catOrder.indexOf(a) + 1 || 99) - (catOrder.indexOf(b) + 1 || 99); });
      var sel = $("#lvp-subject");
      sel.innerHTML = order.map(function (s) {
        var n = subs[s].reduce(function (a, e) { return a + e.count; }, 0);
        return '<option value="' + s + '">' + esc(subjectTitle(s)) + " (" + n + " PYQs)</option>";
      }).join("");
      $("#lvp-subject-go").addEventListener("click", function () {
        location.href = "test.html?mode=subject&s=" + sel.value + "&count=" + $("#lvp-count").value;
      });
      var total = idx.reduce(function (a, e) { return a + e.count; }, 0);
      $("#lvp-total").textContent = total;
      function extraNote(s) { // "+ 57 UGC NET / bank / ISRO"
        var x = 0;
        ((tops.filter(function (y) { return y.id === s; })[0] || {}).topics || []).forEach(function (t) { (t.extra || []).forEach(function (g) { x += g.count; }); });
        return x ? " + " + x + " UGC NET / bank / ISRO" : "";
      }
      var host = $("#lvp-sets"), html = "";
      order.forEach(function (s, si) {
        var catTopics = cat.topics.filter(function (t) { return t.subject === s; }).map(function (t) { return t.slug; });
        var list = subs[s].slice().sort(function (a, b) { return (catTopics.indexOf(a.topic) + 1 || 999) - (catTopics.indexOf(b.topic) + 1 || 999); });
        var n = list.reduce(function (a, e) { return a + e.count; }, 0);
        html += '<details class="lvp-subject"' + (si === 0 ? " open" : "") + '><summary><span>' + esc(subjectTitle(s)) +
          '</span><span class="lvp-muted">' + list.length + " topics · " + n + " PYQs" + extraNote(s) + "</span></summary><ul class=\"lvp-topics\">";
        list.forEach(function (e) {
          // must match C.topicSets(list, 10): sets of 10, a last set under 5 joins the one before
          var btns = "", sets = e.count <= 10 ? 1 : Math.floor(e.count / 10) + (e.count % 10 >= 5 ? 1 : 0);
          for (var k = 1; k <= sets; k++) {
            var key = "set:" + s + "/" + e.topic + "/" + k, b = bestFor(key);
            btns += '<a class="lvp-set' + (b ? " done" : "") + '" href="' + s + "/" + e.topic + ".html#set-" + k + '">Set ' + k +
              (b ? ' <span class="lvp-setpct">' + pct(Math.max(0, b.total), b.max) + "%</span>" : "") + "</a>";
          }
          var name = esc(e.title || topicTitle(s, e.topic));
          html += '<li><div class="lvp-topic-name"><a href="' + s + "/" + e.topic + '.html">' + name + "</a>" +
            '<span class="lvp-muted">' + e.count + " PYQs" + (e.page ? ' · <a href="../cs/' + s + "/" + e.topic + '.html">learn the topic</a>' : "") + "</span></div><div class=\"lvp-setrow\">" + btns + extraSets(s, e.topic, extra[s + "/" + e.topic]) + "</div></li>";
        });
        ((tops.filter(function (x) { return x.id === s; })[0] || {}).topics || []).forEach(function (t) { // topics GATE does not ask
          if (!t.count) html += '<li><div class="lvp-topic-name"><a href="' + s + "/" + t.topic + '.html">' + esc(t.title) + '</a><span class="lvp-muted">not in GATE papers</span></div><div class="lvp-setrow">' + extraSets(s, t.topic, t.extra) + "</div></li>";
        });
        html += '<li class="lvp-subjlink"><a href="' + s + '/index.html">All ' + esc(subjectTitle(s)) + " topics on one page →</a></li></ul></details>";
      });
      tops.forEach(function (sb) { // whole subjects GATE does not have
        if (subs[sb.id]) return;
        var n = 0, li = sb.topics.map(function (t) {
          n += t.extra.reduce(function (a, x) { return a + x.count; }, 0);
          return '<li><div class="lvp-topic-name"><a href="' + sb.id + "/" + t.topic + '.html">' + esc(t.title) + '</a><span class="lvp-muted">not in GATE papers</span></div><div class="lvp-setrow">' + extraSets(sb.id, t.topic, t.extra) + "</div></li>";
        }).join("");
        html += '<details class="lvp-subject"><summary><span>' + esc(sb.title) + '</span><span class="lvp-muted">' + sb.topics.length + " topics · " + n +
          ' UGC NET / bank / ISRO questions</span></summary><ul class="lvp-topics">' + li + '<li class="lvp-subjlink"><a href="' + sb.id + '/index.html">All ' + esc(sb.title) + " topics on one page →</a></li></ul></details>";
      });
      host.innerHTML = html;
    }).catch(function (e) { $("#lvp-sets").innerHTML = '<p class="lvp-err">Could not load the question bank (' + esc(e.message) + ").</p>"; });
  }
  function extraSets(s, t, list) {
    return (list || []).map(function (x) {
      var h = "";
      for (var k = 1; k <= x.sets; k++) {
        var b = bestFor("set:" + s + "/" + t + "/" + x.id + "-" + k);
        h += '<a class="lvp-set lvp-xset' + (b ? " done" : "") + '" href="' + s + "/" + t + ".html#set-" + x.id + "-" + k + '">' + esc(x.short) + " " + k +
          (b ? ' <span class="lvp-setpct">' + pct(Math.max(0, b.total), b.max) + "%</span>" : "") + "</a>";
      }
      return h;
    }).join("");
  }
  function stat(v, l) { return '<div class="lvp-stat"><b>' + v + "</b><span>" + l + "</span></div>"; }

  /* =============== MOCKS =============== */
  function mockPage() {
    Promise.all([getJSON("data/blueprint.json"), loadAll()]).then(function (r) {
      return getMocks(r[0], r[1]).then(function (g) { return [r[0], r[1], g]; });
    }).then(function (r) {
      var bp = r[0], all = r[1], g = r[2];
      var rows = bp.subjects.map(function (s) {
        var have = all.filter(function (q) { return q.subject === s.id && /^GATE/.test(q.exam); }).length;
        return "<tr><td>" + esc(s.title) + "</td><td>" + (s.marks ? s.marks.mean + " <span class=\"lvp-muted\">(" + s.marks.min + "–" + s.marks.max + ")</span>" : "–") +
          "</td><td>" + s.questions.mean + "</td><td>" + (bp.mockTargetMarks[s.id] || "–") + "</td><td>" + have + "</td></tr>";
      }).join("");
      $("#lvp-blueprint").innerHTML = '<div class="lvp-scroll"><table class="lvp-table"><thead><tr><th>Subject</th><th>Marks per paper</th><th>Questions per paper</th><th>Marks in our mocks</th><th>GATE PYQs in our bank</th></tr></thead><tbody>' +
        rows + "</tbody></table></div><p class=\"lvp-muted\">" + esc(bp.computedFrom.note) + "</p>";
      var host = $("#lvp-mocks");
      if (!g.ready) {
        var short = {};
        Object.keys(g.missing).forEach(function (k) { var s = k.split("/")[0]; short[s] = (short[s] || 0) + g.missing[k]; });
        host.innerHTML = '<div class="lvp-note"><b>The 10 full mocks are not open yet.</b> Every mock is made only of real GATE PYQs ' +
          "with the paper's marks, and no question repeats across the 10 mocks. These subjects still need more PYQs in the bank: " +
          Object.keys(short).map(function (s) { return esc(subjectTitle(s)) + " (" + short[s] + " more)"; }).join(", ") +
          '. Until then, use <a href="index.html#subject-test">subject tests</a> and topic sets.</div>';
        return;
      }
      host.innerHTML = '<ul class="lvp-mocklist">' + g.mocks.map(function (m) {
        var b = bestFor("mock:" + m.n);
        return '<li><b>Mock ' + m.n + '</b><span class="lvp-muted">65 questions · 100 marks · 180 min</span>' +
          (b ? '<span class="lvp-pill">best ' + num(b.total) + " / 100</span>" : "") +
          '<a class="button primary" href="test.html?mode=mock&m=' + m.n + '">Start</a></li>';
      }).join("") + "</ul>";
    }).catch(function (e) { $("#lvp-mocks").innerHTML = '<p class="lvp-err">' + esc(e.message) + "</p>"; });
  }

  /* =============== HISTORY =============== */
  function historyPage() {
    exportButton($("#lvp-io"));
    var clr = document.createElement("button");
    clr.className = "button lvp-ghost lvp-danger"; clr.type = "button"; clr.textContent = "Clear all progress";
    clr.addEventListener("click", function () {
      if (confirm("Delete every saved attempt, bookmark and answer from this browser" + (C.get("sync", null) ? " and from your account" : "") + "? Export first if you want a copy.")) { C.clearAll(); location.reload(); }
    });
    $("#lvp-io").appendChild(clr);
    var at = C.get("attempts", []).slice().reverse();
    if (!at.length) { $("#lvp-history").innerHTML = '<p class="lvp-muted">No tests yet. <a href="index.html">Start one</a>.</p>'; return; }
    var pts = at.slice(0, 30).reverse().map(function (a) { return Math.max(0, pct(a.total, a.max)); });
    var W = 600, H = 140, step = pts.length > 1 ? (W - 40) / (pts.length - 1) : 0;
    var path = pts.map(function (p, i) { return (i ? "L" : "M") + (20 + i * step).toFixed(1) + " " + (H - 20 - p * (H - 40) / 100).toFixed(1); }).join(" ");
    var dots = pts.map(function (p, i) { return '<circle cx="' + (20 + i * step).toFixed(1) + '" cy="' + (H - 20 - p * (H - 40) / 100).toFixed(1) + '" r="3.5"><title>' + p + '%</title></circle>'; }).join("");
    $("#lvp-trend").innerHTML = '<svg viewBox="0 0 ' + W + " " + H + '" role="img" aria-label="Score percent of the last ' + pts.length + ' tests">' +
      '<line x1="20" x2="' + (W - 20) + '" y1="' + (H - 20) + '" y2="' + (H - 20) + '" class="lvp-axis"/>' +
      '<line x1="20" x2="' + (W - 20) + '" y1="20" y2="20" class="lvp-gridline"/><text x="22" y="16" class="lvp-svgt">100%</text>' +
      '<path d="' + path + '" class="lvp-line"/>' + dots + "</svg>";
    $("#lvp-history").innerHTML = '<div class="lvp-scroll"><table class="lvp-table"><thead><tr><th>When</th><th>Test</th><th>Score</th><th>Right / wrong / skipped</th><th>Time</th></tr></thead><tbody>' +
      at.map(function (a) {
        return "<tr><td>" + esc(new Date(a.finished).toLocaleString()) + "</td><td>" + esc(a.title) + "</td><td><b>" + num(a.total) + "</b> / " + a.max +
          "</td><td>" + a.right + " / " + a.wrong + " / " + a.skipped + "</td><td>" + fmtTime(a.timeUsed) + "</td></tr>";
      }).join("") + "</tbody></table></div>";
    var qs = C.get("questions", {}), bySub = {};
    Object.keys(qs).forEach(function (id) {
      var q = qs[id], b = bySub[q.s] || (bySub[q.s] = { right: 0, tried: 0 });
      b.tried++; if (q.last === "right") b.right++;
    });
    $("#lvp-bysub").innerHTML = '<div class="lvp-scroll"><table class="lvp-table"><thead><tr><th>Subject</th><th>Questions tried</th><th>Right on last try</th></tr></thead><tbody>' +
      Object.keys(bySub).map(function (s) { return "<tr><td>" + esc(subjectTitle(s)) + "</td><td>" + bySub[s].tried + "</td><td>" + pct(bySub[s].right, bySub[s].tried) + "%</td></tr>"; }).join("") +
      "</tbody></table></div>";
  }

  /* =============== RUNNER =============== */
  function testPage() {
    var p = new URLSearchParams(location.search), mode = p.get("mode") || "set", host = $("#lvp-run");
    var job;
    if (mode === "set") {
      var s = p.get("s"), t = p.get("t"), n = +p.get("n") || 1;
      job = loadTopic(s, t).then(function (list) {
        var sets = C.topicSets(list, 10), q = sets[n - 1] || [];
        return { key: "set:" + s + "/" + t + "/" + n, title: topicTitle(s, t) + " — Set " + n + (sets.length > 1 ? " of " + sets.length : ""), questions: q, minutes: Math.max(10, q.length * 3) };
      });
    } else if (mode === "subject") {
      var sub = p.get("s"), count = Math.min(65, +p.get("count") || 20);
      job = loadSubject(sub).then(function (list) {
        var seed = p.get("seed") || String(Date.now());
        var q = C.shuffle(list.sort(function (a, b) { return a.id < b.id ? -1 : 1; }), C.rng(seed)).slice(0, count);
        return { key: "subject:" + sub, title: subjectTitle(sub) + " — " + q.length + " random PYQs", questions: q, minutes: Math.max(10, q.length * 3), seed: seed };
      });
    } else if (mode === "wrong" || mode === "bookmarks") {
      var refs = mode === "wrong" ? C.wrongIds() : C.bookmarks();
      job = loadRefs(refs).then(function (q) {
        return { key: mode, title: mode === "wrong" ? "Redo my wrong ones (" + q.length + ")" : "Bookmarked questions (" + q.length + ")", questions: q, minutes: Math.max(10, q.length * 3) };
      });
    } else if (mode === "mock") {
      var m = +p.get("m") || 1;
      job = Promise.all([getJSON("data/blueprint.json"), loadAll()]).then(function (r) {
        return getMocks(r[0], r[1]);
      }).then(function (g) {
        if (!g.ready) throw new Error("The full mocks are not open yet — see the mocks page.");
        return { key: "mock:" + m, title: "GATE CSE full mock " + m, questions: g.mocks[m - 1].questions, minutes: 180, mock: true };
      });
    }
    if (!job) { host.innerHTML = '<p class="lvp-err">Unknown test.</p>'; return; }
    job.then(function (cfg) {
      document.title = cfg.title + " | Practice | Learn Visually";
      if (!cfg.questions.length) { host.innerHTML = '<div class="lvp-note">No questions here yet. <a href="index.html">Back to practice</a></div>'; return; }
      intro(host, cfg);
    }).catch(function (e) { host.innerHTML = '<div class="lvp-note lvp-err">' + esc(e.message) + ' <a href="index.html">Back to practice</a></div>'; });
  }

  function intro(host, cfg) {
    var qs = cfg.questions, marks = qs.reduce(function (a, q) { return a + C.marksOf(q); }, 0);
    var types = {}; qs.forEach(function (q) { types[q.type] = (types[q.type] || 0) + 1; });
    var unknown = qs.filter(function (q) { return q.marks == null; }).length;
    var saved = C.get("inprogress", null), resume = saved && saved.key === cfg.key && saved.ids.join() === qs.map(function (q) { return q.id; }).join();
    host.innerHTML = '<div class="lvp-intro"><h1>' + esc(cfg.title) + "</h1>" +
      '<ul class="lvp-facts"><li><b>' + qs.length + "</b> questions</li><li><b>" + marks + "</b> marks</li><li><b>" + cfg.minutes + "</b> minutes</li>" +
      Object.keys(types).map(function (k) { return "<li><b>" + types[k] + "</b> " + k + "</li>"; }).join("") + "</ul>" +
      '<h2>Marking (as in GATE)</h2><ul class="lvp-rules"><li>MCQ (one right option): wrong answer loses ⅓ of its marks (−⅓ for 1-mark, −⅔ for 2-mark).</li>' +
      "<li>MSQ (one or more right options): full marks only if you pick exactly the right set; no negative marks.</li>" +
      "<li>NAT (type a number): right if inside the official range; no negative marks.</li>" +
      (unknown ? "<li>" + unknown + " question(s) are from papers whose marks we could not confirm; they count as 1 mark here.</li>" : "") +
      "<li>Every question is a real previous-year question, reworded, with its paper and year shown.</li></ul>" +
      '<div class="lvp-actions">' + (resume ? '<button class="button primary" id="lvp-resume" type="button">Resume where you left</button>' : "") +
      '<button class="button' + (resume ? "" : " primary") + '" id="lvp-start" type="button">' + (resume ? "Start again" : "Start test") + "</button>" +
      '<a class="button lvp-ghost" href="index.html">Back</a></div></div>';
    $("#lvp-start").addEventListener("click", function () { exam(host, cfg, null); });
    if (resume) $("#lvp-resume").addEventListener("click", function () { exam(host, cfg, saved); });
  }

  function exam(host, cfg, saved) {
    var qs = cfg.questions, N = qs.length;
    var st = saved || {
      key: cfg.key, ids: qs.map(function (q) { return q.id; }), answers: new Array(N).fill(null), review: new Array(N).fill(false),
      visited: new Array(N).fill(false), times: new Array(N).fill(0), left: cfg.minutes * 60, cur: 0, started: new Date().toISOString()
    };
    var draft = null; // unsaved choice for the current question (GATE style: saved only on "Save & next" / "Mark for review")
    host.innerHTML =
      '<div class="lvp-exam">' +
      '<div class="lvp-bar"><div class="lvp-title">' + esc(cfg.title) + '</div><button type="button" class="lvp-chipbtn" id="lvp-calcbtn" aria-expanded="false">Calculator</button>' +
      '<div class="lvp-timer" role="timer" aria-live="off">Time left <b id="lvp-time"></b></div><button type="button" class="button primary" id="lvp-submit">Submit</button></div>' +
      '<div class="lvp-grid"><section class="lvp-qpane" aria-live="polite"><div id="lvp-q"></div>' +
      '<div class="lvp-qbtns"><button type="button" class="button lvp-ghost" id="lvp-prev">Previous</button>' +
      '<button type="button" class="button lvp-ghost" id="lvp-review">Mark for review &amp; next</button>' +
      '<button type="button" class="button lvp-ghost" id="lvp-clear">Clear response</button>' +
      '<button type="button" class="button primary" id="lvp-next">Save &amp; next</button></div></section>' +
      '<aside class="lvp-palette" aria-label="Question palette"><div class="lvp-legend">' +
      '<span><i class="lvp-dot ans"></i>Answered</span><span><i class="lvp-dot nans"></i>Not answered</span><span><i class="lvp-dot nv"></i>Not visited</span>' +
      '<span><i class="lvp-dot rev"></i>Marked for review</span><span><i class="lvp-dot revans"></i>Answered &amp; marked</span></div>' +
      '<div class="lvp-pgrid" id="lvp-pgrid"></div><div class="lvp-counts" id="lvp-counts"></div></aside></div>' +
      '<div class="lvp-calc" id="lvp-calc" hidden></div></div>';
    buildCalc($("#lvp-calc"));
    $("#lvp-calcbtn").addEventListener("click", function () {
      var c = $("#lvp-calc"), open = c.hidden; c.hidden = !open; this.setAttribute("aria-expanded", String(open));
      if (open) c.querySelector("input").focus();
    });
    var last = Date.now(), timerId;
    function tick() {
      var now = Date.now(), d = (now - last) / 1000; last = now;
      st.left -= d; st.times[st.cur] += d;
      $("#lvp-time").textContent = fmtTime(st.left);
      $("#lvp-time").parentNode.classList.toggle("low", st.left < 300);
      if (Math.round(st.left) % 5 === 0) persist();
      if (st.left <= 0) { finish(true); }
    }
    function persist() { C.put("inprogress", st); }
    function show(i) {
      st.cur = i; st.visited[i] = true; draft = st.answers[i] == null ? null : (Array.isArray(st.answers[i]) ? st.answers[i].slice() : st.answers[i]);
      var q = qs[i], m = C.marksOf(q), neg = C.penaltyOf(q);
      var head = '<div class="lvp-qhead"><span class="lvp-qn">Question ' + (i + 1) + " of " + N + '</span><span class="lvp-pill">' + esc(q.label) + "</span>" +
        '<span class="lvp-pill lvp-soft">' + q.type + "</span>" + '<span class="lvp-pill lvp-soft">+' + m + (neg ? " / −" + (m === 2 ? "⅔" : "⅓") : " / no negative") + "</span>" +
        (q.marks == null ? '<span class="lvp-muted" title="The paper\'s marks are not on record; counted as 1 mark">marks not on record</span>' : "") +
        '<button type="button" class="lvp-star" id="lvp-star" aria-pressed="' + C.isBookmarked(q.id) + '" title="Bookmark">' + (C.isBookmarked(q.id) ? "★" : "☆") + "</button></div>";
      var body = '<div class="lvp-qtext">' + q.q + "</div>";
      if (q.type === "NAT") {
        body += '<div class="lvp-nat"><label for="lvp-natin">Your answer</label><input id="lvp-natin" inputmode="decimal" autocomplete="off" value="' + esc(draft == null ? "" : draft) + '" />' +
          '<div class="lvp-keypad">' + ["7", "8", "9", "4", "5", "6", "1", "2", "3", "0", ".", "-", "⌫", "Clear"].map(function (k) { return '<button type="button" data-k="' + k + '">' + k + "</button>"; }).join("") + "</div></div>";
      } else {
        var multi = q.type === "MSQ";
        body += '<div class="lvp-opts" role="' + (multi ? "group" : "radiogroup") + '">' + q.options.map(function (o, k) {
          var on = multi ? (draft || []).indexOf(k) >= 0 : draft === k;
          return '<label class="lvp-opt' + (on ? " on" : "") + '"><input type="' + (multi ? "checkbox" : "radio") + '" name="lvp-o" value="' + k + '"' + (on ? " checked" : "") + " />" +
            '<span class="lvp-ol">' + String.fromCharCode(65 + k) + "</span><span>" + o + "</span></label>";
        }).join("") + "</div>" + (multi ? '<p class="lvp-muted">Pick every correct option.</p>' : "");
      }
      $("#lvp-q").innerHTML = head + body;
      $("#lvp-star").addEventListener("click", function () { var on = C.toggleBookmark(q); this.textContent = on ? "★" : "☆"; this.setAttribute("aria-pressed", String(on)); });
      if (q.type === "NAT") {
        var inp = $("#lvp-natin");
        inp.addEventListener("input", function () { inp.value = inp.value.replace(/[^0-9.\-]/g, ""); draft = inp.value; });
        $("#lvp-q").querySelector(".lvp-keypad").addEventListener("click", function (e) {
          var k = e.target.getAttribute("data-k"); if (!k) return;
          if (k === "⌫") inp.value = inp.value.slice(0, -1); else if (k === "Clear") inp.value = ""; else inp.value += k;
          draft = inp.value;
        });
      } else {
        $("#lvp-q").querySelectorAll("input[name=lvp-o]").forEach(function (inp) {
          inp.addEventListener("change", function () {
            if (q.type === "MSQ") draft = Array.prototype.filter.call($("#lvp-q").querySelectorAll("input[name=lvp-o]"), function (x) { return x.checked; }).map(function (x) { return +x.value; });
            else draft = +inp.value;
            $("#lvp-q").querySelectorAll(".lvp-opt").forEach(function (l) { l.classList.toggle("on", l.querySelector("input").checked); });
          });
        });
      }
      $("#lvp-prev").disabled = i === 0;
      palette();
      if (!reduceMotion) $("#lvp-q").animate([{ opacity: 0.4 }, { opacity: 1 }], { duration: 160 });
    }
    function commit() {
      var q = qs[st.cur], v = draft;
      if (Array.isArray(v) && !v.length) v = null;
      if (q.type === "NAT" && (v == null || String(v).trim() === "" || isNaN(parseFloat(v)))) v = null;
      st.answers[st.cur] = v;
    }
    function palette() {
      var c = { ans: 0, nans: 0, nv: 0, rev: 0, revans: 0 };
      $("#lvp-pgrid").innerHTML = qs.map(function (q, i) {
        var a = C.isAnswered(q, st.answers[i]), cls = !st.visited[i] ? "nv" : st.review[i] ? (a ? "revans" : "rev") : a ? "ans" : "nans";
        c[cls]++;
        return '<button type="button" class="lvp-pb ' + cls + (i === st.cur ? " cur" : "") + '" data-i="' + i + '" aria-label="Question ' + (i + 1) + '">' + (i + 1) + "</button>";
      }).join("");
      $("#lvp-counts").textContent = c.ans + c.revans + " answered · " + c.nans + " not answered · " + c.nv + " not visited · " + (c.rev + c.revans) + " marked";
    }
    $("#lvp-pgrid").addEventListener("click", function (e) { var i = e.target.getAttribute("data-i"); if (i != null) { show(+i); persist(); } });
    $("#lvp-next").addEventListener("click", function () { commit(); st.review[st.cur] = false; go(1); });
    $("#lvp-review").addEventListener("click", function () { commit(); st.review[st.cur] = true; go(1); });
    $("#lvp-clear").addEventListener("click", function () { draft = null; st.answers[st.cur] = null; show(st.cur); });
    $("#lvp-prev").addEventListener("click", function () { go(-1); });
    function go(d) { var i = st.cur + d; persist(); if (i >= 0 && i < N) show(i); else palette(); }
    $("#lvp-submit").addEventListener("click", function () {
      commit();
      var un = qs.filter(function (q, i) { return !C.isAnswered(q, st.answers[i]); }).length;
      if (confirm("Submit the test now?" + (un ? " " + un + " question(s) are not answered." : ""))) finish(false);
    });
    function finish(timeUp) {
      clearInterval(timerId);
      if (!timeUp) commit();
      var r = C.score(qs, st.answers), finished = new Date().toISOString();
      var att = { id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), key: cfg.key, title: cfg.title, started: st.started, finished: finished,
        total: r.total, max: r.max, right: r.right, wrong: r.wrong, skipped: r.skipped, timeUsed: cfg.minutes * 60 - Math.max(0, st.left),
        items: r.items.map(function (it, i) { return { id: it.id, s: qs[i].subject, t: qs[i].topic, state: it.state, got: it.got, time: Math.round(st.times[i]) }; }) };
      C.saveAttempt(att);
      try { localStorage.removeItem("lv-practice-inprogress"); } catch (e) { /* ignore */ }
      results(host, cfg, st, r, timeUp);
    }
    show(st.cur);
    $("#lvp-time").textContent = fmtTime(st.left);
    timerId = setInterval(tick, 1000);
    window.addEventListener("beforeunload", persist);
  }

  function answerText(q, a) {
    if (!C.isAnswered(q, a)) return "—";
    if (q.type === "NAT") return esc(a);
    var list = Array.isArray(a) ? a : [a];
    return list.map(function (k) { return String.fromCharCode(65 + k); }).join(", ");
  }
  function correctText(q) {
    if (q.type === "NAT") return q.nat.length > 1 && q.nat[0] !== q.nat[1] ? q.nat[0] + " to " + q.nat[1] : String(q.nat[0]);
    return (Array.isArray(q.answer) ? q.answer : [q.answer]).map(function (k) { return String.fromCharCode(65 + k); }).join(", ");
  }

  function results(host, cfg, st, r, timeUp) {
    var qs = cfg.questions;
    var subRows = Object.keys(r.bySubject).map(function (s) { var b = r.bySubject[s]; return "<tr><td>" + esc(subjectTitle(s)) + "</td><td>" + b.right + "</td><td>" + b.wrong + "</td><td>" + b.skip + "</td><td><b>" + num(b.got) + "</b> / " + b.max + "</td></tr>"; }).join("");
    var topRows = Object.keys(r.byTopic).map(function (k) { var b = r.byTopic[k], p = k.split("/"); return "<tr><td>" + esc(topicTitle(p[0], p[1])) + ' <span class="lvp-muted">' + esc(subjectTitle(p[0])) + "</span></td><td>" + b.right + "</td><td>" + b.wrong + "</td><td>" + b.skip + "</td><td><b>" + num(b.got) + "</b> / " + b.max + "</td></tr>"; }).join("");
    var timeUsed = st.times.reduce(function (a, b) { return a + b; }, 0);
    host.innerHTML = '<div class="lvp-result">' + (timeUp ? '<div class="lvp-note">Time is up — the test was submitted automatically.</div>' : "") +
      '<h1>' + esc(cfg.title) + '</h1><div class="lvp-scorecard"><div class="lvp-big"><b>' + num(r.total) + "</b><span>out of " + r.max + "</span></div>" +
      stat(r.right, "right") + stat(r.wrong, "wrong") + stat(r.skipped, "not answered") + stat(pct(r.right, r.right + r.wrong) + "%", "accuracy") + stat(fmtTime(timeUsed), "time used") + "</div>" +
      '<div class="lvp-actions"><a class="button primary" href="test.html?mode=wrong">Redo my wrong ones</a><a class="button lvp-ghost" href="index.html">Back to practice</a><a class="button lvp-ghost" href="history.html">History</a></div>' +
      '<h2>By subject</h2><div class="lvp-scroll"><table class="lvp-table"><thead><tr><th>Subject</th><th>Right</th><th>Wrong</th><th>Skipped</th><th>Marks</th></tr></thead><tbody>' + subRows + "</tbody></table></div>" +
      '<h2>By topic</h2><div class="lvp-scroll"><table class="lvp-table"><thead><tr><th>Topic</th><th>Right</th><th>Wrong</th><th>Skipped</th><th>Marks</th></tr></thead><tbody>' + topRows + "</tbody></table></div>" +
      '<h2>Solutions</h2><div class="lvp-filter" role="group" aria-label="Show"><button type="button" class="on" data-f="all">All</button><button type="button" data-f="wrong">Wrong</button><button type="button" data-f="skip">Not answered</button><button type="button" data-f="right">Right</button></div>' +
      '<ol class="lvp-review">' + qs.map(function (q, i) {
        var it = r.items[i];
        return '<li class="lvp-rcard ' + it.state + '" data-state="' + it.state + '"><div class="lvp-qhead"><span class="lvp-qn">Q' + (i + 1) + '</span><span class="lvp-pill">' + esc(q.label) + '</span><span class="lvp-pill lvp-soft">' + q.type + " · " + C.marksOf(q) + " mark" + (C.marksOf(q) > 1 ? "s" : "") + "</span>" +
          '<span class="lvp-verdict">' + (it.state === "right" ? "✓ +" + num(it.got) : it.state === "wrong" ? "✗ " + num(it.got) : "not answered") + "</span>" +
          '<span class="lvp-muted">' + fmtTime(st.times[i]) + '</span><button type="button" class="lvp-star" data-i="' + i + '" aria-pressed="' + C.isBookmarked(q.id) + '" title="Bookmark">' + (C.isBookmarked(q.id) ? "★" : "☆") + "</button></div>" +
          '<div class="lvp-qtext">' + q.q + "</div>" +
          (q.options ? '<ol class="lvp-ropts" type="A">' + q.options.map(function (o, k) {
            var right = (Array.isArray(q.answer) ? q.answer : [q.answer]).indexOf(k) >= 0, mine = (Array.isArray(st.answers[i]) ? st.answers[i] : [st.answers[i]]).indexOf(k) >= 0;
            return '<li class="' + (right ? "ok" : mine ? "bad" : "") + '">' + o + (right ? " <b>✓</b>" : mine ? " <b>✗ your pick</b>" : "") + "</li>";
          }).join("") + "</ol>" : "") +
          '<p><b>Your answer:</b> ' + answerText(q, st.answers[i]) + " · <b>Correct:</b> " + correctText(q) + "</p>" +
          '<details class="lvp-sol"><summary>Solution</summary><ol>' + (q.solution || []).map(function (s) { return "<li>" + s + "</li>"; }).join("") + "</ol>" +
          '<p class="lvp-muted">Topic: ' + topicLink(q.subject, q.topic) + "</p></details></li>";
      }).join("") + "</ol></div>";
    host.querySelector(".lvp-filter").addEventListener("click", function (e) {
      var f = e.target.getAttribute("data-f"); if (!f) return;
      this.querySelectorAll("button").forEach(function (b) { b.classList.toggle("on", b === e.target); });
      host.querySelectorAll(".lvp-rcard").forEach(function (c) { c.hidden = f !== "all" && c.getAttribute("data-state") !== f; });
    });
    host.querySelectorAll(".lvp-review .lvp-star").forEach(function (b) {
      b.addEventListener("click", function () { var on = C.toggleBookmark(qs[+b.getAttribute("data-i")]); b.textContent = on ? "★" : "☆"; b.setAttribute("aria-pressed", String(on)); });
    });
    window.scrollTo(0, 0);
  }

  function buildCalc(box) {
    box.innerHTML = '<div class="lvp-calchead">Calculator <button type="button" aria-label="Close calculator" data-c="close">×</button></div>' +
      '<input type="text" aria-label="Expression" autocomplete="off" /><div class="lvp-calcout" aria-live="polite">0</div><div class="lvp-calckeys">' +
      ["7", "8", "9", "÷", "sqrt(", "4", "5", "6", "×", "^", "1", "2", "3", "−", "(", "0", ".", "!", "+", ")", "log(", "ln(", "%", "C", "="].map(function (k) {
        return '<button type="button" data-c="' + k + '">' + (k === "sqrt(" ? "√" : k) + "</button>";
      }).join("") + "</div>";
    var inp = box.querySelector("input"), out = box.querySelector(".lvp-calcout");
    function run() { try { var v = C.calc(inp.value || "0"); out.textContent = isFinite(v) ? String(+v.toPrecision(12)) : "error"; } catch (e) { out.textContent = "error"; } }
    box.addEventListener("click", function (e) {
      var k = e.target.getAttribute("data-c"); if (!k) return;
      if (k === "close") { box.hidden = true; $("#lvp-calcbtn").setAttribute("aria-expanded", "false"); return; }
      if (k === "C") { inp.value = ""; out.textContent = "0"; return; }
      if (k === "=") { run(); return; }
      inp.value += k; inp.focus();
    });
    inp.addEventListener("keydown", function (e) { if (e.key === "Enter") run(); });
  }

  function init() {
    var page = document.body.getAttribute("data-lvp-page");
    if (page === "hub") hub();
    else if (page === "test") loadIndex().catch(function () { return []; }).then(testPage);
    else if (page === "mock") mockPage();
    else if (page === "history") historyPage();
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();
