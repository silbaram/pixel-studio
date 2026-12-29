// The comparison of the splinters of the ice spikes and of the snow of the blizzard: the original,
// the first drawing and the confirmed one, which mends what the review of the first found, on the
// same seed and frame, in the clock of the original. The page itself is the one of the smoke bundles.
import {smokePage} from '../impact-smoke/page.js';
import {choosing,faint} from '../impact-smoke/words.js';
import {called,counts,effects,forms,iceDrawing,outside} from './drawings.js';
import {iceDocument,saveIce} from './review.js';
import {views} from './views.js';

const pages={
  spikes:{
    about:'왼쪽부터 원본, 1차, 보완판입니다. 보완판이 확정된 선택판입니다. 가시에서 떨어지는 작은 부스러기만 다릅니다. 1차는 바닥에 누운 부스러기의 짙은 면이 한 줄로 이어져 푸른 점선처럼 보였고, 그림 영역 오른쪽 끝에서는 원본보다 더 잘렸습니다. 보완판은 바닥에서 높낮이가 다른 조각으로 섞여 쌓이고, 그늘을 바닥 줄에 깔지 않습니다. 그림 영역에 걸친 부스러기는 안쪽에 다 그리고, 완전히 나간 것은 그리지 않습니다. 가시, 큰 조각, 자라고 깨지는 때, 부스러기의 수와 길과 수명, 빛은 원본과 같습니다.',
    whole:'아래 줄은 세 판 모두 완성 효과 그대로입니다. 90장이고 30분의 1초에 한 장입니다. 그림 영역은 264×112칸이고 이 화면의 오른쪽 끝이 그 끝입니다. ‘그림 밖으로 잘린 칸’은 같은 재료를 사방으로 80칸 넓은 곳에 그려 센 값이라, 화면과 시트에서는 볼 수 없는 칸입니다. 편집기의 재료 하나는 원본의 화풍 보정을 켠 상태가 기본이라, 위 줄의 원본에는 그 보정이 들어 있습니다.',
    scenes:[
      ['오른쪽 끝의 잘림',[[11,31,'','원본 2칸, 1차 3칸'],[11,32,'','원본 1칸, 1차 3칸'],[11,35,'','원본 0칸, 1차 3칸'],[11,36],[11,40],[8069,27,'','원본과 1차 1칸'],[947,32]]],
      ['바닥의 푸른 점선',[[3,58],[3,61],[3,62],[3,66],[947,59],[8069,61],[53,60]]],
      ['예고, 파쇄와 운동',[[3,32],[3,41],[3,42],[3,43],[3,45],[3,48],[17,43]]],
      ['추가 시드',[[5,43],[5,61],[17,48],[17,60],[53,45],[1,61]]],
      ['빛 끔과 가까이',[[3,61,'&light=0'],[3,61,'&zoom=4'],[3,48,'&zoom=4'],[11,32,'&light=0']]],
      ['1배속 재생',[[3,0,'&play=1'],[11,0,'&play=1'],[947,0,'&play=1'],[17,0,'&light=0&play=1']]],
      ['약한 장면',[[3,48,'','어두운 배경에서 바닥 띠가 원본보다 푸르고 두꺼움'],[17,59,'','밝은 배경에서 원본과 1차보다 조금 덜 읽힘'],[5,3,'','첫 부스러기는 1차와 같아 밝은 배경에서 묻힘'],[3,88,'','마지막 한 칸이 원본보다 먼저 사라짐']]]
    ]
  },
  blizzard:{
    about:'왼쪽부터 원본, 1차, 보완판입니다. 보완판이 확정된 선택판입니다. 눈보라의 발치와 입구에서 도는 눈만 다릅니다. 1차는 단단한 눈덩이라 어두운 배경에서 돌처럼 희게 뭉쳤습니다. 보완판은 바람을 따라 휘는 얇은 띠이고, 위는 옅게 희고 아래는 푸르며 뒤가 비칩니다. 띠 끝에서 알갱이가 떨어지고, 단단한 눈은 몇 칸짜리로만 남습니다. 나오는 때와 도는 길, 앞뒤 순서, 소용돌이의 띠, 눈송이와 빛은 원본과 같습니다.',
    whole:'아래 줄은 세 판 모두 완성 효과 그대로입니다. 60장마다 이음매 없이 돕니다. 1차의 ‘원본 면적의 15%’는 화면 표본의 통과선이었습니다. 여기서는 칸 수만 보지 않고, 겹쳐서 비치는 양, 희고 단단한 칸과 그중 가장 큰 덩이, 읽히는 칸을 함께 셉니다.',
    scenes:[
      ['지적된 장면',[[53,9],[17,24],[17,31],[17,59],[17,0]]],
      ['칸이 적었던 시드',[[8069,43],[8069,44],[8069,45],[8069,54],[44,14],[44,23],[11,52]]],
      ['추가 시드',[[17,15],[17,41],[53,24],[3,24],[5,26],[1,28]]],
      ['빛 끔과 가까이',[[53,9,'&light=0'],[53,9,'&zoom=4'],[17,24,'&zoom=4'],[8069,44,'&light=0&zoom=4']]],
      ['1배속 재생',[[17,0,'&play=1'],[53,0,'&play=1'],[8069,0,'&play=1'],[3,0,'&light=0&play=1']]],
      ['이음매',[...[57,58,59,0,1,2].map(n=>[17,n]),[53,59],[53,0],[8069,59],[8069,0]]],
      ['약한 장면',[[44,16,'','밝은 배경에서 읽히는 칸이 1차보다 적음'],[8069,54,'','원본에 견준 칸이 가장 적음'],[53,20,'','밝은 배경에서 띠의 흰 윗부분이 묻힘'],[5,4,'','눈이 겹치는 자리는 어두운 배경에서 원본보다 밝음']]]
    ]
  }
};
// How to come to it, with the names of the editor's own lists. The first drawing is in none.
for(const [name,page] of Object.entries(pages)){
  const {noun,earlier}=effects[name],about=word=>word+'’'+((word.charCodeAt(word.length-1)-0xac00)%28?'은':'는');
  page.use=choosing(effects[name],noun)+' 1차 ‘'+about(earlier.title)+' 확정하지 않아 목록에 없고, 아래 파일로만 엽니다.'+(name==='spikes'?' 이 재료의 보정 강도는 원본 그림에만 적용됩니다. 1차나 보완판을 쓰는 동안 그 버튼은 꺼져 있고, 저장된 값은 남아 원본으로 되돌리면 다시 적용됩니다.':'');
}
// What lies beyond the picture is counted once, when a still first asks for it.
function drawing(name,kind,seed,form){
  let all;
  return {...iceDrawing(name,kind,seed,form),lost:n=>(all??=outside(name,seed,form))[n].length};
}
const counted=({lost},f,original,effect,before,frame)=>{
  const {cells,mass,white,lump,dark,bright}=counts(f),differ=key=>f[key].reduce((n,v,i)=>n+(v!==original[key][i]),0),mist=effect===effects.blizzard;
  const data={cells,mass:mass.toFixed(1),white,lump,dark,bright,color:differ('color'),light:differ('light'),...mist?{}:{lost:lost(frame)}};
  const said=[cells+'칸',...mist?['비치는 만큼 덜어 '+Math.round(mass)+'칸의 양']:[],'희고 단단한 칸 '+white+(white?', 가장 큰 덩이 '+lump:''),'읽히는 칸 어두운 배경 '+dark+', 밝은 배경 '+bright,...mist?[]:['그림 밖으로 잘린 칸 '+data.lost]];
  return {data,text:cells?said.join(' · '):faint(f)+(data.lost?' 그림 밖으로 잘린 칸 '+data.lost:'')};
};
const extra=name=>[['whole','first','전체 · 1차'],['smoke','first',effects[name].noun+' · 1차']];
smokePage({effects,pages,views,drawing,work:iceDocument,save:saveIce,centred:true,noun:'얼음',counted,extra,versions:forms,called});
