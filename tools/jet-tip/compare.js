// The comparison of the end of the flamethrower's jet: what there is to see in it, alone and
// beside the two other versions of the effect. The page itself is the one of the smoke bundles.
import {smokePage} from '../impact-smoke/page.js';
import {area,effects,pairs,round,thin,fireDrawing} from './drawings.js';
import {saveFire,fireDocument} from './review.js';
import {faint} from '../impact-smoke/words.js';
import {views} from './views.js';

const scenes=[
  ['대표 장면',[24,20,28,36].map(n=>[3,n])],
  ['추가 시드',[17,53].flatMap(seed=>[12,40].map(n=>[seed,n]))],
  ['빛 끔과 가까이',[[3,24,'&light=0'],[3,24,'&zoom=4'],[53,12,'&light=0']]],
  ['1배속 재생',[[3,0,'&play=1'],[17,0,'&play=1'],[53,0,'&light=0&play=1']]],
  ['원본 그대로인 불',[[2,20,'','노즐에서 튄 불'],[3,20,'&zoom=4','떨어지는 불방울']]],
  ['약한 장면',[[3,38,'','위쪽 조각이 떨어져 보임'],[2,24,'','오래된 끝이 여러 조각으로 갈라짐'],[53,44,'','한 가닥이 뒤로 길게 감김']]]
];
const shared={
  about:'분사 줄기 끝에 구슬처럼 맺히던 불만 다릅니다. 불이 줄기에서 이어져 나가 위로 말려 뒤로 넘어가고, 오래된 쪽부터 찢겨 꺼집니다. 불이 나는 자리와 때, 타는 시간과 빛은 원본과 같습니다. 줄기, 불끝, 떨어지는 불방울, 노즐에서 튄 불, 불티와 연기는 그대로입니다. 48장마다 돌고, 마지막 장에서 처음으로 넘어갈 때 바뀌는 칸은 원본보다 적습니다.',
  whole:'같은 불덩이 재료에 떨어지는 불방울과 노즐에서 튄 불도 들어 있습니다. 이 둘은 모든 칸이 원본과 같습니다. ‘6층’ 파일은 편집기가 재료를 한 층씩 쌓으므로, 겹친 자리의 색이 전체 그림과 조금 다릅니다. 원본도 그렇습니다.',
  scenes
};
const files=' 6층 파일에서는 재료마다 버전을 따로 바꿉니다.';
const pages=Object.fromEntries(Object.entries(effects).map(([name,{title,beside}])=>[name,{...shared,use:beside
  ?'왼쪽은 원본 끝의 불, 오른쪽은 새 불입니다. 양쪽에 똑같이 든 그림은 '+beside.map(o=>o.called).join(', ')+'입니다. 완성 효과에는 그림 버전이 하나만 들어가므로 함께 쓰는 버전이 따로 있습니다.'+files
  :'‘'+title+'’은 검토 중이라 그림 버전 목록에 나오지 않습니다. 아래 파일로 시험합니다. 바뀌는 재료는 불덩이 하나입니다.'+files}]));
// The same cells of the original stand beside those of the new drawing in every line.
const counted=(drawing,f,original)=>{
  const differ=key=>f[key].reduce((n,v,i)=>n+(v!==original[key][i]),0),data={cells:area(f,40),color:differ('color'),light:differ('light'),round:round(f,20,4).toFixed(1),thin:thin(f).toFixed(1)};
  const said=['원호 '+Math.round(data.round)+'%','가는 끝 '+Math.round(data.thin)+'%'];
  if(f!==original&&data.color+data.light)said.push('원본과 다른 칸 '+data.color+'개 · 빛이 다른 칸 '+data.light+'개');
  return {data,text:data.cells<24?faint(f):[data.cells+'칸',...said].join(' · ')};
};
// The six layers as one file, one for each choice.
const extra=name=>Object.entries(pairs).filter(([form])=>effects[name].beside||form==='none'||form==='fire').map(([form,label])=>['pair',form,'6층 · '+label]);
smokePage({effects,pages,views,drawing:fireDrawing,work:fireDocument,save:saveFire,centred:true,noun:'불',counted,extra});
