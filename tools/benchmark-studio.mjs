import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {compileGuidedDocument} from '../src/core/guided-authoring.js';
import {prepareLiveScene} from '../src/core/skill-recipe.js';
import {buildStageAtlas} from '../src/core/stage-atlas.js';
import {createStagePlayer,prepareStage} from '../studio/combat/stage-playback.js';
import {createStarterSkill} from '../studio/easy/easy-model.js';

const doc=createStarterSkill(),stage=prepareStage(doc);
const origin={x:65,y:139},target={x:338,y:139},radius=13;
const draw=prepareLiveScene(stage.recipe),compiled=compileGuidedDocument(doc);
const runs=[];
for(let trial=0;trial<4;trial++){
  global.gc?.();
  let peak=0,hits=0;
  const hash=createHash('sha256');
  const player=createStagePlayer(stage,{origin,target,radius,onHit:()=>hits++,speed:260});
  const begin=performance.now();
  for(let i=0;i<8;i++)player.cast(target,i*20);
  for(let i=0;i<30;i++){
    const state=player.advance(i*40);
    const {frame}=draw(state,{width:480,height:216,planesOnly:true});
    hash.update(frame.color);hash.update(frame.light);
    peak=Math.max(peak,process.memoryUsage().arrayBuffers);
  }
  const final=player.advance(12000);
  assert.equal(hits,8);
  assert.equal(player.count+final.bodies.length+final.trails.length+final.impacts.length,0);
  const rendered=performance.now(),sheet=await buildStageAtlas(compiled);
  const done=performance.now();
  hash.update(sheet.rgba);
  runs.push({liveMs:Math.round(rendered-begin),sheetMs:Math.round(done-rendered),
    bufferKiB:Math.round(peak/1024),hash:hash.digest('hex')});
}
assert.equal(new Set(runs.map(r=>r.hash)).size,1);
const median=k=>runs.slice(1).map(r=>r[k]).sort((a,b)=>a-b)[1];
console.log(JSON.stringify({node:process.version,platform:process.platform,liveMs:median('liveMs'),
  sheetMs:median('sheetMs'),bufferKiB:median('bufferKiB'),hash:runs[0].hash,runs}));
