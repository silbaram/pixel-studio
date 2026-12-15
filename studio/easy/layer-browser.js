import {pickMaterial} from '../materials/revisions.js';
import {conversionFor} from '../../src/effects/ground-ring-presets.js';
import {roles,getMaterial} from '../../src/effects/material-parts/catalog.js';
import {newBundle} from '../../src/effects/material-parts/bundle.js';
import {categoryOptions,paginate,groupCount,optionBadge,variantControl} from '../materials/browse.js';
import {searchMaterialGroups} from '../materials/variants.js';
import {loadShelf, saveFavorites} from '../materials/storage.js';
import {createBundlePreview, partThumb} from './library-picker.js';
import {adjustMaterial,qualityDescription,qualityLabel} from '../materials/quality.js';
import {setQuality} from '../../src/effects/material-parts/quality.js';
import {createMaterialTabs} from './material-tabs.js';

const $=id=>document.getElementById(id);
const sample=id=>$('sample-'+id);
const text=(tag,content)=>{
  const node=document.createElement(tag);
  node.textContent=content;
  return node;
};

export function createLayerBrowser({read,title,pause,accept,notice,openPreset}){
  const search=$('material-query'),family=$('material-family'),role=$('material-role');
  const grid=$('material-results'),filter=$('material-favorites'),dialog=sample('dialog');
  const player=createBundlePreview(sample,'재료');
  let favorites=new Set(),onlyFavorites=false,selection,matches=[];

  function showPanel(id){
    for(const button of document.querySelectorAll('.layer-tabs button')){
      const panel=button.getAttribute('aria-controls'),current=panel===id;
      button.setAttribute('aria-pressed',String(current));
      $(panel).classList.toggle('inactive-panel',!current);
    }
  }
  for(const button of document.querySelectorAll('.layer-tabs button')){
    button.onclick=()=>showPanel(button.getAttribute('aria-controls'));
  }
  function readFavorites(){
    try{favorites=loadShelf(localStorage).favorites;}
    catch{notice('즐겨찾기를 읽지 못했어요. 재료 검색과 추가는 계속할 수 있습니다.');}
  }
  function displayStar(){
    const saved=favorites.has(selection.part.id);
    sample('star').setAttribute('aria-pressed',String(saved));
    sample('star').textContent=saved?'★ 즐겨찾기':'☆ 즐겨찾기';
  }
  sample('star').onclick=()=>{
    try{
      // Merge changes by the full material ID, including changes in other tabs.
      const next=loadShelf(localStorage).favorites,id=selection.part.id;
      if(favorites.has(id))next.delete(id);else next.add(id);
      saveFavorites(localStorage,next);
      favorites=next;
      displayStar();
      if(onlyFavorites)results(id);
      else selection.card.classList.toggle('favorite',next.has(selection.card.dataset.id));
    }catch{sample('error').textContent='즐겨찾기를 저장할 수 없습니다. 브라우저 저장 공간을 확인하세요.';}
  };
  function preview(part,card,choices=new Map()){
    const {doc,selectedId}=read(),cue=doc.cues.find(c=>c.id===selectedId);
    const bundle=newBundle();
    const layer=choices.get(part.id)??pickMaterial(part.id);
    choices.set(part.id,layer);
    bundle.layers.push(layer);
    pause();
    selection={doc,selectedId,bundle,part,card};
    sample('title').textContent=part.label;
    sample('description').textContent=part.title+' · '+part.roleName+
      (conversionFor(part.id)?' · 기본 설정으로 추가하면 속성에서 지면 고리로 전환할 수 있어요.':'');
    const control=variantControl(part,next=>{
      if(matches.includes(next))showCard(card,next);
      preview(next,card,choices);
    });
    sample('variants').replaceChildren(...(control?[control]:[]));
    const adjust=sample('quality');
    adjust.hidden=!qualityDescription(part.id);
    function updateQuality(){
      adjust.textContent=qualityLabel(layer.quality)+' · 조절';
      adjust.classList.toggle('enhanced',!!layer.quality);
    }
    updateQuality();
    adjust.onclick=()=>{
      player.pause();
      adjustMaterial(bundle,part,q=>{
        setQuality(layer,q);
        updateQuality();
        player.preview(bundle);
      });
    };
    sample('error').textContent='';
    sample('add').disabled=doc.cues.length>=16;
    sample('replace').hidden=!cue;
    sample('help').textContent=cue?(sample('add').disabled?'레이어가 16개라 더 추가할 수 없어요. ':'')+
      '교체하면 「'+title(cue)+'」의 재료와 옵션만 바뀝니다.':'첫 레이어를 추가하면 캔버스에서 바로 재생됩니다.';
    displayStar();
    try{
      player.preview(bundle);
      if(!dialog.open)dialog.showModal();
      else control?.querySelector('select').focus({preventScroll:true});
      if(!matchMedia('(prefers-reduced-motion: reduce)').matches)player.play();
    }catch(error){player.stop();notice('재료를 미리 볼 수 없어요. '+error.message);}
  }
  function apply(type){
    const {doc,selectedId,bundle}=selection;
    try{
      if(accept(doc,{type,cueId:selectedId,stage:'impact'},bundle)){
        dialog.close();
        showPanel('layer-properties');
      }
    }catch(error){sample('error').textContent=error.message;}
  }
  sample('add').onclick=()=>apply('add');
  sample('replace').onclick=()=>apply('replace');
  sample('cancel').onclick=()=>dialog.close();
  dialog.onclose=()=>{if(!dialog.open){player.stop();selection=null;}};

  function showCard(card,part){
    card.type='button';
    card.dataset.id=part.id;
    card.title=part.label+' · '+part.title+' · '+part.roleName;
    card.setAttribute('aria-label',card.title+' 미리보기');
    card.setAttribute('aria-haspopup','dialog');
    card.classList.toggle('favorite',favorites.has(part.id));
    card.replaceChildren(partThumb(part),text('strong',part.label),text('small',part.title+(conversionFor(part.id)?' · 전환 가능':'')));
    optionBadge(card,part);
    card.onclick=()=>preview(part,card);
  }
  function draw(list){
    grid.replaceChildren();
    for(const part of list){
      const card=document.createElement('button');
      showCard(card,part);
      grid.append(card);
    }
    if(!list.length){
      const reset=text('button','전체 재료 보기');
      reset.onclick=()=>{
        search.value=family.value=role.value='';
        onlyFavorites=false;
        results();
        search.focus();
      };
      grid.append(text('p',onlyFavorites&&!favorites.size?'재료를 미리 볼 때 ☆를 누르면 여기에 모아 볼 수 있어요.':'검색 결과가 없습니다. 다른 이름이나 분류로 찾아보세요.'),reset);
    }
    grid.scrollTop=0;
  }
  let catalogTotal;
  function results(initialId){
    const list=searchMaterialGroups({search:search.value,role:role.value,category:family.value,
      favorites:onlyFavorites?favorites:null},initialId);
    matches=list.matches;
    catalogTotal=groupCount(list);
    if(!$('catalog-materials').hidden)$('material-total').textContent=catalogTotal;
    filter.setAttribute('aria-pressed',String(onlyFavorites));
    paginate(list.items,[$('material-pages')],draw,initialId);
  }
  categoryOptions(family);
  for(const [id,label] of Object.entries(roles))role.add(new Option(label,id));
  search.oninput=role.onchange=family.onchange=()=>results();
  filter.onclick=()=>{onlyFavorites=!onlyFavorites;readFavorites();results();};
  window.addEventListener('storage',event=>{
    if(event.key&&!event.key.endsWith('.favorites'))return;
    readFavorites();
    if(selection)displayStar();
    if(catalogTotal)results(grid.querySelector('button[data-id]')?.dataset.id);
  });
  // A link from the audit can narrow the list but never edits the draft.
  const initial=getMaterial(new URLSearchParams(globalThis.location?.search??'').get('material'));
  if(initial)search.value=initial.id;
  const tabs=createMaterialTabs({
    initialCatalog:!!initial,openPreset,
    showCatalog(){
      if(!catalogTotal){readFavorites();results(initial?.id);}
      return catalogTotal;
    }
  });
  $('layer-empty').onclick=()=>{
    showPanel('layer-browser');
    tabs.showBasic();
  };
  showPanel(!initial&&read().doc.cues.length?'layer-properties':'layer-browser');
  return {showPanel,get active(){return dialog.open;},close(){dialog.close();player.stop();}};
}
