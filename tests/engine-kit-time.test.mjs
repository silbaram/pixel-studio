// The web and the Godot example compare a clock with the same exported times. Godot's JSON
// reader can miss the last binary digit of a decimal, so main.gd rounds each time to the
// unit engine-kit.js writes. Godot itself is checked by qa/check-godot.mjs.
import test from 'node:test';
import assert from 'node:assert/strict';
import {createDefaultGuidedDocument} from '../src/core/guided-authoring.js';
import {buildEngineKit} from '../studio/export/engine-kit.js';
import {readEditableArchive} from '../studio/export/editable-source.js';
import {addEffect} from '../studio/easy/easy-model.js';

// String::to_float of Godot 4.5.1, which JSON.parse_string uses. It gave the engine's
// own result for 50,403 numbers.
function godotNumber(text){
  const [,digits,power=0]=text.match(/^([\d.]+)(?:e([+-]\d+))?$/);
  const point=digits.includes('.')?digits.indexOf('.'):digits.length,kept=digits.replace('.','').slice(0,18);
  const exponent=point-kept.length+Number(power),value=1e9*Number(kept.slice(0,-9))+Number(kept.slice(-9));
  let scale=1;
  for(let left=Math.abs(exponent),p=10;left;left>>=1,p*=p)if(left&1)scale*=p;
  return exponent<0?value/scale:value*scale;
}
const godot=value=>godotNumber(JSON.stringify(value));
function readKit(text){
  const gd=text.match(/return roundf\(seconds \* (\d+)\.0\) \/ (\d+)\.0/);
  assert.ok(gd&&gd[1]===gd[2],'main.gd rounds to one unit');
  return value=>Math.round(value*gd[1])/gd[1];
}

test('main.gd restores every time the web reads',async()=>{
  const {document}=addEffect(createDefaultGuidedDocument(),'pixelfx-explosions-dirt-explosion','impact');
  document.cues.at(-1).delay=.05;
  Object.assign(document.cues.find(cue=>cue.attachment==='follow'),{untilEnd:true,cycle:.7});
  const kit=await buildEngineKit(document),bytes=new Uint8Array(await kit.arrayBuffer());
  const file=async name=>(await readEditableArchive(new Blob([bytes]),{suffixes:[name]})).text;
  const restore=readKit(await file('main.gd')),json=await file('events.json'),data=JSON.parse(json);
  assert.ok((await file('game.js')).includes(json),'the web example plays the same numbers');
  const times=[...data.layers.flatMap(l=>[l.delay,l.duration,...l.frames.map(f=>f.end)]),...data.runs.flat().map(e=>e.at)];
  assert.ok(times.length>100&&data.layers.some(l=>l.loop)&&data.layers.at(-1).delay===.05);
  for(const time of times)assert.equal(restore(godot(time)),time);

  // What each engine shows at every update of a 60 Hz host.
  const shown=read=>data.layers.map(({delay,duration,frames,loop})=>{
    const rows=[];
    for(let tick=1,clock=1/60;tick<=300;tick++,clock+=1/60){
      const age=clock-read(delay),length=read(duration);
      rows.push(age<0||age>=length&&!loop?-1:frames.findIndex(f=>age%length<read(f.end)));
    }
    return rows;
  });
  assert.deepEqual(shown(time=>restore(godot(time))),shown(time=>time));
  // The numbers as Godot reads them change a picture one update early.
  assert.notDeepEqual(shown(godot),shown(time=>time));
});

test('milliseconds, 30 and 60 pictures a second and long sessions are whole units',()=>{
  const restore=value=>Math.round(value*3e6)/3e6;
  let misread=0;
  for(let n=0;n<=36000;n++)for(const time of [n/30,n/60,n/1000]){
    assert.equal(restore(time),time);
    assert.equal(restore(godot(time)),time);
    misread+=godot(time)!==time;
  }
  assert.ok(misread>1000,String(misread));
});
