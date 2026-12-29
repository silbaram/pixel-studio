// The comparison of the three impacts: what is shown of each, and what there is to see.
import {effects,impactDrawing} from './drawings.js';
import {smokePage} from './page.js';
import {impactDocument,saveImpact} from './review.js';

// The part of a drawing that is shown, counted from where the original stands
// on the floor. The close view is the place that was hit. The light of a
// complete effect reaches below the floor, its smoke does not.
const views={
  thunder:{1:{width:288,left:144,top:152,below:60},4:{width:160,left:80,top:66,below:6}},
  hammer:{1:{width:224,left:96,top:92,below:48},4:{width:160,left:59,top:66,below:6}},
  boulder:{1:{width:248,left:24,top:104,below:48},4:{width:160,left:-31,top:66,below:6}}
};
// What each drawing is after, and the stills to look at. A scene is a seed, a
// frame, what else the link holds, and what there is to see.
const pages={
  thunder:{
    about:'천둥이 친 뒤의 연기만 다릅니다. 번개, 고리, 불티, 그을음과 빛은 원본과 같습니다. 방전으로 생긴 잔연은 바닥에서 풀려 한 줄기로 감겨 오르고, 고리가 쓸고 간 자리에는 낮은 먼지만 남습니다.',
    use:'‘감기는 잔연’은 검토 중이라 재료의 그림 버전 목록에 나오지 않습니다. 아래 파일로 시험합니다.',
    whole:'천둥 파동은 완성 효과가 아직 없습니다. 전체 파일에는 재료 열다섯 개가 들어 있고, 위의 전체 그림은 그 파일을 편집기와 같은 순서로 겹친 것입니다. 원본 코드는 연기와 불티의 앞뒤를 번갈아 그려서, 둘이 겹치는 칸이 이 그림과 조금 다릅니다.',
    scenes:[
      ['진단 장면',[[6,20],[6,13],[6,25],[6,43]]],
      ['추가 시드',[[17,20],[17,25],[53,20],[53,25]]],
      ['빛 끔과 바닥',[[6,20,'&light=0'],[6,20,'&zoom=4'],[53,25,'&light=0']]],
      ['1배속 재생',[[6,0,'&play=1'],[17,0,'&play=1'],[53,0,'&light=0&play=1']]],
      ['약한 장면',[[6,13,'','잔연 위쪽이 작은 덩이로 떨어져 보임'],[17,28,'','오른쪽 먼지 한 덩이만 크게 남음'],[11,16,'','낮은 먼지는 좌우가 비슷함']]]
    ]
  },
  hammer:{
    about:'망치가 내려친 뒤의 먼지만 다릅니다. 망치 궤적, 섬광, 충격 돔, 고리, 돌과 균열은 원본과 같습니다. 먼지는 맞은 자리에서 낮게 눌려 나가고, 가운데는 바닥과 이어진 채 조금 솟습니다.',
    use:'VFX 제작의 기존 재료에서 내려치기의 ‘연기 입자’를 추가하고 속성의 그림 버전에서 ‘눌려 번지는 먼지’를 고릅니다. 완성 효과 ‘Hammer smash’에도 같은 목록이 있습니다. 새로 추가하면 확정한 버전으로 시작합니다.',
    whole:'',
    scenes:[
      ['진단 장면',[[9,30],[9,16],[9,28],[9,46]]],
      ['추가 시드',[[17,22],[17,30],[53,22],[53,30]]],
      ['빛 끔과 바닥',[[9,30,'&light=0'],[9,30,'&zoom=4'],[53,16,'&light=0']]],
      ['1배속 재생',[[9,0,'&play=1'],[17,0,'&play=1'],[53,0,'&light=0&play=1']]],
      ['약한 장면',[[4,16,'','좌우 먼지가 아직 닮음'],[6,24,'','원본보다 짙고 넓게 덮음'],[18,30,'','가운데가 버섯처럼 둥글게 솟음']]]
    ]
  },
  boulder:{
    about:'바위가 떨어진 뒤의 먼지만 다릅니다. 바위, 파편, 섬광, 고리와 땅의 자국은 원본과 같습니다. 바위가 날아온 방향으로 바닥 먼지가 길게 끌리고, 솟는 기둥도 그쪽으로 기웁니다.',
    use:'VFX 제작의 기존 재료에서 바위 낙하의 ‘연기 입자’를 추가하고 속성의 그림 버전에서 ‘쏠려 솟는 먼지’를 고릅니다. 완성 효과 ‘Boulder’에도 같은 목록이 있습니다. 새로 추가하면 확정한 버전으로 시작합니다.',
    whole:'바위 뒤로 흩날리는 작은 먼지와 돌이 구르며 내는 먼지는 다른 재료(먼지 입자)라서 원본 그대로입니다.',
    scenes:[
      ['진단 장면',[[11,38],[11,18],[11,30],[11,48]]],
      ['추가 시드',[[17,30],[17,38],[53,30],[53,38]]],
      ['빛 끔과 바닥',[[11,38,'&light=0'],[11,38,'&zoom=4'],[53,30,'&light=0']]],
      ['1배속 재생',[[11,0,'&play=1'],[17,0,'&play=1'],[53,0,'&light=0&play=1']]],
      ['약한 장면',[[4,26,'','원본보다 두 배 짙음'],[11,48,'','윗덩이가 줄기에서 멀어짐'],[17,18,'','날아올 때의 원판 먼지는 그대로']]]
    ]
  }
};
smokePage({effects,pages,views,drawing:impactDrawing,work:impactDocument,save:saveImpact});
