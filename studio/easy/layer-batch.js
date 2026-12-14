import {guidedEffect,validateGuidedDocument} from '../../src/core/guided-authoring.js';
import {addStageSource,stageSource,pruneStageSources} from '../../src/core/stage-sources.js';
import {nextId} from './easy-model.js';

const round=n=>Number(n.toFixed(9));

function rows(doc,ids){
  const chosen=doc.cues.filter(c=>ids.includes(c.id));
  if(!chosen.length||chosen.length!==ids.length||doc.scene?.type!=='layers')
    throw Error('편집할 레이어를 선택하세요.');
  return chosen;
}

export function copyLayers(doc,ids){
  const clip=structuredClone({...doc,cues:rows(doc,ids)});
  pruneStageSources(clip);
  return clip;
}

export function pasteLayers(doc,clip){
  if(!clip?.cues.length||clip.scene?.type!=='layers'||doc.scene?.type!=='layers')throw Error('레이어를 먼저 복사하세요.');
  if(doc.cues.length+clip.cues.length>16)throw Error('붙여 넣으면 레이어 16개를 넘습니다.');
  const next=structuredClone(doc),sources=new Map(),groups=new Map(),ids=[];
  const used=new Set(doc.cues.map(c=>c.group?.id));
  for(const original of clip.cues){
    const cue=structuredClone(original);
    cue.id=nextId(next,'cue');
    const source=stageSource(clip,cue.effect);
    if(source){
      if(!sources.has(source.id))sources.set(source.id,addStageSource(next,source.document,{independent:true}).id);
      cue.effect=sources.get(source.id);
    }
    if(cue.group){
      if(!groups.has(cue.group.id)){
        let n=1;
        while(used.has('batch-'+n))n++;
        groups.set(cue.group.id,'batch-'+n);
        used.add('batch-'+n);
      }
      cue.group.id=groups.get(cue.group.id);
    }
    next.cues.push(cue);
    ids.push(cue.id);
  }
  return {document:validateGuidedDocument(next),ids};
}

export function editLayers(doc,ids,action,delta){
  const next=structuredClone(doc),chosen=rows(next,ids);
  const anchor=chosen.find(c=>c.id===ids.at(-1));
  if(action==='delete'){
    next.cues=next.cues.filter(c=>!ids.includes(c.id));
    pruneStageSources(next);
  }else if(action==='shift'){
    for(const row of chosen){
      row.delay=round(row.delay+delta);
      if(!Number.isFinite(row.delay)||row.delay<0||row.delay>(guidedEffect(doc,row.effect).delayLimit??3))
        throw Error('일부 레이어가 시작 시간 범위를 벗어납니다. 이동할 시간을 줄이세요.');
    }
  }else if(['delay','offsetX','offsetY'].includes(action)){
    for(const row of chosen)row[action]=anchor[action];
  }else throw Error('지원하지 않는 레이어 동작입니다.');
  return validateGuidedDocument(next);
}

export function bindLayerBatch({read,commit,select,notice}){
  const $=id=>document.getElementById('batch-'+id);
  let ids=[],clip=null,open=false;
  function sync(){
    const {doc,selectedId}=read();
    ids=ids.filter(id=>doc.cues.some(c=>c.id===id));
    if(!open||!ids.includes(selectedId))ids=selectedId?[selectedId]:[];
    $('toggle').disabled=!doc.cues.length&&!clip;
    $('toggle').setAttribute('aria-pressed',String(open));
    $('toggle').textContent=open?'선택 끝내기':'여러 선택';
    $('tools').hidden=!open;
    $('count').textContent=ids.length+'개 선택';
    for(const id of ['copy','delete','earlier','later','all'])$(id).disabled=!ids.length;
    $('paste').disabled=!clip;
    $('paste').textContent=clip?'붙여넣기 ('+clip.cues.length+')':'붙여넣기';
    $('align').disabled=ids.length<2;
  }
  function choose(next,multiple=true){
    open=multiple;ids=next;
    select(ids.at(-1),false,true);
  }
  function pick(id,event){
    if(!open&&!event.ctrlKey&&!event.metaKey&&!event.shiftKey)return select(id,true);
    const {doc,selectedId}=read();
    if(event.shiftKey&&selectedId){
      const index=k=>doc.cues.findIndex(c=>c.id===k);
      const a=index(selectedId),b=index(id);
      const range=doc.cues.slice(Math.min(a,b),Math.max(a,b)+1).map(c=>c.id);
      choose(a>b?range.reverse():range);
    }else if(!ids.includes(id))choose([...ids,id]);
    else if(ids.length>1)choose(ids.filter(key=>key!==id));
  }
  function perform(action){
    const {doc,time,selectedId}=read();
    try{
      if(action==='copy'){
        clip=copyLayers(doc,ids);sync();
        notice(clip.cues.length+'개 복사 · 이 편집기에서 Ctrl+V로 붙여 넣으세요.');
        return;
      }
      if(action==='paste'){
        const result=pasteLayers(doc,clip);
        commit(result.document,{focusId:result.ids.at(-1),persistFirst:true,message:result.ids.length+'개 레이어를 붙여 넣었어요.'});
        choose(result.ids);
        return;
      }
      let delta;
      if(action==='earlier'||action==='later'){
        if(!$('delta').reportValidity())return;
        delta=Number($('delta').value)*(action==='earlier'?-1:1);
        action='shift';
      }
      const next=editLayers(doc,ids,action,delta);
      commit(next,{focusId:selectedId,persistFirst:true,keepTime:time,message:ids.length+'개 레이어 변경 · 실행 취소로 되돌릴 수 있어요.'});
    }catch(error){notice(error.message);}
  }
  $('toggle').onclick=()=>choose(read().selectedId?[read().selectedId]:[],!open);
  $('all').onclick=()=>choose(read().doc.cues.map(c=>c.id));
  for(const action of ['copy','paste','earlier','later','delete'])$(action).onclick=()=>perform(action);
  $('align').onchange=()=>{if($('align').value)perform($('align').value);$('align').value='';};
  document.addEventListener('keydown',event=>{
    if(event.defaultPrevented||event.altKey||event.target.closest?.('input,textarea,select,[contenteditable]')||document.querySelector('dialog[open]'))return;
    if(open&&event.key==='Escape')return $('toggle').click();
    if(!(event.ctrlKey||event.metaKey)||event.shiftKey||!window.getSelection().isCollapsed)return;
    const action=event.key.toLowerCase();
    if(action==='c'&&ids.length||action==='v'&&clip){
      event.preventDefault();
      perform(action==='c'?'copy':'paste');
    }
  });
  // Clamp a shared delta, never individual rows. This preserves relative timing
  // when the earliest row touches zero during a pointer or keyboard gesture.
  function drag(id){
    if(!open||ids.length<2||!ids.includes(id))return null;
    const {doc}=read(),chosen=rows(doc,ids);
    const min=-Math.min(...chosen.map(row=>row.delay));
    const max=Math.min(...chosen.map(row=>(guidedEffect(doc,row.effect).delayLimit??3)-row.delay));
    return delta=>{
      const shift=Math.max(min,Math.min(max,delta));
      return new Map(chosen.map(row=>[row.id,{delay:round(row.delay+shift)}]));
    };
  }
  return {sync,pick,drag,has:id=>ids.includes(id),reset(){open=false;ids=[];}};
}
