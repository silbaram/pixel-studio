import {iceOrbStudy} from '../../tools/material-research/ice-orb.js';
import {crystalStudy,glintFrame} from '../../tools/material-research/ice-crystal.js';
import {facetStudy,peakFrame} from '../../tools/material-research/ice-facet.js';
import {fourthStudy,fourthPeak} from '../../tools/material-research/ice-fourth.js';
import {standalone,cycle} from '../../tools/material-research/combinations/forms.js';
import {render} from '../../tools/material-research/combinations/render.js';
import {drawFlowOrb} from '../../tools/material-research/orb-flow.js';
import {paintStudy} from '../../tools/material-research/study-paint.js';
import {inspectStrike,frames} from '../../tools/electric-study/strike-analysis.js';
import {electricOrbStudy} from '../../tools/material-research/electric-orb.js';
import {electricTrailStudy} from '../../tools/material-research/electric-trail.js';
import {electricBurstStudy} from '../../tools/material-research/electric-burst.js';
import {fireTrailStudy} from '../../tools/material-research/fire-trail.js';
import {secondFireTrailStudy} from '../../tools/material-research/fire-trail-second.js';
import {validSeed} from '../../src/core/seed.js';

export const iceCases={
  whole:{tab:'기존과 새 시안',left:'5-4 기준판',right:'새 시안',key:'base',
    question:'어느 쪽이 더 정교한 얼음으로 보이나요?',
    note:'외곽은 같고 안쪽 면과 반사가 다릅니다. 시드에 따라 오른쪽 그림만 달라집니다.'},
  faces:{tab:'면의 모양',left:'둥근 명암 띠',right:'각진 면',
    key:'round',question:'안쪽 면이 각지면 얼음의 깊이가 더 잘 보이나요?',
    note:'외곽과 균열, 색별 픽셀 수를 맞췄습니다. 이 탭에서는 양쪽 바탕색이 같은 곳에만 반사를 남겨 면의 배치를 비교합니다.'},
  reflection:{tab:'반사의 움직임',left:'제자리에서 점멸',right:'면을 따라 이동',
    key:'pulse',question:'어느 쪽에서 단단한 면 위로 빛이 지나가는 느낌이 드나요?',
    note:'결정면과 균열은 그대로입니다. 밝아지는 칸 수와 색은 같고 반사 위치가 다릅니다.'}
};
export const crystalCases={
  trio:{tab:'세 버전',left:'5-4 원본',middle:'1차',right:'2차',frames:['base','first','second'],
    question:'어느 구체가 가장 얼음답고, 어느 쪽의 움직임이 가장 자연스러운가요?',
    note:'한 바퀴를 본 뒤 2차 반사가 쉬는 0번과 2차·원본의 흰색이 가장 많은 장면을 비교하세요. 원본은 시드를 바꿔도 같습니다.',
    marks:[['2차 휴지기',0],['2차 정점',glintFrame],['원본 정점',31]]},
  planes:{tab:'면의 모양',left:'둥근 명암',right:'2차 · 결정면',frames:['curved','planes'],static:true,
    question:'빛이 지나가기 전, 어느 쪽에서 얼음의 깊이가 잘 보이나요?',
    note:'반사와 균열을 모두 뺀 정지 그림입니다. 외곽과 색별 픽셀 수를 맞추고 안쪽 명암만 다시 배치했습니다.'},
  sweep:{tab:'반사의 움직임',left:'제자리 반사',right:'한 방향으로 이동',frames:['still','band'],
    question:'어느 쪽이 단단한 얼음 위를 지나는 빛처럼 보이나요?',
    note:'같은 띠가 왼쪽은 중앙에서 밝아지고 오른쪽은 이동합니다. 둘이 겹치는 15번을 전후로 9번과 21번을 비교하세요.',
    marks:[['진입',9],['통과',glintFrame],['이탈',21]]},
  glint:{tab:'순간 반짝임',left:'반사 띠만',right:'2차 · 순간 반짝임',frames:['band','second'],
    question:'15~17번의 짧은 반짝임이 자연스럽게 보이나요?',
    note:'반사 띠의 이동은 같습니다. 오른쪽만 15번에 작은 영역을 밝히고 두 장에 걸쳐 약하게 합니다. 나머지 33장은 같습니다.',
    marks:[['정점',glintFrame],['감쇠',glintFrame+1],['감쇠',glintFrame+2]]}
};
export const facetCases={
  trio3:{tab:'세 버전',left:'5-4 원본',middle:'2차',right:'3차',frames:['base','second','third'],
    question:'어느 구체가 가장 정교하고 차가운 얼음으로 보이나요?',
    note:'3차는 비대칭 3D 결정면과 1px 밝은 능선, 면 단위 반사를 적용했습니다. 보조 반사가 지나는 0번과 3차·원본 정점을 함께 비교하세요.',
    marks:[['보조 반사',0],['3차 정점',peakFrame],['원본 정점',31]]},
  planes3:{tab:'면의 모양',left:'둥근 명암',right:'3차 · 결정면',frames:['curved','planes'],static:true,
    question:'능선과 반사를 빼도 비대칭 결정면의 각도와 깊이가 읽히나요?',
    note:'반사와 균열, 능선 강조를 뺀 정지 그림입니다. 외곽과 색별 픽셀 수를 맞추고 안쪽 명암만 다시 배치했습니다.'},
  sweep3:{tab:'반사의 움직임',left:'제자리 반사',right:'면 단위 이동',frames:['still','band'],
    question:'빛이 결정면 각도에 맞춰 차례로 번쩍이며 지나가나요?',
    note:'같은 결정면에서 왼쪽은 중앙에 머물고 오른쪽은 면을 건너며 이동합니다. 둘이 겹치는 15번 전후의 9번과 21번을 비교하세요.',
    marks:[['진입',9],['통과',peakFrame],['이탈',21]]},
  glint3:{tab:'순간 반짝임',left:'면 반사만',right:'3차 · 순간 반짝임',frames:['band','third'],
    question:'15~17번의 능선 정점 반짝임이 과하지 않고 자연스러운가요?',
    note:'면 단위 반사 이동은 같습니다. 오른쪽만 15번에 주 결정면의 능선 꼭짓점을 밝히고 두 장에 걸쳐 감쇠합니다. 나머지 33장은 같습니다.',
    marks:[['정점',peakFrame],['감쇠',peakFrame+1],['감쇠',peakFrame+2]]}
};
export const fourthCases={
  trio4:{tab:'세 버전',left:'2차',middle:'3차',right:'4차',frames:['second','third','fourth'],
    question:'어느 구체가 가장 얼음답고, 어느 쪽의 움직임이 가장 자연스러운가요?',
    note:'4차는 2차의 넓은 면과 짧은 균열을 그대로 두고 반사만 바꿨습니다. 반사가 면 경계에서 끊기며 지나가고, 흰색은 15번 한 번에 가장 많습니다. 2차가 멈춰 있던 28번 전후도 함께 보세요.',
    marks:[['쉬는 구간',30],['진입',9],['4차 정점',fourthPeak],['이탈',21]]},
  sweep4:{tab:'반사의 움직임',left:'제자리 반사',right:'면을 건너는 반사',frames:['still','band'],
    question:'어느 쪽이 단단한 결정면 위를 지나는 빛처럼 보이나요?',
    note:'같은 반사가 왼쪽은 가운데에 머물고 오른쪽은 이동합니다. 오른쪽은 면 경계에서 반사가 끊기고, 반사가 지나는 작은 면이 한 단계 밝아집니다. 15번 순간 반짝임은 두 쪽 모두 뺐습니다.',
    marks:[['진입',9],['통과',fourthPeak],['이탈',21]]},
  glint4:{tab:'순간 반짝임',left:'반사만',right:'4차 · 순간 반짝임',frames:['band','fourth'],
    question:'15~17번의 반짝임이 한 번의 강조로 자연스럽게 보이나요?',
    note:'반사의 이동은 같습니다. 오른쪽만 15번에 반사 가운데를 넓게 하얗게 하고 짧은 십자를 띄운 뒤 두 장에 걸쳐 줄입니다. 나머지 33장은 같습니다.',
    marks:[['정점',fourthPeak],['감쇠',fourthPeak+1],['감쇠',fourthPeak+2]]}
};
export const materials={
  ice:{name:'얼음',title:'결정면과 반사',status:'얼음 9종 중 형태 5종 · 구체 3차 채택',seed:53,mark:9,zoom:4,
    hold:'넓은 면을 먼저 나눕니다. 가시의 긴 변과 구체의 결정면은 빛이 지나가도 제자리에 남깁니다.',
    motion:'빛이 닿는 능선을 골라 밝히고 반사를 면마다 다른 시점에 보냅니다. 깨질 때는 큰 조각의 방향과 벌어지는 틈을 먼저 봅니다.',
    limit:'얼음 구체는 3차, 가시는 5차·시점 3차에 예고 구분선을 보완한 그림이 기준작입니다. 반짝임의 양은 형태별로 다시 확인합니다.',
    source:'얼음 작화 기준',url:'./ice-guide.html#orb'},
  fire:{name:'불',title:'둥근 몸통과 불끝',status:'구체 두 표현 선호 · 용도 미지정',seed:53,mark:12,zoom:4,
    left:'5-4 원본 · 빛의 띠',right:'2차 · 휘는 불꽃',
    question:'어디에서 열기가 움직이나요?',
    note:'두 구체 모두 제작자가 좋아한 표현입니다. 제자리의 한 주기만 비교합니다.',
    hold:'크기와 중심을 먼저 잡습니다. 불꽃형은 아랫면을 둥글게 남기고 큰 불길 하나와 길이가 다른 작은 가지를 둡니다.',
    motion:'빛의 띠는 중심을 돌고, 불꽃은 위로 일어납니다. 불꽃형은 열기가 안에서 이동해도 전체 밝기가 크게 출렁이지 않게 합니다.',
    limit:'폭발에는 빠른 팽창과 갈라짐, 흰 중심과 불씨를 남깁니다. 반복하는 구체에 폭발의 한 장짜리 정점을 강제하지 않습니다.',
    source:'불 구체 단독 비교',url:'./orb.html?compare=original&mode=color'},
  smoke:{name:'연기',title:'부피와 말림',status:'연기 기준작 7종 · 지면 연막 A-5',seed:5,mark:16,zoom:2,
    left:'지면 연기 · 완성판',right:'같은 연기 · 단색',
    question:'부풀고 겹칠 때 앞뒤가 어디까지 구분되나요?',
    note:'같은 위치와 투명도로 그렸습니다. 오른쪽은 덩어리의 명암만 한 색으로 줄였습니다.',
    hold:'위로 솟는 큰 굴곡과 양옆의 덩어리를 먼저 잡습니다. 윗면을 밝히고 말려 들어간 안쪽은 그늘로 남깁니다.',
    motion:'시차를 두고 빠르게 부푼 뒤 감속합니다. 작은 결은 덩어리를 따라 말리고, 끝에는 틈과 얇은 잔연기가 남습니다.',
    limit:'이 비교는 위에서 빛을 받는 지면 연기입니다. 공중의 연기에는 바닥을 만들지 않고 실제 광원에 맞춰 밝은 면을 옮깁니다.',
    source:'지면 연기 비교',url:'./study.html?axis=shade&seed=5#smoke'},
  lightning:{name:'번개',title:'방전 경로와 여운',status:'A 화풍 기준작',seed:5,mark:23,zoom:1,
    left:'원본 낙뢰',right:'같은 시점 · 줄기만',
    question:'굵은 줄기가 어디까지 이어지고 언제 사라지나요?',
    note:'오른쪽은 원본에서 줄기만 분리했습니다. 전조와 지면의 흔적만 남은 구간에는 줄기가 보이지 않습니다.',
    hold:'시작점과 닿는 지점을 잇는 굵은 길을 먼저 긋습니다. 큰 꺾임에서 가는 가지가 뻗고 흰 심 바깥에 푸른 선이 남습니다.',
    motion:'같은 길을 따라 전조와 방전, 냉각을 구분합니다. 가산광은 빠르게 빠지고 지면의 흔적은 더 오래 남습니다.',
    limit:'시드 5의 원본은 23번에 빛이 가장 강합니다. 재점등 횟수와 이 시점을 다른 전기 효과의 공통값으로 쓰지 않습니다.',
    source:'낙뢰 원본 분석',url:'../../tools/electric-study/strike.html#all-23'}
};

export const fireCases={
  orb:{...materials.fire,tab:'구체 비교'},
  trail:{name:'불',title:'뒤로 흐르는 불길',tab:'잔상 1차',status:'잔상 1차 · 이전 비교',seed:53,zoom:4,mark:17,
    left:'5-4 원본 · 불 잔상',right:'1차 · 갈라지는 불길',
    question:'어느 쪽에서 불길이 뒤로 길게 끌리며 식는 모습이 더 자연스럽나요?',
    hold:'구체에 붙는 곳과 잔상의 중심축을 잡습니다. 방향을 바꿀 때 꼬리는 방금 지나온 길에 남습니다.',
    motion:'오른쪽은 밝은 열기가 뒤로 흐르면서 가장자리의 불길이 서로 다른 길이로 갈라집니다. 끝으로 갈수록 붉어지고 불티만 남습니다.',
    limit:'같은 구체와 이동 경로 위에서 잔상만 바꿉니다. 구체를 숨기면 불길의 시작점까지 볼 수 있습니다. 명중 직전까지만 재생합니다.',
    source:'불 구체 단독 비교',url:'./orb.html?compare=original&mode=color'},
  trail2:{name:'불',title:'구체 뒤에 남는 불길',tab:'잔상 2차',status:'비행 잔상 2차 · 기준작',seed:53,zoom:4,mark:17,
    hold:'구체의 중심과 궤적은 같습니다. 2차는 뒤쪽을 넓게 감싼 뒤 길이가 다른 불끝으로 좁아집니다.',
    motion:'구체가 이동한 거리만큼 결을 뒤로 흘립니다. 불꽃형 구체와 겹치는 곳은 따뜻한 색으로 잇고 굽이에서는 불길의 폭을 줄입니다.',
    limit:'정속과 원본 크기에서 움직임을 먼저 보세요. 확대하면 구체를 따라갑니다. 빛의 띠 구체는 고유한 테두리를 유지합니다.',
    source:'원본과 잔상 1차',url:'./materials.html?axis=trail&route=normal&orb=flow&seed=53#fire'}
};

export const fireSteps={
  compare:{label:'1차와 2차',left:'1차 · 기존 불길',right:'2차 · 뒤에 남는 불길',
    question:'구체 뒤를 넓게 감싸는 부분과 지나온 자리에서 가늘어지는 불끝을 비교하세요.'},
  shape:{label:'① 형태만 변경',left:'1차 · 기존 불길',right:'넓은 시작과 가는 불끝',
    question:'불길이 구체 뒤를 감싸며 길이가 다른 불끝으로 좁아지나요?',
    note:'같은 색상표와 불티, 한 장에 4px씩 움직이는 결을 씁니다. 불길의 폭과 갈라지는 모양을 비교하세요.'},
  flow:{label:'② 흐름만 변경',left:'형태 변경 · 장당 4px',right:'같은 형태 · 이동 거리 반영',
    question:'구체가 지나간 뒤 밝은 무늬가 어느 쪽에서 덜 끌려가나요?',
    note:'같은 방식으로 그린 불길과 불티의 진행 속도만 바꿨습니다. 직선 12~35번에서 화면의 같은 자리를 보세요.'},
  finish:{label:'③ 연결과 움직임 보완',left:'형태와 흐름 변경',right:'2차 · 연결과 움직임 보완',
    question:'불길이 나타나는 순간과 구체 뒤쪽의 연결이 자연스러운가요?',
    note:'출발 직후와 방향 전환을 확인하세요. 오른쪽은 불티를 늦추고, 불꽃형 구체의 뒷면을 잇고, 끝을 조금 띄웁니다.'}
};

export const fireTrailViews={
  solo:{label:'제자리',marks:[['시작',0],['초반',6],['중간',17],['후반',27],['반복 직전',35]],
    note:'오른쪽이 부착점입니다. 꼬리 전체가 위아래로 흔들리는지, 불길 안쪽의 밝은 결이 뒤로 흐르는지 보세요.'},
  normal:{label:'직선 이동',marks:[['출발',0],['잔상 형성',5],['꼬리 확장',11],['비행',17],['도착 직전',35]],
    note:'불길이 시작되는 곳은 안정적인지, 점점 가늘어지는 불끝이 뒤로 빠지는지 보세요.'},
  bend:{label:'방향 전환',marks:[['첫 굽이',16],['수평 이동',21],['두 번째 굽이',24],['하강',29],['도착 직전',41]],
    note:'16번과 24번에서 방향이 바뀝니다. 불길이 방금 지나온 길에 남았다가 자연스럽게 사라지는지 보세요.'}
};

const electricOrb={
  name:'번개',title:'구체의 방전',status:'구체 1차 · 이전 기준작',seed:5,zoom:4,mark:2,
  marks:[['전조',1],['첫 방전',2],['약화',4],['재점등',5],['다음 경로',13]],
  hold:'구체의 중심은 고정합니다. 한 번 방전한 줄기는 푸르게 남았다가 같은 꺾임과 끝점에서 다시 밝아집니다.',
  motion:'흰 심과 가는 가지가 먼저 사라지고 푸른 선이 짧아집니다. 다음 방전은 다른 방향에서 시작합니다.',
  limit:'반지름 16px의 공중 구체입니다. 낙뢰의 지면 흔적과 타격 섬광은 옮기지 않았습니다.',
  source:'기준작 · 원본 낙뢰',url:'./materials.html?seed=5&frame=23#lightning'
};
export const electricCases={
  guide:{name:'번개',title:'세 가지 기준작',tab:'기준작',status:'번개 7종 중 형태 3종',seed:5,zoom:3,mark:9,
    left:'구체 1차 · 휴지기 보완',middle:'잔상 1차 · 직선 이동',right:'폭발 2차 · 고리 켬',
    marks:[['고리 확산',3],['구체 재점등',5],['중심 연결',9],['잔류 전하',13],['잔상 재점등',17],['폭발 소멸',21]],
    question:'전류가 지나간 길을 따라 빛이 다시 들어오는 순간을 보세요.',
    note:'세 그림이 동시에 시작합니다. 구체와 잔상은 36장, 폭발은 22장입니다. 폭발이 끝나면 다음 반복까지 그 칸을 비웁니다.',
    hold:'구체는 중심을, 잔상은 지나온 길을, 폭발은 타격점을 고정합니다. 구체는 방전 사이에도 푸른 심과 가지를 남깁니다.',
    motion:'같은 길에 흰 심을 다시 밝히고 푸른 흔적을 남깁니다. 폭발은 초반에 끊어진 고리를 퍼뜨리고 줄기 끝부터 거둡니다.',
    limit:'구체와 함께 이동하는 잔상은 직선과 방향 전환에서 채택했습니다. 충격 고리는 이번 공중 타격에만 적용합니다.',
    source:'기준작 · 원본 낙뢰',url:'./materials.html?seed=5&frame=23#lightning'},
  strike:{...materials.lightning,tab:'원본 낙뢰'},
  orb:{...electricOrb,tab:'구체 비교',left:'5-4 원본 · 전기 구체',right:'1차 · 번개 구체',
    question:'어느 쪽이 구체 안팎으로 번개가 흐르는 느낌에 더 가깝나요?',
    note:'먼저 1배 정속으로 한 바퀴 보세요. 두 구체는 색과 명암, 전류가 흐르는 길과 시간이 함께 다릅니다.'},
  restrike:{...electricOrb,tab:'재점등',left:'한 번 방전',right:'같은 길로 재점등',mark:5,
    marks:[['첫 방전',2],['약화',4],['재점등',5],['두 번째 경로',17],['세 번째 경로',30]],
    question:'같은 선이 한 번 더 밝아질 때 전류가 살아 보이나요, 깜빡임이 거슬리나요?',
    note:'두 쪽 모두 1차입니다. 오른쪽만 5~6번, 17~18번, 30~31번에 같은 경로를 다시 밝힙니다. 나머지 장면은 같습니다.'},
  branches:{...electricOrb,tab:'가는 가지',left:'주요 줄기만',right:'줄기와 가는 가지',
    marks:[['첫 방전',2],['재점등',5],['두 번째 경로',13],['세 번째 경로',27]],
    question:'가는 가지가 번개를 더 선명하게 만드나요, 구체의 윤곽을 가리나요?',
    note:'두 쪽 모두 1차입니다. 왼쪽에서 가는 가지와 그 빛만 뺐습니다. 약해져서 푸른 길만 남을 때는 두 쪽이 같습니다.'},
  trail:{name:'번개',title:'이동하는 전류',tab:'잔상 비교',status:'잔상 1차 · 기준작',seed:5,zoom:4,mark:17,
    left:'5-4 원본 · 전기 잔상',right:'1차 · 번개 잔상',
    question:'어느 쪽에서 지나온 길에 전류가 남았다가 끊기는 모습이 더 자연스럽나요?',
    hold:'오른쪽은 이동한 거리에 맞춰 줄기가 꺾입니다. 방향 전환 뒤에도 꼬리는 방금 지나온 길에 남습니다.',
    motion:'구체가 밝아질 때마다 흰 심을 따라 빛이 뒤로 퍼집니다. 끝으로 갈수록 가는 가지가 먼저 사라지고 푸른 선이 남습니다.',
    limit:'구체를 켜면 두 쪽에 같은 구체 1차를 겹칩니다. 발사부터 도착 직전까지만 재생합니다.',
    source:'이전 기준작 · 번개 구체 1차',url:'./materials.html?axis=orb&seed=5#lightning'},
  burst:{name:'번개',title:'타격과 여운',tab:'폭발 1차',status:'폭발 1차 · 이전 비교',seed:5,zoom:3,mark:1,
    left:'5-4 원본 · 전기 폭발',right:'1차 · 번개 폭발',
    marks:[['접촉',0],['정점',1],['약화',4],['줄기 재점등',5],['끝 재점등',9],['잔광',13]],
    question:'어느 쪽이 한 번의 강한 타격 뒤에 전기가 남는 느낌에 더 가깝나요?',
    note:'두 폭발 모두 22장입니다. 오른쪽은 1번에 가장 밝고 5번과 9번에 일부 줄기만 다시 밝아집니다.',
    hold:'가운데 타격점과 줄기가 꺾인 자리를 고정합니다. 꺼진 길이 다시 밝아질 때도 같은 선을 따라갑니다.',
    motion:'중심에서 한 번 퍼진 뒤 가는 가지가 짧아집니다. 줄기의 안쪽부터 끊기고 끝의 잔광과 불티가 남습니다.',
    limit:'공중에서 한 번 맞는 장면입니다. 지면 고리와 비행은 생략했습니다. 반복 사이에는 마지막 장에서 잠시 멈춥니다.',
    source:'기준작 · 원본 낙뢰',url:'./materials.html?seed=5&frame=23#lightning',
    echo:{left:'1차 · 재점등 끔',right:'1차 · 재점등 켬',mark:5,
      question:'재점등이 전기의 여운으로 느껴지나요, 한 번 더 맞는 것처럼 보이나요?',
      note:'같은 1차에서 왼쪽만 재점등을 뺐습니다. 5~6번의 긴 줄기와 9~10번의 끝부분을 비교하세요. 나머지 18장은 같습니다.'}},
  burst2:{name:'번개',title:'타격 뒤 남는 전류',tab:'폭발 2차',status:'2차 · 고리 켬 채택',seed:5,zoom:3,mark:13,
    left:'1차 · 기존 폭발',right:'2차 · 잔류 전하 · 고리 끔',
    marks:[['정점',1],['재점등',5],['중심 연결',9],['잔류 전하',13],['감쇠',16],['소멸',21]],
    question:'어느 쪽에서 한 번의 타격 뒤 전류가 더 자연스럽게 잦아드나요?',
    note:'이 비교에서는 양쪽 모두 고리를 끕니다. 0~3번이 같고 9~16번에 중심과 이어지는 전류가 달라집니다. 채택한 모습은 ‘충격 고리만 비교’의 오른쪽입니다.',
    hold:'타격점과 여섯 줄기의 꺾임을 유지합니다. 긴 두 줄기에 한 칸씩 그늘을 더하고 가지는 가늘게 둡니다.',
    motion:'2차는 줄기 끝부터 거둡니다. 남은 길의 일부만 번갈아 밝아지고 타격점이 마지막에 식습니다.',
    limit:'공중 타격 한 번을 22장으로 봅니다. 충격 고리를 비교할 때만 오른쪽에 짧은 전기 호 다섯 개가 퍼집니다.',
    source:'5-4 원본과 폭발 1차',url:'./materials.html?axis=burst&seed=5#lightning',
    ring:{left:'2차 · 고리 끔',right:'2차 · 고리 켬 · 기준작',mark:3,
      marks:[['접촉',0],['정점',1],['팽창',2],['확산',3],['약화',4],['고리 소멸',5]],
      question:'끊어진 고리가 밖으로 퍼지는 힘을 더하나요, 번개 줄기를 가리나요?',
      note:'양쪽 모두 2차입니다. 오른쪽에만 1~4번 동안 짧은 전기 고리가 퍼집니다. 나머지 18장은 같습니다.'}}
};

export const trailViews={
  solo:{label:'제자리',marks:[['방전',2],['재점등',5],['꼬리로 전파',7],['다음 방전',13]],
    note:'오른쪽 끝이 구체가 붙는 자리입니다. 흰 심과 푸른 잔광이 왼쪽으로 이어지는지 보세요.'},
  normal:{label:'직선 이동',marks:[['출발',0],['잔상 형성',5],['방전',13],['재점등',17],['도착 직전',35]],
    note:'짧은 잔상이 길어질 때와 다시 번쩍일 때, 전류가 구체 뒤에서 자연스럽게 이어지는지 보세요.'},
  bend:{label:'방향 전환',marks:[['첫 굽이',16],['수평 이동',21],['두 번째 굽이',24],['하강',29],['도착 직전',41]],
    note:'16번과 24번에서 방향이 바뀝니다. 전류의 꼬리가 지나온 길을 따라 휘는지 확인하세요.'}
};

function electricGuide(seed){
  const orb=electricOrbStudy(seed);
  const trail=electricTrailStudy(seed,'normal');
  const burst=electricBurstStudy(seed);
  // Keep the native 30 fps for all three. Hold the empty last frame of
  // the shorter impact until the next cycle instead of stretching it.
  return {length:cycle,point:trail.point,read(n){
    return [orb.compareCharge(n)[1],trail.read(n,'trail',true)[1],burst.reference(Math.min(n,burst.length-1))];
  }};
}

export function materialStudy(key,seed,axis='strike',route='solo'){
  if(!Object.hasOwn(materials,key)||!validSeed(seed))throw RangeError('Unknown material sample');
  if(key==='fire'&&axis==='trail')return fireTrailStudy(seed,route);
  if(key==='fire'&&axis==='trail2')return secondFireTrailStudy(seed,route);
  if(key==='lightning'&&axis!=='strike'){
    if(!Object.hasOwn(electricCases,axis))throw RangeError('Unknown electric comparison');
    if(axis==='guide')return electricGuide(seed);
    if(axis==='trail')return electricTrailStudy(seed,route);
    if(axis==='burst'||axis==='burst2')return electricBurstStudy(seed,axis);
    return electricOrbStudy(seed,axis);
  }
  if(key==='ice'){
    const study=iceOrbStudy(seed);
    let second,third,fourth;
    return {length:study.length,read(n,axis='whole'){
      if(Object.hasOwn(fourthCases,axis)){
        second??=crystalStudy(seed,study);
        third??=facetStudy(seed,study,second);
        fourth??=fourthStudy(seed,study,second,third);
        const sample=fourth.read(n);
        return fourthCases[axis].frames.map(name=>sample[name]);
      }
      if(Object.hasOwn(facetCases,axis)){
        second??=crystalStudy(seed,study);
        third??=facetStudy(seed,study,second);
        const sample=third.read(n);
        return facetCases[axis].frames.map(name=>sample[name]);
      }
      if(Object.hasOwn(crystalCases,axis)){
        second??=crystalStudy(seed,study);
        const sample=second.read(n);
        return crystalCases[axis].frames.map(name=>sample[name]);
      }
      if(!Object.hasOwn(iceCases,axis))throw RangeError('Unknown ice comparison');
      const sample=study.read(n);
      return [sample[iceCases[axis].key],axis==='faces'?sample.angular:sample.facets];
    }};
  }
  const length=key==='lightning'?frames:key==='smoke'?41:cycle;
  const strike=key==='lightning'?[inspectStrike('all',seed),inspectStrike('channel',seed)]:null;
  const cache=new Map();
  function read(n){
    if(!Number.isInteger(n)||n<0||n>=length)throw RangeError('Outside material study');
    // Strike readers reuse their buffers. Consume them before another seek.
    if(strike)return strike.map(get=>get(n));
    if(!cache.has(n)){
      if(key==='fire'){
        const orb=standalone('orb','fire',seed,n);
        cache.set(n,[render(orb),drawFlowOrb(orb).surface]);
      }else cache.set(n,[paintStudy('smoke',n,seed),paintStudy('smoke',n,seed,'shade')]);
    }
    return cache.get(n);
  }
  return {length,read};
}
