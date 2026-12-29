// Many layers in one work: each frame is the one of before, layers of one effect
// share its simulation, and nothing old is shown after a change. The fixture holds
// what the code drew that worked out every layer on its own.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Worker} from 'node:worker_threads';
import {Particles} from '../upstream/src/core/sim.js';
import {backs,framesOf,layer,player,print,prints,works} from './many-layers.mjs';

const before=JSON.parse(readFileSync(new URL('fixtures/many-layers.json',import.meta.url)));
const {haze}=works;
// How often the simulation went on and how often it was drawn meanwhile.
function counted(run){
  const {update,draw}=Particles.prototype,count={update:0,draw:0};
  for(const name of ['update','draw'])Particles.prototype[name]=function(...args){count[name]++;return (name==='update'?update:draw).apply(this,args);};
  try{run();}finally{Object.assign(Particles.prototype,{update,draw});}
  return count;
}
// What a frame looks like to code that has not drawn anything before.
function untouched(asks){
  const code=`const {parentPort,workerData}=require('node:worker_threads');
    import(workerData.url).then(({player,print})=>parentPort.postMessage(workerData.asks.map(([doc,n,options])=>print(player(doc).draw(n,options)))));`;
  return Promise.all(asks.map(ask=>new Promise((done,failed)=>{
    new Worker(code,{eval:true,workerData:{url:new URL('many-layers.mjs',import.meta.url).href,asks:[ask]}}).on('message',([v])=>done(v)).on('error',failed);
  })));
}

test('works of many layers draw what they drew',()=>{
  assert.deepEqual(Object.keys(works),Object.keys(before));
  for(const name of Object.keys(works))assert.deepEqual(prints(name),before[name],name);
});

// The lights of the thunderclap have a larger frame than the rest, and dither from
// another corner. So its fifteen layers are two runs.
test('fifteen layers play from two runs of the effect, and the same frame is not drawn again',()=>{
  const {draw,length}=player(haze());
  draw(length-1);
  const once=counted(()=>{for(let n=0;n<length;n++)draw(n);});
  const single=haze();
  single.cues=[layer(single,'sim-smoke')];
  const one=player(single);
  one.draw(length-1);
  const alone=counted(()=>{for(let n=0;n<length;n++)one.draw(n);});
  assert.ok(alone.update>50);
  assert.equal(once.update,2*alone.update);
  draw(20);
  const again=counted(()=>{for(let i=0;i<3;i++)draw(20);});
  assert.deepEqual(again,{update:0,draw:0});
  // The next one goes on from there.
  const next=counted(()=>draw(21));
  assert.ok(next.update>0&&next.update<=once.update/(length-1)+1,JSON.stringify([next,once]));
});

test('no change leaves an old picture behind: settings, seeks, order, another work and back',async()=>{
  // The same worker serves every edit, so what it keeps must not get in the way.
  const edits=[
    ['nothing',()=>{}],
    ['edition',doc=>{delete layer(doc,'sim-smoke').options.edition;}],
    ['seed of one',doc=>{layer(doc,'sim-grit').options.seed=18;}],
    ['seed of all',doc=>{for(const cue of doc.cues)cue.options.seed=18;}],
    ['colour',doc=>{layer(doc,'sim-grit').options.color='#80c0ff';}],
    ['opacity',doc=>{layer(doc,'sim-grit').options.opacity=.5;}],
    ['speed',doc=>{layer(doc,'sim-spark').options.speed=.5;}],
    ['timing',doc=>{layer(doc,'sim-smoke').options.timing='active';}],
    ['delay',doc=>{layer(doc,'sim-smoke').delay=.2;}],
    ['place',doc=>{layer(doc,'sim-smoke').offsetX=7;}],
    ['order',doc=>{doc.cues.reverse();}],
    ['removed',doc=>{doc.cues.splice(doc.cues.indexOf(layer(doc,'sim-smoke')),1);}],
    ['twice',doc=>{doc.cues.push({...structuredClone(layer(doc,'sim-smoke')),id:'more',offsetX:20});}],
    ['another effect',(doc,all)=>{doc.cues=all.boulder().cues;}],
    ['back again',()=>{}]
  ].map(([name,change])=>{const doc=haze();change(doc,works);return [name,doc];});
  const expected=await untouched(edits.map(([,doc])=>[doc,20,{background:backs[1]}]));
  // Each edit differs from the first, so an old picture would be seen.
  edits.slice(1,-1).forEach(([name],i)=>assert.notEqual(expected[i+1],expected[0],name));
  assert.equal(expected.at(-1),expected[0]);
  const first=player(haze());
  first.draw(20,{background:backs[1]});
  edits.forEach(([name,doc],i)=>{
    // While it plays, after a jump forward, and after one back.
    for(const from of [19,3,50]){
      const {draw}=player(doc);
      first.draw(from);
      if(from<draw.length)draw(from);
      draw(from);
      assert.equal(print(draw(20,{background:backs[1]})),expected[i],name+' from '+from);
    }
    assert.equal(print(first.draw(20,{background:backs[1]})),expected[0],name+', the work from before');
  });
});

test('a frame asked for again is the same with another background, plane or size, and is nobody else’s',()=>{
  const {draw}=player(haze()),fresh=(n,options)=>print(player(haze()).draw(n,options));
  const asks=[{},{background:backs[1]},{background:null},{pass:'color'},{pass:'light'},{width:512,height:320},{pickRegions:false},{}];
  for(const options of asks)assert.equal(print(draw(13,options)),fresh(13,options),JSON.stringify(options));
  // The editor takes the picture over, so writing in one must not reach the next.
  const mine=draw(13);
  mine.rgba.fill(7);
  mine.stats.regions[0].x=-1;
  assert.equal(print(draw(13)),fresh(13));
  const {frame}=draw(13,{planesOnly:true,includeFrame:true});
  frame.color.fill(0xffffffff);
  assert.equal(print(draw(13)),fresh(13));
});

test('a layer that moves, fades or changes colour does so between two pictures as well',()=>{
  const key=(time,change={})=>({time,x:0,y:0,angle:0,scale:1,opacity:1,tint:'#ffffff',easing:'linear',...change});
  for(const change of [{x:90},{angle:80},{scale:2},{opacity:0},{tint:'#40ff40'}]){
    const doc=haze();
    layer(doc,'sim-smoke').motion=[key(0),key(1,change)];
    const {draw}=player(doc),seen=[13,13.4,13.8].map(n=>print(draw(n)));
    // The material itself has one picture for all three.
    assert.equal(new Set(seen).size,3,JSON.stringify(change));
    assert.deepEqual(seen,[13,13.4,13.8].map(n=>print(player(doc).draw(n))));
  }
});

test('each of the fifteen layers is still a layer of its own',()=>{
  const doc=haze(),plain=player(doc);
  for(let i=0;i<doc.cues.length;i++){
    const less=structuredClone(doc),[gone]=less.cues.splice(i,1),alone={...structuredClone(doc),cues:[gone]};
    const only=player(alone),rest=player(less);
    // The picture of a layer beside the others is the one it has alone.
    const seen=framesOf(plain.length).filter(n=>only.draw(n).stats.regions.some(r=>!r.empty));
    assert.ok(seen.length,gone.effect);
    const [n]=seen,region=({instance,...r})=>JSON.stringify(r);
    assert.equal(region(plain.draw(n).stats.regions.find(r=>r.id===gone.id)),region(only.draw(n).stats.regions[0]),gone.effect);
    assert.notEqual(print(rest.draw(n)),print(plain.draw(n)),gone.effect);
  }
});
