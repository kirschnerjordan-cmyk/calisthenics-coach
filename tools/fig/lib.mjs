// Writes the library moves (lib/*.js) into source.json, src/data/libfigs.json, src/data/lifts.json and tools/lifts/own.json: node lib.mjs
// The common mistakes (x) are written by hand in libfigs.json and are kept.
import fs from 'node:fs';import vm from 'node:vm';
const here=new URL('.',import.meta.url).pathname,w={};w.window=w;w.console=console;vm.createContext(w);
for(const f of['conv.js','tricks.js','plyo.js','lib/lib.js','lib/barbell.js','lib/dumbbell.js','lib/cable.js','lib/machine.js','lib/kettlebell.js','lib/body.js','lib/jumps.js','lib/other.js','lib/gear.js','lib/cardio.js'])vm.runInContext(fs.readFileSync(here+f,'utf8'),w,{filename:f});
const J=p=>JSON.parse(fs.readFileSync(p,'utf8')),src=J(here+'source.json'),dp=here+'../../src/data/demos.json',dem=J(dp),fp=here+'../../src/data/libfigs.json',figs=J(fp),kept={},lp=here+'../../src/data/lifts.json',lifts=J(lp);
for(const k in src.ex)if(k.startsWith('w_')||src.ex[k].cardio)delete src.ex[k];
const own={...w.LIB_SAME},names=new Set(lifts.map(l=>l[0]));let bad=0;
for(const[id,e]of Object.entries(w.LIB)){const main=[...new Set(e.ph.flatMap(q=>Object.keys(q.m)))].sort((a,b)=>Math.max(...e.ph.map(q=>q.m[b]||0))-Math.max(...e.ph.map(q=>q.m[a]||0)));
 if(main.length>4||main.some(m=>!src.mus[m])){console.log('muscles',id,main);bad++;}if(!e.cardio&&!names.has(e.n)){console.log('no such lift',e.n);bad++;}
 if(!e.p.length&&!w.TRICKS[id]){console.log('no positions',id);bad++;}
 if(e.cardio){src.ex[id]={...e,main};dem.ex[id]={ph:e.ph};continue;}
 src.ex[id]={...e,main,more:1};const{ph,note}=e,f=figs[id]||{};if(!f.x?.length){console.log('no mistakes text',id);bad++;}kept[id]={ph,x:f.x||[],...(note?{note}:{}),...(f.map?{map:f.map}:{})};own[e.n]=id;}
for(const[n,id]of Object.entries(w.LIB_SAME))if(!names.has(n)||!(dem.ex[id]||kept[id])){console.log('bad same',n,id);bad++;}
const S=JSON.stringify;fs.writeFileSync(here+'source.json',S(src));fs.writeFileSync(fp,S(kept));fs.writeFileSync(dp,S(dem));
fs.writeFileSync(here+'../lifts/own.json',JSON.stringify(Object.fromEntries(Object.entries(own).sort(([a],[b])=>a<b?-1:1)),null,0).replace(/,"/g,',\n"'));
for(const l of lifts)if(own[l[0]])l[4]=own[l[0]];else if(l[4].startsWith('w_'))l[4]='';
fs.writeFileSync(lp,S(lifts));const miss=lifts.filter(l=>!l[4]);console.log(Object.keys(w.LIB).length,'moves,',Object.keys(w.LIB_SAME).length,'same as an existing figure,',miss.length,'lifts left',bad?bad+' PROBLEMS':'');if(process.argv[2])console.log(miss.map(l=>l[0]).join('; '));
