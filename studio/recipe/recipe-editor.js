import {createSkillRecipe} from '../../src/effects/skill-recipes.js';
import {createEnhancedFireballRecipe} from '../../src/effects/enhanced-fireball.js';
import {createAssembledFireballRecipe} from '../../src/effects/assembled-fireball.js';
import {validateSkillRecipe,parseSkillRecipe,serializeSkillRecipe,validateScenario,RECIPE_LIMIT,RECIPE_SCHEMA_V2} from '../../src/core/skill-recipe.js';
import {validateProject} from '../../src/core/runtime.js';
import {createRenderClient} from '../../src/core/worker-client.js';
import {downloadBlob,jsonBlob} from '../export/download.js';
import {createDocumentAutosave} from '../document-autosave.js';
const $=s=>document.querySelector(s),clone=x=>structuredClone(x),KEY='pixel-vfx-studio.recipe.v1',PROJECT_KEY='pixel-vfx-studio.project.v1';
let recipe=createSkillRecipe(),scenarioId=recipe.scenarios[0].id,time=0,playing=false,revision=0,pending=false,needsRender=true,last=0,timer,busy=false,lastState=null,lastStats=null;
const renderer=createRenderClient(),canvas=$('#recipe-canvas'),context=canvas.getContext('2d');
const autosave=createDocumentAutosave(KEY,$('#save-status'),$('#autosave-copies'));
let unacceptedSave=false;
const routes=[['body','shot',null,'Body','소유자 clock'],['trail','move',null,'Trail','이동 선분'],['contact','contact',null,'Contact','비종료 접촉'],['end-expired','end','expired','End · expired','정상 만료'],['end-broken','end','broken','End · broken','파괴'],['end-cancelled','end','cancelled','End · cancelled','취소'],['end-completed','end','completed','End · completed','완료'],['end-hit','end','hit','End · hit','명중 후 종료']];
const scenario=()=>recipe.scenarios.find(s=>s.id===scenarioId);
function notice(message){clearTimeout(timer);$('#notice').textContent=message;$('#notice').hidden=false;timer=setTimeout(()=>$('#notice').hidden=true,6000);}
function saveLocal(){
  try{
    if(unacceptedSave){autosave.preserveOriginal();unacceptedSave=false;}
    autosave.save(serializeSkillRecipe(recipe));
  }catch(error){$('#save-status').textContent='Autosave unavailable';notice(error.message);}
}
function invalidatePreview(){
  revision++;
  needsRender=true;
  lastState=null;
  lastStats=null;
}
function changed(){invalidatePreview();saveLocal();}
function setTime(value){const s=scenario();time=Math.max(0,Math.min(s?.duration??0,value));invalidatePreview();updateTransport();}
function updateTransport(){$('#scenario-play').textContent=playing?'Ⅱ Pause':'▶ Play';$('#scenario-seek').max=scenario()?.duration??1;$('#scenario-seek').value=time;$('#scenario-time').textContent=`${time.toFixed(2)} / ${(scenario()?.duration??0).toFixed(2)} s`;}
function confirmTrust(title,message,sources=''){if(busy)return Promise.resolve(false);busy=true;$('#trust-title').textContent=title;$('#trust-message').textContent=message;$('#trust-source').textContent=sources;const dialog=$('#trust-dialog');dialog.showModal();return new Promise(resolve=>{const done=value=>{dialog.close();busy=false;$('#trust-ok').onclick=null;$('#trust-cancel').onclick=null;dialog.oncancel=null;resolve(value);};$('#trust-ok').onclick=()=>done(true);$('#trust-cancel').onclick=()=>done(false);dialog.oncancel=e=>{e.preventDefault();done(false);};});}
function inspect(){const asset=recipe.assets.find(a=>a.id===$('#source-inspect').value);$('#source-code').textContent=asset?.project.source??'No source selected';}
function drawSources(){const selected=$('#source-inspect').value;$('#source-inspect').replaceChildren(...recipe.assets.map(a=>new Option(a.project.name,a.id)));if(recipe.assets.some(a=>a.id===selected))$('#source-inspect').value=selected;inspect();$('#source-list').replaceChildren(...recipe.assets.map(a=>{const node=document.createElement('div');node.className='source';const title=document.createElement('strong');title.textContent=a.project.name;const detail=document.createElement('small');detail.textContent=`${a.project.width}×${a.project.height} · ${a.project.duration}s · ${a.project.loop?'loop':'one-shot'}`;const view=document.createElement('button');view.textContent='Inspect source';view.onclick=()=>{$('#source-inspect').value=a.id;$('#source-inspect').closest('details').open=true;inspect();};node.append(title,detail,view);return node;}));}
// Change one cue by identity; never replace an entire event route.
function editBindings(edit){try{const next=clone(recipe);next.schema=RECIPE_SCHEMA_V2;edit(next);validateSkillRecipe(next);recipe=next;changed();drawBindings();}catch(error){notice(error.message);drawBindings();}}
function cueId(base){let id=base,n=2;while(recipe.bindings.some(b=>b.id===id))id=base.slice(0,54)+'-'+n++;return id;}
function drawBindings(){
  $('#binding-list').replaceChildren(...routes.map(([id,trigger,reason,title,caption])=>{
    const section=document.createElement('section');section.className='binding-route';section.dataset.route=id;
    const heading=document.createElement('div');heading.className='section-head';
    const label=document.createElement('strong');label.textContent=title+' · '+caption;
    const bindings=recipe.bindings.filter(b=>b.trigger===trigger&&(trigger!=='end'||b.reason===reason));
    const add=document.createElement('button');add.textContent='＋ Add effect';add.setAttribute('aria-label',title+' add effect');add.disabled=!recipe.assets.length||recipe.bindings.length>=32;
    add.onclick=()=>editBindings(next=>next.bindings.push({id:cueId(id),trigger,...(reason?{reason}:{}),assetId:recipe.assets[0].id,attachment:trigger==='shot'?'follow':trigger==='move'?'detached':'snapshot',duration:recipe.assets[0].project.duration,...(trigger==='move'?{trailLength:84}:{}),delay:0}));
    heading.append(label,add);section.append(heading);
    // A blank slot retains the familiar source selector for unused routes.
    for(const [index,existing] of (bindings.length?bindings:[null]).entries()){
      const row=document.createElement('div');row.className='binding';row.dataset.route=id;if(existing)row.dataset.bindingId=existing.id;
      const accessible=title+(index?' '+(index+1):'');
      const asset=document.createElement('select');asset.setAttribute('aria-label',accessible+' source');asset.append(new Option('None · 연결 없음',''),...recipe.assets.map(a=>new Option(a.project.name,a.id)));asset.value=existing?.assetId??'';
      const attachment=document.createElement('select');attachment.setAttribute('aria-label',accessible+' attachment');for(const kind of trigger==='move'?['detached']:trigger==='end'?['snapshot','detached']:['follow','snapshot','detached'])attachment.add(new Option(kind,kind));attachment.value=existing?.attachment??(trigger==='shot'?'follow':trigger==='move'?'detached':'snapshot');
      const controls={};
      function number(key,text,value,min,max,step='.05'){const label=document.createElement('label');label.textContent=text;const input=document.createElement('input');input.type='number';input.min=String(min);input.max=String(max);input.step=step;input.value=value;input.setAttribute('aria-label',accessible+' '+key);label.append(input);controls[key]=input;return label;}
      const duration=number('duration','Life s',existing?.duration??.6,.001,120);
      row.append(asset,attachment,duration);
      if(trigger==='move')row.append(number('trailLength','Source span px',existing?.trailLength??84,1,512,'1'));
      row.append(number('delay','Delay s',existing?.delay??0,0,30),number('offsetX','Offset X px',existing?.offsetX??0,-512,512,'1'),number('offsetY','Offset Y px',existing?.offsetY??0,-512,512,'1'));
      const phaseLabel=document.createElement('label');phaseLabel.textContent='Phase label';const phase=document.createElement('input');phase.type='text';phase.maxLength=80;phase.value=existing?.phase??'';phase.setAttribute('aria-label',accessible+' phase');phaseLabel.append(phase);row.append(phaseLabel);
      const stopLabel=document.createElement('label');stopLabel.className='stop-on-end';const stop=document.createElement('input');stop.type='checkbox';stop.checked=existing?.stopOnEnd??false;stop.disabled=attachment.value==='follow';stop.setAttribute('aria-label',accessible+' stop on end');stopLabel.append(stop,document.createTextNode('Stop on owner end'));row.append(stopLabel);
      const commit=()=>editBindings(next=>{
        const at=existing?next.bindings.findIndex(b=>b.id===existing.id):-1;
        if(!asset.value){if(at>=0)next.bindings.splice(at,1);return;}
        const cue={...(existing??{}),id:existing?.id??cueId(id),trigger,...(reason?{reason}:{}),assetId:asset.value,attachment:attachment.value,phase:phase.value,stopOnEnd:stop.checked};
        for(const [key,input] of Object.entries(controls))cue[key]=Number(input.value);
        if(at>=0)next.bindings[at]=cue;else next.bindings.push(cue);
      });
      asset.onchange=()=>{if(asset.value&&!existing)controls.duration.value=recipe.assets.find(a=>a.id===asset.value).project.duration;commit();};attachment.onchange=commit;phase.onchange=commit;stop.onchange=commit;for(const input of Object.values(controls))input.onchange=commit;
      if(existing){const actions=document.createElement('div');actions.className='cue-actions';const duplicate=document.createElement('button');duplicate.textContent='Duplicate';duplicate.setAttribute('aria-label',accessible+' duplicate');duplicate.disabled=recipe.bindings.length>=32;duplicate.onclick=()=>editBindings(next=>{const at=next.bindings.findIndex(b=>b.id===existing.id);next.bindings.splice(at+1,0,{...clone(existing),id:cueId(existing.id)});});const remove=document.createElement('button');remove.textContent='Remove';remove.setAttribute('aria-label',accessible+' remove');remove.onclick=()=>editBindings(next=>{next.bindings=next.bindings.filter(b=>b.id!==existing.id);});const identity=document.createElement('small');identity.textContent=existing.id;actions.append(identity,duplicate,remove);row.append(actions);}
      section.append(row);
    }
    return section;
  }));
}
function drawScenario(){const s=scenario();$('#scenario-select').replaceChildren(...recipe.scenarios.map(s=>new Option(s.name,s.id)));$('#scenario-select').value=scenarioId;$('#scenario-json').value=s?JSON.stringify(s,null,2):'';$('#scenario-events').replaceChildren(...(s?.events??[]).map(entry=>{const row=document.createElement('div');row.className='event '+entry.event.type;row.dataset.at=entry.at;const at=document.createElement('span');at.textContent=entry.at.toFixed(2)+' s';const text=document.createElement('span');text.textContent=entry.event.type+(entry.event.reason?' · '+entry.event.reason:'');row.append(at,text);return row;}));updateTransport();}
function drawAll(){$('#recipe-name').value=recipe.name;drawSources();drawBindings();drawScenario();needsRender=true;}
function acceptRecipe(candidate,{persist=true}={}){validateSkillRecipe(candidate);renderer.cancel();invalidatePreview();recipe=clone(candidate);scenarioId=recipe.scenarios[0]?.id;playing=false;time=0;drawAll();if(persist)saveLocal();}
async function importSource(candidate){validateProject(candidate);const next=clone(recipe);let id=candidate.id,n=1;while(next.assets.some(a=>a.id===id))id=candidate.id.slice(0,56)+'-'+n++;next.assets.push({id,project:clone(candidate)});validateSkillRecipe(next);recipe=next;changed();drawSources();drawBindings();notice('원본을 추가했습니다. 원하는 사건의 source로 연결하세요.');}
async function render(){if(pending||!needsRender)return;const s=scenario();if(!s){context.clearRect(0,0,canvas.width,canvas.height);$('#scene-error').hidden=true;$('#scene-stats').textContent='Add a Scenario in the recipe JSON to preview.';needsRender=false;return;}pending=true;needsRender=false;const epoch=revision;try{const result=await renderer.renderScenario(recipe,s.id,time,{width:400,height:216,pass:$('#render-pass').value,background:$('#render-bg').value});if(epoch!==revision)return;context.putImageData(new ImageData(result.rgba,result.width,result.height),0,0);const state=result.state;lastState=state;lastStats=result.stats;$('#scene-error').hidden=true;$('#scene-stats').textContent=`${state.bodies.length} body · ${state.trails.length} trail · ${state.impacts.length} event visual · ${state.projectiles.length} active owner · ${state.rejected.length} rejected events`;for(const row of $('#scenario-events').children)row.classList.toggle('fired',Number(row.dataset.at)<=state.time+1e-9);}catch(error){if(epoch===revision){playing=false;needsRender=false;updateTransport();$('#scene-error').textContent='Render stopped: '+error.message;$('#scene-error').hidden=false;}}finally{pending=false;}}
function tick(now){const dt=last?Math.min((now-last)/1000,.1):0;last=now;if(playing&&scenario()){time=Math.min(scenario().duration,time+dt);needsRender=true;if(time>=scenario().duration)playing=false;updateTransport();}render();requestAnimationFrame(tick);}
$('#source-inspect').onchange=inspect;$('#source-download').onclick=()=>{const a=recipe.assets.find(a=>a.id===$('#source-inspect').value);if(a)downloadBlob(jsonBlob(a.project),a.project.id+'.vfx.json');};
$('#recipe-name').onchange=()=>{try{const next=clone(recipe);next.name=$('#recipe-name').value;validateSkillRecipe(next);recipe=next;changed();}catch(e){notice(e.message);$('#recipe-name').value=recipe.name;}};
$('#recipe-save').onclick=()=>{try{downloadBlob(new Blob([serializeSkillRecipe(recipe)],{type:'application/json'}),recipe.id+'.skill.json');notice('Recipe와 Scenario, 연결된 원본 전체를 저장했습니다.');}catch(e){notice(e.message);}};
$('#recipe-open').onclick=()=>$('#recipe-file').click();$('#recipe-file').onchange=async()=>{try{const file=$('#recipe-file').files[0];if(!file)return;if(file.size>RECIPE_LIMIT)throw new Error('Recipe exceeds 4 MiB');const candidate=parseSkillRecipe(await file.text());const epoch=revision;if(await confirmTrust('Open Skill Recipe?','현재 recipe를 교체합니다. 모든 원본은 실행 가능한 JavaScript입니다. 직접 검토한 코드만 실행하세요. Worker timeout은 보안 sandbox가 아닙니다.',candidate.assets.map(a=>a.project.name+'\n'+a.project.source).join('\n\n'))){if(epoch!==revision)throw new Error('Workspace changed. Open the recipe again.');await acceptRecipe(candidate);}}catch(e){notice(e.message);}finally{$('#recipe-file').value='';}};
$('#source-import').onclick=()=>$('#source-file').click();$('#source-file').onchange=async()=>{try{const file=$('#source-file').files[0];if(!file)return;if(file.size>1024*1024)throw new Error('Effect Project exceeds 1 MiB');const candidate=JSON.parse(await file.text());validateProject(candidate);const epoch=revision;if(await confirmTrust('Import Effect Project?','원본 코드는 연결 후 Worker에서 실행됩니다. 작성자와 코드를 신뢰하는 경우에만 계속하세요.',candidate.source)){if(epoch!==revision)throw new Error('Workspace changed. Import again.');await importSource(candidate);}}catch(e){notice(e.message);}finally{$('#source-file').value='';}};
$('#source-current').onclick=async()=>{try{const fromEditor=new URLSearchParams(window.location?.search).get('from')==='effect';
 const raw=fromEditor?window.sessionStorage.getItem(PROJECT_KEY+'.recipe'):localStorage.getItem(PROJECT_KEY);if(!raw)throw new Error('Effect editor에서 원본을 먼저 저장하거나 Skill Recipe 버튼으로 이동하세요.');const p=JSON.parse(raw);validateProject(p);if(await confirmTrust('Use last applied workspace?','Effect editor에서 마지막으로 적용된 원본을 복사합니다. 아직 Apply하지 않은 편집은 포함되지 않습니다.',p.source))await importSource(p);}catch(e){notice(e.message);}};
$('#recipe-example').onchange=async()=>{const value=$('#recipe-example').value;$('#recipe-example').value='';if(!value)return;if(await confirmTrust('Load example Recipe?','현재 recipe를 교체합니다. 보관하려면 Cancel 후 Save recipe를 누르세요.'))await acceptRecipe(value==='fireball-enhanced'?createEnhancedFireballRecipe():value==='fireball-assembled'?createAssembledFireballRecipe():createSkillRecipe(value));};
$('#scenario-select').onchange=()=>{playing=false;scenarioId=$('#scenario-select').value;setTime(0);drawScenario();};$('#scenario-apply').onclick=()=>{try{const candidate=validateScenario(JSON.parse($('#scenario-json').value));const next=clone(recipe),index=next.scenarios.findIndex(s=>s.id===scenarioId);if(index<0)next.scenarios.push(candidate);else next.scenarios[index]=candidate;validateSkillRecipe(next);recipe=next;scenarioId=candidate.id;playing=false;time=0;changed();drawScenario();notice('Scenario applied. No gameplay events were sent.');}catch(e){notice(e.message);}};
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
    const trusted=await confirmTrust('Restore local Recipe?','저장된 recipe의 원본 JavaScript를 신뢰하는 경우 복원하세요.',saved.assets.map(a=>a.project.source).join('\n\n'));
    if(epoch===revision){
      if(trusted){acceptRecipe(saved,{persist:false});unacceptedSave=false;}
      else $('#save-status').textContent='저장된 레시피를 보관했습니다.';
    }
  }
}catch(e){notice('Restore failed: '+e.message);}
