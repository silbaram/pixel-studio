// The comparison of the second bundle of fires: what there is to see of each effect.
// The page itself is the one of the smoke bundles.
import {smokePage} from '../impact-smoke/page.js';
import {area,effects,fireDrawing,pairs,round,thin} from './drawings.js';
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
const alone=(name,what='불이')=>choosing(effects[name],what+' 든 원과 타원');
const both=(name,smoke)=>alone(name)+' 왼쪽은 원본 불, 오른쪽은 새 불이고 양쪽 모두 확정된 '+smoke+'를 씁니다. 완성 효과에는 그림 버전이 하나만 들어가므로 불과 연기를 함께 쓰는 버전이 따로 있습니다. 두 레이어 파일에서는 불과 연기의 버전을 하나씩 바꿀 수 있습니다.';
const grenade={
  about:'앞쪽 폭발이 던진 불만 다릅니다. 구슬 대신 방향과 길이가 다른 짧은 불끝이 튀고, 식을수록 가늘어집니다. 49번과 50번의 섬광까지는 원본과 같고 51번부터 달라집니다. 수류탄, 고리, 불씨, 바닥의 띠, 먼지와 빛은 원본 그대로입니다.',
  whole:'뒤쪽의 먼저 터진 불과 바닥의 불꽃도 원본 그대로입니다. 편집기의 단독 재료에는 그 불과 섬광이 함께 들어 있습니다.',
  scenes:scenes(6,[53,51,58,64],[55,62],[[17,58,'불끝이 서로 떨어져 꽃잎처럼 보임'],[12,58,'잎사귀 같은 조각 하나가 눈에 띔'],[4,62,'작은 조각이 나란히 떠 있음']])
};
const barrel={
  about:'통이 터지며 솟은 불만 다릅니다. 가운데는 한 줄기로 높이 오르고 옆은 낮게 갈라집니다. 25번과 26번의 섬광과 통까지는 원본과 같고 27번부터 달라집니다. 뚜껑, 통 조각, 고리, 불씨, 바닥의 불과 빛은 원본 그대로입니다.',
  whole:'터지기 전 통에서 새는 불과 바닥에 남는 불도 원본 그대로입니다.',
  scenes:scenes(8,[34,28,30,42],[30,42],[[8,48,'연기 속에 붉은 조각이 흩어져 남음'],[23,42,'기둥의 윗부분이 뭉툭함'],[3,42,'옆의 작은 조각이 한 줄로 늘어섬']])
};
const big={
  about:'화염구의 뜨거운 부분만 다릅니다. 구슬마다 있던 밝은 점과 테 대신, 한 덩이를 가로지르는 불결이 안에서 밖으로 말립니다. 덩이의 윤곽, 식은 갓, 기둥, 반사광과 빛은 원본과 같고 불이 꺼진 뒤에는 달라지는 칸이 없습니다.',
  whole:'이 효과는 재료가 22가지라 편집기의 16층에 모두 담지 못합니다. 처음에 보이는 ‘편집 파일 16층’은 내려받은 파일을 편집기에서 열었을 때와 같은 그림이고, 얇은 재료 여섯이 빠져 있습니다. ‘22재료 참고’는 원본의 재료를 모두 그린 것이라 파일로 받을 수 없습니다. 두 보기는 서로 다른 그림이므로 각각 같은 보기의 원본하고만 견줍니다. 연기, 불결, 사방으로 뻗는 불길을 함께 쓰면 재생 중에 장이 원본보다 더 빠질 수 있습니다. 단일 시트에는 216장이 다 들어가지 않아 189~204장으로 줄고 길이는 7.2초 그대로입니다. 원본도 그렇습니다.',
  scenes:[...scenes(11,[28,4,14,44,68],[14,44],[[12,28,'아래의 구슬 하나가 그대로 둥글게 보임'],[3,14,'왼쪽에 떨어진 구슬이 남음'],[53,44,'위쪽의 조각이 얼룩처럼 보임']]),
    ['꺼진 뒤',[[11,96],[11,130]]],['22재료 참고',[[11,28,'&view=whole','22재료'],[11,44,'&view=whole','22재료'],[11,0,'&view=whole&play=1','22재료']]]]
};
const pages={
  grenade:{...grenade,use:alone('grenade')},
  'grenade-smoke':{...grenade,use:both('grenade-smoke','‘터지고 말리는 연기’')},
  barrel:{...barrel,use:alone('barrel')},
  'barrel-smoke':{...barrel,use:both('barrel-smoke','‘기름 먹은 검은 연기’')},
  big:{...big,use:choosing(effects.big)+' 이 효과에는 완성 효과가 없어 전체 파일은 재료를 층으로 쌓은 파일입니다.'},
  'big-smoke':{...big,use:choosing(effects['big-smoke'])+' 왼쪽은 원본 불결, 오른쪽은 새 불결이고 양쪽 모두 확정된 ‘세 번 솟는 연기’를 씁니다. 재료마다 버전을 따로 가지므로 함께 쓰는 버전은 없습니다. 16층 파일에서 화염구와 연기의 버전을 하나씩 바꿉니다.'},
  jetpack:{
    about:'분사구 뒤로 처지는 연기만 다릅니다. 둥근 원판 대신 아래로 밀려 길게 늘어지고 끝에서 찢어집니다. 추력 원뿔, 불씨, 다 탄 불덩이, 장비와 빛은 원본과 같습니다. 60장마다 이음매 없이 돕니다.',
    use:alone('jetpack','연기가')+' 이 연기는 불과 한 재료에 들어 있어 불만 따로 두고 끌 수는 없습니다.',whole:'재료 안에 든 연기라서 연기 계열로 분류하고 불의 수에는 넣지 않습니다.',
    scenes:scenes(30,[24,0,36,59],[10,48],[[1,30,'떨어진 덩이 하나가 아래에 남음'],[5,45,'끝의 옅은 조각이 따로 떠 있음'],[5,0,'왼쪽 끝이 원본처럼 둥글게 뭉침']])
  },
  shadow:{
    about:'불 위로 오르는 보랏빛 연기만 다릅니다. 둥근 원판 대신 세로로 늘어지며 감기고 위에서 찢어집니다. 보라색 불꽃, 검은 중심, 흰 테, 불씨와 바닥의 반사는 원본과 같습니다. 72장마다 이음매 없이 돕니다.',
    use:alone('shadow','연기가')+' 불의 몸체는 다른 재료이고 이번에 바꾸지 않았습니다.',whole:'재료 안에 든 연기라서 연기 계열로 분류하고 불의 수에는 넣지 않습니다.',
    scenes:scenes(12,[36,0,24,71],[12,48],[[21,55,'연기가 옅고 잔조각으로 남음'],[5,36,'연기가 가늘고 위가 비어 보임'],[5,0,'한 덩이로 뭉쳐 넓게 보임']])
  }
};
// The same cells of the original stand beside those of the new drawing in every line.
const counted=(drawing,f,original,{builtIn,source})=>{
  const differ=key=>f[key].reduce((n,v,i)=>n+(v!==original[key][i]),0),data={cells:area(f,40),color:differ('color'),light:differ('light')},said=[];
  if(!source.endsWith('big-explosion')){
    if(builtIn)data.round=round(f,20,4).toFixed(1);
    else data.thin=thin(f).toFixed(1);
    said.push(builtIn?'원호 '+Math.round(data.round)+'%':'가는 끝 '+Math.round(data.thin)+'%');
  }
  if(f!==original&&data.color+data.light)said.push('원본과 다른 칸 '+data.color+'개 · 빛이 다른 칸 '+data.light+'개');
  return {data,text:data.cells<24?faint(f):[data.cells+'칸',...said].join(' · ')};
};
// The two layers as a work file, one for each choice of the two versions. Of the big
// explosion they are the file of sixteen layers, where the two versions stand alone too.
const extra=name=>effects[name].smoke?Object.entries(pairs).map(([form,label])=>['pair',form,(effects[name].left?'16층':'두 레이어')+' · '+(form==='none'?label:form==='both'?'불과 연기 새 그림':label+' 새 그림')]):[];
smokePage({effects,pages,views,drawing:fireDrawing,work:fireDocument,save:saveFire,centred:true,noun:'불',counted,extra});
