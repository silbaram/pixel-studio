// The comparison of the third drawing of the bolts of a charge: the original, the two that
// were before and this one, on the same seed and frame, in the clock of the original. The
// page itself is the one of the smoke bundles.
import {smokePage} from '../impact-smoke/page.js';
import {area,boltDrawing,called,effects,forms,kept,lightOf,pairs,shine,strayed} from './drawings.js';
import {boltDocument,saveBolt} from './review.js';
import {choosing,faint} from '../impact-smoke/words.js';
import {views} from './views.js';

// A scene is a seed, a frame, what else the link holds, and what there is to see.
const scenes=[
  ['대표 장면',[[4,50],[4,52],[4,54],[4,55]]],
  ['앞의 검토가 짚은 장면',[[8,55,'','직전 보완판이 어둡던 끝'],[11,53,'','이웃한 줄기'],[53,51,'','두 줄기가 엇갈림'],[10,51,'','빛이 희게 포화됨'],[99,49,'','빛 한 칸이 창 밖이었음']]],
  ['추가 시드',[17,28].flatMap(seed=>[50,53,54].map(n=>[seed,n]))],
  ['빛 끔과 가까이',[[4,52,'&light=0'],[4,54,'&zoom=4'],[4,52,'&zoom=4'],[8,55,'&light=0']]],
  ['1배속 재생',[[4,0,'&play=1'],[8,0,'&play=1'],[17,0,'&play=1'],[28,0,'&light=0&play=1']]],
  ['약한 장면',[[4,49,'','처음 터지는 장은 넷이 거의 같음'],[2,53,'','이웃한 줄기가 겹쳐 고리로 보임'],[36,54,'','원본에는 없던 큰 고리가 남음'],[4,50,'&zoom=4','손끝은 원본처럼 희게 뭉침']]]
];
const page={
  about:'왼쪽부터 원본, 첫 검토판, 직전 보완판, 새 후보입니다. 고를 수 있게 확정한 것은 직전 보완판 하나입니다. 터질 때 사방으로 뻗는 여덟 줄기와 그 빛만 다릅니다. 새 후보는 직전 보완판처럼 처음 뻗은 길을 지키고 빛을 줄기에 놓습니다. 거기에 원본이 그 장에 내던 가지를 모두 같은 자리에서 원래 길이로 내고, 흰 심을 손끝에서부터 살려 둡니다. 줄기마다 친 때부터 여섯 장이고 48번이나 49번부터 달라집니다. 충전, 손끝과 원반, 섬광, 잔전류, 고리, 불티와 연기는 네 판이 같습니다.',
  whole:'이 효과는 완성 효과가 따로 없어, 편집기에서 열세 층을 쌓은 그림으로 견줍니다. 시간은 원본의 81장 그대로이고 30분의 1초에 한 장입니다.',
  scenes
};
const pages=Object.fromEntries(Object.entries(effects).map(([name,{beside,kinds,title,earlier,second}])=>[name,{...page,use:(beside
  ?'네 판에 똑같이 든 그림은 확정 연기 ‘맴도는 잔연’입니다. 재료별 파일에서는 전류와 연기를 따로 바꾸고 따로 되돌립니다. '
  :'')+choosing({kinds,edition:second.edition},'전류 줄기')+' 첫 검토판 ‘'+earlier.title+'’와 새 후보 ‘'+title+'’는 확정하지 않아 그림 버전 목록에 나오지 않습니다. 이 둘은 아래 파일로만 엽니다. 함께 쓰는 완성 효과는 만들지 않았습니다.'}]));
const counted=(drawing,f,original,effect,earlier)=>{
  const differ=key=>f[key].reduce((n,v,i)=>n+(v!==original[key][i]),0),before=earlier(),same=before?kept(f,before):null,all=lightOf(original);
  const data={cells:area(f,40),color:differ('color'),light:differ('light'),kept:same===null?'':same.toFixed(1),strayed:strayed(f).toFixed(1),amount:all?(100*lightOf(f)/all).toFixed(1):'',shine:shine(f).toFixed(0)};
  const said=[data.cells+'칸','밝기 '+data.shine,...same===null?[]:['앞 장과 겹침 '+Math.round(same)+'%'],'줄기에서 먼 빛 '+Math.round(data.strayed)+'%'];
  if(f!==original&&data.color+data.light)said.push('원본과 다른 칸 '+data.color+'개',...all?['빛의 양 '+Math.round(data.amount)+'%']:[]);
  return {data,text:data.cells<8?faint(f):said.join(' · ')};
};
const extra=name=>[...['second','first'].flatMap(form=>[['whole',form,'전체 · '+called[form]],['smoke',form,'번개 · '+called[form]]]),...effects[name].beside?Object.entries(pairs).map(([form,label])=>['pair',form,'재료별 · '+label]):[]];
document.querySelector('#second').textContent=effects.charge.second.title;
document.querySelector('#window').textContent='이 그림은 보기 좋게 자른 창입니다. 줄기와 빛이 닿는 자리는 모두 들어옵니다. 내보내는 시트의 칸 크기와 기준점은 편집기가 따로 정하고, 이 창과 다릅니다.';
smokePage({effects,pages,views,drawing:boltDrawing,work:boltDocument,save:saveBolt,centred:true,noun:'번개',counted,extra,versions:forms,called});
