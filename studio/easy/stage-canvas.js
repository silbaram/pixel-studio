import {changePlacement,dragTransform} from './stage-edit-model.js';
import {defaultPlacement} from '../../src/core/placement.js';
import {stageMagnification} from '../../src/core/stage-view.js';
import {pointerGesture} from './edit-gesture.js';

const $=id=>document.querySelector('#'+id);
const clamp=(n,max)=>Math.max(0,Math.min(max,n));
const levels=[1,1.5,2,3,4];
export function createStageCanvas(api){
  const viewport=$('preview-stage'),surface=$('stage-surface'),canvas=$('easy-canvas');
  const frame=$('transform-frame'),anchor=$('scene-anchor'),layer=$('scene-overlay');
  let regions=[],handles=true,pivotMode=false,level=0,instance=null;
  function current(){
    const {selectedId}=api.read();
    const matches=regions.filter(v=>v.id===selectedId);
    return matches.find(v=>v.instance===instance)??matches.at(-1);
  }
  function paint(next){
    if(next)regions=next;
    const item=current();
    const hide=!handles||api.read().playing||!item;
    anchor.hidden=frame.hidden=hide;
    if(hide)return;
    const width=surface.clientWidth,height=surface.clientHeight;
    if(!width||!height)return;
    const sx=width/canvas.width,sy=height/canvas.height;
    const ax=item.x*sx,ay=item.y*sy;
    const left=Math.min(item.left*sx-6,ax-22),right=Math.max(item.right*sx+6,ax+22);
    const top=Math.min(item.top*sy-6,ay-22),bottom=Math.max(item.bottom*sy+6,ay+22);
    Object.assign(frame.style,{left:left+'px',top:top+'px',width:right-left+'px',height:bottom-top+'px'});
    Object.assign(anchor.style,{left:ax+'px',top:ay+'px'});
    frame.classList.toggle('empty-frame',item.empty);
    frame.classList.toggle('turn-inside',top<35);
    frame.classList.toggle('size-inside',bottom>height-13||right>width-13);
  }

  function update(){
    // A key repeat may commit before the next worker frame arrives. Keep the
    // selected handle focusable so subsequent arrows reach the same control.
    if(!document.activeElement?.closest?.('#scene-overlay') || !current()){
      regions=[];
      instance=null;
    }
    const {scenario}=api.read();
    const origin=scenario.events[0].event;
    const target=scenario.events.filter(e=>e.event.type==='move').at(-1)?.event??origin;
    viewport.style.setProperty('--aspect',canvas.width/canvas.height);
    surface.style.setProperty('--from',100*origin.x/canvas.width+'%');
    surface.style.setProperty('--to',100*target.x/canvas.width+'%');
    surface.style.setProperty('--ground',100*origin.y/canvas.height+'%');
    paint();
  }

  function zoom(next){
    const target=current();
    const x=target?target.x/canvas.width:.5,y=target?target.y/canvas.height:.5;
    level=clamp(next,levels.length-1);
    surface.style.setProperty('--zoom',levels[level]);
    surface.classList.toggle('magnified',level>0);
    surface.style.width=levels[level]*100+'%';
    $('zoom-fit').textContent=level?levels[level]*100+'%':'맞춤';
    $('zoom-less').disabled=!level;
    $('zoom-more').disabled=level===levels.length-1;
    viewport.scrollLeft=surface.clientWidth*x-viewport.clientWidth/2;
    viewport.scrollTop=surface.clientHeight*y-viewport.clientHeight/2;
    paint();
  }
  $('zoom-less').onclick=()=>zoom(level-1);
  $('zoom-more').onclick=()=>zoom(level+1);
  $('zoom-fit').onclick=()=>zoom(0);
  zoom(0);
  if(typeof ResizeObserver!=='undefined')new ResizeObserver(()=>paint()).observe(surface);

  function mode(show,editPivot){
    handles=show;
    pivotMode=editPivot;
    $('handles').setAttribute('aria-pressed',String(show));
    $('pivot-tool').setAttribute('aria-pressed',String(editPivot));
    layer.classList.toggle('pivot-edit',editPivot);
    anchor.dataset.action=editPivot?'pivot':'move';
    anchor.setAttribute('aria-label',editPivot?'효과 중심점 이동':'선택 효과 이동');
    anchor.title=editPivot?'기준점을 끌어 이동':'드래그 또는 방향키로 이동';
    paint();
  }
  $('handles').onclick=()=>mode(!handles,false);
  $('pivot-tool').onclick=()=>mode(true,!pivotMode);

  function scenePoint(e,rect){
    return {x:(e.clientX-rect.left)*canvas.width/rect.width,
            y:(e.clientY-rect.top)*canvas.height/rect.height};
  }

  const cancel=pointerGesture(surface,event=>{
    const rect=canvas.getBoundingClientRect();
    const from=scenePoint(event,rect);
    const {doc,time,playing}=api.read();
    const action=event.target.closest('[data-action]');
    const selected=event.target.closest('#transform-frame');
    const underPointer=[...regions].reverse().filter(r=>!r.empty&&
      from.x>=r.left&&from.x<=r.right&&from.y>=r.top&&from.y<=r.bottom);
    const hit=action?current():underPointer[0]??(selected?current():null);
    if(!handles||!hit||playing){
      if(!level)return;
      const left=viewport.scrollLeft,top=viewport.scrollTop;
      return {move(e){
        viewport.scrollLeft=left+event.clientX-e.clientX;
        viewport.scrollTop=top+event.clientY-e.clientY;
      }};
    }
    const cue=doc.cues.find(c=>c.id===hit.id);
    if(!cue)return;
    const kind=action?.dataset.action??'move';
    instance=hit.instance;
    api.select(cue.id,false);
    paint();
    (action??anchor).focus({preventScroll:true});
    let patch=null;
    return {
      move(e){
        if(api.read().doc!==doc)return;
        if(!patch&&Math.hypot(e.clientX-event.clientX,e.clientY-event.clientY)<2)return;
        patch=dragTransform(cue,hit,kind,from,scenePoint(e,rect),{snap:e.shiftKey,zoom:stageMagnification(doc,cue)});
        api.preview(cue.id,patch,time);
      },
      end(){
        if(!patch||api.read().doc!==doc)return;
        api.apply(cue.id,patch,time);
        if(kind==='pivot')mode(true,false);
      },
      cancel(){if(api.read().doc===doc)api.cancel(time);}
    };
  });

  layer.addEventListener('keydown',event=>{
    const kind=event.target.dataset.action;
    const region=current();
    if(!kind||!region||!event.key.startsWith('Arrow'))return;
    event.preventDefault();
    const {doc,selectedId,time}=api.read();
    const cue=doc.cues.find(c=>c.id===selectedId);
    const p=cue.placement??defaultPlacement;
    const sign=['ArrowRight','ArrowDown'].includes(event.key)?1:-1;
    const n=sign*(event.shiftKey?10:1),horizontal=['ArrowRight','ArrowLeft'].includes(event.key);
    let patch;
    if(kind==='rotate')patch=changePlacement(cue,{rotation:p.rotation+n});
    else if(kind==='scale')patch=changePlacement(cue,{scale:p.scale+n/100});
    else patch=dragTransform(cue,region,kind,{x:0,y:0},{x:horizontal?n:0,y:horizontal?0:n},{zoom:stageMagnification(doc,cue)});
    api.apply(selectedId,patch,time,'canvas-'+selectedId+kind);
  });
  return {paint,update,cancel};
}
