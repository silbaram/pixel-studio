// What a comparison calls its left side, what it calls a frame with nothing dense enough
// to measure, what its work files are called, and how to choose its right side in the
// editor. The tests hold all of it against what the files, the frames and the lists are.
import {guidedEffect} from '../../src/core/guided-authoring.js';
import {draftsFor,editionsFor} from '../../src/effects/material-parts/editions.js';
import {area,mass} from './drawings.js';

// The name of that side in the pictures and on the buttons. Only the plain original is
// called the original. The layer alone may be the original where the whole is not.
export const leftName=({whole,base,before},kind)=>(kind==='whole'?whole?.label??base:before?.label)??'원본';

// What the work file of that whole side holds. It is read from the file, so it cannot say
// that a version under review is what is in use.
export function standing({cues}){
  const found=new Map();
  for(const {effect,options:{edition}} of cues)if(edition){
    const confirmed=editionsFor(effect).find(e=>e.id===edition),{label}=confirmed??draftsFor(effect).find(e=>e.id===edition);
    found.set(label.replace(/ · 검토 중$/,''),confirmed?'확정판':'검토판');
  }
  return found.size?[...found].map(([label,kind])=>kind+' ‘'+label+'’').join(', ')+' 포함':'지금 쓰이는 그림';
}

// Whether the lists offer what is on the right. An effect that is `apart` puts two confirmed layers
// together: each can be chosen, and no list offers a version of the complete effect with both. Of one
// that is confirmed for the 'whole' it is the other way round: only the complete effect has it.
export const offered=({confirmed,apart},kind)=>confirmed==='whole'?kind==='whole':!!(confirmed||apart&&kind==='smoke');

// A frame in which nothing is dense enough to measure is empty or only nearly so. Those are
// two different things: the last trace of a smoke can be measured and hardly be seen.
export function faint(f,limit=40){
  const cells=area(f,1),dense=area(f,limit);
  if(!cells)return '색이 있는 칸이 없습니다 · 아직 나오지 않았거나 완전히 걷혔습니다.';
  return (dense?'조금만 보입니다 · 짙은 칸 '+dense+'개':'아주 옅습니다 · 짙은 칸 없음')+' · 색이 있는 칸 '+cells+'개, 모두 더해 '+mass(f).toFixed(1)+'칸의 양';
}

// A left side that is not the plain original is called by its own version, so two files
// that hold different pictures never come with the same name.
export function fileName(effect,kind,seed,form){
  const {edition,whole,before}=effect,left=form==='original'&&(kind==='whole'?whole?.original:before?.edition);
  return (left?left+'-':(kind==='whole'&&whole?.candidate||edition)+'-'+form+'-')+kind+'-seed'+seed+'.guided.json';
}

// How to choose the drawing on the right in the editor: as a layer, and as the complete
// effect if there is one. The names are those of the editor's own lists, so nothing can be
// said to be there that is not. `what` is what changes in that layer.
const object=word=>word+'’'+((word.charCodeAt(word.length-1)-0xac00)%28?'을':'를');
export function choosing({kinds,edition,whole,apart,confirmed},what){
  const listed=(kind,id)=>editionsFor(kinds[kind]).find(e=>e.id===id).label,{title,label}=guidedEffect({},kinds.smoke).part;
  if(confirmed==='whole')return 'VFX 제작에 완성 효과 ‘'+guidedEffect({},kinds.whole).label.replace(/^pixelfx · /,'')+'’ 하나를 추가하고 속성의 그림 버전에서 ‘'+object(listed('whole',whole?.candidate??edition))+' 고릅니다. 완성 효과만 확정했습니다. '+(what??label)+' 하나로는 목록에 없고 아래 재료 파일로 엽니다. 새로 추가하면 확정한 버전으로 시작합니다. 바뀌는 재료는 '
    // One that puts two together changes the other layer as well, by the version that is on both sides.
    +(whole?.original?'함께 든 ‘'+listed('whole',whole.original)+'’의 재료와 '+(what??label)+', 둘입니다.':(what??label)+' 하나입니다.');
  const said=['VFX 제작의 기존 재료에서 '+title+'의 ‘'+object(label)+' 추가하고 속성의 그림 버전에서 ‘'+object(listed('smoke',edition))+' 고릅니다.'];
  if(kinds.whole){
    const name=guidedEffect({},kinds.whole).label.replace(/^pixelfx · /,''),both=whole?.candidate??edition;
    said.push('완성 효과 ‘'+name+(apart?'’에서는 둘 가운데 하나만 고를 수 있습니다. 둘을 함께 쓴 완성 효과는 목록에 없고 아래 전체 파일로 엽니다.':both===edition?'’에도 같은 이름이 있습니다.':'’에서는 함께 쓰는 버전 ‘'+object(listed('whole',both))+' 고릅니다.'));
  }
  return said.join(' ')+' 새로 추가하면 확정한 버전으로 시작합니다. 바뀌는 재료는 '+(what??label)+' 하나입니다.';
}
