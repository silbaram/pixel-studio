import {el} from './graph-cards.js';
import {createGraphMap} from './graph-map.js';

// How the field of the nodes is looked at: how large they are, which part of them is seen, and the small map of all of them. None of it belongs to
// the work: no place, no layer, no step back and no file knows of it. The moments at the left edge keep their size, so only what lies beside them
// grows or shrinks, from their right edge on.
export const DOCK=138;
/** The sizes that the buttons go through. The wheel and 전체 보기 take any size between the first and the last. */
export const ZOOMS=[.25,.35,.5,.65,.8,1,1.25,1.5,2],LEAST=ZOOMS[0],MOST=ZOOMS.at(-1);
/** Below the first the numbers in a node are too small to be read or hit, so that it shows its name alone. Below the second not even its picture. */
export const FAR=.75,TINY=.42;
const hold=zoom=>Math.max(LEAST,Math.min(MOST,zoom));
export const stepZoom=(zoom,way)=>(way>0?ZOOMS.find(z=>z>zoom+.004):ZOOMS.findLast(z=>z<zoom-.004))??hold(zoom);
/** One notch of a wheel is a sixth, and the small steps of a touchpad are as small as they come. */
export const wheelZoom=(zoom,{deltaY,deltaMode=0})=>hold(zoom*Math.exp(-Math.max(-16,Math.min(16,deltaY*[1,16,100][deltaMode]))*.01));
/** From the measure of the nodes to that of the field that is scrolled, and back. Before it there may be some empty room, see `pad`. */
export const outer=(x,zoom)=>DOCK+(x-DOCK)*zoom;
export const inner=(x,zoom)=>DOCK+(x-DOCK)/zoom;
/** Whether one of the boxes ends under a corner of this size when the end of the field is in view. */
export const cornered=(boxes,zoom,width,height,corner)=>!!corner&&boxes.some(b=>outer(b.x+b.width,zoom)>width-corner.width&&(b.y+b.height)*zoom>height-corner.height);
/** The largest size at which all of `size` is seen in a field, at most the usual one. The map covers none of the boxes then. */
export function fitZoom(boxes,size,field,corner=null){
  const into=(width,height)=>Math.min(1,(width-DOCK)/(size.width-DOCK),height/size.height);
  const whole=into(field.width,field.height);
  const zoom=cornered(boxes,whole,field.width,field.height,corner)?Math.max(into(field.width-corner.width,field.height),into(field.width,field.height-corner.height)):whole;
  return hold(Math.floor(zoom*100+1e-6)/100);
}

const KEY='pixel-vfx-studio.graph-map';
/**
 * `root` gets the size as --zoom, `field` is scrolled and `body` is what is scrolled in it. `drawn` is called when something else is to be seen.
 * `bar` holds the buttons for it and `map` is laid over a corner of the field.
 */
export function createGraphView({root,field,body,drawn}){
  let zoom=1,aim=1,size={width:DOCK+1,height:1},boxes=[],live=false,wanted=true;
  // The wheel keeps the spot under the pointer where it is, even if that takes some empty room before the first node (`pad`) or behind the last (`kept`).
  let pad={x:0,y:0},kept=null;
  try{wanted=localStorage.getItem(KEY)!=='off';}catch{}
  const bar=el('div','graph-zoom'),part=(id,text,title,act)=>{
    const b=el('button','',text);
    b.id=id;b.title=title;b.setAttribute('aria-label',title);b.onclick=act;bar.append(b);
    return b;
  };
  bar.setAttribute('role','group');bar.setAttribute('aria-label','노드 화면 배율');
  const less=part('graph-smaller','−','노드 화면 축소 · 노드 위에서 Ctrl+휠',()=>zoomTo(stepZoom(zoom,-1)));
  const now=el('output','','100%');
  now.id='graph-percent';now.setAttribute('aria-label','노드 화면 배율');bar.append(now);
  const more=part('graph-larger','＋','노드 화면 확대 · 노드 위에서 Ctrl+휠',()=>zoomTo(stepZoom(zoom,1)));
  const usual=part('graph-usual','100%로','노드 화면을 원래 크기로 되돌리기',()=>zoomTo(1));
  const whole=part('graph-whole','전체 보기','모든 노드가 들어오는 크기로 맞추기',fit);
  const toggle=part('graph-map-toggle','','',()=>showMap(!wanted));
  const map=createGraphMap({
    go(x,y){field.scrollLeft=(x-DOCK)*zoom+pad.x;field.scrollTop=y*zoom+pad.y;},
    by(x,y){field.scrollBy(x,y);},
    wheel(event){turn(event,middle());},
    hide(){showMap(false);toggle.focus({preventScroll:true});}
  });

  // The field without its bars, which come and go.
  const room=()=>({width:field.offsetWidth-2*field.clientLeft,height:field.offsetHeight-2*field.clientTop});
  const corner=()=>map.node.hidden?null:{width:map.node.offsetWidth+20,height:map.node.offsetHeight+20};
  const middle=()=>({x:DOCK+(field.clientWidth-DOCK)/2,y:field.clientHeight/2});
  /** What is seen beside the moments, in the measure of the nodes. */
  const seen=()=>({x:DOCK+(field.scrollLeft-pad.x)/zoom,y:(field.scrollTop-pad.y)/zoom,width:Math.max(0,field.clientWidth-DOCK)/zoom,height:field.clientHeight/zoom});

  /** As much to scroll as there is, and enough of it that a node can always be brought out from under the map. `growing`: something is being
   *  dragged, and what is there does not get less. */
  function resize(growing=false,fresh=false){
    const all=room(),under=corner();
    // Empty room that has been scrolled out of view is not needed any more.
    if(!fresh&&(pad.x||pad.y)){
      const x=Math.min(pad.x,field.scrollLeft),y=Math.min(pad.y,field.scrollTop);
      if(x||y){pad={x:pad.x-x,y:pad.y-y};kept=kept&&[kept[0]-x,kept[1]-y];field.scrollLeft-=x;field.scrollTop-=y;}
    }
    let width=Math.max(outer(size.width,zoom)+pad.x,all.width),height=Math.max(size.height*zoom+pad.y,all.height);
    if(cornered(boxes,zoom,width-pad.x,height-pad.y,under))width+=under.width;
    if(kept){
      if(!fresh)kept=[Math.min(kept[0],field.scrollLeft+field.clientWidth),Math.min(kept[1],field.scrollTop+field.clientHeight)];
      if(kept[0]<=width&&kept[1]<=height)kept=null;
      else{width=Math.max(width,kept[0]);height=Math.max(height,kept[1]);}
    }
    if(growing){width=Math.max(width,body.offsetWidth);height=Math.max(height,body.offsetHeight);}
    // The field itself is as large as it is: a bar must not come up only because the other one took some of its room.
    body.style.width=width>all.width?width+'px':'';body.style.height=height>all.height?height+'px':'';
    for(const [key,value] of [['--pad-x',pad.x],['--pad-y',pad.y],['--bar-right',all.width-field.clientWidth],['--bar-bottom',all.height-field.clientHeight]])root.style.setProperty(key,value+'px');
  }
  function show(){
    let dot=16*zoom;
    while(dot<11)dot*=2;
    for(const [key,value] of [['--zoom',zoom],['--dot',dot+'px'],['--thick',zoom<1?1/Math.sqrt(zoom):1]])root.style.setProperty(key,value);
    root.classList.toggle('far',zoom<FAR);root.classList.toggle('tiny',zoom<TINY);
    now.textContent=Math.round(zoom*100)+'%';
    less.disabled=!live||zoom<=LEAST;more.disabled=!live||zoom>=MOST;usual.disabled=!live||zoom===1;whole.disabled=!live;
  }
  // The field scrolls by whole pixels. While the wheel turns over one spot, what lies there is not measured again, or it would drift a little every time.
  let spot=null;
  /** Another size. The spot of the field that is given stays where it is seen, `firm` even if there is nothing to scroll. */
  function zoomTo(next,at=middle(),{exact=next,firm=false}={}){
    aim=exact;
    if(next===zoom)return;
    const same=spot&&spot.at.x===at.x&&spot.at.y===at.y&&spot.left===field.scrollLeft&&spot.top===field.scrollTop;
    const x=same?spot.x:inner(field.scrollLeft-pad.x+at.x,zoom),y=same?spot.y:(field.scrollTop-pad.y+at.y)/zoom;
    zoom=next;show();
    let left=outer(x,zoom)-at.x,top=y*zoom-at.y;
    const need={x:Math.max(0,-left),y:Math.max(0,-top)};
    pad=firm?need:{x:Math.min(need.x,pad.x),y:Math.min(need.y,pad.y)};
    left=Math.max(0,left+pad.x);top=Math.max(0,top+pad.y);
    kept=[Math.ceil(left)+field.clientWidth,Math.ceil(top)+field.clientHeight];
    resize(false,true);
    field.scrollLeft=left;field.scrollTop=top;
    drawn();
    spot=firm?{at,x,y,left:field.scrollLeft,top:field.scrollTop}:null;
  }
  function fit(){
    aim=zoom=fitZoom(boxes,size,room(),corner());
    show();home();drawn();
    return outer(size.width,zoom)<=room().width&&size.height*zoom<=room().height;
  }
  /** Back to where the first nodes stand beside the moments. */
  function home(){
    pad={x:0,y:0};kept=null;
    resize();field.scrollLeft=field.scrollTop=0;
  }
  function turn(event,at){
    // The size of the page stays as it is, even where the nodes cannot get any larger.
    event.preventDefault();
    if(!live)return;
    const next=wheelZoom(aim,event);
    zoomTo(Math.abs(next-1)<.02?1:Math.round(next*100)/100,at,{exact:next,firm:true});
  }
  field.addEventListener('wheel',event=>{
    if(!event.ctrlKey&&!event.metaKey)return;
    const r=field.getBoundingClientRect();
    turn(event,{x:Math.max(DOCK,event.clientX-r.left-field.clientLeft),y:event.clientY-r.top-field.clientTop});
  },{passive:false});

  // The middle button takes hold of the field itself.
  let pan=null;
  field.addEventListener('mousedown',event=>{if(event.button===1)event.preventDefault();});
  field.addEventListener('pointerdown',event=>{
    if(event.button!==1||pan)return;
    pan={id:event.pointerId,x:event.clientX+field.scrollLeft,y:event.clientY+field.scrollTop};
    field.setPointerCapture(pan.id);root.classList.add('panning');
  });
  field.addEventListener('pointermove',event=>{
    if(pan?.id!==event.pointerId)return;
    if(!(event.buttons&4))return letGo();
    field.scrollLeft=pan.x-event.clientX;field.scrollTop=pan.y-event.clientY;
  });
  const letGo=()=>{
    if(!pan)return;
    if(field.hasPointerCapture(pan.id))field.releasePointerCapture(pan.id);
    pan=null;root.classList.remove('panning');
  };
  field.addEventListener('pointerup',letGo);field.addEventListener('lostpointercapture',letGo);window.addEventListener('blur',letGo);

  function mark(){
    map.node.hidden=!wanted||!live;
    toggle.textContent=wanted?'미니맵 숨기기':'미니맵 보기';toggle.disabled=!live;
    toggle.setAttribute('aria-pressed',String(wanted));
    toggle.title=wanted?'노드를 가리면 숨기세요. 이 단추로 다시 봅니다.':'모든 노드와 지금 보이는 곳을 작은 지도로 봅니다.';
    toggle.setAttribute('aria-label',toggle.textContent);
  }
  function showMap(on){
    wanted=on;
    try{localStorage.setItem(KEY,on?'on':'off');}catch{}
    mark();resize();drawn();
  }
  show();mark();
  return {bar,map:map.node,home,resize,seen,get zoom(){return zoom;},
    /** Where an event is, in the measure of the nodes. */
    at({clientX,clientY}){const r=body.getBoundingClientRect();return {x:inner(clientX-r.left-pad.x,zoom),y:(clientY-r.top-pad.y)/zoom};},
    /** What there is: the size of all of it and the boxes of the nodes and groups. Without any there is nothing to look at more closely. */
    extent(next,all,{growing=false,any=true}={}){
      size=next;boxes=all;
      if(live!==any){
        live=any;
        if(!any)zoom=aim=1,pad={x:0,y:0},kept=null;
        show();mark();
      }
      resize(growing);
    },
    drawMap(what){
      if(!map.node.hidden)map.draw({...what,left:DOCK-pad.x/zoom,top:-pad.y/zoom,right:inner(body.offsetWidth-pad.x,zoom),bottom:(body.offsetHeight-pad.y)/zoom,seen:seen()});
    },
    /** The part of the page that the map covers. */
    get covered(){return map.node.hidden?null:map.node.getBoundingClientRect();}};
}
