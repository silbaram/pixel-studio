import {pickMaterial,wholeEffects} from '../materials/revisions.js';
import {composite} from '../../upstream/src/core/fx.js';
import {roles,getMaterial} from '../../src/effects/material-parts/catalog.js';
import {categoryOptions,thumbnail,paginate,groupCount,optionBadge,variantControl} from '../materials/browse.js';
import {searchMaterialGroups,switchBundleVariant} from '../materials/variants.js';
import {newBundle,createBundlePlayer,peakOf} from '../../src/effects/material-parts/bundle.js';
import {loadShelf} from '../materials/storage.js';
import {receiveSelection} from '../materials/transfer.js';
import {template} from '../materials/picker-template.js';
import {adjustMaterial,holdQuality,qualityDescription,qualityLabel} from '../materials/quality.js';
import {setQuality} from '../../src/effects/material-parts/quality.js';
import {setEdition} from '../../src/effects/material-parts/editions.js';
import {editionControl,editionLabel} from '../materials/editions.js';

const element=(tag,text)=>{
  const node=document.createElement(tag);
  if(text!==undefined)node.textContent=text;
  return node;
};
export function partThumb(p){
  const art=element('span');
  art.className='part-thumb';
  art.setAttribute('aria-hidden','true');
  thumbnail(art,p);
  if(p.key==='veil')art.classList.add('light-bg');
  return art;
}
// The quick preview and multi-selection dialog use the same frame renderer.
export function createBundlePreview(ui,label='선택 묶음'){
  let player,paint,animation;
  function pause(){
    cancelAnimationFrame(animation);animation=undefined;
    ui('play').textContent='▶';ui('play').setAttribute('aria-label',label+' 재생');
  }
  function play(){
    if(animation!==undefined){pause();return;}
    ui('play').textContent='Ⅱ';ui('play').setAttribute('aria-label',label+' 정지');
    const start=performance.now();
    function tick(now){
      const frame=Math.floor(Math.max(0,now-start)*30/1000)%player.frames;
      if(frame!==+ui('time').value)paint(frame);
      animation=requestAnimationFrame(tick);
    }
    animation=requestAnimationFrame(tick);
  }
  function preview(bundle){
    pause();player=paint=null;bind();
    const canvas=ui('preview'),first=bundle.layers.find(l=>!l.hidden);
    canvas.hidden=ui('playback').hidden=!first;
    ui('empty').hidden=!!first;
    if(!first){
      ui('empty').textContent=bundle.layers.length?'모든 재료가 숨김 상태입니다':'카드를 눌러 재료를 선택하세요';
      return;
    }
    player=createBundlePlayer(bundle);
    const {w,h,left,top}=player.view;
    canvas.width=w;canvas.height=h;
    canvas.parentElement.classList.toggle('light-bg',bundle.layers.some(l=>!l.hidden&&getMaterial(l.id).key==='veil'));
    const ctx=canvas.getContext('2d'),image=ctx.createImageData(player.frame.w,player.frame.h);
    ui('time').max=player.frames-1;
    paint=index=>{
      composite(player.render(index),image.data);
      ctx.putImageData(image,-left,-top);
      ui('time').value=index;
      ui('position').value=(index/30).toFixed(2)+'초';
    };
    paint(peakOf(bundle,first));
  }
  // Another player can share these controls: whoever shows something has them.
  function bind(){
    ui('play').onclick=play;
    ui('time').oninput=()=>{pause();paint(+ui('time').value);};
  }
  bind();
  return {preview,play,pause,stop(){pause();player=paint=null;}};
}

export function createLibraryPicker(accept,capacity=16){
  const ui=id=>document.getElementById('part-'+id);
  let dialog,doc,mode,bundle,shelf,bundles,favoritesOnly,used,player;
  const advanced=()=>mode.type==='compose';
  const replacing=()=>mode.type==='replace';
  function choose(p){
    const existing=bundle.layers.find(l=>l.id===p.id);
    if(existing)bundle.layers=bundle.layers.filter(l=>l!==existing);
    else{
      if(replacing())bundle=newBundle();
      bundle.layers.push(pickMaterial(p.id));
    }
    if(!bundle.layers.length)bundle=newBundle();
    ui('saved').value='';
    update();
  }
  function results(){
    const list=searchMaterialGroups({search:ui('search').value,role:ui('role').value,category:ui('category').value,
      favorites:favoritesOnly?shelf.favorites:null});
    ui('count').textContent=groupCount(list)+(replacing()?' · 한 개를 골라 교체하세요':'');
    paginate(list.items,[ui('pages')],drawCards);
  }
  function drawCards(list){
    const grid=ui('grid');
    grid.replaceChildren();
    for(const p of list){
      const card=element('button');
      card.dataset.id=p.id;
      card.setAttribute('aria-pressed',String(bundle.layers.some(l=>l.id===p.id)));
      card.onclick=()=>choose(p);
      card.append(partThumb(p),element('strong',p.label),element('small',p.title+' · '+p.roleName));
      optionBadge(card,p);
      grid.append(card);
    }
    if(!list.length)grid.append(element('p',favoritesOnly?'조건에 맞는 즐겨찾기가 없습니다.':'검색어나 역할을 바꿔 보세요.'));
    grid.scrollTop=0;
  }
  function update(){
    const n=bundle.layers.length,limit=replacing()?1:capacity-used;
    for(const card of ui('grid').querySelectorAll('button'))
      card.setAttribute('aria-pressed',String(bundle.layers.some(l=>l.id===card.dataset.id)));
    ui('selected').textContent='선택 '+n+'개';
    ui('clear').disabled=!n;
    const list=ui('list');
    list.replaceChildren();
    for(const [index,layer] of bundle.layers.entries()){
      const p=getMaterial(layer.id),row=element('div'),remove=element('button','×');
      remove.setAttribute('aria-label',p.title+' '+p.label+' 빼기');
      remove.onclick=()=>choose(p);
      row.append(element('span',p.label),element('small',p.title+(layer.hidden?' · 숨김':'')+
        (layer.edition?' · '+editionLabel(p.id,layer.edition):'')+
        (layer.delay?' · +'+layer.delay+'f':'')),remove);
      const control=variantControl(p,next=>{
        switchBundleVariant(bundle.layers,index,next);
        ui('saved').value='';
        update();
        list.children[index].querySelector('select').focus();
      },bundle.layers);
      if(control)row.append(control);
      const edition=editionControl(p.id,p.title+' '+p.label,layer.edition,id=>{
        setEdition(layer,id);ui('saved').value='';update();
        list.children[index].querySelector('.edition-control select')?.focus();
      });
      if(edition)row.append(edition);
      if(qualityDescription(p.id)){
        const adjust=element('button',qualityLabel(layer.quality));
        adjust.className='adjust-quality'+(layer.quality?' enhanced':'');
        adjust.setAttribute('aria-label',p.label+' 보정 강도 조절');
        adjust.onclick=()=>{
          player.pause();
          adjustMaterial(bundle,p,q=>{
            setQuality(layer,q);ui('saved').value='';update();
          });
        };
        row.insertBefore(adjust,remove);
        const held=holdQuality(adjust,p.id,layer);
        if(held)remove.after(held);
      }
      list.append(row);
    }
    ui('hint').textContent=replacing()?'선택한 줄의 구간, 배치, 표시와 시간을 유지합니다.':
      (bundle.timing==='active'?'바로 시작':'원본 시점 유지')+' · 재료마다 한 줄씩 추가됩니다.';
    ui('apply').textContent=replacing()?'선택한 줄 교체':n?n+'개 추가':'선택 추가';
    ui('apply').disabled=!n||n>limit;
    ui('new').disabled=!n||n>capacity;
    const status=ui('status');
    status.textContent=replacing()?'한 개만 선택할 수 있어요':n>limit?'현재 작업에 '+limit+'개까지 추가 가능 · '+(n-limit)+'개를 빼세요':
      '적용 후 '+(used+n)+' / '+capacity+(advanced()?'그룹':'개');
    status.classList.toggle('warning',n>limit);
    player.preview(bundle);
  }
  async function apply(type){
    player.pause();
    try{
      const target={...mode,type,stage:ui('stage').value};
      if(await accept(doc,target,bundle))dialog.close();
    }catch(e){ui('status').textContent=e.message;ui('status').classList.add('warning');}
  }
  function init(){
    dialog=ui('library');
    dialog.innerHTML=template;
    player=createBundlePreview(ui);
    dialog.onclose=()=>{if(!dialog.open){player.stop();doc=shelf=bundles=null;}};
    for(const [id,name] of Object.entries(roles))ui('role').add(new Option(name,id));
    ui('close').onclick=()=>dialog.close();
    categoryOptions(ui('category'));
    ui('search').oninput=ui('role').onchange=ui('category').onchange=results;
    ui('fav').onclick=()=>{
      favoritesOnly=!favoritesOnly;
      ui('fav').setAttribute('aria-pressed',String(favoritesOnly));
      results();
    };
    ui('saved').onchange=()=>{
      const key=ui('saved').value;
      bundle=key?structuredClone(bundles[Number(key)]):newBundle();
      update();
    };
    ui('clear').onclick=()=>{ui('saved').value='';bundle=newBundle();update();};
    ui('apply').onclick=()=>apply(mode.type);
    ui('new').onclick=()=>apply('new');
  }
  function open(original,request={type:'add'},token){
    if(!dialog)init();
    doc=original;mode=request;bundle=newBundle();favoritesOnly=false;
    used=advanced()?mode.used:doc.cues.length;
    const layers=doc?.scene?.type==='layers';
    ui('context').textContent=advanced()?'고급 효과 편집기':layers?'VFX 제작':'스킬 제작';
    ui('heading').textContent=advanced()?'재료 라이브러리':'여러 재료 골라 담기';
    ui('new').textContent=advanced()?'새 효과로 열기':layers?'새 레이어 작업으로 열기':'새 단발 조립으로 열기';
    ui('search').value=ui('role').value=ui('category').value='';
    ui('fav').setAttribute('aria-pressed','false');
    let warning='';
    try{shelf=loadShelf(localStorage);}
    catch{shelf={items:[],favorites:new Set()};warning='저장된 묶음을 읽을 수 없습니다.';}
    if(shelf.damaged)warning='손상된 보관 항목 '+shelf.damaged+'개를 제외했습니다.';
    const saved=ui('saved');
    bundles=[];
    saved.replaceChildren(new Option('직접 선택',''));
    function add(name,item){
      saved.add(new Option(name+' · '+item.layers.length+'개',String(bundles.length)));
      bundles.push(item);
    }
    if(token&&token!=='1'){
      try{bundle=receiveSelection(sessionStorage,token);add('전달받은 재료',structuredClone(bundle));saved.value='0';}
      catch(e){warning=e.message;}
    }
    if(shelf.draft?.layers.length)add('지금 담은 재료',shelf.draft);
    for(const {bundle:item} of shelf.items)add('내 묶음 · '+item.name,item);
    // Effects without an entry of their own in the editor. No group of the advanced one holds them.
    if(!advanced())for(const item of wholeEffects())add('효과 전체 · '+item.name,item);
    // One whole effect to choose from, when all of it is too much for one work.
    if(mode.whole){
      const at=bundles.findIndex(b=>b.layers.length&&b.layers.every(l=>l.id.startsWith(mode.whole+'#')));
      if(at>=0){bundle=structuredClone(bundles[at]);saved.value=String(at);}
    }
    ui('stage').replaceChildren(...(mode.routes??[]).map(s=>new Option(s.label,s.id)));
    ui('stage').value=mode.stage??'impact';
    ui('saved').parentElement.hidden=ui('new').hidden=replacing();
    ui('route').hidden=replacing()||advanced()||layers;
    results();update();
    if(warning)ui('status').textContent=warning;
    dialog.showModal();
    dialog.scrollTop=0;
  }
  return {open,get active(){return !!dialog?.open;},close(){dialog?.close();}};
}
