import {stagesFor} from './easy-model.js';
import {displayStage,stageLabel,stageHint} from './skill-editor.js';
import {shiftFrames,shiftTiming,timelineLength,trackWindow} from './stage-edit-model.js';
import {cueDurationLimit} from '../../src/core/guided-authoring.js';
import {FPS,bothText,frameText,frameTime,framesOf} from './frame-time.js';
import {groupColour,groupsOf} from './layer-groups.js';
import {pointerGesture} from './edit-gesture.js';

const $=id=>document.querySelector('#'+id);
const seconds=n=>Number(n.toFixed(3))+'초';
const element=(tag,cls,text)=>{
  const node=document.createElement(tag);
  node.className=cls;
  if(text!==undefined)node.textContent=text;
  return node;
};
const names={trim:'시작점 다듬기',delay:'시작 이동',duration:'길이 조절'};
// Steps of the arrow keys, alone and with Shift. A drag with Shift holds to the larger one.
const STEPS={second:{key:[.01,.1],hint:'방향키 0.01초, Shift 0.1초'},frame:{key:[1,5],hint:'방향키 1장, Shift 5장'}};
const UNIT_KEY='pixel-vfx-studio.timeline-unit';

export function createStageTimeline(api){
  const table=$('track-table'),scroll=$('track-scroll'),zoom=$('track-zoom');
  const rows=new Map(),bands=new Map();
  // Free layers can be read and moved in pictures as well. The unit is a way to look: it is kept apart from the work and never written into it.
  const layered=!!api.batch;
  let length=0,expanded=false,playhead,ruler,unit='second';
  if(layered)try{if(localStorage.getItem(UNIT_KEY)==='frame')unit='frame';}catch{}
  const percent=n=>100*n/length+'%';
  const short=n=>unit==='frame'?frameText(n):seconds(n);
  const full=n=>layered?bothText(n):seconds(n);
  /** The length of a drag in the unit that is on. */
  const reach=(delta,wide)=>unit==='frame'?{frames:wide?5*Math.round(delta*FPS/5):Math.round(delta*FPS)}:
    {seconds:wide?Math.round(delta*10)/10:delta};
  const links=api.links;
  const change=(cue,mode,{frames,seconds:by})=>frames===undefined?shiftTiming(cue,api.effect(cue),mode,by):shiftFrames(cue,api.effect(cue),mode,frames);

  function place(row,cue){
    const span=trackWindow(cue,api.read().scenario);
    if(!span)return;
    row.bar.style.left=percent(span.start);
    row.bar.style.width=percent(cue.untilEnd?Math.max(.02,span.end-span.start):cue.duration);
    row.bar.style.setProperty('--shown',Math.max(0,Math.min(1,(span.end-span.start)/cue.duration))*100+'%');
    row.bar.classList.toggle('truncated',span.end<span.finish);
    row.caption.textContent=cue.untilEnd?'↻ 종료까지':(cue.cycle?'↻ ':'')+short(cue.duration);
    const link=links?.text(cue);
    if(row.start)row.start.textContent=(row.apart?'「'+row.apart+'」 ':'')+short(span.start)+(link?' · '+link:' 시작')+(cue.enabled?'':' · 꺼짐');
    if(cue.follow)row.caption.append(element('span','seq-follow',' · 따라감'));
    if(api.literalTitle?.(cue))row.bar.dataset.userPrefix=api.title(cue);
    row.bar.title=api.title(cue)+' · 시작 '+full(span.start)
      +(cue.untilEnd?' · 종료까지 반복 · 주기 '+seconds(cue.cycle??cue.duration):' · 길이 '+full(cue.duration))
      +(span.end<span.finish?' · 종료 시점까지만 표시':'')+(link?' · '+link:'')+(cue.follow?' · 「'+api.title(api.read().doc.cues.find(c=>c.id===cue.follow))+'」 위치 따라감':'');
    if(row.echo){
      if(cue.trigger==='contact'){
        row.echo.replaceChildren();
        for(const {start,end} of span.windows.slice(1)){
          if(end<=start)continue;
          const copy=element('span','seq-pulse');
          copy.style.left=percent(start);
          copy.style.width=percent(end-start);
          copy.title=seconds(start)+' ~ '+seconds(end)+' · 첫 막대에서 반복 시간 조절';
          row.echo.append(copy);
        }
      }else{
        row.echo.style.left=percent(span.start);
        row.echo.style.width=percent(span.last-span.start);
        row.echo.style.backgroundSize=100*(span.windows[1].start-span.start)/(span.last-span.start)+'% 100%';
      }
    }
  }

  /** The bar of a group: from its first start to its last end. */
  function placeBand(band,cues){
    const members=cues.filter(c=>band.ids.includes(c.id));
    const start=Math.min(...members.map(c=>c.delay)),end=Math.max(...members.map(c=>c.delay+c.duration));
    band.bar.style.left=percent(start);
    band.bar.style.width=percent(end-start);
    band.caption.textContent='묶음 이동';
    band.start.textContent=members.length+'개 · '+short(start)+' 시작';
    band.bar.title=band.name+' · '+members.length+'개 함께 이동 · 시작 '+bothText(start)+' · 끝 '+bothText(end)+' · '+STEPS[unit].hint;
  }

  function readout(cue){
    delete $('clip-readout').dataset.userPrefix;
    const span=cue&&trackWindow(cue,api.read().scenario);
    $('clip-readout').textContent=span
      ? (cue.enabled?'':'꺼짐 · ')+full(span.start)+' 시작 · '+(cue.untilEnd?'종료까지 반복':full(cue.duration)+' 길이')
      : cue?'이 경로에 없는 사건':'효과를 추가하세요';
    if(layered)showFields(cue);
  }

  // The two fields of the chosen layer. In pictures they take whole ones; a time between two is shown as it is until somebody changes it.
  const fields=layered?{delay:$('clip-start'),duration:$('clip-length')}:{};
  function showFields(cue){
    for(const [key,input] of Object.entries(fields)){
      input.disabled=!cue;
      if(!cue){input.value='';continue;}
      const effect=api.effect(cue),[min,max]=key==='delay'?[0,effect.delayLimit??3]:[effect.minDuration??.05,cueDurationLimit(effect,cue)];
      const frames=unit==='frame';
      input.min=frames?Math.ceil(min*FPS-1e-6):min;
      input.max=frames?Math.floor(max*FPS+1e-6):max;
      input.step=frames?1:.01;
      input.value=frames?framesOf(cue[key]).count:Number(cue[key].toFixed(4));
    }
    links?.show(cue);
  }
  for(const [key,input] of Object.entries(fields)){
    input.onchange=()=>{
      const {doc,selectedId}=api.read(),cue=doc.cues.find(c=>c.id===selectedId);
      if(!cue)return;
      // Seconds may lie between two steps of the arrows, as 0.8667 does.
      const free=unit==='second'&&input.validity.stepMismatch;
      if(!input.value.trim()||!free&&!input.reportValidity())return showFields(cue);
      api.apply(cue.id,{[key]:unit==='frame'?frameTime(Number(input.value)):Number(input.value)},null);
    };
  }
  function setUnit(next){
    unit=next;
    for(const name of Object.keys(STEPS))$('unit-'+name).setAttribute('aria-pressed',String(name===unit));
    $('clip-unit').textContent=unit==='frame'?'장':'초';
    api.batch.setUnit(unit);
    links?.setUnit(unit);
  }
  if(layered){
    setUnit(unit);
    for(const name of Object.keys(STEPS))$('unit-'+name).onclick=()=>{
      if(name===unit)return;
      setUnit(name);
      try{localStorage.setItem(UNIT_KEY,name);}catch{}
      draw();
      api.unitChanged();
    };
  }

  function select(){
    const {doc,selectedId}=api.read();
    api.batch?.sync();links?.sync();
    for(const [id,row] of rows){
      row.name.setAttribute('aria-pressed',String(api.batch?.has(id)??(id===selectedId)));
      if(api.batch)row.name.dataset.primary=String(selectedId===id);
    }
    readout(doc.cues.find(c=>c.id===selectedId));
  }

  function scrub(time){
    if(playhead)playhead.style.left=percent(time);
  }

  function draw(){
    const {doc,scenario,time}=api.read();
    const previousTop=scroll.scrollTop,previousLeft=scroll.scrollLeft;
    const focus=document.activeElement;
    const focusRow=focus?.closest?.('.seq-row'),focusId=focusRow?.dataset.track,focusBand=focusRow?.dataset.group;
    const action=focus?.dataset.action,focusBeats=focusRow?.classList.contains('seq-beats');
    rows.clear();bands.clear();
    length=Math.max(timelineLength(doc.cues,scenario),doc.beats?Math.ceil((doc.beats.hit+.25)*2)/2:0);
    table.replaceChildren();
    // Keep long timelines readable without introducing page-level scrolling.
    table.style.setProperty('--rail-min',Math.max(224,Math.min(5000,length*92))*(expanded?2:1)+'px');
    table.classList.toggle('expanded',expanded);
    const header=element('div','seq-row seq-header');
    const frames=unit==='frame';
    const legend=element('span','seq-legend',frames?'시간 (장)':'시간 (초)');
    if(frames)legend.title='1초는 '+FPS+'장입니다.';
    ruler=element('div','seq-ruler');
    ruler.title='눌러서 이동 · 드래그로 재생 위치 확인';
    const step=frames?(expanded?5:15)/FPS:expanded ? .25 : .5;
    for(let n=0;n*step<length-1e-9;n++){
      const i=n*step,tick=element('span','seq-tick',String(frames?Math.round(i*FPS):i));
      tick.style.left=percent(i);
      ruler.append(tick);
    }
    header.append(legend,ruler);
    table.append(header);
    const mark=element('div','seq-markers');
    playhead=element('span','seq-playhead');
    const stages=stagesFor(doc);
    const stageName=cue=>{
      const stage=stages.find(s=>s.id===displayStage(cue,doc));
      if(!stage)return cue.group?.name??'고급';
      const label=stageLabel(doc,stage);
      if(!doc.scene&&cue.trigger==='end')return label+' · '+stageHint(doc,stage,cue);
      if(!doc.scene&&cue.trigger==='move')return label+' · 잔상';
      return cue.group?.name??label;
    };
    for(const hit of scenario.events.filter(e=>e.event.type==='contact'||(doc.scene&&e.event.type==='end'))){
      if(hit.at===0||hit.at>length)continue;
      const impact=element('span','seq-impact');
      impact.style.left=percent(hit.at);
      const end=hit.event.type==='end';
      if(end&&doc.scene.type==='area')continue;
      impact.classList.toggle('seq-end',end);
      impact.title=seconds(hit.at)+' '+(end?'종료':stages[2].label);
      mark.append(impact);
    }
    mark.append(playhead);
    table.append(mark);
    links?.draw(table,mark,step,length);
    const order=cue=>stages.findIndex(s=>s.id===displayStage(cue,doc));
    const cues=[...doc.cues].sort((a,b)=>(order(a)<0?4:order(a))-(order(b)<0?4:order(b)));
    const groups=layered?groupsOf(doc):[];
    let above=null;
    for(const cue of cues){
      const held=groups.findIndex(group=>group.ids.includes(cue.id)),group=groups[held];
      const colour=groupColour(held);
      if(group&&!bands.has(group.id))drawBand(group,colour,doc.cues,step);
      const node=element('div','seq-row');
      if(group){node.classList.add('grouped');node.style.setProperty('--clip',colour);}
      node.dataset.track=cue.id;
      node.dataset.phase=displayStage(cue,doc);
      node.classList.toggle('muted',!cue.enabled);
      const title=api.title(cue);
      const name=element('button','seq-name');
      const subtitle=element('small','',stageName(cue)+(cue.enabled?'':' · 꺼짐'));
      if(cue.group?.name)subtitle.dataset.userPrefix=cue.group.name;
      if(api.literalTitle?.(cue))name.dataset.userPrefix=title;
      name.append(element('span',api.literalTitle?.(cue)?'seq-title user-label':'seq-title',title),subtitle);
      name.title=title+' · '+stageName(cue);
      name.setAttribute('aria-label',name.title+' 선택');
      name.onclick=event=>api.batch?api.batch.pick(cue.id,event):api.select(cue.id,true);
      const rail=element('div','seq-rail');
      rail.style.backgroundSize=percent(step)+' 100%';
      const row={node,name,rail};
      if(layered)row.start=subtitle;
      // The rows are in the order in which they are drawn. One of a group that stands by itself, under the rows of others, says whose it is.
      if(group&&above!==group&&group.ids[0]!==cue.id){row.apart=group.name;node.classList.add('apart');name.title+=' · 「'+group.name+'」 묶음';}
      above=group??null;
      rows.set(cue.id,row);
      const span=trackWindow(cue,scenario);
      if(span){
        if(span.windows.length>1){
          row.echo=element('div',cue.trigger==='contact'?'seq-echo seq-repeats':'seq-echo');
          row.echo.title=(cue.trigger==='move'?'이동 사건':'맥동')+'마다 반복 · 첫 막대 변경은 모든 반복에 적용됩니다.';
          rail.append(row.echo);
        }
        row.bar=element('div','seq-clip');
        for(const mode of ['trim','delay','duration']){
          if(cue.untilEnd&&mode!=='delay')continue;
          const btn=element('button','seq-'+mode);
          btn.dataset.action=mode;
          if(api.literalTitle?.(cue))btn.dataset.userPrefix=title;
          btn.setAttribute('aria-label',title+' '+names[mode]);
          btn.title=names[mode]+(group?' (이 줄만)':'')+' · '+STEPS[unit].hint;
          if(mode==='delay'){
            row.caption=element('span','');
            btn.append(row.caption);
          }
          row.bar.append(btn);
        }
        for(const key of cue.motion??[]){
          const point=element('span','layer-key-mark');
          const at=key.time*(cue.cycle??cue.duration);
          const visible=cue.untilEnd?span.end-span.start:cue.duration;
          if(at>visible||visible<=0)continue;
          point.style.left=100*at/visible+'%';
          row.bar.append(point);
        }
        rail.append(row.bar);
        place(row,cue);
      }else rail.append(element('span','seq-missing','테스트 경로에 없음'));
      node.append(name,rail);
      table.append(node);
    }
    if(!cues.length)table.append(element('p','seq-empty',doc.scene?.type==='layers'?'재료나 내 VFX를 추가하면 레이어가 여기에 표시됩니다.':'구간에 효과를 넣으면 여기에 표시됩니다.'));
    select();scrub(time);
    if(focusBeats)table.querySelector('.seq-beats [data-action="'+action+'"]')?.focus({preventScroll:true});
    else if(bands.has(focusBand)){
      const band=bands.get(focusBand);
      (action?band.button:band.label).focus({preventScroll:true});
    }else if(rows.has(focusId)){
      const row=rows.get(focusId);
      (action?row.bar?.querySelector('[data-action="'+action+'"]'):row.name)?.focus({preventScroll:true});
    }
    scroll.scrollTop=previousTop;
    scroll.scrollLeft=previousLeft;
  }

  /** One bar over the rows of a group. It moves all of them; the bars below it stay the bars of single layers. */
  function drawBand(group,colour,cues,step){
    const node=element('div','seq-row seq-group');
    node.dataset.group=group.id;
    node.style.setProperty('--clip',colour);
    const name=element('button','seq-name'),start=element('small','');
    name.append(element('span','seq-title group-label',group.name),start);
    name.title=group.name+' · 눌러서 '+group.ids.length+'개 모두 선택';
    name.setAttribute('aria-label',group.name+' 묶음 '+group.ids.length+'개 선택');
    name.onclick=()=>api.batch.pickAll(group.ids);
    const rail=element('div','seq-rail'),bar=element('div','seq-clip seq-band'),button=element('button','seq-delay');
    for(const target of [name,bar,button])target.dataset.userPrefix=group.name;
    rail.style.backgroundSize=percent(step)+' 100%';
    button.dataset.action='delay';
    button.setAttribute('aria-label',group.name+' 묶음 이동');
    const caption=element('span','');
    button.append(caption);bar.append(button);rail.append(bar);
    node.append(name,rail);
    table.append(node);
    const band={...group,node,label:name,start,bar,button,caption};
    bands.set(group.id,band);
    placeBand(band,cues);
  }

  zoom.onclick=()=>{
    expanded=!expanded;
    zoom.setAttribute('aria-pressed',String(expanded));
    zoom.textContent=expanded?'눈금 축소':'눈금 확대';
    draw();
    scroll.scrollLeft=Math.max(0,ruler.getBoundingClientRect().width*api.read().time/length-scroll.clientWidth/3);
  };

  table.addEventListener('keydown',event=>{
    const mode=event.target.dataset.action;
    if(!mode||!['ArrowLeft','ArrowRight','Enter',' '].includes(event.key))return;
    event.preventDefault();
    const line=event.target.closest('.seq-row');
    if(line.classList.contains('seq-beats')){
      // The two moments are pictures in either unit.
      if(event.key.startsWith('Arrow'))links.finish(links.plan(mode,(event.key==='ArrowLeft'?-1:1)*(event.shiftKey?5:1)),'beats-'+mode);
      return;
    }
    const {track,group}=line.dataset,band=bands.get(group);
    const id=band?band.ids[0]:track;
    const cue=api.read().doc.cues.find(c=>c.id===id);
    if(['Enter',' '].includes(event.key))return band?api.batch.pickAll(band.ids):api.select(id,true);
    const delta=(event.key==='ArrowLeft'?-1:1)*STEPS[unit].key[event.shiftKey?1:0];
    const distance=unit==='frame'?{frames:delta}:{seconds:delta};
    const batch=band?api.batch.mover(band.ids):mode==='delay'&&api.batch?.drag(id);
    const patches=batch?batch(distance):null;
    api.apply(id,patches?.get(id)??change(cue,mode,distance),null,
      patches?'tracks-'+[...patches.keys()].join(','):'track-'+id+mode,patches);
  });

  const cancel=pointerGesture(table,event=>{
    const btn=event.target.closest('[data-action]');
    const {doc,time}=api.read();
    if(!btn){
      if(!event.target.closest('.seq-rail,.seq-ruler'))return;
      const move=e=>{
        const rect=ruler.getBoundingClientRect(),at=(e.clientX-rect.left)/rect.width*length;
        api.seek(unit==='frame'?snap(at):Math.round(at*100)/100);
      };
      move(event);
      return {move,cancel:()=>api.seek(time)};
    }
    const line=btn.closest('.seq-row'),{track,group}=line.dataset,band=bands.get(group);
    const id=band?band.ids[0]:track;
    const cue=doc.cues.find(c=>c.id===id),mode=btn.dataset.action;
    const width=ruler.getBoundingClientRect().width,left=scroll.scrollLeft;
    btn.focus({preventScroll:true});
    if(line.classList.contains('seq-beats'))return moveMoments(event,mode,width,left);
    const batch=band?api.batch.mover(band.ids):mode==='delay'&&api.batch?.drag(id);
    if(!batch)api.select(id,true);
    let patch=null,patches=null;
    return {
      move(e){
        if(api.read().doc!==doc)return;
        const dx=e.clientX-event.clientX+scroll.scrollLeft-left;
        if(!patch&&Math.abs(dx)<2)return;
        const distance=reach(dx/width*length,e.shiftKey);
        if(batch)patches=batch(distance.frames===undefined?{seconds:Math.round(distance.seconds*100)/100}:distance);
        patch=patches?.get(id)??change(cue,mode,distance);
        const changed={...cue,...patch},cues=doc.cues.map(c=>c.id===id?changed:patches?.has(c.id)?{...c,...patches.get(c.id)}:c);
        for(const item of cues)if(item.id===id||patches?.has(item.id))place(rows.get(item.id),item);
        for(const other of bands.values())placeBand(other,cues);
        if(patches){
          const by=changed.delay-cue.delay,moved=unit==='frame'?Math.round(by*FPS)+'장':seconds(by);
          $('clip-readout').dataset.userPrefix=band?.name??'';
          $('clip-readout').textContent=(band?.name??patches.size+'개')+' 이동 '+(by>0?'+':'')+moved+' · 첫 시작 '+bothText(Math.min(...cues.filter(c=>patches.has(c.id)).map(c=>c.delay)));
          showFields(cues.find(c=>c.id===api.read().selectedId));
        }else readout(changed);
        api.preview(id,patch,null,patches);
      },
      end(){
        if(patch&&api.read().doc===doc)api.apply(id,patch,null,'',patches);
      },
      cancel(){
        if(api.read().doc===doc){api.cancel(time);draw();}
      }
    };
  });
  /** A drag of the launch, the hit or both. The linked rows follow the pointer, and the work changes once at the end. */
  function moveMoments(event,mode,width,left){
    const {doc,time}=api.read();
    let plan=null,drawn=false;
    return {
      move(e){
        if(api.read().doc!==doc)return;
        const dx=e.clientX-event.clientX+scroll.scrollLeft-left;
        if(!plan&&Math.abs(dx)<2)return;
        const frames=dx/width*length*FPS;
        plan=links.plan(mode,e.shiftKey?5*Math.round(frames/5):Math.round(frames));
        const cues=doc.cues.map(c=>plan.patches.has(c.id)?{...c,...plan.patches.get(c.id)}:c);
        links.place(plan.beats,length);
        for(const item of cues)if(item.link)place(rows.get(item.id),item);
        for(const band of bands.values())placeBand(band,cues);
        showFields(cues.find(c=>c.id===api.read().selectedId));
        const [id]=plan.patches.keys();
        // Back where it began nothing is left to try out.
        if(id){api.preview(id,plan.patches.get(id),time,plan.patches);drawn=true;}
        else if(drawn){api.cancel(time);drawn=false;}
        $('clip-readout').textContent=links.say(plan);
        $('preview-message').textContent=links.say(plan)+' · Esc 취소';
      },
      end(){
        if(!plan||api.read().doc!==doc)return;
        if(!links.finish(plan)){api.cancel(time);draw();}
      },
      cancel(){
        if(api.read().doc===doc){api.cancel(time);draw();}
      }
    };
  }
  /** In pictures the time that is looked at is one of them too. */
  const snap=time=>unit==='frame'?frameTime(Math.round(Math.max(0,time)*FPS)):time;
  return {draw,select,scrub,cancel,snap,get frames(){return unit==='frame';}};
}
