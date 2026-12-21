// Approved fireball endings. These entries drive the guide, not Studio defaults.
const hit='명중 2차',expire='만료 2차',cancel='취소 3차';
const single='단발·강공격 60장',repeat='연사용 개선 24장';
export const references={
  contact:{
    title:hit,labels:['명중 2차 · 접촉과 팽창'],reasons:['hit'],compare:'hit2',
    question:'충돌하는 장에서 마지막 흰 중심을 폭발의 중심에 잇습니다.',
    note:'구체가 작아지기 전에 불길을 바깥으로 펼칩니다. 흰 중심은 두 장 이어지고, 밝기는 접촉 한 장 뒤에 정점에 이릅니다.'
  },
  drift:{
    title:expire,labels:['만료 2차 · 잔열의 감속'],reasons:['expire'],compare:'expire2',
    question:'사거리가 끝나면 마지막 열만 앞으로 흘려보냅니다.',
    note:'마지막 세 번의 이동에서 방향과 속도를 얻습니다. 중심이 12장 안에 풀리고, 지나온 길은 제자리에서 먼저 생긴 부분부터 식습니다.'
  },
  pull:{
    title:cancel,labels:['취소 3차 · 함께 수축'],reasons:['cancel'],compare:'cancel3',
    question:'취소하면 구체와 잔상을 세 장 안에 함께 거둡니다.',
    note:'비행을 즉시 멈추고, 불끝이 지나온 경로를 따라 구체 쪽으로 접히게 합니다. 세 장 뒤에는 붉은 덩어리가 남지 않습니다.'
  },
  cool:{
    title:'잔상 소멸',labels:['명중 · 불끝부터 11장','만료 · 불끝부터 15장','취소 · 함께 수축 3장'],
    reasons:['hit','expire','cancel'],compare:'wake',layer:'wake',
    question:'잔상은 먼저 생긴 불끝부터 식힙니다. 취소할 때는 구체와 함께 수축합니다.',
    note:'명중과 만료는 이미 생긴 불길을 그 자리에 둡니다. 모두 보기에서 구체와 잔상을 함께 보고, 잔상만 보기에서 식는 순서를 확인하세요.'
  },
  single:{
    title:single,labels:[single],volley:true,kinds:['long'],rate:0,compare:'rapid',
    question:'한 발의 무게를 남길 때는 불씨와 연기까지 60장 동안 보여 줍니다.',
    note:'30fps에서 2초입니다. 같은 지점을 빠르게 반복해서 맞히면 뒤늦게 커지는 연기가 다음 탄을 가릴 수 있습니다.'
  },
  repeat:{
    title:repeat,labels:[repeat],volley:true,kinds:['rapid'],rate:3,compare:'rapid',
    question:'같은 표적에 연속으로 맞힐 때는 중심을 먼저 비우고 바깥 불끝을 남깁니다.',
    note:'30fps에서 최대 0.8초입니다. +7장부터 접근 방향과 중심을 비웁니다. 초당 2발과 3발에서 다음 명중 직전의 가림을 비교하세요.'
  }
};
export const overview={
  labels:[hit,expire,cancel],reasons:['hit','expire','cancel'],
  question:'명중하면 즉시 팽창하고, 만료하면 앞으로 풀리고, 취소하면 안으로 접힙니다.',
  note:'위 여섯 기준을 누르면 하나씩 재생됩니다. 명중 예시는 단발용 60장을 씁니다. 초당 2발과 3발을 비교하려면 연사용 개선 24장을 선택하세요.'
};
export const volleyComparison={
  volley:true,reason:'hit',labels:[single,'기존 후보 24장',repeat],kinds:['long','old','rapid'],layer:'all',
  question:'단발은 불씨와 연기까지 남기고, 연사는 다음 탄이 올 자리를 먼저 비웁니다.',
  note:'가운데는 +12~14장에 급히 줄어드는 기존 후보입니다. 오른쪽 기준작은 +18장까지 바깥 불끝이 검붉게 식습니다. 연사에서는 같은 표적에 네 발을 쏩니다.'
};

// A historical panel is marked only when its whole displayed layer matches.
// In particular, a cancellation in the old wake comparison is not a reference.
export function selectedPanels(view,reason,layer='wake'){
  if(view==='wake')return reason==='cancel'||layer!=='wake'?[]:[2];
  if(view==='end'||view==='hit')return [];
  if(view==='end2')return [0,1];
  if(view==='quick'||view==='quick3')return [0];
  if(view==='cancel3')return [2];
  if(view==='seams'||view==='hit2'||view==='expire2')return [1];
  if(view==='rapid')return [0,2];
  if(view==='end3')return [0,1];
  if(view==='guide'||Object.hasOwn(references,view))return [0,1,2];
  return [];
}
