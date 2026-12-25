/* Check that every generated topic page (practice/<s>/<t>.html) holds exactly the sets LVPCore.topicSets makes.
   Run from the repo root after build_topic_pages.py:  node practice/tools/check_topic_pages.js */
const fs=require('fs'), path=require('path'); global.window={}; 
const C=require(path.resolve('practice/assets/practice-core.js')) || window.LVPCore;
const idx=JSON.parse(fs.readFileSync('practice/data/index.json'));
let bad=0, n=0;
for (const e of idx) {
  const list=JSON.parse(fs.readFileSync(`practice/data/${e.subject}/${e.topic}.json`));
  const sets=(C.topicSets||window.LVPCore.topicSets)(list,10).map(s=>s.map(q=>q.id));
  const html=fs.readFileSync(`practice/${e.subject}/${e.topic}.html`,'utf8').split('<section class="lvt-set lvt-x"')[0];
  const secs=html.split('<section class="lvt-set"').slice(1).map(s=>[...s.matchAll(/data-id="([^"]+)"/g)].map(m=>m[1]));
  n++; if (JSON.stringify(secs)!==JSON.stringify(sets)) { bad++; console.log('MISMATCH', e.subject, e.topic, secs.map(x=>x.length), sets.map(x=>x.length)); }
}
// extra exams: every question of practice/extra/data is on its page once, in order, in sets of at most 14
let xn=0;
if (fs.existsSync('practice/extra/data/index.json')) for (const e of JSON.parse(fs.readFileSync('practice/extra/data/index.json'))) {
  const list=JSON.parse(fs.readFileSync(`practice/extra/data/${e.subject}/${e.topic}.json`));
  const secs=fs.readFileSync(`practice/${e.subject}/${e.topic}.html`,'utf8').split('<section class="lvt-set lvt-x"').slice(1).map(s=>[...s.matchAll(/data-id="([^"]+)"/g)].map(m=>m[1]));
  const want=['net','bank','isro','unverified'].flatMap(g=>list.filter(q=>q.group===g).map(q=>q.id));
  xn+=list.length; const wantSets=['net','bank','isro','unverified'].flatMap(g=>{const l=list.filter(q=>q.group===g); return l.length?C.orderedSets(l).map(x=>x.map(q=>q.id)):[];});
  if (secs.flat().join()!==want.join() || secs.some(x=>x.length>14) || JSON.stringify(secs)!==JSON.stringify(wantSets)) { bad++; console.log('EXTRA MISMATCH', e.subject, e.topic); }
}
console.log(xn,'extra questions checked');
// nothing of a question may be lost: text, options and explanation are in the page as they are in the data; and every set has its row
let qn=0, lost=0, rows=0;
const cat=JSON.parse(fs.readFileSync('practice/topics.json'));
for (const s of cat.subjects) for (const t of s.topics) {
  const html=fs.readFileSync(`practice/${s.id}/${t.topic}.html`,'utf8');
  const list=[`practice/data/${s.id}/${t.topic}.json`,`practice/extra/data/${s.id}/${t.topic}.json`].filter(f=>fs.existsSync(f)).flatMap(f=>JSON.parse(fs.readFileSync(f)));
  for (const q of list) {
    const from=html.indexOf(`<article class="lvt-q" id="q-${q.id}"`), art=html.slice(from, html.indexOf('</article>',from));
    qn++; if (from<0 || !art.includes(q.q) || !(q.options||[]).every(o=>art.includes(`<li>${o}</li>`)) || !(q.solution||[]).every(x=>art.includes(`<li>${x}</li>`))) { lost++; console.log('CONTENT LOST', q.id); }
  }
  const secs=[...html.matchAll(/<section class="lvt-set[^"]*" id="set-([^"]+)" data-set="([^"]+)"/g)].map(m=>m[2]), sheet=[...html.matchAll(/class="sheet-row sheet-set" data-set="([^"]+)"/g)].map(m=>m[1]);
  rows+=sheet.length; if (secs.join()!==sheet.join() || sheet.length!==t.sets*(t.count?1:0)+(t.extra||[]).reduce((a,x)=>a+x.sets,0)) { bad++; console.log('SET ROWS', s.id, t.topic); }
}
bad+=lost; console.log(qn,'questions compared with the data,',lost,'incomplete;',rows,'set rows');
// practice/ must work as the root of its own domain: relative links stay inside it and lead to a file
const pages=fs.readdirSync('practice',{recursive:true}).map(String).filter(f=>f.endsWith('.html')); let links=0;
for (const f of pages) {
  const html=fs.readFileSync(path.join('practice',f),'utf8').replace(/<article[\s\S]*?<\/article>/g,'');
  for (const m of html.matchAll(/\s(?:href|src|action)="([^"]+)"/g)) {
    const u=m[1].split(/[?#]/)[0]; if (!u || /^(https?:|data:)/.test(m[1])) continue;
    const to=path.join('practice',path.dirname(f),u); links++;
    if (!to.startsWith('practice'+path.sep) || !fs.existsSync(to)) { bad++; console.log('BAD LINK', f, m[1]); }
  }
}
console.log(pages.length,'pages,',links,'relative links checked');
console.log(n,'topics checked,',bad,'mismatches');
process.exitCode = bad ? 1 : 0;
