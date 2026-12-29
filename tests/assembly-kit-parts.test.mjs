// The modules, materials, examples and documents of tools/assembly-kit. That the usual assemblies are the confirmed drawings is held in
// assembly-kit.test.mjs.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {MODULES} from '../tools/assembly-kit/kit/modules.js';
import {MATERIALS,BOARD,sampleOf} from '../tools/assembly-kit/kit/materials.js';
import {STAGES} from '../tools/assembly-kit/kit/stages.js';
import {RECIPES,CONFIRMED,EXAMPLES} from '../tools/assembly-kit/kit/recipes.js';
import {prepare,halvesOf,wholeOf} from '../tools/assembly-kit/kit/assemble.js';
import {ASSEMBLY_SCHEMA,MOST,addModule,parseAssembly,placesFor,serializeAssembly,swapModule,validateAssembly} from '../tools/assembly-kit/kit/document.js';
import {applySteps} from '../tools/assembly-kit/kit/edit.js';
import {ORIGINS,PHASES,ROLES,SHARED,lookAt} from '../tools/assembly-kit/kit/roles.js';
import {SHEET,earlyText,lengthOf,longText,mostFrames,overText,spanOf} from '../tools/assembly-kit/kit/length.js';
import {halve,openSource,sheetOf} from '../tools/assembly-kit/sources.js';
import {atlasLayout} from '../src/core/export.js';

const kinds=Object.keys(RECIPES),drawings=Object.fromEntries(await Promise.all(kinds.map(async k=>[k,await import(new URL('../tools/assembly-kit/'+CONFIRMED[k].file,import.meta.url))])));
const planes=(a,b)=>['back','front'].flatMap(p=>['color','light'].map(c=>[p+' '+c,a[p][c],b[p][c]]));
const differing=(a,b)=>planes(a,b).reduce((n,[,x,y])=>{for(let i=0;i<x.length;i++)if(x[i]!==y[i])n++;return n;},0);
const inked=({back,front})=>back.color.some(Boolean)||front.color.some(Boolean)||front.light.some(Boolean);
const example=(k,id)=>applySteps(RECIPES[k],EXAMPLES[k].find(e=>e.id===id).steps);

test('what flies does not reach the target before the hit, whichever it is, and nothing burns there yet',()=>{
  for(const k of ['fireball','rocket'])for(const id of ['body.fireball','body.rocket']){
    const d={...RECIPES[k],slots:[{id:'fly',module:id,on:'path'}]},{hit,launch}=STAGES[k].events,plan=prepare(d);
    const right=n=>{const {front,back}=halvesOf(plan,n);let m=-1;for(let i=0;i<front.color.length;i++)if(front.color[i]||back.color[i])m=Math.max(m,i%front.w);return m;};
    assert.ok(!inked(halvesOf(plan,launch.frame-1)));assert.ok(inked(halvesOf(plan,launch.frame+3)));assert.ok(!inked(halvesOf(plan,hit.frame)),id+' is gone at the hit');
    for(let n=launch.frame;n<hit.frame;n++)assert.ok(right(n)<=hit.x+3,k+' '+id+' F'+n+' '+right(n));
    assert.ok(right(hit.frame-1)>hit.x-70,k+' '+id+' arrives '+right(hit.frame-1));
  }
  for(const k of kinds)for(const m of MODULES.values()){
    if(m.on!=='hit'||m.needs||!placesFor(m,k).length)continue;
    const plan=prepare({...RECIPES[k],slots:[{id:'x',module:m.id,on:'hit'}]});assert.ok(!inked(halvesOf(plan,STAGES[k].events.hit.frame-1)),m.id+' on '+k+' before the hit');
  }
});

test('every module and material can be used, seen alone and is named',()=>{
  assert.equal(MODULES.size,41);assert.equal(MATERIALS.size,17);
  const used=new Set(kinds.flatMap(k=>RECIPES[k].slots.map(s=>s.module)));assert.equal(used.size,MODULES.size,'every module is part of a usual assembly');
  for(const m of MODULES.values()){
    assert.ok(ROLES[m.role]&&PHASES[ROLES[m.role][0]]&&ORIGINS[m.from]&&m.name&&m.note,m.id);for(const v of m.materials)assert.ok(MATERIALS.has(v),m.id+' '+v);
    const plan=prepare(RECIPES[m.from],{only:RECIPES[m.from].slots.find(s=>s.module===m.id).id}),{from,to}=lookAt(m);let seen=0;
    for(let i=0;i<6;i++)if(inked(halvesOf(plan,from+Math.round((to-from)*i/6))))seen++;
    assert.ok(seen>=1&&to<STAGES[m.from].frames,m.id+' shows something in '+from+'–'+to);
    // on every stage that has a place for it, and there at another frame and place
    for(const k of kinds)for(const on of placesFor(m,k)){const p=prepare({...RECIPES[k],slots:[{id:'x',module:m.id,on}]});const at=(STAGES[k].events[on]??STAGES[k].events.launch).frame;assert.ok([4,10,1,20,40,-2,-12].some(n=>inked(halvesOf(p,at+n))),m.id+' on '+k+' at '+on);assert.ok(!inked(halvesOf(p,p.frames-1)),m.id+' on '+k+' at '+on+' ends');}
  }
  for(const m of MATERIALS.values()){
    assert.ok(m.users.length&&m.name&&m.note,m.id);let seen=0;for(let n=0;n<BOARD.frames;n+=6)if(inked(sampleOf(m.id,n)))seen++;assert.ok(seen>=3,m.id);
    const f=o=>wholeOf(sampleOf(m.id,3,o)).color;assert.deepEqual(f(),f(),'the same again');
    if(['fire','glow'].includes(m.group))assert.notDeepEqual(f(),f({tint:'blue'}),m.id+' in blue');
  }
});

test('the list of shared functions says what the code does',()=>{
  const text=readFileSync(new URL('../tools/assembly-kit/kit/modules.js',import.meta.url),'utf8'),call={sparks:/sparks\('|flash\(x\)/,embers:/coal\(/,crumbs:/dirt\(x\)|grit\(x\)/,stone:/ stone\(x|;stone\(x|\)stone\(x/,hollow:/hollow\(x|dent\(x/,seam:/b\.seam\(/,mass:/splash\(x/,smallFire:/smallFire\(x/,gash:/b\.gash\(/,smoke:/x\.smoke\(/};
  const parts=new Map(text.split("add({id:'").slice(1).map(s=>[s.slice(0,s.indexOf("'")),s.replace(/\n(const|\/\/) [\s\S]*/,m=>/const spit/.test(m)?m:'')]));
  assert.equal(parts.size,MODULES.size);
  for(const [key,{users}] of Object.entries(SHARED))assert.deepEqual([...parts].filter(([,s])=>call[key].test(s)).map(([id])=>id).sort(),[...users].sort(),key);
});

test('swapping: the examples are plain documents, change only what comes after their event, and end',()=>{
  for(const k of kinds)for(const e of EXAMPLES[k]){
    const d=applySteps(RECIPES[k],e.steps),plan=prepare(d),start=e.steps.some(s=>/body|trail|wake|kick/.test(s.slot??''))?STAGES[k].events.launch?.frame:e.steps.some(s=>s.tint)?0:STAGES[k].events.hit.frame;
    assert.ok(d.slots.length<=MOST);assert.deepEqual([lengthOf(d).frames,lengthOf(d).early],[plan.frames,[]]);assert.ok(!inked(halvesOf(plan,plan.frames-1)),k+' '+e.id+' ends empty');
    for(const n of [0,start-3,start-1].filter(n=>n>=0&&n<start))assert.equal(differing(drawings[k].halves(n,1),halvesOf(plan,n)),0,e.id+' F'+n);
    const peak=CONFIRMED[k].pose;assert.ok(differing(drawings[k].halves(peak,1),halvesOf(plan,peak))>500,e.id+' is another picture');
    assert.deepEqual(parseAssembly(serializeAssembly(d)),JSON.parse(serializeAssembly(d)));
  }
  // to and fro: the first module put back in its place gives the first picture again
  const there=swapModule(RECIPES.fireball,'blast-fireball','blast.rocket'),back=swapModule(there,'blast-fireball','blast.fireball');
  assert.equal(differing(halvesOf(prepare(RECIPES.fireball),46),halvesOf(prepare(back),46)),0);
  // a swapped material keeps the place and the time of what it paints
  const soft=prepare(example('rocket','soft-smoke'),{only:'column-rocket'}),hard=prepare(RECIPES.rocket,{only:'column-rocket'}),box=f=>{let a=1e9,b=-1,c=1e9,e=-1;const {w}=f;for(const [i,v] of f.color.entries())if(v){a=Math.min(a,i%w);b=Math.max(b,i%w);c=Math.min(c,i/w|0);e=Math.max(e,i/w|0);}return [a,b,c,e];};
  for(const n of [50,70,98]){const A=box(wholeOf(halvesOf(soft,n))),B=box(wholeOf(halvesOf(hard,n)));A.forEach((v,i)=>assert.ok(Math.abs(v-B[i])<=26,'F'+n+' '+A+' / '+B));}
});

test('settings: size, amount, delay, place, colour, opacity and a seed of its own',()=>{
  const one=(knobs,rest={})=>prepare({...RECIPES.fireball,slots:[{id:'a',module:'blast.fireball',on:'hit',...(knobs?{knobs}:{}),...rest}]}),cells=(p,n)=>wholeOf(halvesOf(p,n)).color.reduce((n,c)=>n+(c?1:0),0),usual=one();
  assert.ok(cells(one({size:1.5}),46)>cells(usual,46)*1.2);assert.ok(cells(one({amount:.4}),46)<cells(usual,46)*.9);
  const at=(p,n)=>halvesOf(p,n);assert.equal(differing(at(one({delay:5}),51),at(usual,46)),0,'five frames later it is the same picture');
  const {front:f}=at(usual,46),{front:g}=at(one({dx:40,dy:20}),46);let moved=0;for(let y=20;y<f.h;y++)for(let x=0;x<f.w-40;x++)if(f.color[y*f.w+x]!==g.color[(y-20)*f.w+x+40])moved++;assert.ok(moved<=60,'moved as it is '+moved);
  assert.notEqual(differing(at(one(null,{seed:9}),46),at(usual,46)),0);assert.equal(differing(at(one(null,{seed:9}),46),at(prepare({...RECIPES.fireball,seed:9,slots:[{id:'a',module:'blast.fireball',on:'hit'}]}),46)),0);
  const blue=wholeOf(at(one(null,{tint:'blue'}),46)).color;assert.ok(blue.every(c=>!c||(c&255)<=(c>>>16&255)+40));assert.ok(at(one({opacity:.5}),46).front.color.every(c=>!c||(c>>>24)<=200));
});

test('no module is cut short: it is over when the picture is, whatever it is set to, and what begins before F0 is named',()=>{
  const early={};
  for(const m of MODULES.values()){
    // as late, as long and as large as it can be, with the clock left open so that anything that still comes would be seen
    const k=m.on==='path'?'rocket':m.from,on=placesFor(m,k).includes(m.on)?m.on:placesFor(m,k)[0],knobs={delay:45,...Object.fromEntries(['life','size','spread'].filter(n=>m.knobs.includes(n)).map(n=>[n,n==='life'?1.6:2]))};
    const d={...RECIPES[k],slots:[{id:'x',module:m.id,on,knobs}]},plan=prepare(d),{from,to}=spanOf(d.slots[0],k);
    assert.equal(plan.frames,Math.max(STAGES[k].frames,to+2),m.id);assert.ok(plan.frames<=mostFrames(k));const open={...plan,frames:1e4};
    for(const n of [from-2,from-1,to+1,to+2,to+3,to+6,to+12])assert.ok(!inked(halvesOf(open,n)),m.id+' F'+n+' lies outside '+from+'–'+to);
    if(m.since){early[m.id]=m.since;assert.ok(inked(halvesOf(open,from)),m.id+' begins at F'+from);}
  }
  assert.deepEqual(early,{'cast.fireball':-26,'fall.ground':-17,'leap.ground':-18});
  // the usual ones and the examples say nothing; the rocket's fires at their longest go on far beyond F255
  for(const k of kinds){const l=lengthOf(RECIPES[k]);assert.deepEqual([l.frames,l.last,l.early,overText(l),earlyText(l)],[STAGES[k].frames,null,[],'','']);}
  const long={...RECIPES.rocket,seed:173,slots:RECIPES.rocket.slots.map(s=>s.id==='fires-rocket'?{...s,knobs:{life:1.6,delay:45}}:s)},plan=prepare(long),l=lengthOf(long);
  assert.deepEqual([plan.frames,l.frames,l.usual,l.last.id],[323,323,197,'fires-rocket']);assert.match(longText(l),/323장.*F321.*126장/);assert.equal(overText(l),'');
  for(const n of [256,281,305])assert.ok(inked(halvesOf(plan,n)),'F'+n);assert.ok(!inked(halvesOf(plan,322)));
  assert.equal(lengthOf(long,{only:'embers-rocket'}).frames,197);assert.equal(lengthOf({...long,slots:long.slots.map(s=>s.id==='fires-rocket'?{...s,off:true}:s)}).frames,197);
  // too early: how much is lost, and with which delay nothing is
  const cast=delay=>({...RECIPES.rocket,slots:[{id:'a',module:'cast.fireball',on:'launch',...(delay?{knobs:{delay}}:{})}]}),e=lengthOf(cast(0));
  assert.deepEqual(e.early,[{id:'a',name:MODULES.get('cast.fireball').name,from:-8,delay:8}]);assert.match(earlyText(e),/앞 8장\(F−8~F−1\).*\+8장/);assert.deepEqual(lengthOf(cast(8)).early,[]);assert.equal(lengthOf(cast(-15)).early[0].from,-23);
});

test('one sheet holds the longest assembly, and nothing is left out of it without a word',async()=>{
  for(const k of kinds){
    const {W,H}=STAGES[k],work={width:W/2,height:H/2,provenance:{path:'src/fx/moves/x.js'}},most=mostFrames(k),fits=n=>!atlasLayout(work,n,{pixels:SHEET.pixels,padding:SHEET.padding}).limitError;
    assert.ok(fits(most)&&!fits(most+1),k+' '+most);assert.ok(most>=Math.max(...[...MODULES.values()].flatMap(m=>placesFor(m,k).map(on=>spanOf({module:m.id,on,knobs:{delay:45,life:1.6}},k).to+2))),k);
  }
  const over={frames:500,most:416};assert.match(overText(over),/416장까지.*500장.*F416~F499의 84장/);assert.throws(()=>sheetOf({W:960,H:488,frames:500,length:{...over,early:[]}},{id:'x',seed:1}),/만들지 않았습니다/);
  const d={...RECIPES.rocket,slots:[{id:'a',module:'cast.fireball',on:'launch'}]},s={...await openSource({kind:'assembly',document:d}),frames:3};
  assert.throws(()=>sheetOf(s,{id:'x',seed:1,assembly:d}),/앞 8장.*만들지 않았습니다/);
  const {meta}=sheetOf(s,{id:'x',seed:1,assembly:d,agreed:true,file:'불과-돌판.assembly.json'}).metadata;assert.deepEqual([meta.vfx.beforeFirstFrame,meta.vfx.sourceProject],[[{slot:'a',frames:8}],'불과-돌판.assembly.json']);
  // the fires alone, to the last ember
  const fires={...RECIPES.rocket,seed:173,slots:[{id:'f',module:'fires.rocket',on:'hit',knobs:{life:1.6,delay:45}}]},o=sheetOf(await openSource({kind:'assembly',document:fires}),{id:'f',seed:173,assembly:fires}),{frames}=o.metadata;
  assert.equal(frames.length,323);assert.ok(Math.max(o.width,o.height)<=SHEET.edge);assert.ok(!('beforeFirstFrame' in o.metadata.meta.vfx));
  const lit=n=>{const {x,y,w,h}=frames[n].frame;let a=0;for(let j=0;j<h;j++)for(let i=0;i<w;i++)if(o.rgba[((y+j)*o.width+x+i)*4+3])a++;return a;};assert.ok(lit(256)>400&&lit(281)>50&&lit(305)>0,[256,281,305].map(lit).join());assert.equal(lit(322),0);
});

test('thin modules in other colours: the same pictures as before the planes were shared and looked through faster',()=>{
  const d={...RECIPES.rocket,slots:RECIPES.rocket.slots.map((s,i)=>({...s,tint:['blue','violet','green'][i%3],knobs:{opacity:[.6,.7,.8][i%3]}}))},plan=prepare(d),other=prepare({...RECIPES.ground,slots:RECIPES.ground.slots.map(s=>({...s,tint:'green',knobs:{opacity:.5}}))});
  const sum=({back,front})=>{let h=2166136261;for(const a of [back.color,back.light,front.color,front.light])for(let i=0;i<a.length;i++)if(a[i]){h=Math.imul(h^a[i],16777619);h=Math.imul(h^i,16777619);}return h>>>0;};
  const GOLD={20:2603075001,37:2393606983,45:603466841,64:651424959,120:1666956093};
  for(const [n,was] of Object.entries(GOLD)){assert.equal(sum(halvesOf(plan,+n)),was,'F'+n);halvesOf(other,30);assert.equal(sum(halvesOf(plan,+n)),was,'F'+n+' after another one');}
  // a picture that breaks off leaves nothing behind for the next one
  const broken={...plan,steps:[...plan.steps.slice(0,8),{...plan.steps[8],draw(){throw Error('stop');}}]};assert.throws(()=>halvesOf(broken,37),/stop/);assert.equal(sum(halvesOf(plan,37)),GOLD[37]);
});

test('a document is checked, holds sixteen modules at most and comes back as it was',()=>{
  const bad=(d,why)=>assert.throws(()=>validateAssembly(d),why),R=RECIPES.rocket,slot=s=>({...R,slots:[{id:'a',module:'blast.rocket',on:'hit',...s}]});
  for(const k of kinds){assert.ok(RECIPES[k].slots.length<=MOST);assert.deepEqual(parseAssembly(serializeAssembly(RECIPES[k])),RECIPES[k]);assert.equal(RECIPES[k].schema,ASSEMBLY_SCHEMA);}
  let d=RECIPES.fireball;for(const m of ['cracks.ground','plates.ground'])d=addModule(d,m).document;assert.equal(d.slots.length,16);assert.throws(()=>addModule(d,'sparks.rocket'),/16개/);
  bad({...R,extra:1},/모르는 항목/);bad({...R,schema:'other@1'},/지원하지 않는/);bad({...R,seed:-1},/시드/);bad({...R,name:' '},/이름/);bad(slot({module:'no.such'}),/모르는 모듈/);bad(slot({on:'contact'}),/사건/);bad(slot({material:'smoke.curl'}),/재료/);bad(slot({tint:'pink'}),/불색/);bad(slot({knobs:{size:9}}),/범위/);bad(slot({knobs:{warm:1}}),/모르는 항목/);bad(slot({knobs:{delay:1.5}}),/범위/);bad({...R,slots:[...slot({}).slots,...slot({}).slots]},/이름표/);
  bad({...RECIPES.ground,slots:[{id:'a',module:'body.rocket',on:'path'}]},/무대/);bad({...R,slots:[{id:'a',module:'fall.ground',on:'hit'}]},/무대/);
  assert.throws(()=>parseAssembly('{'),/읽을 수 없습니다/);assert.throws(()=>parseAssembly(' '.repeat(65537)),/64 KiB/);assert.throws(()=>parseAssembly(JSON.stringify(R).replace('"seed":1','"__proto__":{"a":1},"seed":1')),/모르는 항목/);
});

test('the transparent sheet holds every frame at the density of the studio',async()=>{
  const d={...RECIPES.ground,slots:[{id:'a',module:'sparks.ground',on:'hit'}]},s=await openSource({kind:'assembly',document:d}),o=sheetOf(s,{id:'sparks',seed:1,assembly:d}),{frames,meta}=o.metadata;
  assert.equal(frames.length,115);assert.deepEqual([frames[0].frame.w,frames[0].frame.h],[304,204]);assert.equal(meta.vfx.assembly,d);assert.ok(Math.max(o.width,o.height)<=8192);
  const at=n=>{const {x,y,w,h}=frames[n].frame;let a=0;for(let j=0;j<h;j++)for(let i=0;i<w;i++)if(o.rgba[((y+j)*o.width+x+i)*4+3])a++;return a;};
  assert.equal(at(10),0,'transparent where nothing is');assert.ok(at(21)>20);
  const f=halve(wholeOf(s.halves(21)));assert.equal(at(21),f.color.reduce((n,c,i)=>n+(c||f.light[i]?1:0),0));
});
