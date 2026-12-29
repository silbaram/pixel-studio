// The comparison of the second five of the ice: the original, the new drawing and the picture
// without that layer, on the same seed and frame, in the clock of the original. The large flakes
// have no new drawing and are shown under the same conditions. The page itself is the one of the
// smoke bundles.
import {smokePage} from '../impact-smoke/page.js';
import {choosing,faint} from '../impact-smoke/words.js';
import {around,called,counts,effects,forms,iceDrawing,told} from './drawings.js';
import {hiddenFile,iceDocument,saveIce} from './review.js';
import {views} from './views.js';

// The same rows for every effect. A scene is a seed, a frame, what else the link holds, and
// what there is to see.
const scenes=(main,named,more,close,weak,seam)=>[
  ['대표 장면',named.map(n=>[main,n])],
  ['추가 시드',[17,53].flatMap(seed=>more.map(n=>[seed,n]))],
  ['빛 끔과 가까이',[[main,close,'&light=0'],[main,close,'&zoom=4'],[main,close,'&light=0&zoom=4'],[53,more[0],'&light=0']]],
  ['1배속 재생',[[main,0,'&play=1'],[17,0,'&play=1'],[53,0,'&light=0&play=1']]],
  ...seam?[['이음매',seam.map(n=>[main,n])]]:[],
  ['약한 장면',weak.map(([seed,n,seen])=>[seed,n,'',seen])]
];
const loop=[21,22,23,0,1,2],cut='가운데가 검토판이고, 오른쪽은 완성 효과에서 이 재료를 숨긴 그림입니다. ',chosen=cut.replace('검토판','확정된 선택판'),layers='가운데가 확정된 선택판이고, 오른쪽은 열두 층에서 이 재료를 뺀 그림입니다. ';
const pages={
  wake:{
    about:chosen+'창 뒤에 남는 서리만 다릅니다. 원본은 매끈한 띠 하나가 24장 내내 그 자리에 있고, 밝은 배경에서는 빛만 남습니다. 새 그림은 굵기와 길이가 다른 다섯 갈래입니다. 창 바로 뒤에서는 한 몸이고, 뒤로 갈수록 끊어지며 흐릅니다. 시작 자리와 길이, 24장마다 이어지는 이음매, 냉기 입자, 창과 빛은 원본과 같습니다.',
    whole:'원본과 선택판의 아래 줄은 완성 효과 그대로입니다. 24장마다 이음매 없이 돕니다.',
    scenes:scenes(13,[0,3,6,9,12,15,18,21],[6,18],6,[[7,17,'어두운 배경에 빛을 켜면 원본의 넓은 띠보다 덜 읽힘'],[1,13,'희고 단단한 덩이가 원본에 없던 30칸'],[29,17,'어두운 배경에서 읽히는 칸이 가장 많이 줄어드는 비율'],[55,19,'밝은 배경에서 늘어난 칸이 가장 적음']],loop)
  },
  mist:{
    about:chosen+'창대에서 벗겨지는 냉기만 다릅니다. 원본은 옅은 원반이라 두 배경 모두에서 거의 보이지 않았습니다. 새 그림은 창 쪽으로 가는 결을 남기며 말리고, 안쪽부터 풀려 사라집니다. 나오는 때와 수, 날아가는 길과 수명, 잔상, 창과 빛은 원본과 같습니다.',
    whole:'원본과 선택판의 아래 줄은 완성 효과 그대로입니다. 24장마다 이음매 없이 돕니다.',
    scenes:scenes(13,[0,3,6,9,12,15,18,21],[12,20],12,[[59,16,'차지하는 칸이 원본의 3분의 1로 가장 많이 줄어듦'],[17,21,'희고 단단한 덩이가 가장 큰 장, 12칸'],[6,17,'냉기가 창과 겹쳐 전체에서 가장 적게 읽힘']],loop)
  },
  flake:{
    about:'새 그림이 없습니다. 눈꽃 파열에서 흩날리는 작은 눈 알갱이는 원본을 그대로 씁니다. 희고 또렷한 한두 칸이라 어두운 배경에서 잘 읽히고, 이 효과의 모양은 여섯 갈래 눈꽃과 육각 고리가 만듭니다. 알갱이를 키우면 눈꽃과 다툽니다. 밝은 배경에서는 거의 묻히지만, 오른쪽처럼 숨겨도 효과의 모양은 달라지지 않습니다.',
    whole:'왼쪽의 아래 줄은 완성 효과 그대로입니다. 다른 넷과 같은 시드, 배경, 빛과 배율로 봅니다.',
    scenes:scenes(8,[5,8,14,20,28,36,44,49],[14,28],14,[[8,20,'밝은 배경에서는 알갱이가 거의 안 읽힘'],[17,44,'남은 알갱이가 몇 칸뿐임']])
  },
  shatter:{
    about:cut+'깨진 큰 조각의 테만 다릅니다. 원본은 빛 받는 쪽의 모든 테와 모로 선 조각을 흰 선으로 그어, 조각이 흰 철사처럼 보였습니다. 새 그림은 테를 제 면보다 조금 밝거나 어둡게 긋고, 흰색은 빛을 가장 잘 받는 모서리에만 남깁니다. 모로 선 조각은 그늘진 옆면을 가진 얇은 판입니다. 깨지기 전의 덩이와 금, 조각의 수와 길과 도는 모양, 면, 부스러기와 빛은 원본과 같습니다.',
    whole:'원본과 검토판의 아래 줄은 완성 효과 그대로입니다. 이미 확정된 부스러기와 함께 쓴 그림은 ‘확정된 부스러기와’에서 봅니다.',
    scenes:scenes(6,[20,21,22,23,27,33,40,48,56,64],[23,40],33,[[26,21,'터진 첫 장. 흰 덩이가 줄어 두 배경 모두에서 원본보다 덜 읽힘'],[10,21,'터진 첫 장. 어두운 배경에서 덜 읽힘'],[19,22,'겹친 조각의 흰 덩이가 아직 가장 큰 장'],[31,62,'마지막 조각이 원본보다 옅음']])
  },
  freeze:{
    about:layers+'얼 때와 터질 때 나오는 냉기만 다릅니다. 원본은 옅은 원반이 허공에 떠 있어 밝은 배경에서는 보이지 않았습니다. 새 그림에서 냉기는 무겁습니다. 바닥 가까이에서 나온 것은 바닥을 따라 낮게 기고, 높이 있던 것은 양옆으로 흘러내려 합쳐집니다. 인물과 얼음은 가리지 않습니다. 나오는 때와 수, 사라지는 때, 조각, 부스러기와 빛은 원본과 같습니다.',
    whole:'이 효과는 완성 효과가 따로 없어, 편집기에서 열두 층을 쌓은 그림으로 견줍니다. 이미 확정된 조각과 함께 쓴 그림은 ‘확정된 조각과’에서 봅니다.',
    scenes:scenes(5,[4,12,20,34,60,76,78,81,84,88,94,102],[30,84],84,[[22,85,'떠 있던 냉기가 바닥 조각 뒤로 내려가 어두운 배경에서 덜 읽힘'],[9,87,'같은 까닭으로 덜 읽힘'],[60,81,'희고 단단한 덩이가 가장 큰 장'],[22,80,'내려오는 첫 몇 장은 푸른 덩이처럼 보임']])
  }
};
const both=(name,about,whole,close)=>({about,whole,scenes:scenes(effects[name].seeds[0],effects[name].shown,[close,effects[name].shown[1]],close,[],effects[name].loop?loop:undefined).filter(([,list])=>list.length)});
pages.lance=both('lance','창의 확정된 두 그림, ‘갈래로 찢겨 흐르는 서리’와 ‘말려 떨어지는 냉기’를 함께 쓴 그림입니다. 왼쪽은 확정된 잔상에 원본 냉기, 가운데는 확정된 잔상에 확정된 냉기, 오른쪽은 확정된 잔상만 있고 냉기를 숨긴 그림입니다. 재료로 쌓으면 둘을 따로 고르고 따로 되돌립니다. 완성 효과에는 버전을 하나만 고를 수 있고, 둘을 함께 쓰는 버전은 확정하지 않아 목록에 없습니다.','둘을 함께 써도 각자의 칸과 빛은 달라지지 않습니다.',12);
pages.chips=both('chips','확정된 ‘모서리가 남은 얼음 부스러기’와 함께 쓴 그림입니다. 왼쪽은 확정된 부스러기에 원본 테, 가운데는 거기에 새 테를 더한 것입니다. 재료로 쌓으면 둘을 따로 고르고 따로 되돌립니다.','완성 효과에는 버전을 하나만 고를 수 있어, 둘을 함께 쓴 검토판이 따로 있습니다. 확정판의 그림은 그대로입니다.',33);
pages.cuts=both('cuts','확정된 ‘그늘진 단면으로 갈라지는 조각’과 함께 쓴 그림입니다. 왼쪽은 확정된 조각에 원본 냉기, 가운데는 거기에 확정된 냉기 ‘발치로 깔리는 냉기’를 더한 것입니다. 열두 층 가운데 둘이라 따로 고르고 따로 되돌립니다.','확정판의 그림은 그대로입니다.',84);
// How to come to it: the names of the confirmed ones are those of the editor's own lists, and the
// others are in none.
for(const [name,page] of Object.entries(pages)){
  const {title,noun,kept,together,confirmed,apart}=effects[name];
  page.use=kept?'고를 것이 없습니다. 기존 재료와 완성 효과가 지금 그대로입니다. 원본 파일은 화면과 같습니다.'
    :(confirmed||apart?choosing(effects[name],noun):'‘'+title+'’'+((title.charCodeAt(title.length-1)-0xac00)%28?'은':'는')+' 검토 중이라 그림 버전 목록에 나오지 않습니다. 아래 파일로 시험합니다. 바뀌는 재료는 '+noun+' 하나입니다. 연 뒤에는 속성의 그림 버전에서 ‘원본’으로 돌아가고, 실행 취소로 다시 옵니다.')+(together?' 왼쪽의 그림은 양쪽 파일에 똑같이 들어 있습니다.':'');
  page.use+=' '+hiddenFile(name).about;
}
// The second kind of number needs the whole with and without the layer, and only when a still is counted.
function drawing(name,kind,seed,form){
  const made=iceDrawing(name,kind,seed,form);
  let show;
  return {...made,form,told:n=>told((show??=around(name,seed,form))(n))};
}
const counted=(shown,f,original,effect,before,frame)=>{
  if(shown.form==='hidden')return {data:{cells:0},text:'숨긴 그림이라 재료가 없습니다.'};
  const {cells,mass,white,lump,dark,bright}=counts(f),inside=shown.told(frame),differ=key=>f[key].reduce((n,v,i)=>n+(v!==original[key][i]),0);
  const data={cells,mass:mass.toFixed(1),white,lump,dark,bright,color:differ('color'),light:differ('light'),wholeDark:inside.dark,wholeBright:inside.bright,offDark:inside.darkOff,offBright:inside.brightOff};
  const said=[cells+'칸','비치는 만큼 덜어 '+Math.round(mass)+'칸의 양','희고 단단한 칸 '+white+(white?', 가장 큰 덩이 '+lump:''),'재료만 읽히는 칸 어두운 배경 '+dark+', 밝은 배경 '+bright,'전체 안에서 어두운 배경 '+inside.dark+', 밝은 배경 '+inside.bright+', 빛을 끄면 '+inside.darkOff+', '+inside.brightOff];
  return {data,text:cells?said.join(' · '):faint(f)};
};
const extra=name=>[['whole','hidden','전체 · '+effects[name].noun+' 숨김 · '+hiddenFile(name).label]];
smokePage({effects,pages,views,drawing,work:iceDocument,save:saveIce,centred:true,noun:'얼음',counted,extra,versions:forms,called});
