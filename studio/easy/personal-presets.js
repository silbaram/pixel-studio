import {materialById} from '../../src/effects/material-options.js';
import {snapshotMaterial} from '../../src/effects/material-presets.js';
import {listPresets,presetPrefix,presetCue,readPresetVersion,samePresetSettings} from '../materials/preset-library.js';
import {paginate} from '../materials/browse.js';
import {materialThumb} from './material-editor.js';

function node(tag,text=''){
  const el=document.createElement(tag);
  el.textContent=text;
  if(tag==='button')el.type='button';
  return el;
}

// A view of the same saved versions as the library. Keep page navigation and
// storage updates independent of the editor's undo stack.
export function createPersonalPresets({selected,seed,open,apply,notify}){
  const root=node('div'),bar=node('div'),title=node('strong'),grid=node('div');
  const save=node('button','＋ 저장'),manage=node('button','관리'),pages=node('div'),hint=node('small');
  root.className='material-personal';
  bar.className='personal-heading';
  grid.id='personal-presets';
  pages.id='personal-pages';
  manage.id='load-my-material';
  manage.title='내 프리셋 관리 · 버전 선택, 이름 변경, 삭제';
  save.id='save-my-material';
  save.title='현재 설정을 새 이름이나 기존 프리셋의 새 버전으로 저장';
  for(const button of [manage,save])button.setAttribute('aria-haspopup','dialog');
  bar.append(title,manage,save);
  root.append(bar,grid,pages,hint);

  let library=null,owner=null,anchor=null,preferred=null,visible=[];
  const snapshot=()=>snapshotMaterial(selected(),seed());
  function sync(){
    if(!visible.length)return;
    const current=snapshot();
    for(const {card,cue} of visible){
      card.setAttribute('aria-pressed',String(samePresetSettings(cue,current)));
    }
  }
  function pick(item){
    const version=item.entries.length;
    try{
      const preset=readPresetVersion(localStorage,item,version);
      preferred=item.name;
      if(!samePresetSettings(preset,snapshot()))apply(preset,'「'+item.name+'」 v'+version);
      visible.find(row=>row.item.name===item.name)?.card.focus({preventScroll:true});
    }catch(error){
      refresh();
      notify(error.message);
    }
  }
  function draw(rows){
    anchor=rows[0]?.id;
    grid.replaceChildren();
    visible=rows.map(({item})=>{
      const version=item.entries.length,cue=presetCue(item,version);
      const card=node('button'),name=node('span',item.name);
      card.dataset.personalPreset=item.name;
      card.title=item.name+' · v'+version+' · '+Number(cue.duration.toFixed(2))+'초 · 현재 레이어에 적용';
      card.setAttribute('aria-label',item.name+' v'+version+' 적용');
      card.append(materialThumb(materialById(item.effect),cue.options,cue.duration),name,node('b','v'+version));
      card.onclick=()=>pick(item);
      grid.append(card);
      return {card,item,cue};
    });
    sync();
  }
  function view(){
    const cue=selected();
    if(owner!==cue.id||root.dataset.effect!==cue.effect){
      owner=cue.id;
      root.dataset.effect=cue.effect;
      anchor=preferred=null;
    }
    try{
      library??=listPresets(localStorage);
      const rows=library.items.filter(item=>item.effect===cue.effect).map(item=>({id:item.name,item}));
      if(!rows.some(row=>row.id===preferred))preferred=null;
      title.textContent='내 프리셋'+(rows.length?' '+rows.length+'개':'');
      manage.hidden=!rows.length;
      hint.hidden=!!rows.length;
      hint.textContent='현재 설정을 저장하면 여기서 바로 적용할 수 있어요.';
      paginate(rows,[pages],draw,anchor,{size:3,label:'내 프리셋 페이지'});
    }catch{
      title.textContent='내 프리셋';
      draw([]);
      pages.hidden=manage.hidden=true;
      hint.hidden=false;
      hint.textContent='내 재료를 읽을 수 없습니다. 브라우저의 저장 권한을 확인하세요.';
    }
    return root;
  }
  function refresh(updated){
    library=null;
    if(!root.isConnected)return;
    if(updated?.effect===selected()?.effect)anchor=preferred=updated.name;
    view();
  }
  save.onclick=()=>open({type:'save'},selected(),preferred);
  manage.onclick=()=>open({type:'apply',cueId:selected().id},selected(),preferred);
  window.addEventListener('storage',event=>{
    if(!event.key||event.key.startsWith(presetPrefix))refresh();
  });
  return {view,refresh,sync};
}
