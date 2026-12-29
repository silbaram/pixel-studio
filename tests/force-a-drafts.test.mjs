// Five drawings in style A (tools/remake-69) beside those that were confirmed first: the rocket, the stomp, the beam, the five darts
// and the drain. The second drawing of the rocket and of the darts is in the picker, no first draft is. Each keeps the size, the length and the moments of its original, and each blow is
// looked for on the target itself, on the very frame on which the original's target reacts. What is measured is the front of the
// drawing alone, without figures: neither the white flash of the target on the page nor something that merely flies in can pass for a blow.
// That second drawing (`-a2.js`, the number 4 of the page) goes through every check of the first one with the same bounds, and through
// those at the end, which hold what was revised and that the one in the picker is the drawing that was reviewed.
// The five darts come so close together that the debris of one is in the air when the next one lands; each is measured by what it adds alone.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {studies,study,trials,byEdition,settledPair,links,pairName} from '../tools/remake-69/catalog.js';
import {arrivals} from '../tools/remake-69/arrivals.js';
import {byEdition as fights} from '../tools/remake-67/catalog.js';
import {approvedSeries} from '../src/effects/material-parts/approved-series.js';
import {art} from '../src/effects/material-parts/generated/remake-art.js';
import {upstreamBundles} from '../src/effects/upstream-bundles.js';
import {draftsFor,editionsFor} from '../src/effects/material-parts/editions.js';
import {entries} from '../tools/approved-compare/catalog.js';
import {actors} from '../tools/remaining-review/staging.js';
import {Target} from '../upstream/src/core/act.js';

const load=(s,v='a')=>Promise.all([import('../upstream/src/fx/'+s.source+'.js'),import('../tools/'+s.base),import('../tools/remake-69/'+s.key+'-'+v+'.js')]);
const second=studies.filter(s=>s.revised),drafts=[...studies.map(s=>[s,'a']),...second.map(s=>[s,'a2'])],own_=(s,v)=>s.key+(v==='a'?'':', revised');
const count=f=>{let c=0,l=0;for(let i=0;i<f.color.length;i++){if(f.color[i]>>>24)c++;if(f.light[i]&0xffffff)l++;}return {c,l};};
const same=(a,b)=>Buffer.compare(Buffer.from(a.color.buffer),Buffer.from(b.color.buffer))===0&&Buffer.compare(Buffer.from(a.light.buffer),Buffer.from(b.light.buffer))===0;
// On the dark ground: cells of which red, green and blue are all 232 or more.
const pale=f=>{let c=0;for(let i=0;i<f.color.length;i++){const v=f.color[i],l=f.light[i],a=(v>>>24)/255;if([[0,34],[8,22],[16,16]].every(([s,ground])=>(v>>>s&255)*a+ground*(1-a)+(l>>>s&255)>=232))c++;}return c;};
const rgb=v=>[v&255,v>>>8&255,v>>>16&255];
// A drawing made again from its own text, with a few pieces of it exchanged. Every piece has to be there exactly once, so that a copy
// that is no longer changed as it should be cannot pass unseen. `more` is added at the end.
const redrawn=(key,pieces=[],more='',v='a')=>{
  const at=new URL('../tools/remake-69/'+key+'-'+v+'.js',import.meta.url);let text=readFileSync(at,'utf8');
  for(const [a,b] of pieces){assert.equal(text.split(a).length,2,key+' no longer has once: '+a);text=text.replace(a,()=>b);}
  text=text.replace(/from '(\.[^']+)'/g,(_,path)=>"from '"+new URL(path,at).href+"'")+more;
  return import('data:text/javascript;base64,'+Buffer.from(text).toString('base64'));
};

test('five studies with buttons on the frames of the original; the second drawing of two is in the picker and no first draft is',async()=>{
  assert.deepEqual(studies.map(s=>[s.key,s.approved,s.hits,s.frames,s.loop]),[['rocket-launcher','sagging-rocket',[35],197,false],['earth-stomp','rising-seam',[15],104,false],
    ['arcane-beam','twisted-beam',[3,21],36,true],['arcane-missiles','homing-darts',[24,26,29,33,36],53,false],['life-steal','returning-blood',[1],66,false]]);
  assert.deepEqual(approvedSeries.filter(r=>r.folder===69).map(r=>[r.id,r.source,r.file,r.seed,r.pose]),[['splintering-darts','arcane/arcane-missiles','arcane-missiles-a2',3,36],['piercing-blast','moves/rocket-launcher','rocket-launcher-a2',1,37]]);
  assert.equal(approvedSeries.length,Object.keys(art).filter(k=>approvedSeries.some(r=>r.id===k)).length);
  assert.deepEqual([...trials.keys()],['rising-seam','twisted-beam','returning-blood']);
  assert.deepEqual([...byEdition].map(([id,s])=>[id,s.key,settledPair(id)]),[['sagging-rocket','rocket-launcher','01'],['piercing-blast','rocket-launcher','04'],['homing-darts','arcane-missiles','01'],['splintering-darts','arcane-missiles','04']]);
  for(const s of studies){
    const own=[s.approved,...s.edition?[s.edition]:[]],effect='pixelfx-'+s.source.replace('/','-');
    assert.deepEqual(entries.filter(e=>e.source===s.source).map(e=>e.id),own.toReversed());assert.deepEqual(editionsFor(effect).map(e=>e.id),own);assert.ok(!draftsFor(effect).some(e=>own.includes(e.id)));assert.deepEqual(Object.values(s.editions),own);
    assert.ok(s.state.includes(s.edition?'A 확정판과 기존 확정판을 모두':'등록하지 않은 시안')&&s.fix&&s.gap&&s.lack&&s.refs.length>=2&&s.keys.some(([n])=>n===0),s.key);
    assert.ok(s.keys.every(([n],i)=>n<s.frames&&(!i||n>s.keys[i-1][0])),s.key);
    for(const n of [...s.hits,...s.marks])assert.ok(s.keys.some(([k])=>k===n),s.key+' F'+n);
    for(const n of s.hits)assert.ok(s.keys.some(([k,name])=>k===n-1&&name.includes('직전')),s.key+' the frame before F'+n);
    assert.deepEqual(s.pairs,['13','013','03','33',...(s.revised?['134','14','34','44','04','014']:[])]);assert.equal(pairName('13',s),'기존 확정판 ↔ A 시안');assert.equal(pairName('33',s),'A 시안 · 기존 인물 ↔ 새 인물');
    for(const l of links(s))assert.ok(l.href.startsWith('../remake-69/index.html?effect='+s.key+'&pair=')&&s.pairs.includes(l.href.match(/pair=(\d+)/)[1]),l.href);
  }
  // the second drafts: the number 4, beside the first ones and not in their place
  assert.deepEqual(second.map(s=>[s.key,s.revised,s.draft]),['rocket-launcher','arcane-missiles'].map(k=>[k,'remake-69/'+k+'-a2.js','../remake-69/'+k+'-a.js']));
  for(const s of second){assert.equal(pairName('134',s),'기존 확정판 · A 시안 · A 확정판');assert.equal(pairName('14',s),'기존 확정판 ↔ A 확정판');assert.equal(pairName('04',s),'오리지널 ↔ A 확정판');assert.ok(s.state.includes('A 시안은 등록하지 않았고')&&s.fix.includes('A 확정판')&&links(s)[0].href.includes('pair=134')&&links(s)[1].href.includes('pair=14&'));assert.ok(s.span[0]<s.hits[0]&&s.span[1]>s.hits.at(-1)&&s.span[1]<s.frames);}
  assert.ok(studies.every(s=>!s.revised===!s.edition&&(s.revised||!s.span)));
  const page=readFileSync(new URL('../tools/remake-69/index.html',import.meta.url),'utf8'),room=readFileSync(new URL('../tools/approved-compare/index.html',import.meta.url),'utf8');
  assert.ok(page.includes('data-list="../remake-69/catalog.js"')&&page.includes('data-look="new"'));
  assert.ok(room.includes('A 시안이 있는 3종')&&room.includes('새로 확정 13종')&&room.includes('../remake-69/index.html')&&studies.every(s=>!fights.has(s.approved)));
});
test('the drawing in the picker is the reviewed one, cell for cell, over its whole length and for the seeds that once gave trouble',async()=>{
  for(const s of second){
    const own=await import('../tools/'+s.revised),{options}=upstreamBundles.find(b=>b.id==='pixelfx-'+s.source.replace('/','-')).meta,packed=new Function('const forge='+art['relief-forge']+';\nconst ink='+art['quiet-ink']+';\nreturn '+art[s.edition])();
    for(const seed of [s.seed,3,53])for(let n=0;n<s.frames;n++)assert.ok(same(packed.render(n,seed,options,options),own.render(n,seed)),s.key+' seed '+seed+' F'+n);
  }
});
test('every hit is the frame on which the target of the original is first seen to react, none a frame beside it',async()=>{
  for(const s of studies){
    const [module]=await load(s),{act}=module,seen=(hits,n)=>actors({module:{...module,act:{...act,hits}},item:s,seed:s.seed},n,'old').color,first=[];
    // One hit more and one hit less: the first frame on which the two pictures of the stage are not the same.
    for(let i=0;i<act.hits.length;i++){if(act.hits[i].target===false)continue;for(let n=0;n<s.frames;n++){const a=seen(act.hits.slice(0,i),n),b=seen(act.hits.slice(0,i+1),n);if(a.some((v,k)=>v!==b[k])){first.push(n);break;}}}
    // What comes last in two of them is no blow: the soot and the red leave the target.
    assert.deepEqual(first,[...s.hits,...{'rocket-launcher':[179],'life-steal':[48]}[s.key]??[]],s.key);
  }
});
for(const [s,v] of drafts)test(own_(s,v)+': same size and length as the confirmed drawing, clean at the rim and at its ends, whole = back under front',async()=>{
  const [{meta},was,now]=await load(s,v),seeds=[s.seed,7,23];
  assert.equal(Math.ceil(meta.duration*30-1e-9),s.frames);
  for(const seed of seeds){
    for(const n of new Set([0,...[...s.hits,...s.marks].flatMap(h=>[h-1,h,h+3]),Math.floor(s.frames*.6),s.frames-1])){
      const f=now.render(n,seed),{back,front}=now.halves(n,seed),own='seed '+seed+' F'+n;
      assert.deepEqual([f.w,f.h],meta.size.map(v=>v*2),own);
      assert.ok(same(f,now.render(n,seed)),own+' twice the same');assert.equal(count(back).l,0,own+' light behind');
      for(let i=0;i<f.color.length;i++)if(!(front.color[i]>>>24)&&f.color[i]!==back.color[i])assert.fail(own+' cell '+i);
      for(let x=0;x<f.w;x++)assert.ok(!(f.color[x]>>>24)&&!(f.color[(f.h-1)*f.w+x]>>>24),own+' rim');
      for(let y=0;y<f.h;y++)assert.ok(!(f.color[y*f.w]>>>24)&&!(f.color[y*f.w+f.w-1]>>>24),own+' rim');
    }
    if(s.loop){
      // Round and round: the step over the seam is no larger than the steps beside it.
      assert.ok(same(now.render(s.frames,seed),now.render(0,seed))&&same(now.render(-1,seed),now.render(s.frames-1,seed)));
      const step=n=>{const a=now.render(n,seed),b=now.render(n+1,seed);let c=0;for(let i=0;i<a.color.length;i++)if(a.color[i]!==b.color[i])c++;return c;},l=Array.from({length:s.frames},(_,n)=>step(n)).sort((a,b)=>a-b);
      assert.ok(step(s.frames-1)<l[l.length>>1]*1.5,'seed '+seed+' seam '+step(s.frames-1)+' of '+l[l.length>>1]);
    }else{
      for(const n of [-1,s.frames,s.frames+20])assert.deepEqual(count(now.render(n,seed)),{c:0,l:0});
      const end=count(now.render(s.frames-1,seed)),first=count(was.render(s.frames-1,seed));assert.ok(end.c<=Math.max(first.c,60)&&end.l<=Math.max(first.l,60),'last frame '+JSON.stringify([end,first]));
    }
    // In no frame of a blow is there clearly more white than in the confirmed drawing, unless it is a spot: less than one cell in 300.
    for(const h of s.hits)for(let n=h;n<h+4;n++){const f=now.render(n,seed),a=pale(was.render(n,seed)),b=pale(f);assert.ok(b<=a*1.1||b<f.color.length/300,'seed '+seed+' F'+n+' white '+a+' -> '+b);}
  }
});

// ---- the blows
// The target as it stands on a frame, without what is drawn over it: is this cell of the drawing one of its cells?
const standing=({meta,act},n,seed)=>{
  const [w,h]=meta.size,[x,y]=meta.origin,pixels=new Uint32Array(w*h),target=new Target(act.target.x,seed+4);
  for(let i=0;i<=n;i++){for(const e of act.hits)if(e.target!==false&&Math.ceil(30*e.t-1e-8)===i)target.hit(e);if(i)target.step(1/30);}
  target.draw(pixels,w,h,x,y,false);
  return (u,v)=>u>=0&&v>=0&&u<w*2&&v<h*2&&pixels[(v>>1)*w+(u>>1)]>>>24>0;
};
// The near side of its trunk in a row: the first column that is at least 40 cells tall there.
const near=(on,row)=>{for(let x=0;x<960;x++){if(!on(x,row))continue;let a=row,b=row;while(on(x,a-1))a--;while(on(x,b+1))b++;if(b-a>=40)return x;}return -1;};
const violet=([r,,b])=>b>225&&r>150,fire=([r,g,b])=>r>225&&g>110&&b<200,blood=([r,,b])=>r>200&&b<170,rock=c=>Math.min(...c)<200;
// Where every hit lands: cells above the floor, across from the near side, the way in; how far round it is looked, and how wide the lane
// along the way is that does not count, for there the thing itself flies.
const PLACE={
  'rocket-launcher':[{up:42,way:0,r:70,lane:14}],
  'arcane-beam':[{up:48,way:0,r:44,lane:12},{up:48,way:0,r:44,lane:12}],
  'life-steal':[{up:48,across:20,way:0,r:34,lane:0}],
};
const TINT={'rocket-launcher':fire,'arcane-beam':violet,'life-steal':blood};
// Bright cells round the place that were not there a frame before: on the target, before it and behind it.
const fresh=(now,was,on,{up,across=0,way,r,lane},tint,floor)=>{
  const {w,h}=now,X0=near(on,floor-up)+across,Y0=floor-up,c=Math.cos(way),s=Math.sin(way),got={skin:0,out:0,far:0},lit=v=>v>>>24>=200&&tint(rgb(v));
  for(let j=-r;j<=r;j++)for(let i=-r;i<=r;i++){
    const x=X0+i,y=Y0+j,k=y*w+x;if(x<0||y<0||x>=w||y>=h||i*i+j*j>r*r||Math.abs(j*c-i*s)<lane||!lit(now.color[k])||lit(was.color[k]))continue;
    got[on(x,y)?'skin':i*c+j*s<0?'out':'far']++;
  }
  return got;
};
// Stone that covers the sack: from its lower seam up.
const covered=(f,on,floor)=>{let c=0;for(let y=0;y<floor-22;y++)for(let x=0;x<f.w;x++){const v=f.color[y*f.w+x];if(v>>>24>200&&rock(rgb(v))&&on(x,y))c++;}return c;};
// `at(n)` gives the front of the drawing. Is the blow `i` there on frame `h`, and was it not there a frame earlier?
const blow=(s,module,seed,at)=>(h,i)=>{
  const floor=module.meta.origin[1]*2,ons=[standing(module,h,seed),standing(module,h-1,seed)];
  if(s.key==='earth-stomp'){const now=covered(at(h),ons[0],floor),was=covered(at(h-1),ons[1],floor);return {ok:now>=500&&was<=40,now,was};}
  const p=PLACE[s.key][i],tint=TINT[s.key],now=fresh(at(h),at(h-1),ons[0],p,tint,floor),was=fresh(at(h-1),at(h-2),ons[1],p,tint,floor);
  const ok={'rocket-launcher':now.skin>=350&&now.out>=120&&now.far>=400&&was.skin+was.out<=10,'arcane-beam':now.skin>=150&&now.out>=110&&was.skin+was.out<=50,
    'life-steal':now.skin>=180&&was.skin===0}[s.key];
  return {ok,now,was};
};
// The target all white, over what is drawn before it or, as on the page, under it.
const blink=(f,on,under)=>{const g={...f,color:Uint32Array.from(f.color)};for(let y=0;y<f.h;y++)for(let x=0;x<f.w;x++)if(on(x,y)&&!(under&&f.color[y*f.w+x]>>>24))g.color[y*f.w+x]=0xffffffff;return g;};
const shifted=(f,dx,dy)=>{const g={...f,color:new Uint32Array(f.color.length),light:new Uint32Array(f.light.length)};for(let y=Math.max(0,dy);y<Math.min(f.h,f.h+dy);y++)for(let x=Math.max(0,dx);x<Math.min(f.w,f.w+dx);x++)for(const layer of ['color','light'])g[layer][y*f.w+x]=f[layer][(y-dy)*f.w+x-dx];return g;};
// How much light lies on the target.
const lit=(f,on)=>{let c=0;for(let y=0;y<f.h;y++)for(let x=0;x<f.w;x++)if(on(x,y))c+=f.light[y*f.w+x]&255;return c;};
for(const [s,v] of drafts.filter(([s])=>s.key!=='arcane-missiles'))test(own_(s,v)+': every blow is on the target, on the frame of the hit and not a frame before; copies that are late, early, elsewhere, a flash or a mere flight are refused',async()=>{
  const [module,,now]=await load(s,v),floor=module.meta.origin[1]*2,{act}=module;
  for(const seed of [s.seed,7,23]){
    const kept=new Map(),at=n=>{if(!s.loop&&n<0)n=-1;if(!kept.has(n))kept.set(n,now.halves(n,seed).front);return kept.get(n);},test=f=>blow(s,module,seed,f);
    for(const [i,h] of s.hits.entries()){
      const own='seed '+seed+' F'+h+' ',on=standing(module,h,seed),got=test(at)(h,i);assert.ok(got.ok,own+JSON.stringify(got));
      const refused=(name,f)=>{const r=test(f)(h,i);assert.ok(!r.ok,own+name+' '+JSON.stringify(r));};
      refused('late',n=>at(n-1));refused('early',n=>at(n+1));refused('missing',n=>at(Math.min(n,h-1)));
      const far=s.key==='rocket-launcher'?90:60;for(const [dx,dy] of [[0,-far],[0,far],[-far,0]])refused('moved by '+[dx,dy],n=>shifted(at(n),dx,dy));
      // The target blinks white and nothing else happens.
      refused('flash',n=>n<h?at(n):blink(at(h-1),on));
      // What flies goes on into the target and nothing bursts, with the target blinking or not.
      if(s.key==='rocket-launcher'||s.key==='arcane-beam')for(let deep=8;deep<=88;deep+=8){const on_=shifted(at(h-1),deep,0);refused('flight '+deep,n=>n<h?at(n):on_);refused('flight and flash '+deep,n=>n<h?at(n):blink(on_,on));}
    }
    // Nothing shines on the target before the first blow. The beam always touches it: there the light is what it is at rest.
    const h=s.hits[0],on=standing(module,h-1,seed),glow=n=>lit(at(n),on);
    assert.ok(glow(h)>1000&&(s.loop?glow(h-1)<glow(14)*1.05&&glow(h)>glow(h-1)*3:glow(h-1)<glow(h)*.1),'seed '+seed+' light '+[glow(h-1),glow(h)]);
  }
});

// ---- the five darts, one by one
// Where each lands: cells above the floor, in from the near side, the way it comes; and where, seen from there, the middle of its light
// is: back along the way, before the skin.
const DARTS=[[60,3,.5,-3.5,-3],[30,2,-.34,-8,-1],[46,3,.03,-4.7,-3.4],[25,5,-.74,-7.8,-.6],[48,9,.86,-12,-9.3]].map(([up,across,way,x,y])=>({up,across,way,x,y}));
// The same for the second draft: other middles of the light, for its splash is another one; the places and the ways are those of the first.
// Its last two are so large, pressed flat, that some of that counts as thrown back: there `least` asks for more than the 25 cells of the others.
const CENTRES={a:DARTS,a2:DARTS.map((d,i)=>({...d,...[{x:-4.9,y:-3.4},{x:-8.2,y:.7},{x:-4.9,y:-2.6},{x:-6.2,y:-.1,least:60},{x:-6.7,y:-6.1,least:100}][i]}))};
// The places in the text of the drawing where one dart can be told from the others: its scar, its blow, what is thrown back, the dart,
// what goes on behind. `lead` lights up the target a frame before the first blow, whether that dart strikes or not.
const copy=(v,i,{gone=0,late=0,longer=0,dx=0,dy=0,through=0,bare=0,lead=0})=>{const own=(v,b=0)=>'(p===P['+i+']?'+v+':'+b+')';return redrawn('arcane-missiles',[
  ['    const g=t-p.n;if(g<0)continue;const again','    const g=t-p.n-'+own(late)+';if(g<0||'+own(gone)+')continue;const again'],['+sway(t,p.y)+3,y=p.Y,hot=','+sway(t,p.y)+3+'+own(dx)+',y=p.Y+'+own(dy)+',hot='],
  ['    const g=t-p.n;if(g<0||g>=20)continue;','    const g=t-p.n-'+own(late)+';if(g<0||g>=20||'+own(gone)+')continue;'],['+sway(t,p.y),y=p.Y,z=p.'+(v==='a'?'size':'z'),'+sway(t,p.y)+'+own(dx)+',y=p.Y+'+own(dy)+',z=p.'+(v==='a'?'size':'z')],
  v==='a'?['      for(const k of p.spikes)spike(','      if(!'+own(bare)+')for(const k of p.spikes)spike(']:['      for(const k of p.sheaf)lick(','      if(!'+own(bare)+')for(const k of p.sheaf)lick('],
  ['    if(t<p.from||t>=p.n)continue;','    if(t<p.from||t>=p.n+'+own(longer)+')continue;'],['  const far=t-last.n;','  const far='+(through&&i===4?'-1':'t-last.n-('+(i===4?late:0)+')')+';'],
  ['  if(kick>0)shine(TX,',(lead?'  if(t===P[0].n-1)shine(TX,FLOOR-60,38,.48);\n':'')+'  if(kick>0)shine(TX,'],
],'',v);};
// Violet, but no white: a target that blinks has none of it.
const tinted=v=>{const [r,g,b]=rgb(v);return v>>>24>=200&&b>220&&r>140&&b-g>=40;},tone=v=>{const [,g,b]=rgb(v);return v>>>24>=200&&b>100&&b-g>30;};
// What one dart alone adds to the front: `f` beside the same frame without its scar and its blow. `any` counts every cell and every light
// that is not the same, `apart` those of them more than 72 cells away; `touch` the bright violet ones on the target round the contact; `fan`
// those of any violet that are thrown back beside the way in; `x` and `y` say how far from the contact the middle of the added light is, 40 cells about.
const adds=(f,without,on,{up,across,way})=>{
  const {w,h}=f,X=near(on,176-up)+across,Y=176-up,c=Math.cos(way),s=Math.sin(way),got={any:0,apart:0,touch:0,fan:0,x:99,y:99};let all=0,x_=0,y_=0;
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const k=y*w+x,v=f.color[k],l=(f.light[k]&255)-(without.light[k]&255),i=x-X,j=y-Y,r=i*i+j*j;if(l||v!==without.color[k]){got.any++;if(r>5184)got.apart++;}if(r>1600)continue;
    if(l>0){all+=l;x_+=l*i;y_+=l*j;}if(v===without.color[k])continue;if(on(x,y)){if(r<=81&&tinted(v))got.touch++;}else if(i*c+j*s<0&&Math.abs(j*c-i*s)>=8&&tone(v))got.fan++;
  }
  if(all){got.x=x_/all;got.y=y_/all;}return got;
};
for(const v of ['a','a2'])test(own_({key:'arcane-missiles'},v)+': every dart strikes by itself, on its own frame and at its own place; without the blow a flight, a flash and both together are refused',async()=>{
  const s=study['arcane-missiles'],[module,,now]=await load(s,v),DARTS=CENTRES[v],five=f=>Promise.all(s.hits.map((_,i)=>copy(v,i,f)));
  const bare=await five({gone:1}),plain=await copy(v,0,{}),fakes={},led=await copy(v,0,{lead:1}),led_=await copy(v,0,{gone:1,lead:1});
  for(const [name,change] of Object.entries({missing:{gone:1,through:1},late:{late:1,longer:1},early:{late:-1,longer:-1},flight:{gone:1,through:1,longer:1},'nothing thrown back':{bare:1},'ten to the right':{dx:10},'ten to the left':{dx:-10},'ten up':{dy:-10},'ten down':{dy:10}}))fakes[name]=await five(change);
  // On frame 28 of seed 6 many splinters of the second dart fly about the place of the third; seeds 1, 4, 5, 10 and 11 are those of which
  // a dart that only flew on in front of a white target used to pass for the second blow.
  for(const seed of [s.seed,1,4,5,6,7,10,11,23])for(const [i,h] of s.hits.entries()){
    const on=standing(module,h,seed),front=(d,n)=>d.halves(n,seed).front,own='seed '+seed+' F'+h+' ',there=front(bare[i],h),before=front(bare[i],h-1);
    assert.ok(same(front(plain,h),front(now,h)),own+'the copy is the drawing');
    // What shines with and without the dart alike cannot be seen in the difference. So before the first blow the target has to be dark in itself.
    const on_=standing(module,h-1,seed),dark=(f,f_)=>i>0||lit(f,on_)>1000&&lit(f_,on_)<lit(f,on_)*.1;
    const strikes=(f,f_,before_=before)=>{const a=adds(f,there,on,DARTS[i]),b=adds(f_,before_,on,DARTS[i]);return {ok:dark(f,f_)&&a.touch>=62&&a.fan>=(DARTS[i].least??25)&&Math.abs(a.x-DARTS[i].x)<=4&&Math.abs(a.y-DARTS[i].y)<=4&&a.apart===0&&b.any===0,...a,early:b.any};};
    const real=front(now,h),last=front(now,h-1),got=strikes(real,last);assert.ok(got.ok,own+JSON.stringify(got));
    const refused=(name,f,f_=last)=>{const r=strikes(f,f_);assert.ok(!r.ok,own+name+' '+JSON.stringify(r));};
    for(const [name,d] of Object.entries(fakes)){
      const f=front(d[i],h);refused(name,f,front(d[i],h-1));
      if(name==='missing'||name==='flight'){refused(name+' and flash',blink(f,on));refused(name+' and flash behind it',blink(f,on,true));}
    }
    if(!i){
      const early=front(led,h-1),r=strikes(real,early,front(led_,h-1));assert.ok(same(front(led,h),real)&&r.early===0,own+'the light before the blow is in both');
      assert.ok(!r.ok,own+'lit before the blow '+[lit(early,on_),lit(real,on_)]);
    }
    refused('a frame behind',last,front(now,h-2));refused('a frame ahead',front(now,h+1),real);
    for(const [dx,dy] of [[10,0],[-10,0],[0,10],[0,-10]])refused('all of it moved by '+[dx,dy],shifted(real,dx,dy));
  }
});

// ---- how the force travels
const opaque=(f,x,y,least=150)=>f.color[y*f.w+x]>>>24>least;
for(const v of ['a','a2'])test(own_({key:'the rocket'},v)+' touches the skin on the frame of the hit; most of the fire goes on in its direction, and the smoke is late',async()=>{
  const s=study['rocket-launcher'],[module,was,now]=await load(s,v),X=near(standing(module,34,1),354);
  // how far the rocket reaches in the rows of its flight; fire before the middle of the target and behind it; smoke above the floor
  const nose=(d,n,seed)=>{const f=d.halves(n,seed).front;let r=0;for(let y=340;y<368;y++)for(let x=600;x<800;x++)if(opaque(f,x,y,200))r=Math.max(r,x);return r;};
  const sides=(d,n,seed)=>{const f=d.render(n,seed);let l=0,r=0;for(let y=200;y<396;y++)for(let x=600;x<940;x++){const v=f.color[y*f.w+x];if(v>>>24>200&&(v&255)>200&&(v>>>16&255)<150)x<756?l++:r++;}return r/l;};
  const smoke=(d,n,seed)=>{const f=d.render(n,seed);let c=0;for(let y=120;y<340;y++)for(let x=660;x<900;x++){const v=f.color[y*f.w+x],[r,g,b]=rgb(v);if(v>>>24>120&&Math.max(r,g,b)-Math.min(r,g,b)<46&&r>50&&r<215)c++;}return c;};
  for(const seed of [1,7,23]){
    assert.ok(nose(now,34,seed)<X-10&&nose(now,34,seed)>X-40&&nose(now,33,seed)<nose(now,34,seed)-15,'seed '+seed);assert.ok(nose(was,34,seed)>X,'the confirmed one is inside by then');
    const [a,b]=[now,was].map(d=>sides(d,36,seed));assert.ok(a>1.7&&b<1.3,'seed '+seed+' '+[a,b]);
    const [c,d]=[44,84].map(n=>smoke(now,n,seed));assert.ok(d>c*3,'seed '+seed+' smoke '+[c,d]);
  }
});
test('the stomp presses first; then the floor lifts farther and farther out, and the stone is out on the hit and not before',async()=>{
  const s=study['earth-stomp'],[module,was,now]=await load(s),floor=256;
  const raised=(n,seed)=>{const f=now.render(n,seed);let r=0,top=0;for(let y=0;y<floor-7;y++)for(let x=130;x<f.w;x++)if(opaque(f,x,y,200)){r=Math.max(r,x);top=Math.max(top,floor-y);}return [r,top];};
  for(const seed of [1,7,23]){
    // while the boot presses, nothing stands higher than the lip of the dent, right beside it
    for(const n of [2,3]){const [r,top]=raised(n,seed);assert.ok(r<165&&top<=14,'seed '+seed+' F'+n+' '+[r,top]);}
    const way=[6,8,10,12,14].map(n=>raised(n,seed)[0]);assert.ok(way.every((x,i)=>!i||x>way[i-1]+12)&&way.at(-1)<370,'seed '+seed+' '+way);
    const on=standing(module,14,seed);assert.equal(covered(now.halves(14,seed).front,on,floor),0);assert.ok(covered(was.halves(14,seed).front,on,floor)>1500,'the confirmed one stands a frame early');
  }
});
test('the beam holds hand and target together on every frame, and a knot runs down it into every strike',async()=>{
  const s=study['arcane-beam'],[module,,now]=await load(s),y0=90,y1=150;
  for(const seed of [s.seed,1,7]){
    const thick=[];
    for(let n=0;n<s.frames;n++){
      const f=now.render(n,seed),on=standing(module,n,seed),X=near(on,120),seen=new Set(),lot=[];let most=0,at=0;
      for(let x=86;x<X-1;x++){let c=0;for(let y=y0;y<y1;y++)if(opaque(f,x,y))c++;assert.ok(c>=5,'seed '+seed+' F'+n+' gap at '+x);if(c>most&&x<X-6){most=c;at=x;}}
      thick.push(at);
      // in one piece from the hand to the skin of the target
      for(let y=y0;y<y1;y++)if(opaque(f,84,y)){seen.add(y*f.w+84);lot.push(y*f.w+84);}
      let met=false;while(lot.length&&!met){const k=lot.pop(),x=k%f.w,y=k/f.w|0;if(x>=X-1&&on(x+1,y))met=true;for(const [a,b] of [[1,0],[-1,0],[0,1],[0,-1]]){const u=x+a,v=y+b,j=v*f.w+u;if(u>80&&u<f.w&&v>=y0&&v<y1&&!seen.has(j)&&opaque(f,u,v)){seen.add(j);lot.push(j);}}}
      assert.ok(met,'seed '+seed+' F'+n+' does not reach the target');
    }
    for(const h of s.hits){const way=[6,5,4,3,2,1].map(k=>thick[(h-k+s.frames)%s.frames]);assert.ok(way.every((x,i)=>!i||x>way[i-1])&&way[0]<200&&way.at(-1)>350,'seed '+seed+' before F'+h+' '+way);}
  }
});
for(const v of ['a','a2'])test(own_({key:'five darts'},v)+' come in on unlike ways and leave five marks, which the last one lights up together',async()=>{
  const s=study['arcane-missiles'],[module,,now]=await load(s,v);
  for(const seed of [s.seed,7,23]){
    const mark=(n,{up},tint)=>{const f=now.halves(n,seed).front,on=standing(module,n,seed),X=near(on,176-up)+5;let c=0;for(let j=-7;j<=7;j++)for(let i=-7;i<=7;i++){const v=f.color[(176-up+j)*f.w+X+i];if(v>>>24>200&&on(X+i,176-up+j)&&tint(rgb(v)))c++;}return c;};
    const spots=DARTS.slice(0,4),dark=spots.map(p=>mark(35,p,()=>true)),lit=[35,37].map(n=>[0,1,3].map(k=>mark(n,spots[k],violet)));
    assert.ok(dark.every(c=>c>=20),'seed '+seed+' marks '+dark);assert.ok(lit[1].every((c,i)=>c>lit[0][i]+8),'seed '+seed+' lit '+JSON.stringify(lit));
  }
  const ways=DARTS.map(p=>p.way);for(const [i,a] of ways.entries())for(const b of ways.slice(i+1))assert.ok(Math.abs(a-b)>.3);
});
test('the drops hang on the wound until they are torn off, and push out behind the heart when they come home, the last one hardest',async()=>{
  const s=study['life-steal'],[,was,now]=await load(s);
  // how much of what is at the target hangs together with the wound
  const joined=(d,n,seed)=>{const f=d.halves(n,seed).front,{w}=f,seen=new Uint8Array(f.color.length),lot=[];let all=0,at=0;for(let i=0;i<seen.length;i++)if(f.color[i]>>>24>120&&i%w>150)all++;for(let j=-6;j<=6;j++)for(let i=-6;i<=6;i++){const k=(136+j)*w+280+i;if(f.color[k]>>>24>120){seen[k]=1;lot.push(k);}}
    while(lot.length){const k=lot.pop();if(k%w>150)at++;for(const e of [-w-1,-w,-w+1,-1,1,w-1,w,w+1]){const j=k+e;if(j>=0&&j<seen.length&&!seen[j]&&f.color[j]>>>24>120){seen[j]=1;lot.push(j);}}}return at/all;};
  const push=(n,seed)=>{const f=now.halves(n,seed).front;let c=0;for(let y=100;y<184;y++)for(let x=20;x<66;x++){const v=f.color[y*f.w+x];if(v>>>24>200&&(v&255)>200)c++;}return c;};
  for(const seed of [s.seed,7,23]){
    for(const n of [3,6,9,11])assert.ok(joined(now,n,seed)>.85,'seed '+seed+' F'+n+' '+joined(now,n,seed));
    assert.ok(joined(was,11,seed)<.8,'the drops of the confirmed one hang loose by then');
    for(let n=0;n<24;n++)assert.equal(push(n,seed),0,'seed '+seed+' F'+n+' before the first is home');
    const top=(a,b)=>Math.max(...Array.from({length:b-a+1},(_,i)=>push(a+i,seed)));assert.ok(push(26,seed)>0&&top(36,39)>top(25,28)*1.4&&push(44,seed)<20,'seed '+seed+' '+[top(25,28),top(36,39)]);
  }
});
test('the drops are named on the frame on which they come home with that seed, and by whose drawing',async()=>{
  const s=study['life-steal'],drawing=await redrawn('life-steal',[],'\nexport {plan};');
  for(const seed of [...Array(41).keys(),123456,999999])assert.deepEqual(arrivals(seed),drawing.plan(seed).orbs.map(b=>Math.ceil(b.home)),'seed '+seed);
  assert.deepEqual([1,11].map(seed=>arrivals(seed).at(-1)),[36,37]);
  for(let seed=1;seed<=24;seed++){
    const l=s.moments(seed),named=name=>l.find(k=>k[1]===name)?.[0],home=arrivals(seed);
    assert.ok(l.every(([n],i)=>n<s.frames&&(!i||n>l[i-1][0])),'seed '+seed+' '+l);
    assert.deepEqual(['A 시안 첫 도착','A 시안 넷째 도착','A 시안 마지막 도착','A 시안 반동'].map(named),[home[0],home[3],home[6],home[6]+4],'seed '+seed);
  }
  assert.deepEqual(s.keys,s.moments(s.seed));assert.ok(s.keys.every(([,name])=>!/도착|끊김|줄|반동/.test(name)||name.startsWith('A 시안 '))&&s.gap.includes('「A 시안」'));
  assert.ok(studies.every(o=>o===s||!o.moments)&&readFileSync(new URL('../tools/remake-64/compare.js',import.meta.url),'utf8').includes('item.moments?.(Number(seed.value))??item.keys'));
  // In the picture itself, from frame 24 on: the light at the caster grows on just those frames and fades on all others; only the last
  // drop throws the wide red.
  for(const seed of [1,2,7,11,13,23]){
    const at=n=>{const f=drawing.halves(n,seed).front;let light=0,red=0;for(let y=60;y<210;y++)for(let x=4;x<140;x++){const k=y*f.w+x,v=f.color[k];light+=f.light[k]&255;if(x<66&&y>=70&&y<200&&v>>>24>200&&(v&255)>200)red++;}return {light,red};};
    const seen=Array.from({length:17},(_,i)=>at(24+i)),home=arrivals(seed);
    assert.deepEqual(seen.flatMap((v,i)=>i&&v.light>seen[i-1].light?[24+i]:[]),home,'seed '+seed+' light '+seen.map(v=>v.light));
    assert.equal(seen.findIndex(v=>v.red>175)+24,home.at(-1),'seed '+seed+' red '+seen.map(v=>v.red));
  }
});

// ---- what was revised in the second drafts, beside the first ones and the confirmed drawings
// How much brighter than the dark ground a part of the drawing is, light and all.
const level=(f,x0=0,y0=0,x1=f.w,y1=f.h)=>{let c=0;for(let y=y0;y<y1;y++)for(let x=x0;x<x1;x++){const k=y*f.w+x,v=f.color[k],l=f.light[k],a=(v>>>24)/255;for(const [s,ground] of [[0,16],[8,22],[16,34]])c+=Math.min(255,(v>>>s&255)*a+ground*(1-a)+(l>>>s&255))-ground;}return c;};
const falls=l=>l.every((x,i)=>!i||x<l[i-1]);
for(const seed of [1,7,17,53])test('the rocket, revised, seed '+seed+': the flight of the first draft; then one white touch, two frames long, and from there on it only cools',async()=>{
  const s=study['rocket-launcher'],[[,was,first],[,,now]]=await Promise.all(['a','a2'].map(v=>load(s,v)));
  for(let n=0;n<35;n++){const a=first.halves(n,seed),b=now.halves(n,seed);assert.ok(same(a.front,b.front)&&same(a.back,b.back),'F'+n+' is that of the first draft');}
  const at=(d,a,b)=>Array.from({length:b-a+1},(_,i)=>d.render(a+i,seed)),white=at(now,35,48).map(pale),old=at(first,35,42).map(pale),older=at(was,35,42).map(pale);
  // as white as the confirmed one at the touch and stronger than the first draft; none from the third frame on, where both others go up again
  assert.ok(white[0]>=older[0]*.8&&white[0]>old[0]*5&&white[1]>old[1]*1.5,'touch '+[white,old,older].join(' | '));assert.ok(white.slice(2).every(c=>c===0),'white again '+white);
  assert.ok(Math.max(...old.slice(3))>150&&Math.max(...older.slice(3))>1000,'the others do have a second white '+[old,older].join(' | '));
  const light=at(now,34,47).map(f=>level(f)),light_=at(first,34,42).map(f=>level(f));
  assert.ok(light[1]>light[0]*1.9&&light[1]>light_[1]*1.08&&light[2]>light_[2]*1.08&&light[2]===Math.max(...light),'the peak '+light);assert.ok(falls(light.slice(2)),'lighter again '+light);assert.ok(!falls(light_.slice(2)),'the first draft goes on rising');
  // yellow, orange, crimson: the green goes out of the fire frame by frame
  const hue=d=>at(d,35,43).map(f=>{let r=0,g=0;for(const v of f.color){const c=rgb(v);if(v>>>24>200&&c[0]>150&&c[0]-c[2]>70){r+=c[0];g+=c[1];}}return g/r;}),warm=hue(now);
  assert.ok(falls(warm)&&warm[0]>.65&&warm[6]<.46&&warm[8]<.36&&hue(first)[6]>.56,'the fire cools '+warm.map(v=>v.toFixed(2)));
});
test('the five darts, revised: the ways and the places of the first draft with every seed',async()=>{
  const [a,b]=await Promise.all(['a','a2'].map(v=>redrawn('arcane-missiles',[],'\nexport {plan};',v)));
  for(let seed=0;seed<200;seed++){const [p,q]=[a,b].map(d=>d.plan(seed).map(({way,n,from,x,Y,long,key,roll,turn})=>({way,n,from,x,Y,long,key,roll,turn})));assert.deepEqual(q,p,'seed '+seed);}
});
for(const seed of [3,1,7,17,53])test('the five darts, revised, seed '+seed+': none is on the target before its frame, each finds its place clear and is a step up in light, and the last is the heavy one',async()=>{
  const s=study['arcane-missiles'],[[module,was,first],[,,now]]=await Promise.all(['a','a2'].map(v=>load(s,v))),got={};
  // the same drawing without the flight and the trail of one dart
  const still=v=>Promise.all(s.hits.map((_,i)=>redrawn('arcane-missiles',[['    if(t<p.from||t>=p.n)continue;','    if(t<p.from||t>=p.n||p===P['+i+'])continue;'],['    if(t<=p.from)continue;','    if(t<=p.from||p===P['+i+'])continue;']],'',v)));
  for(const [v,d] of [['a',first],['a2',now]]){
    const without=await still(v),over=[],old=[];
    for(const [i,h] of s.hits.entries())for(const n of [h-2,h-1]){
      const on=standing(module,n,seed),f=d.halves(n,seed).front,g=without[i].halves(n,seed).front;let c=0;for(let k=0;k<f.color.length;k++)if(f.color[k]!==g.color[k]&&on(k%f.w,k/f.w|0))c++;over.push(c);
      if(i&&n===h-1){const p=DARTS[i],X=near(on,176-p.up)+p.across,Y=176-p.up;let b=0;for(let y=-12;y<=12;y++)for(let x=-12;x<=12;x++)if(x*x+y*y<=144&&tinted(g.color[(Y+y)*g.w+X+x]))b++;old.push(b);}
    }
    got[v]={over,old,all:old.reduce((a,b)=>a+b)};
  }
  assert.ok(got.a2.over.every(c=>c===0),'on the target too early '+got.a2.over);assert.ok(got.a.over.at(-1)>10,'the first draft is: '+got.a.over);
  // of the 441 cells round the next place, what earlier darts have left bright there
  assert.ok(got.a2.old.every(c=>c<=36)&&got.a2.all<got.a.all,'not clear '+JSON.stringify(got));
  const [c,a,b]=[was,first,now].map(d=>{const l=Array.from({length:22},(_,i)=>level(d.render(22+i,seed),288,64,424,200)),at=n=>l[n-22];return {top:s.hits.map(at),up:s.hits.map(h=>at(h)/at(h-1)),long:l.slice(14).filter(v=>v>=at(36)/2).length};}),own=JSON.stringify([c,a,b]);
  assert.ok(b.up.every((v,i)=>v>a.up[i]*1.04&&v>c.up[i]*1.15),'every blow stands out more than in both others '+own);assert.ok(b.up.slice(1,4).every(v=>v>=1.4)&&b.up[4]>=2.4,own);
  assert.ok(b.top[4]>Math.max(...b.top.slice(0,4))*1.7&&b.long>=4&&b.long>a.long,'the last one: brighter and longer '+own);
  assert.ok(b.top.every((v,i)=>v<c.top[i]),'and yet nowhere as much light as in the confirmed one '+own);
});
