import {confirmUI, studioURL} from '../i18n/labels.js';
import {isAssemblyVfx,listVfx,removeVfx,vfxKind} from './vfx-library.js';
import {listSkills,removeSkill,saveSkill,skillKind,skillPrefix} from './skill-library.js';
import {isLayerDocument} from '../../src/core/stage-scenes.js';
import {assemblyPreview} from './assembly-vfx.js';
import {createRenderClient} from '../../src/core/worker-client.js';
import {createLayerDocument} from './layer-model.js';
import {placeSource,previewEndTime} from './easy-model.js';
import {josa} from '../josa.js';

const $=id=>document.getElementById(id);
const canvas=$('shelf-canvas'),seek=$('shelf-seek'),search=$('shelf-search');
const renderer=createRenderClient(),list=$('shelf-list');
const skills=document.body.dataset.shelf==='skills';
const library=skills?'내 스킬':'내 VFX',unit=skills?'스킬':'효과';
const kindOf=skills?skillKind:vfxKind,readItems=skills?listSkills:listVfx;
const keyOf=item=>skills?item?.id:item?.document.name;
let shelf,selected,view,playing=false,at=0,last=0,dirty=false,busy=false,version=0;
const status=message=>{$('shelf-status').textContent=message;};

function play(value){
  playing=value;
  $('shelf-play').textContent=playing?'일시정지':'재생';
  last=0;
}
function time(value){
  at=value;
  seek.value=String(at);
  $('shelf-clock').textContent=at.toFixed(2)+' / '+Number(seek.max).toFixed(2)+'초';
  dirty=true;
}
function select(item){
  version++;renderer.cancel();view=null;
  play(false);
  selected=item;
  $('shelf-preview').hidden=!item;
  for(const button of list.children)button.setAttribute('aria-pressed',String(button.dataset.key===keyOf(item)));
  if(!item)return;
  const source=item.document;
  $('shelf-title').textContent=source.name;
  $('shelf-kind').textContent=kindOf(source);
  if(skills){
    $('skill-edit').href='easy.html?editSkill='+item.id;
    $('skill-practice').href='combat.html?savedSkill='+item.id;
  }else{
    const skill=isAssemblyVfx(source)&&!isLayerDocument(source);
    $('shelf-copy').textContent=skill?'스킬 복사본 열기':'VFX 복사본 열기';
    $('destination').textContent=skill?'스킬 조립은 한 줄로 합쳐 VFX에 넣거나 스킬에 원래 구간별로 펼칠 수 있어요.':
      '스킬에 사용하면 다음 화면에서 대상과 발동 시점을 확인하고 적용합니다.';
  }
  canvas.getContext('2d').clearRect(0,0,canvas.width,canvas.height);
  try{
    // Preview the original timeline directly, including assemblies too large to flatten.
    const doc=isAssemblyVfx(source)?source:placeSource(createLayerDocument(),source,'impact').document;
    view=assemblyPreview(doc);
    if(view.condition)$('shelf-kind').textContent+=' · '+view.condition;
    canvas.width=view.handoff.preview.width;
    canvas.height=view.handoff.preview.height;
    seek.max=previewEndTime(doc,view.scenario);
    time(0);play(true);
  }catch(error){status('미리보기를 준비하지 못했습니다. '+error.message);}
}
function draw(preferred=keyOf(selected)){
  const query=search.value.trim().normalize('NFC').toLowerCase();
  const matches=shelf.items.filter(item=>item.document.name.toLowerCase().includes(query));
  list.replaceChildren();
  $('total').textContent=matches.length+'개';
  for(const item of matches){
    const button=document.createElement('button'),kind=document.createElement('small');
    button.textContent=button.dataset.name=item.document.name;
    button.dataset.key=keyOf(item);
    kind.textContent=kindOf(item.document);
    button.append(kind);
    button.onclick=()=>{status('');select(item);};
    list.append(button);
  }
  const empty=$('shelf-empty');
  empty.hidden=!!matches.length;
  const subject=unit+(skills?'이':'가');
  empty.querySelector('p').textContent=query?'이 이름으로 보관한 '+subject+' 없어요.':shelf.unreadable?
    '읽을 수 있는 '+subject+' 없습니다. 기존 항목은 그대로 두었습니다.':'아직 보관한 '+subject+' 없어요.';
  empty.querySelector('a').hidden=!!query||!!shelf.unreadable;
  $('clear-search').hidden=!query;
  select(matches.find(item=>keyOf(item)===preferred)??matches[0]);
}
function refresh(preferred){
  try{
    shelf=readItems(localStorage);
    search.disabled=false;
    $('shelf-warning').hidden=!shelf.unreadable;
    $('shelf-warning').textContent='보관본 '+shelf.unreadable+'개를 읽지 못했습니다. 나머지 항목을 사용할 수 있어요.';
    draw(preferred);
    if(preferred)list.querySelector('[aria-pressed="true"]')?.scrollIntoView({block:'nearest'});
  }catch{
    search.disabled=true;
    $('clear-search').hidden=$('shelf-warning').hidden=true;
    $('total').textContent='';
    select(null);list.replaceChildren();$('shelf-empty').hidden=true;
    status('보관함을 열지 못했습니다. 이 브라우저에서 사이트 데이터 사용을 허용해 주세요.');
  }
}
function open(action){
  if(!selected)return;
  const source=selected.document;
  const layers=action==='add'||(action==='copy'&&(!isAssemblyVfx(source)||isLayerDocument(source)));
  const params=new URLSearchParams();
  if(layers)params.set('layers','1');
  params.set(action==='copy'?'copy':'use',source.name);
  location.href=studioURL('easy.html?'+params);
}
if(skills){
  const dialog=$('name-dialog'),input=$('skill-name');
  function nameSkill(copy){
    const item=selected;
    if(!item)return;
    const {name}=item.document;
    $('name-title').textContent=copy?'스킬 복제':'스킬 이름 변경';
    $('name-submit').textContent=copy?'복제':'변경';
    $('name-error').textContent='';
    input.value=copy?name.slice(0,116)+' 복사본':name;
    $('name-form').onsubmit=event=>{
      event.preventDefault();
      try{
        const source=copy?{...item.document,id:'stage-'+crypto.randomUUID()}:item.document;
        const saved=saveSkill(localStorage,source,input.value,copy?null:item);
        dialog.close();
        search.value='';
        status(copy?'스킬을 복제했어요.':'이름을 변경했어요.');
        refresh(saved.id);
      }catch(error){$('name-error').textContent=error.message;}
    };
    dialog.showModal();input.select();
  }
  $('name-cancel').onclick=()=>dialog.close();
  $('skill-rename').onclick=()=>nameSkill(false);
  $('skill-duplicate').onclick=()=>nameSkill(true);
}else{
  $('shelf-copy').onclick=()=>open('copy');
  $('shelf-add').onclick=()=>open('add');
  $('shelf-skill').onclick=()=>open('skill');
}
$('shelf-delete').onclick=()=>{
  const item=selected;
  if(!item||!confirmUI('「'+item.document.name+'」'+josa(item.document.name,'을')+' '+library+'에서 삭제할까요? '+(skills?'편집 중인 작업은 유지됩니다.':'이미 사용한 작업은 유지됩니다.')))return;
  try{(skills?removeSkill:removeVfx)(localStorage,item);status('보관본을 삭제했어요.');refresh();}
  catch(error){status(error.message);}
};
search.oninput=()=>{status('');draw();};
$('clear-search').onclick=()=>{search.value='';draw();search.focus();};
$('shelf-play').onclick=()=>play(!playing);
seek.oninput=()=>{play(false);version++;time(Number(seek.value));};

async function tick(now){
  requestAnimationFrame(tick);
  if(!view||document.hidden)return;
  if(playing&&(!last||now-last>32)){
    time((at+(last?Math.min(100,now-last)/1000:0))%Number(seek.max));
    last=now;
  }
  if(!dirty||busy)return;
  dirty=false;busy=true;
  const epoch=version;
  try{
    const frame=await renderer.renderScenario(view.recipe,view.scenario.id,at,{
      width:canvas.width,height:canvas.height,pass:'composite',background:'#0d141f'
    });
    if(version===epoch)canvas.getContext('2d').putImageData(new ImageData(frame.rgba,frame.width,frame.height),0,0);
  }catch(error){
    if(version===epoch){play(false);status('미리보기 오류 · '+error.message);}
  }finally{busy=false;}
}
window.addEventListener('pageshow',event=>{if(event.persisted)refresh();});
window.addEventListener('pagehide',event=>{version++;view=null;event.persisted?renderer.cancel():renderer.dispose();});
window.addEventListener('storage',event=>{if(!event.key||event.key.startsWith(skills?skillPrefix:'pixel-vfx-studio.vfx-library.v1.'))refresh();});
refresh(new URLSearchParams(location.search).get('selected'));requestAnimationFrame(tick);
