// The comparison of the third bundle of fires: what there is to see of each effect. The page
// itself is the one of the smoke bundles.
import {smokePage} from '../impact-smoke/page.js';
import {area,effects,fireDrawing,pairs,round,thin} from './drawings.js';
import {fireDocument,saveFire} from './review.js';
import {choosing,faint} from '../impact-smoke/words.js';
import {views} from './views.js';

// The same rows for every effect. A scene is a seed, a frame, what else the link holds, and
// what there is to see.
const scenes=(main,frames,more,weak)=>[
  ['대표 장면',frames.map(n=>[main,n])],
  ['추가 시드',[17,53].flatMap(seed=>more.map(n=>[seed,n]))],
  ['빛 끔과 가까이',[[main,frames[0],'&light=0'],[main,frames[0],'&zoom=4'],[53,more[0],'&light=0']]],
  ['1배속 재생',[[main,0,'&play=1'],[17,0,'&play=1'],[53,0,'&light=0&play=1']]],
  ['약한 장면',weak.map(([seed,n,seen])=>[seed,n,'',seen])]
];
const files=' 재료별 파일에서는 재료마다 버전을 따로 바꿉니다.';
const alone=(name,what)=>choosing(effects[name],what);
const both=(name,what)=>{
  const {beside,ways,whole}=effects[name];
  return alone(name,what)+' 왼쪽은 원본 불, 오른쪽은 새 불입니다. 양쪽에 똑같이 든 그림은 '+beside.map(o=>o.called).join(', ')+'입니다.'+
    (ways?' 재료마다 버전을 따로 가지므로 함께 쓰는 버전은 없습니다. 16층 파일에서 버전을 하나씩 바꿉니다.':whole?' 완성 효과에는 그림 버전이 하나만 들어가므로 함께 쓰는 버전이 따로 있습니다.'+files:'');
};
const ring={
  about:'고리를 따라 선 불만 다릅니다. 같은 모양의 불꽃이 늘어선 대신 높은 불과 낮은 불이 번갈아 일고, 밑동은 이어집니다. 끝날 때는 자리마다 다르게 꺼집니다. 11번이나 12번부터 달라집니다. 처음의 섬광, 바닥의 띠, 그을음, 불씨, 연기와 빛은 원본과 같습니다.',
  whole:'뒤쪽 불과 앞쪽 불은 원본처럼 따로 그립니다. 뒤쪽 불은 가운데 선 인물의 뒤에, 앞쪽 불은 앞에 놓입니다.',
  scenes:scenes(6,[28,14,20,48],[24,50],[[1,48,'오른쪽 불 하나가 혼자 높음'],[53,14,'왼쪽에 가는 불 하나가 삐죽함'],[14,50,'앞쪽 왼편에 불 하나가 따로 섬']])
};
const pillar={
  about:'기둥에서 떨어져 나온 불만 다릅니다. 솟는 동안에는 옆과 위의 불이 이어진 불길로 찢기고, 무너질 때는 큰 불덩이 대신 갈래로 갈라지며 오르다 꺼집니다. 처음 달라지는 번호는 시드마다 3번에서 12번 사이입니다. 기둥, 바닥의 띠, 섬광, 돌, 연기와 빛은 원본과 같습니다.',
  whole:'이 재료에는 불과 바닥에 번지는 점 모양 띠가 함께 들어 있습니다. 띠는 모든 칸이 원본과 같습니다.',
  scenes:scenes(5,[64,30,71,82],[58,74],[[4,74,'갈래 사이가 비어 토막처럼 보임'],[2,84,'가는 조각이 세로로 늘어섬'],[2,40,'위쪽 불이 기둥에서 떨어져 보임']])
};
const breath={
  about:'줄기 바깥으로 혀처럼 오르는 불끝만 다릅니다. 같은 기울기의 막대 대신 길이가 다른 불끝이 처음에는 줄기를 따라가다가 느려지면서 위로 휘고, 가늘어지며 꺼집니다. 둥근 불덩이, 입구의 불길, 줄기, 불티, 연기와 빛은 원본과 같습니다. 45장마다 이음매 없이 돕니다.',
  whole:'불끝은 저마다 붙어 있는 불덩이 바로 뒤에 그려집니다. 앞뒤 순서는 원본과 같습니다.',
  scenes:scenes(6,[20,8,32,44],[12,28],[[1,22,'가는 불끝 하나가 혼자 높이 솟음'],[3,41,'위쪽에 가는 불끝이 따로 섬'],[8,11,'오른쪽 끝의 조각이 떨어져 있음']])
};
const fireball={
  about:'머리 뒤로 흐르는 꼬리만 다릅니다. 구슬이 줄지어 떨어지는 대신 한 줄기로 이어지다가 길이가 다른 가닥으로 갈라지며 식습니다. 머리, 머리를 감싼 불꽃, 연기, 불씨, 자체 발광과 빛은 원본과 같습니다. 36장마다 이음매 없이 돕니다.',
  whole:'이 꼬리에는 기본으로 켜진 품질 보정이 있습니다. 새 그림에도 같은 보정이 걸립니다. 붙이는 자리는 원본과 같습니다.',
  scenes:scenes(5,[13,0,22,31],[6,28],[[4,7,'꼬리의 가운데가 끊겨 보임'],[2,7,'뒤쪽 조각이 떨어져 있음'],[23,7,'짧은 틈이 생김']])
};
const big={
  about:'세 번의 폭발이 던진 불만 다릅니다. 구슬 덩이 대신 이어진 불길로 뻗다가 느려지면서 위로 휘고, 갈라지며 꺼집니다. 1번부터 달라지고, 던진 불이 다 꺼지는 번호는 시드마다 54번에서 67번 사이입니다. 위쪽의 화염구, 바닥에 남은 불, 돌, 연기와 빛은 원본과 같습니다.',
  whole:'이 효과는 재료가 22가지라 편집기의 16층에 모두 담지 못합니다. 처음에 보이는 ‘편집 파일 16층’은 내려받은 파일을 편집기에서 열었을 때와 같은 그림이고, 얇은 재료 여섯이 빠져 있습니다. ‘22재료 참고’는 원본의 순서대로 모두 그린 그림이라 파일과 다릅니다. 연기, 불결, 사방으로 뻗는 불길을 함께 쓰면 재생 중에 장이 원본보다 더 빠질 수 있습니다. 단일 시트에는 216장이 다 들어가지 않아 189~204장으로 줄고 길이는 7.2초 그대로입니다. 원본도 그렇습니다.',
  scenes:[...scenes(11,[12,3,18,24,36],[8,38],[[4,18,'양옆의 불길이 벽처럼 섬'],[8,24,'왼쪽 위로 불끝 하나가 길게 남음'],[2,24,'작은 조각이 세로로 흩어짐']]),
    ['꺼진 뒤',[[11,72],[11,130]]],['22재료 참고',[[11,12,'&view=whole','22재료'],[11,24,'&view=whole','22재료'],[11,0,'&view=whole&play=1','22재료']]]]
};
const about={ring,pillar,breath,fireball,big},what={ring:'앞뒤의 불',pillar:'불이 든 점 재료',breath:'불끝',fireball:'꼬리',big:'튀어나온 불'};
const pages=Object.fromEntries(Object.keys(effects).map(name=>{
  const key=name.split('-')[0];
  return [name,{...about[key],use:effects[name].beside?both(name,what[key]):alone(name,what[key])}];
}));
// The same cells of the original stand beside those of the new drawing in every line.
const counted=(drawing,f,original)=>{
  const differ=key=>f[key].reduce((n,v,i)=>n+(v!==original[key][i]),0),data={cells:area(f,40),color:differ('color'),light:differ('light'),round:round(f,20,4).toFixed(1),thin:thin(f).toFixed(1)};
  const said=['원호 '+Math.round(data.round)+'%','가는 끝 '+Math.round(data.thin)+'%'];
  if(f!==original&&data.color+data.light)said.push('원본과 다른 칸 '+data.color+'개 · 빛이 다른 칸 '+data.light+'개');
  return {data,text:data.cells<24?faint(f):[data.cells+'칸',...said].join(' · ')};
};
// The new fire and what stands beside it as a work file, one for each choice. Of the big
// explosion they are the file of sixteen layers.
const extra=name=>effects[name].beside?Object.entries(pairs).map(([form,label])=>['pair',form,(effects[name].left?'16층':'재료별')+' · '+label]):[];
smokePage({effects,pages,views,drawing:fireDrawing,work:fireDocument,save:saveFire,centred:true,noun:'불',counted,extra});
