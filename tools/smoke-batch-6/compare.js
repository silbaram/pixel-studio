// The comparison of the sixth and the seventh bundle: what there is to see of each effect.
// The page itself is the one of the first bundle.
import {smokePage} from '../impact-smoke/page.js';
import {effects,impactDrawing,pairs} from './drawings.js';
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
const alone=name=>choosing(effects[name]);
const both=(name,old,fresh,other)=>choosing(effects[name])+' 왼쪽은 '+old+', 오른쪽은 '+fresh+'이고 양쪽 모두 '+other+' 씁니다. 완성 효과에는 그림 버전이 하나만 들어가므로 둘을 함께 쓰는 버전이 따로 있습니다. 두 레이어 파일에서는 버전을 하나씩 바꿀 수 있고, 한쪽을 원본으로 돌려도 다른 쪽은 남습니다.';
const layers=n=>'이 효과는 완성 효과가 없어 전체 파일이 '+n+'개 레이어로 되어 있습니다. 편집기에는 이 화면과 같은 그림이 나옵니다.';
const frost={
  about:'바닥에 깔리는 냉기와 녹을 때의 김만 다릅니다. 터지기 전에는 낮은 줄기로 빨려 들고, 터지면 양쪽으로 기어 나가 얼음 둘레에 낮게 깔립니다. 얼음이 녹을 때는 가는 김이 휘며 오릅니다. 눈꽃, 얼음, 고리, 눈가루와 빛은 원본과 같습니다.',
  whole:'',scenes:scenes(4,[24,14,40,84],[20,72],[[34,26,'가운데 오른쪽에 회색 덩이 하나가 큼'],[4,84,'김이 짧은 갈고리로 흩어져 보임'],[1,58,'아주 옅은 끝이 원본보다 한 장 먼저 걷힘']])
};
const dirt={
  about:'흙덩이가 떨어진 자리에서 튀는 먼지만 다릅니다. 떨어진 순간 낮게 튀었다가 양쪽으로 깔리고 얇게 걷힙니다. 구덩이, 흙덩이, 돌, 터질 때 솟는 먼지와 빛은 원본과 같습니다.',
  whole:'',scenes:scenes(3,[26,18,22,34],[22,30],[[2,34,'왼쪽에 둥근 덩이 하나가 남음'],[1,22,'왼쪽 더미가 다른 곳보다 큼'],[3,30,'전체 화면에서는 돌과 솟는 먼지에 많이 가림']])
};
const burst2={
  about:'터진 자리의 연무만 다시 그렸습니다. 고리로 이어지지 않고, 저마다 나아간 쪽으로 옅게 찢기며 안쪽부터 흩어집니다. 오르던 자리의 가는 줄은 1차와 같습니다. 불꽃, 불티와 빛은 원본과 같습니다.',
  scenes:scenes(9,[40,20,30,60],[38,56],[[34,38,'오른쪽이 왼쪽보다 두꺼움'],[1,30,'처음에는 오른쪽 아래로 치우침'],[75,48,'밝은 배경에서 가운데가 원본보다 짙음']])
};
const sunken={
  about:'가시가 땅으로 들어갈 때의 흙먼지만 다릅니다. 가시가 사라진 자리마다 흙이 주저앉으며 넓게 깔립니다. 44번부터 나오고, 솟을 때의 먼지와 튀는 돌 파편은 다른 재료라 그대로입니다. 가시, 잎과 빛도 원본과 같습니다.',
  whole:'',scenes:scenes(8,[52,46,56,62],[48,58],[[1,60,'오른쪽에 큰 더미 하나가 오래 남음'],[8,44,'첫 장은 한 자리에서만 옅게 시작함'],[2,66,'끝의 먼지가 얇은 띠로만 보임']])
};
const pages={
  frost:{...frost,use:alone('frost')},
  'frost-glow':{...frost,use:both('frost-glow','원본 냉기','새 냉기','확정된 눈꽃의 ‘좁은 발광’을')},
  shatter:{
    about:'몸이 깨질 때 빠지는 냉기와 조각에서 나는 김만 다릅니다. 43번에 몸이 깨지면 갇혔던 냉기가 아래로 흘러내려 양쪽 바닥으로 깔리고, 뒤에는 조각마다 가는 김이 오릅니다. 몸, 조각, 바닥의 먼지와 빛은 원본과 같습니다.',
    use:alone('shatter'),whole:layers(9),
    scenes:scenes(14,[50,43,58,74],[46,62],[[1,48,'가운데가 비어 두 기둥처럼 보임'],[2,54,'오른쪽에 작은 덩이가 떠 있음'],[5,54,'위쪽 조각이 바닥의 냉기와 떨어져 보임']])
  },
  burst:{
    about:'터진 자리에 남는 연무와 오르던 자리의 줄만 다릅니다. 연무가 둥글게 밀려나며 안쪽부터 비고, 고리가 되어 끊어지며 걷힙니다. 불꽃, 불티와 빛은 원본과 같습니다.',
    use:'확정된 그림은 ‘불꽃놀이 · 2차’에 있습니다. 이 1차는 확정하지 않은 구판이라 그림 버전 목록에 나오지 않고 비교용으로만 남습니다. 아래 파일로 엽니다. 바뀌는 재료는 수증기 입자 하나입니다.',whole:'',
    scenes:scenes(9,[36,14,26,60],[24,48],[[34,38,'위쪽에 혹 하나가 튀어나옴'],[11,20,'왼쪽 아래가 먼저 비어 한쪽이 트임'],[9,40,'밝은 배경에서는 고리가 원본보다 짙음']])
  },
  'burst-2':{...burst2,use:alone('burst-2')+' 1차 ‘'+effects.burst.title+'’는 확정하지 않은 구판입니다.',whole:''},
  'burst-first':{...burst2,use:alone('burst-first')+' 왼쪽의 1차는 확정하지 않은 구판이라 목록에 나오지 않습니다. 원본은 ‘불꽃놀이’와 ‘불꽃놀이 · 2차’의 왼쪽에 있습니다.',whole:''},
  rocket:{
    about:'쏘아 올릴 때의 연기 줄과 터진 자리의 연무만 다릅니다. 불을 붙인 자리에는 낮은 연기가 깔리고, 오른 길에는 가는 줄이 흔들리며 끊어집니다. 연무는 높은 자리에 둥글게 걸려 안쪽부터 빕니다. 로켓, 불꽃, 불티와 빛은 원본과 같습니다.',
    use:alone('rocket'),whole:layers(10),
    scenes:scenes(12,[48,2,14,66],[28,60],[[53,66,'오른쪽 아래 덩이가 다른 곳보다 큼'],[12,14,'줄의 가운데가 한 번 끊김'],[12,40,'원본보다 짙어 한 덩이로 보임']])
  },
  warp:{
    about:'바닥의 냉기만 다릅니다. 내려꽂히기 전에는 바깥에서 낮은 줄기로 빨려 들고, 꽂힌 뒤에는 좌우로 낮게 밀려납니다. 가운데는 비워 두어 나타나는 인물을 가리지 않습니다. 빛기둥, 고리, 인물, 불티와 빛은 원본과 같습니다.',
    use:alone('warp')+' 냉기가 처음 나오는 장은 시드마다 달라 1번, 2번, 4번, 5번처럼 다릅니다.',whole:layers(14),
    scenes:scenes(3,[16,5,12,22],[14,26],[[53,14,'오른쪽이 왼쪽보다 훨씬 두꺼움'],[3,9,'꽂히기 전에는 줄기 하나만 남음'],[11,28,'왼쪽이 거의 걷혀 한쪽만 보임']])
  },
  dirt:{...dirt,use:alone('dirt')},
  'dirt-rising':{...dirt,use:both('dirt-rising','원본의 떨어지는 먼지','새 먼지','확정된 ‘솟는 흙먼지’를')},
  sunken:{...sunken,use:alone('sunken')},
  'sunken-trail':{...sunken,use:both('sunken-trail','원본의 가라앉는 먼지','새 먼지','확정된 ‘가시마다 이는 흙먼지’를')}
};
// The two layers as a work file, one for each choice of the two versions.
const extra=name=>effects[name].fire?Object.entries(pairs(name)).map(([form,label])=>['pair',form,'두 레이어 · '+(form==='both'?'둘 다':label)+' 선택']):[];
smokePage({effects,pages,views,drawing:impactDrawing,work:impactDocument,save:saveImpact,centred:true,extra});
