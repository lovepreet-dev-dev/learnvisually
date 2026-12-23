// Browser check of the extra-exam sets (UGC NET, bank SO IT): node practice/tools/extra_check.mjs [outdir] [--all]
// Headless Chrome + serve.py. Answers and submits a bank / NET set and a GATE set (scores compared with a hand calculation), checks
// saving, "redo wrong", hub, stats; then opens extra sets at 375 px dark in 4 parallel tabs and reports sideways overflow.
// Without --all a sample of ~60 sets (always every topic without GATE questions) is opened; --all opens every set.
import { spawn } from "node:child_process";
import fs from "node:fs";
const SITE = new URL("../..", import.meta.url).pathname, args = process.argv.slice(2);
const OUT = args.find(a => !a.startsWith("--")) || "/private/tmp/lvp-extra-check", PORT = 4191, DBG = 9378, U = `http://localhost:${PORT}/practice/`;
fs.mkdirSync(OUT, { recursive: true });
const sl = t => new Promise(r => setTimeout(r, t)), errs = [];
const srv = spawn("python3", ["serve.py", String(PORT)], { cwd: SITE, stdio: "ignore" });
const chrome = spawn("/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", ["--headless=new", `--remote-debugging-port=${DBG}`, `--user-data-dir=${OUT}/prof${Date.now()}`, "about:blank"], { stdio: "ignore" });
let bad = 0; const ok = (c, m) => { if (!c) bad++; console.log((c ? "ok   " : "FAIL ") + m); };
async function tab() {
  let t; for (let i = 0; i < 60 && !t; i++) { try { t = await (await fetch(`http://127.0.0.1:${DBG}/json/new?about:blank`, { method: "PUT" })).json(); } catch { await sl(200); } }
  const ws = new WebSocket(t.webSocketDebuggerUrl), P = {}; let n = 0; await new Promise(r => ws.onopen = r);
  const c = (method, params = {}) => new Promise(r => { P[++n] = r; ws.send(JSON.stringify({ id: n, method, params })); });
  ws.onmessage = e => { const m = JSON.parse(e.data); if (m.id) P[m.id](m.result || m.error);
    if (m.method === "Runtime.exceptionThrown") errs.push(m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text);
    if (m.method === "Log.entryAdded" && m.params.entry.level === "error" && !/favicon/.test(m.params.entry.url)) errs.push(m.params.entry.text + " " + m.params.entry.url);
    if (m.method === "Page.javascriptDialogOpening") c("Page.handleJavaScriptDialog", { accept: true }); };
  for (const d of ["Runtime", "Log", "Page"]) await c(d + ".enable");
  const ev = async x => { const r = await c("Runtime.evaluate", { expression: x, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description); return r.result.value; };
  return { c, ev,
    size: (w, h) => c("Emulation.setDeviceMetricsOverride", { width: w, height: h, deviceScaleFactor: 1, mobile: w < 700 }),
    go: async (u, ready) => { await c("Page.navigate", { url: "about:blank" }); await c("Page.navigate", { url: U + u });
      for (let i = 0; i < 100; i++) { await sl(40); try { if (await ev(`document.readyState==='complete' && !!(${ready || "document.documentElement.classList.contains('lvt-js')"})`)) return; } catch { /* page is changing */ } } },
    shot: async f => fs.writeFileSync(`${OUT}/${f}.png`, Buffer.from((await c("Page.captureScreenshot", { format: "png" })).data, "base64")) };
}
try {
  const subs = JSON.parse(fs.readFileSync(SITE + "practice/topics.json")).subjects, T = subs.flatMap(s => s.topics.filter(t => t.extra).map(t => ({ s: s.id, ...t })));
  const a = await tab(); await a.size(1100, 1300);
  // first 3 right, next 2 wrong, rest not answered
  const play = id => a.ev(`(async()=>{const s=document.getElementById('${id}');const qs=[...s.querySelectorAll('.lvt-q')].filter(x=>JSON.parse(x.dataset.q).type==='MCQ').slice(0,5);let want=0;
    qs.forEach((x,i)=>{const q=JSON.parse(x.dataset.q),I=x.querySelectorAll('input'),m=+x.dataset.marks;I[i<3?q.answer:(q.answer+1)%I.length].click();want+=i<3?m:-(x.dataset.neg===undefined?m/3:+x.dataset.neg)});
    s.querySelector('.lvt-submit').click();await new Promise(r=>setTimeout(r,250));const t=s.querySelector('.lvt-result').innerText;return {n:qs.length,want:Math.round(want*100)/100,got:parseFloat((/: (-?[\\d.]+) \\/ /.exec(t)||[])[1]),right:parseInt(t)}})()`);
  let wrong = 0;
  for (const g of ["bank", "net"]) {
    const t = T.find(t => !t.count && t.extra.some(x => x.id === g && x.count >= 5)); if (!t) continue;
    await a.go(`${t.s}/${t.topic}.html#set-${g}-1`); const r = await play(`set-${g}-1`); wrong += 2;
    ok(r.right === 3 && r.got === r.want, `${g} set ${t.s}/${t.topic}: 3 right, 2 wrong → ${r.got} (hand calculation ${r.want})`); await a.shot(g);
  }
  await a.go("dbms/normal-forms.html"); const g = await play("set-1"); wrong += 2;
  ok(g.right === 3 && g.got === g.want, `GATE set dbms/normal-forms: ${g.got} (hand calculation ${g.want})`);
  await a.go("test.html?mode=wrong", "document.querySelector('#lvp-run').innerText.length>40");
  ok((await a.ev("document.querySelector('#lvp-run').innerText")).includes(`(${wrong})`), `redo wrong lists all ${wrong}`);
  await a.go("index.html", "document.querySelector('.lvp-subject')"); await a.shot("hub");
  ok(await a.ev("document.querySelectorAll('.lvp-subject').length") === subs.length, `hub shows ${subs.length} subjects`);
  ok(await a.ev("document.querySelectorAll('.lvp-xset').length") === T.flatMap(t => t.extra).reduce((n, x) => n + x.sets, 0), "hub links every extra set");
  await a.go("stats.html", "document.querySelector('.lvp-stats')"); ok(parseInt(await a.ev("document.querySelector('.lvp-stat b').textContent")) > 0, "stats count the answers");
  let urls = T.flatMap(t => t.extra.flatMap(x => Array.from({ length: x.sets }, (_, k) => [`${t.s}/${t.topic}.html#set-${x.id}-${k + 1}`, !t.count && k === x.sets - 1])));
  const all = urls.length; if (!args.includes("--all")) { const step = Math.max(1, Math.floor(all / 45)); urls = urls.filter((u, i) => u[1] || i % step === 0); }
  const queue = urls.map(u => u[0]), wide = [];
  await Promise.all(Array.from({ length: 4 }, async () => { const t = await tab(); await t.size(375, 900); let u;
    while ((u = queue.shift())) { await t.go(u); const w = await t.ev("document.documentElement.dataset.theme='dark',document.documentElement.scrollWidth"); if (w > 375) wide.push(u + " " + w); } }));
  ok(!wide.length, `375 px dark: ${urls.length} of ${all} extra sets opened, overflow ${JSON.stringify(wide)}`);
  await a.size(375, 900); await a.go("index.html", "document.querySelector('.lvp-subject')"); ok(await a.ev("document.documentElement.scrollWidth") <= 375, "hub fits 375 px");
  ok(!errs.length, "console errors " + JSON.stringify(errs));
} finally { chrome.kill(); srv.kill(); }
process.exit(bad ? 1 : 0);
