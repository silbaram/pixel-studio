import {FPS,bothText,frameText,frameTime,framesOf,secondText} from './frame-time.js';
import {applyBeats,bodiesFor,clearBeats,fillsFlight,fitBeats,followLayer,gapsOf,heldText,linkLayer,linkNames,linkText,moveBeats,setGap} from './layer-links.js';
import {kitEffect,kitLength,seamless} from '../../src/effects/kit-materials.js';
import {usualTime} from './easy-model.js';
import {josa} from '../josa.js';

const $=id=>document.getElementById(id);
const el=(tag,cls,text)=>{
  const node=document.createElement(tag);
  if(cls)node.className=cls;
  if(text!==undefined)node.textContent=text;
  return node;
};
const words={launch:'발사',both:'발사와 충돌',hit:'충돌'};
const grips={launch:['발사만 옮기기','비행 길이가 바뀝니다'],both:['발사와 충돌 함께 옮기기','비행 길이는 그대로입니다'],hit:['충돌만 옮기기','비행 길이가 바뀝니다']};
const signedFrames=n=>(n>0?'+':n<0?'−':'')+Math.abs(n)+'장';

/** The launch and the hit of a work on the timeline, and what the chosen layer keeps to, there and in the inspector. */
export function bindLayerLinks({read,effect,title,commit,notice}){
  // While the bar is dragged the gaps are those from where it is now.
  let unit='second',open=null,bar=null,trying=null;
  const inputs={launch:$('beat-launch'),flight:$('beat-flight'),hit:$('beat-hit')},gaps={start:$('link-start'),end:$('link-end')},link=$('clip-link');
  const chosen=()=>{const {doc,selectedId}=read();return doc.cues.find(c=>c.id===selectedId);};
  const nameOf=id=>title(read().doc.cues.find(c=>c.id===id));
  const shown=time=>unit==='frame'?framesOf(time).count:Number(time.toFixed(3));
  /** Runs a change of the document. Says why it was not made. */
  function run(change,message,options){
    const {doc,selectedId,time}=read();
    try{
      const next=change(doc);
      commit(next.document??next,{focusId:selectedId,persistFirst:true,keepTime:time,message:typeof message==='function'?message(next):message,...options});
      return true;
    }catch(error){notice(error.message);sync();return false;}
  }

  // ---- the two moments
  const moved=({mode,by,patches,held})=>words[mode]+josa(words[mode],'을')+' '+Math.abs(by)+'장 '+(by<0?'앞으로':'뒤로')+' 옮겼어요 · '+(patches.size?'연결한 '+patches.size+'줄을 맞췄습니다.':'움직인 줄은 없습니다.')+(held?' 여기까지입니다: '+heldText(held,nameOf):'');
  /** Puts a move of the bar into the work. One that could not begin only says why. */
  function finish(plan,coalesce=''){
    if(plan.by)return run(doc=>applyBeats(doc,plan),moved(plan),{coalesce});
    if(plan.held)notice(heldText(plan.held,nameOf));
    return false;
  }
  const beatOf=({launch,hit})=>({launch,flight:hit-launch,hit});
  const modeOf=key=>key==='launch'?'launch':'hit';
  /** The launch, the flight or the hit as a number in the unit that is on. True if the work has changed. */
  function setBeat(key,value){
    const {doc}=read(),now=beatOf(doc.beats)[key];
    const wanted=Math.round((unit==='frame'?value:value*FPS)-now*FPS),plan=moveBeats(doc,modeOf(key),wanted);
    // A number that was typed is taken as it is or not at all.
    if(plan.held)notice('바꾸지 않았습니다. '+heldText(plan.held,nameOf)+' 이 칸에는 '+bothText(frameTime(Math.round(now*FPS)+plan.by))+'까지 넣을 수 있습니다.');
    else if(plan.by)return finish(plan);
    return false;
  }
  for(const [key,input] of Object.entries(inputs))input.onchange=()=>{
    const value=Number(input.value);
    if(!input.value.trim()||!Number.isFinite(value)||!setBeat(key,value))sync();
  };
  $('beat-toggle').onclick=()=>{open=!shownNow();sync();};
  function fit(){
    const cue=chosen();
    if(cue)run(doc=>fitBeats(doc,cue.id),doc=>'「'+title(cue)+'」'+josa(title(cue),'을')+' 기준으로 삼았어요 · 발사 '+frameText(doc.beats.launch)+', 충돌 '+frameText(doc.beats.hit)+' · 레이어 시간은 그대로입니다.');
  }
  function clear(){
    const linked=read().doc.cues.filter(c=>c.link).length;
    run(clearBeats,'기준을 없앴어요.'+(linked?' 연결 '+linked+'개를 풀었고 ':' ')+'모든 줄은 지금 시간 그대로입니다.');
  }
  $('beat-fit').onclick=fit;
  $('beat-clear').onclick=clear;

  // ---- the chosen layer
  function choose(id,next,focus){
    const name=nameOf(id),first=!read().doc.beats;
    const done=run(doc=>linkLayer(doc,id,next||null),doc=>next?
      '「'+name+'」'+josa(name,'을')+' '+linkNames[next]+'에 연결했어요. 시간은 그대로입니다.'+(first?' 발사 '+frameText(doc.beats.launch)+', 충돌 '+frameText(doc.beats.hit)+'을 기준으로 정했습니다. 기준을 옮기면 연결한 줄이 함께 움직입니다.':''):
      '「'+name+'」의 연결을 풀었어요. 지금 시간에 그대로 있습니다.');
    if(done&&next)open=open===false?null:open;
    if(done){sync();focus?.();}
    return done;
  }
  link.onchange=()=>{const cue=chosen();if(!cue||!choose(cue.id,link.value))sync();};
  const setDistance=(id,which,time,options)=>run(doc=>setGap(doc,id,which,time),'',options);
  /** Lets a layer follow another one, or none. */
  function follow(id,to){
    const name=to?nameOf(to):'';
    return run(doc=>followLayer(doc,id,to||null),({centred})=>to?'「'+name+'」의 위치를 따라갑니다. '+(centred?'너무 멀리 있어 본체 가운데에 붙였습니다. 가로·세로로 거리를 정하세요.':'시작할 때의 거리를 지키고, 그리는 순서는 그대로입니다.'):'시작할 때 자리에 고정했어요. 시간 연결은 그대로입니다.');
  }
  for(const [which,input] of Object.entries(gaps))input.onchange=()=>{
    const cue=chosen(),value=Number(input.value);
    if(!cue?.link||!input.value.trim()||!Number.isFinite(value)||unit==='frame'&&!Number.isInteger(value))return sync();
    setDistance(cue.id,which,unit==='frame'?frameTime(value):value);
  };

  const showBeats=beats=>{for(const [key,time] of Object.entries(beatOf(beats)))inputs[key].value=shown(time);};
  const shownNow=()=>open??!!read().doc.beats;
  function sync(){
    trying=null;
    const {doc}=read(),{beats}=doc,cue=chosen(),visible=shownNow()&&!!doc.cues.length;
    $('beat-toggle').disabled=!doc.cues.length;
    $('beat-toggle').setAttribute('aria-pressed',String(visible));
    $('beat-tools').hidden=!visible;
    $('beat-tools').classList.toggle('in-seconds',unit!=='frame');
    for(const node of document.querySelectorAll('#beat-tools [data-with-beats]'))node.hidden=!beats;
    $('beat-hint').hidden=!!beats;
    $('beat-fit').textContent=beats?'줄에 맞춤':'선택한 줄로 기준 만들기';
    if(beats)showBeats(beats);
    $('beat-unit').textContent=unit==='frame'?'장':'초';
    show(cue,doc);
  }
  const current=()=>trying?{...read().doc,beats:trying}:read().doc;
  /** The fields of a layer, also while it is dragged. */
  function show(cue,doc=current()){
    link.disabled=!cue;
    link.value=cue?.link??'';
    link.querySelector('[value=flight]').disabled=!!cue&&!fillsFlight(effect(cue));
    link.title=cue&&!fillsFlight(effect(cue))?'완성 효과와 합쳐 둔 VFX는 길이가 정해져 있어 발사나 충돌에만 연결합니다.':'연결하거나 풀어도 지금 시간은 그대로입니다.';
    const now=gapsOf(doc,cue);
    for(const [which,input] of Object.entries(gaps)){
      input.parentElement.hidden=now?.[which]===undefined;
      input.step=unit==='frame'?1:.01;
      if(now?.[which]!==undefined)input.value=shown(now[which]);
    }
    $('link-start-name').textContent=now?.end===undefined?'간격':'시작';
  }

  // ---- the row above the layers
  function place(beats,length){
    if(!bar)return;
    trying=beats;showBeats(beats);
    const at=n=>100*n/length+'%';
    bar.clip.style.left=at(beats.launch);
    bar.clip.style.width=at(beats.hit-beats.launch);
    bar.caption.replaceChildren(el('span','flight-word','비행 '),unit==='frame'?frameText(beats.hit-beats.launch):secondText(beats.hit-beats.launch));
    bar.note.textContent=(unit==='frame'?framesOf(beats.launch).count+' → '+frameText(beats.hit):shown(beats.launch)+' → '+secondText(beats.hit));
    bar.clip.title='발사 '+bothText(beats.launch)+' · 충돌 '+bothText(beats.hit);
    bar.lines.launch.style.left=at(beats.launch);
    bar.lines.hit.style.left=at(beats.hit);
  }
  /** Draws it into the table, or nothing for a work without the two moments. */
  function draw(table,marks,step,length){
    const {doc}=read();
    bar=trying=null;
    if(!doc.beats)return;
    const node=el('div','seq-row seq-beats'),name=el('div','seq-name'),rail=el('div','seq-rail'),clip=el('div','seq-clip'),note=el('small'),caption=el('span');
    name.append(el('span','seq-title','기준'),note);
    name.title='발사와 충돌 · 옮기면 연결한 줄만 함께 움직입니다.';
    rail.style.backgroundSize=100*step/length+'% 100%';
    for(const mode of ['launch','both','hit']){
      const grip=el('button',{launch:'seq-trim',both:'seq-delay',hit:'seq-duration'}[mode]),[label,effect]=grips[mode];
      grip.dataset.action=mode;
      grip.setAttribute('aria-label','기준 · '+label);
      grip.title=label+' · '+effect+' · 방향키 1장, Shift 5장';
      if(mode==='both')grip.append(caption);
      clip.append(grip);
    }
    rail.append(clip);node.append(name,rail);table.append(node);
    const lines=Object.fromEntries(['launch','hit'].map(key=>[key,el('span','seq-beat '+key)]));
    marks.append(lines.launch,lines.hit);
    bar={node,clip,note,caption,lines};
    place(doc.beats,length);
    trying=null;
  }

  // ---- in the inspector, always in pictures
  function panel(cue){
    const {doc}=read(),box=el('section','link-panel'),row=el('div','placement-fields'),spec=effect(cue),fills=fillsFlight(spec);
    box.setAttribute('aria-label','시간 기준과 위치 따라가기');
    const field=(label,control,parent=row)=>{const wrap=el('label','',label);control.setAttribute('aria-label',label);wrap.append(control);parent.append(wrap);return control;};
    const focus=id=>()=>$(id)?.focus({preventScroll:true});
    const kept=field('시간 기준',el('select'));
    kept.id='panel-link';
    for(const [value,label] of [['','연결 안 함'],...Object.entries(linkNames)]){
      const option=new Option(label,value);
      option.disabled=value==='flight'&&!fills;
      kept.add(option);
    }
    kept.value=cue.link??'';
    kept.onchange=()=>{if(!choose(cue.id,kept.value,focus('panel-link')))kept.value=chosen()?.link??'';};
    const distance={};
    for(const [which,label] of cue.link==='flight'?[['start','시작 간격 (장)'],['end','끝 간격 (장)']]:cue.link?[['start','상대 시작 (장)']]:[]){
      const input=distance[which]=field(label,el('input'));
      input.type='number';input.step=1;
      input.onchange=()=>{
        const value=Number(input.value);
        // Redrawing the panel here would take away the control that was clicked to leave the field.
        if(input.value.trim()&&Number.isInteger(value))setDistance(cue.id,which,frameTime(value),{redraw:false});
        refresh(chosen());
      };
    }
    const place=field('위치',el('select'));
    place.id='panel-follow';
    // Names are long: the place has a line of its own, and so has the moment above two gaps.
    place.parentElement.className='wide';
    if(cue.link==='flight')kept.parentElement.className='wide';
    const {bodies,followers}=bodiesFor(doc,cue.id),twice=c=>doc.cues.filter(o=>title(o)===title(c)).length>1;
    place.add(new Option('제자리 고정',''));
    for(const body of bodies)place.add(new Option('「'+title(body)+(twice(body)?' · '+(doc.cues.indexOf(body)+1)+'번째 줄':'')+'」 따라가기',body.id));
    place.value=cue.follow??'';
    place.disabled=!bodies.length;
    place.onchange=()=>{if(follow(cue.id,place.value))focus('panel-follow')();else place.value=chosen()?.follow??'';};
    const about=el('small'),fit=el('div','link-fit'),fitText=el('small'),repeat=el('button','','원래 속도로 반복');
    repeat.id='link-repeat';
    // Its own round, however long the flight is.
    repeat.onclick=()=>run(d=>{const next=structuredClone(d),c=next.cues.find(c=>c.id===cue.id);c.cycle=usualTime(next,c).duration;return next;},'비행하는 동안 원래 속도로 반복합니다.');
    fit.append(fitText,repeat);
    box.append(row,about,fit);
    if(followers.length)box.append(el('small','','이 레이어를 '+followers.length+'줄이 따라갑니다. 그래서 이 레이어는 다른 레이어를 따라가지 않습니다.'));
    function refresh(now){
      if(!now)return;
      const {doc}=read(),gap=gapsOf(doc,now);
      for(const [which,input] of Object.entries(distance))if(gap?.[which]!==undefined){
        const {count,exact}=framesOf(gap[which]);
        input.value=count;input.title=exact?'':'장과 장 사이입니다. 새 값을 넣으면 장에 맞습니다.';
      }
      about.textContent=now.link?linkText(doc,now)+' · '+frameText(now.delay)+'에 시작'+(now.link==='flight'?', '+frameText(now.delay+now.duration)+'에 끝남':'')+'. 막대를 직접 끌면 연결은 그대로이고 간격이 바뀝니다.':
        fills?'':'완성 효과와 합쳐 둔 VFX는 발사나 충돌에 시작만 연결합니다. 비행 길이에 맞춰 늘어나지는 않습니다.';
      about.hidden=!about.textContent;
      const flies=now.link==='flight',kit=flies&&kitEffect(now.effect),own=kit&&kitLength(now.options),travels=now.motion?.some(k=>k.x||k.y);
      const short=kit&&!now.cycle&&!seamless(now.options.motion)&&own<now.duration-1e-6,slows=flies&&!kit&&!now.cycle;
      // A round of its own would send a layer along its keyframes again and again.
      repeat.hidden=!(short||slows)||!!travels;
      fitText.textContent=short?'이 움직임은 '+frameText(own)+'이면 끝나 비행의 마지막 '+frameText(now.duration-own)+'이 비어 보입니다.':
        flies&&now.cycle&&travels?'반복 재생 중이라 위치 키프레임도 '+frameText(now.cycle)+'마다 되풀이됩니다. 비행 전체를 한 번에 지나게 하려면 「레이어 재생」을 한 번으로 바꾸세요.':
        slows?'이 재료는 비행 길이에 맞춰 느려지거나 빨라집니다.':'';
      fit.hidden=!fitText.textContent;
    }
    refresh(cue);
    return {node:box,refresh};
  }
  return {sync,show,draw,place,panel,finish,fit,clear,connect:choose,follow,setBeat,setGap:setDistance,
    plan:(mode,frames)=>moveBeats(read().doc,mode,frames),
    /** One step of the arrow keys or of a button beside a number. A row of them is one step back. */
    nudge:(key,frames)=>finish(moveBeats(read().doc,modeOf(key),frames),'beats-'+modeOf(key)),
    text:cue=>linkText(current(),cue,unit==='frame'),
    say:plan=>words[plan.mode]+' '+signedFrames(plan.by)+' · 연결한 '+plan.patches.size+'줄'+(plan.held?' · '+heldText(plan.held,nameOf):''),
    get unit(){return unit;},setUnit(next){unit=next;sync();}};
}
