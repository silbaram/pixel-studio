import {parseSeed,randomSeed,seeds} from './study-model.js';

const $=id=>document.getElementById(id);

// Track the applied seed separately from unsubmitted text. Frame rendering,
// review storage and the address must always describe the same sample.
export function seedControls(query,refresh,sync){
  const field=$('seed'),error=$('seedError'),loop=$('loop'),shuffle=$('randomLoop');
  const lock=$('lockSeed'),random=$('randomSeed'),back=$('previousSeed');
  const initial=parseSeed(query.get('seed'));
  let current=initial??seeds[0],previous=null;
  let locked=query.get('locked')==='1';
  shuffle.checked=!locked&&query.get('shuffle')==='1';
  if(shuffle.checked)loop.checked=true;

  const presets=seeds.map(value=>{
    const b=document.createElement('button');
    b.textContent=value;b.dataset.seed=value;
    b.onclick=()=>select(value);
    $('seedPresets').append(b);
    return b;
  });
  function message(text=''){
    error.hidden=!text;error.textContent=text;
    field.setAttribute('aria-invalid',String(!!text));
  }
  function display(){
    message();field.value=current;field.readOnly=locked;
    lock.setAttribute('aria-pressed',String(locked));
    lock.textContent=locked?'고정 해제':'시드 고정';
    for(const b of [random,$('applySeed'),shuffle,...presets])b.disabled=locked;
    back.disabled=locked||previous===null;
    back.title=previous===null?'이전 시드가 없습니다':'시드 '+previous+' 다시 보기';
    for(const b of presets)b.setAttribute('aria-pressed',String(Number(b.dataset.seed)===current));
  }
  function update(value){
    if(value!==current){previous=current;current=value}
    display();
  }
  function select(value){
    if(locked)return;
    const changed=value!==current;
    update(value);
    if(changed)refresh();
  }
  function stopShuffle(){
    if(shuffle.checked){shuffle.checked=false;sync()}
  }
  $('seedForm').onsubmit=e=>{
    e.preventDefault();
    const next=parseSeed(field.value);
    if(next===null){
      message('0부터 4,294,967,295까지의 정수를 입력하세요. 현재 시드 '+current+'를 유지합니다.');
      field.focus();
      return;
    }
    select(next);
  };
  field.oninput=()=>{message();stopShuffle()};
  field.onkeydown=e=>{if(e.key==='Escape')display()};
  random.onclick=()=>select(randomSeed(current));
  back.onclick=()=>{if(previous!==null){stopShuffle();select(previous)}};
  lock.onclick=()=>{
    locked=!locked;
    if(locked)shuffle.checked=false;
    display();sync();
  };
  shuffle.onchange=()=>{
    if(shuffle.checked){loop.checked=true;display()}
    sync();
  };
  loop.onchange=()=>{if(!loop.checked)stopShuffle()};
  // Don't replace the answer form while someone is filling it out.
  $('form').addEventListener('focusin',stopShuffle);
  $('checks').addEventListener('focusin',stopShuffle);
  display();
  if(query.has('seed')&&initial===null)message('주소의 시드가 유효하지 않아 기본 시드 '+current+'를 사용합니다.');
  return {
    get value(){return current},
    advance(){
      if(locked||!shuffle.checked||!loop.checked)return false;
      update(randomSeed(current));
      return true;
    },
    restore(value){
      shuffle.checked=false;
      if(value!==current)locked=false;
      update(value);
    },
    write(url){
      for(const [k,v] of [['seed',current===seeds[0]?null:current],['locked',locked?1:null],['shuffle',shuffle.checked?1:null]]){
        if(v===null)url.searchParams.delete(k);else url.searchParams.set(k,v);
      }
    }
  };
}
