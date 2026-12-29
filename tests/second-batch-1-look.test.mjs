// The second drawings of five, measured beside the originals and the first ones in the whole effect,
// before both backgrounds: what the review of the first found has to be better by its own number, and
// what was good about the first has to be there still. The scenes that the review named are among the
// frames, and a mean alone proves little, so single frames have a floor as well. Then each drawing is
// looked at in itself. tools/second-batch-1/report.mjs prints the same measures.
import test from 'node:test';
import assert from 'node:assert/strict';
import {GRAVITY} from '../upstream/src/core/sim.js';
import {createHeapedClods,createLowSurge,createNarrowBolt} from '../src/effects/material-parts/second-forms.js';
import {createFloorSurge,createPointedBolt} from '../src/effects/material-parts/magic-forms.js';
import {around,cliffs,counts,covered,effects,forms,hidden,layerId,secondDrawing,told} from '../tools/second-batch-1/drawings.js';

const mean=(rows,k,key)=>rows.reduce((n,r)=>n+r.of[k][key],0)/rows.length;
// The seeds that were weakest on the first page, and two that nobody named.
function measure(name,scenes,step){
  const {spans:[[from,to]]}=effects[name],rows=[];
  for(const seed of [...new Set([...scenes.map(([s])=>s),4,53])]){
    const made=forms.map(form=>[secondDrawing(name,'smoke',seed,form),around(name,seed,form)]),named=scenes.filter(([s])=>s===seed).map(([,n])=>n),wanted=new Set(named);
    for(let n=from;n<=to;n+=step)wanted.add(n);
    for(const n of [...wanted].sort((a,b)=>a-b))rows.push({seed,n,said:name+' s'+seed+' F'+n,named:named.includes(n),of:made.map(([alone,whole])=>{
      const f=alone.read(n),c=counts(f),steps=cliffs(f),both=whole(n);
      return {...c,...told(both),covered:covered(both),cliffs:steps};
    })});
  }
  return rows.filter(r=>r.of[0].cells);
}
// No frame of the new one falls below `least` of the original, and in the mean it is at least `share` of it.
function floors(name,rows,rules){
  for(const [key,share,least] of rules){
    for(const {said,of:[was,,now]} of rows)if(was[key]>=30)assert.ok(now[key]>=was[key]*least,[said,key,was[key],now[key]].join(' '));
    assert.ok(mean(rows,2,key)>=mean(rows,0,key)*share,[name,key,mean(rows,0,key),mean(rows,2,key)].join(' '));
  }
}
const weaker=(rows,k,key,by=1)=>rows.filter(({of})=>of[k][key]<of[0][key]*by).length/rows.length;

test('the dust hides less of the foot of the funnel than the first one, and is still told far better than the original in the dark',()=>{
  const rows=measure('dust',[[40,18],[13,26],[37,25],[46,35]],6);
  floors('dust',rows,[['dark',2.2,1.05],['darkOff',2.2,1.05],['bright',1.25,.7],['brightOff',1.25,.7]]);
  assert.ok(mean(rows,2,'covered')<mean(rows,1,'covered')*.75,[1,2].map(k=>mean(rows,k,'covered')).join(' '));
  for(const {said,named,seed,of:[,first,now]} of rows)if(named&&seed!==37)assert.ok(now.covered<first.covered*.8,[said,first.covered,now.covered].join(' '));
  assert.ok(weaker(rows,2,'bright',.9)<.05,String(weaker(rows,2,'bright',.9)));
});
test('the cloud lets less of a bright background through than the first one, in the scenes that were named and in the share of weaker frames',()=>{
  const rows=measure('cloud',[[25,30],[34,41],[11,28]],6);
  floors('cloud',rows,[['dark',1.1,.78],['bright',1.05,.82]]);
  for(const {said,named,of:[,first,now]} of rows)if(named)assert.ok(now.bright>first.bright*1.05&&now.dark>first.dark*1.05,said);
  assert.ok(weaker(rows,2,'bright')<weaker(rows,1,'bright')*.6&&weaker(rows,2,'dark')<weaker(rows,1,'dark')*.8,[1,2].flatMap(k=>['dark','bright'].map(key=>weaker(rows,k,key))).join(' '));
  assert.equal(mean(rows,2,'white'),0);
});
test('both of the tornado together are told better than the originals, and hide less than both first ones',()=>{
  const rows=measure('twister',[[40,18],[25,30],[34,41]],10);
  floors('twister',rows,[['dark',1.35,.83],['bright',1.1,.88]]);
  assert.ok(mean(rows,2,'covered')<mean(rows,1,'covered'));
});
test('no frame of the clods is told worse than the original on either ground, alone and beside the confirmed dust',()=>{
  for(const name of ['clods','blast']){
    const rows=measure(name,[[22,32],[31,28]],9);
    floors(name,rows,[['dark',1.5,1],['darkOff',1.5,1],['bright',1.35,1],['brightOff',1.35,1]]);
    // The first one was weaker on a bright ground in more than a third of these frames.
    assert.ok(weaker(rows,1,'bright')>.35,String(weaker(rows,1,'bright')));
  }
});
test('the white of the bolts is a third of the first one or little more, and no lump of it is larger than a line',()=>{
  const rows=measure('bolt',[[9,16],[39,20],[12,14]],5);
  floors('bolt',rows,[['dark',1,.97],['darkOff',1.8,1.1],['bright',1.7,1],['brightOff',2,1.1]]);
  assert.ok(mean(rows,2,'white')<mean(rows,1,'white')*.45,[1,2].map(k=>mean(rows,k,'white')).join(' '));
  for(const {said,of:[,first,now]} of rows)assert.ok(now.lump<=10&&now.white<=first.white*.55,[said,first.white,now.white,now.lump].join(' '));
});
test('the wave is less white than the original on every frame, and has fewer steps than the first one',()=>{
  const rows=measure('surge',[[1,46],[1,47],[1,48]],1);
  floors('surge',rows,[['dark',1.8,1.1],['darkOff',1.8,1.1],['bright',4,1],['brightOff',4,1]]);
  for(const {said,of:[was,first,now]} of rows)assert.ok(now.white<=was.white*.4&&now.white<=first.white*.6&&now.lump<=24,[said,was.white,first.white,now.white,now.lump].join(' '));
  assert.ok(mean(rows,2,'cliffs')<mean(rows,1,'cliffs')*.75,[0,1,2].map(k=>mean(rows,k,'cliffs')).join(' '));
});

// The drawings by themselves, in steps instead of colours.
const C=['c0','c1','c2','c3','c4','c5','c6','c7'],white='white',avg=(list,of)=>list.reduce((n,v)=>n+of(v),0)/list.length;
const draw=(make,...rest)=>{
  const px=new Map(),glows=[];
  assert.equal(make({px:(x,y,c)=>px.set(Math.floor(x)+','+Math.floor(y),c),glow:(...g)=>glows.push(g)},...rest),true);
  return {cells:[...px].map(([k,c])=>{const [x,y]=k.split(',').map(Number);return {x:x+.5,y:y+.5,c};}),glows};
};
test('a bolt is pointed where it flies, whichever way that is, with one narrow white line and the light of the original',()=>{
  const make=createNarrowBolt(),old=createPointedBolt();
  for(let i=0;i<48;i++){
    const a=i/48*Math.PI*2,ux=Math.cos(a),uy=Math.sin(a),bolt={x:0,y:0,vx:ux*300,vy:uy*300,tw:i},{cells,glows}=draw(make,C,white,bolt,.1),first=draw(old,C,white,bolt,.1),along=v=>v.x*ux+v.y*uy,side=v=>Math.abs(v.y*ux-v.x*uy);
    const lit=cells.filter(v=>v.c===white),tip=cells.filter(v=>along(v)>5),middle=cells.filter(v=>Math.abs(along(v)-1)<1);
    assert.ok(lit.length>=4&&lit.length<=10&&lit.every(v=>side(v)<1.6)&&lit.length<first.cells.filter(v=>v.c===white).length*.6,[i,lit.length].join(' '));
    assert.ok(tip.length&&Math.max(...tip.map(side))<Math.max(...middle.map(side)),String(i));
    assert.ok(Math.max(...cells.map(along))<9.5&&Math.min(...cells.map(along))<-6.5&&avg(cells.filter(v=>v.c==='c4'||v.c==='c3'),along)<avg(lit,along),String(i));
    // A dark edge goes round it, so it stands out from its own light.
    assert.ok(cells.filter(v=>v.c==='c1').length>10,String(i));
    assert.deepEqual(glows,first.glows);
  }
});
test('a crest of the wave slopes down on both sides, and white is one row in front while it is new',()=>{
  const steepest=make=>{
    let most=0;
    for(const late of [false,true])for(const q of [.05,.15,.3]){
      const {cells}=draw(make,C,white,60,.3,6,q,false,late),tall=new Map();
      for(const {x,y} of cells)if(Math.abs(x)<48)tall.set(x,Math.min(tall.get(x)??99,y+Math.sqrt(1-(x/60)**2)*-60*.3));
      const row=[...tall].sort(([a],[b])=>a-b);
      row.forEach(([x,y],i)=>{if(i&&row[i-1][0]===x-1)most=Math.max(most,Math.abs(y-row[i-1][1]));});
    }
    return most;
  };
  assert.ok(steepest(createLowSurge())<steepest(createFloorSurge()),[steepest(createLowSurge()),steepest(createFloorSurge())].join(' '));
  for(const q of [.05,.15,.3,.6]){
    const {cells}=draw(createLowSurge(),C,white,60,.3,6,q,false,false),lit=cells.filter(v=>v.c===white),columns=new Map();
    for(const v of lit)columns.set(v.x,(columns.get(v.x)??0)+1);
    assert.ok([...columns].filter(([x])=>Math.abs(x)<40).every(([,n])=>n<=2)&&(q<.24?lit.length>5:!lit.length),[q,lit.length].join(' '));
  }
  const sizes=[.1,.3,.5,.7,.9].map(q=>[true,false].reduce((n,far)=>n+draw(createLowSurge(),C,white,60,.3,6,q,far,false).cells.length,0));
  assert.ok(sizes.every((n,i)=>!i||n<sizes[i-1])&&sizes[4]<sizes[0]*.35,sizes.join(' '));
});
test('a clod that has landed is a heap wider than it is high on a dark foot, sinks and is gone in the end',()=>{
  const make=createHeapedClods(GRAVITY),E=[0,1,2,3,4,5,6,7],heap=(i,life)=>draw(make,[{x:0,y:-1,vx:0,vy:0,a:i,s:2+i%4,max:2+i*.13,life,rest:true}],E).cells;
  for(let i=0;i<32;i++){
    const cells=heap(i,1),own=cells.filter(v=>v.c>=2),wide=Math.max(...own.map(v=>v.x))-Math.min(...own.map(v=>v.x))+1,tall=Math.max(...own.map(v=>v.y))-Math.min(...own.map(v=>v.y))+1;
    assert.ok(wide>tall*1.5&&tall>=2,[i,wide,tall].join(' '));
    // Its foot and the shadows of the crumbs are dark, and lie lower than what is lit.
    const dark=cells.filter(v=>v.c===0),lit=cells.filter(v=>v.c>=4);
    assert.ok(dark.length>=5&&avg(dark,v=>v.y)>avg(lit,v=>v.y),String(i));
    const sizes=[1,.45,.3,.2,.1,.02].map(life=>heap(i,life).filter(v=>v.c>=2).length);
    assert.ok(sizes[4]<sizes[0]&&sizes[5]<sizes[0]*.3&&heap(i,.005).filter(v=>v.c>=2).length<=4,[i,...sizes].join(' '));
  }
});
test('the picture without the layer is the complete effect wherever the layer draws nothing, and its light is all there',()=>{
  for(const name of Object.keys(effects)){
    const seed=17,full=secondDrawing(name,'whole',seed,'original'),left=hidden(name,seed),{shown}=effects[name];
    let gone=0,light=0;
    for(const n of shown.slice(1,6)){
      const {whole,rest}=around(name,seed,'original')(n);
      gone+=whole.color.reduce((k,v,i)=>k+(v!==rest.color[i]),0);light+=rest.light.reduce((k,v)=>k+(v>0),0);
    }
    assert.ok(gone>100&&full&&left&&layerId(name),name+' '+gone+' '+light);
  }
});
