// The size of the first weather, which only layers saved before there were versions still have: the fog, and ten others with a background that
// stayed at 1 behind their drops, flakes and stars. Such a layer opens, plays and exports as it did, whatever is stored. From the moment that
// somebody sets the size it is that of the whole picture, kept where every earlier Studio reads it: in the placement.
import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {spawnSync} from 'node:child_process';
import {mkdtempSync,readFileSync,rmSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {catalog,compileGuidedDocument,createCatalogCueProject,createDefaultCue,createGuidedCue,parseGuidedDocument,serializeGuidedDocument} from '../src/core/guided-authoring.js';
import {compileProject,renderProject} from '../src/core/runtime.js';
import {prepareRecipePreview} from '../src/core/skill-recipe.js';
import {buildAtlas} from '../src/core/export.js';
import {buildStageAtlas} from '../src/core/stage-atlas.js';
import {scaledCue} from '../src/core/sheet-fit.js';
import {drawnScale,isOldWeather,putEdition,resetOptions,shownOption,sizeState,wholeSizes} from '../src/effects/weather-size.js';
import {setOption} from '../src/effects/material-options.js';
import {defaultEdition} from '../src/effects/material-parts/defaults.js';
import {changeSettings,withoutRoom} from '../studio/easy/easy-model.js';
import {createLayerDocument} from '../studio/easy/layer-model.js';

const id=name=>'pixelfx-weather-'+name,FOG=id('fog'),ids=[...wholeSizes.keys()],ten=ids.filter(i=>i!==FOG),spec=effect=>catalog.effects.find(e=>e.id===effect);
// The layer as VFX 제작 saves it, without a version.
const layer=(cue,more={})=>Object.assign(cue,{phase:'impact',trigger:'contact',attachment:'snapshot',...more});
const saved=(effect,options={},more={})=>{const cue=layer(createGuidedCue(effect,'old-1'),more);Object.assign(cue.options,options);return cue;};
const place=(scale,rotation=0,pivotX=0,pivotY=0)=>({scale,rotation,pivotX,pivotY});
const sized=(effect,scale,options,more)=>{const cue=saved(effect,options,more);setOption(spec(effect),cue,'studioScale',scale);return cue;};
const work=(...cues)=>({...createLayerDocument(),id:'old-work',cues});
const again=doc=>parseGuidedDocument(serializeGuidedDocument(doc));
/** Both planes of a layer by itself, as its sheet has them, and where in the frame its origin is. */
function pictures(cue,at){
  const project=createCatalogCueProject(cue,1),compiled=compileProject(project),{x=0,y=0}=project.layers.upstream;
  return at.map(t=>{const {frame:{w,h,color,light},stats}=renderProject(project,t,{compiled});return {w,h,color:color.slice(),light:light.slice(),stats,ox:project.width/2+x,oy:project.height/2+y};});
}
/** The same on the stage of the editor, where the layer may be moved, turned and laid over others. */
function staged(doc,at){
  const {recipe,scenario}=compileGuidedDocument(again(doc)),show=prepareRecipePreview(recipe);
  return at.map(t=>{
    const {frame:{w,h,color,light},stats}=show(scenario.id,t,{...recipe.preview,planesOnly:true,includeFrame:true,pickRegions:true}),{x,y}=stats.regions.find(r=>r.id==='old-1');
    return {w,h,color:color.slice(),light:light.slice(),ox:x,oy:y};
  });
}
const bytes=a=>new Uint8Array(a.buffer,a.byteOffset,a.byteLength);
const print=frames=>frames.reduce((h,f)=>h.update(bytes(f.color)).update(bytes(f.light)),createHash('sha256')).digest('hex').slice(0,16);
const seen=color=>color>>>24,lit=light=>light&0xffffff;
/** Every cell of `now` is the one of `one`, the picture at size 1, that lies there at that size, and nothing of it is missing where the frame ends. */
function whole(now,one,scale,name){
  let cells=0;
  for(let y=0;y<now.h;y++)for(let x=0;x<now.w;x++){
    const u=Math.floor((x+.5-now.ox)/scale+one.ox),v=Math.floor((y+.5-now.oy)/scale+one.oy),inside=u>=0&&v>=0&&u<one.w&&v<one.h,i=y*now.w+x,j=v*one.w+u;
    const color=inside?one.color[j]:0,light=inside?one.light[j]:0;
    if((seen(color)||seen(now.color[i]))&&color!==now.color[i]||lit(light)!==lit(now.light[i]))assert.fail(name+': '+[x,y]+' is not the cell '+[u,v]);
    if(seen(color)||lit(light))cells++;
  }
  assert.ok(cells>400,name+' shows something: '+cells);
}
/** The sides of all that is drawn, from the origin. */
function box(f){
  let [l,t,r,b]=[Infinity,Infinity,-Infinity,-Infinity];
  for(let y=0;y<f.h;y++)for(let x=0;x<f.w;x++)if(seen(f.color[y*f.w+x])||lit(f.light[y*f.w+x])){l=Math.min(l,x);r=Math.max(r,x+1);t=Math.min(t,y);b=Math.max(b,y+1);}
  return [l-f.ox,t-f.oy,r-f.ox,b-f.oy];
}

// Taken from the two Studios before this change, which draw them alike: size 1, .6 and 1.5 upright and .6 turned by 30°. Upright, the fog of .6 is
// that of 1. Behind them the frame at 1.5.
const before={
  'fog':['997c692da4c85851','997c692da4c85851','326ba00451775ede','25221296766bd801',510],'rain':['3f7a0b8b18bd0812','769e7cc864c0d81b','2e14c44628a36b53','e54c597a7ee3cbb9',512],
  'snow':['f8c630ebefce3d34','0808595b4f352c75','47cbd1ef62054530','1b1badf4784c423d',510],'blizzard':['65a23a71db230f52','cb563cd64204952b','a80b995dcde0b08d','1399d6639b1c1ee3',512],
  'falling-leaves':['902d249e86e7d36b','ab930aa9237ca4d3','8a07568faff2043b','eb65139557606b6a',510],'cherry-blossoms':['aa5d30b9bd2ef313','02b04f11ebcf47fb','6b36fd8ee0908b4f','df51075505ac69d9',510],
  'fireflies':['2663260126ecbf85','5158d177a47fcb72','ad4ec6e73898ea79','32cd453bafb7618b',510],'god-rays':['c8a85f68000d6488','f75721868c32acd1','f6ca54ee332d787f','f965b23a0d389e5d',510],
  'shooting-stars':['8dcc9ef498a5b1df','a56f1529ff94a661','2b3393b54a24070c','bf1747e684d10eb1',512],'storm':['43c8b5cb7a62e185','5f3da52da4fc3bfa','b19356b1afb9ed1d','441ef6ce7d3c021e',510],
  'aurora':['4d81d5fee87fc317','85a3becc307d4570','846e1f980533d9a0','c8761494b697b03a',512]
};
test('a weather that was saved before the versions opens as it was, whatever size and angle are stored',()=>{
  assert.deepEqual(Object.keys(before).map(id).sort(),[...ids].sort());
  for(const [name,[one,small,large,turned,height]] of Object.entries(before))
    for(const [options,hash,w=320,h=null] of [[{},one],[{studioScale:.6},small],[{studioScale:1.5},large,480,height],[{studioScale:.6,studioAngle:30},turned]]){
      const doc=work(saved(id(name),options)),opened=again(doc),said=name+' '+JSON.stringify(options);
      assert.deepEqual(opened,doc,said);
      const frames=pictures(opened.cues[0],[.3,3.1]);
      assert.deepEqual([frames[0].w,print(frames)],[w,hash],said);if(h)assert.equal(frames[0].h,h,said);
      // What the editor shows is what is seen, and what is only partly so it can say.
      const {studioScale:size=1,studioAngle:angle}=options,fog=id(name)===FOG;
      assert.equal(shownOption(opened.cues[0],'studioScale'),fog&&!angle?1:size,said);
      assert.equal(sizeState(opened.cues[0]),size===1||angle?null:fog?'unseen':'split',said);
    }
});

test('each of them goes up to the size that its setting offers, and the clouds need none of this',()=>{
  for(const [effect,most] of wholeSizes){const {min,max}=spec(effect).options.find(o=>o.key==='studioScale');assert.deepEqual([min,max],[.25,most],effect);}
  // Of the clouds everything has always gone by the size, as a layer of the ten does now.
  const [one,half]=[1,.5].map(studioScale=>pictures(saved(id('clouds'),{studioScale}),[3.1]).map(box)[0]);
  half.forEach((v,side)=>assert.ok(Math.abs(v-one[side]/2)<=2,half+' for '+one));
});

for(const effect of ids)test(effect+': the size that is set is that of the background and of all in front of it, around the same origin',()=>{
  const at=[.3,3.1],one=pictures(saved(effect),at),shown=staged(work(saved(effect)),at),most=wholeSizes.get(effect);
  for(const scale of [.25,.5,.75,1.25,most]){
    const cue=sized(effect,scale);
    // Nothing in the file that an earlier Studio does not know.
    assert.deepEqual([cue.options,cue.placement],[saved(effect).options,place(scale)]);
    assert.deepEqual([drawnScale(cue),shownOption(cue,'studioScale'),sizeState(cue)],[scale,scale,null]);
    pictures(cue,at).forEach((frame,i)=>{
      whole(frame,one[i],scale,'sheet '+scale+' at '+at[i]);
      if(scale>1.5)return;
      // All of it is in the frame.
      const native=box(one[i]);
      box(frame).forEach((v,side)=>assert.ok(Math.abs(v-native[side]*scale)<=Math.max(1,scale),scale+' at '+at[i]+': '+box(frame)+' for '+native));
    });
    staged(work(cue),at).forEach((frame,i)=>{whole(frame,shown[i],scale,'stage '+scale+' at '+at[i]);assert.deepEqual([frame.ox,frame.oy],[shown[i].ox,shown[i].oy]);});
  }
});

test('a stored size, turned or not, goes on from what is seen, and is never applied twice',()=>{
  for(const effect of ids){
    const fog=effect===FOG,one=pictures(saved(effect),[3.1])[0];
    for(const stored of [.6,1.5]){
      // The size that a layer of the ten already names is a size to set: the background follows.
      const doc=work(saved(effect,{studioScale:stored}));changeSettings(doc,'old-1',{studioScale:stored});
      assert.deepEqual([doc.cues[0].options.studioScale,doc.cues[0].placement],[1,place(stored)],effect);
      whole(pictures(doc.cues[0],[3.1])[0],one,stored,effect+' '+stored);
      changeSettings(doc,'old-1',{studioScale:1});assert.deepEqual(doc,work(saved(effect)),effect);
    }
    // Another value leaves a stored size alone.
    const other=work(saved(effect,{studioScale:.6}));changeSettings(other,'old-1',{studioOpacity:.5});changeSettings(other,'old-1',{seed:9});
    assert.deepEqual(other,work(saved(effect,{studioScale:.6,studioOpacity:.5,seed:9})),effect);
    // Turned, all of it goes by the setting. That stays, and upright again it is still all of it. Of the fog a size that was never seen does not come up.
    const turning=saved(effect,{studioScale:1.5});setOption(spec(effect),turning,'studioAngle',30);
    assert.deepEqual([turning.options,turning.placement],[saved(effect,{studioScale:fog?1:1.5,studioAngle:30}).options,undefined],effect);
    const upright=saved(effect,{studioScale:1.5,studioAngle:30});setOption(spec(effect),upright,'studioAngle',40);assert.deepEqual([upright.options.studioScale,upright.placement],[1.5,undefined]);
    setOption(spec(effect),upright,'studioAngle',0);assert.deepEqual([upright.options,upright.placement],[saved(effect).options,place(1.5)],effect);
    // Set while turned, it is laid down from the turned picture of size 1.
    const angled=sized(effect,.5,{studioScale:1.4,studioAngle:-90});assert.deepEqual([angled.options,angled.placement],[saved(effect,{studioAngle:-90}).options,place(.5)],effect);
    whole(pictures(angled,[3.1])[0],pictures(saved(effect,{studioAngle:-90}),[3.1])[0],.5,effect+' turned');
  }
});

test('a layer that was placed, turned and moved keeps its point, beside others that keep all of theirs',()=>{
  const torch=layer(createDefaultCue('pixelfx-fire-torch','torch')),now=layer(createDefaultCue(id('rain'),'rain-new'),{offsetX:60});
  for(const effect of [FOG,id('snow'),id('storm')]){
    const moved={placement:place(.8,20,12,-30),offsetX:20,offsetY:-14},doc=work(saved(effect,{studioScale:1.5},moved),structuredClone(torch),structuredClone(now)),rest=structuredClone(doc.cues.slice(1));
    const own=effect===FOG?1:1.5;
    assert.equal(shownOption(doc.cues[0],'studioScale'),Math.round(own*.8*1e4)/1e4);
    changeSettings(doc,'old-1',{studioScale:.5});
    assert.deepEqual([doc.cues[0].placement,doc.cues[0].offsetX,doc.cues[0].offsetY],[place(.5,20,12,-30),20,-14],effect);
    assert.deepEqual(doc.cues.slice(1),rest);assert.deepEqual(again(doc),doc);
    // The number under 크기 and the one under 배치 배율 are the same.
    doc.cues[0].placement.scale=.75;assert.equal(shownOption(doc.cues[0],'studioScale'),.75);
  }
});

test('a version draws itself at the size that is seen, and the first settings begin at theirs',()=>{
  for(const effect of ids){
    const edition=defaultEdition(effect),own=effect===FOG?1:1.5;
    for(const [cue,size] of [[saved(effect,{studioScale:1.5}),own],[sized(effect,.5),.5],[sized(effect,.5,{},{placement:place(1,20,12,-30)}),.5],[saved(effect,{studioScale:1.5,studioAngle:30}),1.5]]){
      const doc=work(cue),{pivotX:x=0,pivotY:y=0,rotation=0}=cue.placement??{},by=cue.placement?.scale??1;
      changeSettings(doc,'old-1',{edition});const [next]=again(doc).cues;
      assert.deepEqual([next.options.edition,next.options.studioScale,next.options.resize],[edition,size,undefined],effect);
      assert.deepEqual(next.placement,rotation?place(1,rotation,x*by,y*by):undefined,effect);
      assert.equal(isOldWeather(next),false);
      // Back to the drawing without a version, whole at that size.
      putEdition(next);assert.deepEqual([next.options.edition,drawnScale(next),sizeState(next)],[undefined,size,null],effect);
    }
    const reset=sized(effect,.5,{},{placement:place(1,20,12,-30)}),{options}=createDefaultCue(effect);resetOptions(reset,structuredClone(options));
    assert.deepEqual([reset.options,reset.placement],[options,place(1,20,12,-30)],effect);
  }
});

// The mark that one Studio wrote for the fog, for a short time. Hashes are from there.
test('a fog with the mark of 1.7 opens as it did there, and a copy without it has the same size everywhere',()=>{
  for(const [scale,hash] of [[.5,'2854fdae39ee73fd'],[1.5,'6ea242a89588f238']]){
    const doc=work(saved(FOG,{studioScale:scale,resize:'full'})),opened=again(doc);
    assert.deepEqual(opened,doc);assert.equal(print(pictures(opened.cues[0],[.3,3.1])),hash);
    assert.deepEqual([shownOption(opened.cues[0],'studioScale'),sizeState(opened.cues[0])],[scale,'marked']);
    // Another value leaves the mark, a new size takes it away.
    changeSettings(opened,'old-1',{seed:42});assert.deepEqual(opened.cues[0].options,saved(FOG,{studioScale:scale,resize:'full',seed:42}).options);
    changeSettings(opened,'old-1',{studioScale:.7});assert.deepEqual([opened.cues[0].options,opened.cues[0].placement],[saved(FOG,{seed:42}).options,place(.7)]);
    const copy=withoutRoom(doc);assert.deepEqual([copy.cues[0].options,copy.cues[0].placement],[saved(FOG).options,place(scale)]);assert.deepEqual(doc,again(doc));
    const [mine,theirs]=[doc,copy].map(d=>staged(d,[.3,3.1]));
    if(scale>1)assert.equal(print(mine),print(theirs));
    else mine.map(box).forEach((sides,i)=>box(theirs[i]).forEach((v,side)=>assert.ok(Math.abs(v-sides[side])<=1,sides+' and '+box(theirs[i]))));
  }
  // Placed as well: the point in the picture that it hangs on is where it was.
  const placed=withoutRoom(work(saved(FOG,{studioScale:.5,resize:'full'},{placement:place(1.2,20,12,-30),offsetX:5}))).cues[0];
  assert.deepEqual([placed.placement,placed.offsetX],[place(.6,20,24,-60),5]);
  const fails=(cue,message)=>assert.throws(()=>serializeGuidedDocument(work(cue)),message);
  fails(saved(FOG,{resize:'half'}),/안개의 크기 설정/);fails(saved(FOG,{resize:'full',edition:'rolling-fog'}),/안개의 크기 설정/);
  for(const effect of ten)fails(saved(effect,{resize:'full'}),/options/);
});

test('sheets have the size that is set, alone and with other layers',async()=>{
  for(const effect of [FOG,id('snow'),id('aurora')]){
    const [one,half]=[saved(effect),sized(effect,.5)];one.duration=half.duration=.5;
    const [a,b]=[one,half].map(cue=>buildAtlas(createCatalogCueProject(cue,1)));
    assert.deepEqual(a.metadata.frames.map(f=>f.duration),b.metadata.frames.map(f=>f.duration));
    const stage=await Promise.all([one,half].map(cue=>buildStageAtlas(compileGuidedDocument(work(cue))))),[large,small]=stage.map(s=>s.metadata.frames[4]);
    assert.equal(stage[0].metadata.frames.length,stage[1].metadata.frames.length);
    assert.ok(Math.abs(small.frame.w-large.frame.w/2)<=16&&Math.abs(small.frame.h-large.frame.h/2)<=16,effect+JSON.stringify([large.frame,small.frame]));
  }
  // A sheet that is drawn smaller, from any of the ways in which a size is kept.
  for(const [cue,size] of [[saved(FOG),.8],[saved(FOG,{studioScale:1.5}),.8],[sized(FOG,.5),.4],[saved(FOG,{studioScale:.5,resize:'full'}),.4],[saved(id('rain')),.8],[sized(id('rain'),2),1.6]])
    assert.equal(Math.round(drawnScale(scaledCue(cue,.8))*100)/100,size);
});

test('every other layer, and the weather of today, is set as before',()=>{
  for(const effect of catalog.effects){
    if(!effect.options?.some(o=>o.key==='studioScale'))continue;
    for(const cue of [createDefaultCue(effect.id),...wholeSizes.has(effect.id)?[]:[createGuidedCue(effect.id)]]){
      const {options}=structuredClone(cue);setOption(effect,cue,'studioScale',.5);setOption(effect,cue,'studioAngle',30);
      assert.deepEqual([cue.options,cue.placement],[{...options,studioScale:.5,studioAngle:30},undefined],effect.id);
    }
  }
  for(const effect of ids){const fresh=createDefaultCue(effect);assert.deepEqual([isOldWeather(fresh),'resize' in fresh.options,sizeState(fresh),drawnScale(fresh)],[false,false,null,1],effect);}
  // What is no size stays where the check of the work finds it.
  for(const size of [.1,3,NaN])assert.throws(()=>serializeGuidedDocument(work(sized(id('snow'),size))),/크기|배율|studioScale/);
});

test('a file of edits sets the size as the editor does',()=>{
  const dir=mkdtempSync(join(tmpdir(),'weather-size-'));
  try{
    for(const effect of [FOG,id('snow')]){
      const file=join(dir,'old.guided.json'),edits=join(dir,'edits.json'),out=join(dir,effect+'.guided.json');
      writeFileSync(file,serializeGuidedDocument(work(saved(effect,{studioScale:1.5}))));writeFileSync(edits,'{"studioScale":0.5,"studioOpacity":0.8}');
      const run=spawnSync(process.execPath,['tools/render.mjs','--project',file,'--cue','old-1','--edits',edits,'--save-guided',out],{encoding:'utf8'});
      assert.equal(run.status,0,run.stderr);
      const [cue]=parseGuidedDocument(readFileSync(out,'utf8')).cues;assert.deepEqual([cue.options,cue.placement],[saved(effect,{studioOpacity:.8}).options,place(.5)]);
    }
  }finally{rmSync(dir,{recursive:true,force:true});}
});
