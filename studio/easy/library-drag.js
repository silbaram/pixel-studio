import {el} from './graph-cards.js';
import {dragGesture} from './edit-gesture.js';
import {dropLayer} from './node-drop.js';

/**
 * Materials that are dragged from the library to the nodes. A press on a card stays the preview and the ＋ adds as before. What letting go would do
 * is said all the way, and the work changes once, when that has been allowed.
 * `carried(box)` gives {title, thumb, make} of a card, and `closed()` why nothing can be added now, if so.
 */
export function bindLibraryDrag(root,{read,title,carried,closed,graph,add,notice}){
  let drag=null,ghost=null,paging=0;
  const planFor=to=>{
    const why=closed();
    return why?{refusal:why}:to?dropLayer(read().doc,drag.make,to,title):null;
  };
  const keyOf=to=>to?to.key??to.id??(to.group?'@'+to.group:'at '+(to.near??'')):'';
  function show(event){
    const to=closed()?null:graph.under(event),key=keyOf(to);
    // The spot goes with the pointer, but what a layer there would be stays the same.
    if(key!==drag.key){drag.key=key;drag.plan=planFor(to);}
    const {plan}=drag;
    ghost.words.textContent=plan?.refusal??plan?.text??'노드 화면의 빈 곳, 발사·비행·충돌, 묶음 제목, 다른 레이어에 놓으세요. Esc 취소';
    ghost.node.classList.toggle('no',!!plan?.refusal);ghost.node.classList.toggle('yes',!!plan&&!plan.refusal);
    const {offsetWidth:w,offsetHeight:h}=ghost.node;
    ghost.node.style.left=Math.max(4,Math.min(innerWidth-w-4,event.clientX+16))+'px';
    ghost.node.style.top=(event.clientY+20+h>innerHeight?Math.max(4,event.clientY-h-14):event.clientY+20)+'px';
    graph.aim(event,to,plan,show);
    page(event);
  }
  /** The nodes may lie below what is seen of the page. */
  function page(event){
    cancelAnimationFrame(paging);
    const by=event.clientY>innerHeight-26?9:event.clientY<26?-9:0,at=scrollY;
    if(!by)return;
    paging=requestAnimationFrame(()=>{scrollBy(0,by);if(drag&&scrollY!==at)show(event);});
  }
  function finish(){
    cancelAnimationFrame(paging);
    ghost.node.remove();ghost=drag=null;
    root.classList.remove('carrying');
    graph.aim(null);
  }
  const at=({clientX,clientY})=>({clientX,clientY});
  return dragGesture(root,event=>{
    const box=event.target.closest('.library-card');
    if(!box||event.target.closest('.library-add'))return null;
    return {
      begin(){
        drag={...carried(box),key:null,plan:null};
        const node=el('div','carried-material'),art=el('span','carried-art'),text=el('span','carried-text'),words=el('span');
        art.append(drag.thumb);text.append(el('b','',drag.title),words);node.append(art,text);
        ghost={node,words};
        document.body.append(node);
        root.classList.add('carrying');
      },
      move:e=>show(at(e)),
      end(e){
        const to=closed()?null:graph.under(e),plan=planFor(to);
        finish();
        if(!plan)notice('추가하지 않았습니다. 노드 화면의 빈 곳이나 노드 위에 놓으세요.');
        else if(plan.refusal)notice('추가하지 않았습니다. '+plan.refusal);
        else add(plan);
      },
      cancel(){finish();notice('끌어 놓기를 취소했습니다. 추가된 레이어는 없습니다.');}
    };
  });
}
