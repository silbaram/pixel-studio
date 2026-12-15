import {materialById,personalMaterials} from '../../src/effects/stage-materials.js';
import {listPresets,presetCue,presetPrefix} from '../materials/preset-library.js';
import {paginate} from '../materials/browse.js';
import {materialThumb} from './material-editor.js';

const $=id=>document.getElementById(id);
function node(tag,label){
  const el=document.createElement(tag);
  el.textContent=label;
  return el;
}

// Switching sources never changes the composition or resets the catalog.
export function createMaterialTabs({initialCatalog,showCatalog,openPreset}){
  const tabs=[...$('material-tabs').querySelectorAll('[role=tab]')];
  const total=$('material-total'),query=$('saved-material-query');
  const grid=$('saved-material-results'),pages=$('saved-material-pages');
  const warning=$('saved-material-warning');
  let items=[];

  function showBasic(){
    select($('tab-basic'));
    $('tab-basic').focus();
  }
  function draw(list){
    grid.replaceChildren();
    grid.scrollTop=0;
    if(!list.length){
      const empty=node('div','');
      empty.className='saved-empty';
      if(items.length){
        empty.append(node('strong','일치하는 재료가 없습니다.'));
        const clear=node('button','전체 보기');
        clear.onclick=()=>{query.value='';filter();query.focus();};
        empty.append(clear);
      }else{
        empty.append(node('strong','아직 저장한 재료가 없습니다.'),
          node('p','기본 재료를 추가한 뒤 속성의 ‘내 프리셋’에서 ‘＋ 저장’을 누르세요.'));
        const browse=node('button','기본 재료 보기');
        browse.onclick=showBasic;
        empty.append(browse);
      }
      grid.append(empty);
      return;
    }
    for(const {item,spec,label} of list){
      const version=item.entries.length,cue=presetCue(item,version);
      const card=node('button','');
      card.type='button';
      card.dataset.presetName=item.name;
      card.setAttribute('aria-haspopup','dialog');
      card.title=item.name+' · 버전 보기 및 추가';
      const details=node('span','');
      details.append(node('strong',item.name),node('small',label+' · '+Number(cue.duration.toFixed(2))+'초'));
      card.append(materialThumb(spec,cue.options,cue.duration),details,node('b','v'+version));
      card.onclick=()=>openPreset(item.name);
      grid.append(card);
    }
  }
  function filter(initialId){
    const terms=query.value.normalize('NFC').trim().toLowerCase().split(/\s+/);
    const matches=items.filter(row=>terms.every(t=>row.search.includes(t)));
    total.textContent=matches.length+'개';
    paginate(matches,[pages],draw,initialId);
  }
  function refresh(){
    if($('saved-materials').hidden)return;
    const current=document.activeElement;
    const focused=grid.contains(current)?current.dataset.presetName:null;
    const anchor=focused??grid.querySelector('[data-preset-name]')?.dataset.presetName;
    try{
      const data=listPresets(localStorage);
      items=data.items.map(item=>{
        const spec=materialById(item.effect),label=spec.material==='body'?'구체':spec.label;
        const search=[item.name,label,spec.label,item.entries.at(-1).options.style].join(' ').toLowerCase();
        return {id:item.name,item,spec,label,search};
      });
      query.hidden=!items.length;
      if(query.hidden)query.value='';
      warning.hidden=!data.unreadable;
      warning.textContent=data.unreadable?'읽을 수 없는 재료 '+data.unreadable+'개를 제외했습니다.':'';
      filter(anchor);
      if(focused){
        const next=[...grid.children].find(b=>b.dataset.presetName===focused);
        (next??$('open-my-materials')).focus({preventScroll:true});
      }
    }catch{
      grid.replaceChildren();
      total.textContent='';
      pages.hidden=query.hidden=true;
      warning.textContent='내 재료를 불러올 수 없습니다. 브라우저의 저장 권한을 확인해 주세요.';
      warning.hidden=false;
    }
  }
  query.oninput=()=>filter();
  $('preset-dialog').addEventListener('close',refresh);
  window.addEventListener('storage',event=>{
    if(!event.key||event.key.startsWith(presetPrefix))refresh();
  });

  function select(tab){
    for(const button of tabs){
      const selected=button===tab;
      button.setAttribute('aria-selected',String(selected));
      button.tabIndex=selected?0:-1;
      $(button.getAttribute('aria-controls')).hidden=!selected;
    }
    if(tab===$('tab-catalog'))total.textContent=showCatalog();
    else if(tab===$('open-my-materials'))refresh();
    else total.textContent=personalMaterials.length+'종';
  }
  tabs.forEach((tab,index)=>{
    tab.onclick=()=>select(tab);
    tab.onkeydown=event=>{
      const target={ArrowLeft:index-1,ArrowRight:index+1,Home:0,End:tabs.length-1}[event.key];
      if(target===undefined)return;
      event.preventDefault();
      event.stopPropagation();
      const next=tabs[(target+tabs.length)%tabs.length];
      select(next);
      next.focus();
    };
  });
  select($(initialCatalog?'tab-catalog':'tab-basic'));
  return {showBasic};
}
