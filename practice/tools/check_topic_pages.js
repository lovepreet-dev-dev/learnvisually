/* Check that every generated topic page (practice/<s>/<t>.html) holds exactly the sets LVPCore.topicSets makes.
   Run from the repo root after build_topic_pages.py:  node practice/tools/check_topic_pages.js */
const fs=require('fs'), path=require('path'); global.window={}; 
const C=require(path.resolve('practice/assets/practice-core.js')) || window.LVPCore;
const idx=JSON.parse(fs.readFileSync('practice/data/index.json'));
let bad=0, n=0;
for (const e of idx) {
  const list=JSON.parse(fs.readFileSync(`practice/data/${e.subject}/${e.topic}.json`));
  const sets=(C.topicSets||window.LVPCore.topicSets)(list,10).map(s=>s.map(q=>q.id));
  const html=fs.readFileSync(`practice/${e.subject}/${e.topic}.html`,'utf8');
  const secs=html.split('<section class="lvt-set"').slice(1).map(s=>[...s.matchAll(/data-id="([^"]+)"/g)].map(m=>m[1]));
  n++; if (JSON.stringify(secs)!==JSON.stringify(sets)) { bad++; console.log('MISMATCH', e.subject, e.topic, secs.map(x=>x.length), sets.map(x=>x.length)); }
}
console.log(n,'topics checked,',bad,'mismatches');
process.exitCode = bad ? 1 : 0;
