import {confirmUI, studioURL} from '../i18n/labels.js';
import {categoryGallery,viewerControls} from './library-view.js';
import {pickMaterial,pickWhole} from './revisions.js';
import {composite} from '../../upstream/src/core/fx.js';
import {materialSources} from '../../src/effects/material-parts/index.js';
import {categoryOptions,thumbnail,paginate,groupCount,optionBadge,variantControl} from './browse.js';
import {baseOf,searchMaterialGroups,switchBundleVariant} from './variants.js';
import {materialCatalog,roles,getMaterial,searchMaterials} from '../../src/effects/material-parts/catalog.js';
import {newBundle,normalizeBundle,readBundle,createBundlePlayer,peakOf,maxDelay,fps} from '../../src/effects/material-parts/bundle.js';
import {loadShelf,saveBundle,removeBundle,setFavorite,followFavorites,saveDraft} from './storage.js';
import {sendSelection} from './transfer.js';
import {holdQuality,qualityDescription,qualityLabel,adjustMaterial} from './quality.js';
import {heldQuality,setQuality} from '../../src/effects/material-parts/quality.js';
import {setEdition} from '../../src/effects/material-parts/editions.js';
import {materialOnly} from '../../src/effects/material-parts/defaults.js';
import {setMargin} from '../../src/effects/material-parts/margin.js';
import {editionControl,editionLabel,marginControl} from './editions.js';
import {josa} from '../josa.js';

const $=id=>document.getElementById(id);
function node(tag,text,cls){
  const el=document.createElement(tag);
  if(text!=null)el.textContent=text;
  if(cls)el.className=cls;
  return el;
}
function button(text,handler,cls,label){
  const b=node('button',text,cls);b.onclick=handler;
  if(label){b.setAttribute('aria-label',label);b.title=label;}
  return b;
}
const press=(el,on)=>el.setAttribute('aria-pressed',String(on));
const mobile=matchMedia('(max-width:860px)');
const query=new URLSearchParams(location.search);
const selectCategory=categoryGallery();
const cards=new Map(),undo=[],ctx=$('canvas').getContext('2d');
let favorites=new Set(),draft=newBundle(),role='',onlySaved=false;
let active=getMaterial(query.get('part'))??searchMaterials()[0];
let singleLayer,matches=[];
let mixing=false,player,image,frame=0,animation=null,noticeTimer,browseScroll=0,manualBackground=false;

function message(text,error=false){
  const out=$('saved').open?$('shelfMessage'):$('notice');
  out.hidden=false;out.textContent=text;out.classList.toggle('error',error);
  if(out===$('notice')){
    clearTimeout(noticeTimer);
    noticeTimer=setTimeout(()=>{out.hidden=true;},error?5800:2700);
  }
}
function storeDraft(){
  try{saveDraft(localStorage,draft);}
  catch{message('현재 묶음을 브라우저에 보관할 수 없습니다. JSON으로 저장해 주세요.',true);}
}
function showInspector(on){
  const transitioning=document.body.classList.contains('inspecting')!==on;
  if(mobile.matches&&transitioning&&on)browseScroll=window.scrollY;
  document.body.classList.toggle('inspecting',on);
  press($('browse'),!on);press($('inspect'),on);
  if(mobile.matches&&transitioning)window.scrollTo(0,on?0:browseScroll);
}
function changeFavorite(p){
  const on=!favorites.has(p.id);
  if(on)favorites.add(p.id);else favorites.delete(p.id);
  try{setFavorite(localStorage,p.id,on);}
  catch{message('브라우저 저장소가 없어 즐겨찾기는 이 화면에서만 유지됩니다.',true);}
  if(onlySaved)filter();else syncCards();
}
window.addEventListener('storage',event=>{
  try{
    if(!followFavorites(localStorage,event))return;
    favorites=loadShelf(localStorage).favorites;
    if(onlySaved)filter();else syncCards();
  }catch{}
});
function syncCards(){
  $('favCount').textContent=[...favorites].filter(getMaterial).length;
  const chosen=new Set(draft.layers.map(row=>row.id));
  const shown=cards.get(baseOf(active).id);
  if(!mixing&&shown&&shown.part!==active&&matches.includes(active)){
    shown.holder.replaceWith(card(active));
  }
  for(const {part:p,open,fav,quick} of cards.values()){
    const saved=favorites.has(p.id),added=chosen.has(p.id);
    press(open,p===active&&!mixing);press(fav,saved);press(quick,added);
    fav.textContent=saved?'★':'☆';quick.textContent=added?'✓':'＋';
    const label=p.title+' '+p.label;
    fav.setAttribute('aria-label',fav.title=label+(saved?' 즐겨찾기 해제':' 즐겨찾기'));
    quick.setAttribute('aria-label',quick.title=label+(added?' 묶음에서 빼기':' 묶음에 담기'));
  }
  const has=chosen.has(active.id);
  $('add').textContent=has?'✓ 묶음에서 빼기':'＋ 묶음에 담기';
  $('add').classList.toggle('primary',!has);
}
function card(p){
  const holder=node('article',null,'card');
  holder.dataset.id=p.id;
  const open=button('',()=>choose(p),'card-open',p.title+' · '+p.label+' 미리보기');
  const art=node('span',null,'image');
  const sprite=node('span',null,'sprite');
  thumbnail(sprite,p);
  art.append(sprite);
  const label=node('span',null,'card-body');
  label.append(node('strong',p.label),node('small',p.title+' · '+p.roleName));
  open.append(art,label);
  optionBadge(open,p);
  const quick=button('',()=>toggle(p),'quick'),fav=button('',()=>changeFavorite(p),'favorite');
  holder.append(open,fav,quick);cards.set(baseOf(p).id,{part:p,holder,open,fav,quick});
  return holder;
}
function filter(initialId){
  const category=$('category').value;
  const search=$('search').value,source=$('source').value,mode=$('mode').value;
  const results=searchMaterialGroups({search,source,category,role,mode,sort:$('sort').value,favorites:onlySaved?favorites:null},initialId??active.id);
  selectCategory(category);
  const extra=$('filters-toggle').querySelector('b'), count=[category,source,mode].filter(Boolean).length;
  extra.textContent=count;
  extra.hidden=!count;
  matches=results.matches;
  $('count').textContent=groupCount(results);
  if(matches.length===materialCatalog.length)$('count').append(node('span',' · '+materialSources.length+'개 효과'));
  $('reset').hidden=!(search||role||category||source||mode||onlySaved);
  $('empty').hidden=!!matches.length;
  $('empty').querySelector('p').textContent=onlySaved&&!favorites.size?'카드의 별을 눌러 자주 쓰는 재료를 모아 보세요.':'조건에 맞는 재료가 없습니다.';
  for(const b of $('roles').children)press(b,b.dataset.role===role);
  press($('favorites'),onlySaved);
  paginate(results.items,[$('browse-pages'),$('browse-end')],items=>{
    cards.clear();$('grid').replaceChildren(...items.map(card));syncCards();
  },initialId);
  if(!mixing&&matches.length&&!matches.includes(active))choose(matches[0],false);
  else syncCards();
}
function reset(){
  role='';onlySaved=false;
  for(const id of ['search','mode','category','source'])$(id).value='';
  refreshSources();
  $('sort').value='featured';filter();
}

function stop(){
  if(animation!==null)cancelAnimationFrame(animation);
  animation=null;
  $('play').textContent='▶';$('play').title='재생 (Space)';$('play').setAttribute('aria-label','재생');
}
function paint(i){
  frame=i;
  const f=player.render(i);
  const mode=$('render-mode').value, pixels=image.data;
  composite(f,pixels,null,mode==='color'?1:0);
  if(mode==='mono'){
    for(let k=0;k<pixels.length;k+=4)
      pixels[k]=pixels[k+1]=pixels[k+2]=Math.round(.2126*pixels[k]+.7152*pixels[k+1]+.0722*pixels[k+2]);
  }
  $('no-ink').hidden=mode==='color'||!$('muted').hidden||f.color.some(c=>c>>>24)||!f.light.some(c=>c&0xffffff);
  ctx.putImageData(image,-player.view.left,-player.view.top);
  $('time').value=i;
  $('time').style.setProperty('--progress',(i/Math.max(1,player.frames-1)*100)+'%');
  $('position').textContent=(i+1)+' / '+player.frames;
}
function play(){
  if(animation!==null){stop();return;}
  const from=performance.now(),start=frame,speed=Number($('speed').value);
  $('play').textContent='Ⅱ';$('play').title='정지 (Space)';$('play').setAttribute('aria-label','정지');
  function tick(now){
    const next=(start+Math.floor(Math.max(now-from,0)*fps*speed/1000))%player.frames;
    if(next!==frame)paint(next);
    animation=requestAnimationFrame(tick);
  }
  animation=requestAnimationFrame(tick);
}
function previewLayer(p){
  const existing=draft.layers.find(l=>l.id===p.id);
  return existing?{...existing,delay:0,hidden:false}:pickMaterial(p.id);
}
function selection(){
  if(mixing)return draft;
  const settings=draft.layers.some(l=>l.id===active.id)?{options:draft.options,timing:draft.timing}:{};
  return {...newBundle(),...settings,name:active.label,layers:[singleLayer]};
}
$('single-quality').onclick=()=>{
  stop();
  const i=draft.layers.findIndex(l=>l.id===active.id);
  adjustMaterial(i<0?selection():draft,active,q=>{
    if(i>=0)edit(doc=>setQuality(doc.layers[i],q),active.id);
    else {setQuality(singleLayer,q);preview(frame);}
  });
};
function send(target){
  try{location.href=studioURL(sendSelection(sessionStorage,selection(),target));}
  catch{message('선택한 재료를 전달할 수 없습니다. 브라우저의 저장 공간을 확인하세요.',true);}
}
$('send-stage').onclick=()=>send('easy');
$('send-advanced').onclick=()=>send('advanced');
function setBackground(light){
  $('stage').classList.toggle('light',light);
  press($('background'),light);
  $('background').querySelector('span').textContent=light?'밝은 배경':'어두운 배경';
}
function preview(target){
  stop();
  if(!draft.layers.length)mixing=false;
  const doc=selection();
  $('send-stage').textContent=(mixing?'묶음 '+doc.layers.length+'개':'이 재료')+' 스킬 제작으로 →';
  if(!manualBackground){
    const light=doc.layers.some(l=>!l.hidden&&getMaterial(l.id).key==='veil');
    setBackground(light);
  }
  player=createBundlePlayer(doc);
  const {w,h}=player.view;
  $('canvas').width=w;$('canvas').height=h;
  image=ctx.createImageData(player.frame.w,player.frame.h);
  $('size').textContent=w+' × '+h+' px';
  $('time').max=player.frames-1;
  const first=doc.layers.find(l=>!l.hidden);
  $('muted').hidden=!!first;
  $('play').disabled=$('prev').disabled=$('next').disabled=$('time').disabled=!first;
  $('mix').disabled=!draft.layers.length;
  press($('single'),!mixing);press($('mix'),mixing);
  $('title').textContent=mixing?'재료 묶음':active.label;
  $('badge').textContent=mixing?doc.layers.filter(l=>!l.hidden).length+'개 표시':active.solo?'독립 실행':'계산 공유';
  $('badge').classList.toggle('solo',!mixing&&active.solo);
  const sourceSettings=[draft.timing==='active'?'바로 시작':'원본 시점 유지'];
  if(draft.options?.seed!=null)sourceSettings.push('시드 '+draft.options.seed);
  if(draft.options?.palette)sourceSettings.push('가져온 팔레트');
  const info=mixing?sourceSettings.join(' · '):active.title+' · '+active.roleName;
  $('meta').textContent=info+' · '+(player.frames/fps).toFixed(2)+'초 · '+fps+' FPS';
  $('actions').hidden=mixing;
  const variant=mixing?null:variantControl(active,next=>{
    choose(next,false);
    $('single-variants').querySelector('select').focus({preventScroll:true});
  });
  const edition=mixing?null:editionControl(active.id,active.title+' '+active.label,singleLayer.edition,id=>{
    const i=draft.layers.findIndex(l=>l.id===active.id);
    if(i>=0)edit(doc=>setEdition(doc.layers[i],id),active.id);
    else {setEdition(singleLayer,id);preview(frame);}
    $('single-variants').querySelector('.edition-control select')?.focus({preventScroll:true});
  });
  const margin=mixing?null:marginControl(active.id,active.title+' '+active.label,singleLayer.margin,value=>{
    const i=draft.layers.findIndex(l=>l.id===active.id);
    if(i>=0)edit(doc=>setMargin(doc.layers[i],value),active.id);
    else {setMargin(singleLayer,value);preview(frame);}
    $('single-variants').querySelector('.margin-control input')?.focus({preventScroll:true});
  });
  $('single-variants').replaceChildren(...[variant,edition,margin].filter(Boolean));
  $('single-quality').hidden=mixing||!qualityDescription(active.id);
  $('single-quality').textContent=qualityLabel(singleLayer.quality)+' · 조절';
  $('single-quality').classList.toggle('enhanced',!!singleLayer.quality);
  document.querySelector('#held-single-quality')?.remove();
  const held=mixing?null:holdQuality($('single-quality'),active.id,singleLayer);
  if(held)$('single-quality').after(held);
  // Ten effects have no single entry in the editor. Their materials together are the effect.
  $('whole').hidden=mixing||!materialOnly.includes(active.source);
  $('whole').textContent='효과 전체 담기 · '+materialSources.find(s=>s.id===active.source).parts.length+'개 재료';
  paint(Math.max(0,Math.min(player.frames-1,target??(first?peakOf(doc,first):0))));
  syncCards();
}
function choose(p,focus=true){
  if(mixing||p.id!==active.id)singleLayer=previewLayer(p);
  active=p;mixing=false;preview();
  if(focus){
    showInspector(true);
    $('inspector').scrollTop=0;
  }
}
function rowView(layer,i){
  const p=getMaterial(layer.id),label=p.title+' '+p.label;
  const row=node('div',null,'layer');row.dataset.id=p.id;
  const box=node('input');box.type='checkbox';box.checked=!layer.hidden;
  box.setAttribute('aria-label',label+' 표시');
  box.onchange=()=>edit(doc=>{doc.layers[i].hidden=!box.checked;},layer.hidden?p.id:null);
  const pick=button(p.label,()=>choose(p),'pick',label+' 개별 재생');
  pick.append(node('small',p.title+(layer.quality?' · '+qualityLabel(layer.quality)+(heldQuality(layer)?' (이 버전에서는 안 씀)':''):'')+
    (layer.edition?' · '+editionLabel(p.id,layer.edition):'')));
  const delay=node('input');delay.type='number';delay.min=0;delay.max=maxDelay;delay.value=layer.delay;
  delay.setAttribute('aria-label',label+' 지연 프레임');
  delay.onchange=()=>{
    if(!delay.value||!delay.validity.valid){delay.value=layer.delay;message('0~'+maxDelay+' 사이의 정수 프레임을 입력하세요.',true);return;}
    edit(doc=>{doc.layers[i].delay=Number(delay.value);},p.id);
  };
  const move=d=>edit(doc=>{doc.layers.splice(i+d,0,...doc.layers.splice(i,1));});
  const up=button('↑',()=>move(-1),'up',label+' 위로'),down=button('↓',()=>move(1),'down',label+' 아래로');
  up.disabled=i===0;down.disabled=i===draft.layers.length-1;
  row.append(box,pick,delay,up,down,button('×',()=>toggle(p),'remove',label+' 빼기'));
  const variant=variantControl(p,next=>{
    edit(doc=>switchBundleVariant(doc.layers,i,next),next.id);
    $('layers').children[i].querySelector('select').focus({preventScroll:true});
  },draft.layers);
  if(variant)row.append(variant);
  const edition=editionControl(p.id,label,layer.edition,id=>{
    edit(doc=>setEdition(doc.layers[i],id),p.id);
    $('layers').children[i].querySelector('.edition-control select')?.focus({preventScroll:true});
  });
  if(edition)row.append(edition);
  const margin=marginControl(p.id,label,layer.margin,value=>{
    edit(doc=>setMargin(doc.layers[i],value),p.id);
    $('layers').children[i].querySelector('.margin-control input')?.focus({preventScroll:true});
  });
  if(margin)row.append(margin);
  if(qualityDescription(p.id)){
    const adjust=button(qualityLabel(layer.quality)+' · 조절',()=>{
      stop();adjustMaterial(draft,p,q=>edit(doc=>setQuality(doc.layers[i],q),p.id));
    },'adjust-quality',label+' 보정 강도 조절');
    adjust.classList.toggle('enhanced',!!layer.quality);
    row.append(adjust);
    const held=holdQuality(adjust,p.id,layer);
    if(held)row.append(held);
  }
  return row;
}
function basket(){
  const n=draft.layers.length;
  for(const id of ['mixCount','total','mobileCount'])$(id).textContent=n;
  $('undo').disabled=!undo.length;$('clear').disabled=!n;
  $('contents').hidden=!n;$('hint').hidden=!!n;
  $('layers').replaceChildren(...draft.layers.map(rowView));
  $('name').value=draft.name;
  $('timing').value=draft.timing;
}
function apply(next,focus=null,record=true){
  const doc=normalizeBundle(next,{empty:true});
  if(record){
    undo.push(draft);if(undo.length>30)undo.shift();
  }
  const previous=mixing?frame:null;
  draft=doc;mixing=!!doc.layers.length;
  if(mixing&&!doc.layers.some(l=>l.id===active.id))active=getMaterial(focus)??getMaterial(doc.layers[0].id);
  singleLayer=previewLayer(active);
  basket();
  const target=doc.layers.find(l=>l.id===focus);
  preview(target?peakOf(doc,target):previous);
  storeDraft();
}
function edit(change,focus){
  const next=structuredClone(draft);
  change(next);apply(next,focus);
}
function toggle(p){
  const i=draft.layers.findIndex(row=>row.id===p.id);
  if(i<0){
    const row=!mixing&&p.id===active.id?singleLayer:pickMaterial(p.id);
    active=p;
    edit(doc=>doc.layers.push(row),p.id);
    $('layers').scrollTop=$('layers').scrollHeight;
  }else edit(doc=>doc.layers.splice(i,1));
  if(mobile.matches&&!document.body.classList.contains('inspecting'))message(p.label+(i<0?' 담음':' 뺌'));
}

function renderShelf(){
  const {items,damaged}=loadShelf(localStorage);
  $('savedCount').textContent=items.length;
  $('shelfMessage').textContent=damaged?'읽을 수 없는 저장 항목 '+damaged+'개를 건너뛰었습니다.':'';
  $('items').replaceChildren();
  if(!items.length)$('items').append(node('p','아직 저장한 묶음이 없습니다.','fine'));
  for(const item of items){
    const {bundle}=item;
    const row=node('div',null,'line'),info=node('div');
    info.append(Object.assign(node('strong',bundle.name),{className:'user-label'}),node('small',bundle.layers.length+'개 · '+bundle.layers.slice(0,3).map(l=>getMaterial(l.id).label).join(', ')));
    const open=button('열기',()=>{
      apply(bundle,bundle.layers.find(l=>!l.hidden)?.id);
      $('saved').close();showInspector(true);
    },'primary');
    const remove=button('삭제',()=>{
      if(!confirmUI('「'+bundle.name+'」 묶음을 보관함에서 삭제할까요?'))return;
      try{removeBundle(localStorage,item);renderShelf();}catch(err){message(err.message,true);}
    });
    row.append(info,open);
    if(draft.layers.length){
      const fresh=bundle.layers.filter(l=>!draft.layers.some(row=>row.id===l.id));
      const add=button('추가',()=>{
        edit(doc=>doc.layers.push(...fresh),fresh.find(l=>!l.hidden)?.id);
        $('saved').close();showInspector(true);
        message('새 재료 '+fresh.length+'개를 현재 묶음 설정으로 담았습니다.');
      },'append');
      add.disabled=!fresh.length;
      add.title=fresh.length?'현재 묶음에 없는 '+fresh.length+'개만 추가':'이미 모두 담았습니다.';
      row.append(add);
    }
    row.append(remove);$('items').append(row);
  }
}
$('shelf').onclick=()=>{
  try{renderShelf();$('saved').showModal();}
  catch{message('브라우저 저장소를 열 수 없습니다. JSON으로 저장해 주세요.',true);}
};
$('close').onclick=()=>$('saved').close();
$('name').oninput=()=>{draft.name=$('name').value;storeDraft();};
$('save').onclick=()=>{
  try{
    const saved=saveBundle(localStorage,draft);renderShelf();
    message('「'+saved.name+'」'+josa(saved.name,'을')+' 내 묶음에 저장했습니다.');
  }catch(err){message(err instanceof DOMException?'브라우저 저장 공간을 확인하거나 JSON으로 저장해 주세요.':err.message,true);}
};
$('export').onclick=()=>{
  const doc=normalizeBundle(draft);
  const a=node('a');
  a.href=URL.createObjectURL(new Blob([JSON.stringify(doc,null,2)],{type:'application/json'}));
  a.download=(doc.name||'materials')+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),4000);
};
$('import').onclick=()=>$('file').click();
$('file').onchange=async()=>{
  const file=$('file').files[0];if(!file)return;
  try{
    if(file.size>131072)throw Error('재료 묶음 파일이 너무 큽니다.');
    const data=JSON.parse(await file.text());
    const imported=readBundle(data);
    apply(imported,imported.layers.find(l=>!l.hidden)?.id);showInspector(true);
    if(data.schema==='pixel-studio/material-selection@1'&&Number.isInteger(data.frame)&&data.frame>=0&&data.frame<player.frames)paint(data.frame);
    message(imported.layers.length+'개 재료를 불러왔습니다.');
  }catch(err){message(err instanceof SyntaxError?'JSON 형식을 확인하세요.':err.message,true);}
  finally{$('file').value='';}
};

$('browse').onclick=()=>{stop();showInspector(false);};
$('inspect').onclick=()=>showInspector(true);
$('time').oninput=()=>{stop();paint(Number($('time').value));};
$('play').onclick=play;
$('speed').onchange=()=>{if(animation!==null){stop();play();}};
$('background').onclick=()=>{manualBackground=true;setBackground(!$('stage').classList.contains('light'));};
$('single').onclick=()=>choose(active);
$('mix').onclick=()=>{mixing=true;preview();};
$('add').onclick=()=>toggle(active);
$('whole').onclick=()=>{
  const whole=pickWhole(active.source);
  apply(whole,active.id);
  message('「'+whole.name+'」 전체를 원래 시점 그대로 담았습니다. 실행 취소로 이전 묶음을 되돌릴 수 있어요.');
};
$('clear').onclick=()=>apply(newBundle());
$('undo').onclick=()=>{if(undo.length)apply(undo.pop(),null,false);};
$('timing').onchange=()=>edit(doc=>{doc.timing=$('timing').value;},draft.layers.find(l=>!l.hidden)?.id);
$('filters-toggle').onclick=()=>{
  const button=$('filters-toggle');
  button.setAttribute('aria-expanded',String(button.getAttribute('aria-expanded')!=='true'));
};
$('favorites').onclick=()=>{onlySaved=!onlySaved;filter();};
$('search').oninput=$('mode').onchange=$('source').onchange=$('sort').onchange=()=>filter();
$('reset').onclick=$('showAll').onclick=reset;
document.addEventListener('visibilitychange',()=>{if(document.hidden)stop();});
viewerControls(delta=>{
  stop();
  paint((frame+delta+player.frames)%player.frames);
},()=>{
  $('stage').classList.toggle('mono',$('render-mode').value==='mono');
  paint(frame);
},()=>{
  if(mobile.matches)$('browse').click();
  $('search').focus();
  $('search').select();
});
categoryOptions($('category'));
function refreshSources(){
  const category=$('category').value;
  $('source').replaceChildren(new Option('모든 효과',''));
  for(const s of [...materialSources].sort((a,b)=>a.title.localeCompare(b.title,'ko')))
    if(!category||s.id.startsWith(category+'/'))$('source').add(new Option(s.title+' · '+s.parts.length,s.id));
}
$('category').onchange=()=>{refreshSources();filter();};
refreshSources();
if(materialSources.some(s=>s.id===query.get('source')))$('source').value=query.get('source');
for(const [id,label] of Object.entries({'':'전체',...roles})){
  const b=button(label,()=>{role=id;filter();});
  b.dataset.role=id;$('roles').append(b);
}
try{followFavorites(localStorage);}catch{}
try{
  const stored=loadShelf(localStorage);
  favorites=stored.favorites;draft=stored.draft;
  $('savedCount').textContent=stored.items.length;
  if(stored.damaged)message('열 수 없는 저장 항목 '+stored.damaged+'개를 건너뛰었습니다.',true);
}catch{message('브라우저 저장소 사용이 제한되어 있습니다. JSON으로 저장하세요.',true);}
mixing=!!draft.layers.length&&!query.has('part')&&!query.has('source');
singleLayer=previewLayer(active);
basket();filter(query.get('part'));preview();
if(getMaterial(query.get('part'))){
  showInspector(true);
  if((query.get('adjust')==='1'||query.get('compare')==='1')&&qualityDescription(active.id))$('single-quality').click();
}
