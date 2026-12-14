import {stagesFor} from './easy-model.js';
import {displayStage,stageLabel,stageHint} from './skill-editor.js';
import {shiftTiming,timelineLength,trackWindow} from './stage-edit-model.js';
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

export function createStageTimeline(api){
  const table=$('track-table'),scroll=$('track-scroll'),zoom=$('track-zoom');
  const rows=new Map();
  let length=0,expanded=false,playhead,ruler;
  const percent=n=>100*n/length+'%';

  function place(row,cue){
    const span=trackWindow(cue,api.read().scenario);
    if(!span)return;
    row.bar.style.left=percent(span.start);
    row.bar.style.width=percent(cue.untilEnd?Math.max(.02,span.end-span.start):cue.duration);
    row.bar.style.setProperty('--shown',Math.max(0,Math.min(1,(span.end-span.start)/cue.duration))*100+'%');
    row.bar.classList.toggle('truncated',span.end<span.finish);
    row.caption.textContent=cue.untilEnd?'↻ 종료까지':(cue.cycle?'↻ ':'')+seconds(cue.duration);
    if(row.start)row.start.textContent=seconds(span.start)+' 시작'+(cue.enabled?'':' · 꺼짐');
    row.bar.title=api.title(cue)+' · 시작 '+seconds(span.start)
      +(cue.untilEnd?' · 종료까지 반복 · 주기 '+seconds(cue.cycle??cue.duration):' · 길이 '+seconds(cue.duration))
      +(span.end<span.finish?' · 종료 시점까지만 표시':'');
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

  function readout(cue){
    const span=cue&&trackWindow(cue,api.read().scenario);
    $('clip-readout').textContent=span
      ? (cue.enabled?'':'꺼짐 · ')+seconds(span.start)+' 시작 · '+(cue.untilEnd?'종료까지 반복':seconds(cue.duration)+' 길이')
      : cue?'이 경로에 없는 사건':'효과를 추가하세요';
  }

  function select(){
    const {doc,selectedId}=api.read();
    api.batch?.sync();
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
    const focusId=focus?.closest?.('.seq-row')?.dataset.track;
    const action=focus?.dataset.action;
    rows.clear();
    length=timelineLength(doc.cues,scenario);
    table.replaceChildren();
    // Keep long timelines readable without introducing page-level scrolling.
    table.style.setProperty('--rail-min',Math.max(224,Math.min(5000,length*92))*(expanded?2:1)+'px');
    table.classList.toggle('expanded',expanded);
    const header=element('div','seq-row seq-header');
    const legend=element('span','seq-legend','시간 (초)');
    ruler=element('div','seq-ruler');
    ruler.title='눌러서 이동 · 드래그로 재생 위치 확인';
    const step=expanded ? .25 : .5;
    for(let i=0;i<length;i+=step){
      const tick=element('span','seq-tick',String(i));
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
    const order=cue=>stages.findIndex(s=>s.id===displayStage(cue,doc));
    const cues=[...doc.cues].sort((a,b)=>(order(a)<0?4:order(a))-(order(b)<0?4:order(b)));
    for(const cue of cues){
      const node=element('div','seq-row');
      node.dataset.track=cue.id;
      node.dataset.phase=displayStage(cue,doc);
      node.classList.toggle('muted',!cue.enabled);
      const title=api.title(cue);
      const name=element('button','seq-name');
      const subtitle=element('small','',stageName(cue)+(cue.enabled?'':' · 꺼짐'));
      name.append(element('span','seq-title',title),subtitle);
      name.title=title+' · '+stageName(cue);
      name.setAttribute('aria-label',name.title+' 선택');
      name.onclick=event=>api.batch?api.batch.pick(cue.id,event):api.select(cue.id,true);
      const rail=element('div','seq-rail');
      rail.style.backgroundSize=percent(step)+' 100%';
      const row={node,name,rail};
      if(doc.scene?.type==='layers'&&!cue.group)row.start=subtitle;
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
          btn.setAttribute('aria-label',title+' '+names[mode]);
          btn.title=names[mode]+' · 방향키 0.01초, Shift 0.1초';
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
    if(rows.has(focusId)){
      const row=rows.get(focusId);
      (action?row.bar?.querySelector('[data-action="'+action+'"]'):row.name)?.focus({preventScroll:true});
    }
    scroll.scrollTop=previousTop;
    scroll.scrollLeft=previousLeft;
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
    const id=event.target.closest('.seq-row').dataset.track;
    const cue=api.read().doc.cues.find(c=>c.id===id);
    if(['Enter',' '].includes(event.key))return api.select(id,true);
    const delta=(event.key==='ArrowLeft'?-1:1)*(event.shiftKey ? .1 : .01);
    const batch=mode==='delay'&&api.batch?.drag(id);
    const patches=batch?batch(delta):null;
    api.apply(id,patches?.get(id)??shiftTiming(cue,api.effect(cue),mode,delta),null,
      patches?'tracks-'+[...patches.keys()].join(','):'track-'+id+mode,patches);
  });

  const cancel=pointerGesture(table,event=>{
    const btn=event.target.closest('[data-action]');
    const {doc,time}=api.read();
    if(!btn){
      if(!event.target.closest('.seq-rail,.seq-ruler'))return;
      const move=e=>{
        const rect=ruler.getBoundingClientRect();
        api.seek(Math.round((e.clientX-rect.left)/rect.width*length*100)/100);
      };
      move(event);
      return {move,cancel:()=>api.seek(time)};
    }
    const id=btn.closest('.seq-row').dataset.track;
    const cue=doc.cues.find(c=>c.id===id),effect=api.effect(cue),mode=btn.dataset.action;
    const row=rows.get(id),width=ruler.getBoundingClientRect().width,left=scroll.scrollLeft;
    btn.focus({preventScroll:true});
    const batch=mode==='delay'&&api.batch?.drag(id);
    if(!batch)api.select(id,true);
    let patch=null,patches=null;
    return {
      move(e){
        if(api.read().doc!==doc)return;
        const dx=e.clientX-event.clientX+scroll.scrollLeft-left;
        if(!patch&&Math.abs(dx)<2)return;
        const delta=dx/width*length;
        const amount=e.shiftKey?Math.round(delta*10)/10:delta;
        if(batch){
          patches=batch(Math.round(amount*100)/100);
          for(const item of doc.cues)if(patches.has(item.id))place(rows.get(item.id),{...item,...patches.get(item.id)});
        }
        patch=patches?.get(id)??shiftTiming(cue,effect,mode,amount);
        const changed={...cue,...patch};
        place(row,changed);readout(changed);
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
  return {draw,select,scrub,cancel};
}
