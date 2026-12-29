// The comparison of the fourth bundle: what there is to see of each effect. The page
// itself is the one of the first bundle.
import {smokePage} from '../impact-smoke/page.js';
import {effects,impactDrawing} from './drawings.js';
import {impactDocument,saveImpact} from './review.js';
import {choosing} from '../impact-smoke/words.js';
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
const same=' 전체 파일은 완성 효과 하나라서 이 화면의 그림과 레이어 구성이 같습니다.';
const use=name=>choosing(effects[name],'연기')+same;
const pages={
  shotgun:{
    about:'총구 앞의 연기만 다릅니다. 앞으로 밀려난 연기가 위아래로 말리며 한 덩이로 솟고, 총구에는 가는 줄기가 남습니다. 섬광, 산탄, 불티와 탄피는 원본과 같습니다.',
    use:use('shotgun'),whole:'',
    scenes:scenes(5,[16,5,26,40],[12,32],[[2,30,'원본보다 짙음'],[53,30,'총구의 줄기가 덩이와 떨어져 보임'],[20,64,'끝이 원본보다 빨리 옅어짐']])
  },
  pistol:{
    about:'총구에서 나온 연기만 다릅니다. 한 줄기가 끊기지 않고 위로 돌아 총 위로 말립니다. 섬광, 불티와 탄피는 원본과 같습니다.',
    use:use('pistol'),whole:'',
    scenes:scenes(3,[14,5,20,28],[12,22],[[3,9,'앞으로 나간 연기가 작은 덩이 하나로 떨어져 있음'],[17,16,'배출구의 연기가 작은 점으로 보임'],[18,42,'끝이 원본보다 빨리 옅어짐']])
  },
  missile:{
    about:'날아간 길과 맞은 자리의 연기만 다릅니다. 길에는 연기가 한 띠로 걸려 굽이치다 토막으로 풀리고, 맞은 자리에서는 덩이로 솟습니다. 미사일, 분사 불꽃, 폭발, 불티와 돌은 원본과 같습니다.',
    use:use('missile'),whole:'돌이 떨어지며 내는 작은 먼지는 다른 재료(먼지 입자)라서 원본 그대로입니다.',
    scenes:scenes(8,[46,18,34,60],[30,56],[[8,46,'솟는 연기가 원본보다 짙음'],[8,50,'왼쪽 바닥 먼지가 한쪽으로 높게 쌓임'],[12,86,'끝이 원본보다 빨리 옅어짐']])
  },
  flare:{
    about:'쏘아 올린 길과 별 위의 연기만 다릅니다. 길에는 가는 띠가 남아 천천히 굽고, 별 위로는 붉은 빛을 받은 연기가 이어져 오릅니다. 신호탄, 별빛, 불꽃과 불티는 원본과 같습니다.',
    use:use('flare'),whole:'',
    scenes:scenes(2,[60,14,34,90],[34,70],[[7,92,'별 위의 연기가 원본보다 짙음'],[2,30,'밝은 배경에서 길의 연기가 원본보다 어두움'],[10,54,'길의 끝이 원본보다 빨리 옅어짐']])
  },
  smg:{
    about:'쏠 때마다 나오는 연기만 다릅니다. 총구 앞의 연기가 하나로 이어져 옅게 흐르고, 배출구의 연기는 뒤로 기울어 오릅니다. 1초마다 이어 도는 효과이고 이음매도 원본처럼 이어집니다. 섬광, 불티와 탄피는 원본과 같습니다.',
    use:'이 효과는 원본을 그대로 쓰기를 권합니다. ‘'+effects.smg.title+'’는 확정하지 않아 그림 버전 목록에 나오지 않고 비교용으로만 남겨 둡니다. 아래 파일로 엽니다. 바뀌는 재료는 연기 하나입니다.'+same,whole:'',
    scenes:scenes(6,[12,4,18,26],[8,20],[[6,2,'원본보다 조금 짙음'],[53,0,'위쪽 끝이 작은 조각으로 나뉨'],[34,14,'총구 앞 연기의 안쪽 명암이 약함']])
  }
};
smokePage({effects,pages,views,drawing:impactDrawing,work:impactDocument,save:saveImpact,centred:true});
