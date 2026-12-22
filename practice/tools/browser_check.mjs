// Headless-Chrome end-to-end check of the practice engine: node practice/tools/browser_check.mjs [outdir]
// Starts serve.py on :4189, opens mock 1, answers Q1-4 right and Q5-8 wrong, submits, prints expected vs shown score,
// saved attempt, history, redo-wrong count, 375 px dark width, console errors; screenshots into outdir.
import { spawn } from "node:child_process";
import fs from "node:fs";
const SITE = new URL("../..", import.meta.url).pathname; // site root (this file is practice/tools/)
const OUT = process.argv[2] || "/private/tmp/lvp-browser-check"; fs.mkdirSync(OUT, { recursive: true });
const PORT = 4189, DBG = 9339;
const sleep = ms => new Promise(r => setTimeout(r, ms));
const srv = spawn("python3", ["serve.py", String(PORT)], { cwd: SITE, stdio: "ignore" });
const chrome = spawn("/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  ["--headless=new", "--disable-gpu", `--remote-debugging-port=${DBG}`, `--user-data-dir=${OUT}/prof`, "--window-size=1280,900", "about:blank"], { stdio: "ignore" });
let ws, id = 0; const pend = {}, logs = [];
async function cdp(method, params = {}) { const i = ++id; ws.send(JSON.stringify({ id: i, method, params })); return new Promise((res, rej) => pend[i] = { res, rej }); }
async function ev(expr) { const r = await cdp("Runtime.evaluate", { expression: expr, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw new Error(JSON.stringify(r.exceptionDetails).slice(0, 400)); return r.result.value; }
async function shot(name) { const r = await cdp("Page.captureScreenshot", { format: "png" }); fs.writeFileSync(`${OUT}/${name}.png`, Buffer.from(r.data, "base64")); }
async function go(url) { await cdp("Page.navigate", { url }); await sleep(2500); }
try {
  let tabs;
  for (let k = 0; k < 40 && !tabs; k++) { await sleep(500); try { tabs = await (await fetch(`http://127.0.0.1:${DBG}/json`)).json(); } catch {} }
  ws = new WebSocket(tabs.find(t => t.type === "page").webSocketDebuggerUrl);
  await new Promise(r => ws.onopen = r);
  ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id && pend[d.id]) { d.error ? pend[d.id].rej(new Error(d.error.message)) : pend[d.id].res(d.result); }
    if (d.method === "Runtime.consoleAPICalled" && (d.params.type === "error" || d.params.type === "warning")) logs.push(d.params.type + ": " + d.params.args.map(a => a.value || a.description).join(" "));
    if (d.method === "Runtime.exceptionThrown") logs.push("exception: " + JSON.stringify(d.params.exceptionDetails).slice(0, 300));
    if (d.method === "Log.entryAdded" && d.params.entry.level === "error") logs.push("log: " + d.params.entry.text + " " + (d.params.entry.url || "")); };
  await cdp("Runtime.enable"); await cdp("Page.enable"); await cdp("Log.enable");
  const B = `http://localhost:${PORT}/practice/`;
  await go(B + "mock.html");
  const mocks = await ev(`document.querySelectorAll('.lvp-mocklist li').length`);
  console.log("mock list items:", mocks);
  await go(B + "test.html?mode=mock&m=1");
  console.log("intro:", (await ev(`document.body.innerText`)).slice(0, 300).replace(/\n+/g, " | "));
  await ev(`document.querySelector('#lvp-start').click()`); await sleep(800);
  // load mock 1 records
  const recs = await ev(`(async()=>{const m=(await (await fetch('data/mocks.json')).json()).mocks[0];const files={};for(const r of m.ids){files[r.s+'/'+r.t]=1}
    const all={};for(const f of Object.keys(files)){for(const q of await (await fetch('data/'+f+'.json')).json())all[q.id]=q}
    return m.ids.map(r=>{const q=all[r.id];return {id:q.id,type:q.type,marks:q.marks,answer:q.answer,nat:q.nat,n:q.options?q.options.length:0}})})()`);
  console.log("records:", recs.length, "marks sum", recs.reduce((a, q) => a + (q.marks || 0), 0));
  await ev(`window.confirm=()=>true`);
  // plan: i<4 right, 4<=i<8 wrong, rest skipped; compute expected by hand
  let exp = 0; const plan = [];
  for (let i = 0; i < recs.length; i++) {
    const q = recs[i], m = q.marks || 1; let act = null;
    if (i < 4) { act = "right"; exp += m; }
    else if (i < 8) { act = "wrong"; if (q.type === "MCQ") exp -= m / 3; }
    plan.push(act);
  }
  for (let i = 0; i < 8; i++) {
    const q = recs[i], right = plan[i] === "right";
    const shown = await ev(`document.querySelector('#lvp-q').innerText.slice(0,80)`);
    if (q.type === "NAT") {
      const v = right ? (q.nat[0] + q.nat[1]) / 2 : q.nat[1] + 1000;
      await ev(`(()=>{const i=document.querySelector('#lvp-natin');i.value='${v}';i.dispatchEvent(new Event('input'))})()`);
    } else if (q.type === "MSQ") {
      const want = right ? q.answer : [...Array(q.n).keys()].filter(k => !q.answer.includes(k)).slice(0, 1);
      for (const k of want) await ev(`(()=>{const x=document.querySelector('#lvp-q input[value="${k}"]');x.checked=true;x.dispatchEvent(new Event('change'))})()`);
    } else {
      const k = right ? q.answer : (q.answer + 1) % q.n;
      await ev(`(()=>{const x=document.querySelector('#lvp-q input[value="${k}"]');x.checked=true;x.dispatchEvent(new Event('change'))})()`);
    }
    console.log(i, q.type, q.marks, plan[i], "|", shown.replace(/\n+/g, " ").slice(0, 60));
    if (i === 6) await ev(`document.querySelector('#lvp-review').click()`); else await ev(`document.querySelector('#lvp-next').click()`);
    await sleep(150);
  }
  console.log("counts:", await ev(`document.querySelector('#lvp-counts').innerText.replace(/\\n+/g,' ')`));
  await ev(`document.querySelector('#lvp-calcbtn').click()`); await sleep(200);
  await shot("exam");
  await ev(`document.querySelector('#lvp-calcbtn').click()`);
  await ev(`document.querySelector('#lvp-submit').click()`); await sleep(1200);
  const res = await ev(`document.body.innerText`);
  console.log("expected total:", Math.round(exp * 100) / 100);
  console.log("result text:", res.slice(0, 500).replace(/\n+/g, " | "));
  const att = await ev(`JSON.parse(localStorage.getItem('lv-practice-attempts')||'[]').map(a=>[a.key,a.total,a.max,a.right,a.wrong,a.skipped])`);
  console.log("saved attempts:", JSON.stringify(att));
  await shot("result");
  await go(B + "history.html"); console.log("history:", (await ev(`document.body.innerText`)).slice(0, 300).replace(/\n+/g, " | "));
  await go(B + "index.html"); console.log("hub redo:", (await ev(`(document.body.innerText.match(/[^\\n]*wrong[^\\n]*/gi)||[]).slice(0,4).join(' || ')`)));
  // dark + mobile
  await cdp("Emulation.setDeviceMetricsOverride", { width: 375, height: 812, deviceScaleFactor: 1, mobile: true });
  await ev(`localStorage.setItem('mls-theme','dark')`);
  await go(B + "test.html?mode=mock&m=2"); await ev(`document.querySelector('#lvp-start').click()`); await sleep(600);
  console.log("375 dark: theme", await ev(`document.documentElement.dataset.theme`), "scrollW", await ev(`document.documentElement.scrollWidth`));
  await shot("mobile-dark");
} catch (e) { console.log("ERR", e.message); }
finally { console.log("console errors:", logs.length ? logs.join("\n") : "none"); try { ws.close(); } catch {} chrome.kill(); srv.kill(); }
