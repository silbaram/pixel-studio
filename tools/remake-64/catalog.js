// Five moves in style A. Confirmed and in the picker are the meteor without its left scene, the ice lance and the lightning of this
// folder, the revised meteor and hammer of ../remake-65, and the fireball that is the confirmed drawing in other tones (../remake-66).
// The first style A drafts of the meteor, the fireball and the hammer and the revised fireball exist on this page only.
// Shared by this comparison, its worker, the approved comparison (the way in from there) and the tests.
import {index} from '../remaining-review/catalog.js';

// A drawing keeps its number for good, so that every link that was given out still opens the same pictures: 0 the original, 1 the
// confirmed drawing, 2 the one without the left scene, 3 the first style A draft, 4 the revised one, 5 the confirmed one in new tones.
// `editions` says which of these numbers stand in the picker, and under which name. One number twice is one drawing with the grey
// figure on the left and the new one on the right.
const ref=(id,name)=>({name,href:'../../docs/design-system/catalog.html?id='+id});
const LIST=[
  {key:'meteor-call',approved:'opened-rift',editions:{1:'opened-rift',2:'lone-meteor',4:'driven-boulder'},base:'remake-62/meteor-call.js',cleared:'meteor-call-cleared.js',revised:'remake-65/meteor-call-a2.js',pose:63,hue:'#c8a4ff',
    names:['오리지널','기존 확정판','제거 확정판','A 첫판','A 확정판'],pairs:['234','24','124','14','34','123','12','13','23','02','03','04','013'],
    refs:[ref('fire.flight','불 비행 잔상'),ref('fire.contact','불 명중'),ref('fire.cool','불 잔상 소멸'),ref('smoke.burst','폭발 후 연기'),ref('smoke.ground','지면 연막')],
    fix:'A 확정판은 첫판에서 F62~65의 둥근 흰 덩어리를 없애고, 바닥에 박히는 돌과 곧은 충격살 열일곱 갈래를 세웠습니다. 무거운 돌 여덟 개가 천천히 돌며 떨어져 먼지를 일으킵니다. 왼쪽 연출이 없는 제거 확정판이 비교 기준입니다.',
    gap:'제거 확정판은 불과 연기가 잔 알갱이로 뭉치고, 빛이 화면 절반까지 번지고, 파편 수백 개가 함께 튑니다. A 두 판은 넓은 단색 면과 말리는 연기, 광원 가까운 빛, 크기가 다른 적은 파편으로 그렸습니다. 틈의 위치와 낙하 경로, F62 충돌은 같습니다.',
    lack:'운석 몸체와 보라색 틈에 맞는 A 기준작은 아직 없어 다섯 원칙과 불 기준으로 그렸습니다.'},
  {key:'fireball-throw',approved:'splashing-fire',editions:{1:'splashing-fire',5:'tempered-fire'},base:'remake-61/fireball-throw.js',revised:'remake-65/fireball-throw-a2.js',toned:'remake-66/fireball-throw-tone.js',pose:44,hue:'#ffb56b',
    names:['오리지널','기존 확정판','','A 첫판','A 보완판','색 확정판'],pairs:['145','15','45','134','14','34','13','05','03','04','013'],
    refs:[ref('fire.flight','불 비행 잔상'),ref('fire.contact','불 명중'),ref('fire.single','단발·강공격'),ref('smoke.burst','폭발 후 연기'),ref('fire.camp','모닥불')],
    fix:'색 확정판은 기존 확정판의 그림에서 색과 명암만 바꿨습니다. 칸의 위치, 투명도, 빛은 모든 장에서 기존 확정판과 같습니다. 흰색을 타격점으로 좁히고, 멀어질수록 금색 · 주황 · 진홍으로 식혀 덩어리의 앞뒤가 보이게 했습니다.',
    gap:'기존 확정판은 F44~46에 덩어리 속이 노랑과 흰색으로 차서 입체가 묻힙니다. A 첫판과 A 보완판은 폭발의 모양을 새로 그린 시안이며 비교용으로만 남겨 둡니다. 공의 속도와 F43 충격은 네 판이 같습니다.'},
  {key:'ice-lance-throw',approved:'rooting-lance',editions:{1:'rooting-lance',3:'faceted-lance'},base:'remake-63/ice-lance-throw-refined.js',pose:35,hue:'#8edcff',
    refs:[ref('ice.flight','얼음 투사체 비행'),ref('ice.hit','얼음 명중'),ref('ice.spikes','얼음 가시'),ref('ice.block','블록 파쇄'),ref('ice.trail','얼음 잔상')],
    gap:'기존 확정판은 흰 면이 넓고 눈가루가 많습니다. A 확정판은 그늘·옆면·앞면·능선이 나뉜 결정면, 능선을 건너는 반사, F81·82의 흰 예고 뒤 갈라짐으로 바꿨습니다. 아래 여백 안에서 바닥 얼음을 발 뒤와 옆에 두어 밝은 배경에서도 발이 먼저 보이게 했습니다.'},
  {key:'lightning-call',approved:'answering-bolt',editions:{1:'answering-bolt',3:'relit-path'},base:'remake-62/lightning-call.js',pose:23,hue:'#9db4ff',
    refs:[ref('lightning.hit','번개 명중'),ref('lightning.burst','번개 공중 폭발'),{name:'원본 번개',href:'../approved-compare/index.html?q=lightning-strike'}],
    gap:'기존 확정판은 줄기 전체가 희고 굵으며, 내리칠 때마다 길과 잔전류가 바뀝니다. A 확정판은 흰 심과 푸른 줄기를 나누고, 심이 빠진 길을 남겼다가 같은 길을 다시 밝힙니다. F23·32·38의 세 번 타격은 그대로입니다.'},
  {key:'holy-smite',approved:'falling-weight',editions:{1:'falling-weight',4:'bevelled-hammer'},base:'remake-62/holy-smite.js',revised:'remake-65/holy-smite-a2.js',pose:15,hue:'#ffe08a',
    names:['오리지널','기존 확정판','','A 첫판','A 확정판'],pairs:['134','14','34','13','03','04','013'],
    refs:[ref('fire.contact','불 명중의 정점과 식는 순서'),ref('smoke.ground','지면 연막'),{name:'다섯 원칙',href:'../../docs/design-system/index.html'}],
    fix:'A 확정판은 첫판에서 F15 양옆의 나란한 수평선을 망치 밑에서 튀어 휘어 떨어지는 빛 조각 여덟 개로 바꿨습니다. F16 섬광은 낮고 찢긴 모양으로 줄이고, F20 가운데 기둥은 얇게 해 표적이 보입니다. 각진 망치와 빛날 아홉은 그대로입니다.',
    gap:'기존 확정판은 금빛 먼지와 빛이 많아 망치의 면이 묻힙니다. A 두 판은 망치를 고정된 면의 덩어리로 세우고, 크기가 다른 빛날 아홉과 말리는 먼지만 남겼습니다. F15 충격은 같습니다.',
    lack:'신성 계열에는 A 기준작이 아직 없습니다. 다섯 원칙과 불·연기 기준에서 옮긴 해석이므로 화풍 판단이 가장 필요합니다.'},
];
export const studies=LIST.map(s=>({...index[s.key],...s,draft:s.key+'-a.js',
  keys:index[s.key].keys.some(([n])=>n===s.pose)?index[s.key].keys:[...index[s.key].keys,[s.pose,'대표']].sort((a,b)=>a[0]-b[0]),
  names:s.names??['오리지널','기존 확정판','','A 확정판'],pairs:[...s.pairs??['13','013','03'],s.toned?'55':s.revised?'44':'33'],
  // the newest drawing, which the button of the study shows
  latest:s.toned?5:s.revised?4:3,
  // what stands in the picker, and what does not
  state:s.toned?'이름에 확정판이 붙은 그림은 모두 완성 효과에서 고를 수 있습니다. A 첫판과 A 보완판은 등록하지 않은 시안입니다.':
    s.revised?'이름에 확정판이 붙은 그림은 모두 완성 효과에서 고를 수 있습니다. A 첫판은 등록하지 않은 시안입니다.':'A 확정판과 기존 확정판을 모두 완성 효과에서 고를 수 있습니다.'}));
export const pairName=(pair,s)=>pair.length===2&&pair[0]===pair[1]?s.names[pair[0]]+' · 기존 인물 ↔ 새 인물':[...pair].map(v=>s.names[v]).join(pair.length>2?' · ':' ↔ ');
export const study=Object.fromEntries(studies.map(s=>[s.key,s]));
// Where each of the five stands in the approved comparison: under every drawing of it that is confirmed.
export const byEdition=new Map(studies.flatMap(s=>Object.values(s.editions).map(id=>[id,s])));
// The original beside a confirmed drawing of this page.
export const settledPair=id=>'0'+Object.entries(byEdition.get(id).editions).find(([,own])=>own===id)[0];
// The ways in from the approved comparison. Seed, frame and ground are added there.
export function links(s){
  const to=pair=>'../remake-64/index.html?effect='+s.key+'&pair='+pair+'&actor=1';
  const people={text:'기존 인물과 새 인물 비교',href:to(String(s.latest).repeat(2))};
  if(s.cleared)return [{text:'기존 확정판 · 제거판 · A 확정판 나란히',href:to('124')},{text:'제거판 · A 첫판 · A 확정판 비교',href:to('234')},{text:'기존 확정판과 제거판 비교',href:to('12')},people];
  if(s.toned)return [{text:'기존 확정판과 색 확정판 비교',href:to('15')},{text:'기존 확정판 · A 보완판 · 색 확정판 나란히',href:to('145')},people];
  return s.revised?[{text:'기존 확정판과 A 확정판 비교',href:to('14')},{text:'기존 확정판 · A 첫판 · A 확정판 나란히',href:to('134')},people]:[{text:'기존 확정판과 A 확정판 비교',href:to('13')},people];
}
