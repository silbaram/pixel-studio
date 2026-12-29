import {el,svg} from './graph-cards.js';
import {pointerGesture} from './edit-gesture.js';

/**
 * All nodes and groups in a corner of the field, small, and the part of them that is seen. A press goes there, and the part is dragged.
 * `go(x,y)` brings a spot to the corner of what is seen, `by(x,y)` scrolls, `wheel(event)` makes the nodes larger or smaller.
 */
export function createGraphMap({go,by,wheel,hide}){
  const node=el('div','graph-map'),box=svg('svg',{tabindex:'0',role:'img',preserveAspectRatio:'xMidYMid meet'}),all=svg('g',{}),shade=svg('path',{class:'shade','fill-rule':'evenodd'}),view=svg('rect',{class:'seen'});
  const close=el('button','graph-map-hide','✕');
  close.title='미니맵 숨기기 · 아래 「미니맵 보기」로 다시 봅니다';close.setAttribute('aria-label','미니맵 숨기기');close.onclick=hide;
  box.append(all,shade,view);node.append(box,close);
  let seen={x:0,y:0,width:1,height:1},drawn='',shown='';
  const spot=event=>{const p=new DOMPoint(event.clientX,event.clientY).matrixTransform(box.getScreenCTM().inverse());return {x:p.x,y:p.y};};
  pointerGesture(box,event=>{
    const start=spot(event),was=seen,inside=start.x>=seen.x&&start.x<=seen.x+seen.width&&start.y>=seen.y&&start.y<=seen.y+seen.height;
    // The part that is seen is taken where it was pressed. Anywhere else it comes to the pointer with its middle.
    const hold=inside?{x:start.x-seen.x,y:start.y-seen.y}:{x:seen.width/2,y:seen.height/2};
    const move=e=>{const at=spot(e);go(at.x-hold.x,at.y-hold.y);};
    box.focus({preventScroll:true});
    if(!inside)move(event);
    return {move,end(){},cancel(){go(was.x,was.y);}};
  });
  const ARROWS={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]};
  box.addEventListener('keydown',event=>{
    const way=ARROWS[event.key],far=event.shiftKey?160:40;
    if(!way||event.ctrlKey||event.metaKey||event.altKey)return;
    event.preventDefault();by(way[0]*far,way[1]*far);
  });
  node.addEventListener('wheel',event=>{
    if(event.ctrlKey||event.metaKey)return wheel(event);
    event.preventDefault();by(event.shiftKey?event.deltaY:event.deltaX,event.shiftKey?0:event.deltaY);
  },{passive:false});
  const rect=(cls,{x,y,width,height},colour,round)=>{
    const r=svg('rect',{class:cls,x,y,width,height,rx:round});
    if(colour)r.style.setProperty('--group',colour);
    return r;
  };
  return {node,
    /** All that can be scrolled to, and in it the boxes of `groups` and `cards` with their colours and the part that is seen. */
    draw({left,top,right,bottom,groups,cards,seen:part}){
      const key=JSON.stringify([left,top,right,bottom,groups,cards]);
      const now=JSON.stringify(part);
      if(key===drawn&&now===shown)return;
      if(key!==drawn){
        drawn=key;
        box.setAttribute('viewBox',[left,top,right-left,bottom-top].join(' '));
        all.replaceChildren(...groups.map(g=>rect('group',g,g.colour,10)),...cards.map(c=>rect('card'+(c.fold?' fold':'')+(c.on?' on':''),c,c.colour,8)));
        const text='미니맵 · 노드 '+cards.length+'개'+(groups.length||cards.some(c=>c.fold)?', 묶음 '+(groups.length+cards.filter(c=>c.fold).length)+'개':'')+'. 누르거나 밝은 영역을 끌어 이동하고, 화살표 키로도 옮깁니다.';
        box.setAttribute('aria-label',text);
      }
      seen=part;shown=now;
      const {x,y}=part,far=Math.min(right,x+part.width),low=Math.min(bottom,y+part.height);
      for(const [name,value] of Object.entries({x,y,width:Math.max(0,far-x),height:Math.max(0,low-y)}))view.setAttribute(name,value);
      shade.setAttribute('d',`M${left} ${top}H${right}V${bottom}H${left}ZM${x} ${y}H${far}V${low}H${x}Z`);
    }};
}
