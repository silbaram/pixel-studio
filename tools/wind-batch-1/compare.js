// The comparison of the first of the wind: the original, the new drawing and the picture without
// that layer, on the same seed and frame, in the clock of the original. The page itself is the one
// of the smoke bundles.
import {smokePage} from '../impact-smoke/page.js';
import {choosing,faint} from '../impact-smoke/words.js';
import {around,called,counts,effects,forms,told,windDrawing} from './drawings.js';
import {saveWind,windDocument} from './review.js';
import {views} from './views.js';

// The same rows for every effect. A scene is a seed, a frame, what else the link holds, and
// what there is to see.
const scenes=(name,more,close,weak,seam)=>{
  const {seeds:[main],shown,length}=effects[name],others=[17,53,5].filter(seed=>seed!==main).slice(0,2);
  return [
    ['대표 장면',shown.map(n=>[main,n])],
    ['추가 시드',others.flatMap(seed=>more.map(n=>[seed,n]))],
    ['빛 끔과 가까이',[[main,close,'&light=0'],[main,close,'&zoom=4'],[main,close,'&light=0&zoom=4'],[others[1],more[0],'&light=0']]],
    ['1배속 재생',[[main,0,'&play=1'],[others[0],0,'&play=1'],[others[1],0,'&light=0&play=1']]],
    ['이음매',[-3,-2,-1,0,1,2].map(n=>[main,(n+length)%length])],
    ...weak.length?[['약한 장면',weak.map(([seed,n,seen])=>[seed,n,'',seen])]]:[]
  ];
};
const cut='가운데가 검토판이고, 오른쪽은 완성 효과에서 이 재료를 숨긴 그림입니다. ',whole='원본과 검토판의 아래 줄은 완성 효과 그대로입니다.';
// The same of a drawing that is confirmed.
const chosen=cut.replace('검토판','확정된 선택판'),chosenWhole=whole.replace('검토판','선택판');
const pages={
  dust:{
    about:cut+'회오리 발치에서 도는 흙먼지만 다릅니다. 원본은 크기가 비슷한 투명한 원이 겹쳐 있었습니다. 새 그림은 도는 쪽으로 늘어난 한 덩어리가 발치를 감고, 오래된 끝은 결을 따라 찢어집니다. 나오는 때와 수, 도는 길과 크기, 튀는 흙 알갱이, 바닥의 줄무늬, 바람 띠와 빛은 원본과 같습니다.',
    whole:whole+' 예순 장마다 이음매 없이 돕니다. 윗구름의 검토판과 함께 쓴 그림은 ‘둘 함께’에서 봅니다.',
    scenes:scenes('dust',[12,40],20,[[40,37,'흙먼지가 가장 적은 장'],[37,25,'밝은 배경에서 원본과 거의 같은 만큼만 읽힘'],[40,18,'흙먼지가 가장 많아 깔때기 발치를 가리는 장']])
  },
  cloud:{
    about:cut+'회오리 꼭대기에서 도는 구름만 다릅니다. 원본은 굵기가 비슷한 고리 열여섯 개가 접시처럼 겹쳐 있었습니다. 새 그림은 굵은 두 갈래가 가운데로 감겨 들고, 가장자리에는 짧은 조각이 돌며, 아래쪽 띠가 깔때기로 이어집니다. 번쩍일 때는 위로 향한 면이 밝아지고 아랫면은 어둡게 남습니다. 자리와 도는 빠르기, 번쩍이는 때와 번개, 빛은 원본과 같습니다.',
    whole:whole+' 위 줄의 원본은 편집기에서 재료를 추가할 때 기본으로 켜지는 색 보정이 들어 있어 아래 줄보다 조금 어둡습니다. 검토판을 고르면 이 보정은 쉬고, 원본으로 되돌리면 다시 켜집니다. 예순 장마다 이음매 없이 돕니다. 흙먼지의 검토판과 함께 쓴 그림은 ‘둘 함께’에서 봅니다.',
    scenes:scenes('cloud',[12,40],20,[[34,41,'번쩍인 뒤의 장. 어두운 배경에서 원본보다 가장 많이 덜 읽힘'],[25,30,'구름이 얇은 장. 밝은 배경에서 원본보다 가장 많이 덜 읽힘'],[32,27,'어두운 배경에서 가장 적게 읽히는 장']])
  },
  twister:{
    about:'회오리바람의 두 검토판을 함께 쓴 그림입니다. 왼쪽은 새 흙먼지에 원본 윗구름, 가운데는 새 흙먼지에 새 윗구름, 오른쪽은 새 흙먼지만 있고 윗구름을 숨긴 그림입니다. 재료로 쌓으면 둘을 따로 고르고 따로 되돌립니다. 완성 효과에는 버전을 하나만 고를 수 있어, 둘을 함께 쓴 검토판이 따로 있습니다.',
    whole:'둘을 함께 써도 각자의 칸과 빛은 달라지지 않습니다. 위 줄의 원본 윗구름에는 편집기의 기본 색 보정이 들어 있어 아래 줄보다 조금 어둡습니다.',
    scenes:scenes('twister',[12,40],20,[])
  },
  eddy:{
    about:chosen+'나뭇잎 폭풍의 발밑을 도는 바람만 다릅니다. 원본은 옅은 원과 끊긴 점선이라 거의 보이지 않았습니다. 새 그림은 납작하고 길게 이어진 바람이 발밑을 돌고, 먼지가 그 길을 따라 끌립니다. 나오는 때와 수, 도는 빠르기, 나뭇잎, 몸을 감는 바람 띠와 빛은 원본과 같습니다. 뒤쪽 절반은 인물 뒤에, 앞쪽 절반은 앞에 그려집니다.',
    whole:chosenWhole+' 일흔두 장마다 이음매 없이 돕니다.',
    scenes:scenes('eddy',[12,45],20,[[5,42,'바람이 가장 적은 장'],[22,48,'먼지가 겹쳐 바람이 가장 두꺼운 장']])
  },
  gusts:{
    about:chosen+'눈보라를 감고 오르는 바람 띠만 다릅니다. 원본은 넓은 위쪽에서 점선으로 끊어졌습니다. 새 그림은 어디서나 이어지고, 셋 가운데 하나는 아랫면에 그늘이 있는 굵은 띠입니다. 꼬리는 조각나며 풀립니다. 도는 길과 때, 수, 눈송이, 눈안개, 공기 기둥과 빛은 원본과 같습니다.',
    whole:chosenWhole+' 위 줄의 원본은 편집기에서 재료를 추가할 때 기본으로 켜지는 보정이 작은 빈틈을 이은 그림입니다. 이 버전을 고르면 이 보정은 쉽니다. 예순 장마다 이음매 없이 돕니다. 확정된 눈안개와 함께 쓴 그림은 옆 단추에서 봅니다.',
    scenes:scenes('gusts',[8,37],16,[[21,0,'밝은 배경에서 가장 적게 읽힘'],[51,32,'띠가 가장 적은 장'],[25,42,'흰 앞머리가 붙어 가장 큰 덩이가 되는 장']])
  },
  snow:{
    about:'확정된 눈안개 ‘바람에 감겨 흐르는 눈안개’에 확정된 바람 띠 ‘끊기지 않고 감기는 바람 띠’를 더한 그림입니다. 왼쪽은 확정된 눈안개에 원본 바람 띠, 가운데는 확정된 눈안개에 확정된 바람 띠, 오른쪽은 확정된 눈안개만 있고 바람 띠를 숨긴 그림입니다. 눈안개는 바꾸지 않았습니다. 재료로 쌓으면 둘을 따로 고르고 따로 되돌립니다. 완성 효과에는 버전을 하나만 고를 수 있고, 둘을 함께 쓰는 버전은 확정하지 않아 목록에 없습니다.',
    whole:'함께 써도 눈안개와 바람 띠 각자의 칸과 빛은 달라지지 않습니다.',
    scenes:scenes('snow',[8,37],16,[])
  }
};
// How to come to it: the names of the confirmed ones are those of the editor's own lists, and the
// others are in none. The picture on the right has no file.
for(const [name,page] of Object.entries(pages)){
  const {title,noun,together,confirmed,apart}=effects[name];
  page.use=(confirmed||apart?choosing(effects[name],noun):'‘'+title+'’'+((title.charCodeAt(title.length-1)-0xac00)%28?'은':'는')+' 검토 중이라 그림 버전 목록에 나오지 않습니다. 아래 파일로 시험합니다. 바뀌는 재료는 '+noun+' 하나입니다. 연 뒤에는 속성의 그림 버전에서 ‘원본’으로 돌아가고, 실행 취소로 다시 옵니다.')+(together?' 전체 파일은 왼쪽도 '+effects[name].whole.label+'을 씁니다.':'')+
    ' 오른쪽의 숨긴 그림은 완성 효과에서 이 재료의 칸만 뺀 것이라 같은 그림이 되는 파일이 없고, 그래서 받기 단추도 없습니다.';
}
// The second kind of number needs the whole with and without the layer, and only when a still is counted.
function drawing(name,kind,seed,form){
  const made=windDrawing(name,kind,seed,form);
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
smokePage({effects,pages,views,drawing,work:windDocument,save:saveWind,centred:true,noun:'바람',counted,versions:forms,called});
