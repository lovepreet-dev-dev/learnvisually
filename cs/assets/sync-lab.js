/* Learn Visually — CS: two-process synchronization lab (shared by the sync pages).
   CSSync.make(algo)  → engine: step one atomic line, explore every reachable state, check
                        mutual exclusion / progress / bounded waiting with counterexample orders.
   CSSync.lab(el, { algos, start }) → widget: algorithm + start-value pickers, code panels,
                        "give the CPU to" buttons, CS.Stepper replay, live log, checker table.
   An algorithm: { name, vars: { v: [possible start values] }, wait: [pcs where a process counts as waiting],
                   prog(i, j) → [ instructions ] } with instruction types
     rem  — remainder section (stepping it = "now I want the CS")
     set  — f(v, i) changes shared variables, then next line
     spin — while (c(v)) ; stays while c is true
     go   — g(v) may change variables and returns the next line index (same index = still waiting)
     cs   — the critical section (stepping it = leave the CS)
   The last line wraps round to line 0. Variables named f0/f1 are shown as flag[0]/flag[1], k0/k1 as key (P0)/key (P1). */
(function () {
  "use strict";

  function make(A) {
    var P = [A.prog(0, 1), A.prog(1, 0)];
    var CS = P.map(function (p) { for (var k = 0; k < p.length; k++) if (p[k].t === "cs") return k; return -1; });
    function inits() {
      var out = [{}];
      Object.keys(A.vars).forEach(function (n) {
        var nx = [];
        out.forEach(function (o) { A.vars[n].forEach(function (val) { var c = Object.assign({}, o); c[n] = val; nx.push(c); }); });
        out = nx;
      });
      return out.map(function (v) { return { pc: [0, 0], v: v }; });
    }
    function step(s, i) {
      var ins = P[i][s.pc[i]], v = Object.assign({}, s.v), pc = s.pc.slice(), note = "";
      if (ins.t === "spin") { if (ins.c(v, i)) note = "spin"; else pc[i]++; }
      else if (ins.t === "go") { var to = ins.g(v, i); if (to === pc[i]) note = "spin"; pc[i] = to; }
      else { if (ins.t === "set") ins.f(v, i); pc[i] = (pc[i] + 1) % P[i].length; }
      return { pc: pc, v: v, note: note };
    }
    function key(s) { return s.pc.join(",") + "|" + Object.keys(s.v).map(function (k) { return k + "=" + s.v[k]; }).join(","); }
    function inEntry(s, i) { return s.pc[i] > 0 && s.pc[i] < CS[i]; }
    function canReach(s0, allowed, goal) {
      var seen = {}, q = [s0]; seen[key(s0)] = 1;
      while (q.length) {
        var s = q.shift(); if (goal(s)) return true;
        allowed.forEach(function (i) { var n = step(s, i), k = key(n); if (!seen[k]) { seen[k] = 1; q.push(n); } });
      }
      return false;
    }
    function check() {
      var seen = {}, par = {}, Q = [], states = [];
      inits().forEach(function (s) { var k = key(s); seen[k] = s; par[k] = null; Q.push(s); states.push(s); });
      while (Q.length) {
        var s = Q.shift();
        for (var i = 0; i < 2; i++) { var n = step(s, i), k = key(n); if (!(k in seen)) { seen[k] = n; par[k] = { from: key(s), who: i }; Q.push(n); states.push(n); } }
      }
      function trace(k) { var out = []; while (par[k]) { out.unshift(par[k].who); k = par[k].from; } return { init: seen[k], steps: out }; }
      var res = { states: states.length };
      var me = states.filter(function (s) { return s.pc[0] === CS[0] && s.pc[1] === CS[1]; })[0];
      res.me = me ? { ok: false, why: "both processes are inside the critical section together", tr: trace(key(me)) } : { ok: true };
      var dead = states.filter(function (s) {
        return inEntry(s, 0) && inEntry(s, 1) && !canReach(s, [0, 1], function (x) { return x.pc[0] === CS[0] || x.pc[1] === CS[1]; });
      })[0];
      var blocked = null, bi = -1;
      [0, 1].forEach(function (i) {
        if (blocked) return; var j = 1 - i;
        blocked = states.filter(function (s) { return s.pc[j] === 0 && inEntry(s, i) && !canReach(s, [i], function (x) { return x.pc[i] === CS[i]; }); })[0] || null;
        if (blocked) bi = i;
      });
      if (dead) res.pr = { ok: false, why: "deadlock — both want to enter and neither can ever get in", tr: trace(key(dead)) };
      else if (blocked) res.pr = { ok: false, why: "P" + bi + " can never enter the empty critical section although P" + (1 - bi) + " is not interested", tr: trace(key(blocked)) };
      else res.pr = { ok: true };
      /* bounded waiting: while Pi waits (and keeps getting the CPU), Pj enters the CS twice */
      res.bw = { ok: true };
      [0, 1].forEach(function (i) {
        if (!res.bw.ok) return; var j = 1 - i;
        states.forEach(function (s0) {
          if (!res.bw.ok || A.wait.indexOf(s0.pc[i]) < 0) return;
          var sn = {}, q = [{ s: s0, c: 0, f: 0, path: [] }]; sn[key(s0) + "#0#0"] = 1;
          while (q.length) {
            var it = q.shift();
            if (it.c >= 2 && it.f) { var t = trace(key(s0)); res.bw = { ok: false, why: "P" + j + " enters the critical section twice while P" + i + " is waiting and keeps trying", tr: { init: t.init, steps: t.steps.concat(it.path) } }; return; }
            [i, j].forEach(function (w) {
              var n = step(it.s, w);
              if (w === i && A.wait.indexOf(n.pc[i]) < 0) return;
              var c = Math.min(2, it.c + (w === j && n.pc[j] === CS[j] && it.s.pc[j] !== CS[j] ? 1 : 0)), f = it.f || (w === i && it.c >= 1 ? 1 : 0), k = key(n) + "#" + c + "#" + f;
              if (!sn[k]) { sn[k] = 1; q.push({ s: n, c: c, f: f, path: it.path.concat([w]) }); }
            });
          }
        });
      });
      return res;
    }
    return { P: P, CS: CS, inits: inits, step: step, check: check, inEntry: inEntry };
  }

  function vname(n) { return n.replace(/^f(\d)$/, "flag[$1]").replace(/^k(\d)$/, "key (P$1)").replace(/^my(\d)$/, "my (P$1)"); }

  function lab(root, cfg) {
    var esc = window.CS.esc, ALGOS = cfg.algos;
    root.innerHTML =
      '<div class="ps-row"><label>Algorithm <select class="ps-algo" style="width:auto"></select></label>' +
      '<label>Start values <select class="ps-init" style="width:auto"></select></label></div>' +
      '<div class="ps-vars" aria-live="polite"></div><div class="ps-procs"></div><p class="ps-both"></p>' +
      '<div class="ps-drive"></div><div class="ps-step"></div><div class="cs-log ps-log" aria-live="polite"></div>' +
      '<div class="ps-row" style="margin-top:16px"><button type="button" class="cs-btn ps-check-btn">Check all three requirements</button></div><div class="ps-out"></div>';
    function $(c) { return root.querySelector(c); }
    var algoSel = $(".ps-algo"), initSel = $(".ps-init");
    Object.keys(ALGOS).forEach(function (k) { algoSel.insertAdjacentHTML("beforeend", '<option value="' + k + '">' + esc(ALGOS[k].name) + "</option>"); });
    algoSel.value = cfg.start || Object.keys(ALGOS)[0];
    var M, inits, sched = [], states = [], st = null, traceNote = "", lastRes = null;
    function vtxt(v) { return Object.keys(v).map(function (k) { return vname(k) + " = " + v[k]; }); }
    function loadAlgo() {
      M = make(ALGOS[algoSel.value]); inits = M.inits();
      initSel.innerHTML = inits.map(function (s, i) { return '<option value="' + i + '">' + esc(vtxt(s.v).join(", ")) + "</option>"; }).join("");
      initSel.disabled = inits.length < 2;
      $(".ps-out").innerHTML = ""; traceNote = ""; lastRes = null;
      setRun(inits[0], []);
    }
    function setRun(s0, list) {
      var idx = inits.findIndex(function (s) { return JSON.stringify(s.v) === JSON.stringify(s0.v); });
      initSel.value = String(Math.max(0, idx));
      sched = []; states = [{ s: s0, who: -1 }];
      list.forEach(push);
      if (st) st.go(sched.length);
    }
    function push(i) { var prev = states[states.length - 1].s, n = M.step(prev, i); sched.push(i); states.push({ s: n, who: i, prev: prev }); }
    function where(s, i) {
      var pc = s.pc[i];
      if (pc === M.CS[i]) return ["in the critical section", "ps-st-in"];
      if (pc === 0) return ["in remainder (not interested)", "ps-st-rem"];
      return [pc < M.CS[i] ? "entry section" : "exit section", "ps-st-wait"];
    }
    function render(k) {
      var e = states[k], s = e.s, live = k === sched.length, prevV = e.prev ? e.prev.v : null;
      $(".ps-vars").innerHTML = Object.keys(s.v).map(function (n) {
        return "<span" + (prevV && prevV[n] !== s.v[n] ? ' class="chg"' : "") + ">" + esc(vname(n)) + " = " + s.v[n] + "</span>";
      }).join("");
      $(".ps-procs").innerHTML = [0, 1].map(function (i) {
        var w = where(s, i);
        return '<div class="ps-proc' + (e.who === i ? " act" : "") + '"><h4><span><span class="sch-dot sch-c' + i + '"></span>P' + i + '</span><small class="' + w[1] + '">' + w[0] + '</small></h4><div class="ps-code">' +
          M.P[i].map(function (ins, j) { return '<div class="' + (j === s.pc[i] ? "at" : "") + (ins.t === "cs" ? " cs" : "") + '">' + (j === s.pc[i] ? "▶ " : "  ") + esc(ins.s) + "</div>"; }).join("") + "</div></div>";
      }).join("");
      var both = s.pc[0] === M.CS[0] && s.pc[1] === M.CS[1];
      $(".ps-both").textContent = both ? "⚠ Both processes are inside the critical section — mutual exclusion is broken!" : "";
      var h = '<span class="ps-hint">Give the CPU to:</span>';
      [0, 1].forEach(function (i) { h += '<button type="button" class="cs-btn" data-run="' + i + '"' + (live ? "" : " disabled") + ">▶ P" + i + "</button>"; });
      h += '<button type="button" class="cs-btn" data-undo="1"' + (live && sched.length ? "" : " disabled") + ">↶ Undo</button>";
      if (!live) h += '<span class="ps-hint">(replaying — step to the end to keep driving)</span>';
      $(".ps-drive").innerHTML = h;
      var log = $(".ps-log");
      if (k === 0) { log.innerHTML = "Start: " + esc(vtxt(s.v).join(", ")) + ". Both processes are in their remainder section. Press <b>▶ P0</b> or <b>▶ P1</b> to run one line."; return; }
      var i = e.who, ins = M.P[i][e.prev.pc[i]], msg, ch = [];
      Object.keys(s.v).forEach(function (n) { if (e.prev.v[n] !== s.v[n]) ch.push(esc(vname(n)) + ": " + e.prev.v[n] + " → <b>" + s.v[n] + "</b>"); });
      var chs = ch.length ? " (" + ch.join(", ") + ")" : "";
      if (ins.t === "rem") msg = "leaves its remainder section — it now <b>wants</b> the critical section.";
      else if (ins.t === "cs") msg = "<b>leaves the critical section</b>.";
      else if (ins.t === "set") msg = "runs <code>" + esc(ins.s) + "</code>" + chs + ".";
      else if (s.note === "spin") msg = "runs <code>" + esc(ins.s) + "</code>" + chs + " — it must <b>keep waiting</b> (busy waiting).";
      else if (s.pc[i] === M.CS[i]) msg = "runs <code>" + esc(ins.s) + "</code>" + chs + " — the way is clear, it <b>enters the critical section</b>.";
      else msg = "runs <code>" + esc(ins.s) + "</code>" + chs + " and moves on to <code>" + esc(M.P[i][s.pc[i]].s) + "</code>.";
      log.innerHTML = "<b>Step " + k + ":</b> P" + i + " " + msg + (both ? ' <span class="ps-bad">Both are inside now.</span>' : "") +
        (traceNote && k === sched.length ? '<br><span class="ps-bad">Checker: ' + esc(traceNote) + ".</span> Keep pressing ▶ P0 / ▶ P1 to convince yourself." : "");
    }
    loadAlgo();
    st = new window.CS.Stepper($(".ps-step"), { total: function () { return sched.length; }, render: render, speed: 1000 });
    algoSel.addEventListener("change", loadAlgo);
    initSel.addEventListener("change", function () { traceNote = ""; setRun(inits[Number(this.value)], []); });
    $(".ps-drive").addEventListener("click", function (ev) {
      var b = ev.target.closest("button"); if (!b || b.disabled) return;
      traceNote = "";
      if (b.hasAttribute("data-undo")) { sched.pop(); states.pop(); } else push(Number(b.getAttribute("data-run")));
      st.go(sched.length);
    });
    $(".ps-check-btn").addEventListener("click", function () {
      var r = M.check(); lastRes = r;
      var rows = [["Mutual exclusion", r.me, "me"], ["Progress", r.pr, "pr"], ["Bounded waiting", r.bw, "bw"]];
      $(".ps-out").innerHTML = '<p style="margin:10px 0 0">Checked all <b>' + r.states + "</b> reachable states of <b>" + esc(ALGOS[algoSel.value].name) + '</b>.</p><div class="cs-scroll"><table class="ps-check"><tr><th>Requirement</th><th>Result</th><th>Evidence</th></tr>' +
        rows.map(function (x) {
          var n = x[1].ok ? 0 : x[1].tr.steps.length;
          return "<tr><td>" + x[0] + '</td><td class="' + (x[1].ok ? 'ps-ok">✓ holds' : 'ps-bad">✗ fails') + "</td><td>" +
            (x[1].ok ? "no reachable state breaks it" : esc(x[1].why) + ' <button type="button" class="cs-btn" data-tr="' + x[2] + '">Show me (' + n + " step" + (n === 1 ? "" : "s") + ")</button>") + "</td></tr>";
        }).join("") + "</table></div>";
    });
    $(".ps-out").addEventListener("click", function (ev) {
      var b = ev.target.closest("[data-tr]"); if (!b || !lastRes) return;
      var r = lastRes[b.getAttribute("data-tr")];
      traceNote = r.why; setRun(r.tr.init, r.tr.steps); st.reset();
      $(".ps-log").innerHTML += "<br>Loaded the order " + r.tr.steps.map(function (i) { return "P" + i; }).join(" → ") + " — press <b>Play</b> or <b>Step ▸</b>.";
      root.scrollIntoView({ behavior: "smooth", block: "start" });
    });
    return { make: make };
  }

  window.CSSync = { make: make, lab: lab };
})();
