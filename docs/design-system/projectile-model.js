import {projectileStudy} from '../../tools/material-research/projectiles.js';

// Approval is per use. Straight and bent inputs share a single drawing.
export const selectedShots={
  'lightning.flight':{title:'투사체 비행',mark:17,purpose:'휴지기 보완 구체와 잔상 1차를 합칩니다. 기존 잔상 예시는 이전 구체를 유지합니다.'},
  'lightning.expire':{title:'사거리 만료',mark:39,purpose:'타격 없이 구체의 전하가 줄어듭니다. 가느다란 전류가 마지막까지 남습니다.'},
  'ice.flight':{title:'투사체 비행',mark:24,purpose:'구체 3차와 잔상 3차를 합칩니다. 결정면은 고정하고 반사와 냉기만 이동합니다.'},
  'ice.expire':{title:'사거리 만료',mark:42,purpose:'약한 관성으로 결정이 갈라지고 지나온 길의 서리는 천천히 걷힙니다.'},
  'ice.cancel':{title:'투사체 취소',mark:37,purpose:'충돌 섬광 없이 네 장에 결정과 잔상을 함께 접습니다.'},
  'lightning.cancel':{title:'투사체 취소',version:'second',compare:'recall',mark:37,purpose:'첫 장에 전류 길이를 남기고 세 장에 구체와 잔상을 함께 거둡니다.'},
  'ice.hit':{title:'투사체 명중',version:'second',compare:'shatter',mark:39,purpose:'접촉 즉시 구체가 각진 조각으로 갈라집니다. 처음 두 장의 빛을 줄이고 꼬리를 서리로 흩습니다.'},
  'lightning.hit':{title:'투사체 명중',version:'second',compare:'bolt',mark:37,purpose:'접촉 직후 세 장의 빛 번짐을 줄이고 전기 가지를 양옆으로 돌립니다. +5·+9에 같은 길을 다시 밝힙니다.'}
};

export const shotVersion=id=>selectedShots[id]?.version??'first';

export function approvedShot(id,seed,path='normal',wake=false,signal){
  if(!Object.hasOwn(selectedShots,id))throw RangeError('Unapproved projectile');
  const [kind,role]=id.split('.'),flight=role==='flight';
  const s=projectileStudy(kind,seed,path,signal);
  const mark=flight?Math.min(selectedShots[id].mark,s.stop-1):s.stop+selectedShots[id].mark-36;
  return {length:flight?s.stop:s.length,stop:s.stop,mark,read(n){
    if(flight&&n>=s.stop)throw RangeError('Outside flight');
    return s.read(n,flight?'hit':role,wake?'trail':'all',shotVersion(id));
  }};
}
