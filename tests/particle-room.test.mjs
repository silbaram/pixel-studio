import test from 'node:test';
import assert from 'node:assert/strict';
import {createParticleLabDocument,createParticleLabEmitter,createParticleLabProject} from '../src/effects/particle-lab.js';
import {compileProject,renderProject} from '../src/core/runtime.js';
import {inspectParticleRoom} from '../src/effects/particle-room.js';
import {roomWarning} from '../studio/particles/room-words.js';
import {createLayerDocument} from '../studio/easy/layer-model.js';
import {placeSource} from '../studio/easy/easy-model.js';
import {buildStageReadyPackage} from '../studio/export/stage-package.js';

const usual={mode:'burst',count:60,drag:4,gravity:-5,glow:0,endSize:1,fadeOut:0,color:'#8a7a68'};
function layer(options,kind='dust',more={}){
  const emitter=createParticleLabEmitter('native-'+kind);
  emitter.options={...emitter.options,...usual,...options};
  return {...createParticleLabDocument(),emitters:[emitter],...more};
}
// The pictures that miss something the same grains have in a picture of 512 around the same centre.
function missing(document){
  const {width,height}=document,project=createParticleLabProject({...document,width:512,height:512},{checkAtlas:false}),compiled=compileProject(project);
  const left=(512-width)/2,top=(512-height)/2;let cut=0;
  for(let i=0;i<Math.round(project.duration*project.fps);i++){
    const {frame}=renderProject(project,i/project.fps,{compiled,planesOnly:true});
    cut+=frame.color.some((c,at)=>{
      const x=at%512,y=at>>9;
      return (x<left||x>=left+width||y<top||y>=top+height)&&(c>>>24||frame.light[at]&0xffffff);
    });
  }
  return cut;
}

test('a layer of particles is told to be cut in exactly the pictures that lose a cell at its border', () => {
  const cases=[
    [layer({size:4,speed:200,speedVariation:.8}),0],
    [layer({size:8,speed:200,speedVariation:.8}),4],
    [layer({size:4,speed:300}),22],
    [layer({size:8,speed:200,speedVariation:.8},'smoke',{seed:7}),10],
    [layer({speed:260,glow:1.5,size:3,fadeOut:.5,y:-40},'ember',{viewElevation:35}),null],
    [layer({speed:120,x:50,areaX:60},'chunk',{width:160,height:128}),null],
    [layer({speed:300,mode:'stream',duration:.6,size:6},'spark'),null]
  ];
  for(const [document,known] of cases){
    const before=JSON.stringify(document),room=inspectParticleRoom(document);
    assert.equal(room.cut,missing(document));
    if(known===null)assert.ok(room.cut>0);else assert.equal(room.cut,known);
    assert.equal(JSON.stringify(document),before);
  }
});

test('every value that is advised keeps all of the layer, and with the others as they are', () => {
  const document=layer({size:8,speed:200,speedVariation:.8}),{layers:[{advice,now}]}=inspectParticleRoom(document);
  assert.deepEqual(now,{speed:200,speedVariation:.8,drag:4,size:8});
  assert.deepEqual(Object.keys(advice),['speed','speedVariation','drag','size']);
  for(const [key,value] of Object.entries(advice)){
    const next=structuredClone(document);next.emitters[0].options[key]=value;
    assert.equal(missing(next),0,key);
  }
  // the speed that is safe for these grains is not for ones that fly unevenly and are larger
  const faster=layer({size:4,speed:200,speedVariation:.8});
  assert.equal(inspectParticleRoom(faster).cut,0);
  faster.emitters[0].options.size=12;
  assert.ok(inspectParticleRoom(faster).cut>0);
});

test('a wider picture is offered only where one can be set and holds everything', () => {
  const document=layer({size:4,speed:300}),{canvas}=inspectParticleRoom(document,{canvas:true});
  assert.deepEqual(canvas,{width:224,height:224});
  assert.equal(inspectParticleRoom({...document,...canvas},{canvas:true}).cut,0);
  assert.equal(inspectParticleRoom(document).canvas,undefined);
  // what flies farther than the widest picture is not promised one
  assert.equal(inspectParticleRoom(layer({speed:300,drag:0,life:3}),{canvas:true}).canvas,null);
});

test('the warning names the pictures, the values of now and the ways out, and is silent for a layer that keeps everything', () => {
  const words=roomWarning(inspectParticleRoom(layer({size:8,speed:200,speedVariation:.8}),{canvas:true}),'큰 먼지');
  assert.match(words,/「큰 먼지」 파티클은 192×192칸 .*44장 가운데 4장/);
  assert.match(words,/지금 값\(속도 200 · 속도 변화 0\.8 · 저항 4 · 크기 배율 8\)/);
  assert.match(words,/하나만 바꿔도 모두 담깁니다: 속도 \d+ · 속도 변화 0\.\d · 저항 [\d.]+ · 크기 배율 [\d.]+\./);
  assert.match(words,/224×224/);
  assert.equal(roomWarning(inspectParticleRoom(layer({size:4,speed:200,speedVariation:.8}))),'');
  // far away from the centre no single value helps
  assert.match(roomWarning(inspectParticleRoom(layer({x:200}))),/이미터 위치와 방출 영역/);
  const two=layer({speed:300});two.emitters.push({...createParticleLabEmitter('native-smoke','second'),options:{...two.emitters[0].options}});
  assert.match(roomWarning(inspectParticleRoom(two)),/「먼지」 지금 값.*「연기」 지금 값/);
});

test('the whole scene does not touch its border when a layer is cut at its own, and tells it apart', async () => {
  const document=layer({size:4,speed:300}),{document:scene}=placeSource(createLayerDocument(),document,'impact');
  const {clippedFrames,cutFrames}=await buildStageReadyPackage(scene,{});
  assert.deepEqual([clippedFrames,cutFrames],[0,22]);
  assert.equal(inspectParticleRoom(document).cut,22);
});
