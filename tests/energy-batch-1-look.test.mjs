// The four new drawings of the energy, measured beside their originals in the whole effect, with the
// light and without, before both backgrounds: what can be told of the layer, how much of it is solid
// white, and whether a frame is empty. One mean that is high enough proves little, so the single
// frames have a floor as well, and what each drawing is about is looked at in itself: that a still
// shows how the field is bent and which way it goes. tools/energy-batch-1/report.mjs prints the same measures.
import test from 'node:test';
import assert from 'node:assert/strict';
import {createBentShell,createFoldedVoid,createRisenVeil,createWoundDisc} from '../src/effects/material-parts/energy-forms.js';
import {around,counts,effects,energyDrawing,told} from '../tools/energy-batch-1/drawings.js';

const two=['original','candidate'],mean=(rows,k,key)=>rows.reduce((n,r)=>n+r.of[k][key],0)/rows.length;
function measure(name,step=2){
  const {spans:[[from,to]]}=effects[name],rows=[];
  for(const seed of [4,5,17,53]){
    const made=two.map(form=>[energyDrawing(name,'smoke',seed,form),around(name,seed,form)]);
    for(let n=from;n<=to;n+=step)rows.push({seed,n,said:name+' s'+seed+' F'+n,of:made.map(([alone,whole])=>({...counts(alone.read(n)),...told(whole(n))}))});
  }
  return rows.filter(r=>r.of[0].cells);
}
// `rules`: [key, share of the original in the mean, share of it that no frame falls below].
function floors(name,rules,white){
  const rows=measure(name,name==='disc'?1:2);
  for(const {said,of:[was,now]} of rows){
    assert.ok(now.cells&&now.white<=white,[said,now.cells,now.white].join(' '));
    for(const [key,,least] of rules)if(was[key]>=30)assert.ok(now[key]>=was[key]*least,[said,key,was[key],now[key]].join(' '));
  }
  for(const [key,share] of rules)assert.ok(mean(rows,1,key)>=mean(rows,0,key)*share,[name,key,mean(rows,0,key),mean(rows,1,key)].join(' '));
  return rows;
}
test('the ball that is pressed is told in the dark at last, and on a bright ground no less',()=>{
  const rows=floors('fold',[['dark',12,1],['darkOff',12,1],['bright',.999,.97],['brightOff',.999,.97]],80);
  // Not by more cells and with no more white: the ball is as large as it was.
  assert.ok(rows.every(({of:[was,now]})=>now.cells===was.cells&&now.white===was.white));
});
test('the guard is told better on both grounds, first to last, with less solid white',()=>{
  const rows=floors('shell',[['dark',1.15,.98],['darkOff',1.15,.98],['bright',1.9,1],['brightOff',2,1]],340);
  assert.ok(mean(rows,1,'white')<mean(rows,0,'white')*.7&&mean(rows,1,'cells')<=mean(rows,0,'cells'));
});
test('the disc is told better on both grounds with half of the solid white',()=>{
  const rows=floors('disc',[['dark',1.3,1.2],['darkOff',1.3,1.2],['bright',1.9,1.7],['brightOff',1.9,1.7]],60);
  assert.ok(mean(rows,1,'white')<mean(rows,0,'white')*.6);
});
test('what rises off the pad is told better in every frame, on both grounds',()=>{
  floors('veil',[['dark',1.8,1.4],['darkOff',1.8,1.4],['bright',2.2,1.35],['brightOff',2.1,1.3]],170);
});

// The drawings by themselves, in steps instead of colours.
const C=['c0','c1','c2','c3','c4','c5','c6','c7'],white='white',warm=c=>c===white?7:Number(c[1]),TAU=Math.PI*2;
function draw(make,...rest){
  const px=new Map(),put=(x,y,c)=>px.set(Math.floor(x)+','+Math.floor(y),c);
  const p={px:put,dot:(x,y,c,a)=>a>0&&put(x,y,c),blend:(x,y,c,a)=>a>0&&put(x,y,c),shade:(x0,y0,x1,y1,fn)=>{for(let y=Math.floor(y0);y<y1;y++)for(let x=Math.floor(x0);x<x1;x++){const c=fn(x+.5,y+.5,{});if(c)put(x,y,c);}}};
  assert.equal(make(p,C,white,...rest),true);
  return [...px].map(([k,c])=>{const [x,y]=k.split(',').map(Number);return {x:x+.5,y:y+.5,c};});
}
const avg=(list,of)=>list.reduce((n,v)=>n+of(v),0)/list.length;

test('the folds of the ball wind inward, further the more it is pressed, and none of it is outside',()=>{
  const make=createFoldedVoid();
  // How far round the middle a fold goes on from the edge to half way in: the turn at which the folds
  // of the inner ring lie best on those of the outer one.
  const turn=k=>{
    const r=60,cells=draw(make,r,k);
    assert.ok(cells.every(v=>Math.hypot(v.x,v.y)<=r+.01)&&cells.length>r*r*3,String(k));
    const N=360,ring=(a,b)=>{const on=new Array(N).fill(0);for(const v of cells){const d=Math.hypot(v.x,v.y)/r;if(d>a&&d<b&&warm(v.c)>=2)on[Math.floor((Math.atan2(v.y,v.x)/TAU+1)*N)%N]=1;}return on;},out=ring(.88,.94),mid=ring(.68,.74);
    assert.ok(out.filter(Boolean).length>40&&mid.filter(Boolean).length>20,String(k));
    let best=0,most=-1;
    for(let t=-20;t<20;t++){const n=mid.reduce((s,v,i)=>s+(v&&out[(i+t+N)%N]),0);if(n>most){most=n;best=t;}}
    return best;
  };
  const early=turn(0),late=turn(.8);
  assert.ok(Math.abs(early)>=3&&Math.sign(early)===Math.sign(late)&&Math.abs(late)>Math.abs(early),[early,late].join(' '));
  // It lights up as it is pressed.
  const bright=k=>{const cells=draw(make,40,k);return cells.filter(v=>warm(v.c)>=3).length/cells.length;};
  assert.ok(bright(.9)>bright(.1)*1.15,[bright(.1),bright(.9)].join(' '));
});

// One cell of the guard for each cell of its dome, as the effect goes through them.
function guard(t,gone=9){
  const make=createBentShell(),cells=[],HIT={lon:1.18,lat:.5};
  for(let y=-45;y<0;y++)for(let x=3;x<=32;x++){
    const u=(x-2.5)/28,v=-(y+.5)/44,q=u*u+v*v;
    if(q>1)continue;
    const z=Math.sqrt(1-q),lon=Math.atan2(u,z),lat=Math.asin(v),a=(lon+lat)*3.4,b=(lon-lat)*3.4,d=Math.acos(Math.min(1,Math.cos(lat)*Math.cos(HIT.lat)*Math.cos(lon-HIT.lon)+Math.sin(lat)*Math.sin(HIT.lat)));
    const [cell]=draw(make,x,y,{back:false,q,u,v,z,fa:a-Math.floor(a),fb:b-Math.floor(b),d,t,gone,fade:1});
    if(cell)cells.push({...cell,q,u,v,d});
  }
  return cells;
}
test('the guard is lit like a ball, and the blow runs over it as a narrow front with a hollow behind',()=>{
  // Long after the blow: the upper outside is brighter than the lower inside.
  const calm=guard(1).filter(c=>c.q<.9),high=calm.filter(c=>c.v>.6),low=calm.filter(c=>c.v<.25&&c.u<.4);
  assert.ok(avg(high,c=>warm(c.c))>avg(low,c=>warm(c.c))+.8,[avg(high,c=>warm(c.c)),avg(low,c=>warm(c.c))].join(' '));
  let before=0;
  for(const t of [.08,.12,.16,.2]){
    const cells=guard(t).filter(c=>c.q<.9),front=cells.filter(c=>c.c===white),at=avg(front,c=>c.d),behind=cells.filter(c=>c.d<at-.12&&c.d>at-.3);
    assert.ok(front.length>8&&front.length<cells.length*.3&&at>before+.05,[t,front.length,at].join(' '));
    assert.ok(avg(behind,c=>warm(c.c))<avg(cells.filter(c=>c.d>at+.15),c=>warm(c.c))+.01,[t,avg(behind,c=>warm(c.c))].join(' '));
    before=at;
  }
});
test('a plate of the guard shrinks to its middle before it goes',()=>{
  const sizes=[.2,.12,.09,.06,.03,.005].map(left=>guard(1,1+left).filter(c=>c.q<.9).length);
  assert.ok(sizes[0]===sizes[1]&&sizes.slice(2).every((n,i)=>n<sizes[i+1])&&sizes.at(-1)>sizes[0]*.1&&sizes.at(-1)<sizes[0]*.5,sizes.join(' '));
});

test('the disc has white on the front of its blades alone and a dark back, and turns as the original does',()=>{
  const make=createWoundDisc(),R=9,N=8,seg=TAU/N;
  for(const rot of [0,.2,.5,1.3,4]){
    const cells=draw(make,R,N,rot),rim=cells.filter(v=>Math.hypot(v.x,v.y)>R+.3),phase=v=>{const g=(Math.atan2(v.y,v.x)-rot)/seg-(Math.hypot(v.x,v.y)-R)*.05;return g-Math.floor(g);};
    const lit=rim.filter(v=>v.c===white),dark=rim.filter(v=>v.c==='c1');
    assert.ok(lit.length>=N&&lit.every(v=>phase(v)>.85)&&dark.length>rim.length*.25,[rot,lit.length,dark.length,rim.length].join(' '));
    assert.ok(cells.every(v=>Math.hypot(v.x,v.y)<R+5.8),String(rot));
  }
  // A tooth further on it is the same outside of its rim, and half a tooth further on it is not.
  const outer=rot=>draw(make,R,N,rot).filter(v=>Math.hypot(v.x,v.y)>R+.3).map(v=>[v.x,v.y,v.c].join()).sort().join(' ');
  assert.ok(outer(.1)===outer(.1+seg)&&outer(.1)!==outer(.1+seg/2));
});

test('the veil has a bright upper edge, thins out below it, tears as it climbs and stays above the pad',()=>{
  const make=createRisenVeil(),at=(k,near,y=-50)=>draw(make,1,k,y,24,5.5,1,near,-3);
  const front=at(.3,true),columns=new Map();
  for(const v of front){const own=columns.get(v.x)??[];own.push(v);columns.set(v.x,own);}
  const tops=[],ends=[];
  for(const own of columns.values()){own.sort((a,b)=>a.y-b.y);if(own.length>2){tops.push(own[0]);ends.push(own.at(-1));}}
  assert.ok(tops.length>25&&avg(tops,v=>warm(v.c))>avg(ends,v=>warm(v.c))+1.5,[tops.length,avg(tops,v=>warm(v.c)),avg(ends,v=>warm(v.c))].join(' '));
  // The far side has fewer and dimmer cells.
  const back=at(.3,false);
  assert.ok(back.length<front.length&&Math.max(...back.map(v=>warm(v.c)))<=4,[front.length,back.length].join(' '));
  const wide=[.3,.6,.75,.9,.97].map(k=>new Set([true,false].flatMap(near=>at(k,near).map(v=>near+' '+v.x))).size);
  assert.ok(wide.every((n,i)=>!i||n<=wide[i-1])&&wide.at(-1)<wide[0]*.8&&wide.at(-1)>wide[0]*.2,wide.join(' '));
  for(const k of [.02,.06,.1,.2])assert.ok([true,false].every(near=>at(k,near,-3-20*k).every(v=>v.y<=-3+5.5+1)),String(k));
});
