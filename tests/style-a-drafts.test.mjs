// The style A drawings and the meteor without its left scene (tools/remake-64), the three revised ones (tools/remake-65) and the
// confirmed fireball in new tones (tools/remake-66): their frames, the way they end, what is kept, and which of them are registered.
// The registered ones are compared with what was packed in remakes-51-62.test.mjs.
import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync,readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {studies,links,pairName,byEdition,settledPair} from '../tools/remake-64/catalog.js';
import {entries} from '../tools/approved-compare/catalog.js';
import {approvedSeries} from '../src/effects/material-parts/approved-series.js';
import {art} from '../src/effects/material-parts/generated/remake-art.js';

const load=async p=>import('../tools/'+p);
const count=f=>{let c=0,l=0;for(let i=0;i<f.color.length;i++){if(f.color[i]>>>24)c++;if(f.light[i]&0xffffff)l++;}return {c,l};};
const same=(a,b)=>Buffer.compare(Buffer.from(a.color.buffer),Buffer.from(b.color.buffer))===0&&Buffer.compare(Buffer.from(a.light.buffer),Buffer.from(b.light.buffer))===0;

test('five studies in the asked order, each beside its confirmed drawing',()=>{
  assert.deepEqual(studies.map(s=>s.key),['meteor-call','fireball-throw','ice-lance-throw','lightning-call','holy-smite']);
  assert.equal(studies.filter(s=>s.cleared).length,1);
  for(const s of studies){
    assert.ok(s.keys.some(([n])=>n===s.pose)&&s.gap&&s.refs.length>=3,s.key);
    for(const p of s.pairs)for(const v of p)assert.ok(s.names[v]&&(v!=='2'||s.cleared)&&(v!=='4'||s.revised)&&(v!=='5'||s.toned),s.key+' '+pairName(p,s));
    for(const l of links(s)){assert.ok(l.href.includes('?effect='+s.key+'&pair='),l.href);assert.ok(s.pairs.includes(l.href.match(/pair=(\d+)/)[1]),l.href);}
    for(const [v,id] of Object.entries(s.editions)){assert.ok(s.names[v].includes('확정판'),id);if(+v>1){assert.equal(settledPair(id),'0'+v);assert.ok(s.pairs.includes('0'+v),id);}}
    assert.ok(s.state,s.key);
  }
  assert.deepEqual(studies.map(s=>pairName(s.pairs[0],s)),['제거 확정판 · A 첫판 · A 확정판','기존 확정판 · A 보완판 · 색 확정판','기존 확정판 ↔ A 확정판','기존 확정판 ↔ A 확정판','기존 확정판 · A 첫판 · A 확정판']);
  // the first confirmed fireball beside the one in new tones alone
  assert.ok(links(studies[1])[0].href.includes('pair=15')&&pairName('15',studies[1])==='기존 확정판 ↔ 색 확정판');
  // one drawing with both figures, the last way in of every study
  for(const s of studies){const twin=String(s.latest).repeat(2);assert.equal(s.pairs.at(-1),twin);assert.ok(links(s).at(-1).href.includes('pair='+twin+'&actor=1'));assert.equal(pairName(twin,s),s.names[s.latest]+' · 기존 인물 ↔ 새 인물');}
});
test('every link that was given out before still opens the same drawings',()=>{
  const old={'meteor-call':['234','24','34','123','12','13','23','02','03','04','013'],'fireball-throw':['134','14','34','13','03','04','013'],'ice-lance-throw':['13','013','03'],'lightning-call':['13','013','03'],'holy-smite':['134','14','34','13','03','04','013']};
  const files={'meteor-call':['remake-62/meteor-call.js','meteor-call-cleared.js'],'fireball-throw':['remake-61/fireball-throw.js',undefined],'ice-lance-throw':['remake-63/ice-lance-throw-refined.js',undefined],'lightning-call':['remake-62/lightning-call.js',undefined],'holy-smite':['remake-62/holy-smite.js',undefined]};
  for(const s of studies){
    for(const p of old[s.key])assert.ok(s.pairs.includes(p),s.key+' '+p);
    assert.deepEqual([s.base,s.cleared,s.draft],[...files[s.key],s.key+'-a.js']);
  }
});
test('six drawings of these folders are registered, the first drafts and the revised fireball are not',()=>{
  assert.deepEqual(approvedSeries.filter(r=>r.folder>63&&r.folder<67).map(r=>[r.id,r.folder,r.file]),[['lone-meteor',64,'meteor-call-cleared'],['faceted-lance',64,'ice-lance-throw-a'],['relit-path',64,'lightning-call-a'],['driven-boulder',65,'meteor-call-a2'],['bevelled-hammer',65,'holy-smite-a2'],['tempered-fire',66,'fireball-throw-tone']]);
  const known=new Map(approvedSeries.map(r=>['remake-'+r.folder+'/'+r.file+'.js',r.id]));
  for(const s of studies){
    // every number of the page that is called confirmed is the drawing of that name, and no other one is in the picker
    const files={1:s.base,2:s.cleared&&'remake-64/'+s.cleared,3:'remake-64/'+s.draft,4:s.revised,5:s.toned};
    for(const [v,file] of Object.entries(files))if(file)assert.equal(known.get(file),s.editions[v],file);
    assert.deepEqual(approvedSeries.filter(r=>r.source===s.source).map(r=>r.id),Object.values(s.editions),s.key);
    for(const id of Object.values(s.editions)){assert.equal(entries.filter(e=>e.id===id).length,1,id);assert.equal(byEdition.get(id),s);assert.ok(art[id],id);}
  }
});
for(const s of studies)test(s.key+': same size and length as the confirmed drawing, clean before and after, whole = back under front',async()=>{
  const source=await import('../upstream/src/fx/'+s.source+'.js'),now=await load(s.base),files=['remake-64/'+s.draft,...s.cleared?['remake-64/'+s.cleared]:[],...s.revised?[s.revised]:[],...s.toned?[s.toned]:[]];
  for(const file of files){
    const d=await load(file),first=now.render(s.pose,1);
    for(const seed of [1,7,23])for(const n of [0,s.pose-1,s.pose,s.pose+7,Math.floor(s.frames*.6),s.frames-1]){
      const f=d.render(n,seed),{back,front}=d.halves(n,seed);
      assert.deepEqual([f.w,f.h],[first.w,first.h]);assert.deepEqual([f.w,f.h],source.meta.size.map(v=>v*2));
      assert.ok(same(f,d.render(n,seed)),'twice the same '+n);assert.equal(count(back).l,0);
      for(let i=0;i<f.color.length;i++){if(!(front.color[i]>>>24)&&f.color[i]!==back.color[i])assert.fail(file+' F'+n+' cell '+i);}
      // nothing touches the edge of the picture
      for(let x=0;x<f.w;x++)assert.ok(!(f.color[x]>>>24)&&!(f.color[(f.h-1)*f.w+x]>>>24),file+' F'+n+' edge');
      for(let y=0;y<f.h;y++)assert.ok(!(f.color[y*f.w]>>>24)&&!(f.color[y*f.w+f.w-1]>>>24),file+' F'+n+' edge');
    }
    for(const n of [-1,s.frames,s.frames+20])assert.deepEqual(count(d.render(n,1)),{c:0,l:0});
    for(const seed of [1,7])assert.ok(count(d.render(s.frames-1,seed)).c<40,file+' last frame '+count(d.render(s.frames-1,seed)).c);
    assert.ok(count(d.render(s.pose,1)).c>900);
  }
});
test('the blow falls on the frame it fell on',async()=>{
  // white belongs to the frame of the blow and the one after it
  for(const [key,hit] of [['meteor-call',62],['fireball-throw',43],['ice-lance-throw',35],['lightning-call',23],['holy-smite',15]]){
    const s=studies.find(e=>e.key===key),d=await load('remake-64/'+s.draft),white=n=>{let c=0;for(const v of d.render(n,1).color)if(v>>>24>200&&(v&255)>240&&(v>>>8&255)>240&&(v>>>16&255)>215)c++;return c;};
    const before=white(hit-2),at=white(hit),after=white(hit+1),later=white(hit+7);
    assert.ok(Math.max(at,after)>before&&Math.max(at,after)>later,key+' '+[before,at,after,later]);
  }
});
const pale=f=>{let c=0;for(let i=0;i<f.color.length;i++){const v=f.color[i],l=f.light[i],a=(v>>>24)/255;if([[0,34],[8,22],[16,16]].every(([s,ground])=>(v>>>s&255)*a+ground*(1-a)+(l>>>s&255)>=232))c++;}return c;};
test('the revised drafts strike on the same frame with far less white than the first ones',async()=>{
  // On the dark ground: cells of which red, green and blue are all 232 or more. [frame of the blow, frames after it]
  for(const [key,hit,frames] of [['meteor-call',62,[62,63,64,65]],['fireball-throw',43,[43,44,45,46]],['holy-smite',15,[15,16,17,18,20]]]){
    const s=studies.find(e=>e.key===key),first=await load('remake-64/'+s.draft),next=await load(s.revised);
    for(const seed of [1,7,23]){
      const sum=d=>frames.reduce((t,n)=>t+pale(d.render(n,seed)),0),a=sum(first),b=sum(next);
      assert.ok(b<a*.5,key+' seed '+seed+' '+a+' -> '+b);
      // the blow is still the brightest moment
      const at=Math.max(pale(next.render(hit,seed)),pale(next.render(hit+1,seed)));
      for(const n of [hit-2,hit-1,hit+7,hit+9])assert.ok(at>pale(next.render(n,seed)),key+' seed '+seed+' F'+n);
    }
    assert.equal(first.render(hit,1).w,next.render(hit,1).w);
  }
});
test('up to the blow and after its smoke the revised drafts are the first ones',async()=>{
  for(const [key,upto] of [['meteor-call',61],['fireball-throw',42],['holy-smite',14]]){
    const s=studies.find(e=>e.key===key),first=await load('remake-64/'+s.draft),next=await load(s.revised);
    for(const seed of [1,7])for(let n=0;n<=upto;n+=n>upto-4?1:4)assert.ok(same(first.render(n,seed),next.render(n,seed)),key+' seed '+seed+' F'+n);
  }
});
test('the fireball in new tones is the confirmed one: the same cells, opacity and light in every frame, and other colours',async()=>{
  const was=await load('remake-61/fireball-throw.js'),now=await load('remake-66/fireball-throw-tone.js');
  const light=(f,n)=>{let t=0;for(const v of f.color)t+=(v>>>24)/255*(.3*(v&255)+.59*(v>>>8&255)+.11*(v>>>16&255));return t;};
  for(const [seed,step] of [[1,1],[7,4],[23,4]])for(let n=0;n<205;n+=step){
    const a=was.halves(n,seed),b=now.halves(n,seed);let cells=0,other=0;
    for(const k of ['back','front'])for(let i=0;i<a[k].color.length;i++){
      const p=a[k].color[i],q=b[k].color[i];
      if(p>>>24!==q>>>24||a[k].light[i]!==b[k].light[i])assert.fail('seed '+seed+' F'+n+' '+k+' cell '+i);
      if(p>>>24){cells++;if(p!==q)other++;}
    }
    assert.ok(!cells||other>cells*.5,'seed '+seed+' F'+n+' '+other+' of '+cells);
  }
  // The blow keeps its strength: in the first four frames it is nearly as bright as before, and its white lies closer to where it struck.
  for(const seed of [1,7,23])for(const n of [43,44,45,46]){
    const a=was.render(n,seed),b=now.render(n,seed);
    assert.ok(light(b)>light(a)*.8,'seed '+seed+' F'+n+' '+(light(b)/light(a)).toFixed(2));
    if(n>44)assert.ok(pale(b)<pale(a),'seed '+seed+' F'+n+' white '+pale(a)+' -> '+pale(b));
  }
});
test('the left scene is gone and the rest of the meteor is untouched',async()=>{
  const a=await load('remake-62/meteor-call.js'),b=await load('remake-64/meteor-call-cleared.js');
  let changed=0;
  for(const seed of [1,7])for(let n=0;n<193;n+=seed===1?4:9){
    const p=a.render(n,seed),q=b.render(n,seed);
    for(let y=0;y<p.h;y++)for(let x=0;x<p.w;x++){const i=y*p.w+x;if(p.color[i]===q.color[i]&&p.light[i]===q.light[i])continue;changed++;if(x>=464)assert.fail('seed '+seed+' F'+n+' x '+x);}
  }
  assert.ok(changed>1e5);
  // frame 63 round the caster: nothing at all is drawn there any more
  const f=b.render(63,1);let left=0;for(let y=0;y<f.h;y++)for(let x=0;x<270;x++){const v=f.color[y*f.w+x];if(v>>>24)left++;}
  assert.equal(left,0);
});
test('with seed 1 the frames that differ are 0 to 110 and 112, and frame 0 differs in light alone',async()=>{
  const a=await load('remake-62/meteor-call.js'),b=await load('remake-64/meteor-call-cleared.js'),plane=(p,q)=>Buffer.compare(Buffer.from(p.buffer),Buffer.from(q.buffer))===0,differ=[];
  for(let n=0;n<193;n++){const p=a.render(n,1),q=b.render(n,1);if(!plane(p.color,q.color)||!plane(p.light,q.light))differ.push(n);if(!n)assert.ok(plane(p.color,q.color)&&!plane(p.light,q.light));}
  assert.deepEqual(differ,[...Array(111).keys(),112]);
});
test('the reviewed drawings are the files they were',()=>{
  const sum=p=>createHash('sha256').update(readFileSync(new URL('../tools/'+p,import.meta.url))).digest('hex').slice(0,16);
  for(const [file,hash] of Object.entries({'style-a':'153a2cd898512e33','meteor-call-cleared':'f63c09d5479e6c39','ice-lance-throw-a':'1f7bcc31c10ea74b','lightning-call-a':'bf223d9667b848d2','meteor-call-a':'983fc6c4ef311177','fireball-throw-a':'77cc932644a98f52','holy-smite-a':'4e44a720df19eaec'}))assert.equal(sum('remake-64/'+file+'.js'),hash,file);
  for(const [file,hash] of Object.entries({'meteor-call-a2':'40574a881fda37f7','holy-smite-a2':'b4e47cc61fa86b7b','fireball-throw-a2':'e6b3ff69d6ae1931','strike':'4598fdadc2f97285'}))assert.equal(sum('remake-65/'+file+'.js'),hash,file);
  assert.equal(sum('remake-66/fireball-throw-tone.js'),'07675bda9f33e823');
  for(const s of studies)assert.ok(existsSync(new URL('../tools/'+s.base,import.meta.url)));
});
test('the floor of the ice draft leaves the foot of the target free and keeps the free rows under it',async()=>{
  const d=await load('remake-64/ice-lance-throw-a.js');
  for(const seed of [1,7,23])for(const n of [44,65,80,96,110]){
    const {back,front}=d.halves(n,seed);
    for(const f of [back,front])for(let y=267;y<272;y++)for(let x=0;x<f.w;x++)assert.ok(!(f.color[y*f.w+x]>>>24),'row '+y+' F'+n);
  }
  for(const seed of [1,7,23]){const {front}=d.halves(65,seed);let c=0;for(let y=250;y<267;y++)for(let x=502;x<=522;x++)if(front.color[y*front.w+x]>>>24)c++;assert.ok(c<60,'seed '+seed+' '+c);}
});
