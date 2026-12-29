// The four new drawings of the second five of the ice, measured beside their originals in the whole
// effect, with the light and without, before both backgrounds: what can be told of the layer, how
// much of it is solid white, whether it moves and whether a frame is empty. One mean that is high
// enough proves little, so the single frames have a floor as well. tools/ice-batch-2/report.mjs
// prints the same measures.
import test from 'node:test';
import assert from 'node:assert/strict';
import {P,mix,smooth} from '../upstream/src/core/index.js';
import {createBlockPieces,createFootChill,createLanceMist} from '../src/effects/material-parts/ice-air.js';
import {around,counts,iceDrawing,moved,effects,told} from '../tools/ice-batch-2/drawings.js';

const two=['original','candidate'],mean=(rows,k,key)=>rows.reduce((n,r)=>n+r.of[k][key],0)/rows.length;
function measure(name,seeds,step=1){
  const {spans:[[from,to]]}=effects[name],rows=[];
  for(const seed of seeds){
    const made=two.map(form=>[iceDrawing(name,'smoke',seed,form),around(name,seed,form)]),last=[];
    for(let n=from;n<=to;n+=step)rows.push({seed,n,said:name+' s'+seed+' F'+n,of:made.map(([alone,whole],k)=>{
      const read=alone.read(n),f={w:read.w,h:read.h,color:read.color.slice(),light:read.light.slice()},all={...counts(f),...Object.fromEntries(Object.entries(told(whole(n))).map(([key,v])=>['whole'+key,v])),moved:last[k]?moved(f,last[k]):0};
      last[k]=f;
      return all;
    })});
  }
  return rows;
}
const seeds=[5,17,53,1,7,29];

test('the wake is seen before a bright background, runs, and keeps most of what it had in the dark',()=>{
  const rows=measure('wake',seeds);
  for(const {said,of:[was,now]} of rows){
    assert.ok(now.cells>=was.cells*.6&&now.mass>=was.mass*2,[said,was.cells,now.cells].join(' '));
    assert.ok(now.wholebright>=was.wholebright*4&&now.wholebrightOff>=180&&now.wholedarkOff>was.wholedarkOff,[said,JSON.stringify([was,now])].join(' '));
    // With the light on the broad pale band of the original counts in the dark. The strands are narrower.
    assert.ok(now.wholedark>=was.wholedark*.78,[said,was.wholedark,now.wholedark].join(' '));
    assert.ok(now.white<=45&&now.lump<=30,[said,now.white,now.lump].join(' '));
  }
  // The original stands still for the whole loop.
  const later=rows.filter(r=>r.n);
  assert.ok(later.every(r=>r.of[0].moved===0&&r.of[1].moved>=60&&r.of[1].moved<=r.of[1].cells*.8),later.map(r=>r.of[1].moved).join());
  // The strands run back, not only up and down: behind the shaft a frame is more like the one
  // before when that is moved back by five cells than when it is left where it is.
  const alone=iceDrawing('wake','smoke',5,'candidate'),frames=Array.from({length:24},(_,n)=>{const {w,h,color}=alone.read(n);return {w,h,a:color.map(c=>c>>>24)};});
  const other=by=>frames.reduce((sum,f,n)=>{
    const next=frames[(n+1)%24];
    for(let y=0;y<f.h;y++)for(let x=12;x<f.w*.45;x++)sum+=Math.abs(f.a[y*f.w+x+by]-next.a[y*f.w+x])/255/24;
    return sum;
  },0);
  assert.ok(other(5)<other(0)*.75,[other(5),other(0)].join(' '));
});

test('the vapour of the lance can be told from what lies behind it on every frame, and is no more a pale disc',()=>{
  const rows=measure('mist',seeds);
  for(const {said,of:[was,now]} of rows){
    for(const key of ['wholedark','wholebright','wholedarkOff','wholebrightOff'])assert.ok(now[key]>=was[key],[said,key,was[key],now[key]].join(' '));
    assert.ok(now.cells>=was.cells*.3&&now.mass>=was.mass*1.5&&now.lump<=12,[said,was.cells,now.cells,now.lump].join(' '));
  }
  assert.ok(mean(rows,1,'wholedark')>=mean(rows,0,'wholedark')*8&&mean(rows,1,'wholebright')>=40&&mean(rows,0,'wholebright')<2);
});

test('the pieces of the block lose half of their white and none of their form, and are easier to see before a bright background',()=>{
  const rows=measure('shatter',[6,17,5,53],2).filter(r=>r.of[0].cells),flying=rows.filter(r=>r.n<=58);
  for(const {said,of:[was,now]} of flying){
    assert.ok(now.white<=was.white+4&&now.cells>=was.cells*.45,[said,was.white,now.white,was.cells,now.cells].join(' '));
    assert.ok(now.wholedark>=was.wholedark*.4&&now.wholebright>=was.wholebright*.7,[said,JSON.stringify([was,now])].join(' '));
  }
  assert.ok(mean(rows,1,'white')<=mean(rows,0,'white')*.65&&mean(rows,1,'lump')<=mean(rows,0,'lump')*.5);
  assert.ok(mean(rows,1,'wholebright')>=mean(rows,0,'wholebright')*1.1&&mean(rows,1,'wholedark')>=mean(rows,0,'wholedark')*.94);
  assert.ok(Math.abs(mean(rows,1,'cells')/mean(rows,0,'cells')-1)<.1);
});

test('the vapour of the frozen body is seen before a bright background, never less than before, and covers less',()=>{
  const rows=measure('freeze',[5,17,53,3],2).filter(r=>r.of[0].cells);
  for(const {said,of:[was,now]} of rows)assert.ok(now.cells>0&&now.wholebright>=was.wholebright&&now.wholebrightOff>=was.wholebrightOff&&now.lump<=22,[said,JSON.stringify([was,now])].join(' '));
  assert.ok(mean(rows,1,'wholedark')>=mean(rows,0,'wholedark')*1.1&&mean(rows,1,'wholebright')>=15&&mean(rows,0,'wholebright')<1);
  assert.ok(mean(rows,1,'cells')<mean(rows,0,'cells'));
});

const ramp=['#04070f','#0b1a33','#12406b','#1f6f9f','#3aa0d8','#77d0f0','#c4f0ff','#f2fcff','#ffffff'];
test('a wisp hangs on its lance: it opens with its life, gets thinner, and is the same on both sides',()=>{
  const draw=createLanceMist(),wisp=(k,y=-8,own=.4)=>{const cells=new Map();draw({blend:(x,v,c,a)=>a>0&&cells.set([Math.floor(x),Math.floor(v)].join(),[ramp.indexOf(c),a])},ramp,0,y,k,5,own);return cells;},alpha=cells=>[...cells.values()].reduce((n,[,a])=>n+a,0)/cells.size;
  let last=Infinity;
  for(const k of [.35,.55,.75,.95]){
    const cells=wisp(k),now=alpha(cells);
    assert.ok(cells.size>8&&now<last,[k,cells.size,now].join(' '));
    last=now;
  }
  // Under the axis it is the other way up. The light falls from above on both.
  const above=[...wisp(.6,-8).keys()].map(at=>at.split(',').map(Number)),below=wisp(.6,8);
  assert.ok(above.filter(([x,y])=>below.has([x,-y].join())).length>=above.length*.9);
  assert.ok(new Set(Array.from({length:12},(_,i)=>[...wisp(.5,-8,i/12).keys()].sort().join('|'))).size>=8);
});

test('a piece on its edge is a slab with a side in the shade and one white tip, and one that shows its face has an edge in the shade',()=>{
  const pieces=(corners,q)=>{
    const lines=[],faces=[],panes={list:[{f:0,tone:.5,life:1,max:2,...q}],corners:()=>corners},p=Object.create({line:(...l)=>lines.push([l[4],Math.hypot(l[2]-l[0],l[3]-l[1]),l[5]])});
    assert.equal(createBlockPieces(function(to){faces.push(this.list.length);to.line(0,0,9,9,ramp[7],1);})(p,panes,ramp,p),true);
    return {lines,faces};
  };
  // The painter of the original draws the face and none of its lines.
  const flat=pieces([[0,-10],[12,-11],[13,-3],[2,-1]],{f:0}),edge=pieces([[0,-10],[12,-4],[12.5,-3.2],[.5,-9.2]],{f:1.5});
  for(const {faces} of [flat,edge])assert.deepEqual(faces,[1]);
  const step=c=>ramp.indexOf(c),white=lines=>lines.filter(([c])=>step(c)>=7).reduce((n,[,l])=>n+l,0),whole=lines=>lines.reduce((n,[,l])=>n+l,0);
  assert.ok(flat.lines.length<=5&&flat.lines.some(([c])=>step(c)<=2)&&white(flat.lines)<whole(flat.lines)*.5,JSON.stringify(flat.lines));
  assert.ok(edge.lines.some(([c])=>step(c)<=2)&&white(edge.lines)<=2,JSON.stringify(edge.lines));
  // The brighter a face is, the brighter its edges are.
  const dim=pieces([[0,-10],[12,-11],[13,-3],[2,-1]],{tone:0}),lit=pieces([[0,-10],[12,-11],[13,-3],[2,-1]],{tone:1}),sum=({lines})=>lines.reduce((n,[c,l])=>n+step(c)*l,0);
  assert.ok(sum(lit)>sum(dim));
});

test('cold air is heavy: what comes out high sinks to its side, what comes out low stays on the floor, and it ends with the original',()=>{
  const {VAPOUR}=P,at=q=>({x:q.x0,y:q.y0,vx:q.v,vy:0}),run=(life,start)=>{
    const masses=[],glows=[],list=[{k:VAPOUR,delay:0,max:1,life,x:start.x0,y:start.y0,size:4,seed:3.7,col:ramp[6],...start}],rest={k:0};
    const left=createFootChill((p,all)=>masses.push(...all),at,{VAPOUR,mix,smooth})({glow:(...g)=>glows.push(g)},[...list,rest],'#3aa0d8',ramp);
    assert.deepEqual(left,[rest]);
    return {masses,glows};
  },middle=masses=>masses.reduce((n,m)=>n+m.y*m.rx*m.ry,0)/masses.reduce((n,m)=>n+m.rx*m.ry,0);
  const high={x0:6,y0:-30,v:3},low={x0:12,y0:-2,v:9},heights=[.98,.8,.6,.4,.2].map(life=>middle(run(life,high).masses));
  for(let i=1;i<heights.length;i++)assert.ok(heights[i]>=heights[i-1]-.5,heights.join(' '));
  assert.ok(heights[0]<-25&&heights.at(-1)>-6,heights.join(' '));
  assert.ok(run(.4,high).masses.at(-1).x>6&&run(.4,{...high,v:-3}).masses.at(-1).x<6);
  for(const life of [.98,.6,.2])assert.ok(run(life,low).masses.every(m=>m.y>-8&&m.y+m.ry*.4<=2),JSON.stringify(run(life,low).masses.map(m=>[m.y,m.ry])));
  // The light of the original goes on to its last frame, the vapour ends when the disc had no cell left.
  assert.deepEqual([.03,.026,.01].map(life=>{const {masses,glows}=run(life,low);return [masses.length>0,glows.length];}),[[true,1],[false,1],[false,1]]);
});
