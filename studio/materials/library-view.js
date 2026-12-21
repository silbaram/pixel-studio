import {categories,materialCatalog,getMaterial} from '../../src/effects/material-parts/catalog.js';
import {baseOf} from './variants.js';
import {thumbnail} from './browse.js';

const $=id=>document.getElementById(id);
const covers={
  lightning:'plasma-ball#line',ice:'ice-shatter#shape',fire:'campfire#flame-tongue',
  water:'splash#crown',explosions:'big-explosion#plume',arcane:'portal#paint',
  impacts:'hit-spark#cross',holy:'heal#heart',shadow:'curse#skull',
  nature:'leaf-storm#leaves',weather:'aurora#plane-color',spawn:'egg-hatch#paint',
  moves:'fireball-throw#cue-fireball',melee:'sword-slash#draw-slash',projectiles:'energy-disc#paint',
  scifi:'energy-core#core',status:'charmed#icon',ui:'coin-collect#coin',
  pickups:'gem-spin#pixels',transitions:'pixel-dissolve#plane-color',critters:'slime#pixels'
};

// Count unique cards within each category, including variants shared across categories.
export function categoryGallery(){
  const track=$('groups'), select=$('category');
  const previous=$('previous-group'), next=$('next-group');
  const totals=new Map(), buttons=new Map();
  for(const part of materialCatalog){
    if(!totals.has(part.category))totals.set(part.category,new Set());
    totals.get(part.category).add(baseOf(part).id);
  }
  const load=new IntersectionObserver(entries=>{
    for(const {target,isIntersecting} of entries){
      if(!isIntersecting)continue;
      thumbnail(target.firstElementChild,getMaterial(target.dataset.cover));
      load.unobserve(target);
    }
  },{root:track,rootMargin:'0px 100px'});
  function focusTile(tile){
    for(const item of buttons.values())item.tabIndex=item===tile?0:-1;
  }
  track.addEventListener('keydown',e=>{
    if(e.key!=='ArrowLeft'&&e.key!=='ArrowRight')return;
    e.stopPropagation();
    e.preventDefault();
    const tile=e.key==='ArrowLeft'?e.target.previousElementSibling:e.target.nextElementSibling;
    if(tile){
      focusTile(tile);
      tile.focus();
    }
  });
  for(const id of new Set([...Object.keys(covers),...Object.keys(categories)])){
    if(!totals.has(id))continue;
    const cover=getMaterial(id+'/'+covers[id])??materialCatalog.find(p=>p.category===id);
    const tile=document.createElement('button');
    tile.dataset.category=id;
    tile.dataset.cover=cover.id;
    const art=document.createElement('span'),count=document.createElement('small');
    art.className='sprite';
    count.textContent=totals.get(id).size+'종';
    tile.append(art,categories[id],count);
    tile.onclick=()=>{
      focusTile(tile);
      select.value=select.value===id?'':id;
      select.dispatchEvent(new Event('change',{bubbles:true}));
    };
    buttons.set(id,tile);
    track.append(tile);
    load.observe(tile);
  }
  function edges(){
    previous.disabled=track.scrollLeft<=1;
    next.disabled=track.scrollLeft+track.clientWidth>=track.scrollWidth-1;
  }
  const move=dir=>track.scrollBy({left:dir*track.clientWidth});
  previous.onclick=()=>move(-1);
  next.onclick=()=>move(1);
  track.addEventListener('scroll',edges,{passive:true});
  new ResizeObserver(edges).observe(track);
  edges();
  let current;
  return id=>{
    if(current===id)return;
    current=id;
    for(const [key,tile] of buttons)tile.setAttribute('aria-pressed',String(key===id));
    const tile=buttons.get(id);
    focusTile(tile??track.firstElementChild);
    if(tile){
      const start=tile.offsetLeft, end=start+tile.offsetWidth;
      if(start<track.scrollLeft||end>track.scrollLeft+track.clientWidth)
        track.scrollLeft=start-(track.clientWidth-tile.offsetWidth)/2;
    }
  };
}

export function viewerControls(step,refresh,search){
  const wide=$('wide'), viewer=$('viewer');
  // Move the original player, keeping the active bundle, frame and playback clock.
  function expand(){
    if(wide.open){wide.close();return;}
    $('wide-title').textContent=$('title').textContent;
    wide.append(viewer);
    wide.showModal();
    if(!$('play').disabled)$('play').focus({preventScroll:true});
  }
  $('expand').onclick=$('collapse').onclick=expand;
  wide.addEventListener('close',()=>{
    $('dock').append(viewer);
    if($('expand').getClientRects().length)$('expand').focus({preventScroll:true});
  });
  $('render-mode').onchange=refresh;
  $('prev').onclick=()=>step(-1);
  $('next').onclick=()=>step(1);
  document.addEventListener('keydown',e=>{
    if(e.defaultPrevented||e.ctrlKey||e.altKey||e.metaKey||e.isComposing)return;
    if(e.target.closest('input,select,textarea,[contenteditable]')||document.querySelector('dialog[open]:not(#wide)'))return;
    if(e.key==='/'&&!wide.open){e.preventDefault();search();return;}
    if(!viewer.getClientRects().length)return;
    if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
      e.preventDefault();
      if(!$('play').disabled)step(e.key==='ArrowLeft'?-1:1);
    }else if(e.key.toLowerCase()==='f'&&!e.repeat){
      e.preventDefault();expand();
    }else if(e.code==='Space'&&(!e.target.closest('a,button,summary')||e.target.matches('.card-open[aria-pressed=true]'))){
      e.preventDefault();
      if(!e.repeat)$('play').click();
    }
  });
}
