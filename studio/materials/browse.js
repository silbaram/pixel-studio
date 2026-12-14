import {thumbnailGrid} from '../../src/effects/material-parts/generated/frames.js';
import {categories} from '../../src/effects/material-parts/catalog.js';

const pageSize=24;
export function categoryOptions(select){
  for(const [id,name] of Object.entries(categories))select.add(new Option(name,id));
}
export function thumbnail(node,item){
  const {perPage,steps}=thumbnailGrid;
  const sheet=Math.floor(item.row/perPage);
  const path='../thumbnails/material-parts'+(sheet?'-'+sheet:'')+'.png';
  node.style.backgroundImage='url("'+new URL(path,import.meta.url).href+'")';
  node.style.backgroundSize=(steps+1)*100+'% '+perPage*100+'%';
  node.style.setProperty('--row',item.row%perPage/(perPage-1)*100+'%');
}

// Render only a page of sprite sheets. Selection and favorites stay keyed by
// the full source and pass ID, even while their cards are off screen.
export function paginate(items,navs,render,initialId){
  const total=Math.ceil(items.length/pageSize);
  const controls=navs.map(nav=>{
    nav.replaceChildren();nav.hidden=total<2;
    const prev=document.createElement('button'),next=document.createElement('button');
    const select=document.createElement('select');
    prev.textContent='‹ 이전';next.textContent='다음 ›';
    select.setAttribute('aria-label','재료 페이지 선택');
    for(let i=0;i<total;i++)select.add(new Option((i+1)+' / '+total,i));
    nav.append(prev,select,next);
    return {prev,next,select};
  });
  function draw(index,scroll){
    for(const {prev,next,select} of controls){
      prev.disabled=index===0;next.disabled=index>=total-1;
      select.value=String(index);
      prev.onclick=()=>draw(index-1,true);next.onclick=()=>draw(index+1,true);
      select.onchange=()=>draw(+select.value,true);
    }
    render(items.slice(index*pageSize,(index+1)*pageSize));
    if(scroll&&navs.length>1)navs[0].scrollIntoView({block:'center'});
  }
  draw(Math.floor(Math.max(0,items.findIndex(p=>p.id===initialId))/pageSize),false);
}
