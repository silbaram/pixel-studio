// The adventurer who can stand in for the grey figure on the comparison pages (tools/remaining-review/figure.js and stance.js).
// A preview of the figure alone: strikes, hands, soles and the place on the floor are upstream's, his own are only how he waits and
// how he gets back to it, and no drawing, no exported picture and no page that does not ask for him changes.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
import {effects,index} from '../tools/remaining-review/catalog.js';
import {actors,outlined,preview,placeActor} from '../tools/remaining-review/staging.js';
import {figure} from '../tools/remaining-review/figure.js';
import {BREATH,REST,atReady,breathAt,poseOn} from '../tools/remaining-review/stance.js';
import {studies as five} from '../tools/remake-64/catalog.js';
import {studies as fight} from '../tools/remake-67/catalog.js';
import {poseAt,posed} from '../upstream/src/core/act.js';
import {skeleton,STAND} from '../upstream/src/core/rig.js';
import {createFrame} from '../upstream/src/core/fx.js';
import {stockActor} from '../upstream/src/core/actor.js';

const {round,abs,min,max}=Math,source=e=>import('../upstream/src/fx/'+e.source+'.js');
const people=effects.filter(e=>e.actor&&!outlined(e)),equal=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const bytes=a=>Buffer.from(a.buffer,a.byteOffset,a.byteLength),same=(a,b)=>bytes(a).equals(bytes(b));
const box=f=>{let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9;for(let i=0;i<f.n;i++){x0=min(x0,f.xs[i]);x1=max(x1,f.xs[i]);y0=min(y0,f.ys[i]);y1=max(y1,f.ys[i]);}return [x0,y0,x1,y1];};

test('every pose of a blow is upstream\'s own, at the moment it was',async()=>{
  // [first and last frame of the way back and the waiting], as the page and the README name them
  const own={'dash-strike':[23,68],'sword-combo':[57,89],'ground-pound':[58,114],'arrow-shot':[33,56],'pistol-shots':[36,77],'fireball-throw':[64,204],'ice-lance-throw':[44,130],'lightning-call':[42,89],'holy-smite':[33,83],'meteor-call':[89,192]};
  for(const e of people){
    const {act}=await source(e),mine=[];
    for(let n=0;n<e.frames;n++)if(!equal(poseAt(act.poses,n/30),poseOn(act.poses,n/30)))mine.push(n);
    const back=mine.filter(n=>n>8);
    if(own[e.key]){assert.equal(back[0],own[e.key][0],e.key);assert.ok(back.at(-1)<=own[e.key][1],e.key);}
    // the place he stands on is never his own
    for(let n=0;n<e.frames;n++){const a=poseAt(act.poses,n/30),b=poseOn(act.poses,n/30);assert.deepEqual([a.x??0,a.y??0],[b.x??0,b.y??0],e.key+' F'+n);assert.equal(a.weapon,b.weapon);}
    const study=[...five,...fight].find(s=>s.key===e.key);
    if(study)for(const n of study.hits??[study.pose])assert.ok(!mine.includes(n),e.key+' F'+n);
  }
});
test('he is drawn on the same joints: hands, soles and head where the grey figure has them',async()=>{
  for(const key of ['dash-strike','sword-combo','ground-pound','arrow-shot','pistol-shots','fireball-throw']){
    const e=index[key],{act}=await source(e);
    for(const n of [2,7,17,24,43]){
      if(n>=e.frames)continue;
      const p=poseAt(act.poses,n/30),grey=posed(p),him=figure(p,1),J=skeleton(p).joints,a=box(grey),b=box(him);
      // the outlines agree but for the hair, the plates on the shoulders and the shafts of the boots
      for(let i=0;i<4;i++)assert.ok(abs(a[i]-b[i])<=4,key+' F'+n+' '+a+' / '+b);
      const at=(f,k,scale,r)=>{const [x,y]=J[k];for(let i=0;i<f.n;i++)if(abs(f.xs[i]/scale-x)<=r&&abs(f.ys[i]/scale-y)<=r)return true;return false;};
      const fine=figure(p,2);
      // the toe of a foot that pushes off lies under the floor, where neither figure is drawn
      for(const k of ['handN','handF','ankleN','ankleF','toeN','toeF','head'])if(J[k][1]<1)assert.ok(at(him,k,1,2)&&at(fine,k,2,2),key+' F'+n+' '+k);
      // on the floor the soles touch the row of the floor and nothing goes under it
      if(!(p.y<0)){assert.ok(max(...fine.ys)<=1,key+' F'+n+' under the floor '+max(...fine.ys));assert.ok(b[3]>=-1&&b[3]<=0,key+' F'+n+' '+b[3]);}
    }
  }
});
// Runs of cells on the row that lies on the floor, as they are seen.
const soles=(f,ox=0,oy=0)=>{const row=[...new Set(Array.from({length:f.n},(_,i)=>i).filter(i=>f.ys[i]+oy===-1).map(i=>f.xs[i]+ox))].sort((a,b)=>a-b),runs=[];for(const x of row){const l=runs.at(-1);if(l&&l[1]>=x-2)l[1]=x;else runs.push([x,x]);}return runs;};
test('on the way back a boot goes on its way only when it is off the floor, by the cells that are shown',async()=>{
  for(const e of people){
    const {act}=await source(e);let last;
    for(let n=0;n<e.frames;n++){
      const p=poseOn(act.poses,n/30,e.frames/30),mine=!equal(p,poseAt(act.poses,n/30)),X=round(p.x??0),J=skeleton(p).joints;
      const now={mine,runs:soles(figure(p,2),2*X,2*round(p.y??0)),at:[J.ankleN[0]+X,J.ankleF[0]+X]};
      if(last?.mine&&mine)for(const a of last.runs)for(const b of now.runs)if(a[0]<=b[1]&&b[0]<=a[1]&&(b[0]-a[0])*(b[1]-a[1])>0){
        // both ends of what touches the floor have gone the same way: a heel that peels off does that while the ankles stay where they are
        const slid=max(...now.at.map((v,i)=>abs(v-last.at[i])));
        assert.ok(slid<.3&&max(abs(b[0]-a[0]),abs(b[1]-a[1]))<=2,e.key+' F'+n+' '+a+' > '+b+' ankle '+slid.toFixed(2));
      }
      if(mine&&!(p.y<-.5))assert.ok(now.runs.length,e.key+' F'+n+' both feet in the air');
      last=now;
    }
  }
});
test('a foot that stands does not move over the floor on the way back, and no joint jumps',async()=>{
  for(const e of people){
    const {act}=await source(e);let last,was,slid=0;
    for(let n=0;n<e.frames;n++){
      const up=poseAt(act.poses,n/30),raw=poseOn(act.poses,n/30),p={...STAND,...raw},J=skeleton(raw).joints,X=round(p.x??0),mine=!equal(up,raw);
      if(last&&mine){
        for(const [k,h] of [['ankleN','ffy'],['ankleF','fby']])if(p[h]>=-4.3&&was[h]>=-4.3&&!(p.y<-.5)&&!(was.y<-.5))slid+=abs(J[k][0]+X-last.J[k][0]-last.X)>.3?abs(J[k][0]+X-last.J[k][0]-last.X):0;
        // while he stands with both feet down the body follows in steps no longer than the blows have
        if(n>8&&!(p.y<-.5)&&!(was.y<-.5))for(const k of Object.keys(J)){const d=Math.hypot(J[k][0]-last.J[k][0],J[k][1]-last.J[k][1]);assert.ok(d<8.5,e.key+' F'+n+' '+k+' '+d.toFixed(1));}
      }
      last={J,X};was=p;
    }
    assert.ok(slid<1,e.key+' slides '+slid.toFixed(1));
  }
});
test('at rest and at the ready he stands over his feet, half a step apart, with both hands clear of the body',()=>{
  const poses={rest:REST,bare:atReady({ffx:7,fbx:-7,crouch:3}),sword:atReady({ffx:7,fbx:-7,crouch:3,weapon:'sword'}),bow:atReady({ffx:7,fbx:-7,crouch:3,weapon:'bow'}),pistol:atReady({ffx:7,fbx:-7,crouch:3,weapon:'pistol'})};
  for(const [name,p] of Object.entries(poses)){
    const J=skeleton(p).joints,feet=[J.ankleN[0],J.ankleF[0]].sort((a,b)=>a-b),gap=feet[1]-feet[0];
    assert.ok(gap>=5&&gap<=12,name+' feet '+gap.toFixed(1));
    assert.ok(J.pelvis[0]>feet[0]-1&&J.pelvis[0]<feet[1]+1,name+' hips over the feet');
    // knees soft, but not a chair: the front one is less than half a thigh ahead of the hips
    assert.ok(max(J.kneeN[0],J.kneeF[0])-J.pelvis[0]<7,name+' knee '+(max(J.kneeN[0],J.kneeF[0])-J.pelvis[0]).toFixed(1));
    assert.ok(max(p.fx??-3,p.bx??5)-min(p.fx??-3,p.bx??5)>1.5,name+' hands');
    const f=figure(p,2);assert.ok(max(...f.ys)<=1&&max(...f.ys)>=-1,name+' soles '+max(...f.ys));
  }
});
const guard={ffx:7,fbx:-7,crouch:3},stands={rest:REST,bare:atReady(guard),sword:atReady({...guard,weapon:'sword',sa:-.85}),two:atReady({...guard,two:true,weapon:'sword',sa:-1}),bow:atReady({...guard,weapon:'bow',sa:-.4}),pistol:atReady({...guard,weapon:'pistol',sa:.9})};
const cells=(p,scale=2)=>{const f=figure(p,scale),m=new Map();for(let i=0;i<f.n;i++)m.set(f.xs[i]*1000+f.ys[i],f.color[i]);return m;};
const breathing=(p,n)=>{const breath=breathAt(n);return breath?{...p,breath}:p;};
test('one breath: the ribs first, then what hangs on them, a longer way out, and the same frame is the same drawing in every breath',()=>{
  assert.deepEqual(BREATH,{in:40,out:50,all:102});
  const first={},gone={},order=['chest','shoulder','cloth','elbow','head','hand'].sort();
  for(let n=0;n<BREATH.all;n++){
    const b=breathAt(n);
    for(const k of [1,2,7])assert.deepEqual(breathAt(n+k*BREATH.all),b,'F'+n);
    if(b){assert.deepEqual(Object.keys(b).sort(),order);for(const k of order){if(b[k]>0)first[k]??=n;if(b[k]===1)gone[k]=n;}}
  }
  for(const k of order)if(k!=='chest')assert.ok(first[k]>first.chest,k+' '+first[k]);
  assert.ok(first.hand>first.elbow&&first.elbow>first.shoulder);
  // empty before the next one begins, so that the edge of a breath cannot be seen
  for(const n of [0,1,5,90,95,101])assert.equal(breathAt(n),null,'F'+n);
  // up in one go and down in one go, more slowly
  for(const k of order){let turns=0,up=true;for(let n=1;n<BREATH.all;n++){const d=(breathAt(n)?.[k]??0)-(breathAt(n-1)?.[k]??0);if(d&&(d>0)!==up){turns++;up=d>0;}}assert.equal(turns,1,k);}
  const chest=Array.from({length:BREATH.all},(_,n)=>breathAt(n)?.chest??0),top=chest.indexOf(1),fall=chest.lastIndexOf(1),end=chest.findLastIndex(v=>v>0);
  assert.ok(end-fall>top-first.chest,'out '+(end-fall)+' in '+(top-first.chest));
});
test('breath moves neither feet nor hips, keeps the head and what he holds whole, and does not flicker',()=>{
  for(const [name,p] of Object.entries(stands)){
    const still=cells(p),frames=Array.from({length:BREATH.all},(_,n)=>cells(breathing(p,n))),peak=frames[42];
    assert.ok(frames[95].size===still.size&&[...still].every(([k,c])=>frames[95].get(k)===c),name+' empty is the still pose');
    const y=k=>k-round(k/1000)*1000,floor=m=>[...m].filter(([k])=>y(k)>=-10).sort((a,b)=>a[0]-b[0]);
    // boots: every cell of the lowest ten rows, colour and all. (The lower end of the bow hangs there, and rises by a cell with the hand.)
    if(name!=='bow')for(const [n,m] of frames.entries())assert.deepEqual(floor(m),floor(still),name+' F'+n);
    const run=m=>soles({n:m.size,xs:[...m.keys()].map(k=>round(k/1000)),ys:[...m.keys()].map(y)});
    for(const [n,m] of frames.entries())assert.deepEqual(run(m),run(still),name+' soles F'+n);
    // it is seen: the shoulders are two cells higher, the top of the hair one
    const top=m=>min(...[...m.keys()].map(y));if(!p.weapon||p.weapon==='pistol')assert.equal(top(peak),top(still)-1,name);
    let changed=0;for(const k of new Set([...peak.keys(),...still.keys()]))changed+=peak.get(k)!==still.get(k);assert.ok(changed>250,name+' '+changed);
    // a cell that shows another colour for a moment only and goes back to the one before: next to none
    let back=0;for(const k of new Set(frames.flatMap(m=>[...m.keys()]))){let at=0,was=frames.at(-1).get(k),before;for(let n=0;n<BREATH.all;n++){const c=frames[n].get(k);if(c===was)continue;if(n-at<=3&&c===before)back++;before=was;was=c;at=n;}}
    assert.ok(back<=8,name+' flickers '+back);
    // the weapon goes with the hand as one drawing: where its bright metal was, it is one row higher
    if(p.weapon&&p.weapon!=='bow'){const metal=[...still].filter(([k,c])=>round(k/1000)>26&&(c&255)>200&&(c>>>8&255)>200&&(c>>>16&255)>200);assert.ok(metal.length>25);const kept=metal.filter(([k,c])=>peak.get(k-1)===c).length;assert.ok(kept>metal.length*.95,name+' '+kept+' of '+metal.length);}
  }
});
test('in a fight he breathes only while he waits: none in a blow, none before it, and it is back as he turns back',async()=>{
  const begins={'dash-strike':56,'sword-combo':64,'ground-pound':65,'arrow-shot':41,'pistol-shots':44,'fireball-throw':71};
  for(const e of people){
    const {act}=await source(e),end=e.frames/30,on=[];
    for(let n=0;n<e.frames;n++){
      const p=poseOn(act.poses,n/30,end),{breath,...rest}=p,without=poseOn(act.poses,n/30);
      assert.deepEqual(poseOn(act.poses,n/30,end),p);
      if(!breath)continue;
      on.push(n);assert.ok(!equal(rest,poseAt(act.poses,n/30)),e.key+' F'+n+' breath in a pose of a blow');
      // the place on the floor and the feet are those of the pose without breath
      const {breath:_,...plain}=without;assert.deepEqual(rest,plain,e.key+' F'+n);
      const a=skeleton(rest).joints,b=skeleton(p).joints;assert.deepEqual([a.ankleN,a.ankleF,a.pelvis],[b.ankleN,b.ankleF,b.pelvis]);
    }
    if(begins[e.key])assert.equal(on[0],begins[e.key],e.key);
    const study=[...five,...fight].find(s=>s.key===e.key);
    if(study)for(const n of study.hits??[study.pose])assert.ok(!on.includes(n),e.key+' F'+n);
  }
});
test('nothing but the figure is new: the target, the grey figure and the effect stay cell for cell',async()=>{
  for(const [key,n] of [['fireball-throw',84],['dash-strike',34],['arrow-shot',24],['life-steal',20]]){
    const e=index[key],module=await source(e),d=await import('../tools/remake-'+e.folder+'/'+key+'.js'),a={module,item:e,render:d.render,halves:d.halves,seed:e.seed};
    const plain=actors(a,n),old=actors(a,n,'old'),him=actors(a,n,'new'),none=d.render(n,e.seed);
    assert.ok(same(plain.color,old.color)&&!plain.person&&!old.person&&!!him.person,key);
    // without the grey figure upstream's stage is the target alone, and that is what lies under the new one
    const bare=Uint32Array.from(plain.color),[ox,oy]=module.meta.origin,q=poseAt(module.act.poses,n/30),g=posed(q);let left=0;
    const under=new Set();for(let i=0;i<g.n;i++)under.add((oy+round(q.y??0)+g.ys[i])*module.meta.size[0]+ox+round(q.x??0)+g.xs[i]);
    for(let i=0;i<bare.length;i++)if(!under.has(i)){assert.equal(him.color[i],bare[i],key+' cell '+i);left+=!!bare[i];}
    assert.ok(module.act.target?left>200:true,key);
    // drawing him changes neither light nor drawing: what the page exports is `render`, before and after
    const view=preview(a,n,him),was=preview(a,n,old);
    assert.ok(same(view.light,was.light)&&!same(view.color,was.color),key);
    const again=d.render(n,e.seed);assert.ok(same(none.color,again.color)&&same(none.light,again.light),key);
  }
});
test('effects that carry the outline of the grey figure keep the grey figure',async()=>{
  const list=effects.filter(e=>e.actor&&outlined(e));
  assert.ok(list.some(e=>e.key==='hit-flash')&&list.every(e=>e.key==='hit-flash'||e.folder===51));
  for(const e of list){
    const module=await source(e),a={module,item:e,seed:e.seed},one=actors(a,3),two=actors(a,3,'new');
    assert.ok(!two.person&&same(one.color,two.color),e.key);
    let cells=0;for(const v of one.color)cells+=!!v;assert.equal(cells,stockActor(2).pixels.filter(Boolean).length,e.key);
  }
});
test('he is a preview of the comparison pages: the studio, the drawings and what they are packed into do not know him',()=>{
  const walk=(dir,out=[])=>{for(const f of readdirSync(new URL(dir,import.meta.url),{withFileTypes:true})){if(f.isDirectory())walk(dir+f.name+'/',out);else if(/\.(m?js|html)$/.test(f.name))out.push(dir+f.name);}return out;};
  const knows=f=>/remaining-review\/(figure|stance|staging)\.js|\.\/(figure|staging)\.js/.test(readFileSync(new URL(f,import.meta.url),'utf8'));
  assert.deepEqual(walk('../src/').filter(knows),[]);
  assert.deepEqual(walk('../tools/').filter(knows).sort(),['../tools/assembly-kit/worker.js','../tools/remaining-review/renderer.js','../tools/remaining-review/staging.js','../tools/remake-63/renderer.js','../tools/remake-64/renderer.js','../tools/remake-67/stance.js','../tools/signature-skills/render.js','../tools/signature-skills/worker.js']);
  for(const k of [1,2]){const f=createFrame(80*k,80*k),blank=createFrame(80,80);blank.person=scale=>({...figure(REST,scale),ox:40,oy:70});placeActor(f,blank,k);assert.ok(f.color.filter(Boolean).length>300*k);}
});
