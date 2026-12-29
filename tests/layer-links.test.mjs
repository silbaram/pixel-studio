import test from 'node:test';
import assert from 'node:assert/strict';
import {applyBeats,bodiesFor,clearBeats,fitBeats,followLayer,gapsOf,heldText,linkLayer,linkText,moveBeats,placeAtStart,removeLayers,setGap} from '../studio/easy/layer-links.js';
import {moveTogether} from '../studio/easy/frame-time.js';
import {shiftFrames} from '../studio/easy/stage-edit-model.js';
import {createLayerDocument,changeLayer,setKey} from '../studio/easy/layer-model.js';
import {groupLayers} from '../studio/easy/layer-groups.js';
import {copyLayers,editLayers,pasteLayers} from '../studio/easy/layer-batch.js';
import {expandAssembly} from '../studio/easy/assembly-vfx.js';
import {addEffect,changeSettings,createEasyDocument,effectById,placeChoice,placeSource,replaceEffect,withoutRoom} from '../studio/easy/easy-model.js';
import {neutralKey,trackOf,trackPosition} from '../src/core/layer-playback.js';
import {compileGuidedDocument,parseGuidedDocument,serializeGuidedDocument,validateGuidedDocument} from '../src/core/guided-authoring.js';
import {prepareRecipePreview,parseSkillRecipe,serializeSkillRecipe} from '../src/core/skill-recipe.js';
import {scaledWork} from '../src/core/sheet-fit.js';
import {buildStageAtlas} from '../src/core/stage-atlas.js';
import {buildAtlas} from '../src/core/export.js';
import {buildEngineKit} from '../studio/export/engine-kit.js';
import {buildCueReadyPackage} from '../studio/export/cue-ready.js';
import {readEditableArchive} from '../studio/export/editable-source.js';
import {kitLength} from '../src/effects/kit-materials.js';

const f=n=>n/30;
function work(...rows){
  let doc=createLayerDocument();
  doc.seed=41;
  for(const [effect,patch={},motion] of rows){
    doc=addEffect(doc,effect,'impact').document;
    const cue=doc.cues.at(-1);
    if(motion)cue.options.motion=motion;
    if(motion)cue.duration=kitLength(cue.options);
    Object.assign(cue,patch);
  }
  return validateGuidedDocument(doc);
}
const ids=doc=>doc.cues.map(c=>c.id);
const frames=doc=>doc.cues.map(c=>[c.delay,c.duration].map(t=>Number((t*30).toFixed(4))));
const plain=doc=>{const {beats,...rest}=doc;return {...rest,cues:doc.cues.map(({link,...cue})=>cue)};};
const move=(doc,mode,n)=>{const plan=moveBeats(doc,mode,n);return {...plan,document:applyBeats(doc,plan)};};
/** Where the renderer puts every layer at a picture. */
function places(doc){
  const {recipe,scenario}=compileGuidedDocument(doc),run=prepareRecipePreview(recipe),{width,height}=recipe.preview;
  return n=>Object.fromEntries(run(scenario.id,f(n),{...recipe.preview,pickRegions:true}).stats.regions.map(r=>[r.id,[Number((r.x-width/2).toFixed(4)),Number((r.y-height/2).toFixed(4))]]));
}
/** The fireball of the task: a tail, the ball with its way, the explosion on arrival and the debris two pictures later. */
function fireball({linked=true}={}){
  let doc=work(['part-trail',{duration:f(24),offsetX:-4}],['kit-fire-ball',{duration:f(24)}],['kit-fire-grain',{delay:f(24)},'burst.round'],['kit-stone-facet',{delay:f(26),offsetX:110},'stones.fireball']);
  const [tail,ball,boom,chips]=ids(doc);
  setKey(doc.cues[1],{...neutralKey,x:-110,y:12});setKey(doc.cues[1],{...neutralKey,time:1,x:110});
  if(!linked)return doc;
  for(const [id,link] of [[ball,'flight'],[tail,'flight'],[boom,'hit'],[chips,'hit']])doc=linkLayer(doc,id,link);
  doc.cues[0].follow=doc.cues[2].follow=ball;
  return validateGuidedDocument(doc);
}

test('linking, letting go and the first two moments change no time and no picture',()=>{
  const free=fireball({linked:false}),[tail,ball,boom,chips]=ids(free),saved=serializeGuidedDocument(free);
  let doc=linkLayer(free,ball,'flight');
  assert.deepEqual(doc.beats,{launch:0,hit:f(24)});
  for(const [id,link] of [[tail,'flight'],[boom,'hit'],[chips,'hit']])doc=linkLayer(doc,id,link);
  assert.deepEqual(plain(doc),free);
  assert.deepEqual(compileGuidedDocument(doc).recipe,compileGuidedDocument(free).recipe);
  assert.deepEqual(doc.cues.map(c=>linkText(doc,c)),['비행','비행','충돌','충돌 +2장']);
  assert.deepEqual(parseGuidedDocument(serializeGuidedDocument(doc)),doc);
  assert.equal(serializeGuidedDocument(linkLayer(doc,chips,null)).includes('"link": "hit"'),true);
  assert.equal(Object.hasOwn(linkLayer(doc,chips,null).cues[3],'link'),false);
  assert.equal(serializeGuidedDocument(clearBeats(doc)),saved);
  assert.equal(serializeGuidedDocument(free),saved);
  // A work that begins with its hit, and one whose hit is chosen anew: the layers stay.
  assert.deepEqual(linkLayer(free,boom,'hit').beats,{launch:0,hit:f(24)});
  assert.deepEqual(fitBeats(doc,chips).beats,{launch:0,hit:f(26)});
  assert.deepEqual(plain(fitBeats(doc,chips)),free);
  // A start between two pictures sets the nearest one, and the rest is part of the gap.
  const off=linkLayer(work(['smoke',{delay:.12}]),'smoke-1','hit');
  assert.equal(off.beats.hit,f(4));
  assert.equal(off.cues[0].delay,.12);
});

test('a longer flight takes the ball, the tail, the explosion and the debris along, exactly and only once',()=>{
  const doc=fireball(),long=move(doc,'hit',12);
  assert.deepEqual(long.document.beats,{launch:0,hit:f(36)});
  assert.deepEqual(frames(long.document),[[0,36],[0,36],[36,21.999],[38,105.999]]);
  assert.equal(long.held,null);
  assert.deepEqual([...long.patches.keys()],ids(doc));
  // The launch by itself, and both together.
  assert.deepEqual(frames(move(long.document,'launch',5).document),[[5,31],[5,31],[36,21.999],[38,105.999]]);
  assert.deepEqual(frames(move(doc,'both',7).document),[[7,24],[7,24],[31,21.999],[33,105.999]]);
  // A hundred moves there and back end at the very numbers.
  let there=doc;
  for(let i=0;i<50;i++)there=move(there,'hit',1).document;
  for(let i=0;i<25;i++)there=move(there,'hit',-2).document;
  assert.deepEqual(there,doc);
  // A layer without a link never moves, and what lies between two pictures stays there.
  const mixed=linkLayer(work(['smoke',{delay:.12}],['flash',{delay:.2}],['embers',{delay:.5}]),'smoke-1','hit');
  const moved=move(linkLayer(mixed,'embers-1','hit'),'hit',5).document;
  assert.deepEqual(moved.cues.map(c=>Number((c.delay-[.12,.2,.5][moved.cues.indexOf(c)]).toFixed(9))),[Number(f(5).toFixed(9)),0,Number(f(5).toFixed(9))]);
});

test('a follower keeps its distance to the ball in every picture, before and after the flight was made longer',()=>{
  for(const n of [24,36,17]){
    const doc=move(fireball(),'hit',n-24).document,[tail,ball,boom,chips]=ids(doc),at=places(doc);
    for(let i=0;i<n;i++){
      const {[ball]:body,[tail]:behind}=at(i);
      assert.deepEqual(body,[Number((-110+220*i/n).toFixed(4)),Number((12-12*i/n).toFixed(4))],'ball '+i+' of '+n);
      assert.ok(Math.abs(behind[0]-body[0]+4)<2e-4&&Math.abs(behind[1]-body[1])<2e-4,'tail '+i+' of '+n);
    }
    assert.deepEqual(Object.keys(at(n-1)).sort(),[ball,tail].sort());
    // The ball is gone on arrival; the explosion stands where it came to.
    assert.deepEqual(at(n),{[boom]:[110,0]});
    assert.deepEqual(at(n+2),{[boom]:[110,0],[chips]:[110,0]});
  }
});

test('following is apart from the time, the order and what the layer does itself',()=>{
  const free=fireball({linked:false}),[tail,ball,boom]=ids(free);
  const {document:doc,centred}=followLayer(free,boom,ball);
  // The explosion begins where it began, in the middle, which is 110 to the left of where the ball arrives.
  assert.deepEqual([centred,doc.cues[2].offsetX,doc.cues[2].offsetY,doc.cues[2].follow],[false,-110,0,ball]);
  assert.deepEqual(placeAtStart(doc,doc.cues[2]),{x:0,y:0});
  assert.deepEqual(ids(doc),ids(free));
  assert.equal(Object.hasOwn(doc,'beats'),false);
  assert.deepEqual(places(doc)(24),places(free)(24));
  assert.deepEqual(followLayer(doc,boom,null).document,free);
  const linked=linkLayer(doc,boom,'hit');
  assert.equal(followLayer(linked,boom,null).document.cues[2].link,'hit');
  assert.equal(linkLayer(linked,boom,null).cues[2].follow,ball);
  assert.deepEqual(ids(changeLayer(doc,boom,'back').document),[tail,boom,ball,ids(free)[3]]);
  // Its own keyframes come on top of the way of the ball.
  setKey(doc.cues[2],{...neutralKey,x:9});
  assert.deepEqual(places(doc)(24)[boom],[9,0]);
  // A ball that is switched off still leads.
  doc.cues[1].enabled=false;
  assert.deepEqual(places(doc)(24)[boom],[9,0]);
  // Too far for an offset: the layer comes to the middle of the other one, and says so.
  const far=structuredClone(free);far.cues[0].offsetX=100;
  assert.deepEqual([followLayer(far,tail,ball).centred,followLayer(far,tail,ball).document.cues[0].offsetX],[true,0]);
  const out=followLayer(free,tail,ball).document;out.cues[0].offsetX=-60;
  assert.throws(()=>followLayer(out,tail,null),/가로 -170, 세로 0라서/);
});

test('the way of a repeated, held or finished layer',()=>{
  const cue={delay:f(10),duration:f(20),offsetX:5,offsetY:-3,motion:[{...neutralKey,x:0,easing:'hold'},{...neutralKey,time:.5,x:40},{...neutralKey,time:1,x:80}]};
  const x=(patch,n)=>trackPosition(trackOf({...cue,...patch}),f(n)-cue.delay).x;
  assert.deepEqual([0,10,19,20,25,30,99].map(n=>Number(x({},n).toFixed(6))),[5,5,5,45,65,85,85]);
  // Two rounds of ten pictures, and the last place after them.
  assert.deepEqual([10,15,20,25,30,50].map(n=>Number(x({cycle:f(10)},n).toFixed(6))),[5,45,5,45,85,85]);
  assert.equal(x({motion:undefined},14),5);
  // The same through the renderer, with the same easing in the same picture as the followed layer.
  const doc=work(['kit-fire-ball',{...cue}],['kit-fire-grain',{delay:0,duration:f(40)}]);
  doc.cues[1].follow=doc.cues[0].id;
  const at=places(doc);
  for(let n=10;n<30;n++)assert.deepEqual(at(n)[doc.cues[1].id],at(n)[doc.cues[0].id],String(n));
  assert.deepEqual([at(3),at(35)].map(p=>p[doc.cues[1].id]),[[5,-3],[85,-3]]);
});

test('no link or place leads nowhere, to itself or round in a circle',()=>{
  const doc=fireball(),[tail,ball,boom,chips]=ids(doc),bad=(change,text)=>{const next=structuredClone(doc);delete next.cues[0].follow;delete next.cues[2].follow;change(next);assert.throws(()=>validateGuidedDocument(next),text);};
  bad(d=>{d.cues[1].follow=ball;},/따라갈 레이어가 없습니다/);
  bad(d=>{d.cues[1].follow='gone-1';},/따라갈 레이어가 없습니다/);
  // A circle of two, one of three and a chain.
  bad(d=>{d.cues[1].follow=chips;d.cues[3].follow=ball;},/따라갈 수 없습니다/);
  bad(d=>{d.cues[0].follow=ball;d.cues[1].follow=boom;d.cues[2].follow=tail;},/따라갈 수 없습니다/);
  bad(d=>{d.cues[0].follow=ball;d.cues[3].follow=tail;},/따라갈 수 없습니다/);
  bad(d=>{delete d.beats;},/연결할 기준이 없는/);
  bad(d=>{d.cues[0].link='end';},/연결할 기준이 없는/);
  bad(d=>{d.beats.hit=.81;},/장 단위/);
  bad(d=>{d.beats={launch:f(9),hit:f(3)};},/앞설 수 없습니다/);
  bad(d=>{d.beats={launch:0};},/기준을 확인/);
  const skill=createEasyDocument();
  assert.throws(()=>validateGuidedDocument({...skill,beats:{launch:0,hit:1}}),/자유 레이어에서만/);
  const pair=addEffect(skill,'smoke','impact').document;pair.cues[1].follow=pair.cues[0].id;
  assert.throws(()=>validateGuidedDocument(pair),/자유 레이어에서만/);
  // The choice never offers them.
  assert.deepEqual(bodiesFor(doc,ball),{bodies:[],followers:[doc.cues[0],doc.cues[2]]});
  assert.deepEqual(bodiesFor(doc,chips).bodies.map(c=>c.id),[ball]);
  assert.throws(()=>followLayer(doc,ball,chips),/따라가는 레이어가 있어/);
  assert.throws(()=>followLayer(doc,chips,tail),/다른 레이어를 따라가는 레이어는 따라갈 수 없습니다. 그 본체를/);
});

test('a move stops at the first layer that reaches an end, together, and says which one',()=>{
  const doc=fireball(),name=id=>id;
  const late=move(doc,'hit',900);
  // The debris may begin at 90 pictures at the latest, and the gap to the explosion stays.
  assert.equal(late.by,64);
  assert.deepEqual(frames(late.document).map(r=>r[0]),[0,0,88,90]);
  assert.match(heldText(late.held,name),/kit-stone-facet-1」 시작은 3초 \(90장\)까지/);
  const early=move(doc,'hit',-900);
  assert.deepEqual([early.by,frames(early.document)[1],early.held.kind],[-23,[0,1],'short']);
  assert.deepEqual(move(doc,'launch',-3).held.kind,'first');
  assert.deepEqual([move(doc,'launch',-3).by,move(doc,'launch',-3).patches.size],[0,0]);
  const loose=clearBeats(doc);loose.beats={launch:f(4),hit:f(6)};
  assert.deepEqual([moveBeats(loose,'hit',-9).by,moveBeats(loose,'hit',-9).held.kind],[-2,'cross']);
  assert.equal(moveBeats(loose,'hit',9000).beats.hit,30);
  // A flight as long as its material can be: 8.5 seconds for this one.
  const only=linkLayer(work(['kit-fire-ball',{duration:f(24)}]),'kit-fire-ball-1','flight');
  assert.deepEqual([moveBeats(only,'hit',900).by,moveBeats(only,'hit',900).held.kind],[231,'long']);
});

test('a gap is set by a number or by a drag, and the link stays',()=>{
  const doc=fireball(),[tail,ball,boom,chips]=ids(doc);
  assert.equal(setGap(doc,chips,'start',f(5)).cues[3].delay,f(29));
  assert.equal(setGap(doc,chips,'start',f(-3)).cues[3].delay,f(21));
  assert.deepEqual(frames(setGap(doc,tail,'end',f(-4)))[0],[0,20]);
  assert.deepEqual(frames(setGap(doc,tail,'start',f(3)))[0],[3,21]);
  assert.throws(()=>setGap(doc,chips,'start',f(-30)),/시작이 −6장.*0초 \(0장\)부터 3초 \(90장\)까지/);
  assert.throws(()=>setGap(doc,tail,'start',f(-1)),/0초 \(0장\)부터/);
  assert.throws(()=>setGap(doc,chips,'end',0),/간격을 확인/);
  // Dragged by itself or in a group of stage one, a layer has another gap. The next move of the hit counts from there, once.
  const dragged=structuredClone(doc);Object.assign(dragged.cues[3],shiftFrames(dragged.cues[3],effectById('kit-stone-facet'),'delay',4));
  assert.equal(linkText(dragged,dragged.cues[3]),'충돌 +6장');
  assert.deepEqual(frames(move(dragged,'hit',12).document).map(r=>r[0]),[0,0,36,42]);
  const {document:grouped}=groupLayers(doc,[boom,chips]);
  const together=structuredClone(grouped);
  for(const [id,delay] of moveTogether(together.cues.slice(2).map(({id,delay})=>({id,delay,limit:3})),{frames:3}))together.cues.find(c=>c.id===id).delay=delay;
  assert.deepEqual(together.cues.map(c=>linkText(together,c)),['비행','비행','충돌 +3장','충돌 +5장']);
  assert.deepEqual(frames(move(together,'hit',12).document).map(r=>r[0]),[0,0,39,41]);
  assert.deepEqual(editLayers(doc,[boom,chips],'shift',3,'frame').cues.map(c=>c.link),doc.cues.map(c=>c.link));
  assert.deepEqual(gapsOf(doc,doc.cues[3]),{start:f(2)});
});

test('a deleted, copied or duplicated layer leaves nothing that points to it',()=>{
  const doc=fireball(),[tail,ball,boom,chips]=ids(doc);
  const left=structuredClone(doc),said=removeLayers(left,[ball]);
  validateGuidedDocument(left);
  assert.match(said,/따라가던 2줄은 시작할 때 자리에 고정/);
  assert.deepEqual(left.cues.map(c=>[c.id,c.follow,c.offsetX,c.offsetY,c.link]),[[tail,undefined,-114,12,'flight'],[boom,undefined,110,0,'hit'],[chips,undefined,110,0,'hit']]);
  assert.deepEqual(places(left)(24)[boom],places(doc)(24)[boom]);
  assert.deepEqual(editLayers(doc,[ball,chips],'delete').cues,left.cues.slice(0,2));
  const far=structuredClone(doc);far.cues[0].offsetX=-40;
  assert.match(removeLayers(far,[ball]),/1줄은 위치 한계 ±128에/);
  assert.equal(removeLayers(structuredClone(doc),[chips]),'');
  // Duplicates keep to the same moment and the same layer.
  assert.deepEqual((({link,follow})=>[link,follow])(changeLayer(doc,tail,'duplicate').document.cues[1]),['flight',ball]);
  // Copied with its ball, a tail follows the copy. Alone it follows the old one, in the same work.
  const both=pasteLayers(doc,copyLayers(doc,[tail,ball]));
  assert.deepEqual([both.document.cues[4].follow,both.document.cues[4].link,both.note],[both.ids[1],'flight','']);
  assert.equal(pasteLayers(doc,copyLayers(doc,[tail])).document.cues[4].follow,ball);
  // Elsewhere it stays where it begins, and the moments of another work mean nothing.
  const other=pasteLayers(work(['kit-fire-ball']),copyLayers(doc,[tail]));
  assert.deepEqual((({link,follow,offsetX,delay,duration})=>[link,follow,offsetX,delay,duration])(other.document.cues[1]),[undefined,undefined,-114,0,f(24)]);
  assert.match(other.note,/1줄은 시작할 때 자리에 고정.*1줄의 기준 연결은 풀었습니다/);
});

test('an exchange keeps the link, the gap and the flight, or does not happen',()=>{
  const doc=fireball(),[tail,ball,boom,chips]=ids(doc);
  // The time of a separate material is usually its own. Here it is that of the flight, also when it happens to be the usual one.
  const usual=move(doc,'hit',36).document;
  assert.equal(usual.cues[1].duration,2);
  const other=placeChoice(usual,{type:'replace',cueId:ball},{effect:'kit-fire-grain',changes:{motion:'burst.round'}}).document;
  assert.deepEqual([other.cues[1].duration,other.cues[1].link,other.cues[1].motion.length],[2,'flight',2]);
  assert.equal(changeSettings(structuredClone(usual),ball,{seed:9}).duration,2);
  const chip=replaceEffect(doc,chips,'kit-smoke-curl').document;
  assert.deepEqual([chip.cues[3].delay,chip.cues[3].link,chip.beats],[f(26),'hit',doc.beats]);
  assert.deepEqual(chip.cues.slice(0,3),doc.cues.slice(0,3));
  // The followed layer may be exchanged too.
  assert.equal(replaceEffect(doc,ball,'part-body').document.cues[0].follow,ball);
  // A finished effect does not stretch: it keeps to the launch alone.
  const whole=replaceEffect(doc,ball,'pixelfx-fireball').document;
  assert.deepEqual([whole.cues[1].link,whole.cues[1].delay,whole.cues[1].duration],['launch',0,f(24)]);
  assert.throws(()=>linkLayer(whole,ball,'flight'),/비행에 맞춰 늘릴 수 없습니다/);
  assert.throws(()=>validateGuidedDocument({...whole,cues:whole.cues.map(c=>({...c,...(c.id===ball?{link:'flight'}:{})}))}),/비행 길이에 연결할 수 없습니다/);
  assert.equal(linkLayer(whole,ball,'hit').cues[1].link,'hit');
  // What cannot hold the times is refused. Without a link the old rule stays.
  const long=linkLayer(work(['part-trail',{duration:10}]),'part-trail-1','flight');
  assert.throws(()=>replaceEffect(long,'part-trail-1','kit-fire-ball'),/8\.5초 \(255장\)까지라서 비행 10초/);
  assert.equal(replaceEffect(clearBeats(long),'part-trail-1','kit-fire-ball').document.cues[0].duration,8.5);
});

test('other places get a work without links that plays the same, or a reason',()=>{
  const doc=fireball(),[tail,ball]=ids(doc);
  const older=withoutRoom(doc);
  assert.equal(/"(beats|link|follow)"/.test(serializeGuidedDocument(older)),false);
  assert.deepEqual(frames(older),frames(doc));
  assert.deepEqual([older.cues[0].offsetX,older.cues[2].offsetX],[-114,110]);
  assert.throws(()=>expandAssembly(createEasyDocument(),doc,{atStage:'impact'}),/위치를 따라가는 줄이 있어/);
  const still=structuredClone(doc);for(const c of still.cues)delete c.follow;
  const skill=expandAssembly(createEasyDocument(),still,{atStage:'impact'});
  assert.match(skill.note,/4줄의 기준 연결은 풀었습니다/);
  assert.deepEqual(frames(skill.document).slice(1),frames(doc));
  // Into other free layers the followers come along with the layer they follow.
  const layers=expandAssembly(work(['kit-fire-ball']),doc,{atStage:'impact'}).document;
  assert.deepEqual([layers.cues[1].follow,layers.cues[2].id===layers.cues[1].follow,layers.cues[1].follow===ball,layers.beats],[layers.cues[2].id,true,false,undefined]);
});

test('sheets, the recipe and the game example show followers in their place',async()=>{
  const doc=move(fireball(),'hit',-12).document,[tail,ball,boom]=ids(doc),{recipe,scenario}=compileGuidedDocument(doc);
  const again=parseSkillRecipe(serializeSkillRecipe(recipe));
  assert.deepEqual(again,recipe);
  assert.throws(()=>serializeSkillRecipe({...recipe,bindings:recipe.bindings.map(b=>b.track?{...b,track:{...b.track,x:9999}}:b)}),/따라갈 위치의 범위/);
  // A work without followers has the recipe it had: nothing is added to it.
  assert.equal(JSON.stringify(compileGuidedDocument(fireball({linked:false})).recipe).includes('track'),false);
  const atlas=await buildStageAtlas({recipe,scenario,handoff:{guidedDocument:doc}});
  const {pivot}=atlas.metadata.meta.vfx,run=prepareRecipePreview(recipe);
  for(const n of [0,6,11,13]){
    const {frame}=atlas.metadata.frames[n],{bounds}=run(scenario.id,f(n),recipe.preview).stats;
    let left=Infinity,top=Infinity;
    for(let y=0;y<frame.h;y++)for(let x=0;x<frame.w;x++)if(atlas.rgba[4*((frame.y+y)*atlas.width+frame.x+x)+3]){left=Math.min(left,x);top=Math.min(top,y);}
    assert.ok(Math.abs(left-pivot.x-(bounds.x-recipe.preview.width/2))<=1&&Math.abs(top-pivot.y-(bounds.y-recipe.preview.height/2))<=1,'picture '+n+' of the sheet');
  }
  // Half the size: half the way, also for a ball that is switched off.
  const off=structuredClone(doc);off.cues[1].enabled=false;
  for(const one of [doc,off]){
    const [a,b]=[places(one),places(scaledWork(one,.5))];
    for(const n of [0,5,11])assert.ok(Math.abs(b(n)[tail][0]-a(n)[tail][0]/2)<=.51,String(n));
  }
  const kit=await buildEngineKit(doc),{text}=await readEditableArchive(new Blob([await kit.arrayBuffer()]),{suffixes:['events.json']}),{layers}=JSON.parse(text),at=places(doc);
  layers[0].frames.forEach((frame,n)=>assert.ok(Math.abs(frame.dx-at(n)[tail][0])<1e-3&&Math.abs(frame.dy-at(n)[tail][1])<1e-3,'tail in the game, picture '+n));
  assert.deepEqual([layers[2].frames[0].dx,layers[2].frames[0].dy],at(12)[boom]);
});

test('a single layer is saved without what it keeps to',async()=>{
  const doc=fireball(),{blob}=await buildCueReadyPackage(doc,ids(doc)[2],buildAtlas);
  const {text}=await readEditableArchive(blob,{suffixes:['effect.guided.json']}),alone=parseGuidedDocument(text),{link,follow,...cue}=doc.cues[2];
  assert.deepEqual([link,follow],['hit',ids(doc)[1]]);
  assert.deepEqual([alone.cues,alone.beats],[[cue],undefined]);
});
