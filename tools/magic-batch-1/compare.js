// The comparison of the first of the magic: the original, the new drawing and the picture without
// that layer, on the same seed and frame, in the clock of the original. The page itself is the one
// of the smoke bundles.
import {smokePage} from '../impact-smoke/page.js';
import {choosing,faint} from '../impact-smoke/words.js';
import {around,called,counts,effects,forms,magicDrawing,told} from './drawings.js';
import {magicDocument,saveMagic} from './review.js';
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
  strands:{
    about:chosen+'손으로 모여드는 고리만 다릅니다. 원본은 고른 원과 타원이 그대로 줄어들어, 멈춘 그림에서는 모이는지 퍼지는지 알 수 없었습니다. 새 그림은 고리마다 서너 가닥 줄기가 감겨 들어옵니다. 머리는 굵고 밝고, 꼬리는 지나온 길을 따라 가늘게 식습니다. 모이는 때와 빠르기, 기울기, 구체, 흘러드는 빛줄기, 튀는 전류와 빛은 원본과 같습니다.',
    whole:chosenWhole,scenes:scenes('strands',[11,26],8,[[22,28,'가장 가까운 두 고리가 겹치는 장. 어두운 배경 116→130으로 가장 적게 늘고, 밝은 배경은 116→87로 줄었습니다'],[5,31,'손에 닿기 직전의 끝 장면']])
  },
  orbits:{
    about:chosen+'구체를 도는 두 궤도만 다릅니다. 원본은 점선 타원이고 군데군데 끊겨, 어느 쪽으로 도는지 구슬 몇 칸으로만 알 수 있었습니다. 새 그림은 구슬마다 꼬리를 길게 끌고, 앞으로 돌아 나올 때 굵고 뒤로 가면 가늘고 어둡습니다. 구슬의 수와 자리, 도는 방향과 빠르기, 구체와 빛은 원본과 같습니다.',
    whole,scenes:scenes('orbits',[10,40],20,[[54,38,'어두운 배경에서 가장 적게 늘어난 장면 188→259'],[18,39,'밝은 배경에서 가장 적게 늘어난 장면 105→154']])
  },
  bolt:{
    about:cut+'날아가는 마법탄의 머리만 다릅니다. 원본은 어느 쪽으로 날아도 같은 둥근 공이고, 밝은 배경에서는 제 빛에 묻혀 옅은 동그라미만 남았습니다. 새 그림은 가는 쪽이 뾰족하고, 어두운 테가 있어 제 빛 안에서도 보이며, 두 갈래 빛이 뒤로 감깁니다. 나는 길과 때, 꼬리 리본, 표적, 맞는 순간의 그림과 빛은 원본과 같습니다.',
    whole,scenes:scenes('bolt',[9,21],18,[[28,5,'머리가 흰 섬광과 겹쳐 읽히는 칸이 671→663으로 조금 준 장면'],[31,34,'밝은 배경 30→32로 거의 그대로인 장면'],[9,16,'희고 단단한 칸이 많이 늘어난 장면 20→120']])
  },
  pulse:{
    about:half+'마력이 터져 번지는 고리와, 룬 문자가 터질 때의 작은 고리만 다릅니다. 원본은 폭이 고른 원이 점선으로 옅어지고, 밝은 배경에서는 거의 보이지 않았습니다. 새 그림은 방향마다 세기가 다르고 앞쪽 한 줄이 가장 밝으며, 식으면서 짧은 조각으로 찢깁니다. 퍼지는 때와 빠르기, 룬 문자, 섬광과 빛은 원본과 같습니다.',
    whole:chosenWhole+' 완성 효과는 원본의 시간으로 돌아, 시드에 따라 45번이나 46번에 남는 마지막 조각까지 나옵니다. 재료 하나를 편집기에서 ‘바로 시작’으로 쓰면 44번에서 끝나 그 장이 빠지고, 목록은 원본 시간으로 쓰는 층인지 구별하지 못합니다. 그래서 목록에는 완성 효과만 올렸습니다. 아래의 재료 파일은 원본 시간이라 끝까지 담깁니다.',scenes:scenes('pulse',[9,20],12,[[9,7,'섬광이 모두 덮어 원본도 새 그림도 0칸인 장면'],[1,4,'작은 고리가 흰 덩이로 나타나는 장면 0→53']])
  },
  surge:{
    about:cut+'마법진이 발동할 때 바닥으로 퍼지는 파문만 다릅니다. 원본은 점선 타원 두 개가 커지며 옅어졌습니다. 새 그림은 한쪽으로 쏠린 낮은 물마루가 돌며 퍼지고, 약한 곳부터 끊겨 바닥으로 가라앉습니다. 퍼지는 때와 빠르기, 마법진, 룬 문자, 빛기둥과 빛은 원본과 같습니다.',
    whole,scenes:scenes('surge',[48,54],50,[[46,46,'첫 장. 어두운 배경 89→124로 가장 적게 늘어난 장면'],[1,47,'희고 단단한 칸이 가장 크게 늘어난 장면 135→278. 검토판에서 가장 많은 장면은 다음 48번 209→337입니다']])
  }
};
const ends=word=>(word.charCodeAt(word.length-1)-0xac00)%28;
// How to come to it: the names of the confirmed ones are those of the editor's own lists, and the
// others are in none. The picture on the right has no file.
for(const [name,page] of Object.entries(pages)){
  const {title,noun,confirmed}=effects[name];
  page.use=(confirmed?choosing(effects[name],noun):'‘'+title+'’'+(ends(title)?'은':'는')+' 검토 중이라 그림 버전 목록에 나오지 않습니다. 아래 파일로 시험합니다. 바뀌는 재료는 '+noun+' 하나입니다. 연 뒤에는 속성의 그림 버전에서 ‘원본’으로 돌아가고, 실행 취소로 다시 옵니다.')+' 오른쪽의 숨긴 그림은 완성 효과에서 이 재료를 그리는 줄만 건너뛴 것이라 같은 그림이 되는 파일이 없고, 그래서 받기 단추도 없습니다.'
    +(name==='bolt'?'':' 위 줄의 원본과 그 파일에는 편집기의 기본 빈틈 보정이 켜져 있습니다. '+(confirmed===true?'선택판':'검토판')+' 파일에는 값만 남아 쉬고, 완성 효과에는 이 보정이 없습니다.')
    +' 완성 효과와 똑같은 그림이 필요하면 전체 파일을 쓰세요. 편집기에서 재료를 층으로 하나씩 쌓으면 겹치는 순서가 달라 조금 다르게 보입니다.';
}
// The second kind of number needs the whole with and without the layer, and only when a still is counted.
function drawing(name,kind,seed,form){
  const made=magicDrawing(name,kind,seed,form);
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
smokePage({effects,pages,views,drawing,work:magicDocument,save:saveMagic,centred:true,noun:'마법·마력',counted,versions:forms,called});
