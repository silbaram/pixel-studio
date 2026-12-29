// The second drawings of the splinters of the ice spikes and of the snow of the blizzard,
// measured beside the originals and the first ones. One number that is high enough proves
// little: the snow has to cover enough, cover it thinly, be seen before both backgrounds, be there
// on every frame and move on steadily, all on the same frames. tools/ice-second/report.mjs prints
// the same measures.
import test from 'node:test';
import assert from 'node:assert/strict';
import {createHeapedChips,heapLook} from '../src/effects/material-parts/ice-chips.js';
import {effects,iceDrawing,lump,white} from '../tools/ice-second/drawings.js';
import {dotted,lostCells,measure} from '../tools/ice-second/report.mjs';

const mean=a=>a.reduce((n,v)=>n+v,0)/a.length,said=r=>'s'+r.seed+' F'+r.n;
// The 21 seeds of the review, in parts, so what takes long can be told.
const reviewed=[[17,3,5,53,1,11,2],[7,23,34,44,64,99,137],[211,222,428,947,1322,8069,999999]],weak=[];
for(const seeds of reviewed)test('the snow covers enough, thinly, is seen before both backgrounds, is there on every frame and goes round without a seam · '+seeds.join(', '),()=>{
  const {rows,seams}=measure('blizzard',seeds);
  assert.equal(rows.length,seeds.length*60);
  for(const r of rows){
    const [was,first,now]=r.of;
    // More than twice of what the review asked for, and never less than the first drawing by much.
    assert.ok(now.cells>=was.cells*.34&&now.changed>=was.changed*.34,[said(r),was.cells,now.cells,was.changed,now.changed].join(' '));
    assert.ok(now.cells>=first.cells*.85,[said(r),first.cells,now.cells].join(' '));
    // It lets through what lies behind it: a cell covers less than two thirds on the mean.
    assert.ok(now.mass<=now.cells*.66&&now.mass>=was.mass*2,[said(r),was.mass,now.mass,now.cells].join(' '));
    // No stone: what is white and solid is a few cells, and they do not lie together.
    assert.ok(now.lump<=6&&now.white<=40,[said(r),now.white,now.lump].join(' '));
    assert.ok(now.told.dark>=80&&now.told.bright>=34&&now.told.bright>was.told.bright,[said(r),now.told.dark,now.told.bright].join(' '));
    // From one frame to the next it neither jumps nor stands still.
    if(now.moved!==null)assert.ok(now.moved>=now.cells*.3&&now.moved<=now.cells*2.6,[said(r),now.moved,now.cells].join(' '));
    if(first.cells<was.cells*.15)weak.push(said(r));
  }
  for(const {seed,of} of seams)assert.ok(of.every(({seam,most})=>seam<=most),seed+' '+JSON.stringify(of));
  const all=(k,read)=>mean(rows.map(r=>read(r.of[k])));
  assert.ok(all(2,m=>m.cells)>=all(1,m=>m.cells)*1.5&&all(2,m=>m.mass)<all(1,m=>m.mass)*.9,'cells and mass');
  assert.ok(all(2,m=>m.white)<=all(1,m=>m.white)*.25&&all(2,m=>m.lump)<=all(1,m=>m.lump)*.25,'white');
  assert.ok(all(2,m=>m.told.bright)>=all(1,m=>m.told.bright)*1.1,'bright');
});
test('the measure finds the twenty frames of the review on which the first snow covers less than 15 in a hundred of the original',()=>{
  assert.equal(weak.length,20,weak.join(', '));
  assert.ok(['s8069 F44','s44 F14','s211 F55','s23 F42'].every(at=>weak.includes(at)),weak.join(', '));
});

test('what lies on the floor is no dotted line, is as easy to see as before, and the breaking is as strong',()=>{
  const {rows}=measure('spikes',[3,11,947,8069,5,17,53,1],2),part=(from,to)=>rows.filter(r=>r.n>=from&&r.n<=to),all=(list,k,read)=>mean(list.map(r=>read(r.of[k])));
  // The line is what the review saw on frame 61 of seed 3. It has to be shorter on the frames round it as well.
  const late=part(52,74),lines=[0,1,2].map(k=>all(late,k,m=>m.dotted));
  assert.ok(lines[2]<=lines[1]*.65&&lines[2]<=lines[0]*1.3,lines.join(' '));
  assert.ok(Math.max(...late.map(r=>r.of[2].dotted))<=20&&Math.max(...late.map(r=>r.of[1].dotted))>=28);
  assert.ok(late.filter(r=>r.of[2].dotted>r.of[1].dotted).length<=late.length*.08);
  for(const [back,least] of [['dark',1],['bright',.95]])for(const list of [part(3,42),part(43,50),late]){
    const [was,first,now]=[0,1,2].map(k=>all(list,k,m=>m.told[back]));
    assert.ok(now>=first*least&&now>was,[back,list[0].n,was,first,now].join(' '));
  }
  // The splinters that come off at the break are those of the first drawing, so it is no weaker.
  for(const r of part(43,50))assert.ok(r.of[2].cells>=r.of[1].cells*.97&&r.of[2].told.dark>=r.of[1].told.dark*.94,[said(r),...r.of.map(m=>m.cells)].join(' '));
  assert.ok(lostCells('spikes',[53,17]).every(r=>r.of[2]===0));
});
test('frame 61 of seed 3 and the ones beside it have a shorter line than the first drawing',()=>{
  const {rows}=measure('spikes',[3]);
  for(const n of [60,61,62,63,64,66]){
    const [,first,now]=rows.find(r=>r.n===n).of;
    assert.ok(now.dotted<=Math.min(16,first.dotted),['F'+n,first.dotted,now.dotted].join(' '));
  }
});

// One splinter on the floor, on a painter that only knows cells.
const ramp=Array.from({length:9},(_,i)=>i),draw=createHeapedChips(1,heapLook);
function chip(bit){
  const cells=new Map();
  draw({px:(x,y,c)=>cells.set(Math.floor(x)+','+Math.floor(y),c)},{list:[{kind:1,x:100.4,y:-.4,s:2,a:0,life:.8,max:1.2,rest:true,...bit}]},ramp);
  return [...cells].map(([at,c])=>[...at.split(',').map(Number),c]);
}
test('on the floor they lie in many forms and heights, with no dark cell by itself, and get smaller step by step',()=>{
  const forms=new Set(),heights=new Set();
  for(const s of [1,1.6,2.2,3])for(let i=0;i<48;i++){
    const a=i*Math.PI/8+.05,cells=chip({s,a}),note=[s,i].join(' ');
    forms.add(JSON.stringify(cells.map(([x,y,c])=>[x-100,y,c]).sort()));
    heights.add(-Math.min(...cells.map(c=>c[1])));
    assert.ok(cells.length>=2&&cells.length<=10&&cells.every(c=>c[1]<0),note);
    // It has a white tip or a light side. A dark cell on the floor is the foot of a side that stands
    // up, never one by itself: many of those beside each other would be the dotted line.
    assert.ok(cells.some(c=>c[2]>=6),note);
    assert.ok(cells.filter(c=>c[1]===-1&&c[2]<4).every(([x])=>cells.some(c=>c[0]===x&&c[1]===-2)),note+' '+JSON.stringify(cells));
    let last=Infinity;
    for(let life=.6;life>0;life-=1/30){
      const now=chip({s,a,life}).length;
      assert.ok(now<=last,[note,life.toFixed(2),now,last].join(' '));
      last=now;
    }
    assert.equal(last,0,note);
  }
  assert.ok(forms.size>=14&&heights.size>=4,[forms.size,heights.size].join(' '));
});

test('the measures tell what is wrong: a stone, a gap in a line and an empty picture',()=>{
  const f=(w,h,cells)=>{const color=new Uint32Array(w*h);for(const [x,y,c] of cells)color[y*w+x]=c;return {w,h,ox:0,oy:-h,color,light:new Uint32Array(w*h)};},snow=0xffffffff,blue=0xffd88b3a;
  const stone=f(12,6,[[2,2,snow],[3,2,snow],[4,3,snow],[9,1,snow],[7,4,0x60ffffff]]);
  assert.deepEqual([white(stone),lump(stone),white(f(4,4,[])),lump(f(4,4,[]))],[4,3,0,0]);
  const none=f(30,6,[]),line=f(30,6,[4,6,8,10,13,17].map(x=>[x,5,blue])),wall=f(30,6,[4,6,8].flatMap(x=>[[x,5,blue],[x,4,blue]]));
  assert.deepEqual([dotted({whole:line,rest:none}),dotted({whole:wall,rest:none}),dotted({whole:line,rest:line})],[10,0,0]);
  // On the seed of the review the first drawing has a stone at the foot, and the new one has none.
  const [first,now]=['first','candidate'].map(form=>lump(iceDrawing('blizzard','smoke',53,form).read(9)));
  assert.ok(first>=25&&now<=3,[first,now].join(' '));
  assert.deepEqual(Object.keys(effects),['spikes','blizzard']);
});
