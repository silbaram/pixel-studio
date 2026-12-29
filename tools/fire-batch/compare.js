// The comparison of the first bundle of fires: what there is to see of each effect.
// The page itself is the one of the smoke bundles.
import {smokePage} from '../impact-smoke/page.js';
import {area,effects,fireDrawing,pairs,thin} from './drawings.js';
import {fireDocument,saveFire} from './review.js';
import {choosing,faint} from '../impact-smoke/words.js';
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
const alone=name=>choosing(effects[name],'불');
const both=(name,smoke)=>choosing(effects[name],'불')+' 왼쪽은 원본 불, 오른쪽은 새 불이고 양쪽 모두 '+smoke+'를 씁니다. 완성 효과에는 그림 버전이 하나만 들어가므로 불과 연기를 함께 쓰는 버전이 따로 있습니다. 두 레이어 파일에서는 불과 연기의 버전을 하나씩 바꿀 수 있습니다.';
const blast={
  about:'가운데에서 터진 불만 다릅니다. 불이 방향과 길이가 다른 불끝으로 찢겨 오르고, 식을수록 가늘게 갈라집니다. 섬광, 고리, 불씨, 지면의 띠와 먼지는 원본과 같습니다.',
  whole:'착지한 불씨가 남기는 바닥의 잔불도 원본 그대로입니다.',
  scenes:scenes(7,[12,6,20,26],[9,16],[[5,18,'불이 작은 조각으로 흩어짐'],[9,12,'조각의 모양이 서로 닮음'],[2,18,'아래쪽 조각이 물방울처럼 보임']])
};
const missile={
  about:'맞은 자리의 불만 다릅니다. 불이 길이가 다른 불끝으로 튀어 좌우가 다릅니다. 34번까지 날아가는 장면과 분사 불꽃, 연기와 돌은 원본과 같습니다.',
  whole:'분사 불꽃은 다른 재료라서 바뀌지 않습니다.',
  scenes:scenes(8,[42,38,48,54],[40,46],[[3,44,'불이 작은 조각으로 흩어짐'],[11,44,'세 조각이 나란히 떠 있음'],[1,46,'아래쪽 조각이 작은 방울로 남음']])
};
const meteor={
  about:'꼬리와 떨어진 자리의 불만 다릅니다. 꼬리는 날아온 쪽으로 길게 이어지고, 떨어진 자리의 불은 여러 갈래로 찢겨 오릅니다. 돌, 섬광, 충격파 고리와 바닥의 잔불은 원본과 같습니다.',
  whole:'이 효과는 재료가 17가지라 편집기의 16층에 모두 담지 못합니다. 전체 파일은 완성 효과 하나로 되어 있어 이 화면과 같은 그림입니다. 층으로 나눈 파일은 불과 연기 둘만 담습니다.',
  scenes:scenes(9,[32,14,19,26],[24,34],[[7,38,'가운데가 비어 고리처럼 보임'],[4,38,'윗부분이 뭉툭함'],[3,26,'불덩이가 원본보다 큼']])
};
const pages={
  blast:{...blast,use:alone('blast')},
  'blast-1':{...blast,use:both('blast-1','확정된 연기 1차')},
  'blast-4':{...blast,use:both('blast-4','확정된 연기 4차')},
  missile:{...missile,use:alone('missile')},
  'missile-trail':{...missile,use:both('missile-trail','확정된 ‘궤적에 걸린 연기’')},
  meteor:{...meteor,use:alone('meteor')},
  'meteor-smoke':{...meteor,use:both('meteor-smoke','확정된 ‘꼬리에서 이어지는 연기’')},
  breath:{
    about:'입에서 뿜은 불의 덩이만 다릅니다. 뜨거운 속불과 긴 겉불 두 겹으로 이어지고, 끝에서 위로 갈라져 흩어집니다. 입구의 불길, 줄기, 불티와 연기는 원본과 같습니다. 45장마다 이음매 없이 돕니다.',
    use:alone('breath'),whole:'',
    scenes:scenes(6,[24,12,27,36],[8,30],[[12,4,'가운데에 구멍이 보임'],[1,36,'끝의 조각 하나가 멀리 떨어짐'],[8,20,'덩이가 원본보다 큼']])
  },
  tornado:{
    about:'기둥의 몸체만 다릅니다. 굵기와 높이가 다른 세 가닥 불길이 감겨 돌다 위에서 풀립니다. 튀어 나간 불, 바닥의 불 고리, 불티와 연기는 원본과 같습니다. 60장마다 이음매 없이 돕니다.',
    use:alone('tornado'),whole:'',
    scenes:scenes(4,[24,0,43,58],[10,35],[[2,45,'윗부분이 뭉툭한 덩이로 보임'],[3,25,'몸체 가운데에 구멍이 드러남'],[4,36,'위쪽이 원본보다 낮음']])
  }
};
const counted=(drawing,f)=>{
  const cells=area(f,128),ends=thin(f);
  return {data:{cells,thin:ends.toFixed(1)},text:cells<24?faint(f,128):'불 '+cells+'칸 · 가는 끝 '+Math.round(ends)+'%'};
};
// The two layers as a work file, one for each choice of the two versions.
const extra=name=>effects[name].whole?Object.entries(pairs).map(([form,label])=>['pair',form,'두 레이어 · '+(form==='both'?'불과 연기 새 그림':label+' 새 그림')]):[];
smokePage({effects,pages,views,drawing:fireDrawing,work:fireDocument,save:saveFire,centred:true,noun:'불',counted,extra});
