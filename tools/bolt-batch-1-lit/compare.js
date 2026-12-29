// The comparison of the second drawing of the first bundle of lightning: the original, the
// first drawing and this one, on the same seed and frame. The page itself is the one of the
// smoke bundles.
import {smokePage} from '../impact-smoke/page.js';
import {area,boltDrawing,effects,forms,kept,lightOf,pairs,strayed} from './drawings.js';
import {boltDocument,saveBolt} from './review.js';
import {choosing,faint} from '../impact-smoke/words.js';
import {views} from './views.js';

// The same rows for every effect. A scene is a seed, a frame, what else the link holds, and
// what there is to see.
const scenes=(main,frames,fixed,more,weak)=>[
  ['대표 장면',frames.map(n=>[main,n])],
  ['첫 검토판이 약했던 장면',fixed.map(([seed,n])=>[seed,n])],
  ['추가 시드',[17,53].flatMap(seed=>more.map(n=>[seed,n]))],
  ['빛 끔과 가까이',[[main,frames[0],'&light=0'],[main,frames[0],'&zoom=4'],[53,more[0],'&light=0']]],
  ['1배속 재생',[[main,0,'&play=1'],[17,0,'&play=1'],[53,0,'&light=0&play=1']]],
  ['약한 장면',weak.map(([seed,n,seen])=>[seed,n,'',seen])]
];
const zap={
  about:'가운데는 첫 검토판, 오른쪽은 보완판입니다. 첫 검토판은 새 줄기를 그리면서 빛은 원본의 길에 두어, 꺼질 때 빛이 따로 남고 그 자리의 곁전류가 고리처럼 돌았습니다. 보완판은 닿은 뒤의 빛을 새 줄기에 옮겨 놓고 곁전류를 없앴습니다. 2번부터 9번까지 달라집니다. 날아드는 0번과 1번, 바닥에 번지는 자국, 잔전류, 불티와 연기는 원본과 같습니다.',
  whole:'타격점의 섬광과 바닥의 빛은 다른 재료이고 원본과 같습니다. 옮긴 빛은 줄기의 빛뿐입니다.',
  scenes:scenes(3,[3,2,8,9],[[21,8],[5,9]],[4,6],[[29,4,'가지가 줄기에 되돌아와 작은 고리가 하나 남음'],[53,5,'가지가 없어 줄기 하나로만 버팀'],[1,3,'길이 곧아 원본보다 얌전함'],[3,2,'처음 치는 장은 셋이 거의 같음']])
};
const coil={
  about:'가운데는 첫 검토판, 오른쪽은 보완판입니다. 고리에서 땅으로 내리치는 두 번의 방전만 다릅니다. 보완판은 그 방전의 빛을 새 줄기에 옮겨 놓고, 나란히 돌던 곁전류를 없앴습니다. 14번부터 19번, 47번부터 52번까지입니다. 고리에서 허공으로 뻗는 다른 방전과 그 빛, 코일, 떨어진 자리의 섬광과 불티, 그을음과 연기는 원본과 같습니다. 72장마다 이음매 없이 돕니다.',
  whole:'이 재료에는 고리에서 허공으로 뻗는 방전도 들어 있습니다. 그 칸과 빛은 모두 원본과 같고, 코일에 가려지는 순서도 같습니다.',
  scenes:scenes(4,[16,14,19,49],[[37,19],[5,16]],[15,18],[[17,18,'가지가 짧아 원본보다 가지가 적음'],[53,14,'처음 치는 장은 셋이 거의 같음'],[4,71,'방전이 없는 장은 모두 원본']])
};
const charge={
  about:'가운데는 첫 검토판, 오른쪽은 보완판입니다. 터질 때 사방으로 뻗는 여덟 줄기만 다릅니다. 보완판은 줄기의 빛을 새 줄기에 옮겨 놓고 곁전류를 없앴으며, 꺼질 때도 푸른 심을 남겼습니다. 줄기마다 친 때부터 여섯 장이고 48번이나 49번부터 달라집니다. 충전, 손끝과 원반, 잔전류, 고리, 불티와 연기는 원본과 같습니다.',
  whole:'이 효과는 완성 효과가 따로 없어, 편집기에서 열세 층을 쌓은 그림으로 견줍니다. 시간은 원본의 81장 그대로입니다.',
  scenes:scenes(4,[52,49,54,55],[[8,55],[11,53]],[50,53],[[4,50,'가까운 줄기들의 빛이 겹쳐 희게 뭉침'],[53,51,'이웃한 두 줄기가 서로 엇갈림'],[4,49,'처음 터지는 장은 셋이 거의 같음']])
};
const thunder={
  about:'가운데는 첫 검토판, 오른쪽은 보완판입니다. 손뼉에서 터진 여덟 줄기만 다릅니다. 보완판은 줄기의 빛을 새 줄기에 옮겨 놓고 곁전류를 없앴으며, 꺼질 때도 푸른 심을 남겼습니다. 줄기마다 친 때부터 여섯 장입니다. 섬광, 바닥 고리, 떨어진 자리의 빛, 파편, 잔전류와 먼지는 원본과 같습니다. 연기도 원본입니다. 확정하지 않은 연기는 넣지 않았습니다.',
  whole:'이 효과는 완성 효과가 따로 없어, 편집기에서 열다섯 층을 쌓은 그림으로 견줍니다. 시간은 원본의 57장 그대로입니다. 재료 목록에서 이 층만 ‘활성’으로 보면 원본도 4번부터 10번까지만 나옵니다. 11번에 남은 줄기는 이 화면과 받은 파일에서 보입니다.',
  scenes:scenes(6,[7,4,10,11],[[23,11],[6,6]],[6,8],[[5,7,'이웃한 두 줄기가 엇갈려 고리처럼 보임'],[6,5,'줄기의 빛이 겹쳐 희게 뭉침'],[6,4,'처음 치는 장은 셋이 거의 같음']])
};
const spark={
  about:'가운데는 첫 검토판, 오른쪽은 보완판입니다. 두 막대를 타고 오르는 전류만 다릅니다. 보완판은 전류의 빛을 새 줄기에 옮겨 놓고 곁전류를 없앴으며, 네 장을 한 마디로 켜졌다 식습니다. 희게 보이는 장의 수는 시드와 높이에 따라 다르고, 두 장씩으로 정해져 있지 않습니다. 0번부터 42번까지이고, 43번에 끊어진 뒤의 잔전류, 막대의 열과 불티, 연기는 원본과 같습니다. 60장마다 이음매 없이 돕니다.',
  whole:'막대에 붙은 두 점과 그 빛은 다른 재료이고 원본과 같습니다. 전류의 두 끝은 원본과 같은 높이에서 막대에 붙습니다.',
  scenes:scenes(2,[36,38,42,40],[[17,42],[1,40]],[30,33],[[53,30,'새로 치는 장이라 원본과 거의 같음'],[17,40,'가운데 봉우리가 뾰족한 채 이어짐'],[2,5,'두 번째 장부터 벌써 푸르게 식음'],[2,12,'아래쪽은 짧고 빛이 세어 차이가 작음']])
};
const pages=Object.fromEntries(Object.entries({zap,coil,charge,thunder,spark}).flatMap(([key,page])=>Object.keys(effects).filter(name=>name.split('-')[0]===key).map(name=>{
  const {earlier,beside,whole}=effects[name];
  // The names of the editor's own lists. The first drawing is in none.
  const listed=choosing(effects[name],'전류 줄기')+' 첫 검토판 ‘'+earlier.title+'’은 확정하지 않아 목록에 없습니다.';
  return [name,{...page,use:beside
    ?'왼쪽은 원본 번개, 가운데는 첫 검토판, 오른쪽은 보완판입니다. 셋에 똑같이 든 그림은 '+beside.map(o=>o.called).join(', ')+'입니다. '+(whole?'완성 효과에는 그림 버전이 하나만 들어가므로 함께 쓰는 버전이 따로 있습니다. ':'재료마다 버전을 따로 가지므로 함께 쓰는 버전은 없습니다. ')+'재료별 파일에서는 전류와 연기를 따로 바꿉니다. '+listed
    :listed}];
})));
const counted=(drawing,f,original,effect,earlier)=>{
  const differ=key=>f[key].reduce((n,v,i)=>n+(v!==original[key][i]),0),before=earlier(),same=before?kept(f,before):null,all=lightOf(original);
  const data={cells:area(f,40),color:differ('color'),light:differ('light'),kept:same===null?'':same.toFixed(1),strayed:strayed(f).toFixed(1),amount:all?(100*lightOf(f)/all).toFixed(1):''};
  const said=[data.cells+'칸',...same===null?[]:['앞 장과 겹침 '+Math.round(same)+'%'],'줄기에서 먼 빛 '+Math.round(data.strayed)+'%'];
  if(f!==original&&data.color+data.light)said.push('원본과 다른 칸 '+data.color+'개',...all?['빛의 양 '+Math.round(data.amount)+'%']:[]);
  return {data,text:data.cells<8?faint(f):said.join(' · ')};
};
const extra=name=>[['whole','first','전체 · 첫 검토판'],['smoke','first','번개 · 첫 검토판'],...effects[name].beside?Object.entries(pairs).map(([form,label])=>['pair',form,'재료별 · '+label]):[]];
smokePage({effects,pages,views,drawing:boltDrawing,work:boltDocument,save:saveBolt,centred:true,noun:'번개',counted,extra,versions:forms,called:{first:'첫 검토판',candidate:'보완판'}});
