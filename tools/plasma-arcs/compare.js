// The comparison of the arcs of a plasma explosion: the original, the first drawing and the
// one in which they part, on the same seed and frame, in the clock of the original. The page
// itself is the one of the smoke bundles.
import {choosing,faint} from '../impact-smoke/words.js';
import {smokePage} from '../impact-smoke/page.js';
import {area,boltDrawing,called,effects,forms,kept,lightOf,rings,shine,strayed} from './drawings.js';
import {boltDocument,saveBolt} from './review.js';
import {views} from './views.js';

const {earlier}=effects.plasma;
const page={
  about:'왼쪽부터 원본, 첫 검토판, 선택판입니다. 심에서 뻗는 방전과 껍질을 타는 짧은 전류, 그 빛의 자리만 다릅니다. 첫 검토판은 한 번 친 길을 두세 박자 지키는데, 두 줄기가 엇갈리면 큰 고리도 그동안 남았습니다. 선택판은 치기 전에 자리를 나눕니다. 가까운 줄기는 서로 조금씩 비켜서고, 곁가지는 빈 쪽으로 뻗고, 껍질의 전류는 한 줄기에만 닿습니다. 1초에 열여덟 번 치는 박자, 희게 켜지고 푸르게 식는 순서, 끝에서 심으로 물러나는 모습은 첫 검토판과 같습니다. 0번부터 22번까지입니다.',
  whole:'아래 줄은 세 판 모두 완성 효과 그대로입니다. 시간은 원본의 51장이고 30분의 1초에 한 장입니다. 핵, 껍질, 고리, 불티와 핵의 빛은 다른 재료이고 원본과 같습니다.',
  // The names of the editor's own lists. The first drawing is in none.
  use:choosing(effects.plasma,'방전')+' 첫 검토판 ‘'+earlier.title+'’은 확정하지 않아 목록에 없고, 아래 파일로만 엽니다.',
  // A scene is a seed, a frame, what else the link holds, and what there is to see.
  scenes:[
    ['고리가 컸던 장면',[[35,0,'','원본 761칸'],[35,1,'','원본 759칸'],[35,3],[35,4,'','첫 검토판 740칸'],[4,8,'','첫 검토판 414칸']]],
    ['끝의 수축',[[7,18],[7,20],[7,22],[12,18],[12,20],[12,22]]],
    ['빛이 떨어져 있던 장면',[[1322,19],[99,3],[99,22]]],
    ['추가 시드',[[17,2],[17,6],[53,4],[53,9]]],
    ['빛 끔과 가까이',[[35,4,'&light=0'],[35,4,'&zoom=4'],[4,8,'&light=0&zoom=4']]],
    ['1배속 재생',[[35,0,'&play=1'],[4,0,'&play=1'],[7,0,'&play=1'],[12,0,'&play=1'],[17,0,'&light=0&play=1']]],
    ['약한 장면',[[18,4,'','곁의 짧은 전류 둘 사이에 작은 고리가 남음'],[194,8,'','껍질의 전류가 한 줄기에 두 번 닿아 작은 고리가 남음'],[44,5,'','곁가지와 껍질의 전류가 가까워 이어진 듯 보일 수 있음'],[1,22,'','마지막 실이 원본보다 어두움'],[12,22,'','마지막 장은 길이가 짧아 빛이 원본보다 적음']]]
  ]
};
const counted=(drawing,f,original,effect,before)=>{
  const differ=key=>f[key].reduce((n,v,i)=>n+(v!==original[key][i]),0),last=before(),same=last?kept(f,last):null,all=lightOf(original),closed=rings(f);
  const data={cells:area(f,40),color:differ('color'),light:differ('light'),kept:same===null?'':same.toFixed(1),strayed:strayed(f).toFixed(1),amount:all?(100*lightOf(f)/all).toFixed(1):'',shine:shine(f).toFixed(0),ring:closed.reduce((n,v)=>n+v,0),widest:closed[0]??0};
  const said=['고리가 가둔 칸 '+data.ring+(closed.length>1?' · 가장 큰 것 '+data.widest:''),data.cells+'칸','밝기 '+data.shine,...same===null?[]:['앞 장과 겹침 '+Math.round(same)+'%'],'전류에서 먼 빛 '+Math.round(data.strayed)+'%'];
  if(f!==original&&data.color+data.light)said.push('원본과 다른 칸 '+data.color+'개',...all?['빛의 양 '+Math.round(data.amount)+'%']:[]);
  return {data,text:data.cells<4?faint(f):said.join(' · ')};
};
const extra=()=>[['whole','first','전체 · '+called.first],['smoke','first','방전 · '+called.first]];
smokePage({effects,pages:{plasma:page},views,drawing:boltDrawing,work:boltDocument,save:saveBolt,centred:true,noun:'방전',counted,extra,versions:forms,called});
