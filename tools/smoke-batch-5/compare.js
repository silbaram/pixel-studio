// The comparison of the fifth bundle: what there is to see of each effect. The page
// itself is the one of the first bundle.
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
const both=(name,other)=>choosing(effects[name])+' 왼쪽은 원본 연기, 오른쪽은 새 연기이고 양쪽 모두 '+other+' 씁니다. 완성 효과에는 그림 버전이 하나만 들어가므로 둘을 함께 쓰는 버전이 따로 있습니다. 두 레이어 파일에서는 버전을 하나씩 바꿀 수 있습니다.';
const breath={
  about:'불이 꺼진 자리에 남는 연기만 다릅니다. 연기가 불이 흐르던 쪽으로 길게 찢기며 이어지고, 식으면서 위로 돌아 오릅니다. 불길, 줄기, 입구의 불길과 불티는 원본과 같습니다. 45장마다 이음매 없이 돕니다.',
  whole:'',scenes:scenes(6,[24,6,12,38],[8,30],[[11,6,'연기 덩이 사이가 벌어짐'],[34,31,'연기가 세 덩이로 나뉨'],[6,24,'한 줄기로 모여 원본보다 조금 짙음']])
};
const jet={
  about:'줄기 끝에서 되말리는 매연과 분사가 끊길 때 입구에서 나는 연기만 다릅니다. 매연은 한 덩이로 위로 말려 뒤로 넘어가고, 불에 가까운 쪽만 붉습니다. 분사 줄기, 불끝, 불꽃덩이와 불티는 원본과 같습니다. 48장마다 이음매 없이 돕니다.',
  whole:'',scenes:scenes(3,[14,0,28,42],[7,35],[[2,22,'입구의 연기가 작은 조각 하나로 보임'],[34,7,'뒤로 넘어간 덩이가 떨어져 보임'],[11,14,'매연이 원본보다 짙음']])
};
const tornado={
  about:'기둥 꼭대기에서 풀리는 연기만 다릅니다. 연기가 회오리와 같은 방향으로 감기며 넓어지고 위로 갈수록 옅어집니다. 불기둥, 튀어 나간 불, 바닥의 불 고리와 불티는 원본과 같습니다. 60장마다 이음매 없이 돕니다.',
  whole:'',scenes:scenes(4,[24,0,43,52],[10,35],[[2,33,'감긴 연기가 여러 토막으로 끊김'],[34,24,'왼쪽과 오른쪽 덩이로 갈라짐'],[2,43,'아래로 처진 띠처럼 보임']])
};
const soot={
  about:'기둥 꼭대기와 옆에서 나오는 그을음만 다릅니다. 위의 그을음은 이어진 덩이로 오르고, 옆의 작은 그을음은 가는 줄기로 납니다. 바닥 먼지는 1차에서 다룬 부분이라 여기서는 양쪽이 같습니다. 기둥, 불꽃, 고리, 균열과 돌은 원본과 같습니다.',
  whole:'연기 입자 재료 하나에 그을음과 바닥 먼지가 함께 들어 있습니다. 바닥 먼지의 비교는 첫 묶음의 ‘화염 기둥’에 있습니다.',
  scenes:scenes(5,[62,38,78,98],[50,90],[[2,60,'옆의 작은 줄기가 끊겨 보임'],[11,38,'기둥 옆에 가는 조각이 흩어짐'],[2,110,'끝에 둥근 덩이가 몇 개 남음']])
};
const summon='땅이 갈라질 때 나는 먼지와 연기만 다릅니다. 먼지는 양쪽 바닥으로 낮게 밀려나고, 위로 뜬 연기는 바닥에서 이어져 오릅니다. 마법진의 연기는 가는 줄기입니다. 괴수, 문양, 돌, 불티와 빛은 원본과 같습니다.';
// What becomes of a file that was saved with the first version of this smoke.
const opened='전에 받은 작업 파일의 ‘ringed-smoke’는 지금 편집기에서 고친 그림으로 열립니다. 달라지는 것은 112~124번의 연기뿐입니다. 1차를 그대로 다시 보려면 ‘1차와 끝 비교’의 왼쪽 파일을 엽니다. 그 버전의 이름은 ‘ringed-smoke-first’이고 모든 장이 1차와 같습니다. 이미 내보낸 PNG는 바뀌지 않습니다.';
// The frames in which the circle on the floor goes out, and one second before them.
const end=[['끝의 118~126번',[[34,118],[34,120],[34,122],[34,124],[34,125],[9,118],[9,124],[9,125]]],['끝의 1배속 재생',[[34,95,'&play=1'],[9,95,'&play=1'],[34,95,'&light=0&play=1']]]];
const pages={
  breath:{...breath,use:alone('breath')},
  'breath-fire':{...breath,use:both('breath-fire','확정된 ‘두 겹으로 갈라지는 불길’을')},
  jet:{...jet,use:alone('jet')},
  'jet-tongues':{...jet,use:both('jet-tongues','확정된 ‘크고 작은 불끝’을')},
  tornado:{...tornado,use:alone('tornado')},
  'tornado-fire':{...tornado,use:both('tornado-fire','확정된 ‘감겨 도는 불길’을')},
  summon:{
    about:summon+' 마법진이 꺼질 때 남은 연기도 함께 옅어집니다. 124번에는 아주 옅게 남고 125번부터 완전히 빕니다.',
    use:alone('summon'),whole:opened,
    scenes:[...scenes(9,[48,34,60,84],[40,70],[[17,40,'연기만 보면 마법진 앞쪽 줄기가 바닥 아래로 처져 보임'],[53,84,'위로 뜬 연기가 둥근 덩이 하나로 남음'],[9,118,'끝의 연기가 작은 조각으로 흩어짐']]),...end]
  },
  'summon-first':{
    about:'왼쪽은 끝을 고치기 전의 1차 그림, 오른쪽은 지금의 그림입니다. 마법진이 꺼지는 112~124번만 다릅니다. 1차는 연기가 많이 남은 124번 다음에 한꺼번에 사라집니다. 지금은 불빛과 함께 옅어져 124번에는 아주 옅게만 남습니다. 둘 다 125번부터 완전히 빕니다.',
    use:alone('summon-first')+' 왼쪽의 1차는 확정하지 않은 구판이라 목록에 나오지 않고 비교용으로만 남습니다. 원본과의 비교는 ‘소환 등장’에 있습니다.',whole:opened,
    scenes:[...end,['추가 시드',[17,53,2,11].flatMap(seed=>[118,124].map(n=>[seed,n]))],['반례',[[2,124,'','1차가 원본보다 조금 적게 남던 시드']]]]
  },
  portal:{
    about:'문이 토해 낸 연기와 튀어 나간 빛이 남기는 연기만 다릅니다. 연기는 한 줄기로 휘며 오르고, 튀어 나간 빛 뒤에는 구슬 대신 이어진 띠가 남습니다. 문, 빛기둥, 튀는 빛과 불티는 원본과 같습니다.',
    use:alone('portal'),whole:'',
    scenes:scenes(6,[46,30,58,70],[38,62],[[34,84,'끝의 연기가 둥근 덩이로 나뉨'],[2,84,'연기의 가운데가 비어 고리처럼 보임'],[11,44,'띠가 거미 다리처럼 보임']])
  },
  dissolve:{
    about:'타 올라가는 불에서 나는 연기만 다릅니다. 연기가 여러 가닥으로 길게 남고 식으면서 갈라져 흩어집니다. 몸, 불꽃, 재와 불티는 원본과 같습니다.',
    use:alone('dissolve'),whole:'이 효과는 완성 효과가 없어 전체 파일이 11개 레이어로 되어 있습니다. 편집기에는 이 화면과 같은 그림이 나옵니다.',
    scenes:scenes(16,[42,30,52,62],[38,66],[[11,70,'아래쪽에 다리처럼 갈라진 가닥이 남음'],[11,78,'가닥이 X자로 엇갈림'],[34,54,'오른쪽 덩이 하나가 떨어져 나감']])
  },
  emp:{
    about:'장치에서 나는 연기만 다릅니다. 터진 뒤에 한 줄기, 막이 꺼진 뒤에 더 어두운 한 줄기가 휘며 오릅니다. 막, 전류, 고리, 파편과 빛은 원본과 같습니다.',
    use:alone('emp'),whole:'',
    scenes:scenes(33,[36,26,62,72],[30,66],[[34,18,'처음 연기가 작은 점 두 개로 보임'],[34,46,'연기 줄기가 원본보다 짧음'],[2,68,'위쪽이 옆으로 퍼져 덩이로 보임']])
  },
  soot:{...soot,use:alone('soot')},
  'soot-dust':{...soot,use:alone('soot-dust')+' 왼쪽은 확정된 바닥 먼지에 원본 그을음, 오른쪽은 같은 먼지에 새 그을음입니다. 연기 입자 재료의 그림 버전 하나에 먼지와 그을음이 함께 들어가므로 둘을 합친 버전이 따로 있습니다. 확정된 ‘밀려 깔리는 먼지’의 그림은 그대로입니다.'},
  'soot-core':{...soot,use:both('soot-core','확정된 ‘좁은 흰 심’을')},
  'soot-core-dust':{...soot,use:both('soot-core-dust','확정된 ‘좁은 흰 심’과 ‘밀려 깔리는 먼지’를')}
};
// The two layers as a work file, one for each choice of the two versions.
const extra=name=>effects[name].fire?Object.entries(pairs(name)).map(([form,label])=>['pair',form,'두 레이어 · '+(form==='both'?'둘 다':label)+' 새 그림']):[];
smokePage({effects,pages,views,drawing:impactDrawing,work:impactDocument,save:saveImpact,centred:true,extra});
