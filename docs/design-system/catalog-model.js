// One entry per approved use. Frames are borrowed from the studies, never painted here.
import {materialStudy} from './material-cases.js';
import {contrastStudy,spikeReference} from '../../tools/material-research/contrast-study.js';
import {fireExample,examples} from './fire-guide-model.js';
import {smokeStudy,smokeScenes,selectionStep} from '../../tools/material-research/smoke-study.js';
import {facetStudy} from '../../tools/material-research/ice-facet.js';
import {iceImpact} from '../../tools/material-research/ice-impact.js';
import {iceTrailStudy} from '../../tools/material-research/ice-trail.js';
import {selectedShots,approvedShot} from './projectile-model.js';

export const names={lightning:'번개',ice:'얼음',fire:'불',smoke:'연기'};
export const catalog={};
function register(group,key,title,version,purpose,guide,compare,mark){
  const id=group+'.'+key;
  catalog[id]={id,group,key,title,version,purpose,guide,compare,mark};
}

for(const [key,title,version,purpose,axis,mark] of [
  ['orb','구체','1차 · 휴지기 보완','방전 사이에도 푸른 전류가 남고 같은 꺾임에서 다시 밝아집니다.','orb',20],
  ['trail','비행 잔상','1차','가는 전류가 구체가 지나온 길에 남고 뒤쪽부터 가늘어집니다.','trail&route=normal&orb=1',17],
  ['burst','공중 폭발','2차 · 고리 켬','접촉점을 붙잡고 끊어진 고리를 펼칩니다. 두 주 줄기의 끝부터 거둡니다.','burst2&ring=1',3]
])register('lightning',key,title,version,purpose,'materials.html?axis=guide&ref='+key+'#lightning','materials.html?axis='+axis+'#lightning',mark);

for(const [key,title,version,purpose,chapter,compare,mark] of [
  ['orb','구체','3차','비대칭 결정면을 고정하고 능선 위의 반사만 옮깁니다.','orb','materials.html?axis=trio3#ice',15],
  ['spikes','가시','5차 · 시점 3차 · 예고 구분선 보완','능선을 따라 빛이 오릅니다. 파쇄 직전 41·42번에는 흰 면 사이에 앞쪽 가시의 경계를 남깁니다.','shatter','ice-spikes.html?pair=view&angle=45#all',41],
  ['trail','잔상','3차','결정의 두께를 고정하고 가장자리의 냉기를 꼬리 쪽으로 흘립니다.','trail','ice-trail.html?pair=frost#solo',12],
  ['burst','지면 폭발','잔해 3차 · 시점 2차','고리와 일곱 가시가 같은 바닥을 쓰고 파편이 그 위에 떨어집니다.','burst','ice-impact.html?pair=view&angle=45#burst',8],
  ['block','블록 파쇄','2차 · 예고 보완','두 장의 흰 예고에 푸른 모서리를 남깁니다. 균열이 단면으로 이어지고, 조각이 모서리부터 땅에 닿습니다.','block','ice-impact.html?block=view&blockAngle=45#shatter',20]
])register('ice',key,title,version,purpose,'ice-guide.html#'+chapter,compare,mark);

for(const [id,{title,purpose,mark,version,compare}] of Object.entries(selectedShots)){
  const [group,key]=id.split('.');
  register(group,key,title,version==='second'?'2차':'1차',purpose,'projectiles.html?view=guide&ref='+id,
    'projectiles.html?view='+(compare??key),mark);
  catalog[id].projectile=true;
}

const fireVersions={
  flight:'2차',contact:'2차',drift:'2차',pull:'3차',cool:'끝부터 냉각',
  single:'60장',repeat:'개선 24장',camp:'2차 · 탑뷰 보완',torch:'2차',
  floor:'3차 · 불결 보완 2차',wall:'3차',jet:'2차'
};
const distinctions={
  contact:'구체가 닿는 36번에 흰 중심과 폭발을 잇습니다. 이 예시는 단발을 연결하며 연사 시 폭발만 개선 24장으로 고릅니다.',
  single:'명중과 같은 타격을 표적 위에서 봅니다. 단발·강공격은 명중부터 60장 동안 불씨와 연기를 남깁니다.',
  repeat:'가로 틈을 고친 24장 폭발입니다. 초당 세 발로 네 번 맞히며 +7장부터 중심과 다음 탄 쪽을 비웁니다.',
  drift:'만료 시 충격 섬광 없이 구체의 잔열만 앞으로 나아가다 감속합니다. 같은 장면의 꼬리는 잔상 소멸에서 확인하세요.',
  cool:'만료와 같은 비행입니다. 잔상만 보기로 오래된 끝부터 식는 과정을 봅니다. 명중 11장, 만료 15장, 취소는 예외로 3장 동시 수축입니다.'
};
for(const [key,version] of Object.entries(fireVersions)){
  const item=examples[key];
  const compare=key==='flight'?item.links[0][1]:item.links[1][1];
  register('fire',key,item.label,version,distinctions[key]??item.rule,'fire-guide.html?view='+key,compare,key==='flight'?17:item.marks[1][0]);
}

for(const [key,title,purpose,mark] of [
  ['ground','지면 연막','시야를 막는 연막입니다. 시차를 두고 감속 팽창하며 지면을 따라 퍼집니다.',16],
  ['air','독립 공중 연기','바닥 없이 사방으로 밀려납니다. 말린 안쪽을 어둡게 하고 가장자리와 속에 틈을 엽니다.',21],
  ['trail','이동 잔상','도착 전 마지막 7장을 미리 아는 장면입니다. 먼저 나온 연기는 지나온 곳에 남깁니다.',47],
  ['burst','폭발 후 연기','단발·강공격은 명중을 0번으로 봅니다. 17번까지 타격을 유지하고 갈래가 걷히면서 표적을 드러냅니다.',34],
  ['camp','모닥불 연기','숯과 불티를 가리지 않게 옅은 갈래를 남깁니다. 120번에 공급이 끊깁니다.',146],
  ['torch','횃불 연기','분리 속도에 따라 폭과 기울기가 바뀝니다. 불이 꺼진 뒤에도 가는 말림이 남습니다.',72],
  ['jet','화염방사기 연기','분사의 관성을 이어받아 불끝에서 늦게 떨어집니다. 264번 중단 뒤의 여운을 보세요.',278]
]){
  const target='smoke-study.html?view='+key+'&step=';
  const version={native:'A-5 원래 농도',study:'1차',second:'2차',third:'3차'}[smokeScenes[key].approved];
  register('smoke',key,title,version,purpose,target+'guide',target+selectionStep(key),mark);
}

// Exactly one smoke pass per new composition. These four pairs already
// compare the original embedded smoke with the approved replacement.
export const combinations=[
  ['single','burst','baseline','단발·강공격 60장','명중 시점이 연기 0번입니다. 18번부터 서서히 걷힙니다.'],
  ['camp','camp','original','모닥불','숯·불티·시점은 유지하고, 소화 뒤 옅은 갈래를 남깁니다.'],
  ['torch','torch','original','횃불','분리할 때의 속도로 가느다란 연기를 기울입니다.'],
  ['jet','jet','full','화염방사기','분사 방향과 잔열을 유지하고 불끝에서 갈라집니다.']
].map(([fire,smoke,step,title,rule])=>({fire,smoke,step,title,rule}));
export const unchanged=['repeat','floor','wall'];

export function sample(id,seed,{wake=false,only=false,route='normal',signal}={}){
  if(!Object.hasOwn(catalog,id))throw RangeError('Unknown drawing reference');
  const {group,key}=catalog[id];
  if(catalog[id].projectile)return approvedShot(id,seed,route,wake,signal);
  if(group==='fire'){
    const study=fireExample(key,seed);
    return {...study,height:key==='flight'?168:undefined,
      read:n=>study.read(n,wake&&key==='cool'?'wake':'all',30)[0]};
  }
  if(group==='smoke'){
    const study=smokeStudy(key,seed);
    return {length:study.length,target:only?null:smokeScenes[key].target,
      read:n=>study.read(n,'guide',only?'smoke':'all',30)[0]};
  }
  if(id==='lightning.orb'||id==='ice.block'){
    const pair=contrastStudy(key,seed);
    return {length:pair.length,read:n=>pair.read(n,45)[1]};
  }
  if(group==='lightning'){
    const study=materialStudy(group,seed,key==='burst'?'burst2':key,'normal');
    if(key==='trail')return {length:study.length,x:n=>study.point(n).x-213,y:n=>study.point(n).y-135,
      read:n=>study.read(n,'trail',true)[1]};
    return {length:study.length,read:n=>study.reference(n)};
  }
  if(key==='orb'){
    const study=facetStudy(seed);
    return {length:36,read:n=>study.read(n).third};
  }
  if(key==='trail'){
    const study=iceTrailStudy(seed);
    return {length:36,read:n=>study.read(n).frost};
  }
  if(key==='spikes')return spikeReference(seed);
  const study=iceImpact('burstView',seed);
  return {length:54,read:n=>study.read(n,{angle:45})[1]};
}
