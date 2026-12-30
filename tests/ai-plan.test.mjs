import test from 'node:test';
import assert from 'node:assert/strict';
import {candidatesFor,CANDIDATES,planMaterial,planMaterials} from '../studio/ai/plan-materials.js';
import {checkAnswer,checkPlan,PLAN_LIMITS,planEnd,planSchema,readPlan} from '../studio/ai/plan.js';
import {buildPlan,mergeDraft} from '../studio/ai/plan-document.js';
import {planRequest,repairRequest} from '../studio/ai/plan-guide.js';
import {exampleDrafts} from '../studio/ai/examples.js';
import {createLayerDocument} from '../studio/easy/layer-model.js';
import {addEffect,effectById} from '../studio/easy/easy-model.js';
import {applyBeats,moveBeats} from '../studio/easy/layer-links.js';
import {groupsOf} from '../studio/easy/layer-groups.js';
import {compileGuidedDocument,createDefaultCue,parseGuidedDocument,serializeGuidedDocument} from '../src/core/guided-authoring.js';
import {prepareRecipePreview} from '../src/core/skill-recipe.js';
import {trackOf,trackPosition} from '../src/core/layer-playback.js';
import * as answers from '../qa/fixtures/ai-plans.mjs';

const clone=structuredClone,near=(a,b)=>assert.ok(Math.abs(a-b)<1e-9,a+' ≠ '+b);
/** The slam of the checks with one layer changed. */
const changed=change=>{const plan=clone(answers.slam);change(plan.layers[2],plan);return plan;};
const refused=(plan,pattern)=>{const {plan:none,problems}=checkPlan(plan);assert.equal(none,null);assert.match(problems.join('\n'),pattern);};
const cueOf=(built,id)=>built.document.cues.find(c=>c.id===built.layers.find(l=>l.id===id).cueId);

test('a model may build with separate materials only, each with the names and ranges of the editor',()=>{
  assert.equal(planMaterials.length,80);
  for(const m of planMaterials){
    const spec=effectById(m.id);
    assert.ok(spec&&!spec.upstream&&!spec.part&&m.id!=='fireball',m.id);
    for(const s of m.settings){
      const option=spec.options.find(o=>o.key===s.key);
      assert.ok(option,m.id+' '+s.key);
      if(s.type==='number')assert.deepEqual([s.min,s.max],[option.min,option.max]);
      if(s.type==='choice')assert.deepEqual(s.values,option.values);
    }
    assert.ok(m.motions.every(x=>x.frames>=1&&x.settings.every(key=>m.settings.some(s=>s.key===key))),m.id);
  }
});
test('a request only shortens the list of materials, and one without a known word gets something of every kind',()=>{
  const ids=text=>candidatesFor(text).map(m=>m.id);
  for(const {prompt} of exampleDrafts)assert.ok(ids(prompt).length<=CANDIDATES);
  const fire=ids('푸른 불덩이가 1초 동안 비행한 뒤 터지고 파편이 튄다');
  assert.ok(['kit-fire-ball','kit-stone-chip','kit-light-gash','part-glow'].every(id=>fire.includes(id)));
  assert.ok(!fire.some(id=>id.startsWith('kit-water')),'비행 is not rain');
  assert.ok(ids('지면을 내리찍어 돌과 낮은 먼지').includes('kit-dust-roll'));
  assert.ok(ids('부드러운 회복').includes('kit-glint-mote'));
  const groups=new Set(candidatesFor('어쩐지 근사한 것').map(m=>m.group??m.id));
  assert.ok(groups.size>=12);
});
test('what a model reads holds the rules, the materials and the request, and nothing about the work or the computer',()=>{
  const {messages,schema,materials}=planRequest('푸른 불덩이가 1초 동안 날아가 터진다',{previous:['kit-volt-bolt','../../secret','part-body']});
  assert.deepEqual(messages.map(m=>m.role),['system','user']);
  assert.match(messages[0].content,/1초는 30장이다/);
  for(const m of materials)assert.ok(messages[0].content.includes('# '+m.id+' '));
  assert.ok(materials.some(m=>m.id==='kit-volt-bolt'));
  assert.ok(!JSON.stringify(messages).includes('secret'));
  assert.ok(messages[0].content.length<20000,'short enough for a model on this computer');
  assert.ok(!messages[0].content.includes('"additionalProperties"'));
  assert.ok(planRequest('불',{spelled:true}).messages[0].content.includes('"additionalProperties":false'));
  // The strict form of a schema: every object is closed and names all of its fields.
  const walk=node=>{
    if(node?.type==='object'){assert.equal(node.additionalProperties,false);assert.deepEqual(node.required,Object.keys(node.properties));}
    if(node&&typeof node==='object')Object.values(node).forEach(walk);
  };
  walk(schema);
  assert.deepEqual(schema,planSchema(materials));
  assert.match(repairRequest('{}',['가','나'])[1].content,/- 가\n- 나/);
});

test('the three examples and the answers of the checks become works that the Studio opens, draws and saves',()=>{
  for(const plan of [...exampleDrafts.map(e=>e.plan),answers.fireball,answers.fireballAgain,answers.slam,answers.heal]){
    const {plan:good,problems,notes}=checkPlan(plan);
    assert.deepEqual(problems,[],plan.title);assert.deepEqual(notes,[],plan.title);
    const {document}=buildPlan(good),again=parseGuidedDocument(serializeGuidedDocument(document));
    assert.deepEqual(again,document);
    assert.equal(document.cues.length,plan.layers.length);
    assert.ok(document.cues.every(c=>!effectById(c.effect).upstream));
    const {recipe,scenario}=compileGuidedDocument(document),draw=prepareRecipePreview(recipe);
    assert.ok(draw(scenario.id,(good.hit.frame+3.5)/30,{...recipe.preview,pass:'composite'}).stats.bounds);
    assert.ok(scenario.duration>=planEnd(good)/30-1e-9);
  }
});
test('a flight of one second is thirty pictures, and what bursts, follows and flies keeps to it when it is moved',()=>{
  const {plan}=checkPlan(answers.fireball),built=buildPlan(plan),{document:doc}=built;
  near((doc.beats.hit-doc.beats.launch)*30,30);
  const ball=cueOf(built,'ball'),debris=cueOf(built,'debris'),tail=cueOf(built,'tail'),gather=cueOf(built,'gather');
  near(debris.delay*30,plan.hit.frame+2);assert.equal(debris.link,'hit');
  near(gather.delay,0);assert.equal(gather.link,'launch');
  assert.equal(ball.link,'flight');assert.equal(tail.follow,ball.id);
  const at=age=>trackPosition(trackOf(ball),age);
  assert.deepEqual(at(0),{x:-116,y:-22});assert.deepEqual(at(1),{x:52,y:-10});
  near(ball.placement.rotation,tail.placement.rotation);assert.ok(ball.placement.rotation>3&&ball.placement.rotation<5);
  // Twelve pictures later the ball still arrives where it hits, and the debris is still two pictures behind.
  const later=applyBeats(doc,moveBeats(doc,'hit',12)),of=id=>later.cues.find(c=>c.id===id);
  near(of(ball.id).duration*30,42);near(of(debris.id).delay-later.beats.hit,2/30);
  assert.deepEqual(groupsOf(doc).map(g=>g.name),['충돌','비행']);
});
test('a layer that begins on the way or outlasts it is where the way is at that moment, and fades are keyframes',()=>{
  const plan=clone(answers.fireball),ball=plan.layers.find(l=>l.id==='ball');
  Object.assign(ball,{gap:15,frames:20,fadeIn:0,fadeOut:4});
  const built=buildPlan(checkPlan(plan).plan),cue=cueOf(built,'ball'),at=age=>trackPosition(trackOf(cue),age);
  assert.deepEqual(at(0),{x:-32,y:-16});assert.deepEqual(at(.5),{x:52,y:-10});assert.deepEqual(at(20/30),{x:52,y:-10});
  assert.deepEqual(cue.motion.map(k=>k.opacity),[1,1,1,0]);
});
test('the same material twice is another picture, and a later choice of shape does not undo other settings',()=>{
  const plan=changed((layer,all)=>{all.layers.push({...clone(layer),id:'dust-2',gap:6});});
  const built=buildPlan(checkPlan(plan).plan);
  assert.deepEqual(['dust','dust-2'].map(id=>cueOf(built,id).options.seed),[1,2]);
  const ring=changed((_,all)=>{all.layers[1].settings.push({key:'style',value:'앞쪽 절반'});});
  assert.deepEqual([cueOf(buildPlan(checkPlan(ring).plan),'ring').options].map(o=>[o.style,o.radius,o.width]),[['앞쪽 절반',126,5]]);
  // The versions and the room of a new layer are those that a person gets.
  assert.equal(cueOf(built,'ring').options.edition,createDefaultCue('part-ring','a').options.edition);
  assert.equal(cueOf(built,'rocks').options.margin,createDefaultCue('kit-rock-hewn','a').options.margin);
});

test('what the Studio does not know is refused with a reason, never guessed at',()=>{
  refused(changed(l=>{l.material='kit-dragon';}),/「kit-dragon」 재료는 없습니다/);
  refused(changed(l=>{l.material='pixelfx-fireball';}),/재료는 없습니다/);
  refused(changed(l=>{l.material='constructor';}),/재료는 없습니다/);
  refused(changed(l=>{l.motion='fly.away';}),/「fly\.away」 움직임이 없습니다/);
  refused(changed((_,plan)=>{plan.layers[1].motion='fly.away';}),/「fly\.away」 움직임이 없습니다/);
  refused(changed(l=>{l.settings=Array(15).fill({key:'size',value:1});}),/설정\(settings\)은 14개/);
  for(const key of ['fadeIn','fadeOut'])refused(changed(l=>{l[key]=61;}),/60/);
  refused(changed(l=>{l.source='fetch(1)';}),/모르는 항목이 있습니다\. 「source」/);
  refused(changed((_,plan)=>{plan.script='alert(1)';}),/조립안에 모르는 항목/);
  refused(changed(l=>{delete l.settings;}),/빠진 항목이 있습니다\. settings/);
  refused(changed(l=>{l.settings=[{key:'studioScale',value:40}];}),/0\.5부터 2까지입니다\. 받은 값 40/);
  refused(changed(l=>{l.settings=[{key:'tint',value:'rainbow'}];}),/fire, blue, violet, green 가운데 하나/);
  refused(changed(l=>{l.settings=[{key:'__proto__',value:1}];}),/설정이 없습니다/);
  refused(changed(l=>{l.settings=[{key:'size',value:'1; rm'}];}),/숫자여야 합니다/);
  refused(changed(l=>{l.settings=[{key:'size',value:1},{key:'size',value:1.2}];}),/두 번 있습니다/);
  refused(changed((_,plan)=>{plan.layers[1].settings=[{key:'color',value:'url(http://x)'}];}),/#rrggbb/);
  for(const bad of [null,[],7,'x',{}])assert.ok(checkPlan(bad).problems.length);
});
test('layers, moments and places stay within what a work can hold',()=>{
  refused(changed((l,plan)=>{plan.layers=Array.from({length:13},(_,i)=>({...clone(l),id:'l'+i}));}),/12개까지입니다\. 받은 수 13/);
  refused(changed((_,plan)=>{plan.layers=[];}),/하나도 없습니다/);
  refused(changed((_,plan)=>{plan.hit.frame=300;}),/0부터 90까지/);
  refused(changed((_,plan)=>{plan.launch.frame=20;}),/충돌\(6장\)은 발사\(20장\)보다 앞설 수 없습니다/);
  refused(changed(l=>{l.gap=88;}),/시작이 94장이 됩니다/);
  refused(changed(l=>{l.gap=-9;}),/시작이 -3장이 됩니다/);
  refused(changed(l=>{l.x=128;l.y=100;}),/자리가 가로 128, 세로 146/);
  refused(changed(l=>{l.gap=Infinity;}),/숫자여야/);
  refused(changed(l=>{l.gap=NaN;}),/숫자여야/);
  refused(changed((l,plan)=>{l.when='flight';plan.launch.frame=6;}),/비행에 맞출 수 없습니다/);
  refused(changed(l=>{l.place='path';}),/비행\(flight\) 레이어에서만/);
  refused(changed((l,plan)=>{l.id=plan.layers[0].id;}),/같은 id가 두 번/);
  refused(changed(l=>{l.id='Bad Id';}),/id는 영문 소문자/);
});
test('a layer follows one that is there, never itself, never in a circle and never through a third',()=>{
  const follow=(...pairs)=>changed((_,plan)=>{for(const [from,to] of pairs)plan.layers.find(l=>l.id===from).follow=to;});
  refused(follow(['dust','ghost']),/따라갈 레이어 「ghost」가 없습니다/);
  refused(follow(['dust','dust']),/자기 자신을/);
  refused(follow(['dust','rocks'],['rocks','dust']),/서로를 따라갑니다/);
  refused(follow(['dust','rocks'],['rocks','stones']),/이미 다른 레이어를 따라갑니다/);
  refused(follow(['dust','rocks'],['rocks','stones'],['stones','dust']),/따라갑니다/);
  assert.equal(checkPlan(follow(['dust','rocks'],['stones','rocks'])).problems.length,0);
});
test('only what can mean one thing is adjusted, and every adjustment is told',()=>{
  const {plan,notes}=checkPlan(changed((l,all)=>{
    Object.assign(l,{frames:200,fadeOut:10,settings:[{key:'studioScale',value:'1.22'},{key:'tint',value:'푸른 불'},{key:'warm',value:.5}]});
    Object.assign(all.layers[1],{fadeIn:20,fadeOut:20});all.layers[0].gap=.2;
  })),dust=plan.layers[2];
  assert.equal(dust.frames,74);assert.deepEqual(dust.settings,{studioScale:1.2,tint:'blue',warm:.5});
  assert.deepEqual([plan.layers[1].fadeIn,plan.layers[1].fadeOut],[6,6]);assert.equal(plan.layers[0].gap,0);
  assert.equal(notes.length,2);assert.match(notes.join('\n'),/길이 12장에 맞췄습니다[\s\S]*길이를 74장으로 맞췄습니다/);
  const unused=checkPlan(changed((_,all)=>{all.layers[3].settings.push({key:'size',value:1.4});}));
  assert.match(unused.notes.join(),/이 움직임에서 쓰지 않아 뺐습니다/);assert.equal('size' in unused.plan.layers[3].settings,false);
});
test('an answer is read as data: a fence is taken off, and anything else but a plan is refused',()=>{
  assert.equal(readPlan('```json\n'+JSON.stringify(answers.heal)+'\n```').title,answers.heal.title);
  for(const [text,pattern] of [['',/빈 응답/],['네! 만들어 드릴게요',/조립안 형식/],['[1]',/조립안 형식/],['null',/조립안 형식/],['x'.repeat(PLAN_LIMITS.characters+1),/너무 깁니다/]])
    assert.match(checkAnswer(text).problems.join(),pattern);
  assert.ok(checkAnswer('{"__proto__":{"x":1},"title":"a"}').problems.length);
  // What a model wrote is shown on one line, short and without signs that turn the text round.
  const {plan}=checkPlan(changed((l,all)=>{all.title='  불\u202e\n덩이 '+'가'.repeat(80);l.role='';}));
  assert.equal(plan.title.length,PLAN_LIMITS.title);assert.ok(plan.title.startsWith('불 덩이'));assert.equal(plan.layers[2].role,'알갱이 연기');
  assert.throws(()=>buildPlan(answers.slam),/검사를 마친 조립안만/);
});

test('a draft beside a work leaves every layer of it as it was',()=>{
  const draft=buildPlan(checkPlan(answers.fireball).plan).document,work=addEffect(createLayerDocument(),'part-ring','impact').document,before=clone(work);
  const free=mergeDraft(work,draft);
  assert.deepEqual(work,before);assert.deepEqual(free.document.cues[0],before.cues[0]);
  assert.equal(free.document.name,work.name);assert.equal(free.document.id,work.id);
  assert.deepEqual(free.document.beats,draft.beats);assert.equal(free.ids.length,10);assert.equal(free.note,'');
  const ids=new Set(free.document.cues.map(c=>c.id));
  assert.equal(ids.size,11);assert.ok(free.document.cues.filter(c=>c.follow).every(c=>free.ids.includes(c.follow)));
  // A work with moments of its own keeps them. The new layers keep their times and are not linked.
  const own=clone(free.document);own.cues=own.cues.slice(0,3);own.beats={launch:0,hit:.5};for(const c of own.cues)delete c.follow;
  const held=mergeDraft(own,draft);
  assert.deepEqual(held.document.beats,own.beats);assert.match(held.note,/10줄의 기준 연결은 풀었습니다/);
  assert.deepEqual(held.document.cues.slice(3).map(c=>c.delay),draft.cues.map(c=>c.delay));
  assert.ok(held.document.cues.slice(3).some(c=>c.follow));
  assert.throws(()=>mergeDraft(free.document,draft),/21개가 되어 16개를 넘습니다/);
  assert.throws(()=>mergeDraft({...work,scene:undefined},draft),/VFX 제작 작업에만/);
});
test('every material can be built in each of its movements',()=>{
  for(const m of planMaterials)for(const motion of m.motions){
    const layer={...clone(answers.slam.layers[2]),material:m.id,motion:motion.id,settings:[]},{plan,problems}=checkPlan({...clone(answers.slam),layers:[layer]});
    assert.deepEqual(problems,[],m.id+' '+motion.id);buildPlan(plan);
  }
  assert.equal(planMaterial('toString'),undefined);
});
