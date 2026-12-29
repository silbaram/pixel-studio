// The comparison of the first of the fields of energy: the original, the new drawing and the picture without
// that layer, on the same seed and frame, in the clock of the original. The page itself is the one
// of the smoke bundles.
import {smokePage} from '../impact-smoke/page.js';
import {choosing,faint} from '../impact-smoke/words.js';
import {around,called,counts,effects,forms,energyDrawing,told} from './drawings.js';
import {energyDocument,saveEnergy} from './review.js';
import {views} from './views.js';

// The same rows for every effect. A scene is a seed, a frame, what else the link holds, and
// what there is to see.
const scenes=(name,more,close,weak)=>{
  const {seeds:[main],shown}=effects[name],others=[17,53,5].filter(seed=>seed!==main).slice(0,2);
  return [
    ['대표 장면',shown.map(n=>[main,n])],
    ['추가 시드',others.flatMap(seed=>more.map(n=>[seed,n]))],
    ['빛 끔과 가까이',[[main,close,'&light=0'],[main,close,'&zoom=4'],[main,close,'&light=0&zoom=4'],[others[1],more[0],'&light=0']]],
    ['1배속 재생',[[main,0,'&play=1'],[others[0],0,'&play=1'],[others[1],0,'&light=0&play=1']]],
    ['약한 장면',weak.map(([seed,n,seen])=>[seed,n,'',seen])]
  ];
};
const cut='가운데가 검토판이고, 오른쪽은 완성 효과에서 이 재료만 그리지 않은 그림입니다. ',whole='원본과 검토판의 아래 줄은 완성 효과 그대로입니다. 숫자의 ‘전체 안에서’는 이 아래 줄 그림과 오른쪽의 숨긴 그림을 같은 자리에서 한 칸씩 견주어 셉니다.';
// The same of a drawing that is confirmed.
const chosen=cut.replace('검토판','확정된 선택판'),chosenWhole=whole.replace('검토판','선택판');
// And of one that is confirmed as a complete effect alone.
const half='가운데 아래 줄의 완성 효과가 확정된 선택판이고, 위 줄의 재료 하나는 검토 중입니다. 오른쪽은 완성 효과에서 이 재료만 그리지 않은 그림입니다. ';
const pages={
  fold:{
    about:cut+'안으로 무너지는 어두운 구만 다릅니다. 원본은 한 색 원이 그대로 작아집니다. 어두운 배경에서는 묻히고 밝은 배경에서는 납작한 회색 원이었습니다. 새 그림은 가장자리에서 가운데로 주름이 감겨 들고, 눌릴수록 더 감기고 밝아집니다. 줄어드는 때와 크기, 고리, 빨려드는 티끌, 흰 중심, 터지는 순간과 빛은 원본과 같습니다.',
    whole,scenes:scenes('fold',[6,17],12,[[2,23,'다 눌린 끝. 밝은 배경 336→330으로 조금 줄고, 어두운 배경은 24→71입니다'],[2,26,'어두운 구가 없는 장. 원본의 흰 중심만 남아 두 그림이 같습니다. 24번에는 48에 못 미치는 작은 차이가 남고, 25번부터 같습니다']])
  },
  shell:{
    about:chosen+'타격을 받아 내는 막만 다릅니다. 원본은 한 색 그물이라 둥근 면이 보이지 않고, 맞으면 막의 절반이 희게 덮였습니다. 새 그림은 판마다 명암이 져 둥글게 보입니다. 맞은 자리에서 좁은 앞줄이 번지고 바로 뒤가 어둡게 눌립니다. 사라질 때는 판이 하나씩 안쪽으로 오그라듭니다. 막의 크기, 판이 꺼지는 순서, 튀는 불꽃, 바닥 선과 빛은 원본과 같습니다.',
    whole,scenes:scenes('shell',[4,12],6,[[5,0,'맞는 첫 장. 빛이 덮어 어두운 배경은 862→852로 조금 줄고, 밝은 배경은 89→420입니다'],[12,7,'희고 단단한 칸이 많은 장면 440→333'],[22,25,'다 꺼진 끝 장. 46→51, 22→46으로 몇 칸 차이입니다']])
  },
  disc:{
    about:cut+'날아가는 원반의 몸만 다릅니다. 원본은 날 전체가 밝아서 밝은 배경에서는 제 빛에 묻히고, 멈춘 그림에서 도는 방향이 약했습니다. 새 그림은 날의 앞만 희고 등은 어두우며, 가운데에서 세 갈래 팔이 휘감깁니다. 바깥 날의 수와 도는 방향, 빠르기, 테두리 고리, 전류, 불티, 속도선과 빛은 원본과 같습니다. 안쪽 팔은 원본보다 두 배 빠르게 돌아, 이어서 보면 거꾸로 도는 듯 보일 수 있습니다. 재료 하나의 폭은 24~26칸에서 28~30칸으로 커졌습니다. 이대로 쓸지는 정하지 않았습니다.',
    whole:whole+' 재료 하나를 그림에 맞춰 자른 시트(고정 경로 시트 ZIP)로 내보내면 칸이 26×26에서 30×30으로, 기준점이 13,13에서 15,15로 바뀝니다. 완성 효과의 시트는 크기와 기준점이 원본과 같습니다.',scenes:scenes('disc',[3,9],3,[[14,3,'어두운 배경에서 적게 늘어난 장면 307→390'],[4,13,'밝은 배경에서 적게 늘어난 장면 158→285']])
  },
  veil:{
    about:half+'발판에서 떠오르는 고리만 다르게 그렸습니다. 오른쪽 그림에서는 같은 재료에 든 빛기둥의 옅은 면과 발판 둘레의 점등, 반짝임도 함께 빠집니다. 그래서 ‘전체 안에서’의 수치는 고리만이 아니라 이 재료 전체의 값입니다. 원본은 고른 타원이 폭 한 칸으로 그대로 올라갑니다. 새 그림은 윗단이 밝고 휘었으며 아래로 비스듬한 빛줄기가 늘어지고, 오르면서 약한 곳부터 끊깁니다. 떠오르는 때와 빠르기, 좌우 폭, 발판, 빛기둥, 반짝임과 빛은 원본과 같습니다. 윗단이 휘어 한 줄 더 높이 닿습니다.',
    whole:chosenWhole+' 재료 하나를 그림에 맞춰 자른 시트(고정 경로 시트 ZIP)로 내보내면 칸이 56×82에서 56×83으로, 기준점이 28,78에서 28,79로 바뀝니다. 완성 효과의 시트는 크기와 기준점이 원본과 같습니다.',scenes:scenes('veil',[8,40],8,[[11,18,'적게 늘어난 장면. 재료 전체로 어두운 배경 499→721, 밝은 배경 385→565. 고리만은 352→570, 340→516'],[1,55,'희고 단단한 칸이 85→146으로 늘어난 장면']])
  }
};
const ends=word=>(word.charCodeAt(word.length-1)-0xac00)%28;
// How to come to it: the names of the confirmed ones are those of the editor's own lists, and the
// others are in none. The picture on the right has no file.
for(const [name,page] of Object.entries(pages)){
  const {title,noun,confirmed}=effects[name];
  page.use=(confirmed?choosing(effects[name],noun):'‘'+title+'’'+(ends(title)?'은':'는')+' 검토 중이라 그림 버전 목록에 나오지 않습니다. 아래 파일로 시험합니다. 바뀌는 재료는 '+noun+' 하나입니다. 연 뒤에는 속성의 그림 버전에서 ‘원본’으로 돌아가고, 실행 취소로 다시 옵니다.')+' 오른쪽의 숨긴 그림과 같은 그림이 되는 파일은 없어 받기 단추도 없습니다.'
    +' 네 재료에는 편집기의 빈틈 보정이 없습니다. 그래서 위 줄의 재료는 완성 효과 속의 같은 재료와 조건이 같습니다.'
    +' 완성 효과와 똑같은 그림이 필요하면 전체 파일을 쓰세요. 편집기에서 재료를 층으로 하나씩 쌓으면 겹치는 순서가 달라 조금 다르게 보입니다.';
}
// The second kind of number needs the whole with and without the layer, and only when a still is counted.
function drawing(name,kind,seed,form){
  const made=energyDrawing(name,kind,seed,form);
  let show;
  return {...made,form,told:n=>told((show??=around(name,seed,form))(n))};
}
const counted=(shown,f,original,effect,before,frame)=>{
  if(shown.form==='hidden')return {data:{cells:0},text:'숨긴 그림이라 재료가 없습니다.'};
  const {cells,mass,white,lump,dark,bright}=counts(f),inside=shown.told(frame),differ=key=>f[key].reduce((n,v,i)=>n+(v!==original[key][i]),0);
  const data={cells,mass:mass.toFixed(1),white,lump,dark,bright,color:differ('color'),light:differ('light'),wholeDark:inside.dark,wholeBright:inside.bright,offDark:inside.darkOff,offBright:inside.brightOff};
  const said=[cells+'칸','희고 단단한 칸 '+white+(white?', 가장 큰 덩이 '+lump:''),'재료만 읽히는 칸 어두운 배경 '+dark+', 밝은 배경 '+bright,'전체 안에서 어두운 배경 '+inside.dark+', 밝은 배경 '+inside.bright+', 빛을 끄면 '+inside.darkOff+', '+inside.brightOff];
  return {data,text:cells?said.join(' · '):faint(f)};
};
smokePage({effects,pages,views,drawing,work:energyDocument,save:saveEnergy,centred:true,noun:'에너지장',counted,versions:forms,called});
