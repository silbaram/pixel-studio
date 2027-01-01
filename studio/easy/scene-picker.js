import {uiText} from '../i18n/labels.js';
import {compileGuidedDocument} from '../../src/core/guided-authoring.js';
import {sceneTypes,sceneType,isLayerDocument} from '../../src/core/stage-scenes.js';
import {changeScene,sceneExample,changeTiming} from './scene-model.js';
import {cueFocusTime,stageOf} from './easy-model.js';
import {createDialogPreview} from './dialog-preview.js';

const $=id=>document.querySelector('#'+id);
const symbols={projectile:'➶',burst:'✦',area:'◎',sustain:'↻'};

export function createScenePicker({accept,update,seek}){
  const dialog=$('scene-picker'),apply=$('type-apply'),status=$('type-status');
  const choices=new Map();
  const preview=createDialogPreview('type',fail);
  let session=null,currentDoc=null,jumps=[];
  function fail(error){
    apply.disabled=true;status.textContent=error.message;
    preview.reset();
  }
  function close(){
    session=null;preview.close();dialog.close();
  }
  function refresh(){
    const {doc,type,fresh,id}=session;
    for(const [value,b] of choices)b.setAttribute('aria-pressed',String(type===value));
    $('scene-example').setAttribute('aria-pressed',String(fresh));
    $('scene-keep').setAttribute('aria-pressed',String(!fresh));
    status.textContent='';
    apply.textContent=fresh?'새 예제 열기':'유형 적용';
    try{
      const next=fresh?sceneExample(type,id,{loopFlight:true}):changeScene(doc,type);
      if(fresh)next.name=uiText(next.name);
      const compiled=compileGuidedDocument(next);
      const active=next.cues.filter(c=>c.enabled);
      const preferred=active.find(c=>stageOf(c,next)==='impact')??active[0];
      const at=preferred?cueFocusTime(preferred,compiled.scenario)??0:0;
      const count=active.filter(c=>cueFocusTime(c,compiled.scenario)===null).length;
      $('type-info').textContent=fresh
        ?'「'+next.name+'」 · '+next.cues.length+'개 효과로 시작합니다. 현재 작업은 백업됩니다.'
        :'「'+next.name+'」 · '+next.cues.length+'개 효과의 모양, 시간, 배치를 유지하고 구간을 새 유형에 맞춥니다.';
      if(!active.length)status.textContent='켜진 효과가 없습니다. 적용 후 구간에 추가하세요.';
      else if(count)status.textContent=count+'개 효과는 이 유형의 사건이나 시간과 맞지 않아 보이지 않습니다.';
      preview.load(next,compiled,at);
      session.next=next;
      session.focus=preferred?.id;
      apply.disabled=!fresh&&sceneType(doc).id===type;
    }catch(error){fail(error);}
  }
  for(const spec of sceneTypes){
    const b=document.createElement('button');
    b.type='button';b.dataset.type=spec.id;b.setAttribute('aria-label',spec.label);
    const icon=document.createElement('span'),title=document.createElement('strong'),text=document.createElement('small');
    icon.textContent=symbols[spec.id];icon.setAttribute('aria-hidden','true');
    title.textContent=spec.label;text.textContent=spec.hint;
    b.append(icon,title,text);
    b.onclick=()=>{session.type=spec.id;refresh();};
    choices.set(spec.id,b);$('scene-choices').append(b);
  }
  $('scene-example').onclick=()=>{session.fresh=true;refresh();};
  $('scene-keep').onclick=()=>{session.fresh=false;refresh();};
  $('scene-close').onclick=$('type-cancel').onclick=close;
  dialog.addEventListener('cancel',e=>{e.preventDefault();close();});
  apply.onclick=()=>{
    try{if(accept(session))close();}
    catch(error){status.textContent=error.message;}
  };
  function open(doc,initial){
    session={doc,type:choices.has(initial)?initial:sceneType(doc).id,fresh:true,id:'scene-'+crypto.randomUUID()};
    preview.start();refresh();dialog.showModal();
  }

  function sync(doc,scenario){
    currentDoc=doc;
    const spec=sceneType(doc),settings=doc.scene;
    $('scene-label').textContent=spec.label;
    $('scene-summary').textContent=spec.hint;
    $('scene-origin').textContent=settings?'중심':'발사';
    $('scene-target').hidden=!!settings;
    if(isLayerDocument(doc)){
      for(const id of ['scene-duration-row','scene-interval-row','scene-jump'])$(id).hidden=true;
      $('scene-key').textContent='레이어 시작 기준 · 0초';
      return;
    }
    $('scene-duration-row').hidden=!settings;
    $('scene-interval-row').hidden=!spec.interval;
    if(settings){
      $('scene-duration-label').textContent=spec.control;
      const input=$('scene-duration');
      input.min=spec.min;input.max=spec.max;input.value=settings.duration;
      if(spec.interval)$('scene-interval').value=settings.interval;
    }
    const pulses=scenario.events.filter(e=>e.event.type==='contact');
    // A delayed last pulse can fall past the release. Jump only to visible windows.
    const contacts=doc.cues.filter(c=>c.enabled&&c.trigger==='contact');
    const ends=scenario.events.filter(e=>e.event.type==='end');
    jumps=[];
    for(const pulse of pulses){
      const pulseScenario={duration:scenario.duration,events:[pulse,...ends]};
      const times=contacts.map(c=>cueFocusTime(c,pulseScenario)).filter(t=>t!==null);
      if(times.length)jumps.push(Math.min(...times));
    }
    $('scene-jump').hidden=!jumps.length;
    const marker=spec.interval?'맥동 '+pulses.length+'회':!settings?'예시 · 1.2초 명중':
      spec.id==='burst'?settings.duration+'초 여운':settings.duration+'초 발동';
    $('scene-key').textContent=marker;
    $('scene-jump').textContent=spec.interval?'다음 맥동':settings?'발동 보기':'명중 보기';
  }
  for(const key of ['duration','interval']){
    const input=$('scene-'+key);
    input.onchange=()=>{
      const doc=currentDoc;
      try{
        const next=changeTiming(doc,{[key]:Number(input.value)});
        update(next);
      }catch(error){input.value=doc.scene[key];input.setCustomValidity(error.message);input.reportValidity();}
    };
    input.oninput=()=>input.setCustomValidity('');
    input.onblur=()=>input.setCustomValidity('');
  }
  $('scene-jump').onclick=()=>{if(jumps.length)seek(jumps);};
  return {open,sync,close,render:preview.render,get active(){return !!session;}};
}
