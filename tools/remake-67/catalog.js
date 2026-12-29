// Five moves of the fight in style A, beside the drawings that were confirmed first. Four of them were drawn a second time, in
// ../remake-68. In the picker (`edition`) stand the dash as it was first drawn and the second drawings of the four others. The page runs
// on the code of ../remake-64: a drawing keeps its number for good, 0 the original, 1 the drawing confirmed first, 3 the first one in
// style A, 4 the second one. One number twice is one drawing with the grey figure on the left and the new one on the right.
// Shared by this comparison, its worker, the approved comparison (the way in from there) and the tests.
import {index} from '../remaining-review/catalog.js';
export {pairName} from '../remake-64/catalog.js';

const ref=(id,name)=>({name,href:'../../docs/design-system/catalog.html?id='+id});
const contact=ref('fire.contact','불 명중'),cool=ref('fire.cool','불 잔상 소멸'),ground=ref('smoke.ground','지면 연막'),burst=ref('smoke.burst','폭발 후 연기'),bolt=ref('lightning.hit','번개 명중');
const LIST=[
  {key:'dash-strike',edition:'lagging-dust',pose:8,hue:'#8fc7ff',hits:[7],refs:[bolt,contact,ground,ref('smoke.trail','이동 연기 흔적')],
    keys:[[0,'처음'],[3,'가속'],[6,'타격 직전'],[7,'타격 정점'],[10,'반동'],[16,'늦은 먼지'],[34,'복귀 자세'],[44,'물러남'],[68,'끝']],
    fix:'바닥을 스치는 칼선과 초승달 검기, F7 타격은 그대로입니다. 베인 틈은 두 장 멈췄다가 칼이 지나간 방향으로 풀립니다. 먼지는 몸보다 늦게 일어나 뒤를 따라옵니다.',
    gap:'기존 확정판은 먼지가 몸과 함께 일어나고, 표적의 밝은 틈이 곧바로 흐려집니다.',lack:'칼빛에 맞는 A 기준작은 아직 없습니다. 번개의 흰 심이 먼저 꺼지고 푸른 길이 남는 규칙을 옮긴 해석입니다.'},
  {key:'sword-combo',edition:'blazing-finish',revised:'remake-68/sword-combo-a2.js',pose:44,hue:'#ff8fb4',hits:[2,17,20,42],refs:[contact,cool,bolt,ground],
    keys:[[1,'1타 직전'],[2,'1타 정점'],[4,'1타 반동'],[16,'2타 직전'],[17,'2타 정점'],[19,'2타 잔상'],[20,'3타 정점'],[22,'3타 반동'],[41,'마지막 직전'],[42,'마지막 정점'],[44,'솟는 불길'],[46,'균열'],[52,'남은 불'],[86,'대기 자세']],
    fix:'A 확정판에서는 칼을 떠나 날아가던 빛줄기를 없앴습니다. 첫 번째와 두 번째 베기는 칼날이 쓸고 간 자리에만 잔상이 남아, 치켜든 칼에서 표적을 지나 내린 칼까지 한 덩어리로 이어집니다. 마지막에는 두꺼운 불길이 떨어진 뒤 갈라진 바닥을 따라 불기둥이 차례로 솟고, 표적 밑에서 가장 높이 치솟습니다. F2·17·20·42 타격은 그대로입니다.',
    gap:'기존 확정판과 A 첫판은 첫 번째와 두 번째 베기에서 활 모양 빛이 칼과 떨어져 날아가 기탄처럼 보입니다. 마지막 타격은 불이 칼 둘레에만 머뭅니다.',lack:'칼빛과 분홍색은 A 기준작이 없어 다섯 원칙과 불·번개 기준에서 옮긴 해석입니다.'},
  {key:'ground-pound',edition:'pressed-floor',revised:'remake-68/ground-pound-a2.js',pose:26,hue:'#ffb56b',hits:[19,23,32],refs:[contact,cool,ground,burst],
    keys:[[10,'도약'],[18,'착지 직전'],[19,'눌린 지면'],[21,'들린 돌판'],[23,'표적 충격'],[26,'퍼지는 연기'],[32,'되밀림'],[45,'남은 먼지'],[66,'복귀 자세'],[114,'끝']],
    fix:'A 확정판은 연기를 기존 확정판의 방식으로 되돌렸습니다. 겹친 곳은 짙고 가장자리는 옅은 연기가 바닥에 깔리고, 가운데에서 보랏빛 기둥으로 오릅니다. 눌렸다 들리는 돌판과 튄 돌, F19·23·32는 A 첫판과 같습니다.',
    gap:'기존 확정판은 충격이 주황색 띠로 퍼지고, 가운데 별 모양 빛이 몸을 가립니다. A 첫판은 말린 연기 덩어리가 돌처럼 단단해 보여 튄 돌과 섞입니다.',lack:'돌과 흙에 맞는 A 기준작은 아직 없습니다. 연기는 A 기준작의 말린 모양 대신 기존 확정판을 따릅니다.'},
  {key:'arrow-shot',edition:'bowed-arrow',revised:'remake-68/arrow-shot-a2.js',pose:25,hue:'#e8d29a',hits:[24],refs:[contact,ref('fire.flight','불 비행 잔상'),ground],
    keys:[[12,'당김'],[16,'놓기 직전'],[20,'비행'],[23,'타격 직전'],[24,'타격 정점'],[25,'뜯긴 자리'],[27,'화살대 튕김'],[31,'반동'],[42,'복귀 자세'],[52,'대기 자세']],
    fix:'휘어 나는 화살과 감기는 바람, F24 타격은 그대로입니다. 박힌 화살은 두 장 반 동안 휜 채 멈췄다가 크게 튕기고, 떨림이 점점 줄어듭니다. A 확정판은 타격 빛을 화살대를 따라 뾰족하게 좁혔습니다. 박힌 자리에는 뜯긴 천과 지푸라기가 화살이 있는 동안 남습니다.',
    gap:'기존 확정판은 박히자마자 고르게 떨려 멈춤이 없고, 밝은 배경에서 바람 선이 옅습니다. A 첫판은 타격 빛이 뭉툭한 흰 창끝처럼 넓어 표적의 점멸과 붙어 보입니다.',lack:'쇠 화살촉과 지푸라기에 맞는 A 기준작은 아직 없습니다.'},
  {key:'pistol-shots',edition:'heavier-third',revised:'remake-68/pistol-shots-a2.js',pose:25,hue:'#ffd36e',hits:[8,17,25],refs:[contact,cool,ref('smoke.trail','이동 연기 흔적'),ground],
    keys:[[5,'1발 발사'],[7,'1발 직전'],[8,'1발 정점'],[10,'1발 반동'],[16,'2발 직전'],[17,'2발 정점'],[24,'3발 직전'],[25,'3발 정점'],[27,'3발 반동'],[32,'탄피와 연기'],[60,'대기 자세']],
    fix:'세 발의 간격과 곧은 탄선, F8·17·25 타격은 그대로입니다. A 확정판은 총알이 닿은 자리에서 짧고 넓게 터집니다. 발마다 크기와 모양이 다르고 마지막이 가장 큽니다. 뜯긴 천과 파편은 고르지 않게 튑니다. 탄피는 크게 돌다 바닥에서 두 번 튀고, 연기는 다음 발에 갈라집니다.',
    gap:'기존 확정판은 총구 화염과 표적 불꽃이 세 번 모두 비슷해 무게 차이가 작습니다. A 첫판은 세 번째 타격이 가로로 긴 원뿔이라 레이저처럼 보입니다.',lack:'황동 탄피와 지푸라기에 맞는 A 기준작은 아직 없습니다.'},
];
export const studies=LIST.map(s=>{const own=index[s.key];return {...own,...s,draft:'../remake-67/'+s.key+'-a.js',base:'remake-'+own.folder+'/'+s.key+'.js',
  // which numbers stand in the picker, and the newest drawing, which the button of the study shows
  editions:{1:own.approved,[s.revised?4:3]:s.edition},latest:s.revised?4:3,
  names:s.revised?['오리지널','기존 확정판','','A 첫판','A 확정판']:['오리지널','기존 확정판','','A 확정판'],
  pairs:s.revised?['14','134','34','13','013','03','014','04','33','44']:['13','013','03','33'],
  state:'A 확정판과 기존 확정판을 모두 완성 효과에서 고를 수 있습니다.'+(s.revised?' A 첫판은 이 비교판에만 있습니다.':'')};});
export const study=Object.fromEntries(studies.map(s=>[s.key,s]));
/** Where a study stands in the approved comparison: under every confirmed drawing of it. */
export const byEdition=new Map(studies.flatMap(s=>Object.values(s.editions).map(id=>[id,s])));
/** The original beside a confirmed drawing of this page. */
export const settledPair=id=>'0'+Object.entries(byEdition.get(id).editions).find(([,own])=>own===id)[0];
/** The ways in from the approved comparison. Seed, frame and ground are added there. */
export function links(s){
  const to=pair=>'../remake-67/index.html?effect='+s.key+'&pair='+pair+'&actor=1',people={text:'기존 인물과 새 인물 비교',href:to(String(s.latest).repeat(2))};
  return s.revised?[{text:'기존 확정판과 '+s.names[4]+' 비교',href:to('14')},{text:'기존 확정판 · A 첫판 · '+s.names[4]+' 나란히',href:to('134')},people]:
    [{text:'기존 확정판과 A 확정판 비교',href:to('13')},{text:'원본 · 기존 확정판 · A 확정판 나란히',href:to('013')},people];
}
