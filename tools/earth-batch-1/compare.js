// The comparison of the first of the earth: the original, the new drawing and the picture without
// that layer, on the same seed and frame, in the clock of the original. The page itself is the one
// of the smoke bundles.
import {smokePage} from '../impact-smoke/page.js';
import {choosing,faint} from '../impact-smoke/words.js';
import {around,called,counts,earthDrawing,effects,forms,told} from './drawings.js';
import {earthDocument,saveEarth} from './review.js';
import {views} from './views.js';

// The same rows for every effect. A scene is a seed, a frame, what else the link holds, and
// what there is to see.
const scenes=(name,more,close,weak=[])=>{
  const {seeds:[main],shown}=effects[name],others=[17,53,5].filter(seed=>seed!==main).slice(0,2);
  return [
    ['대표 장면',shown.map(n=>[main,n])],
    ['추가 시드',others.flatMap(seed=>more.map(n=>[seed,n]))],
    ['빛 끔과 가까이',[[main,close,'&light=0'],[main,close,'&zoom=4'],[main,close,'&light=0&zoom=4'],[others[1],more[0],'&light=0']]],
    ['1배속 재생',[[main,0,'&play=1'],[others[0],0,'&play=1'],[others[1],0,'&light=0&play=1']]],
    ...weak.length?[['약한 장면',weak.map(([seed,n,seen])=>[seed,n,'',seen])]]:[]
  ];
};
const cut='가운데가 검토판이고, 오른쪽은 완성 효과에서 이 재료를 숨긴 그림입니다. ',whole='원본과 검토판의 아래 줄은 완성 효과 그대로입니다.';
// The same of a drawing that is confirmed.
const chosen=cut.replace('검토판','확정된 선택판'),chosenWhole=whole.replace('검토판','선택판');
const beside='먼지는 이미 확정된 그림이고 바꾸지 않았습니다. 완성 효과에는 버전을 하나만 고를 수 있어, 아래 줄은 이 효과의 재료를 모두 층으로 쌓은 그림입니다. 층마다 버전을 따로 고르고 따로 되돌립니다. 오른쪽은 같은 층에서 이 재료만 숨긴 그림입니다. ';
const stacked='아래 줄의 세 그림은 같은 층을 쌓은 것이라, 파일을 열면 화면과 같은 그림입니다. 오른쪽 그림은 편집기에서 이 층의 ‘켜짐’을 눌러 끄면 나옵니다. 원본 층에는 편집기가 처음부터 넣는 한 칸 빈틈 보정이 들어 있고, 새 그림을 고르면 그 보정은 쉽니다.';
const pages={
  stones:{
    about:cut+'지면을 칠 때 튀는 바위 조각만 다릅니다. 원본은 크기가 비슷한 둥근 공이라 떨어진 뒤 구슬처럼 한 줄로 늘어섰습니다. 새 그림은 모서리와 면이 있는 다섯 가지 조각이고, 큰 것과 작은 것의 차이가 더 큽니다. 떨어지면 한 면으로 눕고, 마지막에는 점으로 흩어지지 않고 땅에 묻힙니다. 튀는 때와 수, 나는 길과 도는 빠르기, 균열, 먼지와 빛은 원본과 같습니다.',
    whole:whole+' 확정된 먼지, 확정된 균열과 함께 쓴 그림은 ‘지면 강타 · 확정된 먼지와’에서 봅니다.',scenes:scenes('stones',[12,45],18,[[48,18,'전체 안에서 어두운 배경에 읽히는 칸이 278→206으로 가장 많이 줄어든 장면'],[52,17,'밝은 배경에서 455→287로 가장 많이 줄어든 장면']])
  },
  cracks:{
    about:chosen+'지면이 갈라진 자리만 다릅니다. 원본은 가운데가 끊긴 두 쪽이고, 식으면 어두운 배경에서 거의 보이지 않았습니다. 새 그림은 좌우 한 갈래씩 맞은 자리까지 이어져 넓게 벌어지고, 갈라진 땅의 가장자리가 빛을 받아 식은 뒤에도 보입니다. 마지막에는 끝부터 닫힙니다. 갈라지는 길과 때, 달아오른 색, 바위, 먼지와 빛은 원본과 같습니다.',
    whole:whole,scenes:scenes('cracks',[12,45],27,[[4,2,'맞은 순간 가운데의 희고 단단한 덩이가 65→193칸으로 가장 커지는 장면'],[31,1,'첫 장, 섬광과 먼지에 가려 균열이 거의 보이지 않는 장면']])
  },
  landing:{
    about:chosen+'발밑이 갈라진 자리만 다릅니다. 원본은 짧은 금이 두 쪽으로 떨어져 있고 어두운 배경에서는 점 몇 개로만 보였습니다. 새 그림은 두 쪽이 발밑에서 이어지고, 가장자리가 빛을 받아 먼지가 걷힌 뒤에도 보입니다. 마지막에는 끝부터 닫힙니다. 갈라지는 길과 때, 패인 땅, 자갈, 먼지와 빛은 원본과 같습니다.',
    whole:whole+' 이 효과의 자갈은 지름이 3~5칸이라 새로 그려도 거의 달라 보이지 않아 원본을 유지했습니다.',scenes:scenes('landing',[12,30],24,[[13,7,'어두운 배경에서 읽히는 칸이 14→20으로 가장 적게 늘어난 장면'],[48,1,'첫 장, 밝은 배경에서 7→6으로 줄어든 장면']])
  },
  clods:{
    about:cut+'튀어 오르는 흙덩이만 다릅니다. 원본은 반쪽이 밝은 둥근 공이고, 떨어지면 네모난 점이 고르게 늘어섰습니다. 새 그림은 울퉁불퉁한 흙덩이가 부스러기를 흘리며 날고, 떨어지면 낮은 흙더미로 무너져 가라앉습니다. 튀는 때와 수, 나는 길, 구덩이, 흙 알갱이, 먼지와 빛은 원본과 같습니다.',
    whole:whole,scenes:scenes('clods',[9,45],12,[[31,28,'어두운 배경에서 읽히는 칸이 191→147로 가장 많이 줄어든 장면'],[22,32,'밝은 배경에서 449→284로 가장 많이 줄어든 장면']])
  },
  rubble:{
    about:cut+'돌기둥이 솟고 무너질 때의 바위 파편만 다릅니다. 원본은 작고 둥근 돌이 다닥다닥 붙었습니다. 새 그림은 면이 보이는 조각이고 큰 것과 작은 것이 섞여, 떨어지면 한 면으로 눕고 마지막에는 땅에 묻힙니다. 튀는 때와 수, 나는 길, 돌기둥, 솟을 때 밀려난 돌판 두 장, 먼지와 빛은 원본과 같습니다.',
    whole:whole,scenes:scenes('rubble',[18,72],60,[[37,12,'솟는 돌기둥 앞에서 읽히는 칸이 264→239, 밝은 배경 302→271로 줄어든 장면'],[1,90,'땅에 묻히며 칸이 375→331로 가장 많이 줄어든 장면']])
  },
  slabs:{
    about:cut+'지진에 솟은 땅 조각과 함께 튀는 돌만 다릅니다. 원본은 같은 벽돌이 같은 간격과 기울기로 울타리처럼 서 있었습니다. 새 그림은 길이와 두께, 기울기가 저마다 다른 판이 한쪽 끝을 땅에 둔 채 솟고, 밝은 윗면과 층이 보이는 옆면이 나뉩니다. 틈이 닫히면 땅속으로 가라앉습니다. 솟는 때와 자리, 흔들림, 달아오른 틈, 먼지와 빛은 원본과 같습니다.',
    whole:whole,scenes:scenes('slabs',[18,60],27,[[58,28,'밝은 배경에서 읽히는 칸이 852→699로 가장 많이 줄어든 장면'],[42,9,'솟기 시작할 때 어두운 배경에서 137→97로 줄어든 장면']])
  },
  slam:{
    about:'지면 강타의 확정된 먼지 ‘달려 나가는 먼지’와 확정된 균열 ‘한가운데서 갈라지는 지면’에 바위 조각의 검토판을 쌓은 그림입니다. 왼쪽은 확정된 먼지와 균열에 원본 바위, 가운데는 거기에 새 바위 조각을 더한 그림입니다. '+beside,
    whole:stacked,scenes:scenes('slam',[12,45],18)
  },
  landed:{
    about:'무거운 착지의 확정된 먼지 ‘발밑에서 밀려난 먼지’에 확정된 균열 ‘발밑에서 갈라지는 지면’을 쌓은 그림입니다. 왼쪽은 확정된 먼지에 원본 균열, 가운데는 확정된 균열입니다. '+beside,
    whole:stacked,scenes:scenes('landed',[12,30],24)
  },
  blast:{
    about:'흙 폭발의 확정된 먼지 두 가지, ‘솟는 흙먼지’와 ‘떨어진 자리마다 이는 흙먼지’에 새 흙덩이를 쌓은 그림입니다. 흙덩이와 먼지의 색이 비슷해, 새 흙덩이는 아래와 옆에 어두운 테를 둘러 먼지 앞에서 나뉘어 보이게 했습니다. '+beside,
    whole:stacked,scenes:scenes('blast',[9,45],12)
  },
  pierced:{
    about:'대지 가시의 확정된 먼지 ‘뚫고 나온 흙먼지’에 새 바위 파편을 쌓은 그림입니다. 왼쪽은 확정된 먼지에 원본 파편, 가운데는 새 파편입니다. '+beside,
    whole:stacked,scenes:scenes('pierced',[18,72],60)
  },
  rift:{
    about:'지진의 확정된 먼지 ‘갈라진 틈의 먼지’에 새 땅 조각을 쌓은 그림입니다. 왼쪽은 확정된 먼지에 원본 돌판, 가운데는 새 땅 조각입니다. '+beside,
    whole:stacked,scenes:scenes('rift',[18,60],27)
  }
};
const ends=word=>(word.charCodeAt(word.length-1)-0xac00)%28;
// How to come to it: the names of the confirmed ones are those of the editor's own lists, and the
// others are in none. The picture on the right has no file.
for(const [name,page] of Object.entries(pages)){
  const {title,noun,together,base,confirmed,apart}=effects[name];
  page.use=(confirmed||apart?choosing(effects[name],noun):'‘'+title+'’'+(ends(title)?'은':'는')+' 검토 중이라 그림 버전 목록에 나오지 않습니다. 아래 파일로 시험합니다. 바뀌는 재료는 '+noun+' 하나입니다. 연 뒤에는 속성의 그림 버전에서 ‘원본’으로 돌아가고, 실행 취소로 다시 옵니다.')+
    (together?' 전체 파일은 왼쪽도 '+base+(ends(base)?'을':'를')+' 씁니다.':' 오른쪽의 숨긴 그림은 완성 효과에서 이 재료의 칸만 뺀 것이라 같은 그림이 되는 파일이 없고, 그래서 받기 단추도 없습니다.');
}
// The second kind of number needs the whole with and without the layer, and only when a still is counted.
function drawing(name,kind,seed,form){
  const made=earthDrawing(name,kind,seed,form);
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
smokePage({effects,pages,views,drawing,work:earthDocument,save:saveEarth,centred:true,noun:'흙·바위',counted,versions:forms,called});
