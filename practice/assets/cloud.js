/* Optional account for practice progress: Google sign-in + sync with Supabase (project "learnvisually", Mumbai).
   Loaded by practice-core.js. Plain fetch calls, no library. The browser copy (localStorage, lv-practice-*) stays the
   one the pages read; this file only keeps it and the account equal
   (attempts with every answer and time, bookmarks, exam + daily goal, unfinished sets), so practice works signed out, offline, or with
   Supabase down. Merge rules: LVPCore.syncPlan. Tables + access rules: supabase/migrations/.
   The key below is a publishable one: it is meant to be public, Row Level Security protects the rows. */
(function () {
  "use strict";
  var C = window.LVPCore;
  if (!C || !window.fetch) return;
  var URL_ = "https://aezonbcneaszikaktbol.supabase.co", KEY = "sb_publishable_Ugl1nVBW8uqsQApfhFOLAQ_2ld9Be96";
  var RECHECK = 2 * 60 * 1000; // with nothing new here, look for changes from other devices at most this often
  var COLS = "id,key,title,mode,started,finished,total,max_marks,right_n,wrong_n,skipped_n,time_used,peeked,items";
  var page = document.body.getAttribute("data-lvp-page"), panel = null, message = "", timer = 0;

  /* ---------- requests ---------- */
  function fail(r, body) {
    var e = new Error((body && (body.msg || body.message || body.error_description)) || "Error " + r.status);
    e.status = r.status; return e;
  }
  function call(path, opt) {
    opt = opt || {};
    var h = { apikey: KEY };
    if (opt.token) h.Authorization = "Bearer " + opt.token;
    if (opt.body) h["Content-Type"] = "application/json";
    if (opt.prefer) h.Prefer = opt.prefer;
    return fetch(URL_ + path, { method: opt.method || "GET", headers: h, body: opt.body ? JSON.stringify(opt.body) : undefined })
      .then(function (r) {
        return r.text().then(function (txt) {
          var body = null; try { body = txt ? JSON.parse(txt) : null; } catch (e) { /* not JSON */ }
          if (!r.ok) throw fail(r, body);
          return { body: body, range: r.headers.get("content-range") };
        });
      });
  }

  /* ---------- sign-in (OAuth code flow with PKCE) ---------- */
  function b64url(bytes) { return btoa(String.fromCharCode.apply(null, bytes)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""); }
  function saveSession(b) {
    var s = { access: b.access_token, refresh: b.refresh_token, expires: Date.now() + b.expires_in * 1000, user: { id: b.user.id, email: b.user.email || "" } };
    C.put("auth", s); return s;
  }
  function signIn() {
    say("Opening Google…");
    call("/auth/v1/settings").then(function (r) {
      if (!r.body.external.google) throw new Error("Google sign-in is not switched on yet. Your progress is still saved in this browser.");
      var verifier = b64url(crypto.getRandomValues(new Uint8Array(48)));
      return crypto.subtle.digest("SHA-256", new TextEncoder().encode(verifier)).then(function (d) {
        C.put("pkce", verifier);
        location.assign(URL_ + "/auth/v1/authorize?provider=google&code_challenge_method=s256&code_challenge=" + b64url(new Uint8Array(d)) +
          "&redirect_to=" + encodeURIComponent(location.origin + location.pathname));
      });
    }).catch(function (e) { say(e.message); });
  }
  /* back from Google: ?code=… or ?error=… (only looked at if this browser started a sign-in) */
  function finishSignIn() {
    var verifier = C.get("pkce", null), q = new URLSearchParams(location.search), h = new URLSearchParams(location.hash.slice(1));
    var code = q.get("code"), err = q.get("error_description") || q.get("error") || h.get("error_description") || h.get("error");
    if (!verifier || (!code && !err)) return Promise.resolve();
    C.remove("pkce");
    window.history.replaceState(null, "", location.pathname);
    if (err) { message = "Sign-in did not finish: " + err; return Promise.resolve(); }
    return call("/auth/v1/token?grant_type=pkce", { method: "POST", body: { auth_code: code, code_verifier: verifier } })
      .then(function (r) { saveSession(r.body); C.put("synced-at", 0); }, function (e) { message = "Sign-in did not finish: " + e.message; });
  }
  function freshToken() {
    var s = C.get("auth", null);
    if (!s) return Promise.reject(new Error("Signed out"));
    if (s.expires - Date.now() > 60000) return Promise.resolve(s.access);
    return call("/auth/v1/token?grant_type=refresh_token", { method: "POST", body: { refresh_token: s.refresh } }).then(function (r) { return saveSession(r.body).access; },
      function (e) {
        if (e.status >= 400 && e.status < 500 && e.status !== 429) { C.remove("auth"); throw new Error("Your sign-in has expired. Please sign in again."); }
        throw e;
      });
  }
  function signOut() {
    if (!confirm("Sign out? Your progress stays in your account and is removed from this browser.")) return;
    say("Saving, then signing out…");
    sync().then(function (r) { return !r.failed; }, function () { return false; }).then(function (saved) {
      var s = C.get("auth", null);
      return (s ? call("/auth/v1/logout?scope=local", { method: "POST", token: s.access }).catch(function () { /* the token expires by itself */ }) : Promise.resolve()).then(function () {
        C.remove("auth"); C.remove("synced-at");
        if (saved) { ["attempts", "questions", "bookmarks", "sync", "profile", "resume", "resume-at", "daily"].forEach(C.remove); location.reload(); }
        else say("Signed out. The last sync did not finish, so your progress was kept in this browser.");
      });
    });
  }

  /* ---------- rows ---------- */
  function int(x) { return Math.max(0, Math.round(+x || 0)); }
  function iso(x) { var d = new Date(x); return isNaN(d) ? null : d.toISOString(); }
  function toRow(a) {
    return { id: a.id, key: a.key, title: a.title, mode: a.mode || null, started: iso(a.started), finished: iso(a.finished), total: a.total, max_marks: a.max,
      right_n: int(a.right), wrong_n: int(a.wrong), skipped_n: int(a.skipped), time_used: int(a.timeUsed), peeked: a.peeked == null ? null : int(a.peeked), items: a.items };
  }
  function fromRow(r) {
    var a = { id: r.id, key: r.key, title: r.title, started: iso(r.started), finished: iso(r.finished), total: r.total, max: r.max_marks,
      right: r.right_n, wrong: r.wrong_n, skipped: r.skipped_n, timeUsed: r.time_used, items: r.items };
    if (r.mode) a.mode = r.mode;
    if (r.peeked != null) a.peeked = r.peeked;
    return a;
  }
  /* every row, page by page; throws rather than return a short list, because missing rows would look deleted */
  function readAll(token, query, order) {
    var out = [];
    function next() {
      return call("/rest/v1/" + query + "&order=" + order + "&limit=1000&offset=" + out.length, { token: token, prefer: "count=exact" }).then(function (r) {
        var total = +String(r.range).split("/")[1];
        out = out.concat(r.body);
        if (out.length === total) return out;
        if (!r.body.length || !(total >= 0)) throw new Error("The account list came back incomplete");
        return next();
      });
    }
    return next();
  }
  function insert(token, table, conflict, rows) {
    return call("/rest/v1/" + table + "?on_conflict=" + conflict, { method: "POST", token: token, prefer: "resolution=ignore-duplicates,return=minimal", body: rows });
  }
  /* in batches; if the server refuses a batch, its rows go one by one so that one bad (imported) row cannot block the rest */
  function insertAll(token, table, conflict, rows) {
    var done = [], failed = 0, i = 0;
    function next() {
      if (i >= rows.length) return Promise.resolve({ done: done, failed: failed });
      var part = rows.slice(i, i += 50);
      return insert(token, table, conflict, part).then(function () { done = done.concat(part); }, function (e) {
        if (e.status !== 400) throw e;
        return part.reduce(function (p, row) {
          return p.then(function () { return insert(token, table, conflict, [row]); }).then(function () { done.push(row); },
            function (e2) { if (e2.status !== 400) throw e2; failed++; });
        }, Promise.resolve());
      }).then(next);
    }
    return next();
  }
  function inList(ids) { return "in.(" + ids.map(function (x) { return encodeURIComponent('"' + String(x).replace(/(["\\])/g, "\\$1") + '"'); }).join(",") + ")"; }
  function chunks(list, n) { var o = []; for (var i = 0; i < list.length; i += n) o.push(list.slice(i, i + n)); return o; }
  function each(list, fn) { return list.reduce(function (p, x) { return p.then(function () { return fn(x); }); }, Promise.resolve()); }

  /* ---------- settings and unfinished sets: one row per user; newer settings win, unfinished sets merge one by one ---------- */
  function syncState(token) {
    return call("/rest/v1/practice_profile?select=exam,daily_goal,settings_at,resume", { token: token }).then(function (r) {
      var far = r.body[0] || null, p = C.get("profile", null), farAt = far && far.settings_at ? new Date(far.settings_at).toISOString() : "";
      var changed = false;
      if (farAt && farAt > ((p && p.at) || "")) { p = { exam: far.exam, goal: far.daily_goal, at: farAt }; C.put("profile", p); changed = true; }
      var here = C.resumeAll(), both = C.mergeResume(here, C.cleanResume(far && far.resume));
      if (stable(both) !== stable(here)) { C.put("resume", both); changed = true; }
      var sameSettings = !p || !p.at || p.at === farAt;
      if (sameSettings && stable(both) === stable((far && far.resume) || {})) return changed;
      var now = C.profile();
      return call("/rest/v1/practice_profile?on_conflict=user_id", { method: "POST", token: token, prefer: "resolution=merge-duplicates,return=minimal",
        body: { exam: now.exam, daily_goal: now.goal, settings_at: now.at || null, resume: both } }).then(function () { return changed; });
    });
  }
  function stable(x) { // JSON with sorted keys: the database does not keep the order of keys
    if (Array.isArray(x)) return "[" + x.map(stable).join(",") + "]";
    if (x && typeof x === "object") return "{" + Object.keys(x).sort().map(function (k) { return JSON.stringify(k) + ":" + stable(x[k]); }).join(",") + "}";
    return JSON.stringify(x === undefined ? null : x);
  }

  /* ---------- sync ---------- */
  function sync() {
    // one tab at a time, so two tabs never refresh the same token or merge over each other
    return navigator.locks ? navigator.locks.request("lv-practice-sync", syncNow) : syncNow();
  }
  function syncNow() {
    var switched = false, token, user, base, plan, pulled = [], remoteIds, remoteMarks, pushed, marked;
    return freshToken().then(function (t) {
      token = t; user = C.get("auth").user.id; base = C.get("sync", null);
      if (base && base.user !== user) { C.setAside(base.user); base = null; switched = true; }
      if (C.takeBack(user)) switched = true;
      if (!base || !base.clear || base.user !== user) return;
      return call("/rest/v1/practice_attempts?user_id=eq." + user, { method: "DELETE", token: token })
        .then(function () { return call("/rest/v1/practice_bookmarks?user_id=eq." + user, { method: "DELETE", token: token }); })
        .then(function () { return call("/rest/v1/practice_profile?user_id=eq." + user, { method: "DELETE", token: token }); })
        .then(function () { base = { user: user, attempts: [], bookmarks: [] }; C.put("sync", base); });
    }).then(function () { return readAll(token, "practice_attempts?select=id", "id"); })
      .then(function (r) { remoteIds = r.map(function (x) { return x.id; }); return readAll(token, "practice_bookmarks?select=id:question_id,s:subject,t:topic", "question_id"); })
      .then(function (r) {
        remoteMarks = r;
        plan = C.syncPlan(C.get("attempts", []), C.get("bookmarks", null), base, user, remoteIds, remoteMarks);
        return insertAll(token, "practice_attempts", "user_id,id", plan.push.map(toRow));
      }).then(function (r) {
        pushed = r;
        return insertAll(token, "practice_bookmarks", "user_id,question_id", plan.markAdd.map(function (b) { return { question_id: b.id, subject: b.s, topic: b.t }; }));
      }).then(function (r) {
        marked = r;
        return each(chunks(plan.markDel, 50), function (ids) { return call("/rest/v1/practice_bookmarks?question_id=" + inList(ids), { method: "DELETE", token: token }); });
      }).then(function () {
        return each(chunks(plan.pull, 50), function (ids) {
          return call("/rest/v1/practice_attempts?select=" + COLS + "&id=" + inList(ids), { token: token }).then(function (r) { pulled = pulled.concat(r.body.map(fromRow).map(C.cleanAttempt).filter(Boolean)); });
        });
      }).then(function () {
        // no waiting from here on: read the browser copy again (it may have changed meanwhile) and write the result
        var now = C.get("sync", null);
        if (now && now.clear) return { changed: false, failed: 0 }; // "Clear all" was pressed meanwhile; the next sync does it
        var drop = toSet(plan.drop), markDrop = toSet(plan.markDrop), local = C.get("attempts", []), have = {}, marks = C.get("bookmarks", []), haveMark = {};
        var kept = local.filter(function (a) { have[a.id] = 1; return !drop[a.id]; });
        var fresh = pulled.filter(function (a) { return !have[a.id]; });
        var keptMarks = marks.filter(function (b) { haveMark[b.id] = 1; return !markDrop[b.id]; });
        var freshMarks = plan.markPull.filter(function (b) { return !haveMark[b.id]; });
        var changed = fresh.length + freshMarks.length > 0 || kept.length < local.length || keptMarks.length < marks.length;
        if (changed) {
          var all = kept.concat(fresh).sort(C.byFinished);
          C.put("attempts", all);
          C.put("questions", C.questionsFrom(all, kept.length < local.length ? {} : C.get("questions", {})));
          C.put("bookmarks", keptMarks.concat(freshMarks));
        }
        var gone = toSet(plan.markDel);
        C.put("sync", { user: user, attempts: remoteIds.concat(pushed.done.map(function (x) { return x.id; })),
          bookmarks: remoteMarks.map(function (b) { return b.id; }).filter(function (id) { return !gone[id]; }).concat(marked.done.map(function (x) { return x.question_id; })) });
        return syncState(token).then(function (moved) {
          C.put("synced-at", Date.now());
          return { changed: changed || moved || switched, failed: pushed.failed + marked.failed };
        });
      });
  }
  function toSet(list) { var o = {}; list.forEach(function (x) { o[x] = 1; }); return o; }
  function pending() {
    var b = C.get("sync", null), a = C.get("auth", null);
    if (!b || !a || b.user !== a.user.id || b.clear) return true;
    var synced = C.get("synced-at", 0); // settings or an unfinished set changed since the last sync
    if (C.get("resume-at", 0) > synced || Date.parse((C.get("profile", null) || {}).at || 0) > synced) return true;
    var A = toSet(b.attempts), M = toSet(b.bookmarks), marks = C.get("bookmarks", []);
    return marks.length !== b.bookmarks.length || marks.some(function (x) { return !M[x.id]; }) || C.get("attempts", []).some(function (x) { return !A[x.id]; });
  }
  function run() {
    if (!C.get("auth", null)) return;
    say("Syncing…");
    sync().then(function (r) {
      // pages that show totals reload once with the new data; it cannot loop, the next sync finds nothing new
      if (r.changed && (page === "home" || page === "progress")) { location.reload(); return; }
      say(r.failed ? r.failed + " item(s) could not be saved to your account. They are still in this browser." : "");
    }, function (e) { say(C.get("auth", null) ? "Not synced (" + e.message + "). Your progress is safe in this browser." : e.message); });
  }

  /* ---------- account panel (progress page) ---------- */
  function button(text, fn, cls) {
    var b = document.createElement("button"); b.type = "button"; b.className = "btn " + (cls || "btn-quiet"); b.textContent = text;
    b.addEventListener("click", fn); return b;
  }
  function say(text) { message = text; draw(); }
  function draw() {
    if (!panel) return;
    var s = C.get("auth", null), at = C.get("synced-at", 0), h = document.createElement("h2"), text = document.createElement("p"), row = document.createElement("div"), note = document.createElement("p");
    panel.textContent = "";
    row.className = "row"; note.className = "note"; note.setAttribute("role", "status");
    if (s) {
      h.textContent = "Saved to your account";
      text.textContent = "Signed in as " + (s.user.email || "your Google account") + ". Scores, answers, bookmarks, unfinished sets and your daily goal are saved automatically and follow you to every device.";
      row.appendChild(button("Sign out", signOut));
      note.textContent = message || (at ? "Last saved " + new Date(at).toLocaleString() + "." : "");
    } else {
      h.textContent = "Keep your progress";
      text.innerHTML = 'Right now it is saved only in this browser. Sign in to keep it safe and continue on any device. <a href="https://www.learnvisually.fun/privacy.html">What we store</a>';
      row.appendChild(button("Sign in with Google", signIn, "btn-ink"));
      note.textContent = message;
    }
    [h, text, row, note].forEach(function (x) { panel.appendChild(x); });
  }

  /* syncing needs no button: a finished set, a bookmark or a setting goes at once, picks in an unfinished set are collected for
     15 seconds, and whatever is left goes when the browser is online again or the page is looked at again */
  var due = 0;
  C.onChange = function (later) {
    var t = Date.now() + (later ? 15000 : 1500);
    if (timer && due <= t) return;
    clearTimeout(timer); due = t;
    timer = setTimeout(function () { timer = 0; run(); }, t - Date.now());
  };
  function catchUp() { if (C.get("auth", null) && !document.hidden && (pending() || Date.now() - C.get("synced-at", 0) > RECHECK)) run(); }
  if (window.addEventListener) { window.addEventListener("online", catchUp); document.addEventListener("visibilitychange", catchUp); }
  panel = document.getElementById("account");
  draw();
  finishSignIn().then(function () {
    draw();
    if (C.get("auth", null) && (pending() || Date.now() - C.get("synced-at", 0) > RECHECK)) run();
  });
})();
