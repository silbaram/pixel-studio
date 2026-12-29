// The comparison of the first bundle of lightning: what there is to see of each effect. The
// page itself is the one of the smoke bundles.
import {smokePage} from '../impact-smoke/page.js';
import {area,boltDrawing,effects,kept,pairs,strayed} from './drawings.js';
import {boltDocument,saveBolt} from './review.js';
import {faint} from '../impact-smoke/words.js';
import {views} from './views.js';

// The same rows for every effect. A scene is a seed, a frame, what else the link holds, and
// what there is to see.
const scenes=(main,frames,more,weak)=>[
  ['대표 장면',frames.map(n=>[main,n])],
  ['추가 시드',[5,17,53].flatMap(seed=>more.map(n=>[seed,n]))],
  ['빛 끔과 가까이',[[main,frames[0],'&light=0'],[main,frames[0],'&zoom=4'],[53,more[0],'&light=0']]],
  ['1배속 재생',[[main,0,'&play=1'],[17,0,'&play=1'],[53,0,'&light=0&play=1']]],
  ['약한 장면',weak.map(([seed,n,seen])=>[seed,n,'',seen])]
];
const zap={
  about:'타격점에 닿은 뒤의 전류만 다릅니다. 매 장 새 길로 튀던 줄기가 처음 닿은 길을 지키며 희게 켜지고, 푸르게 식고, 같은 길에서 다시 켜집니다. 원래 빛이 비켜 간 자리에는 가는 곁전류가 흐릅니다. 2번부터 달라집니다. 날아드는 0번과 1번, 바닥에 번지는 자국, 타격점의 잔전류, 불티, 연기와 빛은 원본과 같습니다.',
  whole:'날아드는 머리의 흰 원과 빛은 다른 재료입니다. 0번과 1번은 전류도 원본 그대로라 머리와 어긋나지 않습니다.',
  scenes:scenes(3,[4,2,3,6],[2,5],[[5,9,'식는 줄기 아래에 옅은 빛이 따로 남음'],[21,8,'줄기와 빛이 가장 멀리 벌어짐'],[53,5,'곁전류가 위로 크게 돎']])
};
const coil={
  about:'고리에서 땅으로 내리치는 두 번의 방전만 다릅니다. 여섯 장 동안 고리와 땅에 붙은 채 같은 굽이를 지키며 희게 켜졌다 푸르게 식기를 되풀이합니다. 14번부터 19번, 47번부터 52번까지입니다. 고리에서 허공으로 뻗는 다른 방전, 코일과 고리, 떨어진 자리의 섬광과 불티, 그을음, 연기와 빛은 원본과 같습니다. 72장마다 이음매 없이 돕니다.',
  whole:'이 재료에는 고리에서 허공으로 뻗는 방전도 들어 있습니다. 그 칸은 모두 원본과 같고, 코일에 가려지는 순서도 같습니다.',
  scenes:scenes(4,[16,14,17,47],[15,49],[[17,19,'식는 줄기 옆에 옅은 빛이 남음'],[53,16,'줄기와 곁전류가 나란히 보임'],[37,19,'줄기와 빛이 가장 멀리 벌어짐']])
};
const charge={
  about:'모은 힘이 터질 때 사방으로 뻗는 여덟 줄기만 다릅니다. 줄기마다 자기가 친 때부터 여섯 장 동안 처음 뻗은 길을 지키고, 끝에서부터 푸르게 식습니다. 두 장마다 통째로 바뀌던 길이 이어집니다. 치는 때는 줄기마다 다르며 48번이나 49번부터 달라집니다. 충전, 손끝과 원반, 잔전류, 고리, 불티, 연기와 빛은 원본과 같습니다.',
  whole:'이 효과는 완성 효과가 따로 없어, 편집기에서 열세 층을 쌓은 그림으로 견줍니다.',
  scenes:scenes(4,[52,49,51,54],[50,53],[[4,55,'마지막 두 줄기 옆에 옅은 빛이 남음'],[8,55,'줄기와 빛이 가장 멀리 벌어짐'],[53,53,'위쪽 두 줄기 사이가 빛으로 메워짐']])
};
const thunder={
  about:'손뼉에서 터진 여덟 줄기만 다릅니다. 줄기마다 자기가 친 때부터 여섯 장 동안 처음 친 길을 지키며 푸르게 식고, 같은 길에서 다시 켜집니다. 허공으로 뻗은 줄기는 끝에서부터 식습니다. 섬광, 바닥 고리, 떨어진 자리의 빛, 파편, 잔전류, 먼지와 빛은 원본과 같습니다. 연기도 원본입니다. 검토 중인 연기는 이 비교에 넣지 않았습니다.',
  whole:'이 효과는 완성 효과가 따로 없어, 편집기에서 열다섯 층을 쌓은 그림으로 견줍니다.',
  scenes:scenes(6,[7,4,6,9],[6,8],[[6,10,'왼쪽 줄기 옆에 옅은 빛이 남음'],[23,11,'줄기와 빛이 가장 멀리 벌어짐'],[53,8,'오른쪽 두 줄기가 겹쳐 굵어 보임']])
};
const spark={
  about:'두 막대를 타고 오르는 전류만 다릅니다. 매 장 새 모양으로 바뀌던 줄기가 다섯 장에서 열한 장 동안 같은 굽이를 지키며 막대를 따라 벌어지고 휘다가 새로 칩니다. 새로 칠 때 희게 켜지고 점점 푸르게 식습니다. 0번부터 42번까지이고, 43번에 끊어진 뒤의 잔전류, 막대의 열, 불티, 연기와 빛은 원본과 같습니다. 60장마다 이음매 없이 돕니다.',
  whole:'막대에 붙은 두 점과 그 빛은 다른 재료이고 원본과 같습니다. 전류의 두 끝은 원본과 같은 높이에서 막대에 붙습니다.',
  scenes:scenes(2,[36,24,38,42],[30,40],[[17,42,'마지막 장에서 곁전류가 줄기 바깥으로 넓게 돎'],[53,35,'곁전류가 줄기와 겹쳐 두꺼워 보임'],[2,6,'아래쪽은 짧고 빛이 세어 차이가 작음']])
};
const pages=Object.fromEntries(Object.entries({zap,coil,charge,thunder,spark}).flatMap(([key,page])=>Object.keys(effects).filter(name=>name.split('-')[0]===key).map(name=>{
  const {title,beside,whole}=effects[name];
  return [name,{...page,use:beside
    ?'왼쪽은 원본 번개, 오른쪽은 새 번개입니다. 양쪽에 똑같이 든 그림은 '+beside.map(o=>o.called).join(', ')+'입니다. '+(whole?'완성 효과에는 그림 버전이 하나만 들어가므로 함께 쓰는 버전이 따로 있습니다. ':'재료마다 버전을 따로 가지므로 함께 쓰는 버전은 없습니다. ')+'재료별 파일에서는 전류와 연기를 따로 바꿉니다.'
    :'‘'+title+'’은 검토 중이라 그림 버전 목록에 나오지 않습니다. 아래 파일로 시험합니다. 바뀌는 재료는 전류 줄기 하나입니다.'}];
})));
const counted=(drawing,f,original,effect,earlier)=>{
  const differ=key=>f[key].reduce((n,v,i)=>n+(v!==original[key][i]),0),before=earlier(),same=before?kept(f,before):null;
  const data={cells:area(f,40),color:differ('color'),light:differ('light'),kept:same===null?'':same.toFixed(1),strayed:strayed(f).toFixed(1)};
  const said=[data.cells+'칸',...same===null?[]:['앞 장과 겹침 '+Math.round(same)+'%'],'줄기에서 먼 빛 '+Math.round(data.strayed)+'%'];
  if(f!==original&&data.color+data.light)said.push('원본과 다른 칸 '+data.color+'개 · 빛이 다른 칸 '+data.light+'개');
  return {data,text:data.cells<8?faint(f):said.join(' · ')};
};
const extra=name=>effects[name].beside?Object.entries(pairs).map(([form,label])=>['pair',form,'재료별 · '+label]):[];
smokePage({effects,pages,views,drawing:boltDrawing,work:boltDocument,save:saveBolt,centred:true,noun:'번개',counted,extra});
