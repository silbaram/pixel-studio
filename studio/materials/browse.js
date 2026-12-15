import {thumbnailGrid} from '../../src/effects/material-parts/generated/frames.js';
import {categories} from '../../src/effects/material-parts/catalog.js';
import {variantsOf} from './variants.js';

export function groupCount({items,matches}){
  const count=n=>n.toLocaleString('ko-KR');
  return count(items.length)+'종'+(matches.length>items.length?' · 옵션 포함 '+count(matches.length)+'개':'');
}

export function optionBadge(card,part){
  const n=variantsOf(part).length;
  if(n===1)return;
  const badge=document.createElement('span');
  badge.className='variant-badge';
  badge.textContent='옵션 '+n;
  card.append(badge);
  if(card.hasAttribute('aria-label'))card.setAttribute('aria-label',card.getAttribute('aria-label')+' · 옵션 '+n+'개');
}

export function variantControl(part,onChoose,layers=[]){
  const variants=variantsOf(part);
  if(variants.length===1)return null;
  const label=document.createElement('label'),select=document.createElement('select');
  label.className='variant-control';
  label.textContent='재료 옵션 '+variants.length+'개';
  select.setAttribute('aria-label',part.title+' '+part.label+' 재료 옵션');
  const taken=new Set(layers.map(l=>l.id));
  for(const p of variants){
    const disabled=p!==part&&taken.has(p.id);
    const option=new Option(p.title+' · '+p.label+(disabled?' (담음)':''),p.id);
    option.disabled=disabled;
    select.add(option);
  }
  select.value=part.id;
  select.onchange=()=>{
    const next=variants.find(p=>p.id===select.value);
    if(!next||taken.has(next.id)||onChoose(next)===false)select.value=part.id;
  };
  label.append(select);
  return label;
}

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
export function paginate(items,navs,render,initialId,{size=pageSize,label='재료 페이지 선택'}={}){
  const total=Math.ceil(items.length/size);
  const controls=navs.map(nav=>{
    nav.replaceChildren();nav.hidden=total<2;
    const prev=document.createElement('button'),next=document.createElement('button');
    const select=document.createElement('select');
    prev.textContent='‹ 이전';next.textContent='다음 ›';
    select.setAttribute('aria-label',label);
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
    render(items.slice(index*size,(index+1)*size));
    if(scroll&&navs.length>1)navs[0].scrollIntoView({block:'center'});
  }
  draw(Math.floor(Math.max(0,items.findIndex(p=>p.id===initialId))/size),false);
}
