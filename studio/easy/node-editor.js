import {particleCatalog,particleOptionSpecs,createParticleLabEmitter,createParticleLabPreview} from '../../src/effects/particle-lab.js';
import {uniqueEmitterId,removeEmitterFromDocument,layerStack,swapParticleLayers} from '../particles/particles-model.js';
import {createRenderClient} from '../../src/core/worker-client.js';
import {putOptions,shownOption} from '../../src/effects/weather-size.js';
import {STAGES} from '../../src/core/stage-routes.js';
import {particleKindLabels} from '../particles/particles-catalog.js';
import {bindViewAngle} from '../particles/view-angle.js';
import {bindParticleRoom} from '../particles/particle-room.js';

const $=id=>document.querySelector('#'+id);
function el(tag,text,cls){
 const node=document.createElement(tag);
 if(text!==undefined)node.textContent=text;
 if(cls)node.className=cls;
 return node;
}
const labels={auto:'자동 · 바닥은 뒤',front:'캐릭터 앞',back:'캐릭터 뒤',volume:'공간',ground:'바닥',upright:'수직면',burst:'한 번',stream:'연속',native:'원본 색상',tint:'착색'};

export function createNodeEditor(){
 const dialog=$('node-editor');
 const materials=particleCatalog.filter(p=>p.origin.type==='material');
 let playing=false,lastTick=0;
 function setPlaying(value){
  playing=value;lastTick=0;
  $('node-play').textContent=playing?'Ⅱ 일시정지':'▶ 반복 재생';
 }
 $('node-play').onclick=()=>setPlaying(!playing);
 // The name of a value stands above it and is seen while the value is changed. What a pointer still holds does not move away from under it.
 let held=false;
 const controls=$('node-controls');
 const showName=()=>{if(!held&&controls.contains(document.activeElement))document.activeElement.closest('label')?.scrollIntoView({block:'nearest'});};
 controls.addEventListener('focusin',showName);controls.addEventListener('input',showName);
 controls.addEventListener('pointerdown',()=>{held=true;});
 for(const end of ['pointerup','pointercancel'])dialog.addEventListener(end,()=>{held=false;showName();});
 // A value that is pressed in the warning is that of the layer it speaks of, and is shown where it can be changed further.
 const showRoom=bindParticleRoom($('node-room'),{brief:true,apply:(id,key,value)=>{
  if(!validControls())return;
  selected=id;change(()=>{layer().options[key]=value;});
  controls.querySelector('[data-node-option="'+key+'"]').focus();
 }});
 let session=null,selected=null,project=null,client=null,epoch=0,pending=false,dirty=false;
 const syncViewAngle=bindViewAngle($('node-angle'),$('node-angle-value'),$('node-angle-shortcuts'),degrees=>{
  if(!session?.particle || degrees===(session.draft.viewElevation??0))return;
  change(()=>{
   if(degrees===0 && session.value.viewElevation===undefined)delete session.draft.viewElevation;
   else session.draft.viewElevation=degrees;
  },false);
 });
 function layer(){return session.particle?session.draft.emitters.find(e=>e.id===selected):session.draft;}
 function status(text){$('node-status').textContent=text;}
 function validControls(){
  const invalid=$('node-controls').querySelector('[aria-invalid="true"]');
  if(!invalid)return true;
  status(invalid.dataset.error);invalid.focus();return false;
 }
 function action(label,fn,cls){
  const button=el('button',label,cls);button.type='button';
  button.onclick=()=>{if(validControls())fn();};
  return button;
 }
 function refresh(resetTime=false){
  project=session.build(session.draft);epoch++;dirty=true;
  if(session.particle)syncViewAngle(session.draft.viewElevation??0);
  showRoom(session.particle?[[session.draft,'']]:[]);
  const time=$('node-time');
  const requested=resetTime?Math.min(.3,project.duration/2):Number(time.value);
  // A non-looping effect is already gone at duration. End on the last slider tick inside its life.
  const ticksPerSecond=1/Number(time.getAttribute('step'));
  time.max=(Math.ceil(project.duration*ticksPerSecond-1e-9)-1)/ticksPerSecond;
  time.value=Math.min(requested,Number(time.max));
  $('node-clock').textContent=Number(time.value).toFixed(2)+'초';
 }
 function change(fn,redraw=true,message=''){
  const previous=structuredClone(session.draft),previousId=selected;
  try{fn();refresh();if(redraw)draw();status(message);}
  catch(error){session.draft=previous;selected=previousId;refresh();draw();status(error.message);}
 }
 function connect(id){
  selected=id;
  change(()=>{layer().enabled=true;});
 }
 function materialLabel(id){
  const preset=particleCatalog.find(p=>p.id===id);
  return preset.origin.type==='material'?particleKindLabels[preset.kind]:preset.label;
 }
 function drawNetwork(){
  const root=$('node-network');root.replaceChildren();
  const nodes=session.particle?layerStack(session.draft).map(row=>row.emitter):[session.draft];
  const last=nodes.reduce((end,n,i)=>n.enabled?i:end,-1);
  for(const [i,node] of nodes.entries()){
   const row=el('div',undefined,'node-row');row.dataset.connected=String(node.enabled);
   const label=session.particle?(node.name??materialLabel(node.preset)):session.name;
   const pick=action(label,()=>{selected=node.id;draw();},'source-node');
   pick.setAttribute('aria-pressed',String(node.id===selected));pick.dataset.nodeId=node.id;
   const port=action('●',()=>{selected=node.id;draw();$('mix-input').focus();status('합성 입력을 눌러 연결하세요.');},'node-port');
   port.setAttribute('aria-label',label+' 출력 선택');port.title='출력을 누르거나 합성 입력으로 끌어 연결';
   port.draggable=true;port.ondragstart=event=>{event.dataTransfer.setData('text/plain',node.id);event.dataTransfer.effectAllowed='link';};
   const box=el('div',undefined,'source-box');box.append(pick,port);
   const wire=el('span',undefined,'node-wire'+(node.enabled?' connected':'')+(i<last?' trunk':'')+(i>0&&i<=last?' trunk-up':''));
   row.append(box,wire);
   if(i===0){
    const mix=action('● 합성 입력',()=>connect(selected),'mix-node');mix.id='mix-input';
    mix.ondragover=event=>{event.preventDefault();event.dataTransfer.dropEffect='link';};
    mix.ondrop=event=>{event.preventDefault();const id=event.dataTransfer.getData('text/plain');if(nodes.some(n=>n.id===id)&&validControls())connect(id);};
    row.append(mix,el('span','출력','output-node'));
   }
   root.append(row);
  }
 }
 function drawTools(){
  const root=$('node-tools');root.replaceChildren();
  const item=layer();
  const disconnect=action('연결 끊기',()=>change(()=>{item.enabled=false;}));
  disconnect.disabled=!item.enabled;root.append(disconnect);
  if(!session.particle)return;
  const items=session.draft.emitters,{moves}=layerStack(session.draft).find(row=>row.emitter===item);
  for(const {label,target} of moves){
   const move=action(label,()=>change(()=>swapParticleLayers(session.draft,item.id,target)));
   move.disabled=!target;root.append(move);
  }
  const remove=action('노드 삭제',()=>change(()=>{removeEmitterFromDocument(session.draft,item.id);selected=session.draft.emitters[0].id;}));
  remove.disabled=items.length===1;root.append(remove);
  const select=el('select');select.setAttribute('aria-label','추가할 파티클 노드');
  for(const preset of materials)select.add(new Option(materialLabel(preset.id),preset.id));
  select.value='native-spark';
  const add=action('노드 추가',()=>change(()=>{
   const emitter=createParticleLabEmitter(select.value,uniqueEmitterId(session.draft));
   items.push(emitter);selected=emitter.id;
  },true,'새 레이어를 추가하고 합성 입력에 연결했습니다.'));
  add.disabled=items.length>=12;
  const pair=el('span',undefined,'node-add-tools');
  pair.append(select,add);root.append(pair);
 }
 function drawControls(){
  const root=$('node-controls');root.replaceChildren();const item=layer();
  if(session.particle&&materials.some(p=>p.id===item.preset)){
   const shape=el('label','입자 모양'),select=el('select');
   for(const preset of materials)select.add(new Option(materialLabel(preset.id),preset.id));
   select.setAttribute('aria-label','입자 모양');select.value=item.preset;
   select.onchange=()=>change(()=>{item.preset=select.value;});
   shape.append(select);root.append(shape);
  }else root.append(el('small','레이어 ID · '+item.id));
  const specs=session.particle?particleOptionSpecs:session.options;
  for(const spec of specs){
   const label=el('label',spec.label);
   const input=el(spec.type==='select'?'select':'input');input.dataset.nodeOption=spec.key;input.setAttribute('data-node-option',spec.key);
   if(spec.type==='select'){
    for(const val of spec.values)input.add(new Option(spec.labels?.[val]??labels[val]??val,val));
   }else if(spec.type==='number'){
    input.type='number';input.min=spec.min;input.max=spec.max;
    input.step=spec.integer||spec.key==='count'?'1':'any';
   }else input.type=spec.type==='boolean'?'checkbox':spec.type==='color'?'color':'text';
   const value=shownOption(item,spec.key);
   if(spec.type==='boolean')input.checked=value;else input.value=Array.isArray(value)?value.join(', '):value;
   input.onchange=()=>{
    const {options:previous,placement}=item;
    try{
     if(spec.type==='number'&&(!input.value.trim()||!input.checkValidity())){
      throw Error(spec.label+'에 '+spec.min+'~'+spec.max+' 사이의 '+(input.step==='1'?'정수':'숫자')+'를 입력하세요.');
     }
     const next=spec.type==='number'?Number(input.value):spec.type==='boolean'?input.checked:spec.type==='palette'?input.value.split(',').map(x=>x.trim()):input.value;
     item.options={...previous};putOptions(item,{[spec.key]:next});
     if(session.particle&&spec.key==='color')item.options.colorMode='tint';
     refresh();
    }catch(error){
     item.options=previous;if(placement)item.placement=placement;else delete item.placement;
     input.setAttribute('aria-invalid','true');input.dataset.error=error.message;
     status(error.message);return;
    }
    input.setAttribute('aria-invalid','false');delete input.dataset.error;
    if(session.particle&&spec.key==='color')root.querySelector('[data-node-option="colorMode"]').value='tint';
    if(session.particle&&session.draft.splitDepth&&['motionPlane','characterSide'].includes(spec.key)){
     drawNetwork();drawTools();
    }
    status(root.querySelector('[aria-invalid="true"]')?.dataset.error??'');
   };
   label.append(input);root.append(label);
  }
 }
 function draw(){drawNetwork();drawTools();drawControls();$('node-controls').scrollTop=0;}
 function close(){setPlaying(false);showRoom([]);session=null;epoch++;client?.dispose();client=null;dirty=false;dialog.close();}
 function apply(local,onlySave=false){
  if(!validControls())return;
  try{
   if(session.createStage){
    const name=$('creation-name').value.trim();
    if(!name){$('creation-name').focus();status('VFX 이름을 입력하세요.');return;}
    session.apply(session.draft,false,{name,stage:$('creation-stage').value,save:$('creation-save').checked,onlySave});
   }else if(JSON.stringify(session.draft)!==JSON.stringify(session.value))session.apply(session.draft,local);
   close();
  }catch(error){status(error.message);}
 }
 $('creation-save-only').onclick=()=>apply(false,true);
 $('node-apply').onclick=()=>apply(false);$('node-local').onclick=()=>apply(true);
 $('node-close').onclick=close;dialog.addEventListener('cancel',event=>{event.preventDefault();close();});
 $('node-time').oninput=()=>{setPlaying(false);epoch++;dirty=true;$('node-clock').textContent=Number($('node-time').value).toFixed(2)+'초';};
 return {
  open(options){
   session={...options,draft:structuredClone(options.value)};
   selected=options.particle?session.draft.emitters[0].id:session.draft.id;
   session.build=options.particle?createParticleLabPreview:options.build;
   $('node-view-angle').hidden=!options.particle;
   $('node-title').textContent=options.name+(options.inside?' · 재료 속 합성':' · 노드 편집');
   $('node-scope').textContent=options.particle?'새 레이어는 합성 입력에 자동으로 연결됩니다. 이 원본을 쓰는 구간 효과는 '+options.uses+'개입니다.':options.material?'이 재료의 옵션과 출력 연결을 조절하세요.':'완성 효과 원본의 옵션과 출력 연결을 조절하세요.';
   if(options.inside)$('node-scope').textContent+=' 레이어끼리의 시간과 위치는 화면 아래의 「노드」에서 잇습니다.';
   $('node-local').hidden=options.uses<2;$('node-apply').textContent=options.uses>1?'공유 원본에 적용':'적용';
   const creating=!!options.createStage;
   $('creation-fields').hidden=!creating;
   $('creation-save-only').hidden=!creating;
   if(creating){
    $('node-title').textContent=options.name;
    $('node-scope').textContent='입자 모양을 고르고 노드를 추가해 레이어를 쌓으세요. 보관한 VFX는 이 브라우저의 다른 조립에서도 쓸 수 있어요.';
    $('creation-name').value='';
    $('creation-stage').replaceChildren();
    for(const stage of options.stages??STAGES)$('creation-stage').add(new Option(stage.label,stage.id));
    $('creation-stage').value=options.createStage;
    $('creation-save').checked=true;
    $('node-apply').textContent='구간에 추가';
   }
   setPlaying(creating&&!matchMedia('(prefers-reduced-motion: reduce)').matches);
   refresh(true);draw();status('');dialog.showModal();
   if(creating)$('creation-name').focus();
  },
  async render(){
   if(!session||pending)return;
   if(playing){
    const now=performance.now();
    if(lastTick&&now-lastTick<1000/project.fps&&!dirty)return;
    const time=$('node-time');
    if(lastTick)time.value=(Number(time.value)+(now-lastTick)/1000)%project.duration;
    lastTick=now;
    $('node-clock').textContent=Number(time.value).toFixed(2)+'초';
    dirty=true;
   }
   if(!dirty)return;
   const version=epoch;pending=true;dirty=false;
   try{
    if(!session.particle&&!session.draft.enabled){
     const canvas=$('node-canvas');canvas.width=project.width;canvas.height=project.height;
     canvas.getContext('2d').clearRect(0,0,canvas.width,canvas.height);return;
    }
    client??=createRenderClient({timeoutMs:5000});
    const canvas=$('node-canvas'),res=await client.render(project,Number($('node-time').value),{background:'#101722'});
    if(epoch!==version)return;
    canvas.width=res.width;canvas.height=res.height;
    canvas.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(res.rgba),res.width,res.height),0,0);
   }catch(error){if(epoch===version){setPlaying(false);status(error.message);}}finally{pending=false;}
  },
  get openNow(){return !!session;},
  dispose(){client?.dispose();client=null;dirty=!!session;}
 };
}
