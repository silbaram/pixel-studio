// The size of the pinned fog, which only layers saved before there were versions still have. Such a layer opens, plays and exports as it did,
// also where a size is stored that was never seen. From the moment that somebody sets the size, it is that of the picture.
import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {spawnSync} from 'node:child_process';
import {mkdtempSync,readFileSync,rmSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {catalog,compileGuidedDocument,createCatalogCueProject,createDefaultCue,createGuidedCue,parseGuidedDocument,serializeGuidedDocument} from '../src/core/guided-authoring.js';
import {compileProject,renderProject} from '../src/core/runtime.js';
import {buildAtlas} from '../src/core/export.js';
import {buildStageAtlas} from '../src/core/stage-atlas.js';
import {scaledCue} from '../src/core/sheet-fit.js';
import {drawnScale,putOptions,shownOption} from '../src/effects/fog-size.js';
import {setOption} from '../src/effects/material-options.js';
import {changeSettings,withoutRoom} from '../studio/easy/easy-model.js';
import {createLayerDocument} from '../studio/easy/layer-model.js';

const FOG='pixelfx-weather-fog',spec=catalog.effects.find(e=>e.id===FOG),[W,H]=spec.upstream.size,[X,Y]=spec.upstream.origin;
// The layer as VFX 제작 saves it, without a version.
const layer=cue=>Object.assign(cue,{phase:'impact',trigger:'contact',attachment:'snapshot'});
const saved=(options={})=>{const cue=layer(createGuidedCue(FOG,'fog-1'));Object.assign(cue.options,options);return cue;};
const sized=scale=>{const cue=saved();setOption(spec,cue,'studioScale',scale);return cue;};
const work=(...cues)=>({...createLayerDocument(),cues});
const times=[0,3.1,7.9];
/** Both planes of a layer, and where in the frame its origin is. */
function pictures(cue,at=times){
  const project=createCatalogCueProject(cue,1),compiled=compileProject(project),{x=0,y=0}=project.layers.upstream;
  return at.map(t=>{const {frame,stats}=renderProject(project,t,{compiled});return {...frame,stats,ox:project.width/2+x,oy:project.height/2+y};});
}
const bytes=a=>new Uint8Array(a.buffer,a.byteOffset,a.byteLength);
const print=frames=>frames.reduce((h,f)=>h.update(bytes(f.color)).update(bytes(f.light)),createHash('sha256')).digest('hex').slice(0,16);
/** The box of the picture around its origin. */
const box=f=>{const b=f.stats.bounds;return [b.x-f.ox,b.y-f.oy,b.x+b.width-f.ox,b.y+b.height-f.oy];};

// Taken from the Studio before this change: size, angle, frame and picture. Upright, every stored size gives the picture of size 1, in the
// frame of that size.
const before=[[1,0,320,340,'35bb247306e1aeda'],[1.5,0,480,510,'31e4a141dda678e7'],[.6,0,320,340,'35bb247306e1aeda'],
  [1,30,448,456,'8d2bdb25f4cae62f'],[1.5,30,512,512,'22b6e2d964ff3d92'],[.6,-90,320,340,'ac800708f71a5b08']];
test('a fog that was saved before the versions opens as it was, whatever size and angle are stored',()=>{
  for(const [studioScale,studioAngle,w,h,hash] of before){
    const doc=work(saved({studioScale,studioAngle})),opened=parseGuidedDocument(serializeGuidedDocument(doc)),name=studioScale+' '+studioAngle;
    assert.deepEqual(opened,doc,name);
    const frames=pictures(opened.cues[0]);
    assert.deepEqual([frames[0].w,frames[0].h,print(frames)],[w,h,hash],name);
    // What the editor shows is what is seen, not what is stored.
    assert.equal(shownOption(opened.cues[0],'studioScale'),studioAngle?studioScale:1,name);
  }
  const [one,...others]=[1,1.5,.6].map(studioScale=>pictures(saved({studioScale})).map(box));
  for(const other of others)assert.deepEqual(other,one);
});

test('the size that is set is that of the picture, around the same origin and whole',()=>{
  const native=pictures(saved()).map(box);
  for(const scale of [.25,.5,.75,.95,1.05,1.25,1.5,1.6]){
    const cue=sized(scale);assert.deepEqual([cue.options.studioScale,cue.options.resize],[scale,'full']);
    pictures(cue).forEach((frame,i)=>{
      const now=box(frame),was=native[i].map(v=>v*scale),name=scale+' at '+times[i];
      // Each side lies on the pixel that the side of the pinned picture falls on.
      now.forEach((v,side)=>assert.ok(Math.abs(v-was[side])<=1,name+': '+now+' for '+was));
      assert.equal(now[0],-now[2],name+' has its middle over the origin');
      // The frame holds all of it: the picture ends where that of the fog itself does, not at the edge of the frame.
      assert.ok(Math.abs(now[2]-now[0]-W*scale)<=1&&frame.ox-X*scale>=-1&&frame.ox+(W-X)*scale<=frame.w+1,name+' is not cut at the sides');
      assert.ok(frame.oy-Y*scale>=-1&&frame.oy+(H-Y)*scale<=frame.h+1,name+' has the room above and below');
    });
  }
});

test('larger, a pixel is that of the cell it lies in; at half the size it is the mean of four',()=>{
  const [one]=pictures(saved(),[3.1]),cell=(f,plane,x,y)=>f[plane][(y+f.oy)*f.w+x+f.ox]>>>0;
  const [large]=pictures(sized(1.5),[3.1]),[small]=pictures(sized(.5),[3.1]);
  for(let y=-Math.floor(Y*1.5);y<(H-Y)*1.5;y++)for(let x=-X*1.5;x<(W-X)*1.5;x++)for(const plane of ['color','light'])
    if(cell(large,plane,x,y)!==cell(one,plane,Math.floor((x+.5)/1.5),Math.floor((y+.5)/1.5)))assert.fail(plane+' '+x+' '+y);
  let seen=0;
  for(let y=-Y/2;y<(H-Y)/2;y++)for(let x=-X/2;x<(W-X)/2;x++){
    const four=[[0,0],[1,0],[0,1],[1,1]].map(([i,j])=>cell(one,'color',2*x+i,2*y+j)),alpha=four.reduce((s,c)=>s+(c>>>24),0),now=cell(small,'color',x,y);
    if(!alpha){assert.equal(now,0);continue;}
    seen++;
    for(const shift of [0,8,16])assert.equal(now>>>shift&255,Math.round(four.reduce((s,c)=>s+(c>>>shift&255)*(c>>>24),0)/alpha));
    assert.equal(now>>>24,Math.round(alpha/4));
  }
  assert.ok(seen>2000);
});

test('it is kept by a saved file, and at size 1 the layer is again the one that was opened',()=>{
  for(const start of [saved(),saved({studioScale:1.5}),saved({studioScale:.6})]){
    const doc=work(start),same=print(pictures(start).map(f=>({color:f.color.filter(Boolean),light:f.light.filter(Boolean)})));
    changeSettings(doc,'fog-1',{studioScale:.7});
    const opened=parseGuidedDocument(serializeGuidedDocument(doc));
    assert.deepEqual(opened,doc);assert.equal(print(pictures(opened.cues[0])),print(pictures(sized(.7))));
    // Somewhere else among the values, nothing changes with a colour or with the seed.
    changeSettings(doc,'fog-1',{seed:42});assert.deepEqual([doc.cues[0].options.studioScale,doc.cues[0].options.resize,doc.cues[0].options.seed],[.7,'full',42]);
    changeSettings(doc,'fog-1',{seed:5});changeSettings(doc,'fog-1',{studioScale:1});
    assert.deepEqual(doc.cues[0].options,saved().options);
    assert.equal(print(pictures(doc.cues[0]).map(f=>({color:f.color.filter(Boolean),light:f.light.filter(Boolean)}))),same);
  }
  // Another value of a layer with a size that was never seen leaves it unseen.
  const other=saved({studioScale:1.5});setOption(spec,other,'studioOpacity',.5);assert.deepEqual(other.options,saved({studioScale:1.5,studioOpacity:.5}).options);
});

test('turning it, a version and the sheet go on from the size that is seen',()=>{
  // Turned, the pinned fog has always gone by its size. A stored one would come up all at once.
  const turned=saved({studioScale:1.5});setOption(spec,turned,'studioAngle',30);assert.deepEqual(turned.options,saved({studioAngle:30}).options);
  const back=saved({studioScale:1.5,studioAngle:30});setOption(spec,back,'studioAngle',40);assert.deepEqual(back.options,saved({studioScale:1.5,studioAngle:40}).options);
  setOption(spec,back,'studioAngle',0);assert.deepEqual(back.options,saved({studioScale:1.5,resize:'full'}).options);
  for(const [options,mark,scale] of [[{studioScale:1.5},{},1],[{studioScale:.5},{resize:'full'},.5],[{studioScale:1.5,studioAngle:30},{},1.5]]){
    const doc=work(saved({...options,...mark}));changeSettings(doc,'fog-1',{edition:'rolling-fog'});
    assert.deepEqual(doc.cues[0].options,saved({...options,studioScale:scale,edition:'rolling-fog'}).options);
    parseGuidedDocument(serializeGuidedDocument(doc));
  }
  // A sheet that is drawn smaller.
  for(const [options,scale] of [[{},.8],[{studioScale:1.5},.8],[{studioScale:.5,resize:'full'},.4]])
    assert.deepEqual(scaledCue(saved(options),.8).options,saved({studioScale:scale,resize:'full'}).options);
});

test('sheets have the size that is set',async()=>{
  const [whole,half]=[saved(),sized(.5)];whole.duration=half.duration=.5;
  const [a,b]=[whole,half].map(cue=>buildAtlas(createCatalogCueProject(cue,1))),frames=pictures(half,[0]);
  assert.deepEqual([...a.metadata.frames.map(f=>f.duration)],[...b.metadata.frames.map(f=>f.duration)]);
  assert.equal(b.metadata.frames[0].sourceSize?.w??b.metadata.frames[0].frame.w,frames[0].w);
  const stage=await Promise.all([whole,half].map(cue=>buildStageAtlas(compileGuidedDocument(work(cue)))));
  const [one,small]=stage.map(s=>s.metadata.frames[4]);
  assert.equal(stage[0].metadata.frames.length,stage[1].metadata.frames.length);
  assert.ok(small.frame.w<one.frame.w&&small.frame.w>=W/2&&small.frame.w<W/2+16,JSON.stringify([one.frame,small.frame]));
});

test('only the old fog has the mark, and every other layer is set as before',()=>{
  for(const effect of catalog.effects){
    if(!effect.options?.some(o=>o.key==='studioScale'))continue;
    for(const cue of [createDefaultCue(effect.id),...effect.id===FOG?[]:[createGuidedCue(effect.id)]]){
      const {options}=structuredClone(cue);setOption(effect,cue,'studioScale',.5);setOption(effect,cue,'studioAngle',30);
      assert.deepEqual(cue.options,{...options,studioScale:.5,studioAngle:30},effect.id);
    }
  }
  const fresh=createDefaultCue(FOG);assert.deepEqual([fresh.options.edition,'resize' in fresh.options,drawnScale(fresh)],['rolling-fog',false,1]);
  const fails=(cue,message)=>assert.throws(()=>serializeGuidedDocument(work(cue)),message);
  fails(saved({resize:'half'}),/안개의 크기 설정/);fails(saved({resize:'full',edition:'rolling-fog'}),/안개의 크기 설정/);
  const rain=layer(createGuidedCue('pixelfx-weather-rain','rain-1'));serializeGuidedDocument(work(rain));rain.options.resize='full';fails(rain,/options/);
  // For a Studio that does not know the mark, the fog has the size it would have had there.
  assert.deepEqual(withoutRoom(work(sized(.5))).cues[0].options,saved({studioScale:.5}).options);
});

test('a file of edits sets the size as the editor does',()=>{
  const dir=mkdtempSync(join(tmpdir(),'fog-size-'));
  try{
    const file=join(dir,'old.guided.json'),edits=join(dir,'edits.json'),out=join(dir,'new.guided.json');
    writeFileSync(file,serializeGuidedDocument(work(saved({studioScale:1.5}))));writeFileSync(edits,'{"studioScale":0.5,"studioOpacity":0.8}');
    const run=spawnSync(process.execPath,['tools/render.mjs','--project',file,'--cue','fog-1','--edits',edits,'--save-guided',out],{encoding:'utf8'});
    assert.equal(run.status,0,run.stderr);
    assert.deepEqual(parseGuidedDocument(readFileSync(out,'utf8')).cues[0].options,saved({studioScale:.5,studioOpacity:.8,resize:'full'}).options);
  }finally{rmSync(dir,{recursive:true,force:true});}
});
