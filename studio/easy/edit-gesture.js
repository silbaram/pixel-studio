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
