// The comparison of the first bundle: what is shown of each effect, and what there
// is to see. The page itself is the one of the three impacts.
import {smokePage} from '../impact-smoke/page.js';
import {effects,impactDrawing} from './drawings.js';
import {impactDocument,saveImpact} from './review.js';

// The part of a drawing that is shown, counted from where the original stands. The
// close view is the place where its smoke is.
const pillar={1:{width:184,left:92,top:232,below:60},4:{width:160,left:80,top:66,below:6}};
const views={
  smite:{1:{width:224,left:112,top:148,below:62},4:{width:160,left:80,top:66,below:6}},
  cleave:{1:{width:208,left:68,top:96,below:48},4:{width:160,left:49,top:66,below:6}},
  pillar,'pillar-core':pillar,
  charge:{1:{width:272,left:124,top:148,below:80},4:{width:120,left:45,top:66,below:6}},
  zap:{1:{width:160,left:80,top:56,below:56},4:{width:96,left:48,top:40,below:24}},
  chain:{1:{width:248,left:40,top:82,below:32},4:{width:160,left:-26,top:66,below:6}},
  root:{1:{width:128,left:64,top:78,below:32},4:{width:128,left:64,top:60,below:6}},
  statue:{1:{width:120,left:60,top:64,below:24},4:{width:120,left:60,top:60,below:6}}
};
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
// How to choose it: as a layer, and as the complete effect if there is one.
const use=(name,whole,part='연기 입자')=>'VFX 제작의 기존 재료에서 '+effects[name].name+'의 ‘연기 입자’를 추가하고 속성의 그림 버전에서 ‘'+object(effects[name].title)+' 고릅니다.'
  +(whole?' 완성 효과 ‘'+whole+'’에도 같은 목록이 있습니다.':'')+' 새로 추가하면 확정한 버전으로 시작합니다. 바뀌는 재료는 '+part+' 하나입니다.';
const layers=count=>'완성 효과가 아직 없습니다. 전체 파일에는 재료 '+count+'개가 들어 있고, 위의 전체 그림은 그 파일을 편집기와 같은 순서로 겹친 것입니다.';
const flame=[[19,27,'원본보다 두 배 짙음'],[16,26,'좌우가 닮음'],[12,47,'오른쪽 끝이 옅은 줄로 남음']];
const pages={
  smite:{
    about:'빛이 꽂힌 자리의 연기만 다릅니다. 먼지는 양쪽으로 낮게 밀려나고, 구덩이 위에는 작은 더미가 남습니다. 빛기둥, 고리, 균열, 돌과 불티는 원본과 같습니다.',
    use:use('smite','Smite'),whole:'',
    scenes:scenes(9,[27,20,33,46],[27,40],[[22,28,'원본보다 두 배 짙음'],[19,53,'끝에 남은 더미의 좌우가 닮음'],[3,20,'왼쪽 조각이 작고 떨어져 있음']])
  },
  cleave:{
    about:'날이 박힌 뒤의 먼지만 다릅니다. 베는 방향인 오른쪽으로 더 멀리, 낮게 밀립니다. 궤적, 섬광, 고리, 균열과 돌은 원본과 같습니다.',
    use:use('cleave','Heavy cleave'),whole:'',
    scenes:scenes(5,[24,16,32,44],[24,32],[[15,16,'처음 몇 장은 좌우가 닮음'],[27,22,'원본보다 짙고 더미가 큼'],[13,48,'끝이 가로 줄무늬로 남음']])
  },
  pillar:{
    about:'기둥 밑에서 밀려난 바닥 먼지만 다릅니다. 같은 재료에 든 불의 연기는 원본 그대로이고, 불꽃, 고리, 균열과 돌도 같습니다.',
    use:use('pillar','Flame pillar','연기 입자의 바닥 먼지'),whole:'확정된 ‘좁은 흰 심’과 함께 쓴 그림은 위의 ‘화염 기둥 · 좁은 흰 심’에서 비교합니다.',
    scenes:scenes(5,[30,21,40,52],[30,40],flame)
  },
  'pillar-core':{
    about:'양쪽 모두 확정된 ‘좁은 흰 심’입니다. 오른쪽은 여기에 바닥 먼지를 더한 그림입니다. 기둥의 색은 두 그림이 같습니다.',
    use:'완성 효과 ‘Flame pillar’의 그림 버전에서 ‘좁은 흰 심과 밀려 깔리는 먼지’를 고릅니다. 완성 효과는 그림 버전을 하나만 가지므로 둘을 합친 그림을 따로 두었습니다. 재료로 나눠 쓸 때는 기둥에 ‘좁은 흰 심’을, 연기 입자에 ‘밀려 깔리는 먼지’를 고르면 같은 그림이 됩니다.',whole:'',
    scenes:scenes(5,[30,21,40,52],[30,40],flame)
  },
  charge:{
    about:'방전이 끝난 뒤의 연기만 다릅니다. 공중의 그 자리에서 맴돌다 풀리고 바닥으로 내려오지 않습니다. 구체, 갈래, 고리와 불티는 원본과 같습니다.',
    use:use('charge'),whole:'전기 충전은 '+layers(13),
    scenes:scenes(4,[62,56,66,72],[58,64],[[24,54,'원본보다 짙음'],[19,62,'거의 원 하나로 보임'],[4,63,'꼬리가 조각으로 떨어짐']])
  },
  zap:{
    about:'맞은 자리의 연기만 다릅니다. 가는 연기가 전류가 흐른 오른쪽으로 풀리고 공중에 머뭅니다. 번개, 그을린 무늬와 빛은 원본과 같습니다.',
    use:use('zap','Zap hit'),whole:'',
    scenes:scenes(3,[14,9,18,22],[12,17],[[12,11,'원본보다 짙음'],[16,12,'거의 원 하나로 보임'],[3,17,'꼬리가 몇 칸의 조각으로 나뉨']])
  },
  chain:{
    about:'번개가 옮겨 간 세 자리의 연기만 다릅니다. 자리마다 따로 풀리고 서로 이어지지 않습니다. 번개, 불티와 바닥의 그을음은 원본과 같습니다.',
    use:use('chain','Chain lightning'),whole:'',
    scenes:scenes(3,[24,18,36,42],[24,36],[[9,13,'원본보다 두 배 짙음'],[7,24,'윤곽이 원본보다 둥긂'],[3,31,'꼬리가 몇 칸의 조각으로 나뉨']])
  },
  root:{
    about:'뿌리가 부서질 때의 흙먼지만 다릅니다. 바닥에서 바깥으로 낮게 흩어지고 회색으로 식습니다. 뿌리, 돌, 잎과 속박 중의 작은 먼지는 원본과 같습니다.',
    use:use('root','Root snare'),whole:'속박 중에 뿌리 밑에서 나는 먼지는 다른 재료(먼지 입자)라서 원본 그대로입니다.',
    scenes:scenes(7,[62,57,66,72],[60,66],[[28,60,'원본보다 두 배 짙음'],[5,56,'처음에 납작하고 좌우가 닮음'],[53,69,'덩이 하나가 세 장 만에 사라짐']])
  },
  statue:{
    about:'석상이 무너질 때의 돌가루만 다릅니다. 몸 높이의 가루가 내려앉아 바닥에 깔립니다. 석상, 파편, 반짝임과 빛은 원본과 같습니다.',
    use:use('statue'),whole:'석화는 '+layers(9),
    scenes:scenes(3,[80,72,86,96],[76,86],[[26,74,'원본보다 짙고 덩이가 층으로 쌓임'],[1,89,'좌우가 닮음'],[4,100,'끝 윤곽에 원호가 남음']])
  }
};
smokePage({effects,pages,views,drawing:impactDrawing,work:impactDocument,save:saveImpact});
