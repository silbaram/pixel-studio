import {EASINGS} from '../../src/core/animation.js';
import {sampleMotion,cycleFraction} from '../../src/core/layer-playback.js';
import {addFootAnchor} from '../foot-anchor.js';
import {isLayerDocument} from '../../src/core/stage-scenes.js';
import {cueStart,applyStage} from './easy-model.js';
import {setKey} from './layer-model.js';
import {FPS,frameTime,framesOf} from './frame-time.js';

function el(tag,text,cls){
 const node=document.createElement(tag);
 if(text!==undefined)node.textContent=text;
 if(cls)node.className=cls;
 return node;
}
function button(text,click){
 const node=el('button',text);node.type='button';node.onclick=click;return node;
}
function field(parent,title,control){
 const label=el('label',title);
 control.setAttribute('aria-label',title);
 label.append(control);parent.append(label);return control;
}
function select(parent,title,values,current){
 const control=el('select');
 for(const [id,label] of values)control.add(new Option(label,id));
 control.value=current;
 return field(parent,title,control);
}
function number(parent,title,value,min,max){
 const input=el('input');
 input.type='number';input.step='any';input.min=min;input.max=max;input.value=value;input.required=true;
 return field(parent,title,input);
}

export function layerControls(root,doc,cue,{change,update,read,seek,previousKeys,advanced,actions}){
 const layers=isLayerDocument(doc);
 const index=doc.cues.indexOf(cue);
 const panel=el('div',undefined,'layer-controls');
 const tools=el('div',undefined,'layer-order');
 if(layers){
  const back=button('↑ 뒤로',()=>change('back')),front=button('↓ 앞으로',()=>change('front'));
  back.disabled=index===0;front.disabled=index===doc.cues.length-1;
  tools.append(back,front);
 }
 const copy=button('레이어 복제',()=>change('duplicate'));
 copy.disabled=doc.cues.length>=16;
 tools.append(copy);
 (actions??panel).append(tools);
 let showGroupTime;
 const members=cue.group?doc.cues.filter(c=>c.group?.id===cue.group.id):[];
 // A layer that is alone in its group only keeps its own seed there. See layer-groups.js.
 if(members.length>1){
  const group=el('div',undefined,'layer-group');
  const heading=el('strong',cue.group.name);
  heading.append(el('span',' · '+members.length+'개 묶음'));
  group.append(heading);
  const first=doc=>Math.min(...doc.cues.filter(c=>c.group?.id===cue.group.id).map(c=>c.delay));
  const time=number(group,'묶음 시작 지연 (초)',0,0,30);
  const picture=layers?number(group,'묶음 시작 (장)',0,0,30*FPS):null;
  if(picture)picture.step=1;
  showGroupTime=start=>{
   time.value=Number(start.toFixed(4));
   if(picture)picture.value=framesOf(start).count;
  };
  showGroupTime(first(doc));
  // The first layer goes to the time that was entered, and the others the same way.
  const moved=(input,to)=>()=>{
   const start=first(read().doc);
   if(!input.checkValidity()||!change('shift',to(Number(input.value))-start))showGroupTime(start);
  };
  time.onchange=moved(time,n=>n);
  if(picture)picture.onchange=moved(picture,frameTime);
  group.append(button('묶음 해제',()=>change('ungroup')));
  panel.append(group);
 }
 if(!doc.scene&&cue.phase==='travel'){
  const path=select(panel,'이동 중 위치',[['follow','본체 따라가기'],['detached','지나간 경로에 잔상 남기기']],cue.attachment);
  path.onchange=()=>update(c=>{
   if(path.value==='follow')applyStage(c,'travel',doc);
   else{c.trigger='move';c.attachment='detached';delete c.untilEnd;delete c.reason;}
  });
 }
 if(!doc.scene&&cue.trigger==='end'){
  const reason=select(panel,'종료 조건',[['hit','명중'],['expired','빗나감 · 만료'],['cancelled','취소'],['broken','파괴'],['completed','완료']],cue.reason);
  reason.onchange=()=>update(c=>{c.reason=reason.value;});
 }
 addFootAnchor(panel,doc,cue,fn=>update(fn,read().time));
 const modes=[['once','한 번 재생'],['repeat','표시 시간 동안 반복']];
 if(cue.attachment==='follow')modes.push(['owner','대상이 끝날 때까지 반복']);
 const mode=select(panel,'레이어 재생',modes,cue.untilEnd?'owner':cue.cycle?'repeat':'once');
 mode.onchange=()=>update(c=>{
  delete c.untilEnd;
  if(mode.value==='once')delete c.cycle;
  else{
   c.cycle??=Math.min(c.duration,mode.value==='repeat'?Math.max(1/120,c.duration/2):30);
   if(mode.value==='owner')c.untilEnd=true;
  }
 });
 if(cue.cycle||cue.untilEnd){
  const period=number(panel,'반복 주기 (초)',cue.cycle??cue.duration,1/120,30);
  period.onchange=()=>{if(period.checkValidity())update(c=>{c.cycle=Number(period.value);});else period.value=cue.cycle??cue.duration;};
 }
 const blend=select(advanced??panel,'합성 방식',[['normal','기본 합성'],['add','빛 더하기']],cue.blend??'normal');
 blend.onchange=()=>update(c=>{if(blend.value==='add')c.blend='add';else delete c.blend;});
 const details=el('details',undefined,'layer-keys');
 details.open=previousKeys?.open??!!cue.motion;
 details.append(el('summary','키프레임 · '+(cue.motion?.length??0)+'개'));
 const chips=el('div',undefined,'key-chips'),inputs=el('div',undefined,'key-fields');
 const keys=cue.motion??[];
 let period=cue.cycle??cue.duration;
 const start=()=>cueStart(cue,read().scenario);
 const at=number(inputs,'키 위치 (%)',0,0,100);
 const values={};
 for(const [key,title,min,max] of [['x','이동 X',-512,512],['y','이동 Y',-512,512],['angle','회전 변화 (°)',-720,720],['scale','크기 배수',.1,4],['opacity','불투명도 배수',0,1]]){
  values[key]=number(inputs,title,0,min,max);
 }
 const tint=el('input');tint.type='color';values.tint=field(inputs,'색상 곱하기',tint);
 const labels=['선형','유지','가속','감속','가속 후 감속'];
 values.easing=select(inputs,'다음 키까지',EASINGS.map((id,i)=>[id,labels[i]]),'linear');
 const position=()=>Number((Number(at.value)/100).toFixed(6));
 const save=button('키 저장',()=>{
  for(const control of [at,...Object.values(values)])if(!control.checkValidity())return control.reportValidity();
  const key={time:position()};
  for(const [id,input] of Object.entries(values))key[id]=input.type==='number'?Number(input.value):input.value;
  update(c=>setKey(c,key),layers?read().time:previewTime(key.time));
 });
 const remove=button('키 삭제',()=>update(c=>setKey(c,{time:position()},true),layers?read().time:previewTime(position())));
 const previewTime=f=>Number.isFinite(start())?start()+Math.max(0,Math.min(period*f,period-.001,cue.untilEnd?Infinity:cue.duration-.001)):null;
 function show(f,jump){
  at.value=Number((f*100).toFixed(4));
  details.dataset.position=String(position());
  for(const chip of chips.children)chip.setAttribute('aria-pressed',String(Number(chip.dataset.time)===position()));
  const sample=sampleMotion(keys,f);
  for(const [name,input] of Object.entries(values))input.value=typeof sample[name]==='number'?Number(sample[name].toFixed(5)):sample[name];
  remove.disabled=!keys.some(k=>k.time===position());
  save.textContent=remove.disabled?'키 추가':'키 갱신';
  if(jump&&previewTime(f)!==null)seek(previewTime(f));
 }
 at.onchange=()=>{if(at.checkValidity())show(position(),true);};
 for(const key of keys){
  const chip=button(Number((key.time*100).toFixed(4))+'%',()=>show(key.time,true));
  chip.dataset.time=String(key.time);
  chips.append(chip);
 }
 const now=button('재생 위치 가져오기',()=>{
  const age=Math.max(0,read().time-start());
  if(Number.isFinite(age))show(cue.cycle?cycleFraction(age,period):Math.min(1,age/period),false);
 });
 show(Number(previousKeys?.dataset.position??0),false);
 const buttons=el('div',undefined,'layer-order');buttons.append(save,remove);
 details.append(el('p','한 주기를 0~100%로 표시합니다. 첫 키 이전과 마지막 키 이후에는 해당 값이 유지됩니다.','subtle'),chips,now,inputs,buttons);
 panel.append(details);root.append(panel);
 // A field can lose focus because the user clicked another control. Refresh
 // timing in place so that control still exists when its click is dispatched.
 return (nextDoc,nextCue)=>{
  cue=nextCue;
  period=cue.cycle??cue.duration;
  showGroupTime?.(Math.min(...nextDoc.cues.filter(c=>c.group?.id===cue.group.id).map(c=>c.delay)));
 };
}
