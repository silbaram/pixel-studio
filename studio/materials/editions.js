import {draftsFor,editionsFor} from '../../src/effects/material-parts/editions.js';
import {defaultEdition} from '../../src/effects/material-parts/defaults.js';
import {marginFor} from '../../src/effects/material-parts/margin.js';

// A draft under review is named only where a layer already has it.
const draftOf=(id,value)=>draftsFor(id).filter(e=>e.id===value);
export const editionLabel=(id,value,style)=>
  [...editionsFor(id,style),...draftOf(id,value)].find(e=>e.id===value)?.label??'';

// Lists the confirmed versions and marks the one a new layer starts with. The drawing from before
// there were versions is not offered. A layer saved without one still has it, so there it is named
// and stays until another is picked. That holds for every material and effect alike.
export function editionControl(id,name,current,onChoose,style){
  const editions=[...editionsFor(id,style),...draftOf(id,current)];
  if(!editions.length)return null;
  const label=document.createElement('label'),select=document.createElement('select'),hint=document.createElement('small');
  label.className='variant-control edition-control';
  select.setAttribute('aria-label',name+' 그림 버전');
  const first=defaultEdition(id);
  if(!current)select.add(new Option('이전 저장본의 그림',''));
  for(const e of editions)select.add(new Option(e.label+(e.id===first?' (기본)':''),e.id));
  select.value=current??'';
  // The texts compare with the drawing from before there were versions, which is not in the list.
  const hintOf=e=>e.hint.replaceAll('원본','이전 그림');
  // A few versions are described at once. Of more, only the chosen one is.
  const all=editions.length>3?'고를 수 있는 그림이 '+editions.length+'개 있습니다. 하나를 고르면 무엇이 달라지는지 여기에 나옵니다.':
    editions.map(e=>e.label+' · '+hintOf(e)).join(' ');
  const show=()=>{const chosen=editions.find(e=>e.id===select.value);hint.textContent=chosen?hintOf(chosen):all;};
  select.onchange=()=>{
    if(onChoose(select.value||undefined)===false)select.value=current??'';
    else current=select.value||undefined;
    show();
  };
  show();
  label.append('그림 버전',select,hint);
  return label;
}

// The room above and below a layer's own frame. New layers have it, saved ones
// keep the frame they were saved with.
const smoke=room=>room&&{label:'위아래 여백',hint:'높이 오르는 연기가 위에서 잘리지 않게 위아래로 '+room[1]+'px씩 넓힙니다. 위치, 움직임과 시간은 그대로이고 출력 크기만 커집니다.'};
// The same for a separate material whose pieces go further with some seeds than with others.
export const strayWords={label:'멀리 가는 조각까지 담기',hint:'시드나 퍼짐에 따라 멀리 가는 조각이 잘리지 않게 그림 영역을 넓힙니다. 위치, 움직임과 시간은 그대로이고 출력 크기만 커집니다. 새로 넣은 레이어는 켜져 있고, 예전에 저장한 레이어는 직접 켤 때까지 예전 크기입니다. 이 선택을 모르는 이전 버전의 Studio는 켜진 작업을 열지 못하니, 거기서 열 파일은 끈 채로 따로 저장하세요.'};
// `value` is the word that a layer gets when the box is ticked: see kitMargin in src/effects/kit-materials.js.
export function marginControl(id,name,current,onChoose,words=smoke(marginFor(id)),value='full'){
  if(!words)return null;
  const label=document.createElement('label'),box=document.createElement('input'),line=document.createElement('span'),hint=document.createElement('small');
  label.className='variant-control margin-control';
  box.type='checkbox';
  box.checked=!!current;
  box.setAttribute('aria-label',name+' '+words.label);
  hint.textContent=words.hint;
  box.onchange=()=>{
    if(onChoose(box.checked?value:undefined)===false)box.checked=!!current;
    else current=box.checked;
  };
  line.append(box,' '+words.label);
  label.append(line,hint);
  return label;
}
