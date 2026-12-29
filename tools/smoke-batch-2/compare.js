// The comparison of the second bundle: what there is to see of each effect. The page
// itself is the one of the first bundle.
import {smokePage} from '../impact-smoke/page.js';
import {effects,impactDrawing} from './drawings.js';
import {impactDocument,saveImpact} from './review.js';
import {views} from './views.js';

// The same rows for every effect. A scene is a seed, a frame, what else the link
// holds, and what there is to see.
const scenes=(main,frames,more,weak)=>[
  ['대표 장면',frames.map(n=>[main,n])],
  ['추가 시드',[17,53].flatMap(seed=>more.map(n=>[seed,n]))],
  ['빛 끔과 가까이',[[main,frames[0],'&light=0'],[main,frames[0],'&zoom=4'],[53,more[0],'&light=0']]],
  ['1배속 재생',[[main,0,'&play=1'],[17,0,'&play=1'],[53,0,'&light=0&play=1']]],
  ['약한 장면',weak.map(([seed,n,seen])=>[seed,n,'',seen])]
];
// A title with its closing quote and the particle that its last syllable takes.
const object=title=>title+'’'+((title.charCodeAt(title.length-1)-0xac00)%28?'을':'를');
// How to choose it, as a layer and as the complete effect.
const use=(name,whole,part='연기 입자')=>'VFX 제작의 기존 재료에서 '+effects[name].name+'의 ‘'+part+'’를 추가하고 속성의 그림 버전에서 ‘'+object(effects[name].title)+' 고릅니다. 완성 효과 ‘'+whole+'’에도 같은 목록이 있습니다. 새로 추가하면 확정한 버전으로 시작합니다.';
const pages={
  quake:{
    about:'땅이 갈라질 때 나는 먼지만 다릅니다. 첫 진동은 가운데에서 크게, 둘째와 셋째는 틈이 벌어진 바깥쪽 여러 자리에서 더 작게 납니다. 틈, 솟는 판, 돌과 불티는 원본과 같습니다.',
    use:use('quake','Quake'),whole:'판이 떨어지며 내는 작은 먼지는 다른 재료(먼지 입자)라서 원본 그대로입니다.',
    scenes:scenes(12,[34,8,20,44],[20,34],[[1,14,'원본보다 짙고 윗선이 판판함'],[13,16,'좁은 덩이 하나로 뭉침'],[9,13,'왼쪽 조각이 떠 있음']])
  },
  spike:{
    about:'가시가 뚫고 나올 때의 흙먼지만 다릅니다. 바닥 먼지는 양쪽으로 낮게 밀리고, 가시 뒤에는 옅은 더미가 남습니다. 가시, 파편, 균열과 섬광은 원본과 같습니다.',
    use:use('spike','Earth spike'),whole:'돌이 구르고 부서지며 내는 작은 먼지는 다른 재료(먼지 입자)라서 원본 그대로입니다.',
    scenes:scenes(5,[20,13,28,42],[16,28],[[4,13,'원본보다 짙음'],[17,17,'가운데가 좌우로 닮음'],[1,52,'끝에 둥근 조각이 남음']])
  },
  thorns:{
    about:'가시가 솟을 때의 흙먼지만 다릅니다. 여섯 가시가 솟는 순서대로 가시마다 따로 일고, 큰 가시일수록 큽니다. 가시, 잎, 돌과 초록빛은 원본과 같습니다.',
    use:use('thorns','Thorns'),whole:'가시가 다시 들어갈 때의 먼지는 다른 재료(먼지 입자)라서 원본 그대로입니다.',
    scenes:scenes(8,[20,9,14,30],[14,22],[[13,10,'원본보다 짙음'],[12,20,'가시 사이의 틈이 메워져 띠로 보임'],[18,44,'끝이 옅은 활 모양으로 남음']])
  },
  sweep:{
    about:'창이 지나간 바닥의 먼지만 다릅니다. 지나간 길을 따라 낮게 이어지고, 휩쓸기가 끝난 오른쪽에 가장 크게 쌓입니다. 궤적, 섬광, 불꽃과 돌가루는 원본과 같습니다.',
    use:use('sweep','Spear sweep'),whole:'',
    scenes:scenes(10,[12,4,18,28],[9,18],[[9,8,'원본보다 짙고 틈이 없음'],[19,7,'가운데의 높낮이가 적음'],[14,38,'끝 조각이 바닥에서 떠 있음']])
  },
  slam:{
    about:'강타로 이는 먼지만 다릅니다. 가운데는 바닥과 이어진 기둥이 되고, 충격파가 지나간 바닥에는 크고 작은 먼지가 양쪽 끝까지 이어집니다. 충격파, 균열, 돌과 섬광은 원본과 같습니다.',
    use:use('slam','Ground slam'),whole:'충격파 앞의 잔먼지와 돌이 떨어지며 내는 먼지는 다른 재료(먼지 입자)라서 원본 그대로입니다.',
    scenes:scenes(5,[26,6,14,46],[14,32],[[16,4,'원본보다 짙음'],[7,8,'기둥이 가운데에 곧게 서서 좌우가 닮음'],[53,26,'기둥 위의 조각 하나가 떨어져 있음']])
  },
  strike:{
    about:'낙뢰가 떨어진 자리의 연기만 다릅니다. 세 번의 타격마다 그을린 바닥에서 가는 연기가 풀려 오르고, 먼저 난 것부터 걷힙니다. 번개, 문양, 균열, 불티와 지면 먼지는 원본과 같습니다.',
    use:use('strike','Lightning strike','연기'),whole:'타격 순간에 바닥으로 튀는 지면 먼지는 다른 재료라서 원본 그대로입니다.',
    scenes:scenes(5,[45,32,38,60],[42,54],[[16,29,'원본보다 짙음'],[9,34,'작아서 거의 원 하나로 보임'],[5,70,'꼬리가 작은 조각으로 나뉨']])
  },
  landing:{
    about:'착지로 이는 먼지만 다릅니다. 바닥을 타고 둥글게 밀려나고, 발이 있는 가운데는 옅어집니다. 먼지 고리, 균열, 돌과 섬광은 원본과 같습니다.',
    use:use('landing','Heavy landing','먼지 입자'),whole:'',
    scenes:scenes(14,[8,4,13,18],[6,10],[[16,9,'원본보다 짙음'],[4,5,'처음 몇 장은 좌우가 닮음'],[6,21,'끝 조각이 바닥에서 떠 있음']])
  }
};
smokePage({effects,pages,views,drawing:impactDrawing,work:impactDocument,save:saveImpact,centred:true});
