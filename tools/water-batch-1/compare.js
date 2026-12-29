// The comparison of the first five of the water: the original, the new drawing and the picture
// without that layer, on the same seed and frame, in the clock of the original. The page itself is
// the one of the smoke bundles.
import {smokePage} from '../impact-smoke/page.js';
import {choosing,faint} from '../impact-smoke/words.js';
import {around,called,counts,effects,forms,told,waterDrawing} from './drawings.js';
import {saveWater,waterDocument} from './review.js';
import {views} from './views.js';

// The same rows for every effect. A scene is a seed, a frame, what else the link holds, and
// what there is to see.
const scenes=(name,more,close,weak,seam)=>{
  const {seeds:[main],shown}=effects[name];
  return [
    ['대표 장면',shown.map(n=>[main,n])],
    ['추가 시드',[17,53].flatMap(seed=>more.map(n=>[seed,n]))],
    ['빛 끔과 가까이',[[main,close,'&light=0'],[main,close,'&zoom=4'],[main,close,'&light=0&zoom=4'],[53,more[0],'&light=0']]],
    ['1배속 재생',[[main,0,'&play=1'],[17,0,'&play=1'],[53,0,'&light=0&play=1']]],
    ...seam?[['이음매',seam.map(n=>[main,n])]]:[],
    ...weak.length?[['약한 장면',weak.map(([seed,n,seen])=>[seed,n,'',seen])]]:[]
  ];
};
const cut='가운데가 검토판이고, 오른쪽은 완성 효과에서 이 재료를 숨긴 그림입니다. ',whole='원본과 검토판의 아래 줄은 완성 효과 그대로입니다.';
// The same of a drawing that is confirmed.
const chosen=cut.replace('검토판','확정된 선택판'),chosenWhole=whole.replace('검토판','선택판');
const pages={
  wave:{
    about:chosen+'밀려와 부서지는 파도의 몸통만 다릅니다. 원본은 매끈한 산 모양이고, 떨어지는 물마루가 허공에 걸린 가는 호로 보였습니다. 새 그림은 앞면이 가파르게 서며 속이 파이고, 물마루 아래에 어두운 물굴이 생깁니다. 물마루가 닿으면 물굴이 무너지며 앞쪽에서 끓습니다. 오는 때와 자리, 높이, 떨어지는 물마루, 거품, 물방울과 빛은 원본과 같습니다.',
    whole:chosenWhole+' 새 거품과 함께 쓴 확정된 완성 효과는 ‘둘 함께’에서 봅니다.',
    scenes:scenes('wave',[24,37],35,[[5,23,'앞면이 파여 어두운 배경에서 원본보다 덜 읽힘'],[35,24,'같은 까닭으로 밝은 배경에서 덜 읽힘'],[32,40,'무너지는 자리의 흰 덩이가 가장 큰 장'],[29,62,'가라앉는 끝이 원본보다 조금 옅음']])
  },
  foam:{
    about:cut+'물마루가 부딪친 자리에서 솟는 거품만 다릅니다. 원본은 크기가 비슷한 흰 공이 뭉쳐 있어 구름처럼 보였습니다. 새 그림은 날아가는 쪽으로 늘어난 한 덩어리로 솟았다가, 안쪽부터 구멍이 나며 뜯기고, 물에 내려앉은 것은 납작하게 깔립니다. 나오는 때와 수, 날아가는 길, 물방울, 물안개와 빛은 원본과 같습니다.',
    whole:whole+' 거품만 바꾼 그림은 확정하지 않았습니다. 확정된 것은 새 파도 몸통과 함께 쓴 완성 효과이고 ‘둘 함께’에서 봅니다.',
    scenes:scenes('foam',[41,52],44,[[37,45,'흰 덩이가 가장 큰 장. 찢긴 틈이 비스듬한 줄무늬로 보임'],[36,65,'납작하게 깔린 끝이 밝은 배경에서 덜 읽힘'],[55,65,'밝은 배경에서 가장 많이 줄어드는 비율'],[12,56,'구멍이 난 만큼 어두운 배경에서 덜 읽힘']])
  },
  column:{
    about:cut+'솟구치는 물기둥만 다릅니다. 원본은 윗면이 수평으로 잘린 흰 막대였습니다. 새 그림은 굵기와 높이가 다른 다섯 갈래입니다. 밑동에서는 한 몸이고 위로 갈수록 벌어지며 저마다 뾰족하게 끝납니다. 불룩한 물살이 아래에서 위로 지나가고, 힘이 빠지면 갈래가 끊어지며 내려앉습니다. 솟는 때와 높이, 꼭대기 거품, 물방울, 김과 빛은 원본과 같습니다.',
    whole:whole+' 꼭대기의 공 모양 거품과 바닥의 고리는 다른 층이라 그대로입니다. 원본 기둥의 맨 아래에 있던 얇은 가로줄은 새 그림에 없습니다.',
    scenes:scenes('column',[38,86],55,[[43,95,'갈래가 끊어져 두 배경 모두에서 훨씬 덜 읽힘'],[43,97,'꺼지는 끝이 거의 물보라에 묻힘'],[17,94,'꺼지는 기둥이 원본보다 가늚'],[1,35,'첫 장이 밝은 배경의 빛에 묻힘']])
  },
  spring:{
    about:cut+'물이 튄 자리에서 되솟는 줄기만 다릅니다. 원본은 굵기가 고른 짧은 막대였습니다. 새 그림은 넓은 밑동과 가는 목, 방울진 끝을 가지고, 내려앉을 때 목이 잘록해지며 끊어집니다. 솟는 때와 높이, 왕관 모양 물벽, 물방울, 파문과 빛은 원본과 같습니다. 열세 장 동안만 나옵니다.',
    whole,
    scenes:scenes('spring',[16,22],18,[[5,16,'방울진 끝의 흰 덩이가 원본보다 큼'],[5,21,'목이 끊어지는 장. 빛을 끄면 원본과 거의 같은 만큼 읽힘'],[4,23,'어두운 배경에서 늘어난 칸이 가장 적은 장']])
  },
  stream:{
    about:chosen+'뿜어 나가는 물줄기만 다릅니다. 원본은 고른 띠이고 끝이 수직으로 잘렸습니다. 새 그림은 뿜는 자리에서는 곧고 단단하지만, 중간부터 세 갈래로 풀려 저마다 뾰족하게 끝나고, 떨어져 나온 물덩이가 앞으로 이어집니다. 뿜는 자리와 휘는 모양, 서른 장마다 이어지는 이음매, 물방울, 물안개와 빛은 원본과 같습니다.',
    whole:chosenWhole+' 서른 장마다 이음매 없이 돕니다.',
    scenes:scenes('stream',[8,20],8,[[19,27,'원본의 끝이 굵은 장이라 어두운 배경에서 덜 읽힘'],[28,10,'밝은 배경에서 원본보다 가장 많이 덜 읽힘'],[42,12,'흰 덩이가 원본보다 큰 장']],[27,28,29,0,1,2])
  },
  both:{
    about:'확정된 파도 몸통 ‘속이 파여 말리는 파도’와 새 거품을 함께 쓴 완성 효과입니다. 함께 쓴 이 완성 효과만 확정했고, 거품 하나는 검토 중입니다. 왼쪽은 확정된 몸통에 원본 거품, 가운데는 확정된 몸통에 새 거품, 오른쪽은 확정된 몸통만 있고 거품을 숨긴 그림입니다. 위 줄은 거품 하나입니다. 완성 효과에는 버전을 하나만 고를 수 있어, 둘을 함께 쓴 버전이 따로 있습니다.',
    whole:'둘을 함께 써도 각자의 칸과 빛은 달라지지 않습니다.',
    scenes:scenes('both',[41,52],44,[])
  }
};
// How to come to it: the names of the confirmed ones are those of the editor's own lists, and the
// others are in none. The picture on the right has no file.
for(const [name,page] of Object.entries(pages)){
  const {title,noun,together,confirmed,apart}=effects[name];
  page.use=(confirmed||apart?choosing(effects[name],noun):'‘'+title+'’'+((title.charCodeAt(title.length-1)-0xac00)%28?'은':'는')+' 검토 중이라 그림 버전 목록에 나오지 않습니다. 아래 파일로 시험합니다. 바뀌는 재료는 '+noun+' 하나입니다. 연 뒤에는 속성의 그림 버전에서 ‘원본’으로 돌아가고, 실행 취소로 다시 옵니다.')+(together?' 전체 파일은 왼쪽도 확정된 몸통을 씁니다.':'')+
    ' 오른쪽의 숨긴 그림은 완성 효과에서 이 재료의 칸만 뺀 것이라 같은 그림이 되는 파일이 없고, 그래서 받기 단추도 없습니다.';
}
// The second kind of number needs the whole with and without the layer, and only when a still is counted.
function drawing(name,kind,seed,form){
  const made=waterDrawing(name,kind,seed,form);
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
smokePage({effects,pages,views,drawing,work:waterDocument,save:saveWater,centred:true,noun:'물',counted,versions:forms,called});
