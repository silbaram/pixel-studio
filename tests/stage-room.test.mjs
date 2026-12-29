// What is missing from a picture is told apart from what only touches its border: in the sheet of one layer and of a whole work, in the
// files without a sheet, and in a work that was joined into one row, for as long as that row is kept.
import test from 'node:test';
import assert from 'node:assert/strict';
import {createParticleLabDocument,createParticleLabEmitter} from '../src/effects/particle-lab.js';
import {countParticleRoom,inspectParticleRoom} from '../src/effects/particle-room.js';
import {joinedRoom,recipeSources,sourceRoom} from '../src/core/stage-room.js';
import {bakeFrames,lossOf,normalizeFrameSource,packFrame,patchFrameOptions} from '../src/core/frame-source.js';
import {compileGuidedDocument,parseGuidedDocument,serializeGuidedDocument} from '../src/core/guided-authoring.js';
import {parseSkillRecipe,prepareRecipePreview,serializeSkillRecipe} from '../src/core/skill-recipe.js';
import {SCHEMA} from '../src/core/runtime.js';
import {stageFormat,stageSource} from '../src/core/stage-sources.js';
import {buildAtlas} from '../src/core/export.js';
import {encodeAtlasPng} from '../src/core/png.js';
import {createLayerDocument} from '../studio/easy/layer-model.js';
import {placeSource} from '../studio/easy/easy-model.js';
import {applyAssembly,prepareAssembly} from '../studio/easy/assembly-vfx.js';
import {buildCueReadyPackage} from '../studio/export/cue-ready.js';
import {buildEngineKit} from '../studio/export/engine-kit.js';
import {buildStagePackage,buildStageReadyPackage} from '../studio/export/stage-package.js';
import {recipeWarning,roomLoss,roomWarning} from '../studio/particles/room-words.js';

const png=async(project,options)=>{const atlas=buildAtlas(project,options);return {...atlas,png:await encodeAtlasPng(atlas)};};
const client=()=>{let last,render;return {async renderScenario(recipe,id,time,options){if(recipe!==last){render=prepareRecipePreview(recipe);last=recipe;}return render(id,time,options);}};};
function dust(options,seed=42){
  const emitter=createParticleLabEmitter('native-dust');
  emitter.options={...emitter.options,mode:'burst',count:60,drag:4,gravity:-5,glow:0,endSize:1,fadeOut:0,color:'#8a7a68',size:4,...options};
  return {...createParticleLabDocument(),name:'먼지',seed,emitters:[emitter]};
}
const safe=dust({speed:200,speedVariation:.8}),touching=dust({speed:120,speedVariation:.35,x:76}),lost=dust({speed:300,speedVariation:.35});
const placed=document=>placeSource(createLayerDocument(),document,'impact');
const joined=async({document})=>applyAssembly(createLayerDocument(),await prepareAssembly(document,client()),{type:'add',stage:'impact'});
const compileRow=row=>stageFormat(normalizeFrameSource(row)).project(row);
const reopened=({document,cueId})=>({document:parseGuidedDocument(serializeGuidedDocument(document)),cueId});
// The files are stored without compression, so their words can be read as they are.
const text=async blob=>Buffer.from(await blob.arrayBuffer()).toString('utf8');

test('the count without advice is that of the warning',()=>{
  for(const document of [safe,touching,lost])assert.deepEqual(countParticleRoom(document),(({width,height,frames,cut})=>({width,height,frames,cut}))(inspectParticleRoom(document)));
  assert.deepEqual([safe,touching,lost].map(document=>countParticleRoom(document).cut),[0,0,22]);
});

test('a layer, the whole work and the files without a sheet tell what is missing, and what only touches the border is not that',async()=>{
  for(const [document,touch,cut] of [[safe,0,0],[touching,2,0],[lost,22,22]]){
    const {document:work,cueId}=placed(document),one=await buildCueReadyPackage(work,cueId,png),whole=await buildStageReadyPackage(work,{});
    assert.deepEqual([one.clippedFrames,one.cutFrames,whole.clippedFrames,whole.cutFrames],[touch,cut,0,cut]);
    assert.equal(whole.preview.metadata.meta.vfx.cutFrames,cut||undefined);
    for(const blob of [one.blob,whole.blob]){
      const said=await text(blob);
      assert.equal(said.includes('시트의 22장에서 그림 일부가 잘려 있습니다'),!!cut);assert.equal(said.includes('"cutFrames"'),!!cut);
    }
    for(const blob of [whole.blob,await buildStagePackage(work),await buildEngineKit(work)])assert.equal((await text(blob)).includes('「먼지」 파티클은 192×192칸'),!!cut);
    // the handoff says it in plain words, and is as before if there is nothing to say
    assert.equal((await text(await buildStagePackage(work))).includes('"losses"'),!!cut);
    // a layer that is off is in none of them
    work.cues[0].enabled=false;assert.ok(!(await text(await buildStagePackage(work))).includes('파티클은 192'));
  }
});

test('a row that was joined from cut layers remembers it through saving, opening, its own values and being joined again',async()=>{
  for(const document of [safe,touching]){
    const {document:work,cueId}=await joined(placed(document)),source=work.sources[0].document,one=await buildCueReadyPackage(work,cueId,png);
    // its picture is as narrow as what it shows, so it touches the border everywhere and misses nothing
    assert.equal(lossOf(source),undefined);assert.ok(one.clippedFrames>0);assert.equal(one.cutFrames,0);
    assert.equal((await buildStageReadyPackage(work,{})).cutFrames,0);assert.equal(roomWarning(joinedRoom(source),'먼지'),'');
  }
  const row=reopened(await joined(placed(lost))),{document}=stageSource(row.document,row.document.cues[0].effect);
  assert.equal(lossOf(document).frames.length,22);assert.deepEqual(lossOf(document).from,['먼지']);
  assert.deepEqual(sourceRoom(document),{width:document.width,height:document.height,frames:44,cut:22,from:['먼지']});
  assert.deepEqual(lossOf(patchFrameOptions(document,{opacity:.5})),lossOf(document));
  const one=await buildCueReadyPackage(row.document,row.cueId,png),whole=await buildStageReadyPackage(row.document,{});
  assert.deepEqual([one.cutFrames,whole.cutFrames],[22,22]);
  for(const blob of [whole.blob,await buildStagePackage(row.document)])assert.ok((await text(blob)).includes('한 줄로 합칠 때 이미 잘린 그림입니다. 44장 가운데 22장에서 「먼지」의 입자가'));
  const again=await joined(row);
  assert.equal(lossOf(again.document.sources[0].document).frames.length,22);
  // a delay moves the pictures that are cut, and what is not shown is not counted
  const late=structuredClone(row.document);late.cues[0].delay=.5;late.cues[0].duration=.4;
  const {cutFrames,frameCount}=await buildStageReadyPackage(late,{});
  assert.ok(cutFrames>0&&cutFrames<frameCount);
});

test('the words of a joined row name the layers and send back to the work it was made of',()=>{
  const room={width:80,height:90,frames:44,cut:3,from:['먼지','연기']};
  assert.match(roomWarning(room,'묶음'),/^「묶음」 줄은 .*44장 가운데 3장에서 「먼지」·「연기」의 입자가 .*이 줄의 값으로는 되돌릴 수 없습니다\. 원래 조립에서/);
  assert.match(roomLoss({...room,from:[]}),/^이 줄은 .*화면 밖으로 나간 부분이 빠졌고/);
  assert.equal(roomLoss({...room,cut:0}),'');
  // without the names it still says that something is missing
  assert.match(roomLoss({...room,from:null}),/3장에서 그림 일부가 빠졌고/);
  assert.match(roomWarning({...room,old:true}),/이전 버전 Studio에서 열리지 않습니다/);assert.doesNotMatch(roomWarning(room),/이전 버전/);
});

// Earlier versions take only these keys in a row, and any packet that fits.
const KEYS=['schema','name','id','width','height','seed','fps','duration','loop','frames','opacity','light'];
test('a row with a record holds nothing that an earlier version refuses, and its pictures are the same',async()=>{
  const {document}=await prepareAssembly(placed(lost).document,client());
  assert.deepEqual(Object.keys(document).filter(key=>!KEYS.includes(key)),[]);
  const names=[[],['먼지'],['긴 이름 '.repeat(24)],Array.from({length:16},(_,i)=>i+'번째 '+'가나다라'.repeat(20)),['"\\\n<b>','😀']];
  for(const [width,height] of [[8,8],[40,30],[97,61]])for(const from of names)for(const fill of [0,7,'mixed']){
    const size=width*height,plane=n=>Uint32Array.from({length:size},(_,i)=>fill==='mixed'?(i*2654435761>>>(i%7+n)):fill),pictures=[0,1,2,3].map(n=>({color:plane(n),light:plane(n+1)}));
    pictures[0].color[size-1]=0xff0000ff;
    for(const picture of pictures)assert.ok(!lossOf({frames:[packFrame(picture)]}),'the packer writes no such packet');
    let n=0;const project={schema:SCHEMA,id:'row',name:'row',width,height,seed:1,fps:4,duration:1,loop:false,params:{},source:'return {layers:[]};',layers:{}};
    const row=await bakeFrames(project,()=>({frame:pictures[n],stats:{colorPixels:1},lost:n++%2?from:undefined})),loss=lossOf(row);
    assert.deepEqual(loss.frames,[1,3]);
    // the names are shortened rather than dropped, and only a picture of a few cells has no room for any
    if(size>64)assert.ok(loss.from.length===from.length&&loss.from.every((name,i)=>name===from[i]||name.endsWith('…')&&from[i].startsWith(name.slice(0,-1))));
    const shown=buildAtlas(compileRow(row),{pass:'composite'}),plain=buildAtlas(compileRow({...row,frames:pictures.map(packFrame)}),{pass:'composite'});
    assert.deepEqual(shown.rgba,plain.rgba);
    // a record that was damaged is no error of the pictures
    assert.deepEqual(lossOf({frames:[row.frames[1].slice(0,40)]}).from,null);
  }
});

test('a recipe tells what its sources lose, without the work it was made of',async()=>{
  const told=work=>{const recipe=parseSkillRecipe(serializeSkillRecipe(compileGuidedDocument(work).recipe));return recipeSources(recipe).map(([document,name])=>recipeWarning(sourceRoom(document),name)).filter(Boolean);};
  for(const document of [safe,touching])for(const {document:work} of [placed(document),await joined(placed(document))])assert.deepEqual(told(work),[]);
  assert.match(told(placed(lost).document)[0],/^「먼지」 파티클은 192×192칸 .*22장에서 .*레시피에서는 고칠 수 없습니다/);
  const {document:row}=await joined(placed(lost));
  assert.match(told(row)[0],/44장 가운데 22장에서 「먼지」의 입자가 .*레시피에서는 고칠 수 없습니다/);
  // what no event plays is in no output
  const {recipe}=compileGuidedDocument(row);assert.deepEqual(recipeSources({...recipe,bindings:[]}),[]);
});

test('a record of the short time in which it was a field of its own is still read, and goes into the recipe',async()=>{
  const {document:work}=await joined(placed(safe)),{document}=work.sources[0];
  document.cut={frames:[3,4],from:['먼지']};
  const again=parseGuidedDocument(serializeGuidedDocument(work)),{document:kept}=again.sources[0];
  assert.deepEqual(kept,document);assert.deepEqual(joinedRoom(kept),{width:document.width,height:document.height,frames:44,cut:2,from:['먼지'],old:true});
  const [[row]]=recipeSources(compileGuidedDocument(again).recipe);
  assert.deepEqual(lossOf(row),{frames:[3,4],from:['먼지']});
});

test('only a record that fits its pictures is accepted, and rows without one open as before',async()=>{
  const {document:old}=await prepareAssembly(placed(safe).document,client());
  assert.deepEqual(normalizeFrameSource(old),old);assert.equal(joinedRoom(old).cut,0);
  for(const wrong of [null,{},{frames:[],from:[]},{frames:[3,3],from:[]},{frames:[44],from:[]},{frames:[1.5],from:[]},{frames:[1],from:'먼지'},{frames:[1],from:[],more:1}])
    assert.throws(()=>normalizeFrameSource({...old,cut:wrong}),/잘림 기록/);
});

test('what stands past the border of the stage is counted, and what ends at it is not',async()=>{
  // a square of the size of its own picture, moved down until it ends at the border of the stage and then past it
  const still=dust({speed:0,gravity:0,count:1,size:4,spread:0,x:0,y:90}),{document}=placed(still);
  const at=async offsetY=>{const work=structuredClone(document);work.cues[0].offsetY=offsetY;work.cues[0].placement={pivotX:0,pivotY:0,scale:2,rotation:0};const {clippedFrames,cutFrames,frameCount}=await buildStageReadyPackage(work,{});return [clippedFrames,cutFrames,frameCount];};
  const rows=[];for(let y=86;y<=100;y++)rows.push(await at(y));
  assert.ok(rows.some(([touch,cut])=>!touch&&!cut));
  assert.ok(rows.some(([touch,cut])=>touch>0&&!cut),'only touches '+JSON.stringify(rows));
  assert.ok(rows.some(([touch,cut])=>cut>0&&cut===touch));
  for(const [touch,cut] of rows)assert.ok(cut<=touch);
});
