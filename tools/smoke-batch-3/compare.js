// The comparison of the third bundle: what is shown of each effect, and what there is
// to see. The page itself is the one of the first bundle.
import {smokePage} from '../impact-smoke/page.js';
import {effects,impactDrawing} from './drawings.js';
import {impactDocument,saveImpact} from './review.js';
import {choosing} from '../impact-smoke/words.js';

// The part of a drawing that is shown, counted from where the original stands: all
// that the complete effect reaches, and close to it the place where its smoke is.
const views={
  grenade:{1:{width:286,left:148,top:144,below:52},4:{width:160,left:38,top:92,below:6}},
  nuke:{1:{width:400,left:200,top:284,below:78,low:22},4:{width:160,left:80,top:92,below:20,low:20}},
  meteor:{1:{width:276,left:156,top:206,below:54},4:{width:160,left:80,top:112,below:8}},
  big:{1:{width:360,left:180,top:260,below:34},4:{width:160,left:80,top:112,below:8}},
  barrel:{1:{width:300,left:150,top:204,below:52},4:{width:160,left:80,top:112,below:6}}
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
const use=name=>choosing(effects[name]);
const pages={
  grenade:{
    about:'터진 뒤의 연기만 다릅니다. 터진 자리에서 작은 연기가 붉은 기운을 품고 말려 오르고, 바닥 먼지는 양쪽으로 짧게 밀려납니다. 수류탄, 섬광, 불꽃, 파편과 심지 연기는 원본과 같습니다.',
    use:use('grenade'),whole:'굴러가며 내는 먼지와 심지의 연기는 다른 재료(먼지 입자, 김 입자)라서 원본 그대로입니다.',
    scenes:scenes(6,[64,54,72,92],[60,76],[[53,64,'두 덩이가 나란히 서서 좌우가 닮음'],[4,53,'처음 몇 장은 작아서 좌우가 닮음'],[11,84,'원본보다 짙게 남음']])
  },
  nuke:{
    about:'폭풍이 밀어낸 바닥 먼지와 구름에서 떨어지는 조각만 다릅니다. 먼지는 앞뒤로 둥글게 퍼져 뒤쪽이 더 높고, 가운데 먼지는 기둥을 따라 빨려 올라갑니다. 버섯구름, 기둥, 섬광과 충격파는 원본과 같습니다.',
    use:use('nuke'),whole:'전체 효과는 재료 13개를 겹친 조립입니다. 버섯구름과 기둥(픽셀 무늬), 뒤늦게 빨려 드는 바닥 먼지(김 입자)는 다른 재료라서 원본 그대로입니다. 전체 파일도 이 조립입니다. 확정된 것은 바닥 먼지 한 재료의 그림입니다. 13개를 모두 겹쳐 재생하면 다른 일이 없는 컴퓨터에서도 처음 1초쯤에 장이 빠집니다. 원본도, 연기를 꺼도 그렇습니다. 단일 시트로 내보내면 전체는 114장, 연기만은 126장으로 줄고 한 변이 4096을 넘습니다. 맨 윗줄에서 빛과 고리가 잘리는 것도 원본과 같습니다.',
    scenes:scenes(5,[24,12,38,56],[20,46],[[3,7,'처음 몇 장은 좌우가 닮음'],[1,32,'구름 밑의 붉은 연기가 덩이로 끊김'],[5,84,'걷히는 마지막 몇 장이 원본보다 빨리 줄어듦']])
  },
  meteor:{
    about:'떨어진 길의 연기와 부딪친 뒤의 연기만 다릅니다. 꼬리는 길을 따라 이어지다 굽이치며 끊기고, 부딪친 자리의 연기는 한 덩이로 솟습니다. 운석, 불꼬리, 섬광, 돌과 구덩이는 원본과 같습니다.',
    use:use('meteor'),whole:'돌이 떨어지며 내는 작은 먼지는 다른 재료(먼지 입자)라서 원본 그대로입니다.',
    scenes:scenes(9,[40,24,56,76],[30,50],[[5,15,'꼬리가 처음 나올 때 원본보다 짙음'],[17,72,'솟은 덩이가 단단해 보임'],[2,26,'꼬리의 간격이 고르지 않음']])
  },
  big:{
    about:'폭발 뒤의 연기와 바닥 먼지만 다릅니다. 세 번 터진 자리마다 연기가 층층이 말려 오르고, 밀려난 바닥 먼지는 다시 가운데로 빨려 듭니다. 화염구, 연기 기둥, 바위, 불꽃과 충격파는 원본과 같습니다.',
    use:use('big'),whole:'이 효과는 재료가 22개인데 제작 화면은 한 조립에 16개까지 담습니다. 그래서 전체 그림이 둘입니다. ‘편집 파일 16층’은 아래에서 내려받는 파일을 편집기가 그리는 그대로이고, 중심 섬광, 반구 충격파, 연쇄 고리, 바위 잔상, 떨어지는 재, 지면 반사광이 없습니다. ‘22재료 참고’는 모두 겹친 재료 화면의 그림입니다. 겹치는 순서와 빛도 달라 두 그림은 같지 않으니, 파일의 모습은 16층에서 확인합니다. 둥근 화염구의 새 불결은 불 둘째 묶음에서 비교합니다. 연기, 불결, 사방으로 뻗는 불길을 함께 쓰면 재생 중에 장이 원본보다 더 빠질 수 있습니다. 단일 시트에는 216장이 다 들어가지 않아 189~204장으로 줄고 길이는 7.2초 그대로입니다. 원본도 그렇습니다.',
    scenes:scenes(11,[30,9,46,66],[24,40],[[3,40,'양쪽 덩이가 좌우로 닮음'],[6,4,'처음 몇 장은 좌우가 닮음'],[17,35,'기둥 위의 먼지가 원본보다 넓음']])
  },
  barrel:{
    about:'통이 터지기 전의 실연기와 터진 뒤의 연기만 다릅니다. 아래에는 검은 연기가 무겁게 뭉치고, 그 위로 불에서 남은 연기가 기둥으로 솟습니다. 통, 뚜껑, 섬광, 불꽃과 바닥의 불은 원본과 같습니다.',
    use:use('barrel'),whole:'뚜껑이 떨어지며 내는 작은 먼지는 다른 재료(먼지 입자)라서, 바닥의 불에서 나는 아주 작은 연기는 원본의 점이 더 알맞아서 원본 그대로입니다.',
    scenes:scenes(8,[42,30,52,66],[36,60],[[5,18,'터지기 전의 실연기가 작은 덩이 하나로 보임'],[4,44,'검은 덩이 둘이 좌우로 닮음'],[8,66,'가운데가 원본보다 짙고 틈이 없음']])
  }
};
smokePage({effects,pages,views,drawing:impactDrawing,work:impactDocument,save:saveImpact});
