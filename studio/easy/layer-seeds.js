import {parseSeed,randomSeed} from '../../src/core/seed.js';
import {seedTarget,setLayerSeed} from './layer-seed-model.js';

export function bindLayerSeeds({read,apply,preview,clear,notify}){
  const $=id=>document.getElementById(id);
  const panel=$('vfx-seeds'),toggle=$('vfx-seed-toggle'),field=$('vfx-seed'),hint=$('vfx-seed-hint');
  const random=$('vfx-seed-random'),lock=$('vfx-seed-lock'),previous=$('vfx-seed-back');
  const shuffle=$('vfx-seed-loop'),loop=$('loop');
  let target,key,locked=false,prior=null,sample=null,documentRef;
  const current=()=>sample??target.value;
  const presets=[5,3,17,73].map(value=>{
    const b=document.createElement('button');
    b.type='button';b.textContent=value;b.dataset.seed=value;
    b.onclick=()=>choose(value);
    $('vfx-seed-presets').append(b);
    return b;
  });
  function draw(){
    const value=current();
    field.value=value;field.readOnly=locked;
    field.setAttribute('aria-invalid','false');
    field.title='0 ~ '+target.max.toLocaleString('ko-KR');
    panel.querySelector('label').textContent=target.label;
    toggle.textContent=(shuffle.checked?'랜덤 시드 ':locked?'고정 시드 ':'시드 ')+value+(panel.hidden?' ▾':' ▴');
    toggle.title=target.label+' 조절';
    toggle.toggleAttribute('data-random',shuffle.checked);
    lock.setAttribute('aria-pressed',String(locked));
    lock.textContent=locked?'고정 해제':'시드 고정';
    previous.disabled=locked||prior===null;
    previous.title=prior===null?'이전 시드가 없습니다':'시드 '+prior+' 다시 보기';
    shuffle.disabled=locked||!documentRef.cues.length;
    for(const b of [random,$('vfx-seed-apply'),...presets])b.disabled=locked;
    for(const b of presets)b.setAttribute('aria-pressed',String(Number(b.dataset.seed)===value));
    hint.classList.remove('error');
    hint.textContent=shuffle.checked?'반복할 때마다 바뀝니다. 일시정지·고정·저장하면 현재 시드를 적용합니다.':
      locked?'고정 해제 후 시드를 바꿀 수 있습니다.':
      !documentRef.cues.length?'연기·잔상·파편을 추가하면 시드별 모양을 확인할 수 있어요.':
      target.hint??'선택 레이어에만 적용됩니다. 범위 0 ~ '+target.max.toLocaleString('ko-KR');
  }
  function sync(reset=false){
    const {doc,selectedId}=read();
    const next=seedTarget(doc,selectedId);
    const id='pixel-vfx-studio.seed-lock:'+JSON.stringify([doc.id,next.type,next.id]);
    if(!reset&&documentRef===doc&&key===id&&next.hint===target.hint)return;
    if(reset||key!==id)prior=null;
    else if(next.value!==target.value)prior=target.value;
    if(sample!==null)clear();
    sample=null;shuffle.checked=false;
    documentRef=doc;key=id;target=next;
    try{locked=sessionStorage.getItem(key)===String(target.value)}catch{locked=false}
    draw();
  }
  function choose(value){
    if(locked)return false;
    const before=current(),last=prior;
    if(value!==target.value&&!apply(d=>setLayerSeed(d,target,value)))return false;
    if(sample!==null)clear();
    sample=null;shuffle.checked=false;
    prior=before!==value?before:last;
    draw();
    return true;
  }
  function settle(){
    if(!shuffle.checked)return true;
    return choose(current());
  }
  function advance(){
    if(!shuffle.checked||locked)return;
    const old=current(),value=randomSeed(old,target.max);
    try{
      preview(d=>setLayerSeed(d,target,value));
      prior=old;sample=value;draw();
    }catch(error){
      clear();sample=null;shuffle.checked=false;draw();
      notify('랜덤 반복을 중지했습니다. '+error.message);
    }
  }
  toggle.onclick=()=>{
    panel.hidden=!panel.hidden;
    toggle.setAttribute('aria-expanded',String(!panel.hidden));
    draw();
  };
  panel.onsubmit=e=>{
    e.preventDefault();
    const value=parseSeed(field.value,target.max);
    if(value===null){
      hint.textContent='0 ~ '+target.max.toLocaleString('ko-KR')+' 사이 정수를 입력하세요. 현재 시드 '+current()+' 유지';
      hint.classList.add('error');field.setAttribute('aria-invalid','true');field.focus();
    }else choose(value);
  };
  field.onfocus=()=>{if(shuffle.checked)settle()};
  field.onkeydown=e=>{if(e.key==='Escape'){e.preventDefault();draw()}};
  random.onclick=()=>choose(randomSeed(current(),target.max));
  previous.onclick=()=>{if(prior!==null)choose(prior)};
  lock.onclick=()=>{
    if(!settle())return;
    locked=!locked;
    try{
      if(locked)sessionStorage.setItem(key,String(target.value));
      else sessionStorage.removeItem(key);
    }catch{notify('이 창을 새로고침하면 시드 고정이 해제됩니다.')}
    draw();
  };
  shuffle.onchange=()=>{
    if(shuffle.checked){loop.checked=true;draw()}
    else choose(current());
  };
  loop.addEventListener('change',()=>{if(!loop.checked)settle()});
  // Freeze the choice when opening the save UI, before the user starts
  // typing a name or choosing an export format.
  for(const id of ['layer-save','layer-export']){
    $(id).addEventListener('click',e=>{
      if(e.currentTarget.getAttribute('aria-expanded')==='false'&&!settle())e.stopImmediatePropagation();
    },{capture:true});
  }
  return {sync,advance,settle};
}
