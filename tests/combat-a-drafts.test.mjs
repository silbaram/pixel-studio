// The five moves of the fight in style A (tools/remake-67) and the second drawings of four of them (tools/remake-68). In the picker are
// the dash as it was first drawn and the second drawings of the four others. All keep the size, the length, the moments of the blow and
// the clean end of the drawing that was confirmed first. The registered ones are compared with what was packed in remakes-51-62.test.mjs.
import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync,readFileSync} from 'node:fs';
import {studies,links,pairName,byEdition,settledPair} from '../tools/remake-67/catalog.js';
import {approvedSeries} from '../src/effects/material-parts/approved-series.js';
import {entries} from '../tools/approved-compare/catalog.js';
import {art} from '../src/effects/material-parts/generated/remake-art.js';
import {Target,poseAt,posed} from '../upstream/src/core/act.js';
import {figure} from '../tools/remaining-review/figure.js';
import {poseOn} from '../tools/remaining-review/stance.js';

const load=(s,file='remake-67/'+s.key+'-a.js')=>Promise.all([import('../upstream/src/fx/'+s.source+'.js'),import('../tools/'+s.base),import('../tools/'+file)]);
// Every drawing of the two folders: [study, file].
const drawings=studies.flatMap(s=>['remake-67/'+s.key+'-a.js',...s.revised?[s.revised]:[]].map(file=>[s,file]));
const count=f=>{let c=0,l=0;for(let i=0;i<f.color.length;i++){if(f.color[i]>>>24)c++;if(f.light[i]&0xffffff)l++;}return {c,l};};
const same=(a,b)=>Buffer.compare(Buffer.from(a.color.buffer),Buffer.from(b.color.buffer))===0&&Buffer.compare(Buffer.from(a.light.buffer),Buffer.from(b.light.buffer))===0;
// On the dark ground: cells of which red, green and blue are all 232 or more.
const pale=f=>{let c=0;for(let i=0;i<f.color.length;i++){const v=f.color[i],l=f.light[i],a=(v>>>24)/255;if([[0,34],[8,22],[16,16]].every(([s,ground])=>(v>>>s&255)*a+ground*(1-a)+(l>>>s&255)>=232))c++;}return c;};

test('five moves in the asked order, each at the blows of the original, and the newest drawing of each is in the picker',async()=>{
  assert.deepEqual(studies.map(s=>[s.key,s.approved,s.hits,s.frames]),[['dash-strike','floor-line-dash',[7],69],['sword-combo','three-weights',[2,17,20,42],90],
    ['ground-pound','lifted-floor',[19,23,32],115],['arrow-shot','trembling-arrow',[24],57],['pistol-shots','pierced-smoke',[8,17,25],78]]);
  assert.deepEqual(approvedSeries.filter(r=>r.folder===67||r.folder===68).map(r=>[r.id,r.folder,r.file]),[['lagging-dust',67,'dash-strike-a'],['bowed-arrow',68,'arrow-shot-a2'],['heavier-third',68,'pistol-shots-a2'],['blazing-finish',68,'sword-combo-a2'],['pressed-floor',68,'ground-pound-a2']]);
  assert.deepEqual(studies.map(s=>[s.key,s.revised,s.latest]),[['dash-strike',undefined,3],...['sword-combo','ground-pound','arrow-shot','pistol-shots'].map(key=>[key,'remake-68/'+key+'-a2.js',4])]);
  assert.deepEqual(studies.map(s=>[s.key,s.editions[s.latest],settledPair(s.edition)]),[['dash-strike','lagging-dust','03'],['sword-combo','blazing-finish','04'],['ground-pound','pressed-floor','04'],['arrow-shot','bowed-arrow','04'],['pistol-shots','heavier-third','04']]);
  for(const s of studies){
    const [{act}]=await load(s);
    // Every blow of the original is one of the moments of the page. Where the first one of the pound is, the floor is struck.
    const blows=act.hits.filter(h=>h.target!==false).map(h=>Math.ceil(30*h.t-1e-8));
    for(const n of blows)assert.ok(s.hits.includes(n),s.key+' F'+n);
    for(const n of s.hits)assert.ok(s.keys.some(([k])=>k===n),s.key+' F'+n);
    assert.ok(s.keys.some(([,name])=>name.includes('직전'))&&s.keys.every(([n],i)=>n<s.frames&&(!i||n>s.keys[i-1][0])),s.key);
    const own=Object.values(s.editions);
    assert.deepEqual(entries.filter(e=>e.source===s.source).map(e=>e.id).sort(),[...own].sort());
    assert.deepEqual(approvedSeries.filter(r=>r.source===s.source).map(r=>r.id),own);
    assert.equal(own.length,2);
    for(const [v,id] of Object.entries(s.editions)){assert.equal(byEdition.get(id),s);assert.ok(art[id]&&s.names[v].includes('확정판'),id);if(+v>1)assert.ok(s.pairs.includes(settledPair(id)),id);}
    assert.ok(existsSync(new URL('../tools/'+s.base,import.meta.url)));
    for(const p of s.pairs)for(const v of p)assert.ok(s.names[v],s.key+' '+p);
    for(const l of links(s))assert.ok(l.href.includes('?effect='+s.key+'&pair=')&&s.pairs.includes(l.href.match(/pair=(\d+)/)[1]),l.href);
    // Links that were given out before still open the same drawings, and the first pair holds the newest one.
    for(const p of ['13','013','03','33'])assert.ok(s.pairs.includes(p),s.key+' '+p);
    const own1=s.revised?'A 첫판':'A 확정판',name='A 확정판',twin=String(s.latest).repeat(2);
    assert.equal(pairName('13',s),'기존 확정판 ↔ '+own1);assert.equal(pairName(s.pairs[0],s),'기존 확정판 ↔ '+name);assert.equal(pairName(twin,s),name+' · 기존 인물 ↔ 새 인물');
    assert.ok(links(s).at(-1).href.includes('pair='+twin));
  }
});
for(const [s,file] of drawings)test(file+': same size and length as the confirmed drawing, clean before, after and at the rim, whole = back under front',async()=>{
  const [{meta},was,now]=await load(s,file);
  assert.equal(Math.ceil(meta.duration*30-1e-9),s.frames);
  for(const seed of [1,7,23])for(const n of new Set([0,...s.hits.flatMap(h=>[h-1,h,h+3]),Math.floor(s.frames*.6),s.frames-1])){
    const f=now.render(n,seed),{back,front}=now.halves(n,seed),own=s.key+' seed '+seed+' F'+n;
    assert.deepEqual([f.w,f.h],meta.size.map(v=>v*2),own);
    assert.ok(same(f,now.render(n,seed)),own+' twice the same');
    assert.equal(count(back).l,0,own+' light behind');
    for(let i=0;i<f.color.length;i++)if(!(front.color[i]>>>24)&&f.color[i]!==back.color[i])assert.fail(own+' cell '+i);
    for(let x=0;x<f.w;x++)assert.ok(!(f.color[x]>>>24)&&!(f.color[(f.h-1)*f.w+x]>>>24),own+' rim');
    for(let y=0;y<f.h;y++)assert.ok(!(f.color[y*f.w]>>>24)&&!(f.color[y*f.w+f.w-1]>>>24),own+' rim');
  }
  for(const n of [-1,s.frames,s.frames+20])assert.deepEqual(count(now.render(n,1)),{c:0,l:0});
  for(const seed of [1,7,23]){const end=count(now.render(s.frames-1,seed)),first=count(was.render(s.frames-1,seed));assert.ok(end.c<=Math.max(first.c,60)&&end.l<=Math.max(first.l,60),s.key+' last frame '+JSON.stringify([end,first]));}
});
// What an arrow or a bullet lights up is looked for round the target and on the frame of the hit itself: the arrow in flight and the
// flash of the muzzle are bright as well. The line of the slug is still in here; `strike` below leaves it out. [first and last column]; cells of which red is 232 or more and green 150 or more, on the dark ground.
const PLACE={'arrow-shot':[330,470],'pistol-shots':[500,660]};
const hot=(f,[from,to])=>{let c=0;for(let y=20;y<150;y++)for(let x=from;x<to;x++){const v=f.color[y*f.w+x],l=f.light[y*f.w+x],a=(v>>>24)/255;if((v&255)*a+34*(1-a)+(l&255)>=232&&(v>>>8&255)*a+22*(1-a)+(l>>>8&255)>=150)c++;}return c;};
for(const [s,file] of drawings)test(file+': every blow lights up on its frame, and white stays small',async()=>{
  const [,was,now]=await load(s,file);
  for(const seed of [1,7,23]){
    for(const h of s.hits.filter(h=>!(s.key==='ground-pound'&&h===32))){
      const place=PLACE[s.key],see=n=>place?hot(now.render(n,seed),place):pale(now.render(n,seed)),more=place?1.5:1;
      const at=place?see(h):Math.max(see(h),see(h+1)),before=see(h-1),later=see(h+6);
      assert.ok(at>before*more&&at>later*more,s.key+' seed '+seed+' F'+h+' '+[before,at,later]);
    }
    // In no frame of a blow is there clearly more white than in the confirmed drawing, unless it is a spot: less than one cell in 300.
    for(const h of s.hits)for(let n=h;n<h+4;n++){const f=now.render(n,seed),a=pale(was.render(n,seed)),b=pale(f);assert.ok(b<=a*1.1||b<f.color.length/300,s.key+' seed '+seed+' F'+n+' white '+a+' -> '+b);}
  }
});
// The target as it stands on a frame, without what is drawn over it: is this cell of the drawing one of its cells?
const standing=({meta,act},n,seed)=>{
  const [w,h]=meta.size,[x,y]=meta.origin,pixels=new Uint32Array(w*h),target=new Target(act.target.x,seed+4);
  for(let i=0;i<=n;i++){for(const e of act.hits)if(e.target!==false&&Math.ceil(30*e.t-1e-8)===i)target.hit(e);if(i)target.step(1/30);}
  target.draw(pixels,w,h,x,y,false);
  return (u,v)=>u>=0&&v>=0&&u<w*2&&v<h*2&&pixels[(v>>1)*w+(u>>1)]>>>24>0;
};
// The row a shot flies along, and for every hit how many cells at least of it: on the trunk, and of fire round the contact.
const SHOT={'arrow-shot':{row:76,least:{24:[15,30]}},'pistol-shots':{row:84,least:{8:[45,70],17:[45,90],25:[115,180]}}};
// What a hit leaves: bright warm cells of the front, fire or torn straw, that lie on the trunk of the target, within 26 columns of its
// near side and 24 rows of the line of flight; `x` and `y` are the middle of them, seen from where the line meets the trunk. And fire
// alone, there and up to 30 columns before the trunk. The rows of the line itself do not count, so that neither the slug nor its trail
// nor the muzzle can stand in for a hit.
const strike=(f,on,row)=>{
  let face=0;for(;face<f.w;face++){if(!on(face,row))continue;let a=row,b=row;while(on(face,a-1))a--;while(on(face,b+1))b++;if(b-a>=40)break;}
  let c=0,x=0,y=0,fire=0;for(let v=-24;v<=24;v++)for(let u=-30;u<26;u++){
    const p=f.color[(row+v)*f.w+face+u]??0,red=p&255,blue=p>>>16&255;if(Math.abs(v)<4||p>>>24<=200||red<200)continue;
    if(red-blue>90)fire++;if(u>=0&&blue<190&&on(face+u,row+v)){c++;x+=u;y+=v;}
  }
  // light on the trunk, well off the line
  let light=0;for(let v=20;v<30;v++)for(let u=6;u<16;u++)light+=f.light[(row+v)*f.w+face+u]&255;
  return {c,x:c?x/c:99,y:c?y/c:99,fire,light};
};
const struck=(s,h,k)=>k.c>=SHOT[s.key].least[h][0]&&k.fire>=SHOT[s.key].least[h][1]&&k.x<=15&&Math.abs(k.y)<=7.5&&k.light>0;
for(const [s,file] of drawings.filter(([s])=>SHOT[s.key]))test(file+': the fire of every hit is on the trunk of the target, round the contact, on the very frame of the hit',async()=>{
  const [source,,now]=await load(s,file),{row}=SHOT[s.key];
  for(const seed of [1,7,23])for(const h of s.hits){
    const on=standing(source,h,seed),f=now.halves(h,seed).front,own=s.key+' seed '+seed+' F'+h+' ',at=strike(f,on,row);
    assert.ok(struck(s,h,at),own+JSON.stringify(at));
    const early=now.halves(h-1,seed).front,before=strike(early,standing(source,h-1,seed),row);assert.ok(before.c<=5,own+'a frame early '+JSON.stringify(before));
    // The first pistol, like the one that was confirmed before it, lights the target a frame before its second hit and stays as it is.
    if(!(file==='remake-67/pistol-shots-a.js'&&h===17))assert.ok(before.fire<=10&&before.light<at.light*.1,own+'fire or light a frame early '+JSON.stringify([before,at]));
    // The check itself: a hit that is not there yet, one that sits too high or too low, and one far behind the contact are all refused.
    const moved=(dx,dy)=>{const m={...f,color:new Uint32Array(f.color.length)};for(let y=0;y<f.h;y++)for(let x=0;x<f.w;x++){const X=x-dx,Y=y-dy;if(X>=0&&Y>=0&&X<f.w&&Y<f.h)m.color[y*f.w+x]=f.color[Y*f.w+X];}return m;};
    assert.ok(!struck(s,h,strike(early,on,row)),own+'late');
    for(const [dx,dy] of [[0,-46],[0,-20],[0,20],[-40,0]])assert.ok(!struck(s,h,strike(moved(dx,dy),on,row)),own+'moved by '+dx+','+dy+' '+JSON.stringify(strike(moved(dx,dy),on,row)));
  }
});
test('smoke that goes leaves tufts and no wires: hardly a cell of it stands without a neighbour on two sides',async()=>{
  // [move, frames in which dust is going]. Grey cells only: r, g and b close to each other and dark.
  const grey=v=>v>>>24>200&&(v&255)<175&&(v&255)>30&&Math.abs((v&255)-(v>>>8&255))<22&&(v>>>16&255)>=(v&255)&&(v>>>16&255)-(v&255)<34;
  for(const [key,frames] of [['dash-strike',[18,21,24]],['ground-pound',[60,70,75]],['pistol-shots',[37,44]]]){
    const s=studies.find(e=>e.key===key),[,,now]=await load(s);
    for(const seed of [1,7])for(const n of frames){
      const {back,front}=now.halves(n,seed);let all=0,thin=0;
      for(const f of [back,front])for(let y=1;y<f.h-1;y++)for(let x=1;x<f.w-1;x++){
        const i=y*f.w+x;if(!grey(f.color[i]))continue;all++;
        const on=k=>f.color[i+k]>>>24>0;
        if(!(on(-1)||on(1))||!(on(-f.w)||on(f.w)))thin++;
      }
      assert.ok(all>40&&thin<all*.12,key+' seed '+seed+' F'+n+' '+thin+' of '+all);
    }
  }
});
test('the smoke of the second pound is that of the confirmed one: soft at its rim, as wide and as tall, and gone by the end',async()=>{
  const s=studies.find(e=>e.key==='ground-pound'),[,was,now]=await load(s,s.revised),[,,first]=await load(s);
  // A cell that lets the ground through and is grey violet belongs to the rim of a cloud.
  const violet=v=>{const r=v&255,g=v>>>8&255,b=v>>>16&255;return b>r&&r>=g&&b-g>14&&b-g<60&&r>50;};
  const cloud=f=>{let c=0,thin=0,top=f.h;for(let i=0;i<f.color.length;i++){const v=f.color[i],a=v>>>24;if(a<40||!violet(v))continue;c++;if(a<225)thin++;top=Math.min(top,i/f.w|0);}return {c,thin,top};};
  for(const seed of [1,7,23])for(const n of [28,40,55]){
    const [a,b,c]=[was,now,first].map(d=>cloud(d.halves(n,seed).back)),own='seed '+seed+' F'+n+' '+JSON.stringify([a,b,c]);
    assert.ok(b.thin>a.thin*.6&&b.thin<a.thin*1.6,own);assert.ok(b.thin>c.thin*3,own);assert.ok(Math.abs(b.top-a.top)<56,own);
  }
});
test('nothing travels from the sword to the target in the second combo: every stroke hangs together from its beginning to its end',async()=>{
  const s=studies.find(e=>e.key==='sword-combo'),[{act},,now]=await load(s,s.revised),[,,first]=await load(s);
  // The largest piece of the front in the frame before a hit and on it, as a part of all its cells. In the first draft the bow that
  // flies ahead is a piece of its own, and nothing joins the sword and the target.
  const spread=f=>{const seen=new Uint8Array(f.color.length);let best=null;for(let i=0;i<seen.length;i++){if(seen[i]||!(f.color[i]>>>24))continue;let l=f.w,r=0,c=0;const lot=[i];seen[i]=1;while(lot.length){const j=lot.pop(),x=j%f.w;c++;l=Math.min(l,x);r=Math.max(r,x);for(let a=-2;a<=2;a++)for(let b=-2;b<=2;b++){const k=j+a*f.w+b;if(k>=0&&k<seen.length&&!seen[k]&&f.color[k]>>>24){seen[k]=1;lot.push(k);}}}if(!best||c>best.c)best={c,l,r};}return best;};
  for(const seed of [1,7,23])for(const n of [2,17,20]){
    const a=spread(now.halves(n,seed).front),b=spread(first.halves(n,seed).front),own='seed '+seed+' F'+n+' '+JSON.stringify([a,b]);
    // 144 is where he begins; he walks on with every stroke. 349 is the near side of the target
    assert.ok(a.l<144+2*poseAt(act.poses,n/30).x+70&&a.r>349,own);assert.ok(b.r<349,own);
  }
  // The last stroke is the great one: more fire than in the first draft, up to the height of the target and above it.
  const fire=f=>{let c=0,top=f.h;for(let y=0;y<f.h;y++)for(let x=330;x<430;x++){const v=f.color[y*f.w+x];if(v>>>24>200&&(v&255)>200&&(v>>>16&255)<140){c++;top=Math.min(top,y);}}return {c,top};};
  for(const seed of [1,7,23]){const a=fire(now.render(45,seed)),b=fire(first.render(45,seed));assert.ok(a.c>b.c*3&&a.top<130,'seed '+seed+JSON.stringify([a,b]));}
});
// How many cells of a kind, opaque ones, stand in a column of the front.
const tall=(f,x,kind)=>{let c=0;for(let y=30;y<130;y++){const v=f.color[y*f.w+x];if(v>>>24>200&&kind(v&255,v>>>8&255,v>>>16&255))c++;}return c;};
const columns=(f,from,to,kind)=>Array.from({length:to-from},(_,i)=>tall(f,from+i,kind));
const sum=l=>l.reduce((a,b)=>a+b,0);
// The cells of the sword and of nothing else, on the grid of the drawing: a pose drawn with the sword, less the same pose without it.
const sword=(act,meta,n,look)=>{
  const q=poseAt(act.poses,n/30),x=meta.origin[0]+Math.round(q.x??0),y=meta.origin[1]+Math.round(q.y??0),own=look==='new',p=own?poseOn(act.poses,n/30,90/30):q,draw=own?p=>figure(p,2):posed,k=own?1:2;
  const cells=b=>new Map(Array.from({length:b.n},(_,i)=>[b.xs[i]+','+b.ys[i],b.color[i]])),bare=cells(draw({...p,weapon:undefined})),out=[];
  for(const [at,c] of cells(draw(p))){if(bare.get(at)===c)continue;const [u,v]=at.split(',').map(Number);for(let j=0;j<k;j++)for(let i=0;i<k;i++)out.push([x*2+u*k+i,y*2+v*k+j]);}
  return out;
};
test('the first two strokes hang on the sword that is really held: from its blade to the target in one piece, and nothing ahead of it',async()=>{
  const s=studies.find(e=>e.key==='sword-combo'),[{act,meta},,now]=await load(s,s.revised);
  // pieces of the front whose cells touch, corners too; the largest one is the stroke
  const largest=f=>{const id=new Uint8Array(f.color.length);let best=[];for(let i=0;i<id.length;i++){if(id[i]||!(f.color[i]>>>24))continue;const lot=[i];id[i]=1;for(let n=0;n<lot.length;n++)for(const k of [-f.w-1,-f.w,-f.w+1,-1,1,f.w-1,f.w,f.w+1]){const j=lot[n]+k;if(j>=0&&j<id.length&&!id[j]&&f.color[j]>>>24){id[j]=1;lot.push(j);}}if(lot.length>best.length)best=lot;}return new Set(best);};
  for(const seed of [1,7,23])for(const n of [0,1,2,3,4,15,16,17,18,19]){
    const f=now.halves(n,seed).front,stroke=largest(f),on=standing({act,meta},n,seed),own='seed '+seed+' F'+n+' ';
    for(const look of ['new','old']){
      const steel=sword(act,meta,n,look),near=steel.filter(([x,y])=>{for(let b=-1;b<=1;b++)for(let a=-1;a<=1;a++)if(stroke.has((y+b)*f.w+x+a))return true;return false;});
      assert.ok(steel.length>400&&steel.length<1000,own+look+' sword '+steel.length);
      // it lies along the blade, not only at a point of it
      const reach=near.length?Math.max(...near.map(([x,y])=>Math.max(...near.map(([u,v])=>Math.hypot(x-u,y-v))))):0;assert.ok(reach>=12,own+look+' touches '+near.length+' cells over '+reach.toFixed(1));
      if(n%15<2){
        // before the hit nothing is ahead of the blade that is still held up
        const tip=Math.max(...steel.map(([x])=>x));let ahead=0;for(let i=0;i<f.color.length;i++)if(f.color[i]>>>24&&i%f.w>tip+4)ahead++;assert.equal(ahead,0,own+look+' ahead of the blade');
      }
    }
    if(n%15>=2){let c=0;for(const i of stroke)if(on(i%f.w,i/f.w|0))c++;assert.ok(c>100,own+'on the target '+c);}
  }
});
test('the arrow strikes with a pointed light and leaves a torn place that stays as long as the arrow',async()=>{
  const s=studies.find(e=>e.key==='arrow-shot'),[,,now]=await load(s,s.revised),[,,first]=await load(s);
  const white=(r,g,b)=>r>235&&g>225&&b>150,straw=(r,g,b)=>r>g&&g>b&&r-b>20&&r-b<130;
  for(const seed of [1,7,23]){
    // The white of the hit, from the shaft into the target: a blunt wedge of a dozen cells in the first drawing, a few cells now.
    const [a,b]=[now,first].map(d=>Math.max(...columns(d.halves(24,seed).front,355,445,white))),own='seed '+seed+' '+[a,b];
    assert.ok(a>0&&a<=5&&b>=12,own);
    // Cloth and straw round the hole, long after the dust: nothing was left there in the first drawing.
    for(const n of [40,44,48]){const [c,d]=[now,first].map(d=>sum(columns(d.halves(n,seed).front,412,436,straw)));assert.ok(c>60&&(n<48||d<10),'seed '+seed+' F'+n+' torn '+[c,d]);}
  }
});
test('each shot of the second pistol bursts on the spot where it lands, and the third is the largest',async()=>{
  const s=studies.find(e=>e.key==='pistol-shots'),[,,now]=await load(s,s.revised),[,,first]=await load(s);
  const hot=(r,g,b)=>r>200&&b<170;
  for(const seed of [1,7,23]){
    // Of the fire at the target in the third hit: how much of it is in the 30 columns round the contact, and how tall it stands there.
    const [a,b]=[now,first].map(d=>{const l=columns(d.halves(25,seed).front,540,680,hot);return {part:sum(l.slice(12,42))/sum(l),wide:l.filter(c=>c>=14).length,top:Math.max(...l)};}),own='seed '+seed+' '+JSON.stringify([a,b]);
    assert.ok(a.part>.6&&b.part<.5,own);assert.ok(a.wide>=15&&a.wide>b.wide*2,own);assert.ok(a.top>a.wide*.9,own);
    const size=s.hits.map(n=>sum(columns(now.halves(n,seed).front,552,582,hot)));
    assert.ok(size[2]>size[0]*1.5&&size[2]>size[1]*1.2,'seed '+seed+' '+size);
  }
});
test('the page and its texts name what is confirmed',()=>{
  const page=readFileSync(new URL('../tools/remake-67/index.html',import.meta.url),'utf8');
  assert.ok(page.includes('data-list="../remake-67/catalog.js"')&&page.includes('data-look="new"')&&page.includes('stance.html'));
  for(const s of studies){assert.ok(s.fix&&s.gap&&s.lack&&s.refs.length>=3,s.key);assert.ok(!s.state.includes('등록하지 않은 시안')&&s.state.includes('A 확정판과 기존 확정판을 모두'),s.key);}
  const room=readFileSync(new URL('../tools/approved-compare/index.html',import.meta.url),'utf8');
  assert.ok(room.includes('새로 확정 13종')&&approvedSeries.filter(r=>r.folder>63).length===13);
});
