// Browser check of the practice app: node practice/tools/browser_check.mjs [outdir]
// Headless Chrome, own file server on :4189. First-visit question, mock 1 (4 right, 4 wrong, 1 marked; reload in the middle; submit through the
// dialog; total compared with a hand calculation; saved answers), fix mistakes, progress, review, a set solved by keyboard, topic /
// subject / home state, then every page type at 375 px dark. Screenshots go to outdir. Exit code 1 if anything fails.
import { spawn } from "node:child_process";
import fs from "node:fs";
import http from "node:http";
const SITE = new URL("../..", import.meta.url).pathname, OUT = process.argv[2] || "/private/tmp/lvp-browser-check", PORT = 4189, DBG = 9339, U = `http://localhost:${PORT}/practice/`;
fs.mkdirSync(OUT, { recursive: true });
const sleep = t => new Promise(r => setTimeout(r, t)), errs = [];
let bad = 0; const ok = (c, m) => { if (!c) bad++; console.log((c ? "ok   " : "FAIL ") + m); };
const prof = fs.mkdtempSync(`${OUT}/prof-`);
// own small file server: serve.py answers one connection at a time and refuses some of Chrome's parallel ones
const MIME = { html: "text/html", js: "text/javascript", css: "text/css", json: "application/json", jpg: "image/jpeg" };
const srv = http.createServer((q, r) => { let f = decodeURIComponent(new URL(q.url, "http://x").pathname); if (f.endsWith("/")) f += "index.html";
  fs.readFile(SITE + f, (e, b) => { r.writeHead(e ? 404 : 200, { "Content-Type": (MIME[f.split(".").pop()] || "text/plain") + "; charset=utf-8", "Cache-Control": "no-store" }); r.end(b || ""); }); }).listen(PORT);
const chrome = spawn("/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", ["--headless=new", "--disable-gpu", "--no-first-run", `--remote-debugging-port=${DBG}`, `--user-data-dir=${prof}`, "about:blank"], { stdio: "ignore" });
function stop() { chrome.kill("SIGKILL"); srv.close(); srv.closeAllConnections(); }
const guard = setTimeout(() => { console.log("FAIL gave up after 90 s"); stop(); process.exit(1); }, 90000);
process.on("SIGINT", () => { stop(); process.exit(1); }); process.on("SIGTERM", () => { stop(); process.exit(1); });
async function tab() {
  let t; for (let i = 0; i < 100 && !t; i++) { try { await fetch(U); t = await (await fetch(`http://127.0.0.1:${DBG}/json/new?about:blank`, { method: "PUT" })).json(); } catch { await sleep(100); } }
  const ws = new WebSocket(t.webSocketDebuggerUrl), P = {}; let n = 0; await new Promise(r => ws.onopen = r);
  const c = (method, params = {}) => new Promise(r => { P[++n] = r; ws.send(JSON.stringify({ id: n, method, params })); });
  ws.onmessage = e => { const m = JSON.parse(e.data); if (m.id) P[m.id](m.result || m.error);
    if (m.method === "Runtime.exceptionThrown") errs.push(m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text);
    if (m.method === "Runtime.consoleAPICalled" && m.params.type === "error") errs.push(m.params.args.map(a => a.value || a.description).join(" "));
    if (m.method === "Log.entryAdded" && m.params.entry.level === "error" && !/favicon/.test(m.params.entry.url)) errs.push(m.params.entry.text + " " + m.params.entry.url); };
  for (const d of ["Runtime", "Log", "Page"]) await c(d + ".enable");
  const ev = async x => { const r = await c("Runtime.evaluate", { expression: x, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description); return r.result.value; };
  const until = async (x, what) => { for (let i = 0; i < 200; i++) { try { if (await ev(`!!(${x})`)) return; } catch { /* page is changing */ } await sleep(40); } throw new Error("waited 8 s for " + (what || x) + "; page shows: " + String(await ev("document.body.innerText")).slice(0, 200).replace(/\n+/g, " | ")); };
  return { c, ev, until,
    size: (w, h) => c("Emulation.setDeviceMetricsOverride", { width: w, height: h, deviceScaleFactor: 1, mobile: w < 700 }),
    go: async (u, ready) => { await ev("window.__old=1"); await c("Page.navigate", { url: U + u }); await until(`!window.__old && document.readyState==='complete' && (${ready || "window.LV"})`, u); },
    click: s => ev(`(()=>{const x=document.querySelector(${JSON.stringify(s)});if(!x||x.disabled)throw new Error("cannot click "+${JSON.stringify(s)});x.click()})()`),
    key: async k => { const p = k === "Enter" ? { key: "Enter", code: "Enter", windowsVirtualKeyCode: 13, text: "\r" } : { key: k, text: k }; await c("Input.dispatchKeyEvent", { type: "keyDown", ...p }); await c("Input.dispatchKeyEvent", { type: "keyUp", ...p }); },
    text: s => ev(`(document.querySelector(${JSON.stringify(s)})||{innerText:""}).innerText`),
    shot: async f => fs.writeFileSync(`${OUT}/${f}.png`, Buffer.from((await c("Page.captureScreenshot", { format: "png" })).data, "base64")) };
}
/* the answer to give: right or wrong, for any question type */
const pick = (q, right) => q.type === "NAT" ? String(right ? (q.nat[0] + q.nat[q.nat.length - 1]) / 2 : Math.max(...q.nat) + 1000)
  : q.type === "MSQ" ? (right ? q.answer : [q.options.findIndex((o, k) => !q.answer.includes(k))].filter(k => k >= 0).concat(q.answer.length === q.options.length ? [0] : [])) : right ? q.answer : (q.answer + 1) % q.options.length;
const give = (T, v) => T.ev(`(()=>{const v=${JSON.stringify(v)};if(typeof v==="string"){const i=document.querySelector("#ans .nat input");i.value=v;i.dispatchEvent(new Event("input"))}else [].concat(v).forEach(k=>document.querySelectorAll("#ans .opts input")[k].click())})()`);
const read = p => JSON.parse(fs.readFileSync(SITE + "practice/" + p)), shown = s => parseFloat(s.replace("−", "-")), round = x => Math.round(x * 100) / 100;
try {
  const T = await tab(); await T.size(1280, 900);
  const attempts = () => T.ev(`JSON.parse(localStorage.getItem("lv-practice-attempts")||"[]")`);

  // first visit
  await T.go("index.html", `document.querySelector("#starter-ans .opts") && document.querySelector("#sheet li")`);
  await T.shot("home-first");
  const first = JSON.parse(await T.ev(`document.querySelector("#starter-data").textContent`));
  ok(await T.ev(`document.querySelector("#starter-go").disabled`), "home: Check waits for an answer");
  await T.ev(`document.querySelectorAll("#starter-ans .opts input")[${first.answer}].click()`); await T.click("#starter-go");
  let at = await attempts();
  ok(at.length === 1 && at[0].key === "first" && at[0].items[0].a === first.answer && at[0].right === 1, "home: first question saved with its answer");
  ok(/Day 1/.test(await T.text("#starter")), "home: streak starts");
  await T.shot("home-answered");

  // mock 1
  const ids = read("data/mocks.json").mocks[0].ids, bank = {};
  for (const f of new Set(ids.map(r => `data/${r.s}/${r.t}.json`))) for (const q of read(f)) bank[q.id] = q;
  const Q = ids.map(r => bank[r.id]); let want = 0;
  await T.go("test.html?mode=mock&m=1", `document.querySelector("#start")`);
  ok(/65/.test(await T.text(".facts")) && /100/.test(await T.text(".facts")), "mock: intro says 65 questions, 100 marks");
  await T.click("#start"); await T.until(`document.querySelector("#next")`);
  for (let i = 0; i < 8; i++) {
    const right = i < 4, m = Q[i].marks; want += right ? m : Q[i].type === "MCQ" ? -m / 3 : 0;
    await give(T, pick(Q[i], right)); await T.click(i === 6 ? "#rev" : "#next");
    if (i === 4) { // reload in the middle
      const left = await T.ev(`JSON.parse(localStorage.getItem("lv-practice-resume"))["mock:1"].left`);
      await T.go("test.html?mode=mock&m=1", `document.querySelector("#resume")`); await T.click("#resume"); await T.until(`document.querySelector("#next")`);
      ok(/Question 6 of 65/.test(await T.text("#q")) && Math.abs(await T.ev(`JSON.parse(localStorage.getItem("lv-practice-resume"))["mock:1"].left`) - left) < 5, "mock: continues at question 6 with the same time after a reload");
      ok(await T.ev(`document.querySelectorAll("#pal .ans").length`) === 5, "mock: 5 answers are still there");
    }
  }
  await give(T, pick(Q[8], true)); await T.click("#prev"); await T.click("#next"); // a picked answer survives jumping away
  ok(await T.ev(`!!document.querySelector("#ans .on") || !!document.querySelector("#ans .nat input")?.value`), "mock: a picked answer is kept when jumping away"); want += Q[8].marks;
  await T.click("#calcbtn"); await T.ev(`document.querySelector(".calc input").value="2^10+sqrt(16)"`); await T.click('.calc [data-c="="]');
  ok(await T.text(".calc output") === "1028", "calculator: 2^10 + √16 = 1028"); await T.click('.calc [data-c="close"]');
  await T.shot("mock"); await T.click("#submit"); await T.until(`document.querySelector("dialog[open]")`);
  const dlg = await T.text("dialog"); ok(/Answered\s+8/.test(dlg) && /Answered and marked\s+1/.test(dlg), "mock: the submit dialog counts 8 answered + 1 marked"); await T.shot("mock-submit");
  await T.click("dialog .btn-ink"); await T.until(`document.querySelector(".finish .big")`);
  const total = shown(await T.text(".finish .big")); ok(Math.abs(total - round(want)) < .006, `mock: total ${total}, by hand ${round(want)}`);
  await T.shot("mock-result");
  at = await attempts(); const a = at[at.length - 1];
  ok(a.key === "mock:1" && a.right === 5 && a.wrong === 4 && a.skipped === 56 && a.items.length === 65, "mock: attempt saved, 5 right 4 wrong 56 not answered");
  ok(a.items.slice(0, 9).every((x, i) => JSON.stringify(x.a) === JSON.stringify(pick(Q[i], i < 4 || i === 8))) && a.items[9].a === undefined, "mock: every given answer is saved");
  ok(await T.ev(`JSON.parse(localStorage.getItem("lv-practice-resume"))["mock:1"].done`), "mock: not offered for resuming any more");
  ok(await T.ev(`document.querySelectorAll('.sols > li:not([hidden])').length`) === 4, "mock: solutions open on the 4 wrong ones");

  // fix mistakes, one by one: all right this time
  await T.ev(`LVPCore.put("view","one")`);
  await T.go("test.html?mode=wrong", `document.querySelector("#check")`);
  const refs = await T.ev(`LVPCore.wrongIds()`); ok(refs.length === 4, "mistakes: 4 to fix");
  for (const r of refs) { await give(T, pick(bank[r.id], true)); await T.click("#check"); ok(await T.ev(`document.querySelector("#dock").classList.contains("ok")`), `mistakes: ${bank[r.id].type} marked correct`); if (r === refs[2]) await T.shot("practice-right"); await T.click("#on"); }
  await T.until(`document.querySelector(".finish .big")`); ok(await T.ev(`LVPCore.wrongIds().length`) === 0, "mistakes: none left");

  // a set by keyboard: one skipped, one wrong, the rest right
  const sets = await T.ev(`fetch("data/os/page-replacement.json").then(r=>r.json()).then(l=>LVPCore.topicSets(l,10)[0])`);
  await T.go("test.html?mode=set&s=os&t=page-replacement&n=1", `document.querySelector("#check")`);
  let keyWant = 0;
  for (let i = 0; i < sets.length; i++) {
    const q = sets[i], how = i === 1 ? "skip" : i === 2 ? "wrong" : "right";
    if (how === "skip") { await T.click("#on"); await T.until(`/Question 3/.test(document.querySelector("#q").innerText)`, "Continue without an answer"); continue; }
    else {
      const v = pick(q, how === "right");
      if (q.type === "NAT") { await T.ev(`document.querySelector("#ans input").focus()`); for (const ch of v) await T.key(ch); } else for (const k of [].concat(v)) await T.key(String.fromCharCode(97 + k));
      if (i === 2) await T.shot("practice-picked");
      await T.key("Enter");
    }
    await T.until(`document.querySelector("#on")`, `question ${i + 1} to be checked`);
    if (i === 2) await T.shot("practice-wrong");
    keyWant += how === "right" ? LVmarks(q) : how === "wrong" && q.type === "MCQ" ? -LVmarks(q) / 3 : 0;
    if (i === 3) { // leave and come back
      await T.go("os/page-replacement.html", `document.querySelector(".sheet-set .btn")`);
      ok(await T.text('.sheet-set[data-set="1"] .btn') === "Continue" && await T.ev(`document.querySelectorAll('.sheet-set[data-set="1"] .bub.right').length`) === 2, "topic page: set 1 can be continued and shows its answers");
      await T.shot("topic"); await T.go("index.html", `document.querySelector("#now .bub.wrong")`); ok(/Continue/.test(await T.text("#now")), "home: offers to continue the set"); await T.shot("home-continue");
      await T.go("test.html?mode=set&s=os&t=page-replacement&n=1", `document.querySelector("#check")`); ok(/Question 5/.test(await T.text("#q")), "set: continues at question 5");
    } else { await T.ev(`document.querySelector("#on").focus()`); await T.key("Enter"); }
    if (i < sets.length - 1) await T.until(`document.querySelector("#check")`, "the next question");
  }
  await T.until(`document.querySelector("dialog[open]")`); ok(/1 question has no answer/.test(await T.text("dialog")), "set: says that one has no answer"); await T.click('dialog [data-i="1"]');
  await T.until(`document.querySelector(".finish .big")`); await sleep(900); await T.shot("set-result");
  at = await attempts(); const s = at[at.length - 1];
  ok(s.right === sets.length - 2 && s.wrong === 1 && s.skipped === 1 && Math.abs(s.total - round(keyWant)) < .006, `set by keyboard: ${s.right} right, ${s.total} marks, by hand ${round(keyWant)}`);
  await T.click("#fix"); await T.until(`document.querySelector("#check")`); ok(/Fix your mistakes/.test(await T.text(".solve-body h1")), "set: Fix these now starts");

  // all questions on one page: check two now, submit the rest, everything is shown on the same page
  const two = await T.ev(`fetch("data/os/page-replacement.json").then(r=>r.json()).then(l=>LVPCore.topicSets(l,10)[1])`);
  await T.ev(`LVPCore.put("view","list")`); await T.go("test.html?mode=set&s=os&t=page-replacement&n=2", `document.querySelector("#submit")`);
  const put = (i, v) => T.ev(`(()=>{const v=${JSON.stringify(v)},c=document.querySelector("#lq-${i}"),n=c.querySelector(".nat input");if(n){n.value=v;n.dispatchEvent(new Event("input"))}else for(const k of [].concat(v))c.querySelectorAll(".opts input")[k].click()})()`);
  let want2 = 0;
  for (let i = 0; i < two.length - 1; i++) { const good = i % 3 !== 1; await put(i, pick(two[i], good)); want2 += good ? LVmarks(two[i]) : two[i].type === "MCQ" ? -LVmarks(two[i]) / 3 : 0; }
  await T.click("#lq-0 .lq-check"); await T.click("#lq-1 .lq-check");
  ok(await T.text("#lq-0 .lq-say") === "Correct" && /^Wrong\. The right answer is/.test(await T.text("#lq-1 .lq-say")) && await T.text("#lq-2 .lq-say") === "", "one page: Check now shows the result of that question only");
  await T.click("#submit"); await T.until(`document.querySelector("dialog[open]")`); await T.click('dialog [data-i="1"]'); await T.until(`document.querySelector("#end .big")`);
  at = await attempts(); const l2 = at[at.length - 1];
  ok(Math.abs(l2.total - round(want2)) < .006 && l2.skipped === 1 && await T.text("#end .big") === `${l2.right}/${two.length}`, `one page: score below the questions, ${l2.total} marks, by hand ${round(want2)}`);
  ok(await T.ev(`[...document.querySelectorAll(".lq-say")].every(x=>/Correct|right answer/.test(x.innerText)) && document.querySelectorAll(".lq .explain").length`) === two.length, "one page: every question shows its answer and explanation"); await T.shot("one-page");

  // the other pages
  await T.go("stats.html", `document.querySelector("#history tr")`);
  ok(await T.ev(`document.querySelectorAll("#history tbody tr").length`) === at.length && /Operating Systems/.test(await T.ev(`(async()=>{for(let i=0;i<50&&!document.querySelector("#subjects table");i++)await new Promise(r=>setTimeout(r,40));return document.querySelector("#subjects").innerText})()`)), "progress: every attempt listed, subjects shown");
  await T.shot("progress");
  await T.ev(`document.querySelector('#history a[href*="${a.id}"]').click()`); await T.until(`document.querySelector(".finish .big") && !document.querySelector("#history")`, "the review page");
  ok(shown(await T.text(".finish .big")) === total, "review: the old mock opens with the same total");
  await T.go("mock.html", `document.querySelector(".mocks a")`); ok(await T.ev(`document.querySelectorAll(".mocks a").length`) === 10 && /Best/.test(await T.text(".mocks a")), "mock tests: 10 listed, best score shown"); await T.shot("tests");
  await T.go("test.html?mode=subject&s=os&count=10", `document.querySelector("#start")`); ok(/10/.test(await T.text(".facts")), "subject test opens with 10 questions");
  await T.go("os/index.html", `document.querySelector('.setlink.full')`); await T.shot("subject");
  await T.ev(`document.querySelector('.exams input[value="net"]').click()`); ok(await T.ev(`[...document.querySelectorAll(".setlink")].filter(x=>!x.hidden).every(x=>/net-/.test(x.dataset.key))`), "subject: choosing UGC NET shows only its sets"); await T.ev(`document.querySelector('.exams input[value="gate"]').click()`);

  await T.go("ai/index.html", `document.querySelector(".exams input:checked")`);
  ok(await T.ev(`[...document.querySelectorAll(".sheet > li")].filter(x=>!x.hidden).length`) > 0 && await T.ev(`LVPCore.profile().exam`) === "gate", "subject without GATE questions (ai) shows its rows, the chosen exam stays GATE");
  await T.go("cn/tcp-udp.html", `document.querySelector("#timed")`);
  ok(await T.ev(`document.querySelectorAll(".sheet-set .btn-ink").length`) === 1 && await T.ev(`document.querySelectorAll(".sheet-set").length`) > 1, "fresh topic page: exactly one solid button"); await T.shot("topic-fresh");
  await T.click("#timed"); await T.click(".sheet-set .btn-ink"); await T.until(`document.querySelector("#start") && document.querySelector(".rules")`, "the timed set's intro");
  await T.click("#start"); await T.until(`document.querySelector("#next")`); await T.click("#pal button:last-child"); ok(await T.text("#next") === "Save", "timed set opens the exam; the last question says Save");
  await T.go("cn/tcp-udp.html", `document.querySelector("#timed")`); ok(await T.text(".sheet-set .btn-ink") === "Start", "topic page: the timed run does not change the normal one");
  await T.click("#timed"); ok(await T.text(".sheet-set .btn-ink") === "Continue" && /left/.test(await T.text(".sheet-set .count")), "topic page: the timed run can be continued");

  // phone, dark
  await T.size(375, 812); await T.ev(`localStorage.setItem("mls-theme","dark")`);
  for (const [p, ready] of [["index.html", `document.querySelector("#sheet li")`], ["mock.html"], ["stats.html", `document.querySelector("#history")`], ["os/index.html"], ["os/page-replacement.html"], ["test.html?mode=set&s=os&t=page-replacement&n=2", `document.querySelector("#prog .bub")`], ["test.html?mode=mock&m=2", `document.querySelector("#start")`]]) {
    await T.go(p, ready); if (/mock&m/.test(p)) { await T.click("#start"); await T.until(`document.querySelector("#next")`); const h = await T.ev(`document.querySelector(".exam-dock .wrap").offsetHeight`); ok(h < 100, `phone: the exam buttons stay in one row (${h} px high)`); }
    const w = await T.ev(`[document.documentElement.scrollWidth, document.documentElement.dataset.theme]`); const out = w[0] > 375 ? await T.ev(`[...document.querySelectorAll("body *")].filter(x=>x.getBoundingClientRect().right>376&&!x.closest(".scroll,pre,table,.cal")).slice(0,4).map(x=>x.tagName+"."+x.className+" "+Math.round(x.getBoundingClientRect().right)).join(", ")`) : "";
    ok(w[0] <= 375 && w[1] === "dark", `375 px dark: ${p} is ${w[0]} px wide${out && ": " + out}`); await T.shot("phone-" + p.replace(/\W+/g, "-").slice(0, 40));
  }
} catch (e) { ok(false, "stopped: " + e.message); }
finally { ok(!errs.length, "console clean" + (errs.length ? ": " + [...new Set(errs)].slice(0, 5).join(" | ") : "")); stop(); clearTimeout(guard); await sleep(300); console.log(bad ? bad + " FAILED" : "all passed"); process.exit(bad ? 1 : 0); }
function LVmarks(q) { return q.marks === 2 ? 2 : 1; }
