// The big cloud explosion and the storm play without leaving out pictures. Three things do
// that, and none of them may change what is seen: the cells of the cloud explosion are drawn
// in a quicker way, the editor does not draw the same picture of the storm twice, and the
// next few pictures are drawn before their time.
import test from 'node:test';
import assert from 'node:assert/strict';
import {Worker as NodeWorker} from 'node:worker_threads';
import {Painter} from '../upstream/src/core/painter.js';
import {createParts,createSplit,materialFrame,materialSources} from '../src/effects/material-parts/index.js';
import {editionStyle} from '../src/effects/material-parts/editions.js';
import {quick} from '../src/effects/material-parts/quick-painter.js';
import {createGuidedCue,compileGuidedDocument} from '../src/core/guided-authoring.js';
import {prepareRecipePreview} from '../src/core/skill-recipe.js';
import {createRenderClient} from '../src/core/worker-client.js';
import {createLayerDocument} from '../studio/easy/layer-model.js';
import {createAhead,MOST,LATE} from '../tools/approved-compare/ahead.js';
import {entries,createPair} from '../tools/approved-compare/catalog.js';

const bytes=a=>Buffer.from(a.buffer,a.byteOffset,a.byteLength);
const same=(a,b,said)=>assert.equal(Buffer.compare(bytes(a),bytes(b)),0,said);
const nuke='explosions/nuke',cells=['put','add','blendPx','each','shade'];
// A pass with operations of its own gets the painter's from before for all the others.
const slowly=own=>(view,name,t)=>{
  const done=own?.(view,name,t);
  for(const key of cells)if(!Object.hasOwn(view,key))view[key]=function(...args){return Painter.prototype[key].apply(this,args);};
  return done;
};

test('the cloud explosion is the same to the last bit in the quick way',()=>{
  for(const [seed,edition] of [[5,true],[5,false],[17,true],[104729,false]]){
    const own=edition?editionStyle(nuke,[{id:nuke+'#sim-smoke',edition:'base-surge'}],{seed}):undefined;
    const [fast,slow]=[createParts(nuke,{seed,...(own&&{stylePass:own})}),createParts(nuke,{seed,stylePass:slowly(own)})];
    let drawn=0;
    for(let n=0;n<270;n++){
      if(n)for(const fx of [fast,slow])fx.update(1/30);
      if(n>30&&n%9)continue;
      const [a,b]=[fast,slow].map(fx=>{const frame=materialFrame(nuke);fx.draw(frame);return frame;});
      for(const plane of ['color','light'])same(a[plane],b[plane],[seed,edition,'F'+n,plane].join(' '));
      drawn+=a.color.some(c=>c)|0;
    }
    assert.ok(drawn>40,String(drawn));
  }
});

test('its thirteen layers in one run are the ones each gets alone',()=>{
  const {parts}=materialSources.find(s=>s.id===nuke),seed=5;
  assert.equal(parts.length,13);
  const run=createSplit(nuke,{seed}),alone=new Map(parts.map(({key})=>[key,createParts(nuke,{seed,stylePass:slowly()},[key])]));
  for(let n=0;n<=62;n++){
    if(n){run.update(1/30);for(const fx of alone.values())fx.update(1/30);}
    if(![0,1,3,8,14,21,34,62].includes(n))continue;
    const layers=new Map(parts.map(({key})=>[key,{buffer:materialFrame(nuke)}]));
    assert.ok(run.draw(materialFrame(nuke),layers));
    for(const [key,fx] of alone){
      const frame=materialFrame(nuke);fx.draw(frame);
      for(const plane of ['color','light'])same(layers.get(key).buffer[plane],frame[plane],[key,'F'+n,plane].join(' '));
    }
  }
});

test('a painter that is turned, mirrored, moved by less than a cell or faded gets the same shapes',()=>{
  const draw=(p,by)=>{
    const tone=(d,a)=>d<.4?0xff3060c0:a>1?0:0xffe0b040,part=d=>1.1-d;
    by.disc.call(p,3.2,-4.1,17.3,tone,part);by.disc.call(p,-20,6,9,0xff884422,.4);by.disc.call(p,1,1,.3,0xff0000ff,.9);
    by.circle.call(p,12.5,8,11.2,tone,part);by.circle.call(p,-9,-14,6,0xffa0b0c0,.6);by.circle.call(p,4,4,.4,0xff00ff00);
    by.ring.call(p,0,0,24,3.5,tone,part);by.ring.call(p,-6,3,12,20,0xff112233);by.ring.call(p,2,2,9,0,tone);by.ring.call(p,2,2,-3,1,tone);
    by.glow.call(p,-3.3,2.7,21,0xff40a0ff,.8);by.glow.call(p,0,0,.5,0xffffffff,1);
    by.shade.call(p,-30,-22,31,24,(x,y,out)=>{out.k=.3*Math.abs(Math.sin(x*y));out.l=0xff2050a0;return (x+y)%7<2?0xff405060:0;});
  };
  const ways={upright:p=>p,turned:p=>p.place(p.tx,p.ty,false,.4),mirrored:p=>p.place(p.tx,p.ty,true),between:p=>p.place(p.tx+.37,p.ty-.21),faded:p=>{p.fade=.55;return p;},dim:p=>{p.lightK=.4;return p;}};
  for(const [name,place] of Object.entries(ways)){
    const [a,b]=[quick,Painter.prototype].map(by=>{
      const frame={w:61,h:47,ox:-30,oy:-24,color:new Uint32Array(61*47),light:new Uint32Array(61*47)};
      draw(place(new Painter(frame)),by);
      return frame;
    });
    assert.ok(a.color.some(c=>c)&&a.light.some(c=>c));
    for(const plane of ['color','light'])same(a[plane],b[plane],name+' '+plane);
  }
});

// The storm as the only layer of a file, as the editor has it.
const options={width:768,height:560,pass:'composite',background:'#101622',pickRegions:true};
function file(seed,change=()=>{}){
  const doc=createLayerDocument(),cue=createGuidedCue('pixelfx-weather-storm');
  Object.assign(cue,{phase:'impact',trigger:'contact',attachment:'snapshot',delay:0,duration:10});
  Object.assign(cue.options,{seed,edition:'return-stroke'});
  doc.seed=seed;doc.cues=[cue];
  change(cue,doc);
  const {recipe,scenario}=compileGuidedDocument(doc);
  return {recipe,scenario:scenario.id};
}
const fresh=({recipe,scenario},n,more)=>prepareRecipePreview(recipe)(scenario,n/30,{...options,...more});

test('the storm says that a picture stands for its whole 1/30 s only where it does',()=>{
  const ask=(change,times=[2.5,2.51])=>{
    const {recipe,scenario}=file(5,change),show=prepareRecipePreview(recipe);
    return times.map(t=>show(scenario,t,options).still).at(-1);
  };
  assert.equal(ask(),true);
  assert.equal(ask(cue=>{cue.delay=.1;}),true);
  // It begins in the middle of a picture, moves, or is the original, which has no number.
  assert.equal(ask(cue=>{cue.delay=.05;}),false);
  assert.equal(ask(cue=>{cue.motion=[{time:0,x:0,y:0,angle:0,scale:1,opacity:1,tint:'#ffffff',easing:'linear'},{time:1,x:40,y:0,angle:0,scale:1,opacity:1,tint:'#ffffff',easing:'linear'}];}),false);
  assert.equal(ask(cue=>{delete cue.options.edition;}),undefined);
  // Somebody's own text under the same name is not known to stand still.
  const {recipe,scenario}=file(5);
  recipe.assets[0].project.source+='\n';
  assert.equal(prepareRecipePreview(recipe)(scenario,2.5,options).still,undefined);
});

test('the pictures drawn early are those of a new preview, three at most and only while it plays on',()=>{
  const storm=file(5),show=prepareRecipePreview(storm.recipe),at=n=>show(storm.scenario,n/30,options);
  at(88);
  assert.equal(show.ahead(3),null,'a picture that stands still has no next one');
  at(89);
  const early=[show.ahead(3),show.ahead(3),show.ahead(3)];
  assert.deepEqual(early.map(e=>e.index),[90,91,92]);
  assert.equal(show.ahead(3),null);
  for(const {index,result} of early){
    const whole=fresh(storm,index);
    assert.equal(result.still,true);
    same(result.rgba,whole.rgba,'F'+index);
    assert.deepEqual(result.state,whole.state);
    assert.deepEqual({...result.stats,renderMs:0},{...whole.stats,renderMs:0});
  }
  show.passed(90/30);
  assert.equal(show.ahead(3).index,93);
  assert.equal(show.ahead(3),null);
  // A seek in either direction starts over, and so does another background.
  at(12);assert.equal(show.ahead(3),null);
  at(13);assert.equal(show.ahead(3).index,14);
  show(storm.scenario,14/30,{...options,background:'#e5e9f1'});assert.equal(show.ahead(3),null);
  // Nothing after the end.
  at(299);show(storm.scenario,299.5/30,options);assert.equal(show.ahead(3)?.index,300);assert.equal(show.ahead(3),null);
  // Every other preview has nothing to offer.
  const other=file(5,cue=>{delete cue.options.edition;}),play=prepareRecipePreview(other.recipe);
  for(const n of [10,11,12])play(other.scenario,n/30,options);
  assert.equal(play.ahead(3),null);
});

class Shim{
  constructor(url){
    const source=`import {parentPort} from 'node:worker_threads';globalThis.self={postMessage:(m,t)=>parentPort.postMessage(m,t)};await import(${JSON.stringify(url.href)});parentPort.on('message',data=>self.onmessage({data}));`;
    this.worker=new NodeWorker(new URL('data:text/javascript,'+encodeURIComponent(source)));
    this.sent=[];Shim.last=this;
    this.worker.on('message',data=>{if(data.ahead!==undefined)Shim.early.push(data.ahead);this.onmessage?.({data});});
  }
  postMessage(value){this.sent.push(value.type+(value.project?.recipe?' recipe':''));this.worker.postMessage(value);}
  terminate(){return this.worker.terminate();}
}
test('the client of the editor never shows a picture of an earlier file, place or background',{timeout:60000},async t=>{
  const before=globalThis.Worker;globalThis.Worker=Shim;Shim.early=[];
  const client=createRenderClient({timeoutMs:20000});
  t.after(()=>{client.dispose();if(before===undefined)delete globalThis.Worker;else globalThis.Worker=before;});
  const storm=file(5),other=file(6),wait=ms=>new Promise(r=>setTimeout(r,ms));
  const play=async(work,list,more={})=>{for(const n of list)same((await client.renderScenario(work.recipe,work.scenario,n/30,{...options,...more})).rgba,fresh(work,n,more).rgba,'F'+n);};
  await play(storm,[86,87]);
  while(Shim.early.length<3)await wait(20);
  const asked=()=>Shim.last.sent.filter(m=>m.startsWith('scenario')).length,count=asked();
  // These are there, whole and for every request within their 1/30 s.
  await play(storm,[88,88.4,88.9,89,90]);
  assert.equal(asked(),count);
  // Then another place, back again, another background and another file, in the middle of it.
  await play(storm,[20,21,22,90,91]);
  await play(storm,[92,93],{background:'#e5e9f1'});
  await play(other,[90,91,92]);
  await play(storm,[92,93,94]);
  // One picture that is asked for twice at once.
  const [a,b]=await Promise.all([95,95.5].map(n=>client.renderScenario(storm.recipe,storm.scenario,n/30,options)));
  same(a.rgba,b.rgba,'twice');
  // What the caller does with its pixels does no harm to the next one.
  a.rgba.fill(0);b.rgba.fill(0);
  await play(storm,[95.7]);
  client.cancel();
  await play(storm,[95,96]);
});

// The comparison room: what the worker would do is done here by hand.
function room(frames=300){
  const sent=[],log={now:0},worker={postMessage(m){('n' in m?sent:log.opened??=[]).push(m);},terminate(){log.ended=true;}};
  const ahead=createAhead(()=>worker,()=>log.now);
  const open=(id='return-stroke')=>ahead.open({id,seed:5,solo:false,background:'#101622',light:true,frames});
  const reply=(m=sent.shift())=>{worker.onmessage({data:{run:m.run,n:m.n,pair:{n:m.n,run:m.run}}});return m.n;};
  return {ahead,sent,log,worker,open,reply};
}
// The pictures that are there after picture `n` of `frames`.
const after=(n,frames=300)=>Array.from({length:MOST},(_,i)=>(n+1+i)%frames);
test('the room holds eight pictures at most and has never more than two on their way',()=>{
  const {ahead,sent,open,reply}=room();
  open();ahead.aim(80,0,true);
  let most=0;
  for(let i=0;i<20&&sent.length;i++){assert.ok(sent.length<=2);reply();most=Math.max(most,ahead.ready.length);}
  assert.equal(MOST,8);assert.equal(most,MOST);
  assert.deepEqual(ahead.ready,after(80));
  // Playing: one goes, one comes.
  for(let n=80;n<120;n++){
    assert.equal(ahead.next(n,1),1);
    assert.equal(ahead.take(n+1).n,n+1);
    ahead.aim(n+1);
    while(sent.length)reply();
    assert.equal(ahead.ready.length,MOST);
  }
});
test('the room draws by itself until the worker is two pictures ahead, and then in turn',()=>{
  const {ahead,sent,open,reply}=room();
  open();
  assert.equal(ahead.next(80,1),-1);
  ahead.aim(81);
  const first=sent[0].n;
  assert.ok(first>82,'the next one is drawn by the page');
  for(let n=81;n<first-1;n++){assert.equal(ahead.next(n,1),-1);ahead.aim(n+1);}
  reply();
  assert.equal(ahead.next(first-1,1),-1,'one is not enough');
  reply();
  assert.equal(ahead.next(first-1,1),1);
  assert.ok(ahead.leads);
});
test('a late picture is waited for and shown in turn, and one that is too late is left out',()=>{
  const {ahead,sent,log,open,reply}=room();
  open();ahead.aim(88,0,true);reply();reply();
  assert.equal(ahead.next(88,1),1);ahead.take(89);ahead.aim(89);
  assert.equal(ahead.next(89,1),1);ahead.take(90);ahead.aim(90);
  // The next takes long. Nothing is shown twice or skipped: it is waited for.
  assert.equal(ahead.next(90,1),0);
  assert.equal(ahead.next(90,2),0);
  reply();
  assert.equal(ahead.next(90,2),1);ahead.take(91);ahead.aim(91,1);
  reply();
  assert.equal(ahead.next(91,1),1);ahead.take(92);ahead.aim(92);
  // No answer at all: the page helps itself.
  assert.equal(ahead.next(92,1),0);
  log.now+=300;
  assert.equal(ahead.next(92,LATE+3),-1);
  // Far behind, what cannot come in time is not asked for any more.
  ahead.aim(95,LATE+4);
  assert.ok(sent.every(m=>m.n<95||m.n>=95+LATE+4));
});
test('nothing of what was on show before gets into the next comparison',()=>{
  const {ahead,sent,log,worker,open,reply}=room(270);
  open('base-surge');ahead.aim(3,0,true);
  const old=sent.splice(0);
  open('base-surge');
  for(const m of old)reply(m);
  assert.deepEqual(ahead.ready,[]);
  // A seek within the same one: what is still ahead stays, the rest goes.
  ahead.aim(10,0,true);while(sent.length)reply();
  assert.deepEqual(ahead.ready,after(10));
  ahead.aim(12,0,true);assert.deepEqual(ahead.ready,after(10).slice(2));
  ahead.aim(200,0,true);assert.deepEqual(ahead.ready,[]);
  while(sent.length)reply();
  assert.deepEqual(ahead.ready,after(200));
  // Around the end.
  ahead.aim(268,0,true);while(sent.length)reply();
  assert.deepEqual(ahead.ready,after(268,270));
  assert.equal(ahead.next(268,1),1);assert.equal(ahead.next(269,1),1);
  // Closed, wrong and without a worker.
  ahead.open(null);assert.deepEqual(ahead.ready,[]);assert.equal(ahead.next(5,1),-1);assert.equal(log.opened.at(-1).job,null);
  open();ahead.aim(0,0,true);worker.onmessage({data:{run:log.opened.at(-1).run,n:1,error:'broken'}});assert.equal(ahead.next(0,1),-1);
  const none=createAhead(()=>{throw Error('no worker');});
  none.open({id:'base-surge',seed:5,frames:270});none.aim(0,0,true);assert.equal(none.next(0,1),-1);
});

test('a picture of the room is the same after a jump, in turn and from another start',()=>{
  // The page and its worker each run the effect from a place of their own.
  for(const [id,list] of [['return-stroke',[88,90,91,99,100]],['base-surge',[4,9,21,90,99]]]){
    const entry=entries.find(e=>e.id===id),steady=createPair(entry,5),known=new Map();
    for(let n=list[0]-2;n<=list.at(-1);n++){const {sides}=steady(n);if(list.includes(n))known.set(n,sides);}
    const jumpy=createPair(entry,5);
    for(const n of [...list].reverse())jumpy(n).sides.forEach((side,i)=>same(side.pixels,known.get(n)[i].pixels,[id,'F'+n,i].join(' ')));
  }
});
