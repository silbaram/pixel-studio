import {guidedEffect,validateGuidedDocument} from '../../src/core/guided-authoring.js';
import {copyViewedCue} from '../../src/core/stage-view.js';
import {addStageSource,stageSource,pruneStageSources} from '../../src/core/stage-sources.js';
import {nextId} from './easy-model.js';
import {groupLayers,renameGroup,ungroupLayers,groupsOf} from './layer-groups.js';
import {moveFrames,moveTogether,settleSum} from './frame-time.js';
import {placesOf,relink,removeLayers} from './layer-links.js';
import {josa} from '../josa.js';

function rows(doc,ids){
  const chosen=doc.cues.filter(c=>ids.includes(c.id));
  if(!chosen.length||chosen.length!==ids.length||doc.scene?.type!=='layers')
    throw Error('편집할 레이어를 선택하세요.');
  return chosen;
}

export function copyLayers(doc,ids){
  const clip=structuredClone({...doc,cues:rows(doc,ids)});
  pruneStageSources(clip);
  clip.places=placesOf(doc,clip.cues);
  return clip;
}

export function pasteLayers(doc,clip,{sameWork=false}={}){
  if(!clip?.cues.length||clip.scene?.type!=='layers'||doc.scene?.type!=='layers')throw Error('레이어를 먼저 복사하세요.');
  if(doc.cues.length+clip.cues.length>16)throw Error('붙여 넣으면 레이어 16개를 넘습니다.');
  const next=structuredClone(doc),sources=new Map(),groups=new Map(),ids=[],names=new Map();
  const used=new Set(doc.cues.map(c=>c.group?.id));
  for(const original of clip.cues){
    const cue=sameWork?structuredClone(original):copyViewedCue(clip,original);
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
    names.set(original.id,cue.id);
  }
  const note=relink(next,clip,names);
  return {document:validateGuidedDocument(next),ids,note};
}

export function editLayers(doc,ids,action,delta,unit='second'){
  const next=structuredClone(doc),chosen=rows(next,ids);
  const anchor=chosen.find(c=>c.id===ids.at(-1));
  if(action==='delete'){
    removeLayers(next,ids);
    pruneStageSources(next);
  }else if(action==='shift'){
    for(const row of chosen){
      row.delay=unit==='frame'?moveFrames(row.delay,delta):settleSum(row.delay+delta);
      if(!Number.isFinite(row.delay)||row.delay<0||row.delay>(guidedEffect(doc,row.effect).delayLimit??3))
        throw Error('일부 레이어가 시작 시간 범위를 벗어납니다. 이동할 시간을 줄이세요.');
    }
  }else if(['delay','offsetX','offsetY'].includes(action)){
    for(const row of chosen)row[action]=anchor[action];
  }else throw Error('지원하지 않는 레이어 동작입니다.');
  return validateGuidedDocument(next);
}

// The distance of the two buttons, each unit with the number that was used last.
const UNITS={second:{label:'초',min:'0.01',step:'0.01',value:'0.1'},frame:{label:'장',min:'1',step:'1',value:'1'}};

export function bindLayerBatch({read,commit,select,notice,grouped,scope}){
  const $=id=>document.getElementById('batch-'+id);
  let ids=[],clip=null,clipScope,open=false,unit='second';
  const distance={second:UNITS.second.value,frame:UNITS.frame.value};
  /** The groups that the selection touches. */
  const touched=doc=>groupsOf(doc).filter(group=>group.ids.some(id=>ids.includes(id)));
  function sync(){
    const {doc,selectedId}=read();
    ids=ids.filter(id=>doc.cues.some(c=>c.id===id));
    if(!open||!ids.includes(selectedId))ids=selectedId?[selectedId]:[];
    $('toggle').disabled=!doc.cues.length&&!clip;
    $('toggle').setAttribute('aria-pressed',String(open));
    $('toggle').textContent=open?'선택 끝내기':'여러 선택';
    $('tools').hidden=!open;
    const groups=open?touched(doc):[],[group]=groups;
    const whole=groups.length===1&&group.ids.length===ids.length;
    $('count').textContent=(whole?'「'+group.name+'」 ':'')+ids.length+'개 선택';
    $('group').disabled=ids.length<2||groups.length>0;
    $('group').title=groups.length?'이미 묶음에 든 레이어가 있습니다. 그 묶음을 먼저 해제하세요.':'선택한 레이어를 한 묶음으로 · 그림과 시간은 그대로';
    $('ungroup').disabled=!groups.length;
    $('ungroup').title=groups.length?groups.map(g=>'「'+g.name+'」').join(', ')+' 해제 · 그림과 시간은 그대로':'선택한 레이어가 든 묶음이 없습니다.';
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
        clip=copyLayers(doc,ids);clipScope=scope();sync();
        notice(clip.cues.length+'개 복사 · 이 편집기에서 Ctrl+V로 붙여 넣으세요.');
        return;
      }
      if(action==='paste'){
        const result=pasteLayers(doc,clip,{sameWork:clipScope===scope()});
        commit(result.document,{focusId:result.ids.at(-1),persistFirst:true,message:result.ids.length+'개 레이어를 붙여 넣었어요.'+result.note});
        choose(result.ids);
        return;
      }
      if(action==='group'||action==='ungroup'){
        const made=action==='group'?groupLayers(doc,ids):null,done=made??ungroupLayers(doc,touched(doc).map(g=>g.id)),keep=ids;
        commit(done.document,{focusId:selectedId,persistFirst:true,keepTime:time,message:made?
          '「'+made.name+'」'+josa(made.name,'을')+' 만들었어요. 묶음 막대를 끌면 함께 움직이고, 각 줄의 막대는 그 줄만 바꿉니다.':
          '묶음을 풀었어요. 레이어 '+done.count+'개의 그림과 시간은 그대로입니다.'});
        // A new group has a bar of its own. Leaving the selection makes the bars below it those of single layers again.
        choose(made?[selectedId]:keep,!made);
        if(made){
          document.querySelector('.seq-group[data-group="'+made.id+'"] .seq-delay')?.focus({preventScroll:true});
          grouped?.(made.id);
        }
        return;
      }
      let delta;
      if(action==='earlier'||action==='later'){
        if(!$('delta').reportValidity())return;
        delta=Number($('delta').value)*(action==='earlier'?-1:1);
        action='shift';
      }
      const next=editLayers(doc,ids,action,delta,unit);
      const note=action==='delete'?removeLayers(structuredClone(doc),ids):'';
      commit(next,{focusId:selectedId,persistFirst:true,keepTime:time,message:ids.length+'개 레이어 변경 · 실행 취소로 되돌릴 수 있어요.'+note});
    }catch(error){notice(error.message);}
  }
  /** Another set of groups for the work. The choice and the moment that is looked at stay. */
  function change(make){
    const {doc,time,selectedId}=read();
    try{
      const {document,message}=make(doc);
      commit(document,{focusId:selectedId,persistFirst:true,keepTime:time,message});
      sync();
      return true;
    }catch(error){notice(error.message);return false;}
  }
  const rename=(id,name)=>change(doc=>{
    const {document,name:now}=renameGroup(doc,id,name);
    return {document,message:'묶음 이름을 「'+now+'」'+josa(now,'으로')+' 바꿨어요. 타임라인에도 같은 이름으로 보입니다.'};
  });
  const dissolve=id=>change(doc=>{
    const {document,count}=ungroupLayers(doc,[id]);
    return {document,message:'묶음을 풀었어요. 레이어 '+count+'개의 그림과 시간, 노드 자리는 그대로입니다.'};
  });
  $('toggle').onclick=()=>choose(read().selectedId?[read().selectedId]:[],!open);
  $('all').onclick=()=>choose(read().doc.cues.map(c=>c.id));
  for(const action of ['group','ungroup','copy','paste','earlier','later','delete'])$(action).onclick=()=>perform(action);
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
  /** A gesture for several rows: a distance, {frames} or {seconds}, gives the new start of each. Rows that are not named stay out of it. */
  function mover(chosenIds){
    const {doc}=read();
    const chosen=rows(doc,chosenIds).map(row=>({id:row.id,delay:row.delay,limit:guidedEffect(doc,row.effect).delayLimit??3}));
    return distance=>new Map([...moveTogether(chosen,distance)].map(([id,delay])=>[id,{delay}]));
  }
  const drag=id=>open&&ids.length>1&&ids.includes(id)?mover(ids):null;
  function setUnit(next){
    if(next===unit)return;
    distance[unit]=$('delta').value;
    unit=next;
    const {label,min,step}=UNITS[unit];
    Object.assign($('delta'),{min,step,value:distance[unit]});
    $('delta').setAttribute('aria-label','이동할 시간 ('+label+')');
    $('delta-unit').textContent=label;
  }
  return {sync,pick,drag,mover,setUnit,rename,dissolve,take:(document,message)=>change(()=>({document,message})),get ids(){return ids;},pickAll:choose,has:id=>ids.includes(id),reset(){open=false;ids=[];}};
}
