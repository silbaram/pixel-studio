import {scenarioPreviewSize} from './preview-size.js';
import {addFootAnchor} from '../foot-anchor.js';
import {canAnchorToFeet} from '../../src/core/layer-playback.js';
import {createSkillRecipe} from '../../src/effects/skill-recipes.js';
import {createEnhancedFireballRecipe} from '../../src/effects/enhanced-fireball.js';
import {createAssembledFireballRecipe} from '../../src/effects/assembled-fireball.js';
import {validateSkillRecipe,parseSkillRecipe,serializeSkillRecipe,validateScenario,RECIPE_LIMIT,RECIPE_SCHEMA_V2} from '../../src/core/skill-recipe.js';
import {validateProject} from '../../src/core/runtime.js';
import {createRenderClient} from '../../src/core/worker-client.js';
import {downloadBlob,jsonBlob} from '../export/download.js';
import {createDocumentAutosave} from '../document-autosave.js';
import {bindParticleRoom,lossesOf} from '../particles/particle-room.js';
import {recipeWarning} from '../particles/room-words.js';
import {recipeSources} from '../../src/core/stage-room.js';
const $=s=>document.querySelector(s),clone=x=>structuredClone(x),KEY='pixel-vfx-studio.recipe.v1',PROJECT_KEY='pixel-vfx-studio.project.v1';
let recipe=createSkillRecipe(),scenarioId=recipe.scenarios[0].id,time=0,playing=false,revision=0,pending=false,needsRender=true,last=0,timer,busy=false,lastState=null,lastStats=null;
const renderer=createRenderClient(),canvas=$('#recipe-canvas'),context=canvas.getContext('2d');
const autosave=createDocumentAutosave(KEY,$('#save-status'),$('#autosave-copies'));
let unacceptedSave=false;
// What the sources that are played lose, above everything that saves them.
const showRoom=bindParticleRoom($('#recipe-room'),{words:recipeWarning});
async function tellLoss(items,saved){const losses=await lossesOf(items);if(losses.length)notice(saved+' '+losses.join('\n'));}
const attachmentNames = {follow:'따라가기', snapshot:'사건 위치', detached:'분리'};
const routes=[['body','shot',null,'본체','발사'],['trail','move',null,'잔상','이동'],['contact','contact',null,'접촉','발사체 유지'],['end-expired','end','expired','정상 만료','발사체 종료'],['end-broken','end','broken','파괴','발사체 종료'],['end-cancelled','end','cancelled','취소','발사체 종료'],['end-completed','end','completed','완료','발사체 종료'],['end-hit','end','hit','명중','발사체 종료']];
const scenario=()=>recipe.scenarios.find(s=>s.id===scenarioId);
function notice(message){clearTimeout(timer);$('#notice').textContent=message;$('#notice').hidden=false;timer=setTimeout(()=>$('#notice').hidden=true,6000);}
function saveLocal(){
  try{
    if(unacceptedSave){autosave.preserveOriginal();unacceptedSave=false;}
    autosave.save(serializeSkillRecipe(recipe));
  }catch(error){$('#save-status').textContent='자동 저장 실패';notice(error.message);}
}
function invalidatePreview(){
  revision++;
  needsRender=true;
  lastState=null;
  lastStats=null;
}
function changed(){invalidatePreview();saveLocal();}
function setTime(value){const s=scenario();time=Math.max(0,Math.min(s?.duration??0,value));invalidatePreview();updateTransport();}
function updateTransport(){$('#scenario-play').textContent=playing?'Ⅱ 일시 정지':'▶ 재생';$('#scenario-seek').max=scenario()?.duration??1;$('#scenario-seek').value=time;$('#scenario-time').textContent=`${time.toFixed(2)} / ${(scenario()?.duration??0).toFixed(2)} s`;}
function confirmTrust(title,message,sources=''){if(busy)return Promise.resolve(false);busy=true;$('#trust-title').textContent=title;$('#trust-message').textContent=message;$('#trust-source').textContent=sources;const dialog=$('#trust-dialog');dialog.showModal();return new Promise(resolve=>{const done=value=>{dialog.close();busy=false;$('#trust-ok').onclick=null;$('#trust-cancel').onclick=null;dialog.oncancel=null;resolve(value);};$('#trust-ok').onclick=()=>done(true);$('#trust-cancel').onclick=()=>done(false);dialog.oncancel=e=>{e.preventDefault();done(false);};});}
function sourceOption(a){const option=new Option(a.project.name,a.id);option.className='user-label';return option;}
function inspect(){const asset=recipe.assets.find(a=>a.id===$('#source-inspect').value);$('#source-code').textContent=asset?.project.source??'확인할 원본을 선택하세요.';}
function drawSources(){const selected=$('#source-inspect').value;$('#source-inspect').replaceChildren(...recipe.assets.map(sourceOption));if(recipe.assets.some(a=>a.id===selected))$('#source-inspect').value=selected;inspect();$('#source-list').replaceChildren(...recipe.assets.map(a=>{const node=document.createElement('div');node.className='source';const title=document.createElement('strong');title.textContent=a.project.name;const detail=document.createElement('small');detail.textContent=`${a.project.width}×${a.project.height} · ${a.project.duration}s · ${a.project.loop?'반복':'한 번 재생'}`;const view=document.createElement('button');view.textContent='원본 확인';view.onclick=()=>{$('#source-inspect').value=a.id;$('#source-inspect').closest('details').open=true;inspect();};node.append(title,detail,view);return node;}));}
// Change one cue by identity; never replace an entire event route.
function editBindings(edit){try{const next=clone(recipe);next.schema=RECIPE_SCHEMA_V2;edit(next);validateSkillRecipe(next);recipe=next;changed();drawBindings();}catch(error){notice(error.message);drawBindings();}}
function cueId(base){let id=base,n=2;while(recipe.bindings.some(b=>b.id===id))id=base.slice(0,54)+'-'+n++;return id;}
function drawBindings(){
  showRoom(recipeSources(recipe));
  $('#binding-list').replaceChildren(...routes.map(([id,trigger,reason,title,caption])=>{
    const section=document.createElement('section');section.className='binding-route';section.dataset.route=id;
    const heading=document.createElement('div');heading.className='section-head';
    const label=document.createElement('strong');label.textContent=title+' · '+caption;
    const bindings=recipe.bindings.filter(b=>b.trigger===trigger&&(trigger!=='end'||b.reason===reason));
    const add=document.createElement('button');add.textContent='＋ 효과 추가';add.setAttribute('aria-label',title+' 효과 추가');add.disabled=!recipe.assets.length||recipe.bindings.length>=32;
    add.onclick=()=>editBindings(next=>next.bindings.push({id:cueId(id),trigger,...(reason?{reason}:{}),assetId:recipe.assets[0].id,attachment:trigger==='shot'?'follow':trigger==='move'?'detached':'snapshot',duration:recipe.assets[0].project.duration,...(trigger==='move'?{trailLength:84}:{}),delay:0}));
    heading.append(label,add);section.append(heading);
    // A blank slot retains the familiar source selector for unused routes.
    for(const [index,existing] of (bindings.length?bindings:[null]).entries()){
      const row=document.createElement('div');row.className='binding';row.dataset.route=id;if(existing)row.dataset.bindingId=existing.id;
      const accessible=title+(index?' '+(index+1):'');
      const asset=document.createElement('select');asset.setAttribute('aria-label',accessible+' 원본');asset.append(new Option('연결 없음',''),...recipe.assets.map(sourceOption));asset.value=existing?.assetId??'';
      const attachment=document.createElement('select');attachment.setAttribute('aria-label',accessible+' 부착 방식');for(const kind of trigger==='move'?['detached']:trigger==='end'?['snapshot','detached']:['follow','snapshot','detached'])attachment.add(new Option(attachmentNames[kind],kind));attachment.value=existing?.attachment??(trigger==='shot'?'follow':trigger==='move'?'detached':'snapshot');
      const controls={};
      function number(key,text,value,min,max,step='.05'){const label=document.createElement('label');label.textContent=text;const input=document.createElement('input');input.type='number';input.min=String(min);input.max=String(max);input.step=step;input.value=value;input.setAttribute('aria-label',accessible+' '+text);label.append(input);controls[key]=input;return label;}
      const duration=number('duration','수명 (초)',existing?.duration??.6,.001,120);
      row.append(asset,attachment,duration);
      if(trigger==='move')row.append(number('trailLength','원본 잔상 길이 (px)',existing?.trailLength??84,1,512,'1'));
      row.append(number('delay','지연 (초)',existing?.delay??0,0,30),number('offsetX','가로 이동 (px)',existing?.offsetX??0,-512,512,'1'),number('offsetY','세로 이동 (px)',existing?.offsetY??0,-512,512,'1'));
      const phaseLabel=document.createElement('label');phaseLabel.textContent='단계 이름';const phase=document.createElement('input');phase.type='text';phase.maxLength=80;phase.value=existing?.phase??'';phase.setAttribute('aria-label',accessible+' 단계 이름');phaseLabel.append(phase);row.append(phaseLabel);
      const stopLabel=document.createElement('label');stopLabel.className='stop-on-end';const stop=document.createElement('input');stop.type='checkbox';stop.checked=existing?.stopOnEnd??false;stop.disabled=attachment.value==='follow';stop.setAttribute('aria-label',accessible+' 발사체와 함께 종료');stopLabel.append(stop,document.createTextNode('발사체와 함께 종료'));row.append(stopLabel);
      if(existing)addFootAnchor(row,null,existing,fn=>editBindings(next=>fn(next.bindings.find(b=>b.id===existing.id))));
      const commit=()=>editBindings(next=>{
        const at=existing?next.bindings.findIndex(b=>b.id===existing.id):-1;
        if(!asset.value){if(at>=0)next.bindings.splice(at,1);return;}
        const cue={...(existing??{}),id:existing?.id??cueId(id),trigger,...(reason?{reason}:{}),assetId:asset.value,attachment:attachment.value,phase:phase.value,stopOnEnd:stop.checked};
        for(const [key,input] of Object.entries(controls))cue[key]=Number(input.value);
        if(!canAnchorToFeet(cue))delete cue.anchorToFeet;
        if(at>=0)next.bindings[at]=cue;else next.bindings.push(cue);
      });
      asset.onchange=()=>{if(asset.value&&!existing)controls.duration.value=recipe.assets.find(a=>a.id===asset.value).project.duration;commit();};attachment.onchange=commit;phase.onchange=commit;stop.onchange=commit;for(const input of Object.values(controls))input.onchange=commit;
      if(existing){const actions=document.createElement('div');actions.className='cue-actions';const duplicate=document.createElement('button');duplicate.textContent='복제';duplicate.setAttribute('aria-label',accessible+' 복제');duplicate.disabled=recipe.bindings.length>=32;duplicate.onclick=()=>editBindings(next=>{const at=next.bindings.findIndex(b=>b.id===existing.id);next.bindings.splice(at+1,0,{...clone(existing),id:cueId(existing.id)});});const remove=document.createElement('button');remove.textContent='삭제';remove.setAttribute('aria-label',accessible+' 삭제');remove.onclick=()=>editBindings(next=>{next.bindings=next.bindings.filter(b=>b.id!==existing.id);});const identity=document.createElement('small');identity.textContent=existing.id;actions.append(identity,duplicate,remove);row.append(actions);}
      section.append(row);
    }
    return section;
  }));
}
function drawScenario(){
 const s=scenario(),{width,height}=scenarioPreviewSize(s,recipe.preview);
 if(canvas.width!==width)canvas.width=width;
 if(canvas.height!==height)canvas.height=height;
 $('#scenario-select').replaceChildren(...recipe.scenarios.map(s=>new Option(s.name,s.id)));$('#scenario-select').value=scenarioId;$('#scenario-json').value=s?JSON.stringify(s,null,2):'';$('#scenario-events').replaceChildren(...(s?.events??[]).map(entry=>{const row=document.createElement('div');row.className='event '+entry.event.type;row.dataset.at=entry.at;const at=document.createElement('span');at.textContent=entry.at.toFixed(2)+' s';const text=document.createElement('span');text.textContent=entry.event.type+(entry.event.reason?' · '+entry.event.reason:'');row.append(at,text);return row;}));updateTransport();}
function drawAll(){$('#recipe-name').value=recipe.name;drawSources();drawBindings();drawScenario();needsRender=true;}
function acceptRecipe(candidate,{persist=true}={}){validateSkillRecipe(candidate);renderer.cancel();invalidatePreview();recipe=clone(candidate);scenarioId=recipe.scenarios[0]?.id;playing=false;time=0;drawAll();if(persist)saveLocal();}
async function importSource(candidate){validateProject(candidate);const next=clone(recipe);let id=candidate.id,n=1;while(next.assets.some(a=>a.id===id))id=candidate.id.slice(0,56)+'-'+n++;next.assets.push({id,project:clone(candidate)});validateSkillRecipe(next);recipe=next;changed();drawSources();drawBindings();notice('원본을 추가했습니다. 원하는 사건에서 원본을 선택해 연결하세요.');}
async function render(){if(pending||!needsRender)return;const s=scenario();if(!s){context.clearRect(0,0,canvas.width,canvas.height);$('#scene-error').hidden=true;$('#scene-stats').textContent='레시피에 시나리오를 추가하면 미리보기를 재생할 수 있습니다.';needsRender=false;return;}pending=true;needsRender=false;const epoch=revision;try{const result=await renderer.renderScenario(recipe,s.id,time,{width:canvas.width,height:canvas.height,pass:$('#render-pass').value,background:$('#render-bg').value});if(epoch!==revision)return;context.putImageData(new ImageData(result.rgba,result.width,result.height),0,0);const state=result.state;lastState=state;lastStats=result.stats;$('#scene-error').hidden=true;$('#scene-stats').textContent=`본체 ${state.bodies.length} · 잔상 ${state.trails.length} · 사건 효과 ${state.impacts.length} · 발사체 ${state.projectiles.length} · 거부된 사건 ${state.rejected.length}`;for(const row of $('#scenario-events').children)row.classList.toggle('fired',Number(row.dataset.at)<=state.time+1e-9);}catch(error){if(epoch===revision){playing=false;needsRender=false;updateTransport();$('#scene-error').textContent='렌더링 중단 · '+error.message;$('#scene-error').hidden=false;}}finally{pending=false;}}
function tick(now){const dt=last?Math.min((now-last)/1000,.1):0;last=now;if(playing&&scenario()){time=Math.min(scenario().duration,time+dt);needsRender=true;if(time>=scenario().duration)playing=false;updateTransport();}render();requestAnimationFrame(tick);}
$('#source-inspect').onchange=inspect;$('#source-download').onclick=()=>{const a=recipe.assets.find(a=>a.id===$('#source-inspect').value);if(!a)return;downloadBlob(jsonBlob(a.project),a.project.id+'.vfx.json');tellLoss(recipeSources({assets:[a],bindings:[{assetId:a.id}]}),'원본을 저장했습니다.');};
$('#recipe-name').onchange=()=>{try{const next=clone(recipe);next.name=$('#recipe-name').value;validateSkillRecipe(next);recipe=next;changed();}catch(e){notice(e.message);$('#recipe-name').value=recipe.name;}};
$('#recipe-save').onclick=()=>{try{downloadBlob(new Blob([serializeSkillRecipe(recipe)],{type:'application/json'}),recipe.id+'.skill.json');const saved='레시피와 시나리오, 연결된 원본을 저장했습니다.';notice(saved);tellLoss(recipeSources(recipe),saved);}catch(e){notice(e.message);}};
$('#recipe-open').onclick=()=>$('#recipe-file').click();$('#recipe-file').onchange=async()=>{try{const file=$('#recipe-file').files[0];if(!file)return;if(file.size>RECIPE_LIMIT)throw new Error('레시피 파일이 4 MiB를 넘습니다.');const candidate=parseSkillRecipe(await file.text());const epoch=revision;if(await confirmTrust('스킬 레시피를 열까요?','현재 레시피를 교체합니다. 원본에는 실행할 JavaScript가 포함됩니다. 워커에 시간 제한은 있지만 보안 격리 환경은 아니므로 신뢰하는 코드만 여세요.',candidate.assets.map(a=>a.project.name+'\n'+a.project.source).join('\n\n'))){if(epoch!==revision)throw new Error('작업이 바뀌었습니다. 레시피를 다시 여세요.');await acceptRecipe(candidate);}}catch(e){notice(e.message);}finally{$('#recipe-file').value='';}};
$('#source-import').onclick=()=>$('#source-file').click();$('#source-file').onchange=async()=>{try{const file=$('#source-file').files[0];if(!file)return;if(file.size>1024*1024)throw new Error('원본 프로젝트가 1 MiB를 넘습니다.');const candidate=JSON.parse(await file.text());validateProject(candidate);const epoch=revision;if(await confirmTrust('효과 원본을 가져올까요?','원본 코드는 연결 후 Worker에서 실행됩니다. 작성자와 코드를 신뢰하는 경우에만 계속하세요.',candidate.source)){if(epoch!==revision)throw new Error('작업이 바뀌었습니다. 원본을 다시 가져오세요.');await importSource(candidate);}}catch(e){notice(e.message);}finally{$('#source-file').value='';}};
$('#source-current').onclick=async()=>{try{const fromEditor=new URLSearchParams(window.location?.search).get('from')==='effect';
 const raw=fromEditor?window.sessionStorage.getItem(PROJECT_KEY+'.recipe'):localStorage.getItem(PROJECT_KEY);if(!raw)throw new Error('고급 효과 편집기에서 원본을 작성한 뒤 ‘스킬 레시피’를 눌러 가져오세요.');const p=JSON.parse(raw);validateProject(p);if(await confirmTrust('마지막으로 적용한 원본을 가져올까요?','고급 효과 편집기에서 마지막으로 적용한 코드를 가져옵니다. 수정본을 보내려면 해당 편집기에서 ‘코드 적용’을 누르세요.',p.source))await importSource(p);}catch(e){notice(e.message);}};
$('#recipe-example').onchange=async()=>{const value=$('#recipe-example').value;$('#recipe-example').value='';if(!value)return;if(await confirmTrust('예제 레시피를 불러올까요?','현재 레시피가 예제로 바뀝니다. 작업을 보관하려면 취소한 뒤 ‘레시피 저장’을 누르세요.'))await acceptRecipe(value==='fireball-enhanced'?createEnhancedFireballRecipe():value==='fireball-assembled'?createAssembledFireballRecipe():createSkillRecipe(value));};
$('#scenario-select').onchange=()=>{playing=false;scenarioId=$('#scenario-select').value;setTime(0);drawScenario();};$('#scenario-apply').onclick=()=>{try{const candidate=validateScenario(JSON.parse($('#scenario-json').value));const next=clone(recipe),index=next.scenarios.findIndex(s=>s.id===scenarioId);if(index<0)next.scenarios.push(candidate);else next.scenarios[index]=candidate;validateSkillRecipe(next);recipe=next;scenarioId=candidate.id;playing=false;time=0;changed();drawScenario();notice('시나리오를 미리보기에 적용했습니다.');}catch(e){notice(e.message);}};
$('#scenario-play').onclick=()=>{if(!scenario())return;if(time>=scenario().duration)setTime(0);playing=!playing;needsRender=true;updateTransport();};$('#scenario-restart').onclick=()=>{playing=false;setTime(0);};$('#scenario-step').onclick=()=>{playing=false;setTime(time+1/30);};$('#scenario-seek').oninput=()=>{playing=false;setTime(Number($('#scenario-seek').value));};for(const id of ['#render-pass','#render-bg'])$(id).onchange=invalidatePreview;
window.addEventListener('pagehide',e=>e.persisted?renderer.cancel():renderer.dispose());
Object.defineProperty(window,'vfxRecipe',{value:Object.freeze({get recipe(){return clone(recipe);},get state(){return clone(lastState);},get stats(){return clone(lastStats);},get time(){return time;},get playing(){return playing;}})});
drawAll();requestAnimationFrame(tick);
try{
  const epoch=revision;
  let raw;
  await autosave.restore(text=>{raw=text;unacceptedSave=true;});
  if(raw!==undefined && epoch===revision){
    const saved=parseSkillRecipe(raw);
    const trusted=await confirmTrust('저장된 스킬 레시피를 복원할까요?','저장된 레시피의 JavaScript 원본을 신뢰할 때만 복원하세요.',saved.assets.map(a=>a.project.source).join('\n\n'));
    if(epoch===revision){
      if(trusted){acceptRecipe(saved,{persist:false});unacceptedSave=false;}
      else $('#save-status').textContent='저장된 레시피를 보관했습니다.';
    }
  }
}catch(e){notice('복원에 실패했습니다. '+e.message);}
