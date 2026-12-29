// The comparison of the second bundle of lightning: the small currents that run on beside a
// large bolt. Two pictures on the same seed and frame, in the clock of the original. The page
// itself is the one of the smoke bundles.
import {smokePage} from '../impact-smoke/page.js';
import {area,boltDrawing,effects,kept,lightOf,pairs,shine,strayed} from './drawings.js';
import {boltDocument,saveBolt} from './review.js';
import {choosing,faint} from '../impact-smoke/words.js';
import {views} from './views.js';

// The same rows for every effect. A scene is a seed, a frame, what else the link holds, and
// what there is to see.
const scenes=(main,named,more,close,weak)=>[
  ['대표 장면',named.map(n=>[main,n])],
  ['추가 시드',[5,17,53].filter(seed=>seed!==main).flatMap(seed=>more.map(n=>[seed,n]))],
  ['빛 끔과 가까이',[[main,close,'&light=0'],[main,close,'&zoom=4'],[53,more[0],'&light=0']]],
  ['1배속 재생',[[main,0,'&play=1'],[17,0,'&play=1'],[53,0,'&light=0&play=1']]],
  ['약한 장면',weak.map(([seed,n,seen])=>[seed,n,'',seen])]
];
const charge={
  about:'손끝을 감는 잔전류만 다릅니다. 모으는 동안 핵으로 빨려 드는 전류와 구의 겉을 타는 전류, 방전 뒤 손에 남는 전류입니다. 원본은 매 장 다른 길을 새로 그려 한 장만 번쩍였습니다. 새 그림은 물린 자리와 굽이를 세 장이나 네 장 지키며 희게 켜졌다가 푸르게 식습니다. 시드에 따라 10번 무렵부터 48번까지, 그리고 53번부터 63번까지입니다. 원본에 전류가 없는 장은 새 그림에도 없습니다. 50번이 그렇습니다. 전류의 빛은 개수, 순서, 색, 세기와 반경이 원본과 같고 놓인 자리만 새 전류를 따라갑니다.',
  whole:'이 효과는 완성 효과가 따로 없어, 편집기에서 열세 층을 쌓은 그림으로 견줍니다. 시간은 원본의 81장 그대로이고 30분의 1초에 한 장입니다. 줄기, 구, 고리, 불티와 연기는 양쪽이 같습니다.',
  scenes:scenes(4,[41,43,46,50,58],[38,43,46],43,[[17,56,'손에 남은 전류가 원본보다 짧음'],[10,45,'두 전류가 겹쳐 고리로 보임'],[4,62,'마지막 장은 옅은 실 한 가닥']])
};
const thunder={
  about:'시전자 둘레에 남는 잔전류만 다릅니다. 원본은 매 장 다른 곳에서 새로 튀었습니다. 새 그림은 물린 자리에서 세 장부터 다섯 장 동안 희게 켜졌다 푸르게 식습니다. 10번부터 30번까지입니다. 원본이 비워 둔 장은 새 그림도 비웁니다. 시드 6의 13번이 그렇습니다. 비었다가 같은 전류로 돌아오면 그 자리에서 다시 켜집니다. 원본의 자리를 따르므로 바닥 선 위가 아니라 몸 둘레의 높이에 있습니다.',
  whole:'이 효과는 완성 효과가 따로 없어, 편집기에서 열다섯 층을 쌓은 그림으로 견줍니다. 시간은 원본의 57장 그대로입니다. 연기는 원본입니다. 확정하지 않은 연기는 넣지 않았습니다. 재료 하나만 ‘활성’으로 재생하면 원본도 끝의 장이 빠집니다. 줄기는 11번이, 잔전류는 시드 23처럼 30번까지 가는 시드의 30번이 그렇습니다. 이 화면과 받은 파일은 원본 시간축이라 두 장이 모두 보입니다.',
  scenes:scenes(6,[11,13,14,19],[11,15,16],15,[[14,14,'눕는 짧은 전류라 원본보다 작음'],[23,24,'식는 끝이 원본보다 어두움'],[30,27,'원본이 거의 사라진 장에 조금 더 남음']])
};
const pulse={
  about:'전자기 파동의 전류만 다릅니다. 터지기 전 알갱이의 전류, 가운데 별, 돔 껍질과 무너질 때의 전류입니다. 별은 12번에 친 가지를 지키며 가운데로 물러나고 끝에서부터 식습니다. 굽이가 크고 각져 가지가 하나씩 읽힙니다. 껍질의 전류는 원본도 길을 지켰으므로 길은 그대로 두고, 굽이를 펴고 흰 심이 식는 순서만 넣었습니다. 0번부터 50번까지입니다. 돔, 고리, 주사선, 불티와 연기는 원본과 같습니다.',
  whole:'왼쪽과 오른쪽은 완성 효과 그대로입니다. 섬광과 돔의 빛은 다른 재료이고 원본과 같습니다.',
  scenes:scenes(33,[12,13,16,19,48],[13,15,48],15,[[22,13,'별의 빛이 한데 모여 원본보다 조금 덜 퍼짐'],[12,48,'무너지는 전류가 서로 엇갈려 고리로 보임'],[33,30,'한 가닥만 남는 장은 차이가 작음']])
};
const plasma={
  about:'플라스마 폭발의 방전만 다릅니다. 원본은 1초에 열여덟 번 길을 통째로 바꿨습니다. 새 그림은 그 박자를 지키면서 같은 길을 두세 번 다시 켭니다. 박자에 희게 켜지고 사이에 푸르게 식으며, 핵이 줄면 끝에서부터 핵으로 물러납니다. 껍질 위의 짧은 방전은 껍질과 함께 커지고 함께 사라집니다. 0번부터 22번까지입니다. 핵, 껍질, 고리와 불티는 원본과 같습니다. 빛은 원본의 구간을 같은 개수와 순서로 새 길에 놓습니다.',
  whole:'왼쪽과 오른쪽은 완성 효과 그대로입니다. 핵의 빛과 고리는 다른 재료이고 원본과 같습니다.',
  scenes:scenes(7,[2,4,6,8,10],[4,6,9],6,[[35,4,'두 방전이 엇갈려 큰 고리로 보임. 원본의 0번에도 있음'],[4,8,'방전이 이어지는 동안 고리도 이어짐'],[12,22,'마지막 장은 길이가 짧아 빛이 원본보다 적음']])
};
const body={
  about:'감전된 몸의 전류만 다릅니다. 몸 윤곽의 두 곳 사이를 뛰는 전류와 발에서 바닥으로 튀는 전류입니다. 원본은 두 장마다 자리를 바꾸면서도 모양은 매 장 새로 그렸습니다. 새 그림은 두 장 동안 같은 모양으로, 첫 장에 희게 물고 다음 장에 푸르게 식습니다. 양 끝은 원본과 같은 자리에서 몸과 바닥에 붙습니다. 60장마다 이음매 없이 돕니다. 58번과 59번이 한 쌍이고 0번에 새로 칩니다.',
  whole:'이 효과는 몸이 있어야 하므로 완성 효과가 따로 없습니다. 편집기에서 다섯 층을 쌓은 그림으로 견줍니다. 몸의 윤곽과 빛, 불티는 원본과 같습니다.',
  scenes:scenes(5,[0,1,4,58,59],[4,5,23],4,[[22,47,'두 번째 장이 원본보다 뚜렷이 어두움'],[40,7,'이웃한 두 전류가 겹쳐 고리로 보임'],[28,35,'굽이가 줄어 원본보다 가늘고 짧음']])
};
const shared=beside=>'양쪽에 똑같이 든 그림은 '+beside.map(o=>o.called).join('와 ')+'입니다. ';
const pages=Object.fromEntries(Object.entries({charge,thunder,pulse,plasma,body}).flatMap(([key,page])=>Object.keys(effects).filter(name=>name.split('-')[0]===key).map(name=>{
  const {title,beside,whole,confirmed}=effects[name],many=beside&&2**(beside.length+1);
  // The names of the editor's own lists where it is confirmed.
  return [name,{...page,use:((confirmed?choosing(effects[name],'잔전류')+' ':'‘'+title+'’은 검토 중이라 그림 버전 목록에 나오지 않습니다. 아래 파일로 시험합니다. ')+(beside
    ?shared(beside)+(whole?'완성 효과에는 그림 버전이 하나만 들어가므로 함께 쓰는 버전이 따로 있습니다. ':'재료마다 버전을 따로 가지므로 함께 쓰는 버전은 없습니다. ')+'재료별 파일 '+many+'개에서는 재료를 따로 바꾸고 따로 되돌립니다.'
    :confirmed?'':'바뀌는 재료는 전류 하나입니다.')).trim()}];
})));
const counted=(drawing,f,original,effect,earlier)=>{
  const differ=key=>f[key].reduce((n,v,i)=>n+(v!==original[key][i]),0),before=earlier(),same=before?kept(f,before):null,all=lightOf(original);
  const data={cells:area(f,40),color:differ('color'),light:differ('light'),kept:same===null?'':same.toFixed(1),strayed:strayed(f).toFixed(1),amount:all?(100*lightOf(f)/all).toFixed(1):'',shine:shine(f).toFixed(0)};
  const said=[data.cells+'칸','밝기 '+data.shine,...same===null?[]:['앞 장과 겹침 '+Math.round(same)+'%'],'전류에서 먼 빛 '+Math.round(data.strayed)+'%'];
  if(f!==original&&data.color+data.light)said.push('원본과 다른 칸 '+data.color+'개',...all?['빛의 양 '+Math.round(data.amount)+'%']:[]);
  return {data,text:data.cells<4?faint(f):said.join(' · ')};
};
const extra=name=>Object.entries(pairs(name)).map(([form,label])=>['pair',form,'재료별 · '+label]);
smokePage({effects,pages,views,drawing:boltDrawing,work:boltDocument,save:saveBolt,centred:true,noun:'전류',counted,extra});
