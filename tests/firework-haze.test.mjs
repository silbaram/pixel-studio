// The haze of the firework that bursts, drawn a second time: `petal-haze-2`. The first
// drawing left a ring with an empty middle, which stood out over a bright ground more than
// the stars. The first one stays under its own name, picture by picture. What both have in
// common with the rest of their bundle is looked at in smoke-batch-6.test.mjs.
import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {compileGuidedDocument,parseGuidedDocument,serializeGuidedDocument} from '../src/core/guided-authoring.js';
import {editionSource,setEdition} from '../src/effects/material-parts/editions.js';
import {burstLooks6,createBurstHaze} from '../src/effects/material-parts/mist-dust.js';
import {createOpenHaze,openLooks} from '../src/effects/material-parts/open-haze.js';
import {upstreamBundles} from '../src/effects/upstream-bundles.js';
import {area,backs,edges,effects,impactDrawing,mass,picture} from '../tools/smoke-batch-6/drawings.js';
import {impactDocument,impactFile} from '../tools/smoke-batch-6/review.js';

const first=JSON.parse(readFileSync(new URL('fixtures/firework-haze-first.json',import.meta.url))),length=effects.burst.length,id='pixelfx-explosions-firework-burst';
const bytes=a=>new Uint8Array(a.buffer,a.byteOffset,a.byteLength),sha=h=>h.digest('hex').slice(0,24);
const copy=f=>({w:f.w,h:f.h,color:f.color.slice(),light:f.light.slice()}),mean=list=>list.reduce((n,v)=>n+v,0)/list.length;
// All frames of the original, the first and the second drawing.
const kept=new Map();
function three(seed,kind='smoke'){
  const key=kind+seed;
  if(!kept.has(key))kept.set(key,[['burst','original'],['burst','candidate'],['burst-2','candidate']].map(([name,form])=>{
    const d=impactDrawing(name,kind,seed,form);
    return Array.from({length},(_,n)=>copy(d.read(n)));
  }));
  return kept.get(key);
}
// The middle of the haze against what lies around it: under 1 it is a ring.
function hollow(f){
  let sx=0,sy=0,s=0,way=0,inside=0,around=0;
  const cells=[];
  f.color.forEach((c,i)=>{
    const a=c>>>24,x=i%f.w,y=Math.floor(i/f.w);
    if(!a)return;
    cells.push([x,y,a]);sx+=x*a;sy+=y*a;s+=a;
  });
  sx/=s;sy/=s;
  for(const [x,y,a] of cells)way+=a*Math.hypot(x-sx,y-sy)/s;
  for(const [x,y,a] of cells){
    const r=Math.hypot(x-sx,y-sy)/way/1.5;
    if(r<.4)inside+=a/.16;else if(r>.6&&r<.9)around+=a/.45;
  }
  return inside/(around||1);
}
// How far the haze stands out from the ground, at its strongest twentieth.
function strong(f,back){
  const cells=new Uint32Array(picture({...f,light:new Uint32Array(f.light.length)},back).buffer),ground=[1,3,5].map(k=>parseInt(backs[back].slice(k,k+2),16)),found=[];
  for(const c of cells){
    const most=Math.max(...[0,8,16].map((k,i)=>Math.abs((c>>>k&255)-ground[i])));
    if(most>4)found.push(most);
  }
  found.sort((a,b)=>a-b);
  return found[Math.floor(found.length*.95)]??0;
}
const seeds=[9,34,17,53,1,2,11,64,75,940],late=[35,40,46,52,58,64,69];

test('the first drawing is what it was: its pictures, its packaged text and what was saved',()=>{
  const {source}=upstreamBundles.find(b=>b.id===id);
  assert.equal(sha(createHash('sha256').update(editionSource(id,source,'petal-haze'))),first.text);
  for(const [key,expected] of Object.entries(first.frames)){
    const [kind,seed]=key.split(' '),h=createHash('sha256');
    for(const f of three(Number(seed),kind)[1])h.update(bytes(f.color)).update(bytes(f.light));
    assert.equal(sha(h),expected,key);
  }
  for(const [key,saved] of Object.entries(first.documents)){
    const doc=parseGuidedDocument(JSON.stringify(saved)),[kind,form]=key.split(' ');
    assert.deepEqual(JSON.parse(serializeGuidedDocument(doc)),saved,key);
    assert.deepEqual({...impactDocument('burst',kind,17,form),id:saved.id},doc,key);
    assert.equal(compileGuidedDocument(doc).recipe.assets.length,1);
  }
});

test('no ring: the middle is never emptier than what lies around it',()=>{
  const all=[[],[],[]];
  for(const seed of seeds)for(const n of late)three(seed).forEach((list,i)=>{if(mass(list[n])>8)all[i].push([hollow(list[n]),seed,n]);});
  const [was,ring,open]=all.map(list=>list.toSorted((a,b)=>a[0]-b[0]));
  assert.ok(open[0][0]>1.3,'the second '+open[0]);
  assert.ok(mean(open.map(v=>v[0]))>=mean(was.map(v=>v[0]))*.95);
  // That it was one before shows that this can tell.
  assert.ok(mean(ring.map(v=>v[0]))<.75,'the first '+mean(ring.map(v=>v[0])));
});

test('over both grounds it stands out no more than the discs did, and less than the ring',()=>{
  for(const back of ['bright','dark']){
    const [was,ring,open]=[0,1,2].map(i=>seeds.map(seed=>mean(late.map(n=>strong(three(seed)[i][n],back)))));
    seeds.forEach((seed,k)=>assert.ok(open[k]<ring[k]*1.05&&open[k]<was[k]*(back==='bright'?1.05:1.6),[back,seed,was[k],ring[k],open[k]].join(' ')));
    assert.ok(mean(open)<mean(ring)*.9,back+' '+[was,ring,open].map(mean));
    if(back==='bright')assert.ok(mean(open)<mean(was),back+' '+[was,open].map(mean));
  }
});

test('the thread of what climbed is that of the first drawing',()=>{
  const tools={VAPOUR:1,mix:a=>a,scale:a=>a,smooth:(a,b,x)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t);},WHITE:0xffffffff},look=burstLooks6['explosions/firework-burst'],source='explosions/firework-burst';
  const birth=q=>({x:q.x,y:q.y,vx:q.vx,vy:q.vy}),of=make=>{let made;return list=>{made=[];make((p,masses,how)=>made.push(...masses.map(m=>({...m,how}))))({},list,1);return made;};};
  const old=of(draw=>createBurstHaze(draw,birth,tools,look)),now=of(draw=>createOpenHaze(createBurstHaze,draw,birth,tools,look,openLooks[source]));
  const q=(i,size)=>({k:1,delay:0,x:i*2,y:-i*9,vx:Math.cos(i)*20,vy:Math.sin(i)*20,size,max:2,life:1.7-i*.1,seed:i*1.713+.3,col:0xff806070}),small=Array.from({length:7},(_,i)=>q(i,1.2+i*.3)),large=Array.from({length:6},(_,i)=>q(i,6+i));
  // Alone, and with the burst in the same list: the thread comes first and is the same.
  assert.deepEqual(now(small),old(small));
  const both=now([...large.slice(0,3),...small,...large.slice(3)]);
  assert.deepEqual(both.slice(0,old(small).length),old(small));
  assert.equal(both.length,old(small).length+large.length*3);
  // In the effect itself: until the burst every cell, and the light always.
  for(const seed of [9,17,53]){
    const [was,a,b]=three(seed),start=a.findIndex((f,n)=>f.color.some((c,i)=>c!==b[n].color[i])),burst=was.findIndex((f,n)=>n&&mass(f)>mass(was[n-1])*4+50);
    assert.equal(start,burst,'burst '+seed);
    assert.ok(start>=10&&a.slice(0,start).filter(f=>area(f,1)).length>=5,seed+' '+start);
    assert.ok(three(seed,'whole').every((list,_,[was])=>list.every((f,n)=>f.light.every((v,i)=>v===was[n].light[i]))),'light '+seed);
  }
});

test('what is torn off lies along the ways of the burst, with gaps between them',()=>{
  // At the same distance from the middle the first drawing is as thick all around. This
  // one is thick on a way and thin between two.
  const uneven=f=>{
    let sx=0,sy=0,s=0,far=0;
    f.color.forEach((c,i)=>{const a=c>>>24;sx+=a*(i%f.w);sy+=a*Math.floor(i/f.w);s+=a;});
    sx/=s;sy/=s;
    f.color.forEach((c,i)=>{far+=(c>>>24)*Math.hypot(i%f.w-sx,Math.floor(i/f.w)-sy)/s;});
    const turn=new Float64Array(24);
    f.color.forEach((c,i)=>{
      const x=i%f.w-sx,y=Math.floor(i/f.w)-sy,r=Math.hypot(x,y)/far;
      if(r>.9&&r<1.7)turn[Math.floor((Math.atan2(y,x)/Math.PI+1)*12)%24]+=c>>>24;
    });
    const m=mean([...turn]);
    return Math.sqrt(mean([...turn].map(v=>(v-m)**2)))/m;
  };
  const [ring,open]=[1,2].map(i=>mean(seeds.flatMap(seed=>[40,52].map(n=>uneven(three(seed)[i][n])))));
  assert.ok(open>ring*1.25,[ring,open].join(' '));
  const text=readFileSync(new URL('../src/effects/material-parts/open-haze.js',import.meta.url),'utf8');
  assert.ok(!/\bseed\s*[=!<>]==?|\bseeds\b|\bframe\b\s*[=!<>]|Math\.random|Date\./.test(text));
});

test('it is there as long as the discs and goes as slowly',()=>{
  for(const seed of seeds){
    const [was,,open]=three(seed),there=list=>list.flatMap((f,n)=>area(f,1)?[n]:[]),[a,b]=[was,open].map(there),amount=list=>list.reduce((n,f)=>n+mass(f),0);
    assert.equal(a[0],b[0],'start '+seed);
    assert.ok(b.at(-1)<=a.at(-1)&&b.at(-1)>=a.at(-1)-3,'end '+seed+' '+[a.at(-1),b.at(-1)]);
    const share=amount(open)/amount(was);
    assert.ok(share>.65&&share<1.2,'amount '+seed+' '+share);
    // From its most on it only gets less, without a step.
    const list=open.map(mass),top=list.indexOf(Math.max(...list));
    for(let n=top+1;n<length;n++)assert.ok(list[n]<=list[n-1]+list[top]*.02&&list[n-1]-list[n]<list[top]*.08,'F'+n+' '+seed+' '+[list[n-1],list[n]]);
    assert.ok(open.every(f=>!edges(f).some(Boolean)),'frame '+seed);
  }
});

test('the three files are told apart, and each goes back to the original',()=>{
  const names=[['burst','original'],['burst','candidate'],['burst-2','original'],['burst-2','candidate'],['burst-first','original'],['burst-first','candidate']];
  for(const kind of ['smoke','whole']){
    const files=names.map(([name,form])=>[impactFile(name,kind,34,form),impactDocument(name,kind,34,form).cues.map(cue=>cue.options.edition)]);
    assert.deepEqual(files.map(([,version])=>version[0]),[undefined,'petal-haze',undefined,'petal-haze-2','petal-haze','petal-haze-2']);
    assert.equal(files[4][0],'petal-haze-'+kind+'-seed34.guided.json');
    assert.equal(files[3][0],files[5][0]);
    for(const edition of ['petal-haze','petal-haze-2']){
      const doc=structuredClone(impactDocument('burst',kind,34,'original')),plain=structuredClone(doc.cues);
      setEdition(doc.cues[0].options,edition);
      const again=parseGuidedDocument(serializeGuidedDocument(doc));
      assert.equal(again.cues[0].options.edition,edition);
      setEdition(again.cues[0].options,undefined);
      assert.deepEqual(again.cues,plain);
    }
  }
});
