import {test} from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {readFileSync,existsSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {RECIPES,MATERIALS,MODULES,ORIGINS,SHARED_MATERIALS,SHARED_MOTIONS,STAGES,beamReach,halvesOf,prepare,sampleOf,wholeOf} from '../src/effects/assembly/generated/kit.js';
import {LOOP,SHARED_FAMILIES,SHARED_SET,carryKit,kitCropped,kitCue,kitEffect,kitEffectId,kitEffects,kitLength,kitLost,kitMargin,kitMotion,kitOptions,kitProject,kitStrays,setKitOption} from '../src/effects/kit-materials.js';
import {boardOf,drawKitMaterial,framesOf} from '../src/effects/assembly/material.js';
import {catalog,createCatalogCueProject,createDefaultCue,createGuidedCue,compileGuidedDocument,parseGuidedDocument,serializeGuidedDocument,validateGuidedDocument} from '../src/core/guided-authoring.js';
import {renderProject} from '../src/core/runtime.js';
import {stageSource} from '../src/core/stage-sources.js';
import {addEffect,changeSettings,createEasyDocument,createStarterSkill,ownDuration,placeChoice,placeSource,replaceEffect,resetKit,usualTime,withoutRoom} from '../studio/easy/easy-model.js';
import {createLayerDocument} from '../studio/easy/layer-model.js';
import {placePreset} from '../studio/easy/material-model.js';
import {listPresets,presetCue,samePresetSettings,savePreset} from '../studio/materials/preset-library.js';
import {buildCueReadyPackage,planCueSheet} from '../studio/export/cue-ready.js';
import {needsAnswer,scaledCue} from '../src/core/sheet-fit.js';
import {basicItems,finishedEffects,kitItems,matches,ownMaterial,searchFinished} from '../studio/materials/library-items.js';
import {build,examples,pictures,viewOf} from '../tools/shared-materials/examples.mjs';
import {layerOf,outside} from '../tools/shared-materials/cuts.mjs';
import {LIGHT_MATERIALS,LIGHT_MOTIONS} from '../tools/shared-materials/lights.js';
import {WATER_FORMS,WATER_MATERIALS,WATER_MOTIONS,pearl,pip,risen} from '../tools/shared-materials/water.js';
import {VOLT_MATERIALS,VOLT_MOTIONS} from '../tools/shared-materials/volt.js';
import {ICES,ICE_MATERIALS,ICE_MOTIONS} from '../tools/shared-materials/ice.js';
import {DRIFT_FORMS,DRIFT_MATERIALS,DRIFT_MOTIONS,DRIFTS} from '../tools/shared-materials/drift.js';
import {LOOT_FORMS,LOOT_MATERIALS,LOOT_MOTIONS,LOOTS} from '../tools/shared-materials/loot.js';
import {GLYPH_FORMS,GLYPH_MATERIALS,GLYPH_MOTIONS,GLYPHS} from '../tools/shared-materials/glyph.js';
import {BEAMS,BEAM_FORMS,BEAM_MATERIALS,BEAM_MOTIONS} from '../tools/shared-materials/beam.js';
import {BLADES,BLADE_FORMS,BLADE_MATERIALS,BLADE_MOTIONS,BLADE_PATHS,bladeReach} from '../tools/shared-materials/blade.js';
import {BLOWS,BLOW_FORMS,BLOW_MATERIALS,BLOW_MOTIONS,blowReach} from '../tools/shared-materials/blow.js';
import {DUSTS,DUST_MATERIALS,DUST_MOTIONS,dustReach} from '../tools/shared-materials/dust.js';
import {FUMES,FUME_FORMS,FUME_MATERIALS,FUME_MOTIONS,fumeReach} from '../tools/shared-materials/fume.js';
import {BURNS,BURN_FORMS,BURN_MATERIALS,BURN_MOTIONS,burnReach,chunk,dart,leap,lobe} from '../tools/shared-materials/flames.js';
import {GRIT_TONES,grit,settle} from '../tools/shared-materials/earth.js';
import {FLUNG_FORMS,FLUNG_MOTIONS,flungReach,throwsDarts} from '../tools/shared-materials/flung.js';
import {COLD,SCORCH_MOTIONS,burnt,cooled,ember,scorchReach,scorched,shadeOf,sooty,warmth} from '../tools/shared-materials/scorch.js';
import {FIREWORKS,FIREWORK_FORMS,FIREWORK_MATERIALS,FIREWORK_MOTIONS,fireworkReach} from '../tools/shared-materials/firework.js';
import {BILLOWS,BILLOW_MATERIALS,BILLOW_WAYS,billowReach} from '../tools/shared-materials/billow.js';
import {SHAPES,TARS,TAR_FORMS,TAR_MATERIALS,clot,hurled,spot,sunk} from '../tools/shared-materials/tar.js';
import {ROCKS,ROCK_FORMS,ROCK_MATERIALS,ROCK_MOTIONS,chip,rockReach} from '../tools/shared-materials/rock.js';
import {differences,open,recomposed} from '../tools/shared-materials/recompose.mjs';
import {drawingOf} from '../tools/shared-materials/drawings.mjs';
import {defaultEdition} from '../src/effects/material-parts/defaults.js';
import {floorRings} from '../src/effects/ground-ring-presets.js';

const solid=rgba=>{let n=0;for(let i=3;i<rgba.length;i+=4)if(rgba[i])n++;return n;};
const alone=(id,changes={})=>placeChoice(createLayerDocument(),{type:'add',stage:'impact'},{effect:id,changes});
const same=(a,b,name)=>assert.ok(Buffer.from(a.buffer,a.byteOffset,a.byteLength).equals(Buffer.from(b.buffer,b.byteOffset,b.byteLength)),name);

test('the seventeen separate materials, the crumb, the five lights, the six of water, the three currents, the six of ice, the four that drift, the three that are picked up, the three that are written, the two of light that stands, the three of a cut, the sparks of a blow, the dust it drives, the two of smoke in the air, the six of fire that is one body, the two of stone, the warmth of a blow, the star of a firework, the dust that is cut out of a depth and the drop of tar are effects with a name of their own',()=>{
  assert.equal(MATERIALS.size??Object.keys(MATERIALS).length,17);
  assert.equal(kitEffects.length,69);
  assert.equal(new Set(kitEffects.map(e=>e.label)).size,69);
  const parents=/로켓|파이어볼|내리찍기|rocket|fireball|pound|축복|부활|분해|점멸|전송|bless|respawn|disintegrate|warp|blink/i;
  for(const effect of kitEffects){
    const {document,cueId}=alone(effect.id),cue=document.cues[0];
    assert.equal(document.cues.length,1);assert.equal(cue.id,cueId);
    assert.equal(cue.effect,effect.id);assert.deepEqual([cue.trigger,cue.attachment],['contact','snapshot']);
    const project=createCatalogCueProject(cue,document.seed);
    for(const text of [effect.id,effect.label,effect.kit.groupLabel,project.name,project.id,JSON.stringify(project.provenance)])assert.doesNotMatch(text,parents,effect.id);
  }
  const slab=kitEffect('kit-stone-slab');
  assert.equal(slab.label,'들리는 돌판');
  assert.equal(createCatalogCueProject(kitCue(slab),1).name,'들리는 돌판');
});

test('all 41 modules are movements inside a material, and no material repeats one',()=>{
  const offered=new Map();
  for(const effect of kitEffects){
    const ids=effect.kit.motions.map(m=>m.id);
    assert.equal(ids[0],LOOP);assert.equal(new Set(ids).size,ids.length);
    for(const id of ids)offered.set(id,(offered.get(id)??0)+1);
  }
  const modules=[...(MODULES.values?.()??Object.values(MODULES))];
  assert.equal(modules.length,41);
  for(const m of modules)assert.ok(offered.has(m.id),m.id);
  assert.equal([...offered.keys()].filter(id=>id!==LOOP&&!SHARED_MOTIONS.has(id)).length,41);
  // the pictures of a card are measured for every one of them
  assert.equal([...offered.values()].reduce((a,b)=>a+b),314);
});

test('a movement alone is the module of the finished effect, cell for cell',()=>{
  const box=(cells,w,h)=>{let l=w,t=h,r=-1,b=-1;for(let i=0;i<w*h;i++)if(cells[i]){const x=i%w,y=Math.floor(i/w);l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);b=Math.max(b,y);}return r<0?null:{l,t,w:r-l+1,h:b-t+1};};
  const cut=({color,w},{l,t,w:W,h:H})=>{const out=[];for(let y=0;y<H;y++)out.push(...color.subarray((t+y)*w+l,(t+y)*w+l+W));return out;};
  for(const [effect,motion,stage] of [['kit-stone-slab','plates.ground','ground'],['kit-smoke-curl','column.rocket','rocket'],['kit-fire-grain','blast.fireball','fireball'],['kit-floor-scorch','scorch.fireball','fireball']]){
    // the finished effect as it was confirmed, with everything else of it switched off
    const whole=RECIPES[stage],slot=whole.slots.find(s=>s.module===motion),plan=prepare(whole,{only:slot.id});
    const {upstream}=createCatalogCueProject({...kitCue(kitEffect(effect)),options:{...kitCue(kitEffect(effect)).options,motion,...slot.knobs}},1).params;
    const material=slot.material??MODULES.get(motion).materials[0];
    assert.equal(kitEffectId(material),effect,motion);
    const begin=STAGES[stage].events[slot.on].frame+MODULES.get(motion).since+(slot.shift??0);
    let seen=0;
    for(let n=0;n<48;n+=5){
      const own=drawKitMaterial(n,whole.seed,{...upstream,material,seed:whole.seed}),there=wholeOf(halvesOf(plan,begin+n)),a=box(own.color,own.w,own.h),b=box(there.color,there.w,there.h);
      if(!a||!b)continue;
      // what reaches the edge of the finished effect goes on outside of it, so only pictures inside are compared
      if(b.l===0||b.t===0||b.l+b.w===there.w||b.t+b.h===there.h)continue;
      seen++;assert.deepEqual([a.w,a.h],[b.w,b.h],motion+' '+n);assert.deepEqual(cut(own,a),cut(there,b),motion+' '+n);
    }
    assert.ok(seen>3,motion+' '+seen);
  }
  // and the seamless one is the sample of the kit
  const loop=drawKitMaterial(9,3,{material:'smoke.curl',motion:LOOP,tint:'fire',size:1,spread:1,amount:1,life:1,seed:3});
  same(loop.color,wholeOf(sampleOf('smoke.curl',9,{seed:3,size:1,tint:'fire'})).color,'smoke.curl');
});

test('nothing is cut off at the edge of its picture, with other seeds and larger settings too',()=>{
  const rows=kitEffects.flatMap(e=>e.kit.motions.map(m=>[e,m.id]));
  for(const [i,[effect,motion]] of rows.entries()){
    const cue=kitCue(effect);setKitOption(cue,'motion',motion);
    // each movement once with a set of its own, so that the whole table stays quick
    const [seed,size,life]=[[1,1,1],[53,1.3,1],[907,1,1.5],[4242,1,1]][i%4];
    if(kitMotion(cue).knobs?.includes('size')&&size!==1)setKitOption(cue,'size',Math.min(2,cue.options.size*size));
    if(kitMotion(cue).knobs?.includes('life')&&life!==1)setKitOption(cue,'life',life);
    cue.options.seed=seed;
    if(kitCropped(cue))continue;
    const project=createCatalogCueProject(cue,1);
    assert.ok(project.width<=512&&project.height<=512);
    let most=0;
    for(const share of [.12,.35,.6]){
      const {rgba,width,height}=renderProject(project,cue.duration*share);
      most=Math.max(most,solid(rgba));
      for(let x=0;x<width;x++)assert.ok(rgba[x*4+3]<40&&rgba[((height-1)*width+x)*4+3]<40,effect.id+' '+motion+' seed '+seed+' at the top or bottom');
      for(let y=0;y<height;y++)assert.ok(rgba[y*width*4+3]<40&&rgba[(y*width+width-1)*4+3]<40,effect.id+' '+motion+' seed '+seed+' at a side');
    }
    assert.ok(most>0,effect.id+' '+motion);
  }
});

test('a coin, a gem or a heart that ends far away is as whole as any other',()=>{
  // seeds that were cut off while the size was measured with three seeds only: [material, movement, seed, settings]
  for(const [id,motion,seed,more={}] of [['loot.coin','loot.spill',11],['loot.coin','loot.spill',21],['loot.coin','loot.spill',23],['loot.coin','loot.spill',7,{land:0,size:.4,spread:.3,life:.4}],['loot.gem','loot.spill',5,{land:0}],['loot.heart','loot.spill',41,{land:0}]]){
    const cue=kitCue(kitEffect(kitEffectId(id)));setKitOption(cue,'motion',motion);for(const [k,v] of Object.entries(more))setKitOption(cue,k,v);cue.options.seed=seed;
    assert.ok(!kitCropped(cue),id);const project=createCatalogCueProject(cue,1),{width:w,height:h}=project;assert.ok(w<=512&&h<=512,id);
    for(let n=0;n<cue.duration*30-1;n+=2){const {rgba}=renderProject(project,(n+.5)/30);let rim=0;for(let x=0;x<w;x++)rim=Math.max(rim,rgba[x*4+3],rgba[((h-1)*w+x)*4+3]);for(let y=0;y<h;y++)rim=Math.max(rim,rgba[y*w*4+3],rgba[(y*w+w-1)*4+3]);assert.ok(rim<=2,[id,motion,seed,n,rim].join(' '));}
  }
});
// A frame of a seed that was cut, for every movement in which some seeds go further than the room: [material, movement, seed, frame],
// and the size at which the last cell of its picture falls outside where it does not at the usual one.
const CUT=[
  ['kit-fire-jet','cast.rocket',41,12],['kit-flame-grain','fires.fireball',17,28],['kit-flame-clean','fires.fireball',17,28],
  ['kit-light-gash','contact.ground',18,24],['kit-spark-streak','sparks.fireball',27,22],['kit-spark-streak','sparks.rocket',23,16],
  ['kit-spark-streak','sparks.ground',43,18],['kit-spark-ember','embers.fireball',28,70],['kit-spark-ember','embers.rocket',48,64],
  ['kit-stone-facet','stones.fireball',30,52],['kit-stone-facet','stones.rocket',44,24],['kit-stone-facet','stones.ground',37,43],
  ['kit-stone-chip','stones.fireball',32,50],['kit-stone-chip','stones.rocket',44,24],['kit-stone-chip','stones.ground',33,41],
  ['kit-floor-crack','loop',11,10],['kit-floor-crack','cracks.ground',28,7],['kit-earth-crumb','crumb.rocket',44,25],['kit-glint-cross','loop',40,27],
  ['kit-glint-star','loop',40,27],['kit-glint-mote','loop',17,40],['kit-glint-broad','loop',26,29],['kit-glint-needle','loop',40,27],
  ['kit-glint-needle','glint.strike',26,2],['kit-water-drop','loop',277,36],['kit-water-drop','water.burst',11,18],['kit-water-bubble','loop',40,38],
  ['kit-volt-bolt','volt.strike',41,3],['kit-volt-bolt','volt.touch',41,0],['kit-volt-bolt','volt.burst',20,1],['kit-volt-bolt','volt.run',9,5],
  ['kit-volt-arc','loop',13,44],['kit-volt-arc','volt.burst',20,1],['kit-volt-arc','volt.run',9,5],['kit-ice-shard','ice.shatter',39,40],
  ['kit-ice-shard','ice.spray',34,25],['kit-ice-splinter','loop',27,33],['kit-ice-splinter','ice.shatter',9,32],['kit-ice-splinter','ice.spray',18,25],
  ['kit-ice-flake','ice.scatter',36,22],['kit-ice-crack','loop',20,10,1.5],['kit-drift-petal','drift.burst',10,38],['kit-drift-leaf','loop',6,5],
  ['kit-drift-leaf','drift.fall',9,114],['kit-drift-leaf','drift.toss',20,35],['kit-drift-leaf','drift.burst',43,65],
  ['kit-drift-leaf','drift.gust',41,57],['kit-drift-feather','loop',16,47],['kit-drift-feather','drift.toss',40,45],
  ['kit-drift-feather','drift.burst',20,31],['kit-drift-feather','drift.gust',26,38],['kit-drift-snow','drift.burst',4,74],
  // these six among 198 seeds, the others among 48
  ['kit-fire-torn','burst.round',77,8],['kit-smoke-curl','column.fireball',79,97],['kit-floor-crack','cracks.rocket',118,4],['kit-ice-spike','loop',103,4],['kit-drift-feather','drift.fall',90,48],['kit-loot-gem','loot.burst',76,31]];
// Those that go further than a wider spread says, and two samples that do so with a larger size: also with a seed and a frame that was cut.
const WIDE=[
  ['kit-fire-grain','wake.fireball',{spread:2},1,25],['kit-fire-torn','wake.fireball',{spread:2},16,20],['kit-smoke-grain','kick.fireball',{spread:2},2,18],
  ['kit-smoke-grain','trail.fireball',{spread:2},1,35],['kit-smoke-curl','trail.fireball',{spread:2},1,31],['kit-stone-facet','hull.rocket',{spread:1.5},5,53],
  ['kit-stone-facet','stones.fireball',{spread:1.4},21,24],['kit-stone-chip','stones.fireball',{spread:1.4},15,24],['kit-light-gash','contact.ground',{spread:1.5},7,19],
  ['kit-volt-bolt','volt.burst',{spread:1.5},14,2],['kit-volt-arc','volt.burst',{spread:1.5},14,2],['kit-ice-shard','ice.spray',{spread:2},13,11],
  ['kit-ice-splinter','ice.spray',{spread:2},7,13],['kit-ice-flake','loop',{size:2},12,20],['kit-drift-petal','loop',{size:2},10,58,2],
  ['kit-drift-feather','loop',{size:2},41,44]];
test('a new layer has room for the seeds that go furthest, and one that was saved before keeps its picture',()=>{
  const far=kitEffects.flatMap(e=>e.kit.motions.filter(m=>kitStrays({effect:e.id,options:{motion:m.id}})).map(m=>e.id+' '+m.id));
  // 58 and no more: a new movement is measured with its furthest seeds from the start, see KEPT and THROWN in tools/measure-kit-materials.mjs
  assert.equal(CUT.length,58);assert.deepEqual([...new Set([...CUT,...WIDE,...RAREST].map(([id,motion])=>id+' '+motion))].sort(),far.sort());
  for(const [id,motion,settings,seed,frame,zoom=1] of [...CUT.map(([id,motion,...rest])=>[id,motion,{},...rest]),...WIDE]){
    const old=layerOf(id,motion,settings,{saved:true,seed,zoom}),now=layerOf(id,motion,settings,{seed,zoom}),name=[id,motion,seed,JSON.stringify(settings)].join(' ');
    assert.ok(outside(old)(frame).cells>0,name+' was cut');assert.equal(outside(now)(frame).cells,0,name+' is whole');assert.ok(!kitCropped(now),name);
    // a movement of the second list has the picture of before as long as nobody widens it
    if(!CUT.some(c=>c[0]===id&&c[1]===motion))assert.deepEqual(kitProject(layerOf(id,motion)),kitProject(layerOf(id,motion,{},{saved:true})),name);
    // the place it hangs by stays where it was, and nothing that was seen before is outside now
    const [a,b]=[old,now].map(cue=>{const {width,height,duration,provenance:{renderOffset:o={x:0,y:0}}}=kitProject(cue);return {w:[-width/2-o.x,width/2-o.x],h:[-height/2-o.y,height/2-o.y],width,height,duration};});
    // but for the flames, which give up two empty pixels at the end of their board for what the furthest seeds need on the other side
    assert.ok(b.w[0]<=a.w[0]&&b.w[1]>=a.w[1]-(motion==='fires.fireball'?2:0)&&b.h[0]<=a.h[0]&&b.h[1]>=a.h[1]&&b.width<=512&&b.height<=512,name);assert.equal(a.duration,b.duration);assert.ok(Number.isInteger(b.w[0]-a.w[0])&&Number.isInteger(b.h[0]-a.h[0]),name);
  }
});
test('only what is added from now on asks for that room, and nothing but a person changes it afterwards',()=>{
  const marked=kitEffects.filter(e=>createDefaultCue(e.id).options.margin).map(e=>e.kit.id),rare=kitEffects.filter(e=>kitMargin(e.id)==='wide').map(e=>e.kit.id);
  assert.deepEqual(rare,['fire.ball','flame.grain','flame.clean','glint.cross','glint.star','glint.mote','volt.arc','ice.shard','drift.petal','drift.leaf']);
  assert.equal(marked.length,34);assert.deepEqual(['fire.jet','loot.coin','stone.slab','drift.leaf'].map(id=>marked.includes(id)),[true,false,false,true]);
  for(const e of kitEffects){assert.ok(!('margin' in createGuidedCue(e.id).options),e.id);assert.equal(createDefaultCue(e.id).options.margin,kitMargin(e.id));}
  const fresh=alone('kit-stone-chip',{motion:'stones.ground'}).document,[cue]=fresh.cues,saved=structuredClone(fresh);delete saved.cues[0].options.margin;
  assert.equal(cue.options.margin,'full');
  // opened, saved, changed and put back to the usual settings, either one stays what it is
  for(const [doc,margin] of [[fresh,'full'],[saved,undefined]]){
    const again=parseGuidedDocument(serializeGuidedDocument(doc));assert.deepEqual(again,JSON.parse(JSON.stringify(doc)));
    for(const step of [d=>changeSettings(d,cue.id,{motion:LOOP}),d=>changeSettings(d,cue.id,{motion:'stones.ground',spread:1.4}),d=>resetKit(d,cue.id)])assert.equal(step(again).options.margin,margin);
    assert.equal(again.cues[0].options.spread,1);
  }
  // the picture of the saved one is the picture of the bare layer
  assert.deepEqual(createCatalogCueProject(saved.cues[0],1),createCatalogCueProject(layerOf('kit-stone-chip','stones.ground',{},{saved:true}),1));
  // both beside each other in one work, at the same place
  const both=structuredClone(saved);both.cues.push({...structuredClone(cue),id:'new'});
  const [a,b]=compileGuidedDocument(both).recipe.assets.map(x=>x.project);assert.ok(b.width>a.width);
  // what takes the place of a layer is a new one, also when it is the same material again
  for(const [effect,margin] of [['kit-stone-chip','full'],['kit-ice-splinter','full'],['kit-ice-shard','wide']])assert.equal(replaceEffect(saved,cue.id,effect).document.cues[0].options.margin,margin);
  assert.ok(!('margin' in replaceEffect(fresh,cue.id,'kit-stone-slab').document.cues[0].options));
  // the word is that of the materials that need it. Ten of them have a second one, and all but the ball of fire, which had none before, keep the first if they were saved with it
  for(const [effect,margin] of [['kit-stone-slab','full'],['kit-loot-coin','full'],['kit-stone-chip','half'],['kit-stone-chip',true],['kit-stone-chip','wide'],['kit-glyph-ring','full'],['kit-drift-leaf','half'],['kit-fire-ball','full']]){
    const bad=alone(effect).document;bad.cues[0].options.margin=margin;assert.throws(()=>validateGuidedDocument(bad),undefined,effect+' '+margin);
  }
  // for a Studio that knows neither word there is a copy without them, and the work itself keeps its own
  const work=structuredClone(both);work.cues.push({...alone('kit-drift-leaf').document.cues[0],id:'leaf'});const older=withoutRoom(work);
  assert.deepEqual(work.cues.map(c=>c.options.margin),[undefined,'full','wide']);assert.ok(older.cues.every(c=>!('margin' in c.options)));
  assert.deepEqual(older,JSON.parse(JSON.stringify(work,(key,value)=>key==='margin'?undefined:value)));assert.deepEqual(parseGuidedDocument(serializeGuidedDocument(older)),older);
});
// Of the movements in which one seed in some hundred goes further than the furthest of 300: a seed and a frame that were cut in a layer with the first word,
// and the place and the size that such a layer keeps: [material, movement, seed, frame, width, height, settings]. The last four only cut something with other settings
// than the usual ones, and the ball of fire had no word at all.
const RAREST=[['kit-flame-grain','fires.fireball',799,51,512,218],['kit-flame-clean','fires.fireball',503,40,512,218],['kit-volt-arc','loop',518,17,90,66],['kit-ice-shard','ice.shatter',1914,20,314,134],['kit-drift-petal','drift.burst',433,74,172,164],['kit-drift-leaf','loop',341,20,84,86],
  ['kit-glint-mote','glint.rise',25,29,110,222,{spread:2}],['kit-glint-cross','glint.rise',25,29,110,220,{spread:2}],['kit-glint-star','glint.rise',262,26,110,222,{spread:2}],['kit-fire-ball','cast.fireball',36,20,158,156,{spread:1.5}]];
test('the few seeds that go further still are whole in a new layer, and a layer from before keeps its size',()=>{
  for(const [id,motion,seed,frame,width,height,settings={}] of RAREST){
    const now=layerOf(id,motion,settings,{seed}),was=structuredClone(now);if(id==='kit-fire-ball')delete was.options.margin;else was.options.margin='full';const flame=motion==='fires.fireball',name=id+' '+motion;
    assert.equal(now.options.margin,'wide');assert.ok(outside(was)(frame).cells>0,name+' was cut');
    const p=kitProject(was);assert.deepEqual([p.width,p.height],[width,height],name+' as saved');
    const lost=outside(now)(frame);
    // The flames need 513 pixels and a picture has 512: half a pixel at the very edge, where nothing is left but the last of a glow. The panel says so.
    if(flame){assert.ok(lost.far<=.5&&!lost.strongest,name);assert.deepEqual([kitLost(now),kitLost(was),kitCropped(now)],[.5,2.5,false]);assert.equal(kitLost(layerOf(id,motion,{},{seed,zoom:.95})),0);}
    else{assert.equal(lost.cells,0,name+' is whole');assert.equal(kitLost(now),0,name);assert.ok(kitLost(was)>0||id==='kit-fire-ball',name);}
  }
});
test('a sheet that cannot hold a new layer is a question, and one of a saved layer is made as before',async()=>{
  const of=(id,motion,settings,rest)=>({...createLayerDocument(),cues:[{...layerOf(id,motion,settings,rest),attachment:'snapshot'}]});
  // the six settings that the room takes past a limit, which is the area of one sheet for all but the third of the leaves: that one is only wider
  // than 4096 pixels. The last two say whether the sheet lay within 4096 before, and whether it still has every frame.
  for(const [id,motion,settings,zoom,fitted,all] of [['kit-flame-grain','fires.fireball',{},1.5,false,false],['kit-flame-clean','fires.fireball',{},1.5,false,false],['kit-drift-leaf','drift.fall',{size:1.3},1.5,true,false],
    ['kit-drift-leaf','drift.burst',{size:1.3},2,true,false],['kit-drift-leaf','drift.toss',{size:1.3},2,true,true],['kit-drift-feather','drift.toss',{life:1.6},2,false,false]]){
    const now=of(id,motion,settings,{zoom}),was=of(id,motion,settings,{zoom,saved:true}),name=[id,motion].join(' ');
    assert.deepEqual([needsAnswer(now.cues[0]),needsAnswer(was.cues[0])],[true,false]);
    const plan=planCueSheet(now,now.cues[0]);assert.equal(plan.whole,false,name);assert.ok(plan.scaled.scale>=.5&&plan.scaled.scale<1,name);
    assert.ok(Math.max(plan.scaled.width,plan.scaled.height)<=4096);
    const before=planCueSheet(was,was.cues[0]);assert.deepEqual([before.whole,before.frameCount===before.requestedFrames,plan.frameCount===plan.requestedFrames],[fitted,true,all],name+' as saved');
    // to stop there is to have made nothing
    const stop=Error('stopped');let drawn=0,seen;
    await assert.rejects(buildCueReadyPackage(now,now.cues[0].id,()=>{drawn++;},{onLayout(report){seen=report;throw stop;}}),stop);
    assert.equal(drawn,0);assert.deepEqual([seen.whole,seen.frameCount,seen.requestedFrames,seen.scaled],[plan.whole,plan.frameCount,plan.requestedFrames,plan.scaled]);
  }
  // what is written came after the question: it needs no such room and asks all the same, and what fits is made without a word
  for(const [id,motion,settings,zoom,whole] of [['kit-glyph-rune','glyph.draw',{tilt:1,spread:2,size:2,life:1.6},2,false],['kit-glyph-ring','glyph.turn',{tilt:1,spread:1.5},2,false],['kit-glyph-ring','glyph.draw',{tilt:1,spread:1.5},1.5,true]]){
    const now=of(id,motion,settings,{zoom}),plan=planCueSheet(now,now.cues[0]);
    assert.deepEqual([now.cues[0].options.margin,needsAnswer(now.cues[0]),plan.whole],[undefined,true,whole],id+' '+motion);
    if(!whole)assert.ok(plan.scaled.scale>=.5&&Math.max(plan.scaled.width,plan.scaled.height)<=4096,id+' '+motion);
  }
  // a shaft of light likewise, and with it what is longer than a picture may be is said before anything is made
  for(const [id,motion,settings,zoom,whole,cropped] of [['kit-beam-shaft','beam.stand',{tall:2,turn:45,size:2},1.5,false,false],['kit-beam-shaft','beam.strike',{tall:2},2,true,true],['kit-beam-hoop','beam.climb',{},1,true,false]]){
    const now=of(id,motion,settings,{zoom}),plan=planCueSheet(now,now.cues[0]);
    assert.deepEqual([now.cues[0].options.margin,needsAnswer(now.cues[0]),plan.whole,kitCropped(now.cues[0]),kitLost(now.cues[0])>0],[undefined,true,whole,cropped,cropped],id+' '+motion);
  }
  // smaller than the smallest size of the setting is no answer
  assert.equal(scaledCue(layerOf('kit-stone-chip','stones.ground',{},{zoom:.6}),.7),null);
});
test('settings of my materials say nothing about the room, which is that of the layer',()=>{
  const map=new Map(),storage={get length(){return map.size;},key:i=>[...map.keys()][i],getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,v),removeItem:k=>map.delete(k)};
  const cue=alone('kit-drift-leaf',{motion:'drift.burst',spread:1.2}).document.cues[0],bare=structuredClone(cue);delete bare.options.margin;
  savePreset(storage,'잎',cue);const [item]=listPresets(storage).items,preset=presetCue(item,1);
  assert.ok(!('margin' in item.entries[0].options),'an older Studio reads it too');assert.ok(samePresetSettings(preset,bare)&&samePresetSettings(preset,cue));
  const layer=placePreset(createLayerDocument(),{type:'add',stage:'impact'},preset).document;assert.equal(layer.cues[0].options.margin,'wide');
  const saved=structuredClone(layer),id=layer.cues[0].id;delete saved.cues[0].options.margin;
  for(const doc of [layer,saved])assert.equal(placePreset(doc,{type:'apply',cueId:id},preset).document.cues[0].options.margin,doc.cues[0].options.margin);
  assert.equal(placePreset(saved,{type:'replace',cueId:id},preset).document.cues[0].options.margin,'wide');
});
test('a layer keeps its settings through a file and refuses wrong ones',()=>{
  const {document}=alone('kit-smoke-curl',{motion:'column.rocket',tint:'blue'});
  setKitOption(document.cues[0],'spread',1.3);document.cues[0].options.opacity=.7;
  const again=parseGuidedDocument(serializeGuidedDocument(document));
  assert.deepEqual(again,JSON.parse(JSON.stringify(document)));
  assert.equal(compileGuidedDocument(again).recipe.assets[0].project.params.upstream.motion,'column.rocket');
  for(const [key,value] of [['motion','blast.rocket'],['motion',''],['tint','pink'],['size',9],['seed',1.5],['opacity',2],['color','#ffffff']]){
    const bad=structuredClone(again);bad.cues[0].options[key]=value;
    assert.throws(()=>validateGuidedDocument(bad),undefined,key+' '+value);
  }
});

test('the time of a layer follows its movement until somebody sets another one',()=>{
  const cue=kitCue(kitEffect('kit-fire-torn'));
  assert.equal(cue.duration,2);
  setKitOption(cue,'motion','burst.round');
  const once=cue.duration;assert.ok(once<1);
  setKitOption(cue,'life',1.5);assert.ok(cue.duration>once);assert.equal(cue.duration,kitLength(cue.options));
  cue.duration=.5;setKitOption(cue,'life',1);assert.equal(cue.duration,.5);
  assert.ok(!kitOptions(kitEffect('kit-fire-torn'),{motion:LOOP}).some(o=>o.key==='spread'),'a setting without effect is not offered');
});

// The two ways that lost a chosen time: 0.75 seconds became 1.2 with another movement and 3.0333 with another material.
test('a chosen time stays with another movement, another material and both at once',()=>{
  const {document}=alone('kit-stone-slab'),[cue]=document.cues,lengths={};
  cue.duration=.75;
  assert.equal(ownDuration(document,cue),.75);
  for(const effect of kitEffects)for(const {id:motion} of effect.kit.motions){
    const next=placeChoice(document,{type:'replace',cueId:cue.id},{effect:effect.id,changes:{motion}}).document.cues[0];
    assert.deepEqual([next.effect,next.options.motion,next.duration],[effect.id,motion,.75]);
    lengths[effect.id+' '+motion]=kitLength(next.options);
  }
  assert.deepEqual([lengths['kit-stone-slab plates.ground'],lengths['kit-earth-crumb crumb.ground']],[1.2,3.0333]);
  // the panel of a layer, step by step and back
  const work=structuredClone(document);
  for(const changes of [{motion:'plates.ground'},{life:1.5},{motion:LOOP,life:1},{tint:'blue'}])assert.equal(changeSettings(work,cue.id,changes).duration,.75);
  // a time that happens to be the usual one of something else on the way is still the chosen one
  const slab=alone('kit-stone-slab',{motion:'plates.ground'}).document;slab.cues[0].duration=2;
  assert.equal(placeChoice(slab,{type:'replace',cueId:slab.cues[0].id},{effect:'kit-earth-crumb',changes:{motion:'crumb.ground'}}).document.cues[0].duration,2);
  assert.equal(changeSettings(slab,slab.cues[0].id,{motion:LOOP,life:1.5}).duration,2);
  // and the document itself is not touched by any of that
  assert.deepEqual([document.cues[0].duration,document.cues[0].effect],[.75,'kit-stone-slab']);
});

test('the usual time follows the movement and the material, and comes back when it is asked for',()=>{
  const {document}=alone('kit-stone-slab'),id=document.cues[0].id,time=changes=>changeSettings(document,id,changes).duration;
  assert.deepEqual([time({motion:'plates.ground'}),time({motion:LOOP})],[1.2,2]);
  const crumb=placeChoice(document,{type:'replace',cueId:id},{effect:'kit-earth-crumb',changes:{motion:'crumb.ground'}}).document;
  assert.equal(crumb.cues[0].duration,3.0333);
  assert.equal(replaceEffect(crumb,id,'kit-stone-slab').document.cues[0].duration,2);
  // chosen, then the usual one again: from then on it follows
  crumb.cues[0].duration=.75;assert.equal(usualTime(crumb,crumb.cues[0]).duration,3.0333);
  crumb.cues[0].duration=3.0333;assert.equal(ownDuration(crumb,crumb.cues[0]),null);
  assert.equal(changeSettings(crumb,id,{motion:LOOP}).duration,2);
  // a finished effect and an extracted part in the place of a material, and the other way round
  for(const effect of ['pixelfx-moves-ground-pound','pixelfx-impacts-hit-spark','part-smoke']){
    const usual=addEffect(createLayerDocument(),effect,'impact').document;
    const there=replaceEffect(document,id,effect).document;
    assert.equal(there.cues[0].duration,usual.cues[0].duration,effect);
    assert.equal(placeChoice(there,{type:'replace',cueId:id},{effect:'kit-stone-slab',changes:{motion:'plates.ground'}}).document.cues[0].duration,1.2,effect);
    there.cues[0].duration=.45;
    const back=placeChoice(there,{type:'replace',cueId:id},{effect:'kit-stone-slab',changes:{motion:'plates.ground'}}).document;
    assert.equal(back.cues[0].duration,.45,effect);
    assert.equal(replaceEffect(back,id,effect).document.cues[0].duration,.45,effect);
  }
  // two finished effects keep the time as before
  const spark=addEffect(createLayerDocument(),'pixelfx-impacts-hit-spark','impact').document;
  assert.equal(replaceEffect(spark,spark.cues[0].id,'pixelfx-moves-ground-pound').document.cues[0].duration,spark.cues[0].duration);
});

test('a layer that flies until the end goes on doing so, and only a round that nobody chose follows',()=>{
  const flight=()=>addEffect(createEasyDocument(),'kit-fire-ball','travel').document,at=d=>d.cues.at(-1);
  for(const change of [d=>changeSettings(d,at(d).id,{motion:'body.fireball'}),d=>at(placeChoice(d,{type:'replace',cueId:at(d).id},{effect:'kit-spark-streak',changes:{motion:'sparks.fireball'}}).document)]){
    const usual=change(flight()),length=kitLength(usual.options);assert.notEqual(length,2);
    assert.deepEqual([usual.untilEnd,usual.cycle,usual.duration],[true,length,length]);
    const own=flight();Object.assign(at(own),{cycle:.5,duration:.8});
    const kept=change(own);assert.deepEqual([kept.untilEnd,kept.cycle,kept.duration],[true,.5,.8]);
  }
  // the first projectile of a new skill flies with the round of its own effect
  const starter=createStarterSkill(),swapped=placeChoice(starter,{type:'replace',cueId:'fireball-1'},{effect:'kit-fire-ball'}).document.cues[0];
  assert.deepEqual([swapped.untilEnd,swapped.cycle,swapped.duration],[true,2,2]);
  // one part of a scene is as long as the scene says
  const area={...createEasyDocument(),scene:{type:'area',duration:.8},cues:[]},held=addEffect(area,'kit-smoke-grain','travel').document;
  assert.deepEqual([held.cues[0].duration,ownDuration(held,held.cues[0])],[.8,null]);
  assert.equal(changeSettings(held,held.cues[0].id,{motion:'column.fireball'}).duration,kitLength(held.cues[0].options));
  assert.equal(changeSettings(held,held.cues[0].id,{motion:LOOP}).duration,.8);
});

test('a chosen time is in the file, in the picture and in the timetable of the sheet',()=>{
  const {document}=alone('kit-stone-slab',{motion:'plates.ground'}),long=structuredClone(document);
  document.cues[0].duration=.75;
  const again=parseGuidedDocument(serializeGuidedDocument(document)),project=createCatalogCueProject(again.cues[0],again.seed),whole=createCatalogCueProject(long.cues[0],long.seed);
  assert.equal(again.cues[0].duration,.75);assert.equal(project.duration,.75);assert.equal(whole.duration,1.2);
  // shorter, not faster: every picture is the one of the same moment
  for(const frame of [0,7,15,22])same(renderProject(project,(frame+.5)/30).rgba,renderProject(whole,(frame+.5)/30).rgba,'frame '+frame);
});

test('one material in the place of another keeps the movement, the time, the place and the common settings',()=>{
  const {document}=alone('kit-smoke-curl',{motion:'column.fireball'}),cue=document.cues[0];
  Object.assign(cue,{delay:.4,offsetX:12});cue.options.spread=1.2;
  const next=replaceEffect(document,cue.id,'kit-smoke-grain').document.cues[0];
  assert.equal(next.effect,'kit-smoke-grain');assert.deepEqual([next.delay,next.offsetX,next.duration],[.4,12,cue.duration]);
  assert.equal(next.options.motion,'column.fireball');assert.equal(next.options.spread,1.2);
  // one that cannot move that way starts with its seamless movement
  assert.equal(replaceEffect(document,cue.id,'kit-stone-slab').document.cues[0].options.motion,LOOP);
  assert.equal(carryKit(kitCue(kitEffect('kit-earth-crumb')).options,kitEffect('kit-stone-chip'),kitEffect('kit-earth-crumb')).size,1);
  // and an ordinary layer takes a material and gives it back
  const swapped=placeChoice(document,{type:'replace',cueId:cue.id},{effect:'part-smoke'}).document;
  assert.equal(swapped.cues[0].delay,.4);
  assert.equal(placeChoice(swapped,{type:'replace',cueId:cue.id},{effect:'kit-fire-torn',changes:{motion:'burst.round'}}).document.cues[0].options.motion,'burst.round');
});

test('a seamless material flies as long as its owner, one with an end plays once',()=>{
  const skill=createEasyDocument(),loop=addEffect(skill,'kit-fire-ball','travel').document.cues.at(-1);
  assert.deepEqual([loop.untilEnd,loop.cycle,loop.attachment],[true,2,'follow']);
  const once=placeChoice(skill,{type:'add',stage:'travel'},{effect:'kit-spark-streak',changes:{motion:'sparks.fireball'}}).document.cues.at(-1);
  assert.equal(once.untilEnd,undefined);assert.equal(once.duration,kitLength(once.options));
});

test('settings of a separate material are kept as 내 재료 and come back',()=>{
  const map=new Map(),storage={get length(){return map.size;},key:i=>[...map.keys()][i],getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,v),removeItem:k=>map.delete(k)};
  const cue=alone('kit-smoke-grain',{motion:'column.rocket',tint:'violet'}).document.cues[0];
  savePreset(storage,'보라 연기',cue);
  const [item]=listPresets(storage).items;
  assert.equal(item.effect,'kit-smoke-grain');
  const placed=placePreset(createLayerDocument(),{type:'add',stage:'impact'},{effect:item.effect,duration:item.entries[0].duration,options:item.entries[0].options}).document.cues[0];
  assert.deepEqual(placed.options,cue.options);assert.equal(placed.duration,cue.duration);
});

test('the common set is what several finished effects are drawn with, and what was taken out of several of them',()=>{
  assert.equal(SHARED_SET.length,64);
  assert.deepEqual(SHARED_FAMILIES.flatMap(f=>f.materials).sort(),[...SHARED_SET].sort());
  assert.deepEqual([...SHARED_MATERIALS.keys()],['earth.crumb','glint.cross','glint.star','glint.mote','glint.broad','glint.needle',
    'water.drop','water.ring','water.crown','water.stem','water.foam','water.bubble','volt.bolt','volt.arc','volt.wrap','ice.shard','ice.splinter','ice.spike','ice.flake','ice.crack','ice.frost','drift.petal','drift.leaf','drift.feather','drift.snow','loot.coin','loot.gem','loot.heart','glyph.rune','glyph.star','glyph.ring','beam.shaft','beam.hoop','blade.cut','blade.echo','blade.sliver','blow.spark','blow.warmth','dust.roll','fume.cloud','fume.band','burn.fork','burn.layer','burn.puff','burn.log','burn.ember','burn.cloud','rock.hewn','rock.pebble','firework.comet','billow.hewn','tar.drop']);
  const modules=[...MODULES.values()];
  for(const id of SHARED_SET.filter(id=>!SHARED_MATERIALS.has(id))){
    // by the modules of the assembly kit, or by the other effects it was put back into (the test below does that)
    const {motions,also}=kitEffect(kitEffectId(id)).kit,users=new Set([...motions.filter(m=>m.usedBy).map(m=>m.usedBy),...also]);
    assert.ok(users.size>=2,id+' '+[...users]);
  }
  assert.ok(modules.length);assert.ok(Object.keys(ORIGINS).length>=3);
});

// Every brush of the assembly kit that is found in another effect, every light, every piece of water or ice, every current, everything that drifts, that is picked up, that is written, that stands as light, that is left by a blade, that flies off a blow, that one drives over the floor, that hangs in the air as smoke, that burns as one body, that is cut out of rock, that a firework throws, that is cut out of a depth as dust and that drips as tar is one that several confirmed drawings had written out for themselves: with the shared piece in its place each of them stays as it is.
test('the confirmed drawings are the same, cell for cell, with the shared pieces in the place of their own',async()=>{
  const users=new Map([...LIGHT_MATERIALS,...WATER_MATERIALS,...VOLT_MATERIALS,...ICE_MATERIALS,...DRIFT_MATERIALS,...LOOT_MATERIALS,...GLYPH_MATERIALS,...BEAM_MATERIALS,...BLADE_MATERIALS,...BLOW_MATERIALS,...DUST_MATERIALS,...FUME_MATERIALS,...BURN_MATERIALS,...ROCK_MATERIALS,...FIREWORK_MATERIALS,...BILLOW_MATERIALS,...TAR_MATERIALS].map(m=>[m.name,new Set()])),wet=new Map([...WATER_MATERIALS,...VOLT_MATERIALS,...ICE_MATERIALS,...DRIFT_MATERIALS,...LOOT_MATERIALS,...GLYPH_MATERIALS,...BEAM_MATERIALS,...BLADE_MATERIALS,...BLOW_MATERIALS,...DUST_MATERIALS,...FUME_MATERIALS,...BURN_MATERIALS,...ROCK_MATERIALS,...FIREWORK_MATERIALS,...BILLOW_MATERIALS,...TAR_MATERIALS].map(m=>[m.name,kitEffect(kitEffectId(m.id)).kit.from])),ways=new Set(),kit=new Map(kitEffects.filter(e=>!wet.has(e.label)&&!LIGHT_MATERIALS.some(m=>m.name===e.label)).map(e=>[e.label,{from:e.kit.from,effects:new Set()}]));
  // the ring of a blow is a basic material: it has the name of its card, and the shape on it the effects it was put back into
  users.set('지면 고리',new Set());wet.set('지면 고리',floorRings[0].from);
  for(const work of recomposed){
    const {id}=finishedEffects.find(e=>e.source===work.effect);
    // the drawing that is taken is the one the finished effect shows; one of layers is made by the library itself, as it is by default
    // but the landing: the dust is in the second of its drawings, and it does not count as one of those the table calls 적용
    if(work.edition)assert.ok(work.effect==='impacts/heavy-landing'&&work.edition!==defaultEdition(id)&&defaultEdition('extracted-heavy-landing-sim-dust')===work.edition,work.effect);
    if(!work.layers)assert.equal(drawingOf(id,defaultEdition(id)),work.file,work.effect);
    for(const use of work.uses.split(' · '))(users.get(use)??kit.get(use)?.effects)?.add(work.effect)??ways.add(use);
    const {original,composed,without}=await open(work);let theirs=0;
    for(const n of work.at??[.2,.45,.6,.8].map(share=>Math.floor(work.frames*share))){
      const drawn=original.render(n,11);
      assert.deepEqual(differences(drawn,composed.render(n,11)),{cells:0,most:0},work.effect+' '+n);
      theirs+=differences(drawn,without.render(n,11)).cells;
    }
    // the least of it is the glint on the orb of experience: some seven cells, and six pictures of a round have it
    assert.ok(theirs>25,work.effect+' '+theirs);
  }
  // The lumps the thrown lance breaks into are drawn with the brush of the stone as it is: nothing to put back, but the ice is found by that lance too.
  users.get('얼음 조각').add('moves/ice-lance-throw');
  // a light is in four of them at least, a piece of water or ice, a current, what drifts, what is picked up, what is written, a light that stands, a mark of a cut, a spark of a blow, its dust, smoke in the air, a fire, a stone, the star of a firework, a heap of cut dust or a drop of tar in two, and those are the ones it can be searched by
  for(const [name,effects] of users){assert.ok(effects.size>=(wet.has(name)?2:4),name+' '+[...effects]);if(wet.has(name))assert.deepEqual([...effects].sort(),[...wet.get(name)].sort(),name);}
  for(const {id,name} of LIGHT_MATERIALS)for(const effect of kitEffect(kitEffectId(id)).kit.also)assert.ok(users.get(name).has(effect),name+' '+effect);
  // and a brush of the kit can be searched by every effect it was put back into, and by no other
  for(const [name,{from,effects}] of kit)assert.deepEqual([...effects].sort(),[...from].sort(),name);
  assert.deepEqual([...ways].sort(),LIGHT_MOTIONS.map(m=>m.name).sort());
});

test('each of the 241 other finished effects has one verdict, and the table that says so is up to date',()=>{
  const r=spawnSync(process.execPath,['tools/shared-materials/survey.mjs','--check'],{encoding:'utf8',cwd:new URL('../',import.meta.url)});
  assert.equal(r.status,0,r.stderr);assert.match(r.stdout,/^241 effects/);
});

test('a light has colours of its own, no fire to be lit by, and a movement without an end repeats without a seam',()=>{
  for(const id of SHARED_FAMILIES.find(f=>f.id==='light').materials.map(kitEffectId)){
    const effect=kitEffect(id),keys=effect.options.map(o=>o.key),tint=effect.options.find(o=>o.key==='tint');
    assert.ok(!keys.includes('warm'));assert.deepEqual([tint.label,tint.values],['빛색',['gold','mint','blue','violet','pink']]);
    const cue=kitCue(effect),sifts=effect.kit.motions.some(m=>m.id==='glint.sift');setKitOption(cue,'motion',sifts?'glint.sift':LOOP);assert.equal(cue.duration,sifts?3:2);
    const draw=(n,tint=cue.options.tint)=>drawKitMaterial(n,7,{...cue.options,material:effect.kit.id,seed:7,tint}).color;
    same(draw(0),draw(sifts?90:60),id);assert.ok(!Buffer.from(draw(5).buffer).equals(Buffer.from(draw(5,cue.options.tint==='blue'?'pink':'blue').buffer)),id);
    // the light goes with the colour, and a colour of fire is none of a light
    const wrong=alone(id).document;wrong.cues[0].options.tint='fire';assert.throws(()=>validateGuidedDocument(wrong));
  }
  // from one light to another the colour stays, from smoke to light it starts with the usual one
  const violet=alone('kit-glint-star',{tint:'mint',motion:'glint.burst'}),next=replaceEffect(violet.document,violet.cueId,'kit-glint-cross').document.cues[0];
  assert.deepEqual([next.options.tint,next.options.motion],['mint','glint.burst']);
  const smoke=alone('kit-smoke-curl',{tint:'violet'});
  assert.equal(replaceEffect(smoke.document,smoke.cueId,'kit-glint-cross').document.cues[0].options.motion,LOOP);
});

test('the later settings of the lights: only where they do something, and a layer from before them stays as it was',()=>{
  const offered=(id,motion)=>kitOptions(kitEffect(id),{motion}).map(o=>o.key).filter(k=>['form','tail','turn','edge'].includes(k));
  // A new layer shows what the material is for: only those whose resting picture says less, or is like that of another one, begin otherwise.
  assert.deepEqual(kitEffects.map(e=>[e.id,kitCue(e).options.motion]).filter(([,m])=>m!==LOOP),[['kit-glint-broad','glint.flash'],['kit-glint-needle','glint.dart'],
    ['kit-water-drop','water.burst'],['kit-water-ring','water.spread'],['kit-water-crown','water.splash'],['kit-volt-bolt','volt.strike'],['kit-volt-arc','volt.linger'],['kit-volt-wrap','volt.circle'],
    ['kit-ice-shard','ice.shatter'],['kit-ice-splinter','ice.spray'],['kit-ice-spike','ice.march'],['kit-ice-flake','ice.scatter'],['kit-ice-crack','ice.fracture'],['kit-ice-frost','ice.creep'],
    ['kit-drift-petal','drift.burst'],['kit-drift-leaf','drift.toss'],['kit-drift-feather','drift.burst'],['kit-drift-snow','drift.fall'],['kit-loot-coin','loot.spill'],['kit-loot-gem','loot.spill'],['kit-loot-heart','loot.beat'],['kit-glyph-rune','glyph.draw'],['kit-glyph-star','glyph.draw'],['kit-glyph-ring','glyph.draw'],['kit-beam-shaft','beam.burst'],['kit-beam-hoop','beam.climb'],['kit-blade-cut','blade.slash'],['kit-blade-echo','blade.linger'],['kit-blade-sliver','blade.peel'],['kit-blow-spark','blow.ahead'],['kit-blow-warmth','blow.flare'],['kit-dust-roll','dust.press'],['kit-fume-cloud','fume.burst'],['kit-fume-band','fume.trail'],['kit-burn-fork','burn.trail'],['kit-burn-layer','burn.flare'],['kit-burn-puff','burn.fling'],['kit-burn-ember','burn.waft'],['kit-burn-cloud','burn.roll'],['kit-rock-hewn','rock.heave'],['kit-rock-pebble','rock.fling'],['kit-firework-comet','firework.palm'],['kit-billow-hewn','dust.heave'],['kit-tar-drop','tar.leap']]);
  assert.deepEqual([kitCue(kitEffect('kit-glint-needle')).duration,kitCue(kitEffect('kit-glint-broad')).duration],[.2666,.3333]);
  assert.deepEqual(offered('kit-glint-cross',LOOP),['edge']);assert.deepEqual(offered('kit-glint-star',LOOP),['form','edge']);
  assert.deepEqual(offered('kit-glint-mote','glint.burst'),['form','tail','edge']);assert.deepEqual(offered('kit-glint-mote','glint.rise'),['form','edge']);
  assert.deepEqual(offered('kit-glint-broad','glint.flash'),['form','turn','edge']);assert.deepEqual(offered('kit-glint-cross','glint.flash'),['edge']);
  assert.deepEqual(offered('kit-glint-needle','glint.fan'),['form','turn','edge']);assert.deepEqual(offered('kit-smoke-curl',LOOP),[]);
  // each of them changes the picture
  const picture=(id,options)=>{const cue=kitCue(kitEffect(id));for(const [k,v] of Object.entries(options))setKitOption(cue,k,v);const p=createCatalogCueProject(cue,1);return [p,renderProject(p,4.5/30).rgba];};
  const differ=(id,options,key,values)=>{const seen=new Set([undefined,...values].map(v=>Buffer.from(picture(id,{...options,...(v===undefined?{}:{[key]:v})})[1].buffer).toString('base64')));assert.equal(seen.size,values.length+1,id+' '+key);};
  differ('kit-glint-star',{size:2},'form',['square','solid']);differ('kit-glint-needle',{motion:'glint.dart'},'form',['thorn']);
  differ('kit-glint-mote',{motion:'glint.burst'},'tail',[.5,3]);differ('kit-glint-needle',{motion:'glint.fan'},'turn',[-90,45]);differ('kit-glint-broad',{motion:'glint.flash'},'turn',[-20,45]);differ('kit-glint-cross',{motion:'glint.flash'},'edge',[.5,1]);
  // turned, nothing of it is cut off
  for(const [id,motion] of [['kit-glint-needle','glint.flash'],['kit-glint-broad','glint.sweep'],['kit-glint-needle','glint.fan']])for(const turn of [-135,45,180]){
    const [{width,height},rgba]=picture(id,{motion,turn,size:1.5,edge:1});
    for(let x=0;x<width;x++)assert.ok(!rgba[x*4+3]&&!rgba[((height-1)*width+x)*4+3],id+' '+turn);for(let y=0;y<height;y++)assert.ok(!rgba[y*width*4+3]&&!rgba[(y*width+width-1)*4+3],id+' '+turn);
  }
  // a file saved before: it opens, has the usual values from then on, and is drawn and exported as before
  const {document}=alone('kit-glint-star',{motion:'glint.burst',tint:'gold'}),old=JSON.parse(serializeGuidedDocument(document));
  for(const key of ['form','tail','edge'])delete old.cues[0].options[key];
  validateGuidedDocument(old);
  const before=createCatalogCueProject(old.cues[0],1),opened=parseGuidedDocument(JSON.stringify(old));
  assert.deepEqual(opened,document);assert.deepEqual(createCatalogCueProject(opened.cues[0],1),before);
  assert.deepEqual(Object.keys(before.params.upstream),['seed','material','motion','tint','size','spread','amount','life','warm']);
  for(const [key,value] of [['form','leaf'],['tail',9],['edge',-1],['turn',400]]){const bad=structuredClone(document);bad.cues[0].options[key]=value;assert.throws(()=>validateGuidedDocument(bad),undefined,key);}
});

test('water has colours, forms and settings of its own, falls in its own time, and ends or closes by itself',()=>{
  const ids=WATER_MATERIALS.map(m=>m.id),own=['form','tail','land','turn','edge'];
  assert.deepEqual(SHARED_FAMILIES.find(f=>f.id==='water').materials,[...ids,'tar.drop']); // the thick drop is with them and has a test of its own
  const picture=(id,options,n=7)=>{const cue=kitCue(kitEffect(id));for(const [k,v] of Object.entries(options))setKitOption(cue,k,v);const p=createCatalogCueProject(cue,1);return [p,renderProject(p,(n+.5)/30).rgba,cue];};
  const cells=(material,motion,n,o={})=>drawKitMaterial(n,3,{material,motion,size:1,spread:1,amount:1,life:1,...o}),lit=f=>f.color.some(v=>v>>>24);
  for(const id of ids){
    const effect=kitEffect(kitEffectId(id)),options=Object.fromEntries(effect.options.map(o=>[o.key,o]));
    assert.ok(!options.warm);assert.deepEqual([options.tint.label,options.tint.default,options.tint.values,options.size.label],['물색','water',['water','acid','venom','blood'],'물의 굵기']);
    const wrong=alone(effect.id).document;wrong.cues[0].options.tint='gold';assert.throws(()=>validateGuidedDocument(wrong));
    for(const tint of ['acid','venom','blood'])assert.notDeepEqual(picture(effect.id,{tint})[1],picture(effect.id,{})[1],id+' '+tint);
    for(const {id:motion} of effect.kit.motions){
      const {round,frames}=WATER_MOTIONS.find(m=>m.id===motion)??{round:true,frames:()=>60},last=frames(1);
      if(round)same(cells(id,motion,0).color,cells(id,motion,last).color,id+' '+motion);
      else assert.ok(lit(cells(id,motion,Math.floor(last*.4)))&&!lit(cells(id,motion,last)),id+' '+motion);
    }
  }
  const offered=(id,motion)=>kitOptions(kitEffect(id),{motion}).map(o=>o.key).filter(k=>own.includes(k));
  assert.deepEqual(offered('kit-water-drop',LOOP),['form','edge']);assert.deepEqual(offered('kit-water-drop','water.burst'),['form','tail','land','turn','edge']);
  assert.deepEqual(offered('kit-water-ring','water.spread'),['form','edge']);assert.deepEqual(offered('kit-water-stem','water.gush'),['land','edge']);assert.deepEqual(offered('kit-water-foam','water.froth'),['edge']);
  // each of them changes the picture
  const differ=(id,motion,key,values,n)=>{const seen=new Set([undefined,...values].map(v=>Buffer.from(picture(id,{motion,size:1.6,...(v===undefined?{}:{[key]:v})},n)[1].buffer).toString('base64')));assert.equal(seen.size,values.length+1,id+' '+key);};
  differ('kit-water-drop','water.burst','form',['thick','bright']);differ('kit-water-ring','water.spread','form',['swell']);differ('kit-water-crown','water.splash','form',['torn']);differ('kit-water-bubble',LOOP,'form',['slime']);
  differ('kit-water-drop','water.fall','tail',[0,2],26);differ('kit-water-drop','water.burst','land',[0,2],22);differ('kit-water-drop','water.burst','turn',[-60,45]);differ('kit-water-crown','water.splash','turn',[40]);differ('kit-water-foam','water.froth','edge',[.5,1]);
  // Farther is not longer: the pull of the earth stays. And a throw that is turned goes to that side and still comes down upon the floor.
  // what answers a blow is there from its first picture on
  for(const [id,motion] of [['water.drop','water.burst'],['water.ring','water.spread'],['water.crown','water.splash'],['water.stem','water.rebound'],['water.stem','water.gush'],['water.foam','water.froth']])assert.ok(lit(cells(id,motion,0)),motion);
  for(const spread of [.5,2])assert.equal(kitLength({motion:'water.burst',life:1,spread}),kitLength({motion:'water.burst',life:1}));
  const middle=f=>{let n=0,x=0,low=0;for(let i=0;i<f.color.length;i++)if(f.color[i]>>>24){n++;x+=i%f.w;low=Math.max(low,Math.floor(i/f.w));}return [x/n-f.w/2,low];};
  const [[left],[straight],[right]]=[-60,0,60].map(turn=>middle(cells('water.drop','water.burst',8,{turn})));assert.ok(left<straight-10&&right>straight+10,[left,straight,right].join());
  for(const turn of [-60,60]){const [,low]=middle(cells('water.drop','water.burst',12,{turn}));assert.ok(low>225&&low<262,turn+' '+low);}
  // nothing of it is cut off, also where it is large
  for(const m of WATER_MOTIONS)for(const n of [3,9,15,24]){
    const [{width,height},rgba]=picture(kitEffectId(m.materials[0]),{motion:m.id,size:1.6,spread:1.3,edge:1,...(m.knobs.includes('turn')?{turn:-50}:{})},n);
    for(let x=0;x<width;x++)assert.ok(!rgba[x*4+3]&&!rgba[((height-1)*width+x)*4+3],m.id+' '+n);for(let y=0;y<height;y++)assert.ok(!rgba[y*width*4+3]&&!rgba[(y*width+width-1)*4+3],m.id+' '+n);
  }
  // saved and opened again it is the same, and from water to water its colour and its way of moving stay as far as the other one has them
  const {document,cueId}=alone('kit-water-drop',{motion:'water.burst',tint:'blood',form:'thick',turn:-40,land:0,edge:.6});
  assert.deepEqual(parseGuidedDocument(serializeGuidedDocument(document)),document);
  const crown=replaceEffect(document,cueId,'kit-water-crown').document.cues[0].options;
  assert.deepEqual([crown.tint,crown.motion,crown.form,crown.turn,crown.land,crown.edge],['blood','water.splash','points',-40,0,.6]);
  assert.deepEqual(['tint','motion'].map(k=>replaceEffect(document,cueId,'kit-smoke-curl').document.cues[0].options[k]),['fire',LOOP]);
});

test('a current has colours, forms and settings of its own, holds on to both its ends, and ends or closes by itself',()=>{
  const ids=SHARED_FAMILIES.find(f=>f.id==='volt').materials,own=['form','land','turn','edge'];
  assert.deepEqual(ids,VOLT_MATERIALS.map(m=>m.id));
  const picture=(id,options,n=5)=>{const cue=kitCue(kitEffect(id));for(const [k,v] of Object.entries(options))setKitOption(cue,k,v);const p=createCatalogCueProject(cue,1);return [p,renderProject(p,(n+.5)/30).rgba,cue];};
  const cells=(material,motion,n,o={})=>drawKitMaterial(n,3,{material,motion,size:1,spread:1,amount:1,life:1,...o}),lit=f=>f.color.some(v=>v>>>24);
  for(const id of ids){
    const effect=kitEffect(kitEffectId(id)),options=Object.fromEntries(effect.options.map(o=>[o.key,o]));
    assert.ok(!options.warm);assert.deepEqual([options.tint.label,options.tint.default,options.tint.values,options.size.label],['전류색','volt',['volt','plasma','green','red'],'전류의 굵기']);
    const wrong=alone(effect.id).document;wrong.cues[0].options.tint='water';assert.throws(()=>validateGuidedDocument(wrong));
    for(const tint of ['plasma','green','red'])assert.notDeepEqual(picture(effect.id,{tint})[1],picture(effect.id,{})[1],id+' '+tint);
    for(const {id:motion} of effect.kit.motions){
      const {round,frames}=VOLT_MOTIONS.find(m=>m.id===motion)??{round:true,frames:()=>60},last=frames(1);
      // there from the first picture on, and to the last one
      assert.ok(lit(cells(id,motion,0))&&lit(cells(id,motion,last-1)),id+' '+motion);
      if(round)same(cells(id,motion,0).color,cells(id,motion,last).color,id+' '+motion);else assert.ok(!lit(cells(id,motion,last)),id+' '+motion);
    }
  }
  const offered=(id,motion)=>kitOptions(kitEffect(id),{motion}).map(o=>o.key).filter(k=>own.includes(k));
  assert.deepEqual(offered('kit-volt-bolt',LOOP),['form','edge']);assert.deepEqual(offered('kit-volt-bolt','volt.strike'),['form','land','edge']);
  assert.deepEqual(offered('kit-volt-arc','volt.link'),['form','land','turn','edge']);assert.deepEqual(offered('kit-volt-wrap','volt.climb'),['form','edge']);
  // each of them changes the picture, and a short current is thinner than a bolt that moves the same way
  const differ=(id,motion,key,values,n)=>{const seen=new Set([undefined,...values].map(v=>Buffer.from(picture(id,{motion,...(v===undefined?{}:{[key]:v})},n)[1].buffer).toString('base64')));assert.equal(seen.size,values.length+1,id+' '+key);};
  differ('kit-volt-bolt','volt.strike','form',['glow']);differ('kit-volt-arc','volt.linger','form',['glow','wire'],1);differ('kit-volt-wrap','volt.circle','form',['core','wire']);
  differ('kit-volt-bolt','volt.strike','land',[0,2],4);differ('kit-volt-bolt','volt.link','turn',[-90,60],1);differ('kit-volt-arc','volt.run','edge',[.5,1],3);
  const many=f=>f.color.reduce((n,v)=>n+(v>>>24?1:0),0);
  for(const motion of ['volt.burst','volt.link','volt.run'])assert.ok(many(cells('volt.arc',motion,1))<many(cells('volt.bolt',motion,1))*.9,motion);
  // The blow falls on the fourth picture: before it nothing has reached the floor. A longer way takes no more time.
  const low=f=>f.color.reduce((y,v,i)=>v>>>24?Math.max(y,Math.floor(i/f.w)):y,0);
  assert.ok(low(cells('volt.bolt','volt.strike',2))<615&&low(cells('volt.bolt','volt.strike',3))>=626);
  // the one for the moment of a hit is the same without what comes before the touch
  for(const n of [0,4,20])same(cells('volt.bolt','volt.touch',n).color,cells('volt.bolt','volt.strike',n+3).color,'touch '+n);
  for(const spread of [.5,2])assert.equal(kitLength({motion:'volt.strike',life:1,spread}),kitLength({motion:'volt.strike',life:1}));
  // Both ends of a link stay where they are while the way between them changes, whichever way it is turned.
  for(const turn of [0,75,-140])for(const spread of [.6,1.4])for(const n of [0,8,20,41,59]){
    const f=cells('volt.bolt','volt.link',n,{turn,spread}),a=turn*Math.PI/180,near=(x,y)=>{let any=false;for(let j=-4;j<=4;j++)for(let i=-4;i<=4;i++)any||=!!(f.color[(Math.round(y)+j)*f.w+Math.round(x)+i]>>>24);return any;};
    assert.ok(near(330,330)&&near(330+Math.cos(a)*140*spread,330+Math.sin(a)*140*spread),[turn,spread,n].join());
  }
  // nothing of it is cut off, also where it is large
  for(const m of VOLT_MOTIONS)for(const n of [1,3,8]){
    const [{width,height},rgba]=picture(kitEffectId(m.materials[0]),{motion:m.id,size:1.6,spread:1.3,edge:1,...(m.knobs.includes('turn')?{turn:-50}:{})},n);
    for(let x=0;x<width;x++)assert.ok(!rgba[x*4+3]&&!rgba[((height-1)*width+x)*4+3],m.id+' '+n);for(let y=0;y<height;y++)assert.ok(!rgba[y*width*4+3]&&!rgba[(y*width+width-1)*4+3],m.id+' '+n);
  }
  // saved and opened again it is the same, and from current to current its colour and its way of moving stay as far as the other one has them
  const {document,cueId}=alone('kit-volt-bolt',{motion:'volt.link',tint:'plasma',form:'glow',turn:-40,land:0,edge:.6});
  assert.deepEqual(parseGuidedDocument(serializeGuidedDocument(document)),document);
  const arc=replaceEffect(document,cueId,'kit-volt-arc').document.cues[0].options,wrap=replaceEffect(document,cueId,'kit-volt-wrap').document.cues[0].options;
  assert.deepEqual([arc.tint,arc.motion,arc.form,arc.turn,arc.land,arc.edge],['plasma','volt.link','glow',-40,0,.6]);assert.deepEqual([wrap.tint,wrap.motion,wrap.form,wrap.edge],['plasma',kitCue(kitEffect('kit-volt-wrap')).options.motion,'glow',.6]);
});

test('ice has colours, forms and settings of its own, breaks and falls in its own time, and ends or closes by itself',()=>{
  const ids=SHARED_FAMILIES.find(f=>f.id==='ice').materials,own=['form','land','turn','edge'];
  assert.deepEqual(ids,ICE_MATERIALS.map(m=>m.id));
  const picture=(id,options,n=7)=>{const cue=kitCue(kitEffect(id));for(const [k,v] of Object.entries(options))setKitOption(cue,k,v);const p=createCatalogCueProject(cue,1);return [p,renderProject(p,(n+.5)/30).rgba,cue];};
  const cells=(material,motion,n,o={})=>drawKitMaterial(n,3,{material,motion,size:1,spread:1,amount:1,life:1,...o}),lit=f=>f.color.some(v=>v>>>24);
  for(const id of ids){
    const effect=kitEffect(kitEffectId(id)),options=Object.fromEntries(effect.options.map(o=>[o.key,o]));
    assert.ok(!options.warm);assert.deepEqual([options.tint.label,options.tint.default,options.tint.values,options.size.label],['얼음색','ice',['ice','deep','jade','dusk','glass'],'얼음 크기']);
    const wrong=alone(effect.id).document;wrong.cues[0].options.tint='volt';assert.throws(()=>validateGuidedDocument(wrong));
    for(const tint of ['deep','jade','dusk','glass'])assert.notDeepEqual(picture(effect.id,{tint})[1],picture(effect.id,{})[1],id+' '+tint);
    for(const {id:motion} of effect.kit.motions){
      const {round,frames}=ICE_MOTIONS.find(m=>m.id===motion)??{round:true,frames:()=>60},last=frames(1);
      // there from the first picture on, whichever dice are thrown
      for(const seed of [1,7,42])assert.ok(lit(drawKitMaterial(0,seed,{material:id,motion,size:1,spread:1,amount:1,life:1})),id+' '+motion+' '+seed);
      if(round)same(cells(id,motion,0).color,cells(id,motion,last).color,id+' '+motion);
      else assert.ok(lit(cells(id,motion,Math.floor(last*.6)))&&!lit(cells(id,motion,last)),id+' '+motion);
    }
  }
  const offered=(id,motion)=>kitOptions(kitEffect(id),{motion}).map(o=>o.key).filter(k=>own.includes(k));
  assert.deepEqual(offered('kit-ice-shard',LOOP),['form','edge']);assert.deepEqual(offered('kit-ice-shard','ice.shatter'),['form','land','edge']);assert.deepEqual(offered('kit-ice-splinter','ice.spray'),['form','turn','edge']);
  assert.deepEqual(offered('kit-ice-spike','ice.march'),['form','land','turn','edge']);assert.deepEqual(offered('kit-ice-flake','ice.snowing'),['form','land','edge']);
  assert.deepEqual(offered('kit-ice-crack','ice.split'),['form','edge']);assert.deepEqual(offered('kit-ice-frost','ice.path'),['form','turn','edge']);
  // each of them changes the picture
  const differ=(id,motion,key,values,n)=>{const seen=new Set([undefined,...values].map(v=>Buffer.from(picture(id,{motion,...(v===undefined?{}:{[key]:v})},n)[1].buffer).toString('base64')));assert.equal(seen.size,values.length+1,id+' '+key);};
  differ('kit-ice-shard','ice.shatter','form',['pane','chunk']);differ('kit-ice-splinter','ice.spray','form',['kite']);differ('kit-ice-spike','ice.march','form',['blade'],20);
  differ('kit-ice-flake','ice.crest','form',['thin'],14);differ('kit-ice-crack','ice.fracture','form',['deep']);differ('kit-ice-frost','ice.creep','form',['sheet'],14);
  differ('kit-ice-shard','ice.shatter','land',[0,2],36);differ('kit-ice-spike','ice.ringed','land',[0,2],14);differ('kit-ice-flake','ice.snowing','land',[0,2],36);
  differ('kit-ice-splinter','ice.spray','turn',[-90,60]);differ('kit-ice-spike','ice.sprout','turn',[-90,60]);differ('kit-ice-frost','ice.path','turn',[180],14);differ('kit-ice-crack','ice.fracture','edge',[.5,1]);
  const middle=f=>{let n=0,x=0,y=0;for(let i=0;i<f.color.length;i++)if(f.color[i]>>>24){n++;x+=i%f.w;y+=Math.floor(i/f.w);}return [x/n,y/n,n];};
  // The row and the frost that runs go the way that is asked for, and the way back is the same picture from behind.
  for(const [id,motion] of [['ice.spike','ice.march'],['ice.frost','ice.path'],['ice.splinter','ice.spray']]){
    const [right]=middle(cells(id,motion,16)),[left]=middle(cells(id,motion,16,{turn:180}));assert.ok(right>left+40,motion+' '+[left,right]);
  }
  // Pieces weigh something: they rise, come down and lie, and none of them sinks into the floor they fall on.
  {const at=n=>middle(cells('ice.shard','ice.shatter',n))[1];assert.ok(at(44)>at(14)+15,[at(14),at(44)].join());}
  // Farther is not longer, and what is sent twice as far is still all there: the board has room for it.
  for(const spread of [.5,2])for(const motion of ['ice.shatter','ice.march','ice.fracture'])assert.equal(kitLength({motion,life:1,spread}),kitLength({motion,life:1}));
  const wide=f=>{let l=f.w,r=0;for(let i=0;i<f.color.length;i++)if(f.color[i]>>>24){l=Math.min(l,i%f.w);r=Math.max(r,i%f.w);}return [l,r,r-l];};
  for(const m of ICE_MOTIONS.filter(m=>m.knobs.includes('spread')))for(const seed of [1,42])for(const n of [8,16,24]){
    const [l,r]=wide(drawKitMaterial(n,seed,{material:m.materials[0],motion:m.id,size:1,spread:2,amount:1,life:1}));assert.ok(l>=12&&r<m.W-12,[m.id,seed,n,l,r,m.W].join(' '));
  }
  assert.ok(wide(cells('ice.spike','ice.march',20,{spread:2}))[2]>wide(cells('ice.spike','ice.march',20))[2]*1.7);
  // nothing of it is cut off, also where it is large
  for(const m of ICE_MOTIONS)for(const n of [3,9,16,24]){
    const [{width,height},rgba]=picture(kitEffectId(m.materials[0]),{motion:m.id,size:1.6,spread:1.3,edge:1,...(m.knobs.includes('turn')?{turn:-50}:{})},n);
    for(let x=0;x<width;x++)assert.ok(!rgba[x*4+3]&&!rgba[((height-1)*width+x)*4+3],m.id+' '+n);for(let y=0;y<height;y++)assert.ok(!rgba[y*width*4+3]&&!rgba[(y*width+width-1)*4+3],m.id+' '+n);
  }
  // saved and opened again it is the same, and from ice to ice its colour and its way of moving stay as far as the other one has them
  const {document,cueId}=alone('kit-ice-shard',{motion:'ice.spray',tint:'jade',form:'chunk',turn:-40,edge:.6});
  assert.deepEqual(parseGuidedDocument(serializeGuidedDocument(document)),document);
  const bits=replaceEffect(document,cueId,'kit-ice-splinter').document.cues[0].options,flake=replaceEffect(document,cueId,'kit-ice-flake').document.cues[0].options;
  assert.deepEqual([bits.tint,bits.motion,bits.form,bits.turn,bits.edge],['jade','ice.spray','needle',-40,.6]);
  assert.deepEqual([flake.tint,flake.motion,flake.form,flake.edge],['jade',kitCue(kitEffect('kit-ice-flake')).options.motion,'plate',.6]);
  assert.deepEqual(['tint','motion'].map(k=>replaceEffect(document,cueId,'kit-smoke-curl').document.cues[0].options[k]),['fire',LOOP]);
});

test('what drifts has colours, forms and settings of its own, weighs what it weighs in the same air, and ends or closes by itself',()=>{
  const ids=SHARED_FAMILIES.find(f=>f.id==='drift').materials,own=['form','land','turn','edge'],colours=Object.keys(DRIFTS);
  assert.deepEqual(ids,DRIFT_MATERIALS.map(m=>m.id));
  const picture=(id,options,n=7)=>{const cue=kitCue(kitEffect(id));for(const [k,v] of Object.entries(options))setKitOption(cue,k,v);const p=createCatalogCueProject(cue,1);return [p,renderProject(p,(n+.5)/30).rgba,cue];};
  const cells=(material,motion,n,o={})=>drawKitMaterial(n,3,{material,motion,size:1,spread:1,amount:1,life:1,...o}),lit=f=>f.color.some(v=>v>>>24);
  for(const {id,tint} of DRIFT_MATERIALS){
    const effect=kitEffect(kitEffectId(id)),options=Object.fromEntries(effect.options.map(o=>[o.key,o]));
    assert.ok(!options.warm);assert.deepEqual([options.tint.label,options.tint.default,options.tint.values,options.size.label],['색',tint,colours,'조각 크기']);
    const wrong=alone(effect.id).document;wrong.cues[0].options.tint='ice';assert.throws(()=>validateGuidedDocument(wrong));
    const seen=new Set(colours.map(tint=>Buffer.from(picture(effect.id,{tint})[1].buffer).toString('base64')));assert.equal(seen.size,colours.length,id);
    for(const {id:motion} of effect.kit.motions){
      const {round,frames}=DRIFT_MOTIONS.find(m=>m.id===motion)??{round:true,frames:()=>60},last=frames(1);
      // there from the first picture on, whichever dice are thrown
      for(const seed of [1,7,42])assert.ok(lit(drawKitMaterial(0,seed,{material:id,motion,size:1,spread:1,amount:1,life:1})),id+' '+motion+' '+seed);
      if(round)same(cells(id,motion,0).color,cells(id,motion,last).color,id+' '+motion);
      else assert.ok(lit(cells(id,motion,Math.floor(last*.6)))&&!lit(cells(id,motion,last)),id+' '+motion);
    }
  }
  const offered=(id,motion)=>kitOptions(kitEffect(id),{motion}).map(o=>o.key).filter(k=>own.includes(k));
  assert.deepEqual(offered('kit-drift-petal',LOOP),['form','edge']);assert.deepEqual(offered('kit-drift-leaf','drift.toss'),['form','land','edge']);assert.deepEqual(offered('kit-drift-feather','drift.gust'),['form','turn','edge']);
  assert.deepEqual(offered('kit-drift-snow','drift.gale'),['form','turn','edge']);assert.deepEqual(offered('kit-drift-snow','drift.burst'),['form','edge']);
  // a feather is too light to be driven flat over the floor
  assert.ok(!kitEffect('kit-drift-feather').kit.motions.some(m=>m.id==='drift.gale'));
  // each of them changes the picture, and so does every form
  const differ=(id,motion,key,values,n)=>{const seen=new Set([undefined,...values].map(v=>Buffer.from(picture(id,{motion,...(v===undefined?{}:{[key]:v})},n)[1].buffer).toString('base64')));assert.equal(seen.size,values.length+1,id+' '+key);};
  for(const [id,{values}] of Object.entries(DRIFT_FORMS))differ(kitEffectId(id),'drift.burst','form',Object.keys(values).slice(1));
  differ('kit-drift-leaf','drift.toss','land',[0,2],70);differ('kit-drift-feather','drift.fall','land',[0,2],40);differ('kit-drift-petal','drift.gust','turn',[-90,60],20);differ('kit-drift-snow','drift.gale','turn',[180]);differ('kit-drift-leaf','drift.burst','edge',[.5,1]);
  const middle=f=>{let n=0,x=0,y=0;for(let i=0;i<f.color.length;i++)if(f.color[i]>>>24){n++;x+=i%f.w;y+=Math.floor(i/f.w);}return [x/n,y/n,n];};
  // The gust and the gale go the way that is asked for, and the light ones are taken along sooner than the leaves.
  for(const motion of ['drift.gust','drift.gale']){const [right]=middle(cells('drift.leaf',motion,30)),[left]=middle(cells('drift.leaf',motion,30,{turn:180}));if(motion==='drift.gust')assert.ok(right>left+40,motion+' '+[left,right]);}
  {const gone=id=>middle(cells(id,'drift.gust',8))[0]-middle(cells(id,'drift.gust',0))[0];assert.ok(gone('drift.snow')>gone('drift.leaf')&&gone('drift.petal')>gone('drift.leaf'),['drift.snow','drift.petal','drift.leaf'].map(gone).join());}
  // Thrown up by the same blow the feather is the last that is down again.
  {const low=id=>{const [,at]=middle(cells(id,'drift.toss',60));return at;};assert.ok(low('drift.feather')<low('drift.leaf')&&low('drift.feather')<low('drift.snow'),['drift.feather','drift.leaf','drift.snow'].map(low).join());}
  // Farther is not longer, and what is sent twice as far is still all there: the board has room for it.
  for(const spread of [.5,2])for(const motion of ['drift.toss','drift.burst','drift.gust'])assert.equal(kitLength({motion,life:1,spread}),kitLength({motion,life:1}));
  const wide=f=>{let l=f.w,r=0;for(let i=0;i<f.color.length;i++)if(f.color[i]>>>24){l=Math.min(l,i%f.w);r=Math.max(r,i%f.w);}return [l,r,r-l];};
  for(const m of DRIFT_MOTIONS.filter(m=>m.knobs.includes('spread')))for(const seed of [1,42])for(const n of [8,24,50]){
    const [l,r]=wide(drawKitMaterial(n,seed,{material:m.materials[1],motion:m.id,size:1,spread:2,amount:1,life:1}));assert.ok(l>=4&&r<m.W-4,[m.id,seed,n,l,r,m.W].join(' '));
  }
  // nothing of it is cut off, also where it is large and goes another way
  for(const m of DRIFT_MOTIONS)for(const n of [3,16,36,60]){
    const [{width,height},rgba,cue]=picture(kitEffectId(m.materials[1]),{motion:m.id,size:1.6,spread:1.2,edge:1,...(m.id==='drift.gust'?{turn:-50}:{})},n);assert.ok(!kitCropped(cue),m.id);
    for(let x=0;x<width;x++)assert.ok(!rgba[x*4+3]&&!rgba[((height-1)*width+x)*4+3],m.id+' '+n);for(let y=0;y<height;y++)assert.ok(!rgba[y*width*4+3]&&!rgba[(y*width+width-1)*4+3],m.id+' '+n);
  }
  // Saved and opened again it is the same. From one to another its movement and its settings stay. So does a colour that was chosen; one that nobody chose does not: a leaf is not pink because a petal was there.
  const {document,cueId}=alone('kit-drift-petal',{motion:'drift.gust',turn:-40,edge:.6,form:'long'}),to=(id,from=document)=>replaceEffect(from,cueId,id).document.cues[0].options;
  assert.deepEqual(parseGuidedDocument(serializeGuidedDocument(document)),document);
  assert.deepEqual(['tint','motion','form','turn','edge'].map(k=>to('kit-drift-leaf')[k]),['amber','drift.gust','mixed',-40,.6]);
  const red=changeSettings(document,cueId,{tint:'red'});assert.equal(red.options?.tint??document.cues[0].options.tint,'red');
  assert.deepEqual(['tint','motion'].map(k=>to('kit-drift-feather')[k]),['red','drift.gust']);
  assert.deepEqual(['tint','motion'].map(k=>to('kit-smoke-curl')[k]),['fire',LOOP]);
  // and the other way round: a cloud in no colour of its own leaves the leaf as it is
  {const smoke=alone('kit-smoke-curl');assert.equal(replaceEffect(smoke.document,smoke.cueId,'kit-drift-leaf').document.cues[0].options.tint,'amber');}
});

test('what is picked up has colours, forms and settings of its own, falls as heavily as it is, and ends or closes by itself',()=>{
  const ids=SHARED_FAMILIES.find(f=>f.id==='loot').materials,own=['form','land','turn','edge'],colours=Object.keys(LOOTS);
  assert.deepEqual(ids,LOOT_MATERIALS.map(m=>m.id));
  const picture=(id,options,n=7)=>{const cue=kitCue(kitEffect(id));for(const [k,v] of Object.entries(options))setKitOption(cue,k,v);const p=createCatalogCueProject(cue,1);return [p,renderProject(p,(n+.5)/30).rgba,cue];};
  const cells=(material,motion,n,o={},seed=3)=>drawKitMaterial(n,seed,{material,motion,size:1,spread:1,amount:1,life:1,...o}),lit=f=>f.color.some(v=>v>>>24);
  for(const {id,tint} of LOOT_MATERIALS){
    const effect=kitEffect(kitEffectId(id)),options=Object.fromEntries(effect.options.map(o=>[o.key,o]));
    assert.ok(!options.warm);assert.deepEqual([options.tint.label,options.tint.default,options.tint.values,options.size.label],['색',tint,colours,'크기']);
    const wrong=alone(effect.id).document;wrong.cues[0].options.tint='ice';assert.throws(()=>validateGuidedDocument(wrong));
    const seen=new Set(colours.map(tint=>Buffer.from(picture(effect.id,{motion:'loot.orbit',tint})[1].buffer).toString('base64')));assert.equal(seen.size,colours.length,id);
    for(const {id:motion} of effect.kit.motions){
      const {round,frames}=LOOT_MOTIONS.find(m=>m.id===motion)??{round:true,frames:()=>60},last=frames(1);
      // there from the first picture on, whichever dice are thrown
      for(const seed of [1,7,42])assert.ok(lit(cells(id,motion,0,{},seed)),id+' '+motion+' '+seed);
      if(round)same(cells(id,motion,0).color,cells(id,motion,last).color,id+' '+motion);
      else assert.ok(lit(cells(id,motion,Math.floor(last*.6)))&&!lit(cells(id,motion,last)),id+' '+motion);
    }
  }
  const offered=(id,motion)=>kitOptions(kitEffect(id),{motion}).map(o=>o.key).filter(k=>own.includes(k));
  assert.deepEqual(offered('kit-loot-coin',LOOP),['form','edge']);assert.deepEqual(offered('kit-loot-gem','loot.spill'),['form','land','edge']);assert.deepEqual(offered('kit-loot-heart','loot.gather'),['form','turn','edge']);
  assert.deepEqual(offered('kit-loot-heart','loot.beat'),['form','edge']);assert.deepEqual(offered('kit-loot-coin','loot.spin'),['form','land','edge']);
  // only a heart beats
  assert.deepEqual(kitEffects.filter(e=>e.kit.motions.some(m=>m.id==='loot.beat')).map(e=>e.id),['kit-loot-heart']);
  // each of the settings changes the picture, and so does every form
  const differ=(id,motion,key,values,n)=>{const seen=new Set([undefined,...values].map(v=>Buffer.from(picture(id,{motion,...(v===undefined?{}:{[key]:v})},n)[1].buffer).toString('base64')));assert.equal(seen.size,values.length+1,id+' '+key);};
  for(const [id,{values}] of Object.entries(LOOT_FORMS))differ(kitEffectId(id),'loot.burst','form',Object.keys(values).slice(1));
  differ('kit-loot-coin','loot.spill','land',[0,2],30);differ('kit-loot-gem','loot.spin','land',[0,2],20);differ('kit-loot-heart','loot.gather','turn',[-90,60],20);differ('kit-loot-gem','loot.burst','edge',[.5,1]);
  const box=f=>{let l=f.w,r=-1,t=f.h,b=-1,n=0;for(let i=0;i<f.color.length;i++)if(f.color[i]>>>24>200){const x=i%f.w,y=(i-x)/f.w;l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);b=Math.max(b,y);n++;}return {l,r,t,b,n};};
  // Of what is thrown up together the hearts are held by the air when the others lie on the floor. A coin springs up again higher than a stone, and higher still from a hard floor. Without a floor all is gone.
  for(const seed of [1,7,42]){
    const top=(id,n,o)=>box(cells(id,'loot.spill',n,o,seed)).t;
    assert.ok(top('loot.heart',42)<top('loot.coin',42)-20&&top('loot.heart',42)<top('loot.gem',42)-20,'air '+seed);
    const again=(id,o)=>Math.min(...[27,29,31,33,35].map(n=>top(id,n,o)));assert.ok(again('loot.coin')<again('loot.gem'),'spring '+seed);assert.ok(again('loot.coin',{land:2})<again('loot.coin'),'hard '+seed);
    assert.ok(!lit(cells('loot.coin','loot.spill',50,{land:0},seed))&&lit(cells('loot.coin','loot.spill',50,{},seed)));
  }
  // A coin that turns is narrow when it shows its edge. A heart is wider on its beat than between two of them. What goes round is behind the body for half of its way.
  {const wide=n=>{const {l,r}=box(cells('loot.coin','loot.spin',n,{land:0,amount:.1},1));return r-l;};assert.ok(wide(0)>wide(12)*2,wide(0)+' '+wide(12));}
  {const count=n=>box(cells('loot.heart','loot.beat',n)).n;assert.ok(count(3)>count(30),'beat');}
  // What is drawn in comes from the side that is asked for, and every piece has arrived in the end.
  {const {l,r}=box(cells('loot.coin','loot.gather',9)),turned=box(cells('loot.coin','loot.gather',9,{turn:180}));assert.ok(r<turned.l,[l,r,turned.l,turned.r].join(' '));}
  // Farther is not longer, and what is sent twice as far is still all there: the board has room for it.
  for(const spread of [.5,2])for(const motion of ['loot.spill','loot.burst','loot.gather'])assert.equal(kitLength({motion,life:1,spread}),kitLength({motion,life:1}));
  for(const m of LOOT_MOTIONS.filter(m=>m.knobs.includes('spread')))for(const seed of [1,42])for(const n of [8,24,50]){
    const {l,r,t,b}=box(drawKitMaterial(n,seed,{material:m.materials.at(-1),motion:m.id,size:1.6,spread:2,amount:1,life:1.4}));assert.ok(r<0||l>=4&&t>=4&&r<m.W-4&&b<m.H-4,[m.id,seed,n,l,r,t,b].join(' '));
  }
  // nothing of it is cut off, also where it is large and goes another way
  for(const m of LOOT_MOTIONS)for(const n of [3,16,36,60]){
    const [{width,height},rgba,cue]=picture(kitEffectId(m.materials[0]),{motion:m.id,size:1.6,spread:1.2,edge:1,...(m.id==='loot.gather'?{turn:-50}:{})},n);assert.ok(!kitCropped(cue),m.id);
    for(let x=0;x<width;x++)assert.ok(!rgba[x*4+3]&&!rgba[((height-1)*width+x)*4+3],m.id+' '+n);for(let y=0;y<height;y++)assert.ok(!rgba[y*width*4+3]&&!rgba[(y*width+width-1)*4+3],m.id+' '+n);
  }
  // Saved and opened again it is the same. From one to another its movement, its settings and a colour that was chosen stay; its form is that of the other one, for a stone has no star on it. A heart that beats becomes a coin that does what a coin does first.
  const {document,cueId}=alone('kit-loot-coin',{motion:'loot.gather',turn:-40,edge:.6,form:'mark'}),to=(id,from=document,cue=cueId)=>replaceEffect(from,cue,id).document.cues[0].options;
  assert.deepEqual(parseGuidedDocument(serializeGuidedDocument(document)),document);
  assert.deepEqual(['tint','motion','form','turn','edge'].map(k=>to('kit-loot-gem')[k]),['ruby','loot.gather','round',-40,.6]);
  changeSettings(document,cueId,{tint:'emerald'});assert.deepEqual(['tint','motion'].map(k=>to('kit-loot-heart')[k]),['emerald','loot.gather']);
  assert.deepEqual(['tint','motion'].map(k=>to('kit-smoke-curl')[k]),['fire',LOOP]);
  {const heart=alone('kit-loot-heart');assert.deepEqual(['tint','motion','form'].map(k=>to('kit-loot-coin',heart.document,heart.cueId)[k]),['gold','loot.spill','star']);}
});

test('what is written has letters, stars and rings of its own that fit into each other, on a floor or in the air, and ends or closes by itself',()=>{
  const ids=SHARED_FAMILIES.find(f=>f.id==='glyph').materials,colours=Object.keys(GLYPHS),own=['form','tilt','edge'];
  assert.deepEqual(ids,GLYPH_MATERIALS.map(m=>m.id));
  const picture=(id,options,n=20,seed=1)=>{const cue=kitCue(kitEffect(id));for(const [k,v] of Object.entries(options))setKitOption(cue,k,v);cue.options.seed=seed;const p=createCatalogCueProject(cue,1);return [p,renderProject(p,(n+.5)/30).rgba,cue];};
  const cells=(material,motion,n,o={},seed=3)=>drawKitMaterial(n,seed,{material,motion,size:1,spread:1,amount:1,life:1,...o}),lit=f=>f.color.some(v=>v>>>24);
  for(const {id,tint} of GLYPH_MATERIALS){
    const effect=kitEffect(kitEffectId(id)),options=Object.fromEntries(effect.options.map(o=>[o.key,o]));
    assert.ok(!options.warm);assert.deepEqual([options.tint.label,options.tint.default,options.tint.values],['문양색',tint,colours]);assert.deepEqual(effect.kit.motions.map(m=>m.id),[LOOP,...GLYPH_MOTIONS.map(m=>m.id)]);
    const wrong=alone(effect.id).document;wrong.cues[0].options.tint='fire';assert.throws(()=>validateGuidedDocument(wrong));
    const seen=new Set(colours.map(tint=>Buffer.from(picture(effect.id,{motion:'glyph.turn',tint})[1].buffer).toString('base64')));assert.equal(seen.size,colours.length,id);
    for(const {id:motion} of effect.kit.motions){
      const {round,frames}=GLYPH_MOTIONS.find(m=>m.id===motion)??{round:true,frames:()=>60},last=frames(1);
      for(const form of Object.keys(GLYPH_FORMS[id].values))for(const seed of [1,7,42]){
        const name=[id,motion,form,seed].join(' ');assert.ok(lit(cells(id,motion,0,{form},seed)),name);
        // whatever letters the dice choose, a round has no seam: neither in the drawing nor in what shines
        if(round){const [a,b]=[0,last].map(n=>cells(id,motion,n,{form},seed));same(a.color,b.color,name);same(a.light,b.light,name);}
        else assert.ok(lit(cells(id,motion,Math.floor(last*.6),{form},seed))&&!lit(cells(id,motion,last,{form},seed)),name);
      }
    }
  }
  const offered=(id,motion)=>kitOptions(kitEffect(id),{motion}).map(o=>o.key).filter(k=>[...own,'amount','life','turn','land'].includes(k));
  assert.deepEqual(offered('kit-glyph-rune',LOOP),['form','edge']);assert.deepEqual(offered('kit-glyph-rune','glyph.draw'),['form','amount','life','tilt','edge']);
  assert.deepEqual(offered('kit-glyph-ring','glyph.draw'),['form','life','tilt','edge']);assert.deepEqual(offered('kit-glyph-star','glyph.turn'),['form','tilt','edge']);
  const differ=(id,motion,key,values,n)=>{const seen=new Set([undefined,...values].map(v=>Buffer.from(picture(id,{motion,...(v===undefined?{}:{[key]:v})},n)[1].buffer).toString('base64')));assert.equal(seen.size,values.length+1,id+' '+key);};
  for(const [id,{values}] of Object.entries(GLYPH_FORMS)){differ(kitEffectId(id),'glyph.draw','form',Object.keys(values).slice(1));differ(kitEffectId(id),'glyph.flare','tilt',[.4,1],3);differ(kitEffectId(id),'glyph.turn','edge',[.5,1]);}
  differ('kit-glyph-rune','glyph.turn','amount',[.5]);
  const box=(f,least=200)=>{let l=f.w,r=-1,t=f.h,b=-1,n=0;for(let i=0;i<f.color.length;i++)if(f.color[i]>>>24>least){const x=i%f.w,y=(i-x)/f.w;l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);b=Math.max(b,y);n++;}return {l,r,t,b,n,w:r-l,h:b-t};};
  // The star lies inside of the letters, and the letters inside of the ring, as in the magic circle they are from. On a floor a ring is a third as high as it is wide, and raised it is a circle.
  const [star,rune,ring]=['glyph.star','glyph.rune','glyph.ring'].map(id=>box(cells(id,'glyph.draw',30)));assert.ok(star.w<rune.w&&rune.w<ring.w,[star.w,rune.w,ring.w].join(' '));
  assert.ok(ring.h<ring.w*.36);{const up=box(cells('glyph.ring','glyph.draw',30,{tilt:1}));assert.ok(Math.abs(up.h-up.w)<=3,up.w+' '+up.h);}
  // The ring comes from the front and goes to both sides alike. The letters come one after the other, and the star by its strokes.
  {const half=box(cells('glyph.ring','glyph.draw',4));assert.ok(half.t>=246&&Math.abs(half.l+half.r-2*240)<=2,JSON.stringify(half));}
  for(const id of ['glyph.rune','glyph.star','glyph.ring']){const count=n=>box(cells(id,'glyph.draw',n,{},1)).n;assert.ok(count(3)<count(9)&&count(9)<count(24)&&count(72)<count(40),id);
    // what takes effect is brightest and largest in its first picture
    const white=n=>{const f=cells(id,'glyph.flare',n);let s=0;for(const c of f.color)if((c>>>24)>200&&(c>>>8&255)>200)s++;return s;};assert.ok(white(0)>white(8)*3,id+' '+white(0)+' '+white(8));}
  // longer is longer, wider is not
  for(const {id:motion} of GLYPH_MOTIONS.filter(m=>!m.round)){assert.ok(kitLength({motion,life:1.6})>kitLength({motion,life:1}));assert.equal(kitLength({motion,life:1,spread:2}),kitLength({motion,life:1}));}
  // nothing of it is cut off, on the floor or raised, at the largest there is
  for(const m of GLYPH_MOTIONS)for(const id of ids)for(const tilt of [0,.6,1]){
    const [{width,height},rgba,cue]=picture(kitEffectId(id),{motion:m.id,size:1.6,spread:2,edge:1,tilt},4);assert.ok(!kitCropped(cue)&&!kitLost(cue),m.id);
    for(let x=0;x<width;x++)assert.ok(!rgba[x*4+3]&&!rgba[((height-1)*width+x)*4+3],m.id+' '+id+' '+tilt);for(let y=0;y<height;y++)assert.ok(!rgba[y*width*4+3]&&!rgba[(y*width+width-1)*4+3],m.id+' '+id+' '+tilt);
  }
  // Saved and opened again it is the same. From one to another its movement, its colour and how far it is raised stay; its form is that of the other one.
  const {document,cueId}=alone('kit-glyph-ring',{motion:'glyph.flare',tilt:.6,edge:.6,form:'broken',tint:'storm'}),to=(id,from=document,cue=cueId)=>replaceEffect(from,cue,id).document.cues[0].options;
  assert.deepEqual(parseGuidedDocument(serializeGuidedDocument(document)),document);
  assert.deepEqual(['tint','motion','form','tilt','edge'].map(k=>to('kit-glyph-rune')[k]),['storm','glyph.flare','cut',.6,.6]);assert.deepEqual(['tint','motion'].map(k=>to('kit-smoke-curl')[k]),['fire',LOOP]);assert.ok(!('tilt' in to('kit-smoke-curl')));
});

test('light that stands has colours, forms and settings of its own, a picture as large as it is long, and halves with room for somebody between them',()=>{
  const ids=SHARED_FAMILIES.find(f=>f.id==='beam').materials,colours=Object.keys(BEAMS);assert.deepEqual(ids,BEAM_MATERIALS.map(m=>m.id));
  const picture=(id,options,n=20,seed=1)=>{const cue=kitCue(kitEffect(id));for(const [k,v] of Object.entries(options))setKitOption(cue,k,v);cue.options.seed=seed;const p=createCatalogCueProject(cue,1);return [p,renderProject(p,(n+.5)/30).rgba,cue];};
  const cells=(material,motion,n,o={},seed=3)=>drawKitMaterial(n,seed,{material,motion,size:1,spread:1,amount:1,life:1,tall:1,...o}),lit=f=>f.color.some(v=>v>>>24),motions=BEAM_MOTIONS.map(m=>m.id);
  for(const {id,tint} of BEAM_MATERIALS){
    const effect=kitEffect(kitEffectId(id)),options=Object.fromEntries(effect.options.map(o=>[o.key,o])),own=BEAM_MOTIONS.filter(m=>m.materials.includes(id));
    assert.ok(!options.warm);assert.deepEqual([options.tint.label,options.tint.default,options.tint.values],['빛색',tint,colours]);assert.deepEqual(effect.kit.motions.map(m=>m.id),[LOOP,...own.map(m=>m.id)]);
    const wrong=alone(effect.id).document;wrong.cues[0].options.tint='fire';assert.throws(()=>validateGuidedDocument(wrong));
    const seen=new Set(colours.map(tint=>Buffer.from(picture(effect.id,{motion:own[0].id,tint})[1].buffer).toString('base64')));assert.equal(seen.size,colours.length,id);
    for(const {id:motion} of effect.kit.motions){
      const {round,frames}=own.find(m=>m.id===motion)??{round:true,frames:()=>60},last=frames(1);
      for(const form of Object.keys(BEAM_FORMS[id].values))for(const seed of [1,7,42]){
        const name=[id,motion,form,seed].join(' ');assert.ok(lit(cells(id,motion,0,{form},seed)),name);
        if(round){const [a,b]=[0,last].map(n=>cells(id,motion,n,{form},seed));same(a.color,b.color,name);same(a.light,b.light,name);}
        else assert.ok(lit(cells(id,motion,last-2,{form},seed))&&!lit(cells(id,motion,last,{form},seed)),name);
      }
    }
  }
  const offered=(id,motion)=>kitOptions(kitEffect(id),{motion}).map(o=>o.key).filter(k=>!['motion','tint','studioScale','opacity','seed'].includes(k));
  assert.deepEqual(offered('kit-beam-shaft',LOOP),['form','size','edge']);assert.deepEqual(offered('kit-beam-shaft','beam.burst'),['form','size','amount','life','tall','turn','plate','edge']);
  assert.deepEqual(offered('kit-beam-hoop','beam.climb'),['form','side','size','spread','amount','life','tall','turn','edge']);assert.deepEqual(offered('kit-beam-hoop','beam.flow'),['form','side','size','spread','amount','tall','turn','edge']);
  const differ=(id,motion,key,values,n)=>{const seen=new Set([undefined,...values].map(v=>Buffer.from(picture(id,{motion,...(v===undefined?{}:{[key]:v})},n)[1].buffer).toString('base64')));assert.equal(seen.size,values.length+1,id+' '+key);};
  for(const [id,motion] of [['kit-beam-shaft','beam.stand'],['kit-beam-hoop','beam.flow']]){differ(id,motion,'form',Object.keys(BEAM_FORMS[kitEffect(id).kit.id].values).slice(1));for(const [key,values] of [['tall',[.5,2]],['turn',[-90,45]],['edge',[.5,1]],['amount',[.4]]])differ(id,motion,key,values);}
  differ('kit-beam-shaft','beam.burst','plate',[0,.5]);differ('kit-beam-hoop','beam.scan','side',['near','far']);
  // where a frame has something, in cells from the place it hangs by
  const box=(material,motion,n,o={},seed=3,least=0,from='color')=>{const f=cells(material,motion,n,o,seed),b=boardOf(material,motion),X=b.x+f.left*2,Y=b.y+f.top*2;let l=1e9,r=-1e9,t=1e9,d=-1e9,all=0;
    for(let i=0;i<f.color.length;i++)if(from==='color'?f.color[i]>>>24>least:f.color[i]>>>24||f.light[i]&0xffffff){const x=i%f.w,y=(i-x)/f.w;l=Math.min(l,x-X);r=Math.max(r,x+1-X);t=Math.min(t,y-Y);d=Math.max(d,y+1-Y);all++;}return {l,t,r,d,all};};
  // It is said how far each of them goes, whatever the seed is, and nothing lies outside of that: at the ends of every setting, and turned.
  for(const {id:motion,materials:[material],frames} of BEAM_MOTIONS)for(const [i,o] of [{},{size:2,tall:2,spread:2},{size:.4,tall:.5,spread:.3},{turn:35},{turn:-120,size:1.6,spread:1.5}].entries())for(const form of Object.keys(BEAM_FORMS[material].values))for(const n of [0,2,3,9,Math.floor(frames(1)*.6),frames(1)-2]){
    const said=beamReach(material,motion,{size:1,spread:1,tall:1,...o}),b=box(material,motion,n,{...o,form},11+i,0,'all');if(b.all)assert.ok(b.l>=said[0]&&b.t>=said[1]&&b.r<=said[2]&&b.d<=said[3],[motion,form,n,JSON.stringify(o),JSON.stringify(b),said.map(Math.round)].join(' '));
  }
  // It strikes the floor in its third picture, and what shoots up is there at once and as high as it gets four pictures later. The end that leaves is the lower one of the first and the whole of the other.
  const foot=n=>box('beam.shaft','beam.strike',n,{plate:0},3,120).d,high=n=>-box('beam.shaft','beam.burst',n,{},3,60).t;
  assert.ok(foot(0)<-150&&foot(1)<-60&&foot(2)>0&&foot(20)>0&&foot(38)<-20,[0,1,2,20,38].map(foot).join(' '));assert.ok(high(0)>100&&high(0)<high(1)&&high(1)<high(4)&&high(4)>220,[0,1,4].map(high).join(' '));
  // Wider at the blow than after it, and the same width however long or high it is.
  const across=(n,o)=>{const b=box('beam.shaft','beam.strike',n,{plate:0,form:'solid',...o},3,120);return b.r-b.l;};assert.ok(across(2)>across(14)*1.5);assert.equal(across(14),across(14,{tall:2}));
  // 0 is up and 90 to the right, and the foot stays where it is
  for(const [turn,side] of [[0,'t'],[90,'r'],[180,'d'],[-90,'l']]){const b=box('beam.shaft','beam.stand',5,{turn,plate:0}),far={l:-b.l,t:-b.t,r:b.r,d:b.d};for(const k of 'ltrd')assert.ok(k===side?far[k]>250:far[k]<40,turn+' '+JSON.stringify(b));}
  // One can see through the clear one and not through the solid one: how much of what stands behind it is left in its middle.
  const veiled=form=>{const f=cells('beam.shaft','beam.stand',10,{form,plate:0}),b=boardOf('beam.shaft','beam.stand'),X=b.x+f.left*2,Y=b.y+f.top*2;let sum=0,n=0;for(let y=Y-90;y<Y-10;y++)for(let x=X-14;x<X+14;x++){sum+=(f.color[y*f.w+x]>>>24)/255;n++;}return sum/n;};
  assert.ok(veiled('clear')<.45&&veiled('solid')>.95,veiled('clear')+' '+veiled('solid'));
  // The two halves of a hoop are the whole of it and share nothing but the two ends, and the far one lies higher
  {const [both,near,far]=['both','near','far'].map(side=>box('beam.hoop','beam.scan',10,{side},3));assert.ok(near.all+far.all>=both.all&&near.all+far.all<both.all*1.1,[both.all,near.all,far.all].join(' '));assert.ok(far.t<near.t&&near.d>far.d);}
  // Hoops leave the floor one after the other and rise.
  {const top=n=>-box('beam.hoop','beam.climb',n,{},3,30).t;assert.ok(top(1)<top(6)&&top(6)<top(14),[1,6,14].map(top).join(' '));}
  for(const {id:motion} of BEAM_MOTIONS.filter(m=>!m.round)){assert.ok(kitLength({motion,life:1.6})>kitLength({motion,life:1}));assert.equal(kitLength({motion,life:1,tall:2}),kitLength({motion,life:1}));}
  // no picture is cut, at the largest there is, up or lying
  for(const m of BEAM_MOTIONS)for(const turn of [0,90,-30])for(const n of [2,8]){
    const [{width,height},rgba,cue]=picture(kitEffectId(m.materials[0]),{motion:m.id,size:1.6,spread:2,tall:2,edge:1,turn},n);assert.ok(!kitCropped(cue)&&!kitLost(cue),m.id);
    for(let x=0;x<width;x++)assert.ok(!rgba[x*4+3]&&!rgba[((height-1)*width+x)*4+3],m.id+' '+turn);for(let y=0;y<height;y++)assert.ok(!rgba[y*width*4+3]&&!rgba[(y*width+width-1)*4+3],m.id+' '+turn);
  }
  assert.ok(motions.length===6);
  // Saved and opened again it is the same. From one to the other its colour, its height and its direction stay; its form and its movement are those of the other one.
  const {document,cueId}=alone('kit-beam-shaft',{motion:'beam.strike',tall:1.4,turn:30,edge:.6,form:'woven',tint:'gold',plate:.4}),to=(id,from=document,cue=cueId)=>replaceEffect(from,cue,id).document.cues[0].options;
  assert.deepEqual(parseGuidedDocument(serializeGuidedDocument(document)),document);
  assert.deepEqual(['tint','motion','form','tall','turn','edge','side'].map(k=>to('kit-beam-hoop')[k]),['gold','beam.climb','line',1.4,30,.6,'both']);assert.deepEqual(['tint','motion'].map(k=>to('kit-smoke-curl')[k]),['fire',LOOP]);assert.ok(!('tall' in to('kit-smoke-curl')));
});

test('the marks of a cut have ways of their own that all three share, a white edge that lets go first and afterimages that stay, and a picture as large as their way',()=>{
  const ids=SHARED_FAMILIES.find(f=>f.id==='blade').materials,colours=Object.keys(BLADES);assert.deepEqual(ids,BLADE_MATERIALS.map(m=>m.id));
  const picture=(id,options,n=4,seed=1)=>{const cue=kitCue(kitEffect(id));for(const [k,v] of Object.entries(options))setKitOption(cue,k,v);cue.options.seed=seed;const p=createCatalogCueProject(cue,1);return [p,renderProject(p,(n+.5)/30).rgba,cue];};
  const cells=(material,motion,n,o={},seed=3)=>drawKitMaterial(n,seed,{material,motion,size:1,spread:1,amount:1,life:1,...o}),lit=f=>f.color.some(v=>v>>>24);
  for(const {id,tint} of BLADE_MATERIALS){
    const effect=kitEffect(kitEffectId(id)),options=Object.fromEntries(effect.options.map(o=>[o.key,o])),own=BLADE_MOTIONS.filter(m=>m.materials.includes(id)),paths=Object.keys(BLADE_PATHS[id].values);
    assert.ok(!options.warm);assert.deepEqual([options.tint.label,options.tint.default,options.tint.values,options.size.label],['날빛',tint,colours,'굵기']);assert.deepEqual([options.path.label,options.path.values],['베는 길',['over','under','down','up','flat']]);
    assert.deepEqual(effect.kit.motions.map(m=>m.id),[LOOP,...own.map(m=>m.id)]);
    const wrong=alone(effect.id).document;wrong.cues[0].options.path='round';assert.throws(()=>validateGuidedDocument(wrong));
    const seen=new Set(colours.map(tint=>Buffer.from(picture(effect.id,{motion:own[0].id,tint})[1].buffer).toString('base64')));assert.equal(seen.size,colours.length,id);
    for(const path of paths)for(const form of Object.keys(BLADE_FORMS[id].values))for(const seed of [1,7,42]){
      const name=[id,path,form,seed].join(' ');{const [a,b]=[0,60].map(n=>cells(id,LOOP,n,{form,path},seed));same(a.color,b.color,name);assert.ok(lit(cells(id,LOOP,4,{form,path},seed)),name);}
      for(const m of own){const last=m.frames(1);assert.ok(lit(cells(id,m.id,4,{form,path},seed))&&!lit(cells(id,m.id,last,{form,path},seed)),m.id+' '+name);assert.ok(!lit(cells(id,m.id,m.frames(1.6),{form,path,life:1.6},seed)),m.id+' '+name+' long');}
    }
  }
  const offered=(id,motion)=>kitOptions(kitEffect(id),{motion}).map(o=>o.key).filter(k=>!['motion','tint','studioScale','opacity','seed'].includes(k));
  for(const id of ids.map(kitEffectId)){assert.deepEqual(offered(id,LOOP),['form','path','size','edge'],id);for(const m of kitEffect(id).kit.motions.slice(1))assert.deepEqual(offered(id,m.id),['form','path','size','spread','amount','life','turn','edge'],id+' '+m.id);}
  const differ=(id,motion,key,values,n)=>{const seen=new Set([undefined,...values].map(v=>Buffer.from(picture(id,{motion,...(v===undefined?{}:{[key]:v})},n)[1].buffer).toString('base64')));assert.equal(seen.size,values.length+1,id+' '+key);};
  for(const [id,motion] of [['kit-blade-cut','blade.slash'],['kit-blade-echo','blade.linger'],['kit-blade-sliver','blade.peel'],['kit-blade-sliver','blade.spray']]){differ(id,motion,'form',Object.keys(BLADE_FORMS[kitEffect(id).kit.id].values).slice(1));for(const [key,values] of [['path',['under','down','up','flat']],['turn',[-90,45]],['edge',[.5,1]],['amount',[.4]],['size',[.5,2]],['spread',[.5,2]],['life',[.5,1.6]]])differ(id,motion,key,values,6);}
  // where a frame has something, in cells from the place it hangs by
  const box=(material,motion,n,o={},seed=3,least=0,from='color')=>{const f=cells(material,motion,n,o,seed),b=boardOf(material,motion),X=b.x+f.left*2,Y=b.y+f.top*2;let l=1e9,r=-1e9,t=1e9,d=-1e9,all=0,white=0;
    for(let i=0;i<f.color.length;i++)if(from==='color'?f.color[i]>>>24>least:f.color[i]>>>24||f.light[i]&0xffffff){const x=i%f.w,y=(i-x)/f.w;l=Math.min(l,x-X);r=Math.max(r,x+1-X);t=Math.min(t,y-Y);d=Math.max(d,y+1-Y);all++;if((f.color[i]&0xffffff)===0xffffff)white++;}return {l,t,r,d,all,white};};
  // It is said how far each of them goes, whatever the seed is, and nothing lies outside of that, on every way and at the ends of every setting.
  const PATH=Object.keys(BLADE_PATHS['blade.cut'].values);
  for(const m of BLADE_MOTIONS)for(const material of m.materials)for(const path of PATH)for(const [i,o] of [{},{size:2,spread:2,life:1.6},{size:.4,spread:.3},{turn:35},{turn:-120,size:1.6,spread:1.5}].entries())for(const form of Object.keys(BLADE_FORMS[material].values))for(const n of [0,1,2,4,8,13]){
    const said=bladeReach(material,m.id,{size:1,spread:1,...o,path}),b=box(material,m.id,n,{...o,form,path},11+i,0,'all');if(b.all)assert.ok(b.l>=said[0]&&b.t>=said[1]&&b.r<=said[2]&&b.d<=said[3],[material,m.id,path,form,n,JSON.stringify(o),JSON.stringify(b),said.map(Math.round)].join(' '));
  }
  // The blade is not half way in its first picture and through in its third, on every way; to cut the other way round is the same picture upside down.
  for(const path of PATH){const wide=n=>{const b=box('blade.cut','blade.slash',n,{path},3,120);return b.r-b.l;};assert.ok(wide(0)<wide(2)*.75,path+' '+[0,2].map(wide));}
  for(const [a,b] of [['over','under']])for(const [id,motion] of [['blade.cut','blade.slash'],['blade.echo','blade.linger']]){const [p,q]=[a,b].map(path=>box(id,motion,3,{path}));assert.ok(Math.abs(p.t+q.d)<=2&&Math.abs(p.d+q.t)<=2&&p.l===q.l&&Math.abs(p.r-q.r)<=1,id+' '+JSON.stringify([p,q]));}
  for(const [path,way] of [['over',1],['under',-1],['down',1],['up',-1]]){const [a,b]=[0,2].map(n=>box('blade.cut','blade.slash',n,{path},3,120));assert.ok(way>0?b.d>a.d+8:b.t<a.t-8,path);assert.ok(b.r>=a.r,path);}
  // The white edge is widest when the blade is through and gone before its smear is. The afterimages come later, stay for longer and are never white.
  const white=n=>box('blade.cut','blade.slash',n).white;assert.ok(white(2)>250&&white(5)<white(2)*.8&&white(8)===0&&box('blade.cut','blade.slash',8).all>0,[2,5,8].map(white).join(' '));
  assert.equal(box('blade.echo','blade.linger',0).all,0);assert.ok(box('blade.echo','blade.linger',12).all>0&&!box('blade.cut','blade.slash',12).all);for(let n=0;n<17;n++)assert.equal(box('blade.echo','blade.linger',n).white,0);
  // each layer is as long as there is something of it, and no picture at its end is bare
  assert.deepEqual([['kit-blade-cut','blade.slash'],['kit-blade-echo','blade.linger'],['kit-blade-sliver','blade.peel']].map(([id,motion])=>{const cue=kitCue(kitEffect(id));setKitOption(cue,'motion',motion);return cue.duration;}),[.3666,.5666,.7]);
  // The edge alone is all of its white, and the smear has none
  assert.equal(box('blade.cut','blade.slash',2,{form:'smear'}).white,0);assert.equal(box('blade.cut','blade.slash',2,{form:'edge'}).white,white(2));
  // They lie on each other: the pieces leave where the cut is, and those of its end shoot on from there
  for(const path of PATH){const c=box('blade.cut','blade.slash',2,{path},3,120),p=box('blade.sliver','blade.peel',3,{path},3,120);assert.ok(p.l>c.l-20&&p.r<c.r+34&&p.t>c.t-34&&p.d<c.d+34,path+JSON.stringify([c,p]));}
  for(const id of ids){const motion=BLADE_MOTIONS.find(m=>m.materials.includes(id)).id;assert.ok(kitLength({motion,life:1.6})>kitLength({motion,life:1}));assert.equal(kitLength({motion,life:1,spread:2}),kitLength({motion,life:1}));}
  // no picture is cut, at the largest there is, whichever way it goes
  for(const m of BLADE_MOTIONS)for(const id of m.materials)for(const path of PATH)for(const turn of [0,45]){
    const [{width,height},rgba,cue]=picture(kitEffectId(id),{motion:m.id,size:2,spread:2,edge:1,path,turn},5);assert.ok(!kitCropped(cue)&&!kitLost(cue),m.id);
    for(let x=0;x<width;x++)assert.ok(!rgba[x*4+3]&&!rgba[((height-1)*width+x)*4+3],[id,m.id,path,turn].join(' '));for(let y=0;y<height;y++)assert.ok(!rgba[y*width*4+3]&&!rgba[(y*width+width-1)*4+3],[id,m.id,path,turn].join(' '));
  }
  // Saved and opened again it is the same. From one to another its colour, its way and its direction stay; its form is that of the other one, and its movement where that has it.
  const {document,cueId}=alone('kit-blade-cut',{path:'up',turn:30,edge:.6,form:'edge',tint:'rose',size:1.4}),to=(id,from=document,cue=cueId)=>replaceEffect(from,cue,id).document.cues[0].options;
  assert.deepEqual(parseGuidedDocument(serializeGuidedDocument(document)),document);
  assert.deepEqual(['tint','motion','form','path','turn','edge','size'].map(k=>to('kit-blade-echo')[k]),['rose','blade.linger','both','up',30,.6,1.4]);assert.deepEqual(['tint','motion','form','path'].map(k=>to('kit-blade-sliver')[k]),['rose','blade.peel','turn','up']);
  assert.deepEqual(['tint','motion'].map(k=>to('kit-smoke-curl')[k]),['fire',LOOP]);assert.ok(!('path' in to('kit-smoke-curl')));
});

test('the sparks of a blow have ways of their own, go where the blow goes and bend with their way, and leave no bare picture and no cut one',()=>{
  const family=SHARED_FAMILIES.find(f=>f.id==='blow'),colours=Object.keys(BLOWS),[{id,tint,from}]=BLOW_MATERIALS,SPARKS=BLOW_MOTIONS.filter(m=>m.materials.includes(id)),kit=kitEffectId(id),effect=kitEffect(kit),options=Object.fromEntries(effect.options.map(o=>[o.key,o]));
  // Beside them are the light of the ground slam, under this heading as well with the ID and the settings it had, and the warmth, which has a test of its own.
  assert.deepEqual([BLOW_MATERIALS.length,family.materials,SPARKS.length],[2,['blow.spark','light.gash','blow.warmth'],4]);
  const picture=(options,n=4,seed=1)=>{const cue=kitCue(effect);for(const [k,v] of Object.entries(options))setKitOption(cue,k,v);cue.options.seed=seed;const p=createCatalogCueProject(cue,1);return [p,renderProject(p,(n+.5)/30).rgba,cue];};
  const cells=(motion,n,o={},seed=3)=>drawKitMaterial(n,seed,{material:id,motion,size:1,spread:1,amount:1,life:1,...o}),lit=f=>f.color.some(v=>v>>>24);
  assert.ok(!options.warm&&!options.form);assert.deepEqual([options.tint.label,options.tint.default,options.tint.values,options.size.label],['불티색',tint,colours,'불티 굵기']);
  assert.deepEqual(effect.kit.motions.map(m=>m.id),[LOOP,...SPARKS.map(m=>m.id)]);assert.deepEqual([from.length,kitCue(effect).options.motion],[4,'blow.ahead']);
  const seen=new Set(colours.map(tint=>Buffer.from(picture({motion:'blow.ahead',tint})[1].buffer).toString('base64')));assert.equal(seen.size,colours.length);
  for(const seed of [1,7,42]){
    const [a,b]=[0,60].map(n=>cells(LOOP,n,{},seed));same(a.color,b.color,'sample '+seed);assert.ok(lit(cells(LOOP,4,{},seed)));
    // each layer is as long as there is something of it, however long it is made
    for(const m of SPARKS)for(const life of [.4,1,1.6]){const last=m.frames(life);assert.ok(lit(cells(m.id,2,{life},seed))&&lit(cells(m.id,last-2,{life},seed))&&!lit(cells(m.id,last,{life},seed)),[m.id,life,seed].join(' '));}
  }
  const offered=motion=>kitOptions(effect,{motion}).map(o=>o.key).filter(k=>!['motion','tint','studioScale','opacity','seed'].includes(k));
  assert.deepEqual(offered(LOOP),['size','edge']);for(const m of SPARKS)assert.deepEqual(offered(m.id),['size','spread','amount','life','tail','turn','edge'],m.id);
  const differ=(motion,key,values,n)=>{const seen=new Set([undefined,...values].map(v=>Buffer.from(picture({motion,...(v===undefined?{}:{[key]:v})},n)[1].buffer).toString('base64')));assert.equal(seen.size,values.length+1,motion+' '+key);};
  for(const {id:motion} of SPARKS)for(const [key,values] of [['turn',[180]],['edge',[.5,1]],['amount',[.4]],['size',[.5,2]],['spread',[.5,2]],['life',[.5,1.6]],['tail',[.5,3]]])differ(motion,key,values,5);
  // where a frame has something, in cells from the place it hangs by
  const box=(motion,n,o={},seed=3,least=0)=>{const f=cells(motion,n,o,seed),b=boardOf(id,motion),X=b.x+f.left*2,Y=b.y+f.top*2;let l=1e9,r=-1e9,t=1e9,d=-1e9,all=0,right=0;
    for(let i=0;i<f.color.length;i++)if(f.color[i]>>>24>least){const x=i%f.w,y=(i-x)/f.w;l=Math.min(l,x-X);r=Math.max(r,x+1-X);t=Math.min(t,y-Y);d=Math.max(d,y+1-Y);all++;if(x>=X)right++;}return {l,t,r,d,all,right};};
  // It is said how far each of them goes, whatever the seed is, and nothing lies outside of that at the ends of every setting.
  for(const m of SPARKS)for(const [i,o] of [{},{size:2,spread:2,life:1.6,tail:3},{size:.4,spread:.3},{turn:35},{turn:-120,size:1.6,spread:1.5},{turn:180,life:1.6}].entries())for(const seed of [11,48,205])for(const n of [0,1,2,4,8,13,20]){
    const said=blowReach(id,m.id,{size:1,spread:1,...o}),b=box(m.id,n,o,seed+i);if(b.all)assert.ok(b.l>=said[0]&&b.t>=said[1]&&b.r<=said[2]&&b.d<=said[3],[m.id,seed,n,JSON.stringify(o),JSON.stringify(b),said.map(Math.round)].join(' '));
  }
  // On the way the blow goes, back off a wall, along the floor and never under it, and to both sides at once
  const share=(motion,n,o)=>{const b=box(motion,n,o);return b.right/b.all;};
  assert.ok(share('blow.ahead',4)>.85&&share('blow.ahead',4,{turn:180})<.15&&share('blow.rebound',4)<.05&&share('blow.rebound',4,{turn:180})>.95);assert.ok(share('blow.scatter',4)>.55&&share('blow.scatter',4)<.95);
  for(const n of [1,3,6,10])for(const seed of [1,7,42]){const b=box('blow.skim',n,{},seed);assert.ok(b.d<=1&&b.l>-6,'floor '+n+' '+JSON.stringify(b));}
  // The floor leaves two ways, and only two: turned on its head it is the same as to the left, and the left one is the right one in a mirror.
  {const [a,b,c]=[{},{turn:40},{turn:180}].map(o=>cells('blow.skim',5,o));same(a.color,b.color,'a floor has no slope');const [p,q]=[{},{turn:180}].map(o=>box('blow.skim',5,o));assert.ok(Math.abs(p.r+q.l)<=2&&Math.abs(p.l+q.r)<=2&&p.t===q.t&&p.d===q.d,JSON.stringify([p,q]));assert.ok(lit(c));}
  // They are quick at first and held back: the way of the first three pictures is longer than that of all the rest.
  {const far=n=>box('blow.ahead',n).r;assert.ok(far(3)-far(0)>far(9)-far(3),[0,3,9].map(far).join(' '));}
  // the last of the scattered ones hang there and drift up
  assert.ok(box('blow.scatter',19).all<box('blow.scatter',4).all/4&&box('blow.scatter',19,{},3).all>0);
  // no picture is cut, at the largest there is, whichever way it goes
  for(const m of SPARKS)for(const turn of [0,45,180])for(const n of [3,9]){
    const [{width,height},rgba,cue]=picture({motion:m.id,size:2,spread:2,edge:1,tail:3,turn},n);assert.ok(!kitCropped(cue)&&!kitLost(cue),m.id);
    for(let x=0;x<width;x++)assert.ok(!rgba[x*4+3]&&!rgba[((height-1)*width+x)*4+3],[m.id,turn].join(' '));for(let y=0;y<height;y++)assert.ok(!rgba[y*width*4+3]&&!rgba[(y*width+width-1)*4+3],[m.id,turn].join(' '));
  }
  // Saved and opened again it is the same, and a colour of another kind is refused. To a cut and back its colour, its direction, its edge and its size stay where the other one has them and means the same by them.
  const {document,cueId}=alone(kit,{motion:'blow.scatter',turn:30,edge:.6,tint:'blue',size:1.4,tail:2}),to=(id,from=document,cue=cueId)=>replaceEffect(from,cue,id).document.cues[0].options;
  assert.deepEqual(parseGuidedDocument(serializeGuidedDocument(document)),document);{const wrong=alone(kit).document;wrong.cues[0].options.tint='fire';assert.throws(()=>validateGuidedDocument(wrong));}
  assert.deepEqual(['tint','motion','turn','edge','size'].map(k=>to('kit-blade-sliver')[k]),['blue','blade.peel',30,.6,1.4]);assert.deepEqual(['tint','motion','edge'].map(k=>to('kit-glint-needle')[k]),['blue','glint.dart',.6]);assert.deepEqual(['tint','motion','size'].map(k=>to('kit-spark-streak')[k]),['blue',LOOP,1]);
  const cut=alone('kit-blade-cut',{turn:30,edge:.6,tint:'violet',size:1.4});assert.deepEqual(['tint','motion','turn','edge','size'].map(k=>to(kit,cut.document,cut.cueId)[k]),['violet','blow.ahead',30,.6,1.5]);
});

test('the library has one card for each of the 244 finished effects and none twice',()=>{
  assert.equal(finishedEffects.length,244);
  for(const key of ['id','source','title'])assert.equal(new Set(finishedEffects.map(e=>e[key])).size,244,key);
  assert.equal(finishedEffects.filter(e=>e.whole).length,10);
  assert.deepEqual(finishedEffects.filter(e=>e.assembly).map(e=>e.title).sort(),['로켓 발사와 폭발','지면 내리찍기','파이어볼 던지기'].sort());
  assert.equal(searchFinished({filter:'versions'}).length,31);
  // every name that is on a card finds that card, the other names of an effect too
  for(const e of finishedEffects)for(const search of [e.title,e.english])assert.ok(searchFinished({search}).includes(e),search);
  for(const search of ['로켓','로켓 발사와 폭발','발사와 폭발','rocket','Rocket launcher'])assert.ok(searchFinished({search}).some(e=>e.title==='로켓 발사와 폭발'),search);
  // everything that could be added before still can be: the finished ones here, the four pieces of the Studio with the materials
  const reachable=new Set([...finishedEffects.map(e=>e.id),...basicItems.map(e=>e.id)]);
  assert.deepEqual([...catalog.effects,...catalog.materials].filter(e=>!reachable.has(e.id)),[]);
  for(const e of [...finishedEffects,...kitItems])assert.ok(existsSync(new URL('../studio/thumbnails/'+e.id+'.png',import.meta.url)),e.id);
});

test('the dust of a blow has ways of its own, lies on the floor, can be had in two halves round somebody, and leaves no bare picture and no cut one',()=>{
  const [{id,tint,from}]=DUST_MATERIALS,colours=Object.keys(DUSTS),kit=kitEffectId(id),effect=kitEffect(kit),options=Object.fromEntries(effect.options.map(o=>[o.key,o]));
  assert.deepEqual([DUST_MATERIALS.length,SHARED_FAMILIES.find(f=>f.id==='dust').materials,from.length,kitCue(effect).options.motion],[1,['dust.roll','billow.hewn'],11,'dust.press']);
  assert.ok(!options.warm&&!options.form&&!options.edge);assert.deepEqual([options.tint.label,options.tint.default,options.tint.values,options.size.label],['흙빛',tint,colours,'덩이 굵기']);
  assert.deepEqual(effect.kit.motions.map(m=>m.id),[LOOP,...DUST_MOTIONS.map(m=>m.id)]);
  const cells=(motion,n,o={},seed=3)=>drawKitMaterial(n,seed,{material:id,motion,size:1,spread:1,amount:1,life:1,...o}),lit=f=>f.color.some(v=>v>>>24),key=f=>Buffer.from(f.color.buffer).toString('base64');
  assert.equal(new Set(colours.map(tint=>key(cells('dust.press',6,{tint})))).size,colours.length);
  for(const seed of [1,7,42]){
    const [a,b]=[0,60].map(n=>cells(LOOP,n,{},seed));same(a.color,b.color,'sample '+seed);for(const n of [0,29,30,59])assert.ok(lit(cells(LOOP,n,{},seed)));
    // each layer is as long as there is something of it, however long it is made
    for(const m of DUST_MOTIONS)for(const life of [.4,1,1.6]){const last=m.frames(life);assert.ok(lit(cells(m.id,0,{life},seed))&&lit(cells(m.id,last-1,{life},seed))&&!lit(cells(m.id,last,{life},seed)),[m.id,life,seed].join(' '));}
  }
  // what a movement has no use for is not offered, and does nothing if it is still there from another one
  const offered=motion=>kitOptions(effect,{motion}).map(o=>o.key).filter(k=>!['motion','tint','studioScale','opacity','seed'].includes(k)),plain=['size','spread','amount','life'];
  assert.deepEqual([LOOP,'dust.press','dust.heave','dust.sink'].map(offered),[['size'],plain,plain,plain]);assert.deepEqual(['dust.drive','dust.trail','dust.ring'].map(m=>offered(m).sort()),[[...plain,'path'].sort(),[...plain,'path'].sort(),[...plain,'side'].sort()]);
  for(const motion of [LOOP,'dust.press','dust.heave','dust.sink','dust.ring'])same(cells(motion,9,{path:'left'}).color,cells(motion,9).color,motion+' has no direction');
  for(const motion of [LOOP,'dust.press','dust.drive','dust.trail','dust.heave','dust.sink'])for(const side of ['near','far'])same(cells(motion,9,{side}).color,cells(motion,9).color,motion+' has no far side');
  for(const {id:motion} of DUST_MOTIONS)for(const [k,values] of [['amount',[.4]],['size',[.5,2]],['spread',[.5,2]],['life',[.5,1.6]],...['dust.drive','dust.trail'].includes(motion)?[['path',['left']]]:[],...motion==='dust.ring'?[['side',['near','far']]]:[]])
    assert.equal(new Set([undefined,...values].map(v=>key(cells(motion,9,v===undefined?{}:{[k]:v})))).size,values.length+1,motion+' '+k);
  // where a picture has something, in cells from the place it hangs by, and how much of it is to the right
  const box=(motion,n,o={},seed=3)=>{const f=cells(motion,n,o,seed),b=boardOf(id,motion),X=b.x+f.left*2,Y=b.y+f.top*2;let l=1e9,r=-1e9,t=1e9,d=-1e9,all=0,right=0,y0=0,x0=0;
    for(let i=0;i<f.color.length;i++){const a=f.color[i]>>>24;if(!a)continue;const x=i%f.w,y=(i-x)/f.w;l=Math.min(l,x-X);r=Math.max(r,x+1-X);t=Math.min(t,y-Y);d=Math.max(d,y+1-Y);all+=a;y0+=a*(y-Y);x0+=a*(x-X);if(x>=X)right+=a;}return {l,t,r,d,all,right:right/all,x:x0/all,y:y0/all};};
  // It is said how far each of them goes, whatever the seed is, and nothing lies outside of that at the ends of every setting.
  for(const m of DUST_MOTIONS)for(const [i,o] of [{},{size:2,spread:2,life:1.6},{size:.4,spread:2},{size:2,spread:.3},{path:'left',spread:1.6}].entries())for(const seed of [11,48,205])for(const n of [0,2,6,13,24,40]){
    const said=dustReach(id,m.id,{size:1,spread:1,...o}),b=box(m.id,n,o,seed+i);if(b.all)assert.ok(b.l>=said[0]&&b.t>=said[1]&&b.r<=said[2]&&b.d<=said[3],[m.id,seed,n,JSON.stringify(o),JSON.stringify(b),said].join(' '));
  }
  // It lies on the floor from the first picture to the last ones, and only what goes round somebody comes nearer than the line of their feet.
  for(const m of DUST_MOTIONS)for(const seed of [1,7,42])for(const n of [0,3,8,14,20]){const b=box(m.id,n,{},seed);assert.ok(b.d>=-1&&b.d<=(m.id==='dust.ring'?20:11),[m.id,seed,n,b.d].join(' '));}
  // Pressed down it goes to both sides, driven it goes on to one, and to the left one just as far. What was swept up drifts the way that the sweep went.
  const mean=(motion,n,o,what)=>[1,2,3,4,5,6,7,8].map(seed=>box(motion,n,o,seed)[what]).reduce((a,b)=>a+b)/8;
  for(const n of [6,16])assert.ok(Math.abs(mean('dust.press',n,{},'right')-.5)<.12&&mean('dust.drive',n,{},'r')>-1.25*mean('dust.drive',n,{},'l')&&-mean('dust.drive',n,{path:'left'},'l')>1.25*mean('dust.drive',n,{path:'left'},'r'),n+' '+[mean('dust.press',n,{},'right'),mean('dust.drive',n,{},'r'),mean('dust.drive',n,{},'l')]);
  assert.ok(mean('dust.trail',2,{},'x')<-20&&mean('dust.trail',26,{},'x')>40&&mean('dust.trail',2,{path:'left'},'x')>20&&mean('dust.trail',26,{path:'left'},'x')<-40);
  // The one that comes out of the ground stands twice as high as the one that is pressed down, and what only falls never rises: it is lower at last than it was.
  assert.ok(mean('dust.heave',20,{},'t')<1.5*mean('dust.press',20,{},'t'));assert.ok(mean('dust.sink',4,{},'t')<1.4*mean('dust.sink',22,{},'t')&&mean('dust.sink',4,{},'t')>-40);
  // The dust round somebody: its far half lies higher than the near one, both together are the whole, and where they stand there is soon less of it than at the sides.
  {const [all,near,far]=[{},{side:'near'},{side:'far'}].map(o=>cells('dust.ring',7,o));for(let i=0;i<all.color.length;i++)assert.equal(!!(all.color[i]>>>24),!!(near.color[i]>>>24||far.color[i]>>>24));
    for(const n of [3,7,14])assert.ok(mean('dust.ring',n,{side:'far'},'y')<mean('dust.ring',n,{side:'near'},'y')-3,n+' far and near');}
  // no picture is cut, at the largest there is
  for(const m of DUST_MOTIONS)for(const path of ['right','left']){
    const cue=kitCue(effect);for(const [k,v] of Object.entries({motion:m.id,size:2,spread:2,life:1.6,path}))setKitOption(cue,k,v);assert.ok(!kitCropped(cue)&&!kitLost(cue),m.id);const p=createCatalogCueProject(cue,1);assert.ok(p.width<=512&&p.height<=512);
    for(const n of [6,20]){const {rgba}=renderProject(p,(n+.5)/30),{width,height}=p;for(let x=0;x<width;x++)assert.ok(!rgba[x*4+3]&&!rgba[((height-1)*width+x)*4+3],m.id);for(let y=0;y<height;y++)assert.ok(!rgba[y*width*4+3]&&!rgba[(y*width+width-1)*4+3],m.id);}
  }
  // Saved and opened again it is the same, and a colour of another kind is refused. To the hoops of light and back it keeps the half that is seen, and to smoke its size.
  const {document,cueId}=alone(kit,{motion:'dust.ring',side:'near',tint:'stone',size:1.4}),to=(id,from=document,cue=cueId)=>replaceEffect(from,cue,id).document.cues[0].options;
  assert.deepEqual(parseGuidedDocument(serializeGuidedDocument(document)),document);{const wrong=alone(kit).document;wrong.cues[0].options.tint='fire';assert.throws(()=>validateGuidedDocument(wrong));}
  assert.deepEqual([to('kit-beam-hoop').side,to('kit-smoke-curl').size,to('kit-smoke-curl').motion,to('kit-blade-cut').path],['near',1.4,LOOP,kitCue(kitEffect('kit-blade-cut')).options.path]);
  const hoop=alone('kit-beam-hoop',{side:'far',size:1.3});assert.deepEqual(['side','size','motion','tint'].map(k=>to(kit,hoop.document,hoop.cueId)[k]),['far',1.3,'dust.press','soil']);
});

test('smoke in the air has two shapes with ways of their own, cools from the fire it came of, goes where it is told to, and leaves no bare picture and no cut one',()=>{
  const at=Object.fromEntries(FUME_MOTIONS.map(m=>[m.id,m.materials[0]])),colours=Object.keys(FUMES),ids=FUME_MATERIALS.map(m=>m.id);
  assert.deepEqual([ids,SHARED_FAMILIES.find(f=>f.id==='smoke').materials,FUME_MATERIALS.map(m=>m.from.length)],[['fume.cloud','fume.band'],['smoke.grain','smoke.curl','fume.cloud','fume.band'],[14,4]]);
  const cells=(motion,n,o={},seed=3)=>drawKitMaterial(n,seed,{material:at[motion]??'fume.cloud',motion,size:1,spread:1,amount:1,life:1,...o}),lit=f=>f.color.some(v=>v>>>24),key=f=>Buffer.from(f.color.buffer).toString('base64');
  for(const {id,name,tint,begins} of FUME_MATERIALS){
    const effect=kitEffect(kitEffectId(id)),options=Object.fromEntries(effect.options.map(o=>[o.key,o])),forms=Object.keys(FUME_FORMS[id].values);
    assert.deepEqual([effect.label,kitCue(effect).options.motion,effect.kit.groupLabel],[name,begins,'연기']);assert.ok(!options.warm&&!options.edge&&!options.side);assert.deepEqual([options.tint.default,options.tint.values,options.form.values,kitCue(effect).options.form],[tint,colours,forms,forms[0]]);
    assert.deepEqual(effect.kit.motions.map(m=>m.id),[LOOP,...FUME_MOTIONS.filter(m=>m.materials.includes(id)).map(m=>m.id)]);
    assert.equal(new Set(colours.map(tint=>key(cells(begins,10,{tint})))).size,colours.length);
    for(const seed of [1,7,42]){const loop=n=>cells(LOOP,n,{material:id},seed);same(loop(0).color,loop(60).color,id+' '+seed);for(const n of [0,29,30,59])assert.ok(lit(loop(n)),id+' '+n);}
  }
  // each layer is as long as there is something of it, however long it is made, and the one that keeps coming ends as it began
  for(const seed of [1,7,42]){
    for(const m of FUME_MOTIONS)for(const life of [.4,1,1.6]){const last=m.frames(life);assert.ok(lit(cells(m.id,0,{life},seed))&&lit(cells(m.id,last-1,{life},seed)),[m.id,life,seed].join(' '));if(!m.round)assert.ok(!lit(cells(m.id,last,{life},seed)),[m.id,life,seed,last].join(' '));}
    same(cells('fume.stream',0,{},seed).color,cells('fume.stream',60,{},seed).color,'stream '+seed);
  }
  // what a movement has no use for is not offered, and does nothing if it is still there from another one
  const offered=motion=>kitOptions(kitEffect(kitEffectId(at[motion])),{motion}).map(o=>o.key).filter(k=>!['motion','tint','studioScale','opacity','seed'].includes(k)).sort(),plain=['form','size','spread','amount','life'],onward=['fume.shove','fume.trail','fume.hook'];
  for(const {id:motion} of FUME_MOTIONS)assert.deepEqual(offered(motion),[...plain,...onward.includes(motion)?['path']:[],...motion==='fume.stream'?['turn']:[]].sort(),motion);
  for(const {id:motion} of FUME_MOTIONS){
    if(!onward.includes(motion))same(cells(motion,9,{path:'left'}).color,cells(motion,9).color,motion+' has no direction');if(motion!=='fume.stream')same(cells(motion,9,{turn:90}).color,cells(motion,9).color,motion+' is not turned');
    for(const [k,values] of [['amount',[.4]],['size',[.5,2]],['spread',[.5,2]],['life',[.5,1.6]],['form',[Object.keys(FUME_FORMS[at[motion]].values)[1]]],...onward.includes(motion)?[['path',['left']]]:[],...motion==='fume.stream'?[['turn',[-90,45,180]]]:[]])
      assert.equal(new Set([undefined,...values].map(v=>key(cells(motion,9,v===undefined?{}:{[k]:v})))).size,values.length+1,motion+' '+k);
  }
  // where a picture has something, in cells from the place it hangs by, and how much redder than blue it is
  const box=(motion,n,o={},seed=3)=>{const f=cells(motion,n,o,seed),b=boardOf(at[motion],motion),X=b.x+f.left*2,Y=b.y+f.top*2;let l=1e9,r=-1e9,t=1e9,d=-1e9,all=0,y0=0,x0=0,red=0;
    for(let i=0;i<f.color.length;i++){const c=f.color[i],a=c>>>24;if(!a)continue;const x=i%f.w,y=(i-x)/f.w;l=Math.min(l,x-X);r=Math.max(r,x+1-X);t=Math.min(t,y-Y);d=Math.max(d,y+1-Y);all+=a;y0+=a*(y-Y);x0+=a*(x-X);red+=a*((c&255)-(c>>>16&255));}return {l,t,r,d,all,wide:r-l,x:x0/all,y:y0/all,red:red/all};};
  const mean=(motion,n,o,what)=>[1,2,3,4,5,6,7,8].map(seed=>box(motion,n,o,seed)[what]).reduce((a,b)=>a+b)/8;
  // It is said how far each of them goes, whatever the seed is, and nothing lies outside of that at the ends of every setting.
  for(const m of FUME_MOTIONS)for(const [i,o] of [{},{size:2,spread:2,life:1.6},{size:.4,spread:2},{size:2,spread:.3},{path:'left',turn:135,spread:1.6}].entries())for(const seed of [11,48,205])for(const n of [0,6,13,24,40]){
    const said=fumeReach(at[m.id],m.id,{size:1,spread:1,...o}),b=box(m.id,n,o,seed+i);if(b.all)assert.ok(b.l>=said[0]&&b.t>=said[1]&&b.r<=said[2]&&b.d<=said[3],[m.id,seed,n,JSON.stringify(o),JSON.stringify(b),said].join(' '));
  }
  // Young it has the fire in its folds, and the older it is the less; cold it never had one.
  for(const motion of ['fume.burst','fume.rise','fume.shove']){const [a,b,c]=[2,10,28].map(n=>mean(motion,n,{},'red'));assert.ok(a>b&&b>c&&a>c+25,motion+' '+[a,b,c]);assert.ok(mean(motion,2,{form:'cold'},'red')<a-20,motion);}
  // A blast climbs and spreads; what is drawn up is twice as high as it and half as wide; both stand on the floor they come from.
  assert.ok(mean('fume.burst',4,{},'y')>mean('fume.burst',18,{},'y')+20&&mean('fume.burst',18,{},'y')>mean('fume.burst',40,{},'y')+20);
  assert.ok(mean('fume.rise',28,{},'t')<1.2*mean('fume.burst',28,{},'t')&&mean('fume.rise',28,{},'wide')<.6*mean('fume.burst',28,{},'wide'));for(const motion of ['fume.burst','fume.rise'])for(const seed of [1,7,42])for(const n of [0,10,24])assert.ok(box(motion,n,{},seed).d<=11,motion+' '+seed+' '+n);
  // Out of a mouth it goes on to one side, slower and slower, and turned round as far to the other.
  {const way=[0,4,10,28].map(n=>mean('fume.shove',n,{},'x'));assert.ok(way[1]-way[0]>way[2]-way[1]&&way[3]>way[2],String(way));for(const motion of ['fume.shove','fume.hook'])assert.ok(Math.abs(mean(motion,10,{path:'left'},'x')+mean(motion,10,{},'x'))<6&&mean(motion,10,{},'x')>20,motion);}
  // What keeps coming goes up of itself and wherever it is turned to.
  {const to=turn=>[mean('fume.stream',20,{turn},'x'),mean('fume.stream',20,{turn},'y')];assert.ok(to(0)[1]<-40&&Math.abs(to(0)[0])<6&&to(90)[0]>30&&to(-90)[0]<-30&&to(180)[1]>20,JSON.stringify([0,90,-90,180].map(to)));}
  // Along a way it is laid from one end to the other, the first of it is the first to go, and it stays where it is. The thread is drawn up, and the hook comes back over its mouth.
  assert.ok(mean('fume.trail',0,{},'x')<-120&&mean('fume.trail',40,{},'x')>30&&mean('fume.trail',0,{path:'left'},'x')>120&&Math.abs(mean('fume.trail',28,{},'y'))<8);
  assert.ok(mean('fume.thread',0,{},'t')>-90&&mean('fume.thread',18,{},'t')<-220&&mean('fume.thread',18,{},'wide')<40&&mean('fume.thread',28,{},'wide')>1.5*mean('fume.thread',10,{},'wide'));
  assert.ok(mean('fume.hook',4,{},'l')>0&&mean('fume.hook',28,{},'l')<-10&&mean('fume.hook',28,{},'x')<mean('fume.hook',10,{},'x')-8);
  // no picture is cut, at the largest there is
  for(const m of FUME_MOTIONS)for(const more of onward.includes(m.id)?[{path:'right'},{path:'left'}]:m.id==='fume.stream'?[{turn:0},{turn:135},{turn:-90}]:[{}]){
    const cue=kitCue(kitEffect(kitEffectId(at[m.id])));for(const [k,v] of Object.entries({motion:m.id,size:2,spread:2,life:1.6,...more}))setKitOption(cue,k,v);assert.ok(!kitCropped(cue)&&!kitLost(cue),m.id);const p=createCatalogCueProject(cue,1);assert.ok(p.width<=512&&p.height<=512);
    for(const n of [6,24]){const {rgba}=renderProject(p,(n+.5)/30),{width,height}=p;for(let x=0;x<width;x++)assert.ok(!rgba[x*4+3]&&!rgba[((height-1)*width+x)*4+3],m.id);for(let y=0;y<height;y++)assert.ok(!rgba[y*width*4+3]&&!rgba[(y*width+width-1)*4+3],m.id);}
  }
  // Saved and opened again it is the same, and a colour of another kind is refused. From one shape to the other it keeps its colour, its size and the way it goes.
  const cloud='kit-fume-cloud',{document,cueId}=alone(cloud,{motion:'fume.shove',path:'left',tint:'violet',size:1.4,form:'cold'}),to=id=>replaceEffect(document,cueId,id).document.cues[0].options;
  assert.deepEqual(parseGuidedDocument(serializeGuidedDocument(document)),document);{const wrong=alone(cloud).document;wrong.cues[0].options.tint='soil';assert.throws(()=>validateGuidedDocument(wrong));}
  assert.deepEqual(['tint','size','path','form','motion'].map(k=>to('kit-fume-band')[k]),['violet',1.4,'left','cold','fume.trail']);assert.deepEqual([to('kit-smoke-curl').size,to('kit-smoke-curl').motion],[1.4,LOOP]);
});

test('fire that is one body has six shapes, each with ways of its own: it cools along its way, stands where it burns, and leaves no bare picture and no cut one',()=>{
  const at=Object.fromEntries(BURN_MOTIONS.map(m=>[m.id,m.materials[0]])),colours=Object.keys(BURNS),ids=BURN_MATERIALS.map(m=>m.id);
  assert.deepEqual([ids,SHARED_FAMILIES.find(f=>f.id==='blast').materials,SHARED_FAMILIES.find(f=>f.id==='flame').materials,BURN_MATERIALS.map(m=>m.from.length)],
    [['burn.fork','burn.layer','burn.puff','burn.log','burn.ember','burn.cloud'],['fire.grain','fire.torn','burn.fork','burn.puff','floor.scorch','burn.cloud'],['flame.grain','flame.clean','spark.streak','spark.ember','burn.layer','burn.log','burn.ember','firework.comet'],[10,6,7,3,12,2]]);
  const cells=(motion,n,o={},seed=3)=>drawKitMaterial(n,seed,{material:at[motion]??'burn.fork',motion,size:1,spread:1,amount:1,life:1,...o}),lit=f=>f.color.some(v=>v>>>24),key=f=>Buffer.from(f.color.buffer).toString('base64');
  for(const {id,name,tint,begins} of BURN_MATERIALS){
    const effect=kitEffect(kitEffectId(id)),options=Object.fromEntries(effect.options.map(o=>[o.key,o])),forms=Object.keys(BURN_FORMS[id]?.values??{});
    assert.deepEqual([effect.label,kitCue(effect).options.motion,effect.kit.groupLabel],[name,begins,'불길']);assert.ok(!options.warm&&!options.edge);assert.deepEqual([options.tint.default,options.tint.values,options.form?.values??[]],[tint,colours,forms]);
    assert.deepEqual(effect.kit.motions.map(m=>m.id),[LOOP,...BURN_MOTIONS.filter(m=>m.materials.includes(id)).map(m=>m.id)]);
    assert.equal(new Set(colours.map(tint=>key(cells(begins,10,{material:id,tint})))).size,colours.length);
    for(const seed of [1,7,42]){const loop=n=>cells(LOOP,n,{material:id},seed);same(loop(0).color,loop(60).color,id+' '+seed);for(const n of [0,29,30,59])assert.ok(lit(loop(n)),id+' '+n);}
  }
  // Each layer is as long as there is something of it, however long it is made. What keeps burning ends as it began.
  for(const seed of [1,7,42])for(const m of BURN_MOTIONS)for(const life of m.knobs.includes('life')?[.4,1,1.6]:[1]){
    const last=m.frames(life),name=[m.id,life,seed].join(' ');assert.ok(lit(cells(m.id,0,{life},seed))&&lit(cells(m.id,last-1,{life},seed)),name);
    if(m.round){if(life===1)same(cells(m.id,0,{},seed).color,cells(m.id,last,{},seed).color,name);}else assert.ok(!lit(cells(m.id,last+1,{life},seed)),name);
  }
  // what a movement has no use for is not offered, and does nothing if it is still there from another one
  const paths=['burn.lick','burn.curl'],sides=['burn.ring','burn.skirt','burn.roll'],turned=['burn.trail','burn.gush','burn.flare','burn.shed'],stands=['burn.bowl','burn.stick','burn.skirt','burn.flare','burn.lick'],formed=id=>!!BURN_FORMS[at[id]];
  const offered=motion=>kitOptions(kitEffect(kitEffectId(at[motion])),{motion}).map(o=>o.key).filter(k=>!['motion','tint','studioScale','opacity','seed'].includes(k)).sort();
  for(const {id:motion} of BURN_MOTIONS)assert.deepEqual(offered(motion),['size','spread','amount',...formed(motion)?['form']:[],...stands.includes(motion)?[]:['life'],...paths.includes(motion)?['path']:[],...sides.includes(motion)?['side']:[],...turned.includes(motion)?['turn']:[]].sort(),motion);
  for(const {id:motion} of BURN_MOTIONS){
    const now=o=>key(cells(motion,9,o)),usual=now({});if(!paths.includes(motion))assert.equal(now({path:'left'}),usual,motion+' has no direction');if(!sides.includes(motion))assert.equal(now({side:'near'}),usual,motion+' has no far side');if(!turned.includes(motion))assert.equal(now({turn:90}),usual,motion+' is not turned');if(stands.includes(motion))assert.equal(now({life:1.6}),usual,motion+' stays');
    for(const [k,values] of [['amount',[.4]],['size',[.5,2]],['spread',[.5,2]],...stands.includes(motion)?[]:[['life',[.5,1.6]]],...formed(motion)?[['form',[Object.keys(BURN_FORMS[at[motion]].values)[1]]]]:[],...paths.includes(motion)?[['path',['left']]]:[],...sides.includes(motion)?[['side',['near','far']]]:[],...turned.includes(motion)?[['turn',[-90,45,180]]]:[]])
      assert.equal(new Set([usual,...values.map(v=>now({[k]:v}))]).size,values.length+1,motion+' '+k);
  }
  // where a picture has something, in cells from the place it hangs by, and how light it is: white fire is the hottest and dark red the coolest
  const box=(motion,n,o={},seed=3)=>{const f=cells(motion,n,o,seed),b=boardOf(at[motion],motion),X=b.x+f.left*2,Y=b.y+f.top*2;let l=1e9,r=-1e9,t=1e9,d=-1e9,all=0,y0=0,x0=0,hot=0,front=0,back=0,many=[0,0];
    for(let i=0;i<f.color.length;i++){const c=f.color[i],a=c>>>24;if(!a)continue;const x=i%f.w-X,y=(i-i%f.w)/f.w-Y,h=(c&255)+(c>>>8&255);l=Math.min(l,x);r=Math.max(r,x+1);t=Math.min(t,y);d=Math.max(d,y+1);all++;y0+=y;x0+=x;hot+=h;const s=x<0?1:0;many[s]++;if(s)back+=h;else front+=h;}return {l,t,r,d,all,wide:r-l,x:x0/all,y:y0/all,hot:hot/all,front:front/many[0],back:back/many[1]};};
  const mean=(motion,n,o,what)=>[1,2,3,4,5,6,7,8].map(seed=>box(motion,n,o,seed)[what]).reduce((a,b)=>a+b)/8;
  // It is said how far each of them goes, whatever the seed is, and nothing lies outside of that at the ends of every setting.
  for(const m of BURN_MOTIONS)for(const [i,o] of [{},{size:2,spread:2,life:1.6},{size:.4,spread:2},{size:2,spread:.3},{path:'left',turn:135,spread:1.6}].entries())for(const seed of [11,48,205])for(const n of [0,6,13,24,40]){
    const said=burnReach(at[m.id],m.id,{size:1,spread:1,...o}),b=box(m.id,n,o,seed+i);if(b.all)assert.ok(b.l>=said[0]&&b.t>=said[1]&&b.r<=said[2]&&b.d<=said[3],[m.id,seed,n,JSON.stringify(o),JSON.stringify(b),said].join(' '));
  }
  // The tail is behind what flies and the hotter the nearer it is to it; what is blown out goes ahead and cools there. Turned round, both are on the other side.
  for(const motion of ['burn.trail','burn.flare','burn.shed'])assert.ok(mean(motion,15,{},'x')<-8&&mean(motion,15,{turn:180},'x')>8,motion);
  assert.ok(mean('burn.gush',15,{},'x')>40&&mean('burn.gush',15,{turn:180},'x')<-40);
  // What bursts and what towers up climbs, cools and gets less; the tower is the narrow one. The ring runs out over the floor and stays low.
  for(const motion of ['burn.burst','burn.tower','burn.ring']){const [a,b,c]=[4,14,26].map(n=>mean(motion,n,{},'hot'));assert.ok(a>b&&b>c,motion+' '+[a,b,c]);if(motion!=='burn.ring')assert.ok(mean(motion,26,{},'d')<14,motion);}
  assert.ok(mean('burn.tower',14,{},'t')<1.3*mean('burn.burst',14,{},'t')&&mean('burn.tower',14,{},'wide')<.6*mean('burn.burst',14,{},'wide'));
  assert.ok(mean('burn.ring',14,{},'wide')>1.25*mean('burn.ring',4,{},'wide')&&mean('burn.ring',14,{},'t')>-90);
  // Of what stands all round, the near half and the far half together are the whole, and the far one is the higher on the picture.
  // The ball that rolls hangs in the air, where the far side is only a little higher.
  for(const motion of sides){assert.ok(mean(motion,12,{side:'far'},'y')<mean(motion,12,{side:'near'},'y')-(motion==='burn.roll'?2:4),motion);for(const side of ['near','far'])assert.ok(mean(motion,12,{side},'all')<mean(motion,12,{},'all'),motion+' '+side);}
  // Balls curl back over the way they came, and to the other side as well; what burns on stays on the floor and gets smaller.
  for(const motion of paths)assert.ok(Math.abs(mean(motion,12,{path:'left'},'x')+mean(motion,12,{},'x'))<6,motion);
  assert.ok(mean('burn.linger',0,{},'d')<8&&mean('burn.linger',60,{},'all')<.6*mean('burn.linger',10,{},'all'));
  // A fire on logs stands on the floor and is wide or narrow; without the heart it has no white in it. Embers spread and get fewer.
  assert.ok(mean('burn.bowl',20,{},'wide')>1.5*mean('burn.stick',20,{},'wide')&&mean('burn.stick',20,{},'t')<-40);
  assert.ok(mean('burn.bowl',20,{form:'plain'},'all')>0&&mean('burn.waft',30,{},'wide')>2*mean('burn.waft',4,{},'wide')&&mean('burn.waft',58,{},'all')<.5*mean('burn.waft',8,{},'all'));
  assert.ok(mean('burn.waft',9,{form:'dot'},'all')<mean('burn.waft',9,{},'all'));
  // no picture is cut, at the largest there is
  for(const m of BURN_MOTIONS)for(const more of paths.includes(m.id)?[{path:'right'},{path:'left'}]:turned.includes(m.id)?[{turn:0},{turn:135},{turn:-90}]:[{}]){
    const cue=kitCue(kitEffect(kitEffectId(at[m.id])));for(const [k,v] of Object.entries({motion:m.id,size:2,spread:2,life:1.6,...more}))setKitOption(cue,k,v);assert.ok(!kitCropped(cue)&&!kitLost(cue),m.id);const p=createCatalogCueProject(cue,1);assert.ok(p.width<=512&&p.height<=512);
    for(const n of [6,24]){const {rgba}=renderProject(p,(n+.5)/30),{width,height}=p;for(let x=0;x<width;x++)assert.ok(!rgba[x*4+3]&&!rgba[((height-1)*width+x)*4+3],m.id);for(let y=0;y<height;y++)assert.ok(!rgba[y*width*4+3]&&!rgba[(y*width+width-1)*4+3],m.id);}
  }
  // Saved and opened again it is the same, and a colour of another kind is refused. To another fire it keeps its colour, its size and where it goes.
  const fork='kit-burn-fork',{document,cueId}=alone(fork,{motion:'burn.trail',turn:45,tint:'violet',size:1.4}),to=id=>replaceEffect(document,cueId,id).document.cues[0].options;
  assert.deepEqual(parseGuidedDocument(serializeGuidedDocument(document)),document);{const wrong=alone(fork).document;wrong.cues[0].options.tint='soil';assert.throws(()=>validateGuidedDocument(wrong));}
  assert.deepEqual(['tint','size','turn','motion'].map(k=>to('kit-burn-layer')[k]),['violet',1.4,45,'burn.flare']);assert.deepEqual([to('kit-fire-torn').tint,to('kit-fire-torn').size,to('kit-smoke-curl').size],['violet',1.4,1.4]);
});

test('balls of fire have three rims, embers a lump that burns, and a cloud carries its fire: each is its own to look at, goes ways of its own, and the first look stays as it was',()=>{
  const cells=(material,motion,n,o={},seed=3)=>drawKitMaterial(n,seed,{material,motion,tint:'fire',size:1,spread:1,amount:1,life:1,...o}),bytes=f=>Buffer.from(f.color.buffer).toString('base64'),some=f=>f.color.reduce((a,c)=>a+(c>>>24?1:0),0);
  assert.deepEqual([BURN_FORMS['burn.puff'].values,BURN_FORMS['burn.ember'].values,BURN_FORMS['burn.cloud'].values].map(v=>Object.keys(v)),[['round','rimmed','shred'],['cross','dot','chunk'],['soft','cel']]);
  // A layer that was saved before says nothing of a form, or names one there is no more: it is drawn as it was, by the first of them.
  for(const [id,ways] of [['burn.puff',[LOOP,'burn.fling','burn.curl','burn.linger','burn.toss']],['burn.ember',[LOOP,'burn.waft','burn.shed']],['burn.cloud',[LOOP,'burn.roll','burn.stem']]]){
    const effect=kitEffect(kitEffectId(id)),forms=Object.keys(BURN_FORMS[id].values);assert.deepEqual(effect.kit.motions.map(m=>m.id),ways);
    for(const motion of ways){
      const n=motion==='burn.toss'?16:12;same(cells(id,motion,n).color,cells(id,motion,n,{form:forms[0]}).color,motion);same(cells(id,motion,n).light,cells(id,motion,n,{form:forms[0]}).light,motion);
      assert.equal(new Set(forms.map(form=>bytes(cells(id,motion,n,{form})))).size,forms.length,motion);
      if(motion===LOOP)for(const form of forms)for(const seed of [1,7,42])same(cells(id,LOOP,0,{form},seed).color,cells(id,LOOP,60,{form},seed).color,id+' '+form);
      // nothing of any form is lost at the ends of the settings, whatever the seed is
      for(const form of forms)for(const [i,o] of [{},{size:2,spread:2,life:1.6},{size:.4,spread:.3,life:.4}].entries()){
        const known=kitOptions(effect,{motion}).map(o=>o.key),cue=layerOf(effect.id,motion,{form,...Object.fromEntries(Object.entries(o).filter(([k])=>known.includes(k)))}),lost=outside(cue);assert.ok(!kitCropped(cue)&&!kitLost(cue),motion);
        for(const seed of [8,48,205])for(const n of [1,6,21])assert.ok(!lost(n,seed+i).cells,[motion,form,n,seed+i,JSON.stringify(o)].join(' '));
      }
    }
  }
  // The pieces of a way are dealt by where they stand in the list of ways: what was there before the last ones is as it was in every cell and light, so that no saved work changes when another one comes.
  for(const [id,said] of [['burn.fork','7bdb60d72ea6'],['burn.layer','65dff6746ad2'],['burn.puff','1c9754db9eb3'],['burn.log','86f8a772cab4'],['burn.ember','3e0faae62544']]){
    const all=createHash('sha256');for(const m of kitEffect(kitEffectId(id)).kit.motions.map(m=>m.id).filter(m=>m!=='burn.toss'))for(const n of [4,16]){const f=cells(id,m,n,{},7);all.update(m+n+[f.w,f.h,f.left,f.top]).update(f.color).update(f.light);}assert.equal(all.digest('hex').slice(0,12),said,id);
  }
  // The dark rim is a colour and no other shape: the same cells, some of them a shade deeper, and only in balls that are still hot. The torn one has fewer cells or others, and the lump that burns is no larger than four.
  {const at=form=>cells('burn.puff','burn.linger',6,{form}),[plain,rimmed,shred]=['round','rimmed','shred'].map(at);assert.equal(some(plain),some(rimmed));let other=0;for(let i=0;i<plain.color.length;i++)if(plain.color[i]!==rimmed.color[i])other++;assert.ok(other>4&&other<some(plain)*.6,other+' of '+some(plain));assert.notEqual(some(shred),some(plain));}
  {const seen=[],spots=[];chunk((...a)=>seen.push(a),(...a)=>spots.push(a),10,20,1);chunk((...a)=>seen.push(a),(...a)=>spots.push(a),10,20,-1);assert.deepEqual([seen,spots],[[[10,20,1.6,3],[10,20,1.6,3]],[[10,20,0],[11,20,1],[10,20,1],[11,20,1]]]);}
  // What is thrown goes out to both sides and comes down again; what it leaves on its way is cooler than itself.
  const box=(material,motion,n,o={},seed=3)=>{const f=cells(material,motion,n,o,seed),b=boardOf(material,motion),X=b.x+f.left*2,Y=b.y+f.top*2;let l=1e9,r=-1e9,t=1e9,d=-1e9,all=0,y0=0,hot=0,red=0;for(let i=0;i<f.color.length;i++){const c=f.color[i];if(!(c>>>24))continue;const x=i%f.w-X,y=(i-i%f.w)/f.w-Y;l=Math.min(l,x);r=Math.max(r,x+1);t=Math.min(t,y);d=Math.max(d,y+1);all++;y0+=y;if((c&255)>200)hot++;if((c&255)>(c>>>16&255)+40)red++;}return {l,t,r,d,all,y:y0/all,hot:hot/all,red:red/all};};
  const mean=(...a)=>{const what=a.pop();return [1,2,3,4,5,6,7,8].map(seed=>box(...a,seed)[what]).reduce((p,q)=>p+q)/8;};
  assert.ok(mean('burn.puff','burn.toss',12,{},'l')<-40&&mean('burn.puff','burn.toss',12,{},'r')>40&&mean('burn.puff','burn.toss',12,{},'t')<mean('burn.puff','burn.toss',3,{},'t'));
  // The ball rolls up, gets larger, and turns from fire to smoke; the last of it is thinner. The stem has its fire below. Of both looks the one in steps has more neighbours of one colour.
  const roll=(n,what,o={})=>mean('burn.cloud','burn.roll',n,o,what);
  assert.ok(roll(60,'y')<roll(10,'y')-20&&roll(40,'all')>2*roll(3,'all')&&roll(3,'hot')>.5&&roll(30,'hot')<.35&&roll(80,'hot')===0&&roll(90,'all')<roll(80,'all'));
  {const f=cells('burn.cloud','burn.stem',20),half=f.h>>1,red=(a,b)=>{let n=0,all=0;for(let i=a*f.w;i<b*f.w;i++){const c=f.color[i];if(c>>>24){all++;if((c&255)>(c>>>16&255)+60)n++;}}return n/all;};assert.ok(red(half,f.h)>red(0,half));}
  for(const n of [30,50,70]){const flat=form=>{const f=cells('burn.cloud','burn.roll',n,{form});let like=0,all=0;for(let i=0;i+1<f.color.length;i++)if(i%f.w<f.w-1&&f.color[i]>>>24&&f.color[i+1]>>>24){all++;if(f.color[i]===f.color[i+1])like++;}return like/all;};assert.ok(flat('cel')>flat('soft')+.01,n+' '+flat('cel')+' '+flat('soft'));}
  // The halves of the ball for somebody in the middle: neither has all of it, and there is no cell in them that the whole has not.
  for(const n of [8,30,60]){const [all,near,far]=['both','near','far'].map(side=>cells('burn.cloud','burn.roll',n,{side}));assert.ok(some(near)&&some(far)&&some(near)<some(all)&&some(far)<some(all));for(let i=0;i<all.color.length;i++)assert.equal(!!(all.color[i]>>>24),!!((near.color[i]>>>24)||(far.color[i]>>>24)),n+' '+i);}
  // two drawings share how such a head is laid: with a heart that is cold there is no fire in it, and every cell of it is inside of its room
  {const H=[0,1,2,3,4,5,6,7,8],T=[20,21,22,23,24,25],lay=o=>{const out=[];lobe((x0,y0,x1,y1,visit)=>{for(let y=Math.floor(y0);y<=y1;y++)for(let x=Math.floor(x0);x<=x1;x++)visit(x+.5,y+.5,x,y);},(c,a,k,i,j)=>out.push([c,i,j]),{x:0,y:0,r:9,fire:0,under:0,a:1,...o},H,T);return out;};
    const cold=lay({}),hot=lay({fire:1});assert.ok(cold.length>100&&cold.every(([c])=>c>=20)&&hot.some(([c])=>c<9)&&[...cold,...hot].every(([,i,j])=>Math.hypot(i,j)<13));}
  // Saved and opened again it is the same. In the place of another fire it keeps the colour and the size, and another colour of smoke is refused.
  const {document,cueId}=alone('kit-burn-cloud',{motion:'burn.stem',form:'cel',tint:'violet',size:1.4,spread:.8});assert.deepEqual(parseGuidedDocument(serializeGuidedDocument(document)),document);
  const next=replaceEffect(document,cueId,'kit-burn-puff').document.cues[0];assert.deepEqual([next.effect,next.options.tint,next.options.size,next.options.form??'round'],['kit-burn-puff','violet',1.4,'round']);
  {const wrong=alone('kit-burn-cloud').document;wrong.cues[0].options.form='rimmed';assert.throws(()=>validateGuidedDocument(wrong));}
});

test('stones are cut or small, each with ways of its own: they fly in arcs, hop lower, come to rest on the floor, and no picture of them is bare or cut',()=>{
  const at=Object.fromEntries(ROCK_MOTIONS.map(m=>[m.id,m.materials[0]])),colours=Object.keys(ROCKS);
  assert.deepEqual([ROCK_MATERIALS.map(m=>m.id),SHARED_FAMILIES.find(f=>f.id==='debris').materials,ROCK_MATERIALS.map(m=>m.from.length)],[['rock.hewn','rock.pebble'],['stone.facet','stone.chip','earth.crumb','rock.hewn','rock.pebble'],[8,14]]);
  const cells=(motion,n,o={},seed=3)=>drawKitMaterial(n,seed,{material:at[motion]??'rock.hewn',motion,size:1,spread:1,amount:1,life:1,...o}),lit=f=>f.color.some(v=>v>>>24),key=f=>Buffer.from(f.color.buffer).toString('base64');
  for(const {id,name,tint,begins} of ROCK_MATERIALS){
    const effect=kitEffect(kitEffectId(id)),options=Object.fromEntries(effect.options.map(o=>[o.key,o])),forms=Object.keys(ROCK_FORMS[id]?.values??{});
    assert.deepEqual([effect.label,kitCue(effect).options.motion,effect.kit.groupLabel],[name,begins,'바위']);assert.ok(!options.warm&&!options.edge&&!options.turn);assert.deepEqual([options.tint.default,options.tint.values,options.form?.values??[]],[tint,colours,forms]);
    assert.deepEqual(effect.kit.motions.map(m=>m.id),[LOOP,...ROCK_MOTIONS.filter(m=>m.materials.includes(id)).map(m=>m.id)]);
    assert.equal(new Set(colours.map(tint=>key(cells(begins,10,{material:id,tint})))).size,colours.length);
    for(const seed of [1,7,42]){const loop=n=>cells(LOOP,n,{material:id},seed);same(loop(0).color,loop(60).color,id+' '+seed);for(const n of [0,29,30,59])assert.ok(lit(loop(n)),id+' '+n);}
  }
  // each layer is as long as there is something of it, however long it is made
  for(const seed of [1,7,42,205])for(const m of ROCK_MOTIONS)for(const life of [.4,1,1.6]){const last=m.frames(life),name=[m.id,life,seed].join(' ');assert.ok(lit(cells(m.id,0,{life},seed))&&lit(cells(m.id,last-1,{life},seed)),name);assert.ok(!lit(cells(m.id,last+1,{life},seed)),name);}
  // what a movement has no use for is not offered, and does nothing if it is still there from another one
  const offered=motion=>kitOptions(kitEffect(kitEffectId(at[motion])),{motion}).map(o=>o.key).filter(k=>!['motion','tint','studioScale','opacity','seed'].includes(k)).sort();
  for(const {id:motion} of ROCK_MOTIONS){
    const cut=at[motion]==='rock.hewn',way=motion==='rock.spall';assert.deepEqual(offered(motion),['size','spread','amount','life',...cut?['flash','side']:['form'],...way?['path']:[]].sort(),motion);
    const now=o=>key(cells(motion,3,o)),usual=now({});if(!way)assert.equal(now({path:'left'}),usual,motion+' has no direction');if(!cut)assert.deepEqual([now({side:'near'}),now({flash:0})],[usual,usual],motion);
    for(const [k,values] of [['amount',[.4]],['size',[.5,2]],['spread',[.5,2]],...cut?[['flash',[0,1.5]],['side',['near','far']]]:[['form',['cornered','chip']]],...way?[['path',['left']]]:[]])assert.equal(new Set([usual,...values.map(v=>now({[k]:v}))]).size,values.length+1,motion+' '+k);
  }
  const box=(motion,n,o={},seed=3)=>{const f=cells(motion,n,o,seed),b=boardOf(o.material??at[motion],motion),X=b.x+f.left*2,Y=b.y+f.top*2;let l=1e9,r=-1e9,t=1e9,d=-1e9,all=0,x0=0,y0=0,gold=0;
    for(let i=0;i<f.color.length;i++){const c=f.color[i];if(!(c>>>24))continue;const x=i%f.w-X,y=(i-i%f.w)/f.w-Y;l=Math.min(l,x);r=Math.max(r,x+1);t=Math.min(t,y);d=Math.max(d,y+1);all++;x0+=x;y0+=y;if((c&255)>(c>>>16&255)+60)gold++;}return {l,t,r,d,all,wide:r-l,x:x0/all,y:y0/all,gold:gold/all};};
  const mean=(motion,n,o,what)=>[1,2,3,4,5,6,7,8].map(seed=>box(motion,n,o,seed)[what]).reduce((a,b)=>a+b)/8;
  // It is said how far each of them goes, whatever the seed is, and nothing lies outside of that at the ends of every setting.
  for(const m of ROCK_MOTIONS)for(const [i,o] of [{},{size:2,spread:2,life:1.6},{size:.4,spread:2},{size:2,spread:.3},{path:'left',form:'cornered',spread:1.6},{form:'chip',size:2,spread:2}].entries())for(const seed of [11,48,205])for(const n of [0,6,13,24,40]){
    const said=rockReach(at[m.id],m.id,{size:1,spread:1,...o}),b=box(m.id,n,o,seed+i);if(b.all)assert.ok(b.l>=said[0]&&b.t>=said[1]&&b.r<=said[2]&&b.d<=said[3],[m.id,seed,n,JSON.stringify(o),JSON.stringify(b),said].join(' '));
  }
  // What is thrown up goes up, comes down again and lies: the last thing it does is not to move.
  for(const motion of ['rock.heave','rock.fling','rock.skip']){const [a,b,c]=[0,10,44].map(n=>mean(motion,Math.min(n,motion==='rock.skip'?30:n),{},'t'));assert.ok(b<a-12&&b<c-15,motion+' '+[a,b,c]);}
  for(const motion of ['rock.heave','rock.fling'])assert.ok(Math.abs(mean(motion,44,{},'x')-mean(motion,47,{},'x'))<4&&mean(motion,44,{},'d')<16,motion);
  // what breaks off a wall falls away from it, to the side that is asked for, and begins above the floor
  assert.ok(mean('rock.spall',0,{},'y')<-35&&mean('rock.spall',30,{},'y')>-14&&mean('rock.spall',30,{},'x')>50);
  assert.ok(Math.abs(mean('rock.spall',30,{path:'left'},'x')+mean('rock.spall',30,{},'x'))<12);
  // the light of the blow is on the stones for a moment, and not at all where it is taken away; the far stones lie higher on the picture than the near ones
  for(const motion of ['rock.heave','rock.spall'])assert.ok(mean(motion,0,{},'gold')>.2&&mean(motion,20,{},'gold')<.02&&mean(motion,0,{flash:0},'gold')<.02,motion);
  assert.ok(mean('rock.heave',44,{side:'far'},'y')<mean('rock.heave',44,{side:'near'},'y')-4);
  // small ones that have come to rest are at the same place in the next picture, cell for cell
  same(cells('rock.fling',46,{life:2}).color,cells('rock.fling',47,{life:2}).color,'at rest');
  // no picture is cut, at the largest there is
  for(const m of ROCK_MOTIONS)for(const path of ['right','left']){
    const cue=kitCue(kitEffect(kitEffectId(at[m.id])));for(const [k,v] of Object.entries({motion:m.id,size:2,spread:2,life:1.6,...at[m.id]==='rock.hewn'?{path}:{form:path==='left'?'chip':'round'}}))setKitOption(cue,k,v);assert.ok(!kitCropped(cue)&&!kitLost(cue),m.id);const p=createCatalogCueProject(cue,1);assert.ok(p.width<=512&&p.height<=512);
    for(const n of [6,24]){const {rgba}=renderProject(p,(n+.5)/30),{width,height}=p;for(let x=0;x<width;x++)assert.ok(!rgba[x*4+3]&&!rgba[((height-1)*width+x)*4+3],m.id);for(let y=0;y<height;y++)assert.ok(!rgba[y*width*4+3]&&!rgba[(y*width+width-1)*4+3],m.id);}
  }
  // The rhombus is four faces and a line round them, and its faces go round with it: half a turn puts the brightest where the darkest was. It is thrown as the others are, and what is no form is the first one.
  const faces=a=>{const m=new Map();chip((x,y,tone)=>m.set(x+' '+y,tone),0,0,9,a);return m;},one=faces(.5),two=faces(.5+Math.PI);
  assert.deepEqual([...new Set(one.values())].sort(),[0,1,2,3,4]);assert.equal(one.size,two.size);
  for(const [at,tone] of one){assert.equal(two.get(at.split(' ').map(v=>-1-v).join(' ')),tone,at);if(tone)assert.notEqual(two.get(at),tone,at);}
  for(const n of [0,9,18,27])assert.equal(key(cells('rock.fling',n,{form:'heart'})),key(cells('rock.fling',n,{form:'round'})),'no form '+n);
  for(const motion of ['rock.fling','rock.skip'])for(const n of [3,13,28])for(const seed of [1,2,3,4,5,6,7,8]){const [a,b]=['round','chip'].map(form=>box(motion,n,{form},seed));assert.ok(['l','t','r','d'].every(k=>Math.abs(a[k]-b[k])<4)&&b.all<a.all*.7,['the way of a stone is that of its form',motion,n,seed].join(' '));}
  // On the spot a large one reaches lower than a stone, and there is room for it. The room of the forms there were is what it was.
  for(const size of [.4,1,1.6,2])for(const n of [0,14,29,42,55])for(const seed of [1,6,11]){const o={form:'chip',size,material:'rock.pebble'},said=rockReach('rock.pebble',LOOP,o),b=box(LOOP,n,o,seed);assert.ok(b.l>=said[0]&&b.t>=said[1]&&b.r<=said[2]&&b.d<=said[3],['loop',size,n,seed,said,JSON.stringify(b)].join(' '));}
  assert.deepEqual([{},{form:'round'},{form:'cornered'},{form:'chip'},{form:'chip',size:2},{size:2}].map(o=>rockReach('rock.pebble',LOOP,o)[3]),[5,5,5,5,8,5]);
  // The colour of the ice is the one that the ice has, and a piece of such ice keeps it when a stone comes in its place; ice of another colour is a stone as it begins.
  assert.deepEqual([ROCKS.ice.name,[...ROCKS.ice.T]],[ICES.ice.name,[...ICES.ice.T]]);
  {const {document:d,cueId:id}=alone('kit-ice-splinter',{tint:'ice'}),other=alone('kit-ice-splinter',{tint:'jade'});assert.deepEqual([replaceEffect(d,id,'kit-rock-pebble').document.cues[0].options.tint,replaceEffect(other.document,other.cueId,'kit-rock-pebble').document.cues[0].options.tint],['ice','grey']);}
  // Saved and opened again it is the same, and a colour of another kind is refused. To the other stone it keeps its colour and its size.
  const hewn='kit-rock-hewn',{document,cueId}=alone(hewn,{motion:'rock.spall',path:'left',flash:.4,tint:'blue',size:1.4}),to=id=>replaceEffect(document,cueId,id).document.cues[0].options;
  assert.deepEqual(parseGuidedDocument(serializeGuidedDocument(document)),document);{const wrong=alone(hewn).document;wrong.cues[0].options.tint='fire';assert.throws(()=>validateGuidedDocument(wrong));}
  assert.deepEqual(['tint','size','motion'].map(k=>to('kit-rock-pebble')[k]),['blue',1.4,'rock.fling']);assert.deepEqual([to('kit-stone-facet').size,to('kit-dust-roll').path],[1.4,'left']);
});

test('the dust that is cut out of a depth goes the ways of the rolling dust and of the hung smoke, wears away instead of fading, and leaves no bare picture and no cut one',()=>{
  const [{id,name,tint,from,begins}]=BILLOW_MATERIALS,colours=Object.keys(BILLOWS),kit=kitEffectId(id),effect=kitEffect(kit),options=Object.fromEntries(effect.options.map(o=>[o.key,o])),ways=Object.keys(BILLOW_WAYS);
  assert.deepEqual([BILLOW_MATERIALS.length,effect.label,from.length,kitCue(effect).options.motion,effect.kit.groupLabel],[1,name,7,begins,'깎은 먼지']);
  assert.ok(!options.warm&&!options.form&&!options.edge);assert.deepEqual([options.tint.label,options.tint.default,options.tint.values,options.size.label,options.flash.label,options.flash.default],['구름색',tint,colours,'덩이 굵기','속에서 비치는 빛',1]);
  // no movement of its own: the six of the dust and the four of the smoke that is no single line, as long as they are there
  assert.deepEqual(ways,[...DUST_MOTIONS.map(m=>m.id),...FUME_MOTIONS.filter(m=>m.materials.includes('fume.cloud')).map(m=>m.id)]);assert.deepEqual(effect.kit.motions.map(m=>m.id),[LOOP,...ways]);
  const cells=(motion,n,o={},seed=3)=>drawKitMaterial(n,seed,{material:id,motion,size:1,spread:1,amount:1,life:1,flash:1,...o}),lit=f=>f.color.some(v=>v>>>24),key=f=>Buffer.from(f.color.buffer).toString('base64'),movement=motion=>[...DUST_MOTIONS,...FUME_MOTIONS].find(m=>m.id===motion);
  assert.equal(new Set(colours.map(tint=>key(cells('dust.heave',8,{tint})))).size,colours.length);
  for(const seed of [1,7,42]){
    same(cells(LOOP,0,{},seed).color,cells(LOOP,60,{},seed).color,'sample '+seed);for(const n of [0,29,30,59])assert.ok(lit(cells(LOOP,n,{},seed)));same(cells('fume.stream',0,{},seed).color,cells('fume.stream',60,{},seed).color,'stream '+seed);
    for(const motion of ways)for(const life of [.4,1,1.6]){const m=movement(motion),last=m.frames(life),told=[motion,life,seed].join(' ');assert.ok(lit(cells(motion,0,{life},seed)),told);if(!m.round)assert.ok(!lit(cells(motion,last,{life},seed)),told);}
  }
  // what a movement has no use for is not offered, and does nothing if it is still there from another one
  const offered=motion=>kitOptions(effect,{motion}).map(o=>o.key).filter(k=>!['motion','tint','studioScale','opacity','seed'].includes(k)).sort(),plain=['size','spread','amount','life','flash'],onward=['dust.drive','dust.trail','fume.shove'];
  assert.deepEqual(offered(LOOP),['size']);
  for(const motion of ways){
    const own={path:onward.includes(motion),side:motion==='dust.ring',turn:motion==='fume.stream'};assert.deepEqual(offered(motion),[...plain,...Object.keys(own).filter(k=>own[k])].sort(),motion);
    for(const [k,v] of [['path','left'],['side','near'],['side','far'],['turn',90]])if(!own[k])same(cells(motion,9,{[k]:v}).color,cells(motion,9).color,motion+' '+k);
    const at=motion==='fume.stream'?8:3;for(const [k,values] of [['amount',[.4]],['size',[.5,2]],['spread',[.5,2]],['life',[.5,1.6]],['flash',[0,1.5]],...own.path?[['path',['left']]]:[],...own.side?[['side',['near','far']]]:[],...own.turn?[['turn',[-90,45,180]]]:[]])
      assert.equal(new Set([undefined,...values].map(v=>key(cells(motion,at,v===undefined?{}:{[k]:v})))).size,values.length+1,motion+' '+k);
  }
  // The light from within changes no cell from drawn to bare, and once it is over there is none of it.
  for(const motion of ways){const bare=f=>f.color.reduce((n,v,i)=>n+(v>>>24?i:0),0),n=motion==='fume.stream'?8:3;assert.equal(bare(cells(motion,n)),bare(cells(motion,n,{flash:0})),motion);}
  same(cells('dust.press',30).color,cells('dust.press',30,{flash:0}).color,'the light is over');
  // Where a picture has something, and how much of it: it stays within what is said, and while the painted dust thins out as a whole every cell of this one is as strong as at first.
  const box=(motion,n,o={},seed=3)=>{const f=cells(motion,n,o,seed),b=boardOf(id,motion),X=b.x+f.left*2,Y=b.y+f.top*2;let l=1e9,r=-1e9,t=1e9,d=-1e9,all=0,most=0,x0=0,y0=0;
    for(let i=0;i<f.color.length;i++){const a=f.color[i]>>>24;if(!a)continue;const x=i%f.w,y=(i-x)/f.w;l=Math.min(l,x-X);r=Math.max(r,x+1-X);t=Math.min(t,y-Y);d=Math.max(d,y+1-Y);all++;most=Math.max(most,a);x0+=x-X;y0+=y-Y;}return {l,r,t,d,all,most,x:x0/all,y:y0/all};};
  for(const motion of ways)for(const [i,o] of [{},{size:2,spread:2,life:1.6},{size:.4,spread:2},{size:2,spread:.3},{path:'left',turn:135,spread:1.6}].entries())for(const seed of [11,205])for(const n of [0,6,13,24,40]){
    const said=billowReach(id,motion,{size:1,spread:1,...o}),b=box(motion,n,o,seed+i);if(b.all)assert.ok(b.l>=said[0]&&b.t>=said[1]&&b.r<=said[2]&&b.d<=said[3],[motion,seed,n,JSON.stringify(o),JSON.stringify(b),said].join(' '));
  }
  for(const motion of ways.filter(m=>m!=='fume.stream'))for(const seed of [1,7,42]){const last=movement(motion).frames(1),early=box(motion,8,{},seed),late=box(motion,Math.round(last*.8),{},seed);assert.ok(late.all<early.all*1.6&&(!late.all||late.most===early.most),[motion,seed,early.all,late.all].join(' '));}
  // It is the same heap in the same place as the painted one: driven it goes on to one side, and to the left as far.
  const mean=(motion,n,o,what)=>[1,2,3,4,5,6,7,8].map(seed=>box(motion,n,o,seed)[what]).reduce((a,b)=>a+b)/8;
  for(const motion of ['dust.drive','fume.shove'])assert.ok(mean(motion,10,{},'x')>15&&Math.abs(mean(motion,10,{},'x')+mean(motion,10,{path:'left'},'x'))<8,motion);
  assert.ok(mean('fume.burst',4,{},'y')>mean('fume.burst',18,{},'y')+20);for(const motion of ['dust.press','dust.heave','dust.sink'])for(const seed of [1,7,42])for(const n of [0,8,20])assert.ok(box(motion,n,{},seed).d<=13,[motion,seed,n].join(' '));
  // no picture is cut, at the largest there is
  for(const motion of ways){const cue=kitCue(effect);for(const [k,v] of Object.entries({motion,size:2,spread:2,life:1.6}))setKitOption(cue,k,v);assert.ok(!kitCropped(cue)&&!kitLost(cue),motion);const p=createCatalogCueProject(cue,1);assert.ok(p.width<=512&&p.height<=512);
    for(const n of [6,24]){const {rgba}=renderProject(p,(n+.5)/30),{width,height}=p;for(let x=0;x<width;x++)assert.ok(!rgba[x*4+3]&&!rgba[((height-1)*width+x)*4+3],motion);for(let y=0;y<height;y++)assert.ok(!rgba[y*width*4+3]&&!rgba[(y*width+width-1)*4+3],motion);}}
  // Saved and opened again it is the same, and a colour of another kind is refused. In the place of the painted dust and back it keeps its way, its size, its time and its side.
  const {document,cueId}=alone(kit,{motion:'dust.ring',tint:'void',size:1.4,side:'far',life:1.3,flash:.3}),to=(from,cueId,id)=>replaceEffect(from,cueId,id).document;
  assert.deepEqual(parseGuidedDocument(serializeGuidedDocument(document)),document);{const wrong=alone(kit).document;wrong.cues[0].options.tint='soil';assert.throws(()=>validateGuidedDocument(wrong));}
  const painted=to(document,cueId,'kit-dust-roll'),back=to(painted,cueId,kit);for(const d of [painted,back])assert.deepEqual(['motion','size','side','life'].map(k=>d.cues[0].options[k]),['dust.ring',1.4,'far',1.3]);
});

test('the light that is left: warmth has no rim and lies in the air, on a floor or on a wall; the stars of a firework stop, hang down and leave a tail that cools; and two lights have forms that leave the first one as it was',()=>{
  const cells=(material,motion,n,o={},seed=3)=>drawKitMaterial(n,seed,{material,motion,size:1,spread:1,amount:1,life:1,...o}),lit=f=>f.color.some(v=>v>>>24),key=f=>Buffer.from(f.color.buffer).toString('base64');
  const offered=(id,motion)=>kitOptions(kitEffect(kitEffectId(id)),{motion}).map(o=>o.key).filter(k=>!['motion','tint','studioScale','opacity','seed'].includes(k)).sort();
  const box=(id,motion,n,o={},seed=3)=>{const f=cells(id,motion,n,o,seed),b=boardOf(id,motion),X=b.x+f.left*2,Y=b.y+f.top*2;let l=1e9,r=-1e9,t=1e9,d=-1e9,all=0,x0=0,y0=0,most=0;
    for(let i=0;i<f.color.length;i++){const a=f.color[i]>>>24;if(!a)continue;const x=i%f.w-X,y=(i-i%f.w)/f.w-Y;l=Math.min(l,x);r=Math.max(r,x+1);t=Math.min(t,y);d=Math.max(d,y+1);all++;x0+=x;y0+=y;most=Math.max(most,a);}return {l,t,r,d,all,wide:r-l,high:d-t,x:x0/all,y:y0/all,most};};
  const shares=[[...BLOW_MATERIALS,...FIREWORK_MATERIALS].filter(m=>m.id!=='blow.spark'),[['blow.warmth','blow','impacts','kit-blow-warmth',BLOWS,BLOW_FORMS,BLOW_MOTIONS,blowReach,['spread','life','turn']],['firework.comet','flame','explosions','kit-firework-comet',FIREWORKS,FIREWORK_FORMS,FIREWORK_MOTIONS,fireworkReach,['size','spread','amount','life','tail','edge']]]];
  for(const [id,family,kind,effectId,palette,FORMS,MOTIONS,reach,knobs] of shares[1]){
    const {name,tint,begins,from}=shares[0].find(m=>m.id===id),effect=kitEffect(effectId),options=Object.fromEntries(effect.options.map(o=>[o.key,o])),forms=Object.keys(FORMS[id].values),colours=Object.keys(palette),own=MOTIONS.filter(m=>m.materials.includes(id));
    assert.deepEqual([kitEffectId(id),effect.label,kitCue(effect).options.motion,effect.kit.motions.map(m=>m.id)],[effectId,name,begins,[LOOP,...own.map(m=>m.id)]]);assert.ok(SHARED_FAMILIES.find(f=>f.id===family).materials.includes(id)&&from.every(f=>f.startsWith(kind+'/'))&&!options.warm);
    assert.deepEqual([options.tint.default,options.tint.values,options.form.values,options.form.default],[tint,colours,forms,forms[0]]);assert.equal(new Set(colours.map(tint=>key(cells(id,begins,2,{tint})))).size,colours.length,id);
    for(const seed of [1,7,42]){
      const loop=n=>cells(id,LOOP,n,{},seed);same(loop(0).color,loop(60).color,id+' '+seed);assert.ok([4,24,44].every(n=>lit(loop(n))),id);
      // each layer is as long as there is something of it, however long it is made
      for(const m of own)for(const life of [.4,1,1.6]){const last=m.frames(life);assert.ok(lit(cells(id,m.id,0,{life},seed))&&!lit(cells(id,m.id,last+1,{life},seed)),[m.id,life,seed].join(' '));}
    }
    for(const m of own){
      assert.deepEqual(offered(id,m.id),[...knobs,'form'].sort(),m.id);const now=o=>key(cells(id,m.id,9%m.frames(1),o)),values={spread:[.5,2],life:[1.6],turn:[90],size:[.5,2],amount:[.4],tail:[.5,3],edge:[1]};for(const k of knobs)assert.equal(new Set([now({}),...values[k].map(v=>now({[k]:v}))]).size,values[k].length+1,m.id+' '+k);
      // It is said how far each of them goes, whatever the seed is, and nothing lies outside of that at the ends of every setting. No layer is cut at the largest there is.
      for(const [i,o] of [{},{size:2,spread:2,life:1.6},{size:.4,spread:.3},{turn:35,form:forms[1]},{turn:-120,spread:1.5,form:forms[2]}].entries())for(const seed of [11,48])for(const n of [0,3,12,30,50]){const said=reach(id,m.id,{size:1,spread:1,...o}),b=box(id,m.id,n,o,seed+i);if(b.all)assert.ok(b.l>=said[0]-1&&b.t>=said[1]-1&&b.r<=said[2]+1&&b.d<=said[3]+1,[m.id,seed,n,JSON.stringify(o),JSON.stringify(b),said].join(' '));}
      for(const form of forms){const cue=kitCue(effect);for(const [k,v] of Object.entries({motion:m.id,form,...knobs.includes('size')?{size:2}:{},spread:2,life:1.6}))setKitOption(cue,k,v);assert.ok(!kitCropped(cue)&&!kitLost(cue),m.id);const p=createCatalogCueProject(cue,1);assert.ok(p.width<=512&&p.height<=512);
        for(const n of [1,20]){const {rgba}=renderProject(p,(n+.5)/30),{width,height}=p;for(let x=0;x<width;x++)assert.ok(!rgba[x*4+3]&&!rgba[((height-1)*width+x)*4+3],m.id);for(let y=0;y<height;y++)assert.ok(!rgba[y*width*4+3]&&!rgba[(y*width+width-1)*4+3],m.id);}}
    }
    // saved and opened again it is the same, and a colour of another kind is refused
    const {document}=alone(effectId,{motion:own.at(-1).id,form:forms[2],spread:1.4});assert.deepEqual(parseGuidedDocument(serializeGuidedDocument(document)),document);{const wrong=alone(effectId).document;wrong.cues[0].options.tint='fire';assert.throws(()=>validateGuidedDocument(wrong));}
  }
  // Warmth is strongest where the blow was and next to nothing at its rim, it is flat on a floor and high on a wall, and what stays of it fades from one picture to the next.
  const W='blow.warmth',shape=form=>{const b=box(W,'blow.flare',0,{form});return b.wide/b.high;};assert.ok(shape('floor')>3&&shape('air')>1.2&&shape('air')<1.7&&shape('wall')<.75,[shape('floor'),shape('air'),shape('wall')].join(' '));
  {const f=cells(W,'blow.flare',0),rim=[];for(let y=1;y<f.h-1;y++)for(let x=1;x<f.w-1;x++){const i=y*f.w+x;if(f.color[i]>>>24&&[i-1,i+1,i-f.w,i+f.w].every(j=>!(f.color[j]>>>24)))rim.push(f.color[i]>>>24);}assert.ok(rim.length>40&&Math.max(...rim)<30&&box(W,'blow.flare',0).most>90,'it ends in dots: '+rim.length+' '+Math.max(...rim));}
  {const still=[0,6,12,18].map(n=>box(W,'blow.linger',n).most);assert.ok(still.every((v,i)=>!i||v<still[i-1])&&Math.abs(box(W,'blow.linger',0).x)<2,still.join(' '));const [a,b]=[0,4].map(n=>box(W,'blow.flare',n).x);assert.ok(b>a+6&&box(W,'blow.flare',4,{turn:180}).x<-6&&Math.abs(box(W,'blow.flare',4,{form:'wall'}).x)<2);}
  // A star is quick at first and held back by the air, and in the end it hangs: the highest of the palm come down again, and the round one opens to all sides before it sinks.
  const K='firework.comet',mean=(motion,n,what,o)=>[1,2,3,4].reduce((v,seed)=>v+box(K,motion,n,o,seed)[what]/4,0);
  {const far=[1,8,16].map(n=>mean('firework.shell',n,'wide'));assert.ok(far[1]-far[0]>1.5*(far[2]-far[1])&&far[2]>far[1],far.join(' '));assert.ok(mean('firework.palm',14,'t')<-60&&mean('firework.palm',50,'d')>mean('firework.palm',14,'d')+45&&mean('firework.palm',50,'y')>mean('firework.palm',20,'y')+10&&mean('firework.shell',40,'y')>mean('firework.shell',12,'y')+12);}
  assert.ok(mean('firework.palm',20,'all',{form:'thin'})<.75*mean('firework.palm',20,'all')&&mean('firework.shell',12,'all',{form:'thick'})>1.4*mean('firework.shell',12,'all'));
  same(cells(K,'firework.palm',20,{form:'thick'}).color,cells(K,'firework.palm',20).color,'the palm has the thick tail by itself');same(cells(K,'firework.shell',12,{form:'thin'}).color,cells(K,'firework.shell',12).color,'and the round one the thin one');
  // The two lights that got forms: without a word they are as they were, and each form is another picture, in every movement that has it.
  for(const [id,motions,first,others] of [['glint.mote',['glint.burst','glint.gather','glint.rise',LOOP],'fade',['tip','halves']],['glint.broad',['glint.flash',LOOP],'broad',['thin']]])for(const motion of motions){
    const n=motion==='glint.flash'?2:9,plain=cells(id,motion,n);same(plain.color,cells(id,motion,n,{form:first}).color,id+' '+motion);
    if(offered(id,motion).includes('form'))assert.equal(new Set([plain,...others.map(form=>cells(id,motion,n,{form}))].map(key)).size,others.length+1,id+' '+motion);
  }
});

test('the water that is left: a drop has the form of a pearl with a tail, which is a cell, four of them or a round one, leaves the first form as it was and is drawn whole in every movement',()=>{
  const id='water.drop',forms=Object.keys(WATER_FORMS[id].values),effect=kitEffect(kitEffectId(id)),motions=effect.kit.motions.map(m=>m.id);assert.deepEqual([forms,effect.options.find(o=>o.key==='form').default],[['clear','thick','bright','pearl'],'clear']);
  const cells=(motion,n,o={},seed=3)=>drawKitMaterial(n,seed,{material:id,motion,size:1,spread:1,amount:1,life:1,...o}),key=f=>Buffer.from(f.color.buffer).toString('base64');
  for(const motion of motions){
    const n=motion==='water.fall'?26:9;same(cells(motion,n).color,cells(motion,n,{form:'clear'}).color,motion);assert.equal(new Set(forms.map(form=>key(cells(motion,n,{form,size:1.4})))).size,4,motion);
    same(cells(motion,n,{form:'pearl'}).color,cells(motion,n,{form:'pearl'}).color,motion);if(motion===LOOP)same(cells(motion,0,{form:'pearl'}).color,cells(motion,60,{form:'pearl'}).color,'it closes');
    // the same settings are there for each of the forms
    const keys=form=>kitOptions(effect,{motion,form}).map(o=>o.key).join();assert.equal(keys('pearl'),keys('clear'),motion);
    // nothing of it is cut at the ends of the settings, whatever the seed is
    for(const [i,o] of [{},{size:2,spread:2,life:1.6,tail:2},{turn:75,spread:1.5},{turn:-75,land:0}].entries()){const known=kitOptions(effect,{motion}).map(o=>o.key),lost=outside(layerOf('kit-water-drop',motion,{form:'pearl',...Object.fromEntries(Object.entries(o).filter(([k])=>known.includes(k)))}));for(const seed of [11,48,205])for(const n of [2,9,17,30])assert.ok(!lost(n,seed+i).cells,[motion,n,seed,JSON.stringify(o)].join(' '));}
    const cue=kitCue(effect);for(const [k,v] of Object.entries({motion,form:'pearl',size:2,spread:2,life:1.6,edge:1,...motion==='water.burst'?{tail:2}:{}}))setKitOption(cue,k,v);assert.ok(!kitCropped(cue),motion);
    const p=createCatalogCueProject(cue,1);for(const n of [3,12]){const {rgba}=renderProject(p,(n+.5)/30),{width,height}=p;for(let x=0;x<width;x++)assert.ok(!rgba[x*4+3]&&!rgba[((height-1)*width+x)*4+3],motion);for(let y=0;y<height;y++)assert.ok(!rgba[y*width*4+3]&&!rgba[(y*width+width-1)*4+3],motion);}
  }
  // A small one is a cell, brighter while it is quick; the next is the four that every small drop is; the large one is round with a spark on its shoulder. The tail lies behind it and is gone once it is slow.
  const drawn=(n,vx,vy,o)=>{const at=new Map(),lines=[];pearl((x,y,c)=>at.set(Math.floor(x)+','+Math.floor(y),c),(...l)=>lines.push(l),20,20,vx,vy,n,o);return [at,lines];};
  assert.deepEqual([[...drawn(1,1,0)[0]],[...drawn(1,9,0)[0]]],[[['20,20',5]],[['20,20',6]]]);{const four=new Map();pip((x,y,m)=>four.set(x+','+y,7-m),20,20);assert.deepEqual(drawn(2,1,0)[0],four);}
  {const [round,[line]]=drawn(3,6,0);assert.ok(round.size>8&&[...round.values()].includes(7)&&[4,6].every(t=>[...round.values()].includes(t)));assert.ok(line[0]<line[2]&&line[2]<20&&line[1]===20&&line[4](0)<line[4](1),'it is dark at its end');}
  assert.deepEqual([drawn(3,2,0)[1].length,drawn(2,0,30)[1][0].slice(0,4)],[0,[20,14,20,18.8]]);{const [,[line]]=drawn(2,0,400,{pull:.011});assert.ok(Math.abs(20-line[1]-5.4)<1e-9);}
  // what a bubble climbs is its own speed once it has gathered it, and never goes back
  {const p={v:.6,lag:9},way=[0,4,9,30,60].map(s=>risen(p,s));assert.ok(way[0]===0&&way.every((v,i)=>!i||v>way[i-1])&&Math.abs(risen(p,61)-way[4]-.6)<.01&&way[1]<4*.6*.4,way.join(' '));}
  // saved and opened again it is the same, and a form that is not there is refused
  const {document,cueId}=alone('kit-water-drop',{motion:'water.burst',form:'pearl',tail:2,turn:-40});assert.deepEqual(parseGuidedDocument(serializeGuidedDocument(document)),document);{const wrong=structuredClone(document);wrong.cues[0].options.form='mist';assert.throws(()=>validateGuidedDocument(wrong));}
  assert.deepEqual(['motion','turn'].map(k=>replaceEffect(document,cueId,'kit-water-crown').document.cues[0].options[k]),['water.splash',-40]);
});

test('the sparks and the crumbs have the other look that the original effects give them and one more way each: a straight spark that hops, sand that stays lying, and the first look as it was',()=>{
  const DARTS=[LOOP,'sparks.fireball','sparks.rocket','sparks.ground','spark.hop'],SANDS=[LOOP,'crumb.ground','crumb.rocket','crumb.settle'];
  assert.deepEqual(FLUNG_MOTIONS.map(m=>[m.id,m.materials.join()]),[['spark.hop','spark.streak'],['crumb.settle','earth.crumb']]);
  for(const [id,moving,first,second] of [['spark.streak',DARTS,'streak','dart'],['earth.crumb',SANDS,'crumb','grit']]){
    const effect=kitEffect(kitEffectId(id)),motions=effect.kit.motions.map(m=>m.id),forms=Object.keys(FLUNG_FORMS[id].values),of=motion=>kitOptions(effect,{motion}),has=motion=>of(motion).some(o=>o.key==='form');
    assert.deepEqual(forms,[first,second]);assert.equal(of(LOOP).find(o=>o.key==='form').default,first);
    // the lines of air do not throw anything, and are not asked
    assert.deepEqual(motions.filter(has).sort(),[...moving].sort(),id);assert.deepEqual(motions.filter(m=>!has(m)),id==='spark.streak'?['fall.ground','wind.ground']:[]);
    const cells=(motion,n,o={},seed=3)=>drawKitMaterial(n,seed,{material:id,motion,tint:'fire',size:1,spread:1,amount:1,life:1,...o});
    for(const motion of moving){
      const n=motion==='crumb.ground'?20:9;same(cells(motion,n).color,cells(motion,n,{form:first}).color,motion);same(cells(motion,n).light,cells(motion,n,{form:first}).light,motion);
      assert.ok(!Buffer.from(cells(motion,n).color.buffer).equals(Buffer.from(cells(motion,n,{form:second}).color.buffer)),motion);assert.ok(cells(motion,n,{form:second}).color.some(c=>c>>>24),motion);
      if(motion===LOOP)for(const form of forms)same(cells(motion,0,{form}).color,cells(motion,60,{form}).color,'it closes');
      // nothing of either is cut at the ends of the settings, whatever the seed is, unless the layer says that its picture is too small
      for(const form of forms)for(const [i,o] of [{},{size:2},{size:2,spread:2,life:1.6},{size:.4,spread:.3,life:.4}].entries()){
        const known=of(motion).map(o=>o.key),cue=layerOf(effect.id,motion,{form,...Object.fromEntries(Object.entries(o).filter(([k])=>known.includes(k)))}),lost=outside(cue);
        assert.ok(!kitCropped(cue)||(i===1||i===2)&&motion.startsWith('sparks.'),[motion,form,i].join(' '));if(kitCropped(cue))continue;
        for(const seed of [8,48,205])for(const n of [1,6,10,21])assert.ok(!lost(n,seed+i).cells,[motion,form,n,seed+i,JSON.stringify(o)].join(' '));
      }
    }
    // saved and opened again it is the same, and a look that is not there is refused
    const motion=moving.at(-1),{document,cueId}=alone(effect.id,{motion,form:second,size:1.4});assert.deepEqual(parseGuidedDocument(serializeGuidedDocument(document)),document);{const wrong=structuredClone(document);wrong.cues[0].options.form='mist';assert.throws(()=>validateGuidedDocument(wrong));}
    // a layer from before has no look of its own, opens and is drawn as it was
    {const old=structuredClone(document);delete old.cues[0].options.form;const opened=parseGuidedDocument(JSON.stringify(old));same(renderProject(createCatalogCueProject(opened.cues[0],7),.2).rgba,renderProject(createCatalogCueProject({...opened.cues[0],options:{...opened.cues[0].options,form:first}},7),.2).rgba,id);}
    // another material in its place takes over how far and how long, and the material is there again with its first look
    const next=replaceEffect(document,cueId,'kit-water-drop').document;assert.equal(next.cues[0].effect,'kit-water-drop');assert.ok(!['dart','grit'].includes(next.cues[0].options.form));
  }
  // The last picture of the two ways still holds something and the one after the round nothing: they end by themselves, however long they are to last.
  for(const [material,motion,forms] of [['spark.streak','spark.hop',['streak','dart']],['earth.crumb','crumb.settle',['crumb','grit']]])for(const form of forms)for(const life of [.4,1,1.6])for(const seed of [1,7,42]){
    const at=n=>drawKitMaterial(n,seed,{material,motion,form,tint:'fire',size:1,spread:1,amount:1,life}).color.reduce((a,c)=>a+(c>>>24?1:0),0),last=framesOf(motion,life);assert.ok(at(last-1)>0,[motion,form,life,seed,last].join(' '));assert.equal(at(last+1),0,[motion,form,life,seed,last].join(' '));
  }
  // Sand is cold but where the kit blasts it out of the ground: the colour of the fire does nothing to it, and is no setting of it there.
  for(const [motion,form,asks] of [['crumb.settle','grit',false],['crumb.settle','crumb',true],[LOOP,'grit',false],[LOOP,'crumb',true],['crumb.ground','grit',true]]){
    assert.equal(kitOptions(kitEffect('kit-earth-crumb'),{motion,form}).some(o=>o.key==='tint'),asks,motion+' '+form);
    const [fire,blue]=['fire','blue'].map(tint=>Buffer.from(drawKitMaterial(3,3,{material:'earth.crumb',motion,form,tint,size:2,spread:1,amount:1,life:1}).color.buffer));assert.equal(fire.equals(blue),!asks,motion+' '+form);
  }
  // their room follows from the settings; the others are measured
  assert.equal(flungReach('spark.streak','sparks.rocket',{}),undefined);assert.deepEqual([LOOP,'spark.hop','sparks.ground','wind.ground'].map(throwsDarts),[true,false,true,false]);
  {const [l,t,r]=flungReach('spark.streak','spark.hop',{}),[L,T,R]=flungReach('spark.streak','spark.hop',{spread:2});assert.ok(l===-r&&L===-R&&R>1.8*r&&T<1.8*t);}
  // a straight spark is two lines on each other, white hot while it is young; it is as long as it is fast, but no longer than nine pixels
  {const drawn=(vx,k)=>{const l=[],head=dart((...a)=>l.push(a),50,20,vx,0,k);return [head,l];};assert.deepEqual([drawn(100,.9)[0],drawn(100,.5)[0],drawn(100,.2)[0]],[0,1,2]);const [,[back,front]]=drawn(4000,.9);assert.deepEqual([back[0],front[2]],[41,50]);assert.ok(drawn(10,.9)[1][0][0]>48);}
  // off the floor it goes less than half as fast, and loses three in ten of its way along it
  {const p={x:0,y:-.5,vx:50,vy:200};leap(p,1/120,0);assert.ok(p.y===-.25&&p.vy<0&&p.vy>-.46*204&&p.vx<36&&p.vx>33);}
  // a grain is a cell or four with the lower ones darker; it stays where it comes down, and of those that come down hard some jump once more
  {const cells=[];grit((x,y,m)=>cells.push([x,y,GRIT_TONES[m]]),4,9,true);assert.deepEqual(cells,[[4,9,1],[5,9,1],[4,10,.8],[5,10,.7]]);cells.length=0;grit((...a)=>cells.push(a),4,9,false);assert.deepEqual(cells,[[4,9,0]]);}
  {const land=(vy,jumps)=>{const p={x:0,y:-.5,vx:40,vy,life:3};settle(p,1/60,0,()=>jumps,()=>5);return p;};
    const slow=land(100,true),hard=land(200,true),dull=land(200,false);assert.deepEqual([slow.vx,slow.vy,slow.life,dull.vy,dull.life],[0,0,.5,0,.5]);assert.ok(hard.vy<-50&&hard.vy>-56&&hard.life===3&&hard.vx>24&&hard.vx<25);}
});

test('the pressed floor has the way of the original burns too: it is white at once, goes out cell by cell, ends as soot and is gone, and the ways it had stay as they were',()=>{
  const id='floor.scorch',motion='scorch.cool',effect=kitEffect(kitEffectId(id)),of=motion=>kitOptions(effect,{motion}).map(o=>o.key);
  assert.deepEqual([SCORCH_MOTIONS.map(m=>[m.id,m.materials.join()]),effect.kit.motions.map(m=>m.id),kitCue(effect).options.motion],[[[motion,id]],[LOOP,motion,'scorch.fireball','scorch.rocket','scorch.ground'],LOOP]);
  // its size and its width are two settings, `amount` is how many cells hold the glow longer, and there is no form to ask for
  assert.deepEqual([of(motion),of('scorch.ground').includes('amount'),effect.options.some(o=>o.key==='form')],[['motion','tint','studioScale','size','spread','amount','life','opacity','seed'],false,false]);
  const cells=(n,o={},seed=3)=>drawKitMaterial(n,seed,{material:id,motion,tint:'fire',size:1,spread:1,amount:1,life:1,...o}),there=f=>f.color.reduce((a,c)=>a+(c>>>24?1:0),0),lit=f=>f.light.reduce((a,c)=>a+(c?1:0),0),
    bright=f=>f.color.reduce((a,c)=>a+((c&255)>200?1:0),0);
  {const [first,wide,later,last]=[0,3,40,framesOf(motion,1)-1].map(n=>cells(n));assert.ok(there(first)<there(wide)*.6&&bright(wide)>4*bright(later)&&lit(later)<lit(wide)&&bright(last)===0&&there(last)>0);assert.equal(there(cells(framesOf(motion,1))),0);}
  // a grain of its own for every cell: of the pairs of neighbours in the middle many are not of one colour
  {const f=cells(16),row=[];for(let y=0;y<f.h&&!row.length;y+=2)if(f.color[y*f.w+(f.w>>1)]>>>24)for(let x=(f.w>>1)-30;x<(f.w>>1)+30;x+=2)row.push(f.color[y*f.w+x]);assert.ok(row.filter((c,i)=>i&&c!==row[i-1]).length>10,row.length+' cells');}
  // every setting does something, another seed is another grain
  for(const o of [{size:2},{spread:.4},{amount:.1},{life:1.6},{tint:'blue'}])assert.ok(!Buffer.from(cells(30).color.buffer).equals(Buffer.from(cells(30,o).color.buffer)),JSON.stringify(o));
  assert.ok(!Buffer.from(cells(30).color.buffer).equals(Buffer.from(cells(30,{},4).color.buffer)));
  // at the ends of the settings nothing is cut, whatever the seed is, and the last picture holds something
  for(const o of [{},{size:2},{size:2,spread:2,life:1.6},{size:.4,spread:.3,life:.4}]){
    const cue=layerOf(effect.id,motion,o),lost=outside(cue);assert.ok(!kitCropped(cue),JSON.stringify(o));for(const seed of [8,48,205])for(const n of [1,6,21])assert.ok(!lost(n,seed).cells,[JSON.stringify(o),seed,n].join(' '));
    const life=o.life??1,last=framesOf(motion,life);for(const seed of [1,7,42]){assert.ok(there(cells(last-1,o,seed))>0);assert.equal(there(cells(last,o,seed)),0);}
  }
  {const [l,t,r,b]=scorchReach(id,motion,{}),[L,,R,B]=scorchReach(id,motion,{size:2});assert.ok(l===-r&&L===-R&&R>1.6*r&&t<0&&b>0&&B>b);assert.equal(scorchReach(id,'scorch.ground',{}),undefined);}
  // saved and opened again it is the same, and another material in its place takes over how large and how long
  {const {document,cueId}=alone(effect.id,{motion,size:1.4,spread:1.2});assert.deepEqual(parseGuidedDocument(serializeGuidedDocument(document)),document);const next=replaceEffect(document,cueId,'kit-floor-crack').document.cues[0];assert.deepEqual([next.effect,next.options.size],['kit-floor-crack',1.4]);}
  // the shares of it: hottest in the middle, cold in the end, soot whole inside and frayed at the rim, and one cell in eight that holds its glow for twice as long
  assert.deepEqual([cooled(0,2),cooled(2,2),cooled(3,2)],[1,0,0]);assert.ok(warmth(1,0,0)>warmth(1,.5,0)&&warmth(1,.5,0)>warmth(1,.5,1)&&warmth(0,0,0)===0);
  assert.deepEqual([ember(1,2,.4,.88),ember(1,2,.9,.95),shadeOf(1,9),shadeOf(0,9),sooty(.3,.5)],[0,0,0,8,1]);assert.ok(ember(2.5,2,.4,.9)>0&&ember(4,2,.4,.9)===0&&sooty(.9,1)<.2);
  {const seen=[];burnt((x,y,d)=>seen.push([x,y,d]),{rx:6,ry:4.5,to:2,grain:()=>0});assert.ok(seen.every(([x,y,d])=>x>=-6&&x<6&&y>=0&&y<=2&&d<=1)&&new Set(seen.map(([,y])=>y)).size===3);}
  {const draw=(heat,fade=1)=>{const dots=[],glows=[];scorched({dot:(...a)=>dots.push(a),glow:(...a)=>glows.push(a)},{rx:8,ry:4.5,to:2,grain:()=>.5,heat,ramp:[1,2,3],soot:[8,9],fade});return [dots,glows];};
    const [hot,shine]=draw(1),[cold,none]=draw(COLD);assert.ok(hot.some(d=>d[2]===1)&&shine.length>3&&shine.every(g=>(g[0]-.5&3)===0));assert.deepEqual([cold.every(d=>d[2]>=8),none.length,draw(1,0)[0].length],[true,0,0]);assert.equal(hot.length,cold.length);}
});

test('the sheet of an example holds all of its pictures, and one that would not is an error',()=>{
  // 41 of the first show a piece that was chosen by hand and holds everything; what a sheet shows is measured otherwise, and a new one is
  const from=examples.findIndex(e=>e.id==='burn-grounds')+1;assert.ok(from>0&&examples.slice(0,from).filter(e=>e.view).length===41&&examples.slice(from).every(e=>!e.view)&&examples.every(e=>!e.view||viewOf(e)===e.view));
  const visible=(example,ground)=>pictures(build(example).after,example,ground),edge=(cells,[,,w,h])=>{let n=0;const at=(x,y)=>{const i=(y*w+x)*4;return cells[i]!==16||cells[i+1]!==23||cells[i+2]!==34;};for(let x=0;x<w;x++)n+=at(x,0)+at(x,h-1);for(let y=0;y<h;y++)n+=at(0,y)+at(w-1,y);return n;};
  const wide=examples.find(e=>e.id==='rock-only-upheaval');assert.equal(visible(wide).reduce((n,cells)=>n+edge(cells,viewOf(wide)),0),0);
  // the piece that was chosen by hand for the first upheaval lost the stones that fly furthest; the last of a glow counts too
  assert.throws(()=>visible({...wide,view:[-90,-92,180,104]}),/does not hold/);
  for(const [id,was] of [['moves-only-upheaval',[-90,-92,180,104]],['water-only-drip',[-44,-60,88,76]]]){const e=examples.find(e=>e.id===id);assert.throws(()=>visible({...e,view:was}),/does not hold/);assert.ok(viewOf(e).some((n,i)=>n!==was[i])&&visible(e).length===e.frames.length);}
});

test('a drop of tar is dark with one lit shoulder, has two forms and ways of its own, dries where it falls, and leaves no bare picture and no cut one',()=>{
  const id='tar.drop',effect=kitEffect(kitEffectId(id)),forms=Object.keys(TAR_FORMS[id].values),ways=[LOOP,'tar.leap','tar.wring'],at=(motion,n,o={},seed=3)=>drawKitMaterial(n,seed,{material:id,motion,size:1,spread:1,amount:1,life:1,...o});
  const some=f=>f.color.reduce((a,c)=>a+(c>>>24?1:0),0),bytes=f=>Buffer.from(f.color.buffer).toString('base64'),bright=f=>f.color.reduce((a,c)=>a+(c>>>24&&Math.max(c&255,c>>>8&255,c>>>16&255)>110?1:0),0)/some(f);
  assert.deepEqual([effect.kit.motions.map(m=>m.id),forms,Object.keys(TARS)],[ways,['blunt','tailed'],['shadow','water','acid','venom','blood']]);
  assert.deepEqual([kitCue(effect).options.motion,kitCue(effect).options.tint,effect.options.find(o=>o.key==='tint').label],['tar.leap','shadow','방울색']);
  // It is no water of another colour: most of it is as dark as the pool, where a drop of water is all light. That is why it is a material.
  for(const motion of ['tar.leap','tar.wring'])for(const form of forms)for(const n of [6,12]){const lit=[1,2,3,4].reduce((s,seed)=>s+bright(at(motion,n,{form,size:1.5},seed))/4,0);assert.ok(lit>.05&&lit<.5,[motion,form,n,lit].join(' '));}
  assert.ok(bright(drawKitMaterial(9,3,{material:'water.drop',motion:'water.burst',tint:'water',size:1.5,spread:1,amount:1,life:1}))>.9);
  // A drop is thrown up, held back a little by the air, and is under the pool again by a cell when it is said to be.
  for(const g of [.36,.4])for(const vy of [-3,-8.2]){const p={x:4,y:0,vx:3,vy},t=sunk(vy,g),[x,y,down]=hurled(p,t,g);assert.ok(Math.abs(y-1)<1e-9&&down>0&&x>4&&x<4+3*t,vy+' '+t);}
  // One end of the blunt one is as thick as the other all but the rounding; the one with a tail gets thin. Both are cut into the relief and into nothing else.
  {const cut=form=>{const f={w:60,h:40,at:new Map(),put(o,z){this.at.set(o,Math.max(z,this.at.get(o)??-1e9));}};clot(f,44,20,10,[30,0],4,SHAPES[form],0);const col=x=>[...f.at.keys()].filter(o=>o%60===x).length;return [f.at.size,col(43),col(20)];};
    const [blunt,tailed]=['blunt','tailed'].map(cut);for(const [n,near,far] of [blunt,tailed])assert.ok(n>60&&near>far&&far>0,[n,near,far].join(' '));}
  // what is left of one that fell gets narrower and thinner until it is dry
  {const wide=s=>{const at=[];spot((x,y,c,k)=>at.push([x,y,c,k]),10,20,2,s);return [Math.max(...at.map(a=>a[0]))-Math.min(...at.map(a=>a[0])),at[0][3]];};const [a,b]=[wide(0),wide(.9)];assert.ok(a[0]>b[0]&&a[1]>b[1]&&b[1]>0,JSON.stringify([a,b]));}
  for(const motion of ways){
    const last=effect.kit.motions.find(m=>m.id===motion).duration*30;
    for(const form of forms)for(const seed of [1,7,42]){
      if(motion===LOOP){same(at(LOOP,0,{form},seed).color,at(LOOP,60,{form},seed).color,'it closes');continue;}
      for(let n=0;n<Math.round(last);n++)assert.ok(some(at(motion,n,{form},seed)),[motion,form,seed,n,'bare'].join(' '));
    }
    assert.equal(new Set(forms.map(form=>bytes(at(motion,12,{form,size:1.5})))).size,2,motion);same(at(motion,12).color,at(motion,12,{form:'blunt',tint:'shadow'}).color,motion);
    // nothing of it is lost at the ends of the settings, whatever the seed is
    for(const form of forms)for(const [i,o] of [{},{size:2,spread:2,tail:2,land:2},{size:.4,spread:.3,tail:0,land:0},{size:2,spread:2,turn:-90},{spread:1.5,turn:75,tail:2}].entries()){
      const known=kitOptions(effect,{motion}).map(o=>o.key),cue=layerOf(effect.id,motion,{form,...Object.fromEntries(Object.entries(o).filter(([k])=>known.includes(k)))}),lost=outside(cue);assert.ok(!kitCropped(cue)&&!kitLost(cue),motion);
      for(const seed of [8,48,205])for(const n of [1,9,21,34])assert.ok(!lost(n,seed+i).cells,[motion,form,n,seed+i,JSON.stringify(o)].join(' '));
    }
  }
  // What can be set does what it says: no mark is left, or none is pulled long; the throw is turned, and where it falls stays below.
  assert.ok(some(at('tar.leap',30,{land:0}))<some(at('tar.leap',30))&&some(at('tar.leap',8,{tail:2}))>some(at('tar.leap',8,{tail:0})));
  {const mid=o=>{const f=at('tar.leap',10,o),b=boardOf(id,'tar.leap'),X=b.x+f.left*2;let s=0,n=0;for(let i=0;i<f.color.length;i++)if(f.color[i]>>>24){s+=i%f.w-X;n++;}return s/n;};assert.ok(mid({turn:60})>mid({})+10&&mid({turn:-60})<mid({})-10,[mid({turn:60}),mid({}),mid({turn:-60})].join(' '));}
  // Saved and opened again it is the same. In the place of water it is dark violet unless a colour was chosen, and water takes no violet from it.
  const {document,cueId}=alone('kit-tar-drop',{motion:'tar.wring',form:'tailed',tint:'blood',size:1.2});assert.deepEqual(parseGuidedDocument(serializeGuidedDocument(document)),document);
  const from=(effect,changes,next)=>{const a=alone(effect,changes),o=replaceEffect(a.document,a.cueId,next).document.cues[0].options;return [o.motion,o.tint,o.form];};
  assert.deepEqual([from('kit-water-drop',{},'kit-tar-drop'),from('kit-water-drop',{tint:'acid'},'kit-tar-drop'),from('kit-tar-drop',{},'kit-water-drop'),from('kit-tar-drop',{tint:'blood'},'kit-water-drop')],[['tar.leap','shadow','blunt'],['tar.leap','acid','blunt'],['water.burst','water','clear'],['water.burst','blood','clear']]);
  {const wrong=structuredClone(document);wrong.cues.find(c=>c.id===cueId).options.form='pearl';assert.throws(()=>validateGuidedDocument(wrong));}
});

test('materials are found by their own words, and those of water, electricity, ice, what drifts, what is picked up, what is written, light that stands, the marks of a cut, the sparks of a blow, its dust, smoke in the air, fire that is one body, stones, what a firework throws and what is in the combined moves by the finished effects that have them in them too',()=>{
  assert.deepEqual(matches(kitItems,'돌판').map(k=>k.id),['kit-stone-slab']);
  assert.deepEqual(matches(kitItems,'공용 재료 연기').map(k=>k.title),['알갱이 연기','말리는 연기','엉긴 연기','연기 띠']);
  assert.deepEqual(matches(kitItems,'로켓').map(k=>k.id),['kit-steel-hull']);
  assert.deepEqual(matches(kitItems,'반짝임').map(k=>k.title),['십자 빛','별빛','꼬리 끄는 빛','굵은 반짝임','바늘빛']);
  // a piece that became a form or a setting of one of them is found by its name too
  for(const [search,title] of [['바늘빛','바늘빛'],['굵은 반짝임','굵은 반짝임'],['네모 별','별빛'],['속이 찬 별','별빛'],['빛줄기 꼬리','꼬리 끄는 빛']])assert.deepEqual(matches(kitItems,search).map(k=>k.title),[title],search);
  for(const [search,titles] of [['간헐천',['물방울','파문','포말 그물','깎은 먼지']],['water/fountain',['파문','물기둥']],['kit-water-crown',['물 왕관']],['물 왕관',['물 왕관']],['빛 받는 물결',['파문']],
    ['번개 줄기',['꼬리 끄는 빛','번개 줄기']],['kit-volt-wrap',['감싸는 전류']],['공용 재료 전기',['눌린 자국','튀는 불티','별빛','꼬리 끄는 빛','굵은 반짝임','번개 줄기','잔전류','감싸는 전류']],['플라스마탄',['감싸는 전류']],['lightning/zap-hit',['번개 줄기']],['낙뢰',['눌린 자국','튀는 불티','깜박이는 불씨','흙 알갱이','별빛','꼬리 끄는 빛','번개 줄기','잔전류']],
    ['바닥 서리',['바닥 서리','눈송이']],['kit-ice-crack',['얼음 금']],['얼음 균열',['얼음 금']],['공용 재료 얼음',['튀는 불티','튀는 돌멩이','별빛','꼬리 끄는 빛','굵은 반짝임','얼음 조각','얼음 부스러기','솟는 얼음','눈결정','얼음 금','바닥 서리','눈송이']],['얼음 창 던지기',['얼음 조각','솟는 얼음','눈결정']],['ice/icicle-fall',['얼음 조각','바닥 서리']],['얼음 파편',['튀는 돌멩이','얼음 조각']],
    ['꽃잎',['꽃잎']],['벚꽃비',['꽃잎']],['단풍잎',['나뭇잎']],['nature/leaf-storm',['나뭇잎']],['회오리바람',['깎은 바위','나뭇잎','깎은 먼지']],['날개깃',['깃털']],['깃털 폭발',['깃털']],['kit-drift-snow',['눈송이']],['weather/snow',['눈결정','눈송이']],['눈보라',['바닥 서리','눈송이']],
    ['동전',['동전']],['동전 드롭',['동전']],['kit-loot-gem',['보석']],['보석 회전',['보석']],['pickups/chest-open',['보석']],['육각 결정',['보석']],['매혹',['하트']],['ui/heart-lost',['하트']],['공용 재료 획득물',['동전','보석','하트']],
    ['룬 글자',['룬 글자']],['kit-glyph-star',['별꼴 문양']],['마법진 발동',['룬 글자','별꼴 문양','문양 고리','빛기둥','오르는 고리']],['arcane/rune-circle',['룬 글자','별꼴 문양']],['저주 문양',['룬 글자','별꼴 문양']],['소환 등장',['식는 불방울','튀는 불티','깜박이는 불씨','흙 알갱이','튀는 돌멩이','별빛','꼬리 끄는 빛','룬 글자','문양 고리']],['칠각별',['별꼴 문양']],['낙인',['룬 글자']],['공용 재료 문양',['룬 글자','별꼴 문양','문양 고리']],
    ['kit-beam-shaft',['빛기둥']],['오르는 고리',['오르는 고리']],['신성 기둥',['문양 고리','빛기둥']],['scifi/teleporter-pad',['별빛','꼬리 끄는 빛','빛기둥','오르는 고리']],['전리품 광선',['빛기둥']],['맥동하는 기둥',['빛기둥']],['휘장 고리',['오르는 고리']],['공용 재료 빛기둥',['빛기둥','오르는 고리']],
    ['검광',['검광','베기 잔상']],['kit-blade-echo',['베기 잔상']],['초승달 베기',['검광','베기 잔상','칼빛 조각']],['melee/uppercut',['칼빛 조각']],['할퀴기',['칼빛 조각']],['도는 조각',['튀는 돌멩이','칼빛 조각']],
    // four of these are only in 연속 베기 and two in 강한 베기, and come after the others in the list of cards
    ['공용 재료 베기',['매끈한 불꽃','튀는 불티','깜박이는 불씨','말리는 연기','각진 돌','흙 알갱이','튀는 돌멩이','별빛','꼬리 끄는 빛','검광','베기 잔상','칼빛 조각','찢어지는 빛','구르는 먼지']],
    // a spark of a blow by the four drawings it was taken out of; the light that tears open is under the same heading since it is a common one, and is found by all it was found by before
    ['타격 불티',['튀는 불티','타격 불티','찢어지는 빛']],['kit-blow-spark',['타격 불티']],['타격 불꽃',['튀는 불티','타격 불티','번지는 온기']],['튕김 궤적',['타격 불티','번지는 온기']],['벽면 충돌',['깎은 바위','타격 불티','번지는 온기','깎은 먼지']],['치명타',['깎은 바위','타격 불티']],['impacts/ricochet',['타격 불티','번지는 온기']],['찢어지는 빛',['찢어지는 빛']],['kit-light-gash',['찢어지는 빛']],['튀는 불티',['튀는 불티']],
    // the dust of a blow by the eleven drawings it was taken out of, and the light, the leaf and the shaft that were put back into some of them
    ['구르는 먼지',['구르는 먼지']],['kit-dust-roll',['구르는 먼지']],['공용 재료 먼지',['알갱이 연기','말리는 연기','구르는 먼지','깎은 먼지']],['내려치기',['튀는 불티','흙 알갱이','튀는 돌멩이','별빛','꼬리 끄는 빛','구르는 먼지']],['nature/quake',['튀는 불티','깜박이는 불씨','흙 알갱이','튀는 돌멩이','구르는 먼지']],['무거운 착지',['흙 알갱이','튀는 돌멩이','구르는 먼지']],['가시 지대',['흙 알갱이','튀는 돌멩이','별빛','꼬리 끄는 빛','나뭇잎','구르는 먼지']],['holy/smite',['튀는 불티','깜박이는 불씨','흙 알갱이','튀는 돌멩이','별빛','꼬리 끄는 빛','빛기둥','구르는 먼지']],['흙 폭발',['튀는 불티','흙 알갱이','튀는 돌멩이','구르는 먼지']],
    // fire by the drawings it was taken out of, with the smoke and the dust that were put back into some of them, and by its own name
    ['갈래 불길',['갈래 불길']],['kit-burn-layer',['겹불꽃']],['burn.ember',['깜박이는 불씨']],['횃불',['장작불']],['fire/brazier',['장작불']],['불의 고리',['갈래 불길','식는 불방울','튀는 불티','깜박이는 불씨','꼬리 끄는 빛']],['fire/flamethrower',['식는 불방울','겹불꽃','엉긴 연기']],['화염 기둥',['갈래 불길','튀는 불티','겹불꽃','깜박이는 불씨','엉긴 연기','흙 알갱이','튀는 돌멩이','구르는 먼지']],['fire/fire-tornado',['식는 불방울','겹불꽃','엉긴 연기']],['scifi/jetpack',['식는 불방울','튀는 불티','깜박이는 불씨','엉긴 연기']],
    // the stones by their own names and forms, and by the drawings they are in, the vine that was thought to have nothing in common among them
    ['깎은 바위',['깎은 바위']],['kit-rock-pebble',['튀는 돌멩이']],['튀는 모난 돌',['튀는 돌멩이']],['마름모 조각',['튀는 돌멩이','얼음 부스러기']],['ice/ice-shatter',['튀는 불티','튀는 돌멩이','별빛','굵은 반짝임','얼음 조각','얼음 금','바닥 서리','눈송이']],['얼음 가시',['튀는 불티','튀는 돌멩이','별빛','꼬리 끄는 빛','얼음 조각','솟는 얼음','바닥 서리','눈송이']],['소환문',['튀는 불티','엉긴 연기','튀는 돌멩이','별빛','꼬리 끄는 빛','굵은 반짝임']],['지면 강타',['흙 알갱이','깎은 바위','바늘빛','깎은 먼지']],['둔탁한 타격',['깎은 바위']],['scifi/tractor-beam',['깎은 바위','빛기둥','오르는 고리']],['덩굴 채찍',['깎은 바위']],['바위 낙하',['튀는 불티','흙 알갱이','튀는 돌멩이','별빛','구르는 먼지']],['공용 재료 파편',['각진 돌','부스러진 돌','흙 알갱이','깎은 바위','튀는 돌멩이','얼음 조각']],
    // the last of the lights by the drawings they were put back into, and the two that are new by their names, their colours of a firework and their forms
    ['번지는 온기',['번지는 온기']],['kit-firework-comet',['늘어지는 불꽃']],['늘어지는 불꽃',['늘어지는 불꽃']],['둥근 불꽃놀이',['튀는 불티','늘어지는 불꽃','별빛','굵은 반짝임','구르는 먼지']],['explosions/firework-rocket',['튀는 불티','늘어지는 불꽃','별빛','굵은 반짝임','구르는 먼지']],['마력 폭발',['튀는 불티','별빛','꼬리 끄는 빛','굵은 반짝임']],['arcane/arcane-orb',['별빛','꼬리 끄는 빛']],['주문 충전',['별빛','꼬리 끄는 빛']],['전송 등장',['튀는 불티','별빛','꼬리 끄는 빛','빛기둥','구르는 먼지']],
    ['projectiles/magic-missile',['꼬리 끄는 빛','바늘빛']],['범위 치유',['빛기둥']],['반딧불이',['별빛','꼬리 끄는 빛']],['weather/shooting-stars',['별빛','꼬리 끄는 빛']],['포자 폭발',['별빛','꼬리 끄는 빛']],['획득 섬광',[]],['두 토막',['꼬리 끄는 빛']],['흰 촉과 점선',['꼬리 끄는 빛']],['가는 빛살',['굵은 반짝임']],
    // the last of the water by the drawings it was put back into, and the drop by the name of its new form
    ['물거품',['물방울','맑은 거품']],['water/water-jet',['물방울']],['부서지는 파도',['별빛','물방울','파문','눈송이']],['water/wave-crash',['별빛','물방울','파문','눈송이']],['꼬리 달린 구슬',['물방울']],
    ['공용 재료 타격',['튀는 불티','말리는 연기','각진 돌','깎은 바위','번개 줄기','타격 불티','찢어지는 빛','번지는 온기']],
    ['대지 강타',['알갱이 연기','부스러진 돌','흙 알갱이']],['moves/meteor-call',['찢긴 불','매끈한 불꽃','각진 돌','흙 알갱이','달아오른 균열']],['돌진 타격',['튀는 불티','말리는 연기','각진 돌','찢어지는 빛']],['연속 발사',['찢긴 불','튀는 불티','말리는 연기','각진 돌','찢어지는 빛']],['연속 마법탄',['각진 돌']],
    // the sparks and the sand by the names of their new forms and movements, and by the drawings they were put back into
    ['곧은 불티',['튀는 불티']],['얇아지는 선',['튀는 불티']],['바닥에서 되튐',['튀는 불티']],['모래 알갱이',['흙 알갱이']],['흩어져 바닥에 남음',['흙 알갱이']],['kit-spark-streak',['튀는 불티']],['earth.crumb',['흙 알갱이']],['방어막 충돌',['튀는 불티','별빛']],['impacts/shield-block',['튀는 불티','별빛']],['연소 소멸',['식는 불방울','튀는 불티','깜박이는 불씨','흙 알갱이','눈송이']],['석화',['흙 알갱이','튀는 돌멩이','별빛','꼬리 끄는 빛','얼음 부스러기']],['status/petrified',['흙 알갱이','튀는 돌멩이','별빛','꼬리 끄는 빛','얼음 부스러기']],
    // the dust that is cut out of a depth by its own name and by the drawings that have it, the burst of darkness among them, which was thought to have nothing in common
    ['깎은 먼지',['깎은 먼지']],['billow.hewn',['깎은 먼지']],['kit-billow-hewn',['깎은 먼지']],['어둠 폭발',['깎은 먼지']],['shadow/dark-explosion',['깎은 먼지']],['폭풍 구름',['번개 줄기','잔전류','깎은 먼지']],
    // the cloud with fire in it and the later forms of the ball and the ember, by their names and by the drawings they are from, the two spirits among them that were thought to have nothing in common
    ['불 품은 구름',['불 품은 구름']],['burn.cloud',['불 품은 구름']],['kit-burn-cloud',['불 품은 구름']],['버섯구름',['불 품은 구름']],['말려 오르며 식음',['불 품은 구름']],['테가 짙은 덩이',['식는 불방울']],['뜯긴 덩이',['식는 불방울']],['날아가는 조각에서 흘림',['식는 불방울']],['불붙은 조각',['깜박이는 불씨']],
    ['떠다니는 해골',['식는 불방울']],['critters/wisp',['식는 불방울']],['대형 구름 폭발',['식는 불방울','불 품은 구름','튀는 불티','깜박이는 불씨','엉긴 연기','흙 알갱이','구르는 먼지']],['explosions/barrel-explosion',['갈래 불길','식는 불방울','눌린 자국','튀는 불티','깜박이는 불씨','엉긴 연기','흙 알갱이','굵은 반짝임','구르는 먼지']],
    // the drop of tar by its own name and by the hands and the tendrils, which were thought to have nothing in common
    ['그림자 방울',['그림자 방울']],['kit-tar-drop',['그림자 방울']],['그림자 손',['그림자 방울']],['shadow/shadow-tendrils',['그림자 방울']],['웅덩이에서 튀어 오름',['그림자 방울']],['꼬리가 가는 방울',['그림자 방울']],['작은 십자',['깜박이는 불씨','별빛']]])assert.deepEqual(matches(kitItems,search).map(k=>k.title),titles,search);
  assert.equal(kitItems.length,69);assert.equal(basicItems.length,12);
  assert.equal(ownMaterial('part-body').title,'구체');
  const page=readFileSync(new URL('../pages/easy.html',import.meta.url),'utf8');
  assert.equal([...page.matchAll(/id="library-tabs"[\s\S]*?<\/div>/g)][0][0].match(/role="tab"/g).length,2);
});

test('the examples put all common materials to work and leave the finished effects as they are',()=>{
  const used=new Set();
  for(const example of examples){
    const {before,after}=build(example),file=readFileSync(new URL('../docs/examples/shared-materials/'+example.id+'.guided.json',import.meta.url),'utf8');
    assert.deepEqual(parseGuidedDocument(file),after,example.id);
    if(example.plain)assert.notDeepEqual(before,after,example.id);
    if(example.base)assert.deepEqual(after.cues.find(c=>c.effect===example.base),before.cues[0],example.id+' is moved or changed');
    // a particle layer and a piece of a finished effect are no materials of their own
    for(const cue of after.cues)if(cue.effect!==example.base&&!stageSource(after,cue.effect)&&!cue.effect.startsWith('extracted-'))used.add(kitEffect(cue.effect)?.kit.id??cue.effect);
    // none of them is an effect the materials were taken from
    assert.ok(!finishedEffects.find(e=>e.id===example.base)?.assembly);
  }
  // and two of the materials that belong to one kind of picture, and the ring of the basic ones
  assert.deepEqual([...used].sort(),[...SHARED_SET,'floor.crack','fire.ball','part-ring'].sort());
});
