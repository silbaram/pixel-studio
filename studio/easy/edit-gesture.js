/** One primary pointer owns one transaction. The capture element must be stable
 * even if controls inside it are updated during a drag. */
export function pointerGesture(root, onStart) {
  let active=null;
  function finish(event,cancelled) {
    if(!active || (event.pointerId!=null && event.pointerId!==active.id))return;
    const drag=active;
    active=null;
    root.classList.remove('dragging');
    if(root.hasPointerCapture(drag.id))root.releasePointerCapture(drag.id);
    if(cancelled)drag.cancel?.();
    else drag.end?.(event);
  }
  const cancel=()=>finish({},true);
  root.addEventListener('pointerdown',event=>{
    if(active||!event.isPrimary||event.button!==0)return;
    const drag=onStart(event);
    if(!drag)return;
    event.preventDefault();
    active={...drag,id:event.pointerId};
    root.setPointerCapture(event.pointerId);
    root.classList.add('dragging');
  });
  root.addEventListener('pointermove',event=>{
    if(active?.id===event.pointerId)active.move(event);
  });
  root.addEventListener('pointerup',e=>finish(e,false));
  root.addEventListener('pointercancel',e=>finish(e,true));
  root.addEventListener('lostpointercapture',e=>finish(e,true));
  document.addEventListener('keydown',event=>{
    if(!active)return;
    if(event.key==='Escape'||((event.ctrlKey||event.metaKey)&&event.key.toLowerCase()==='z')){
      event.preventDefault();
      event.stopImmediatePropagation();
      cancel();
    }
  },true);
  window.addEventListener('blur',cancel);
  window.addEventListener('pagehide',cancel);
  return cancel;
}

/** A press that becomes a drag once it has moved a little. Until then it stays what it was, so that buttons under it get their click; after it
 *  they do not. `onStart` gives {begin, move, end, cancel}, or nothing where no drag begins. Touch keeps scrolling. */
export function dragGesture(root,onStart,slack=4) {
  let active=null,mute=false;
  function finish(event,cancelled) {
    if(!active||(event.pointerId!=null&&event.pointerId!==active.id))return;
    const {id,drag,moved}=active;
    active=null;
    if(!moved)return;
    if(root.hasPointerCapture(id))root.releasePointerCapture(id);
    if(cancelled)drag.cancel();
    else drag.end(event);
  }
  const cancel=()=>finish({},true);
  document.addEventListener('pointerdown',()=>{mute=false;},true);
  document.addEventListener('click',event=>{
    if(!mute||!event.detail)return;
    mute=false;event.preventDefault();event.stopImmediatePropagation();
  },true);
  root.addEventListener('dragstart',event=>event.preventDefault());
  root.addEventListener('pointerdown',event=>{
    if(active||!event.isPrimary||event.button!==0||event.pointerType==='touch')return;
    const drag=onStart(event);
    if(drag)active={drag,id:event.pointerId,x:event.clientX,y:event.clientY,moved:false};
  });
  // The pointer may have left the element before it has moved far enough.
  document.addEventListener('pointermove',event=>{
    if(active?.id!==event.pointerId)return;
    if(!active.moved){
      if(!event.buttons){active=null;return;}
      if(Math.hypot(event.clientX-active.x,event.clientY-active.y)<slack)return;
      active.moved=mute=true;
      root.setPointerCapture(event.pointerId);
      active.drag.begin(event);
    }
    active?.drag.move(event);
  });
  document.addEventListener('pointerup',e=>finish(e,false));
  document.addEventListener('pointercancel',e=>finish(e,true));
  root.addEventListener('lostpointercapture',e=>finish(e,true));
  document.addEventListener('keydown',event=>{
    if(!active?.moved)return;
    if(event.key==='Escape'||((event.ctrlKey||event.metaKey)&&event.key.toLowerCase()==='z')){
      event.preventDefault();
      event.stopImmediatePropagation();
      cancel();
    }
  },true);
  window.addEventListener('blur',cancel);
  window.addEventListener('pagehide',cancel);
  return cancel;
}
