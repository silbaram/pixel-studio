// The five new drawings of the magic, measured beside their originals in the whole effect, with the
// light and without, before both backgrounds: what can be told of the layer, how much of it is solid
// white, and whether a frame is empty. One mean that is high enough proves little, so the single
// frames have a floor as well, and what each drawing is about is looked at in itself: that a still
// says which way it goes, by a head in front and a tail behind it.
// tools/magic-batch-1/report.mjs prints the same measures.
import test from 'node:test';
import assert from 'node:assert/strict';
import {createFloorSurge,createGatheredStrands,createOrbitTrails,createPointedBolt,createTornPulse} from '../src/effects/material-parts/magic-forms.js';
import {around,counts,effects,magicDrawing,told} from '../tools/magic-batch-1/drawings.js';

const two=['original','candidate'],mean=(rows,k,key)=>rows.reduce((n,r)=>n+r.of[k][key],0)/rows.length;
function measure(name,step=2){
  const {spans:[[from,to]]}=effects[name],rows=[];
  for(const seed of [4,5,17,53]){
    const made=two.map(form=>[magicDrawing(name,'smoke',seed,form),around(name,seed,form)]);
    for(let n=from;n<=to;n+=step)rows.push({seed,n,said:name+' s'+seed+' F'+n,of:made.map(([alone,whole])=>({...counts(alone.read(n)),...told(whole(n))}))});
  }
  return rows.filter(r=>r.of[0].cells);
}
// `rules`: [key, share of the original in the mean, share of it that no frame falls below].
function floors(name,rules,white){
  const rows=measure(name);
  for(const {said,of:[was,now]} of rows){
    assert.ok(now.cells&&now.white<=white,[said,now.cells,now.white].join(' '));
    for(const [key,,least] of rules)if(was[key]>=30)assert.ok(now[key]>=was[key]*least,[said,key,was[key],now[key]].join(' '));
  }
  for(const [key,share] of rules)assert.ok(mean(rows,1,key)>=mean(rows,0,key)*share,[name,key,mean(rows,0,key),mean(rows,1,key)].join(' '));
  return rows;
}
test('the strands are told in every frame as well as the rings in the dark, and far better in the mean',()=>{
  floors('strands',[['dark',1.8,1],['darkOff',1.8,1],['bright',2,.7],['brightOff',2,.7]],80);
});
test('the orbits are told better in every frame, on both grounds',()=>{
  const rows=floors('orbits',[['dark',1.5,1.2],['darkOff',1.7,1.2],['bright',1.5,1.2],['brightOff',1.6,1.2]],60);
  // Not by more cells: the trails are about as many as the dotted ellipses were.
  assert.ok(mean(rows,1,'cells')<mean(rows,0,'cells')*1.25);
});
test('the bolts are told better on a bright ground, and no worse in their own light in the dark',()=>{
  floors('bolt',[['dark',1,.97],['darkOff',1.6,1.1],['bright',1.5,1],['brightOff',1.7,1.1]],140);
});
test('the pulse is told far better on both grounds with less solid white',()=>{
  const rows=floors('pulse',[['dark',1.8,1],['darkOff',1.8,1],['bright',6,1],['brightOff',5,1]],420);
  assert.ok(mean(rows,1,'white')<mean(rows,0,'white')*.7);
});
test('the wave on the floor is told far better on both grounds with less solid white',()=>{
  const rows=floors('surge',[['dark',1.7,1],['darkOff',1.7,1],['bright',3.5,1],['brightOff',3.5,1]],700);
  assert.ok(mean(rows,1,'white')<mean(rows,0,'white')*.6);
});

// The drawings by themselves, in steps instead of colours.
const C=['c0','c1','c2','c3','c4','c5','c6','c7'],white='white',warm={c2:0,c3:1,c4:2,c5:3,c6:4,white:5};
const draw=(make,...rest)=>{
  const px=new Map(),glows=[];
  assert.equal(make({px:(x,y,c)=>px.set(Math.floor(x)+','+Math.floor(y),c),glow:(...g)=>glows.push(g)},C,white,...rest),true);
  return {cells:[...px].map(([k,c])=>{const [x,y]=k.split(',').map(Number);return {x:x+.5,y:y+.5,c};}),glows};
};
const avg=(list,of)=>list.reduce((n,v)=>n+of(v),0)/list.length;

test('what winds in has its bright heads nearer to the hand than its tails, and is tight round it when it lands',()=>{
  const make=createGatheredStrands(),r=6,ring=q=>r+1.5+22*(1-q*q);
  for(let k=0;k<4;k++){
    // High above the floor, so none of it is cut.
    const at=q=>draw(make,0,-90,ring(q),1,0,q,k).cells,far=v=>Math.hypot(v.x,v.y+90);
    for(const q of [.4,.6,.8]){
      const cells=at(q),bright=cells.filter(v=>warm[v.c]>=4),dim=cells.filter(v=>warm[v.c]<=2);
      assert.ok(bright.length&&dim.length&&avg(bright,far)<avg(dim,far)-2,[k,q,avg(bright,far),avg(dim,far)].join(' '));
      // It never goes in further than the ring does, nor out further than where that starts.
      assert.ok(Math.min(...cells.map(far))>=ring(q)-1.5&&Math.max(...cells.map(far))<=r+27.5,[k,q].join(' '));
    }
    assert.ok(avg(at(.95).filter(v=>warm[v.c]>=4),far)<r+7&&avg(at(.05),far)>r+20);
  }
  // On the floor nothing of it is below the ground.
  for(let q=0;q<1;q+=.1)assert.ok(draw(make,15,-22,ring(q),1,0,q,1).cells.every(v=>v.y<=0));
});

test('each orbit trails behind the way it turns, thick in front and one dim row behind',()=>{
  const make=createOrbitTrails(),flat={cx:0,cy:0};
  for(const R of [{r:31,sy:.24,rot:0,beads:3,turn:2,c:0},{r:27,sy:.3,rot:0,beads:2,turn:-3,c:1}])for(let i=0;i<40;i++){
    const ph=i/40,[front,back]=[true,false].map(near=>draw(make,{ph,...flat},R,near)),beads=front.glows.length+back.glows.length;
    assert.equal(beads,R.beads,String(i));
    assert.ok(back.cells.every(v=>v.c!==white&&v.c!=='c2'));
    // The dark edge is there in front alone, and one ring has more cells in front than behind for the same share of it.
    if(front.glows.length===R.beads-1&&front.cells.length>30)assert.ok(front.cells.some(v=>v.c==='c2'),String(i));
  }
  // One bead alone, coming round the front: what is bright lies ahead of what is dim, whichever way it turns.
  for(const turn of [1,-1]){
    const {cells}=draw(make,{ph:turn<0?.75:.25,...flat},{r:31,sy:.24,rot:0,beads:1,turn,c:0},true),ahead=v=>-turn*v.x,lit=cells.filter(v=>warm[v.c]>=4),dim=cells.filter(v=>v.c==='c4'||v.c==='c5');
    assert.ok(lit.length>4&&dim.length>4&&avg(lit,ahead)>avg(dim,ahead)+4,[turn,avg(lit,ahead),avg(dim,ahead)].join(' '));
  }
});

test('a bolt is pointed where it flies, whichever way that is, and keeps the light of the original',()=>{
  const make=createPointedBolt();
  for(let i=0;i<24;i++){
    const a=i/24*Math.PI*2,ux=Math.cos(a),uy=Math.sin(a),{cells,glows}=draw(make,{x:0,y:0,vx:ux*300,vy:uy*300,tw:i},.1),along=v=>v.x*ux+v.y*uy,side=v=>Math.abs(v.y*ux-v.x*uy);
    const lit=cells.filter(v=>v.c===white),tip=cells.filter(v=>along(v)>5),middle=cells.filter(v=>Math.abs(along(v)-1)<1);
    assert.ok(lit.length>15&&tip.length&&Math.max(...tip.map(side))<Math.max(...middle.map(side)),String(i));
    // It reaches further back than ahead, and all that winds is behind the point.
    assert.ok(Math.max(...cells.map(along))<9.5&&Math.min(...cells.map(along))<-6.5&&avg(cells.filter(v=>v.c==='c4'||v.c==='c5'),along)<avg(lit,along),String(i));
    assert.deepEqual(glows.map(g=>g.slice(2)),[[24,'c5',.6],[7,white,.4]]);
  }
});

test('a pulse has its brightest row in front, is not the same all round, and tears into less as it cools',()=>{
  const make=createTornPulse(),at=(heat,inward=false)=>draw(make,0,-200,50,4,heat,1,inward,1e3).cells,far=v=>Math.hypot(v.x,v.y+200),sector=v=>Math.floor((Math.atan2(v.y+200,v.x)/(Math.PI*2)+1)*24)%24;
  let before=Infinity;
  for(const heat of [.1,.3,.5,.7,.9]){
    const cells=at(heat),top=Math.max(...cells.map(v=>warm[v.c])),front=cells.filter(v=>warm[v.c]===top),rest=cells.filter(v=>warm[v.c]<top-1),held=Array.from({length:24},(_,i)=>cells.filter(v=>sector(v)===i).length);
    assert.ok(!rest.length||avg(front,far)>avg(rest,far)+.5,String(heat));
    assert.ok(Math.max(...held)>Math.min(...held)*1.8,[heat,...held].join(' '));
    const open=held.filter(n=>n>3).length;
    assert.ok(open<=before&&open>=5,[heat,open].join(' '));before=open;
  }
  assert.ok(before<=16);
  // The one that closes has it on the inside.
  const cells=at(.1,true),front=cells.filter(v=>v.c===white),rest=cells.filter(v=>warm[v.c]<=2);
  assert.ok(front.length&&rest.length&&avg(front,far)<avg(rest,far));
  // It ends at the floor.
  assert.ok(draw(make,0,-28,66,2,.6,1,false,1).cells.every(v=>v.y<1));
});

test('the crests of the wave on the floor all lean to one side, are low, and none is left in the end',()=>{
  const make=createFloorSurge();
  for(const late of [false,true]){
    const near=draw(make,60,.3,6,.15,false,late).cells,back=draw(make,60,.3,6,.15,true,late).cells;
    assert.ok(near.every(v=>v.y>-9)&&back.every(v=>v.y<1),String(late));
    // Up along a crest, then down at once: the steps up from column to column are small and many, those down large and few.
    const tall=new Map();for(const {x,y} of near){const own=tall.get(x)??[];own.push(y);tall.set(x,own);}
    const row=[...tall].sort(([a],[b])=>a-b).map(([,ys])=>ys.length),up=[],down=[];
    row.forEach((n,i)=>{if(i&&n!==row[i-1])(n>row[i-1]?up:down).push(Math.abs(n-row[i-1]));});
    assert.ok(Math.abs(Math.max(...up)-Math.max(...down))>=1,[late,Math.max(...up),Math.max(...down)].join(' '));
  }
  const sizes=[.1,.3,.5,.7,.9].map(q=>[true,false].reduce((n,far)=>n+draw(make,60,.3,6,q,far,false).cells.length,0));
  assert.ok(sizes.every((n,i)=>!i||n<sizes[i-1])&&sizes[4]<sizes[0]*.35,sizes.join(' '));
});
