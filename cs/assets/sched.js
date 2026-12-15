/* CPU-scheduling engine + lab widget shared by the OS scheduling pages.
   Port of the verified notes simulator (gate-notes notes-src/os2/sched.py):
   - ties: smaller key, then earlier arrival, then input order;
   - preemptive algorithms re-decide at every arrival and completion;
   - round robin puts processes that arrive during a slice in the queue BEFORE the preempted one.
   API:
     CSSched.run(procs, algo, opts) -> { segs:[{p,s,e,why,queue}], rows:[{n,at,bt,pr,ct,tat,wt,rt}], avg:{tat,wt,rt}, end, start }
       procs: [{n, at, bt, pr}]; algo: fcfs | sjf | srtf | ljf | lrtf | prio | prio-p | rr | hrrn
       opts: { q: quantum (rr), high: true if a larger priority number means higher priority }
     CSSched.lab(el, { algos:[...], algo, procs, q, high, presets:{name:{procs,algo,q,high}}, prio:bool })
*/
(function () {
  "use strict";
  var NAMES = {
    fcfs: "FCFS", sjf: "SJF (non-preemptive)", srtf: "SRTF (preemptive SJF)", ljf: "LJF", lrtf: "LRTF",
    prio: "Priority (non-preemptive)", "prio-p": "Priority (preemptive)", rr: "Round Robin", hrrn: "HRRN"
  };
  var PREEMPT = { srtf: 1, lrtf: 1, "prio-p": 1 };

  function cmp(a, b) {
    for (var i = 0; i < a.length; i++) { if (a[i] < b[i]) return -1; if (a[i] > b[i]) return 1; }
    return 0;
  }
  function fmt(x) { return Math.round(x * 100) / 100; }

  function run(procs, algo, opts) {
    opts = opts || {};
    var P = procs.map(function (p, i) { return { n: p.n, at: +p.at, bt: +p.bt, pr: +(p.pr || 0), i: i }; });
    var rem = {}, first = {}, ct = {}, segs = [], t = 0, done = 0;
    P.forEach(function (p) { rem[p.n] = p.bt; });
    var start = Math.min.apply(null, P.map(function (p) { return p.at; }));
    if (algo === "rr") {
      var q = Math.max(1, +opts.q || 1), rq = [], arrived = {};
      var admit = function (upto) {
        P.slice().sort(function (a, b) { return a.at - b.at || a.i - b.i; }).forEach(function (p) {
          if (!arrived[p.n] && p.at <= upto) { arrived[p.n] = 1; rq.push(p.n); }
        });
      };
      admit(t);
      while (done < P.length) {
        if (!rq.length) {
          var nxt = Math.min.apply(null, P.filter(function (p) { return !arrived[p.n]; }).map(function (p) { return p.at; }));
          segs.push({ p: "idle", s: t, e: nxt, why: "Nobody is in the ready queue, so the CPU is idle until the next arrival at t = " + nxt + ".", queue: "" });
          t = nxt; admit(t); continue;
        }
        var qs = rq.join(" → ");
        var n = rq.shift(), r = Math.min(q, rem[n]);
        if (!(n in first)) first[n] = t;
        var why = "Round robin takes the process at the <b>front</b> of the queue (" + qs + "). " + n + " runs for min(q = " + q + ", remaining " + rem[n] + ") = " + r + ".";
        segs.push({ p: n, s: t, e: t + r, why: why, queue: qs });
        t += r; rem[n] -= r;
        var before = rq.length;
        admit(t);
        var newcomers = rq.slice(before);
        if (rem[n] === 0) { ct[n] = t; done++; segs[segs.length - 1].why += " It finishes at t = " + t + "."; }
        else {
          rq.push(n);
          segs[segs.length - 1].why += " Not finished (" + rem[n] + " left), so it goes to the <b>back</b> of the queue" +
            (newcomers.length ? ", <i>after</i> " + newcomers.join(", ") + " who arrived by t = " + t : "") + ".";
        }
      }
    } else {
      var pre = !!PREEMPT[algo], hi = opts.high !== false, cur = null;
      var key = function (p) {
        switch (algo) {
          case "fcfs": return [p.at, p.i];
          case "sjf": return [p.bt, p.at, p.i];
          case "ljf": return [-p.bt, p.at, p.i];
          case "srtf": return [rem[p.n], p.at, p.i];
          case "lrtf": return [-rem[p.n], p.at, p.i];
          case "prio": case "prio-p": return [hi ? -p.pr : p.pr, p.at, p.i];
          case "hrrn": return [-(t - p.at + p.bt) / p.bt, p.bt, p.i];
        }
        return [p.i];
      };
      var label = function (p) {
        switch (algo) {
          case "fcfs": return p.n + "(AT " + p.at + ")";
          case "sjf": case "ljf": return p.n + "(BT " + p.bt + ")";
          case "srtf": case "lrtf": return p.n + "(rem " + rem[p.n] + ")";
          case "prio": case "prio-p": return p.n + "(pr " + p.pr + ")";
          case "hrrn": return p.n + "(RR " + fmt((t - p.at + p.bt) / p.bt) + ")";
        }
        return p.n;
      };
      var RULE = {
        fcfs: "FCFS picks the earliest arrival", sjf: "SJF picks the smallest burst", ljf: "LJF picks the largest burst",
        srtf: "SRTF picks the smallest remaining time", lrtf: "LRTF picks the largest remaining time",
        prio: "Priority picks the highest priority", "prio-p": "Preemptive priority picks the highest priority",
        hrrn: "HRRN picks the highest response ratio (W + S) / S"
      };
      while (done < P.length) {
        var ready = P.filter(function (p) { return p.at <= t && !(p.n in ct); });
        if (!ready.length) {
          var nx = Math.min.apply(null, P.filter(function (p) { return !(p.n in ct); }).map(function (p) { return p.at; }));
          segs.push({ p: "idle", s: t, e: nx, why: "No process has arrived yet, so the CPU is idle until t = " + nx + ".", queue: "" });
          t = nx; continue;
        }
        var chose = false, why = "";
        if (cur === null || pre || cur in ct) {
          var sorted = ready.slice().sort(function (a, b) { return cmp(key(a), key(b)); });
          var prev = cur;
          cur = sorted[0].n; chose = true;
          why = RULE[algo] + (algo === "prio" || algo === "prio-p" ? " (" + (hi ? "larger" : "smaller") + " number = higher)" : "") +
            ". Ready: " + sorted.map(label).join(", ") + " → <b>" + cur + "</b>.";
          if (pre && prev && prev !== cur && !(prev in ct)) why += " " + prev + " is <b>preempted</b>.";
          if (sorted.length > 1 && cmp(key(sorted[0]).slice(0, 1), key(sorted[1]).slice(0, 1)) === 0) why += " (Tie broken by earlier arrival, then by list order.)";
        }
        if (!(cur in first)) first[cur] = t;
        var step;
        if (pre) {
          var later = P.filter(function (p) { return p.at > t; }).map(function (p) { return p.at - t; });
          step = Math.min.apply(null, [rem[cur]].concat(later));
          if (algo === "lrtf") step = 1; /* the running job shrinks, so the largest may change every unit */
        } else step = rem[cur];
        var qsnap = ready.map(function (p) { return p.n; }).join(", ");
        var lastSeg = segs[segs.length - 1];
        if (lastSeg && lastSeg.p === cur && lastSeg.e === t) lastSeg.e = t + step;
        else segs.push({ p: cur, s: t, e: t + step, why: chose ? why : "", queue: qsnap });
        t += step; rem[cur] -= step;
        if (rem[cur] === 0) { ct[cur] = t; done++; cur = null; }
      }
      segs.forEach(function (s) { if (s.p !== "idle" && !s.why) s.why = s.p + " keeps the CPU."; });
    }
    var rows = P.map(function (p) {
      var tat = ct[p.n] - p.at;
      return { n: p.n, at: p.at, bt: p.bt, pr: p.pr, ct: ct[p.n], tat: tat, wt: tat - p.bt, rt: first[p.n] - p.at };
    });
    var k = rows.length, sum = function (f) { return rows.reduce(function (a, r) { return a + r[f]; }, 0); };
    return {
      segs: segs, rows: rows, start: start, end: t,
      avg: { tat: sum("tat") / k, wt: sum("wt") / k, rt: sum("rt") / k },
      sum: { tat: sum("tat"), wt: sum("wt"), rt: sum("rt") }
    };
  }

  /* ---------------- lab widget ---------------- */
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }

  function lab(el, cfg) {
    var algos = cfg.algos || ["fcfs"];
    var state = {
      algo: cfg.algo || algos[0], q: cfg.q || 2, high: cfg.high !== false,
      procs: (cfg.procs || [{ n: "P1", at: 0, bt: 4 }]).map(function (p) { return { n: p.n, at: p.at, bt: p.bt, pr: p.pr || 0 }; })
    };
    var showPr = function () { return cfg.prio || /prio/.test(state.algo); };
    el.classList.add("sch-lab");
    var presetHtml = cfg.presets ? '<label>Example <select class="sch-preset"><option value="">— pick —</option>' +
      Object.keys(cfg.presets).map(function (k) { return '<option value="' + esc(k) + '">' + esc(k) + "</option>"; }).join("") + "</select></label>" : "";
    el.innerHTML =
      '<div class="sch-row">' +
      (algos.length > 1 ? '<label>Algorithm <select class="sch-algo">' + algos.map(function (a) { return '<option value="' + a + '">' + NAMES[a] + "</option>"; }).join("") + "</select></label>" : '<span class="sch-alg1">' + NAMES[state.algo] + "</span>") +
      '<label class="sch-qwrap">Quantum <input type="number" class="sch-q" min="1" max="20"></label>' +
      '<label class="sch-hiwrap">Priority rule <select class="sch-hi"><option value="1">larger number = higher</option><option value="0">smaller number = higher</option></select></label>' +
      presetHtml + "</div>" +
      '<div class="cs-scroll"><table class="sch-in"><thead></thead><tbody></tbody></table></div>' +
      '<div class="sch-row"><button type="button" class="cs-btn sch-add">+ Add process</button><span class="sch-err" aria-live="polite"></span></div>' +
      '<div class="sch-queue" aria-live="polite"></div>' +
      '<div class="cs-scroll"><svg class="sch-gantt" role="img" aria-label="Gantt chart"></svg></div>' +
      '<div class="sch-stepper"></div>' +
      '<div class="cs-log sch-log" aria-live="polite"></div>' +
      '<div class="cs-scroll"><table class="sch-out"></table></div>' +
      '<div class="sch-avg"></div>';
    var $ = function (s) { return el.querySelector(s); };
    var algoSel = $(".sch-algo"), qIn = $(".sch-q"), hiSel = $(".sch-hi"), presetSel = $(".sch-preset");
    if (algoSel) algoSel.value = state.algo;
    qIn.value = state.q; hiSel.value = state.high ? "1" : "0";
    var R = null, stepper;

    function syncVis() {
      $(".sch-qwrap").style.display = state.algo === "rr" ? "" : "none";
      $(".sch-hiwrap").style.display = showPr() ? "" : "none";
    }
    function drawInputs() {
      var pr = showPr();
      $(".sch-in thead").innerHTML = "<tr><th>Process</th><th>Arrival (AT)</th><th>Burst (BT)</th>" + (pr ? "<th>Priority</th>" : "") + "<th></th></tr>";
      $(".sch-in tbody").innerHTML = state.procs.map(function (p, i) {
        return '<tr><td><span class="sch-dot sch-c' + (i % 6) + '"></span>' + esc(p.n) + "</td>" +
          '<td><input type="number" min="0" max="99" data-i="' + i + '" data-f="at" value="' + p.at + '" aria-label="' + esc(p.n) + ' arrival"></td>' +
          '<td><input type="number" min="1" max="99" data-i="' + i + '" data-f="bt" value="' + p.bt + '" aria-label="' + esc(p.n) + ' burst"></td>' +
          (pr ? '<td><input type="number" min="0" max="99" data-i="' + i + '" data-f="pr" value="' + p.pr + '" aria-label="' + esc(p.n) + ' priority"></td>' : "") +
          '<td><button type="button" class="sch-del" data-i="' + i + '" aria-label="Remove ' + esc(p.n) + '"' + (state.procs.length <= 1 ? " disabled" : "") + ">×</button></td></tr>";
      }).join("");
    }
    function colorOf(n) {
      var i = -1; state.procs.forEach(function (p, k) { if (p.n === n) i = k; });
      return i < 0 ? "sch-idle" : "sch-c" + (i % 6);
    }
    function recompute() {
      var bad = state.procs.some(function (p) { return !(p.bt >= 1) || !(p.at >= 0); });
      $(".sch-err").textContent = bad ? "Burst must be ≥ 1 and arrival ≥ 0." : "";
      if (bad) return;
      R = run(state.procs, state.algo, { q: state.q, high: state.high });
      stepper.reset();
    }
    function render(i) {
      if (!R) return;
      var segs = R.segs, endT = i > 0 ? segs[i - 1].e : R.start;
      /* gantt */
      var total = R.end - Math.min(0, R.start), unit = Math.max(14, Math.min(44, 620 / Math.max(total, 1)));
      var left = 6, W = left + total * unit + 24, H = 74, g = "";
      g += '<rect class="sch-track" x="' + left + '" y="10" width="' + total * unit + '" height="36" rx="6"/>';
      var ticks = {};
      ticks[0] = 1;
      for (var k = 0; k < i; k++) {
        var s = segs[k], x = left + s.s * unit, w = (s.e - s.s) * unit;
        g += '<rect class="sch-seg ' + (s.p === "idle" ? "sch-idle" : colorOf(s.p)) + (k === i - 1 ? " sch-new" : "") + '" x="' + (x + 0.5) + '" y="10" width="' + Math.max(w - 1, 1) + '" height="36" rx="4"/>';
        if (w >= 16) g += '<text class="sch-seglbl' + (s.p === "idle" ? " idle" : "") + '" x="' + (x + w / 2) + '" y="33" text-anchor="middle">' + esc(s.p === "idle" ? "idle" : s.p) + "</text>";
        ticks[s.s] = 1; ticks[s.e] = 1;
      }
      Object.keys(ticks).forEach(function (tk) { g += '<text class="sch-tick" x="' + (left + tk * unit) + '" y="62" text-anchor="middle">' + tk + "</text>"; });
      var svg = $(".sch-gantt");
      svg.setAttribute("viewBox", "0 0 " + W + " " + H); svg.setAttribute("width", W); svg.setAttribute("height", H);
      svg.innerHTML = g;
      /* queue line */
      var cur = i > 0 ? segs[i - 1] : null;
      $(".sch-queue").innerHTML = cur && cur.queue ? (state.algo === "rr" ? "Ready queue before this pick: <b>" : "Ready at t = " + cur.s + ": <b>") + esc(cur.queue) + "</b>" : "&nbsp;";
      /* log */
      $(".sch-log").innerHTML = !cur ? "Edit the table, then press <b>Step ▸</b>. Each step is one block of the Gantt chart." :
        "<b>t = " + cur.s + " → " + cur.e + ":</b> " + (cur.p === "idle" ? "" : "<b>" + esc(cur.p) + "</b> runs. ") + cur.why +
        (i === segs.length ? "<br><b>All processes done at t = " + R.end + ".</b>" : "");
      /* output table */
      var pr = showPr();
      var rows = R.rows.map(function (r) {
        var fin = r.ct <= endT && i > 0;
        var c = function (v) { return fin ? v : "·"; };
        return "<tr" + (fin ? ' class="fin"' : "") + "><td>" + esc(r.n) + "</td><td>" + r.at + "</td><td>" + r.bt + "</td>" + (pr ? "<td>" + r.pr + "</td>" : "") +
          "<td>" + c(r.ct) + "</td><td>" + c(r.tat) + "</td><td>" + c(r.wt) + "</td><td>" + c(r.rt) + "</td></tr>";
      }).join("");
      $(".sch-out").innerHTML = "<thead><tr><th>Process</th><th>AT</th><th>BT</th>" + (pr ? "<th>Pr</th>" : "") +
        '<th title="Completion time">CT</th><th title="Turnaround = CT − AT">TAT</th><th title="Waiting = TAT − BT">WT</th><th title="Response = first run − AT">RT</th></tr></thead><tbody>' + rows + "</tbody>";
      var doneAll = i === segs.length;
      var L = R.end - R.start, n = R.rows.length;
      $(".sch-avg").innerHTML = doneAll ?
        "<span>Avg TAT = " + R.sum.tat + "/" + n + " = <b>" + fmt(R.avg.tat) + "</b></span><span>Avg WT = " + R.sum.wt + "/" + n + " = <b>" + fmt(R.avg.wt) + "</b></span><span>Avg RT = " + R.sum.rt + "/" + n + " = <b>" + fmt(R.avg.rt) + "</b></span>" +
        "<span>Schedule length = " + L + "</span><span>Throughput = " + n + "/" + L + " = <b>" + fmt(n / L) + "</b> per unit</span>" :
        "<span>Rows fill in as each process completes. CT = completion, TAT = CT − AT, WT = TAT − BT, RT = first run − AT.</span>";
      if (typeof cfg.onRender === "function") cfg.onRender(R, i);
    }
    stepper = new window.CS.Stepper($(".sch-stepper"), { total: function () { return R ? R.segs.length : 0; }, render: render, speed: 900 });
    el.addEventListener("input", function (e) {
      var f = e.target.getAttribute("data-f");
      if (f) { state.procs[Number(e.target.getAttribute("data-i"))][f] = Number(e.target.value); recompute(); }
    });
    qIn.addEventListener("input", function () { state.q = Math.max(1, Number(qIn.value) || 1); recompute(); });
    hiSel.addEventListener("change", function () { state.high = hiSel.value === "1"; recompute(); });
    if (algoSel) algoSel.addEventListener("change", function () { state.algo = algoSel.value; syncVis(); drawInputs(); recompute(); });
    if (presetSel) presetSel.addEventListener("change", function () {
      var p = cfg.presets[presetSel.value]; if (!p) return;
      state.procs = p.procs.map(function (x) { return { n: x.n, at: x.at, bt: x.bt, pr: x.pr || 0 }; });
      if (p.algo && algos.indexOf(p.algo) >= 0) { state.algo = p.algo; if (algoSel) algoSel.value = p.algo; }
      if (p.q) { state.q = p.q; qIn.value = p.q; }
      if (p.high != null) { state.high = p.high; hiSel.value = p.high ? "1" : "0"; }
      syncVis(); drawInputs(); recompute();
    });
    $(".sch-add").addEventListener("click", function () {
      if (state.procs.length >= 8) return;
      var used = {}; state.procs.forEach(function (p) { used[p.n] = 1; });
      var k = 1; while (used["P" + k]) k++;
      var lastAt = state.procs.length ? state.procs[state.procs.length - 1].at : 0;
      state.procs.push({ n: "P" + k, at: lastAt + 1, bt: 3, pr: 1 });
      drawInputs(); recompute();
    });
    el.addEventListener("click", function (e) {
      var b = e.target.closest(".sch-del"); if (!b || state.procs.length <= 1) return;
      state.procs.splice(Number(b.getAttribute("data-i")), 1); drawInputs(); recompute();
    });
    syncVis(); drawInputs(); recompute();
    return { run: function () { return R; }, state: state, stepper: stepper };
  }

  window.CSSched = { run: run, lab: lab, names: NAMES, fmt: fmt };
})();
