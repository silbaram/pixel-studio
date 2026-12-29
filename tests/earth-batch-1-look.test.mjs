// The six new drawings of the earth, measured beside their originals in the whole effect, with the
// light and without, before both backgrounds: what can be told of the layer, how much of it is solid
// white, whether it moves and whether a frame is empty. One mean that is high enough proves little,
// so the single frames have a floor as well, and what each drawing is about is looked at in itself:
// stones of several shapes with faces that lie on the ground, clods that fall into heaps, cracks
// that come from where the blow falls, slabs of which no two are alike.
// tools/earth-batch-1/report.mjs prints the same measures.
import test from 'node:test';
import assert from 'node:assert/strict';
import {GRAVITY} from '../upstream/src/core/sim.js';
import {crackLooks,createHeavedSlabs,createOpenCracks,createSplitStones,createThrownClods} from '../src/effects/material-parts/earth-forms.js';
import {around,counts,earthDrawing,effects,moved,told} from '../tools/earth-batch-1/drawings.js';

const two=['original','candidate'],mean=(rows,k,key)=>rows.reduce((n,r)=>n+r.of[k][key],0)/rows.length;
const seeds=[4,5,17,53];
function measure(name,step=2){
  const {spans:[[from,to]]}=effects[name],rows=[];
  for(const seed of seeds){
    const made=two.map(form=>[earthDrawing(name,'smoke',seed,form),around(name,seed,form)]);
    const read=(d,n)=>{const f=d.read(n);return {w:f.w,h:f.h,color:f.color.slice(),light:f.light.slice()};};
    for(let n=from+1;n<=to;n+=step)rows.push({seed,n,said:name+' s'+seed+' F'+n,of:made.map(([alone,whole])=>{
      const before=read(alone,n-1),f=read(alone,n);
      return {...counts(f),...told(whole(n)),moved:moved(f,before)};
    })});
  }
  return rows;
}
// `floors`: [key, share of the original in the mean, share of it that no frame falls below, from how many cells on].
function floors(name,rules,white=0){
  const rows=measure(name),{spans:[[,to]]}=effects[name];
  for(const {n,said,of:[was,now]} of rows){
    assert.ok(now.cells||n>to-4,said);
    assert.ok(now.white<=white,[said,now.white].join(' '));
    for(const [key,,least] of rules)if(was[key]>=30&&n<to-8)assert.ok(now[key]>=was[key]*least,[said,key,was[key],now[key]].join(' '));
  }
  for(const [key,share] of rules)assert.ok(mean(rows,1,key)>=mean(rows,0,key)*share,[name,key,mean(rows,0,key),mean(rows,1,key)].join(' '));
  return rows;
}

test('the stones of the slam say as much with fewer cells, and move more',()=>{
  const rows=floors('stones',[['dark',1,.6],['darkOff',1,.6],['bright',.8,.55],['brightOff',.8,.55],['moved',1.1,0]]);
  assert.ok(mean(rows,1,'cells')<mean(rows,0,'cells'));
});
test('the cracks of the slam are told far better on both grounds, and the white of the blow stays small',()=>{
  const rows=floors('cracks',[['dark',1.6,1],['darkOff',1.6,1],['bright',1.3,1],['brightOff',1.3,1]],420);
  // Solid white is there for the blow alone.
  for(const {n,said,of:[,now]} of rows)if(n>14)assert.equal(now.white,0,said);
});
test('the cracks of the landing are told at least twice as well in the dark',()=>{
  floors('landing',[['dark',2,1],['darkOff',2,1],['bright',1.3,.9],['brightOff',1.3,.9]]);
});
test('the clods are told better in the dark and no worse in the mean on a bright ground',()=>{
  floors('clods',[['dark',1.15,.7],['darkOff',1.15,.7],['bright',.97,.5],['brightOff',.97,.5]]);
});
test('the stones of the spike are told far better in the dark, and better on a bright ground',()=>{
  floors('rubble',[['dark',1.5,.85],['darkOff',1.5,.85],['bright',1.1,.85],['brightOff',1.1,.85]],70);
});
test('the slabs are told better on both grounds, and move more',()=>{
  floors('slabs',[['dark',1.15,.65],['darkOff',1.15,.65],['bright',1.03,.7],['brightOff',1.03,.7],['moved',1.2,0]]);
});

// The drawings by themselves, in steps instead of colours.
const board=()=>{const px=new Map();return {px,p:{px:(x,y,c)=>px.set(Math.floor(x)+','+Math.floor(y),c)}};};
const box=px=>{const at=[...px.keys()].map(k=>k.split(',').map(Number)),xs=at.map(([x])=>x),ys=at.map(([,y])=>y);return {l:Math.min(...xs),r:Math.max(...xs),t:Math.min(...ys),b:Math.max(...ys)};};
const piece=(i,more={})=>({x:0,y:0,vx:60,vy:-80,s:2+i%4,a:i*.7,life:1,max:1.1+i*.137,rest:true,...more});
const tones=['rim','shade','side','lit','edge'],draw=(make,...rest)=>{const {px,p}=board();assert.equal(make(p,...rest),true);return px;};

test('no stone is a ball: there are five kinds, each with a lit face and one in the shade, and the sizes lie far apart',()=>{
  const stones=createSplitStones(),shapes=new Set();
  for(let i=0;i<60;i++){
    // All turned the same way and of one size, so only the shape is left to tell them apart.
    const still=draw(stones,[piece(i,{s:5,a:0,rest:false,y:-30})],tones),{l,t}=box(still),px=draw(stones,[piece(i,{s:4})],tones);
    shapes.add([...still.keys()].map(k=>{const [x,y]=k.split(',').map(Number);return [x-l,y-t].join();}).sort().join(' '));
    const own=new Set(px.values());
    assert.ok(own.has('rim')&&own.has('edge')&&(own.has('lit')||own.has('side'))&&own.size>=3,[i,...own].join(' '));
    // Light comes from above: what is lit lies higher than what is not.
    const high=list=>list.reduce((n,k)=>n+Number(k.split(',')[1]),0)/list.length,keys=[...px];
    const up=keys.filter(([,c])=>c==='edge'||c==='lit').map(([k])=>k),down=keys.filter(([,c])=>c==='rim'||c==='shade').map(([k])=>k);
    assert.ok(high(up)<high(down),String(i));
  }
  assert.equal(shapes.size,5);
  const cells=s=>draw(stones,[piece(3,{s})],tones).size;
  assert.ok(cells(6)>cells(2)*5,[cells(2),cells(6)].join(' '));
});

test('a stone that rests lies on the ground on an edge, and in the end it goes down into it whole',()=>{
  const stones=createSplitStones();
  for(let i=0;i<40;i++){
    const lying=draw(stones,[piece(i)],tones),{l,r,b}=box(lying),rows=y=>[...lying.keys()].filter(k=>+k.split(',')[1]===y).length;
    // No deeper than three cells nearer than the line of the ground, and the row it stands on is no single point.
    assert.ok(b>=0&&b<=4&&(r-l<5||rows(b)+rows(b-1)>=(r-l)*.8),[i,l,r,b,rows(b)].join(' '));
    let before=lying.size,top=box(lying).t;
    for(const life of [.3,.2,.1,.05]){
      const px=draw(stones,[piece(i,{life})],tones);
      if(!px.size)continue;
      // Every column that is left is without a hole: it sinks, and does not fall apart into dots.
      const {t}=box(px),cols=new Map();
      for(const k of px.keys()){const [x,y]=k.split(',').map(Number);(cols.get(x)??cols.set(x,[]).get(x)).push(y);}
      for(const ys of cols.values())assert.equal(Math.max(...ys)-Math.min(...ys)+1,ys.length,[i,life].join(' '));
      assert.ok(px.size<=before&&t>=top,[i,life,px.size,before].join(' '));
      before=px.size;top=t;
    }
    // Shortly before it goes no more than a third of it is to be seen. The small ones are two or three rows anyway.
    const last=draw(stones,[piece(i,{life:.06})],tones),height=b-box(lying).t+1;
    assert.ok(height<5||!last.size||box(last).b-box(last).t+1<=Math.ceil(height/3)+1,[i,height,last.size&&box(last).b-box(last).t+1].join(' '));
  }
});

test('a clod is a lump with its light on top, trails crumbs only on the way it came, and falls into a low heap',()=>{
  const clods=createThrownClods(GRAVITY),E=[0,1,2,3,4,5,6,7];
  let trailed=0;
  for(let i=0;i<40;i++){
    const s=2+i%4,wide=(.75+.62*s+.036*s**3)*1.35+1,at={rest:false,s,y:-40,max:2+i*.13,life:1.4},fly=draw(clods,[piece(i,at)],E),heap=draw(clods,[piece(i,{s,max:2+i*.13})],E);
    const inside=[...fly].filter(([,c])=>c>=2),{l,r,t,b}=box(new Map(inside));
    // It flies to the right and up, so what trails lies to the left and below.
    const left=inside.filter(([k])=>+k.split(',')[0]<-wide).length,right=inside.filter(([k])=>+k.split(',')[0]>wide).length;
    trailed+=left>0;assert.ok(right<=left+1,[i,left,right].join(' '));
    const lit=[...fly].filter(([,c])=>c===5).map(([k])=>+k.split(',')[1]),dark=[...fly].filter(([,c])=>c===0).map(([k])=>+k.split(',')[1]),avg=v=>v.reduce((a,c)=>a+c,0)/v.length;
    assert.ok(lit.length&&avg(lit)<avg(dark),String(i));
    const h=box(heap);
    assert.ok(h.b>=0&&h.b<=1&&h.r-h.l>(h.b-h.t)*1.2,[i,JSON.stringify(h)].join(' '));
    // The heap gets lower and never higher.
    assert.ok(box(draw(clods,[piece(i,{s,max:2+i*.13,life:.15})],E)).t>=h.t,String(i));
    assert.ok(r>l&&b>t);
  }
  // Of the small ones the crumbs mostly keep close to them.
  assert.ok(trailed>=24,String(trailed));
  // One that hardly moves any more trails nothing.
  const still=draw(clods,[piece(1,{rest:false,vx:4,vy:3,y:-9,s:4,life:1})],E);
  const {l,r,t,b}=box(still),reach=(.75+.62*4+.036*64)*1.35+2;
  assert.ok(Math.max(-l,r,-9-t,b+9)<=reach,[l,r,t,b,reach].join(' '));
});

const crack=(side,kids=[])=>({len:40,t0:0,pts:[[side*4,0,0],[side*18,2,15],[side*40,1,40]],kids});
const open=(look,cracks,grown,heat,left)=>draw(createOpenCracks(look),cracks,()=>grown,heat,['h0','h1','h2','h3'],'dark',['near','far'],left);
test('the cracks start as one where the blow falls, are widest there, show a lit edge and close from their tips',()=>{
  for(const look of Object.values(crackLooks)){
    const pair=[crack(-1),crack(1)],whole=open(look,pair,40,()=>0,1),at=x=>[...whole].filter(([k])=>+k.split(',')[0]===x);
    const {l,r}=box(whole);
    // No column between the two tips is empty, the middle least of all, where the original has a gap.
    for(let x=l;x<=r;x++)assert.ok(at(x).some(([,c])=>c==='dark'),[look.wide,x].join(' '));
    const wide=x=>at(x).filter(([,c])=>c==='dark').length;
    assert.ok(wide(0)>=2&&wide(0)>wide(34)&&wide(34)===1,[wide(0),wide(34)].join(' '));
    // The lit edge lies right below the dark.
    for(const [k,c] of whole)if(c!=='dark'){const [x,y]=k.split(',').map(Number);assert.ok(whole.get(x+','+(y-1))==='dark',k);}
    assert.ok([...whole.values()].filter(c=>c==='near').length>=30);
    let before=whole;
    for(const left of [.8,.6,.4,.2,.05]){
      const px=open(look,pair,40,()=>0,left),b=box(px),a=box(before);
      assert.ok(px.size<before.size&&b.l>=a.l&&b.r<=a.r&&px.has('0,'+[...before.keys()].filter(k=>k.startsWith('0,')).map(k=>+k.slice(2)).sort((a,b)=>a-b)[0]),String(left));
      before=px;
    }
    assert.equal(open(look,pair,40,()=>0,.01).size,0);
    // It runs out from the middle, and the heat is that which the original gives.
    const early=box(open(look,pair,12,()=>0,1));
    assert.ok(early.r>=14&&early.r<=17&&early.l<=-14&&early.l>=-18,JSON.stringify(early));
    const hot=open(look,pair,40,d=>1.2-d/40,1),of=x=>[...hot].filter(([k])=>+k.split(',')[0]===x).map(([,c])=>c);
    assert.ok(of(1).includes('h0')&&!of(30).includes('h0')&&of(39).every(c=>c!=='h0'&&c!=='h1'));
  }
});

const slab=(i,more={})=>({x:i*31.3-200,y:0,s:7+i%4*1.5,a:(i%2?-1:1)*(.3+i%3*.12),side:i%2?1:-1,rest:false,...more}),S=['S0','S1','S2','S3','S4','S5','S6','S7','S8'];
const heave=(list,sink=0)=>draw(createHeavedSlabs(()=>true),list,sink,0,S,[]);
test('no two slabs are alike: long and short, steep and flat, each with the light on top and a dark foot',()=>{
  const size=[],tilt=[],prints=new Set();
  for(let i=0;i<40;i++){
    const px=heave([slab(i)]),{l,r,t,b}=box(px);
    size.push(r-l+1);tilt.push(b-t+1);
    prints.add([...px].map(([k,c])=>{const [x,y]=k.split(',').map(Number);return [x-l,y-t,c].join();}).sort().join(' '));
    for(const [k,c] of px)if(c==='S7')assert.ok(px.get(k.split(',')[0]+','+(+k.split(',')[1]-1))==='S0'||px.has((+k.split(',')[0]-1)+','+k.split(',')[1]),[i,k].join(' '));
    const steps=new Set(px.values());
    assert.ok(['S0','S3','S5','S7'].every(c=>steps.has(c)),[i,...steps].join(' '));
  }
  const spread=v=>Math.max(...v)/Math.min(...v);
  assert.ok(prints.size===40&&spread(size)>2.2&&spread(tilt)>1.8,[prints.size,spread(size),spread(tilt)].join(' '));
});

test('the slabs go down into the ground whole and never up again, and those that have not risen are left out',()=>{
  for(let i=0;i<20;i++){
    let before=heave([slab(i)]);
    for(let sink=.1;sink<.98;sink+=.1){
      const px=heave([slab(i)],sink);
      assert.ok(px.size&&box(px).t>=box(before).t,[i,sink].join(' '));
      before=px;
    }
    assert.ok(box(before).t>=-7,[i,box(before).t].join(' '));
    assert.equal(heave([slab(i)],.99).size,0);
  }
  assert.equal(heave([slab(1,{rest:true,a:0,y:0})]).size,0);
});

test('what lies there keeps still until it goes, and nothing blinks on the way',()=>{
  const stones=createSplitStones(),clods=createThrownClods(GRAVITY);
  for(let i=0;i<20;i++)for(const make of [more=>draw(stones,[piece(i,more)],tones),more=>draw(clods,[piece(i,more)],[0,1,2,3,4,5])]){
    const lying=[...make({life:.98})];
    for(let life=.98;life>=.46;life-=.01){
      assert.deepEqual([...make({life})],lying,[i,life].join(' '));
      assert.ok(make({life,rest:false,y:-30}).size>=2,[i,life].join(' '));
    }
  }
});
