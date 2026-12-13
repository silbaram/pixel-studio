import {isAssemblyVfx,listVfx,removeVfx,vfxKind} from './vfx-library.js';
import {isLayerDocument} from '../../src/core/stage-scenes.js';
import {assemblyPreview} from './assembly-vfx.js';
import {createRenderClient} from '../../src/core/worker-client.js';
import {createLayerDocument} from './layer-model.js';
import {placeSource,previewEndTime} from './easy-model.js';

const $=id=>document.getElementById(id);
const canvas=$('shelf-canvas'),seek=$('shelf-seek'),search=$('shelf-search');
const renderer=createRenderClient(),list=$('shelf-list');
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
  for(const button of list.children)button.setAttribute('aria-pressed',String(button.dataset.name===item?.document.name));
  if(!item)return;
  const source=item.document;
  $('shelf-title').textContent=source.name;
  $('shelf-kind').textContent=vfxKind(source);
  const skill=isAssemblyVfx(source)&&!isLayerDocument(source);
  $('shelf-copy').textContent=skill?'스킬 복사본 열기':'VFX 복사본 열기';
  $('destination').textContent=skill?'스킬 조립은 한 줄로 합쳐 VFX에 넣거나 스킬에 원래 구간별로 펼칠 수 있어요.':
    '스킬에 사용하면 다음 화면에서 대상과 발동 시점을 확인하고 적용합니다.';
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
function draw(preferred=selected?.document.name){
  const query=search.value.trim().normalize('NFC').toLowerCase();
  const matches=shelf.items.filter(item=>item.document.name.toLowerCase().includes(query));
  list.replaceChildren();
  $('total').textContent=matches.length+'개';
  for(const item of matches){
    const button=document.createElement('button'),kind=document.createElement('small');
    button.textContent=button.dataset.name=item.document.name;
    kind.textContent=vfxKind(item.document);
    button.append(kind);
    button.onclick=()=>{status('');select(item);};
    list.append(button);
  }
  const empty=$('shelf-empty');
  empty.hidden=!!matches.length;
  empty.querySelector('p').textContent=query?'이 이름으로 보관한 효과가 없어요.':shelf.unreadable?
    '읽을 수 있는 효과가 없습니다. 기존 항목은 그대로 두었습니다.':'아직 보관한 효과가 없어요.';
  $('first-vfx').hidden=!!query||!!shelf.unreadable;
  $('clear-search').hidden=!query;
  select(matches.find(item=>item.document.name===preferred)??matches[0]);
}
function refresh(preferred){
  try{
    shelf=listVfx(localStorage);
    search.disabled=false;
    $('shelf-warning').hidden=!shelf.unreadable;
    $('shelf-warning').textContent='보관본 '+shelf.unreadable+'개를 읽지 못했습니다. 나머지 효과를 사용할 수 있어요.';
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
  location.href='easy.html?'+params;
}
$('shelf-copy').onclick=()=>open('copy');
$('shelf-add').onclick=()=>open('add');
$('shelf-skill').onclick=()=>open('skill');
$('shelf-delete').onclick=()=>{
  if(!selected||!confirm('「'+selected.document.name+'」을 내 VFX에서 삭제할까요? 이미 사용한 작업은 유지됩니다.'))return;
  try{removeVfx(localStorage,selected);status('보관본을 삭제했어요.');refresh();}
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
window.addEventListener('storage',event=>{if(!event.key||event.key.startsWith('pixel-vfx-studio.vfx-library.v1.'))refresh();});
refresh(new URLSearchParams(location.search).get('selected'));requestAnimationFrame(tick);
