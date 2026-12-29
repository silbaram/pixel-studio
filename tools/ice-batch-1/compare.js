// The comparison of the first bundle of ice: the pieces of a frozen body, the splinters of spikes,
// of a block and of an icicle, and the snow of a blizzard. Two pictures on the same seed and
// frame, in the clock of the original. The page itself is the one of the smoke bundles.
import {smokePage} from '../impact-smoke/page.js';
import {choosing,faint} from '../impact-smoke/words.js';
import {area,effects,iceDrawing,legible,pairs,shine} from './drawings.js';
import {iceDocument,saveIce} from './review.js';
import {effects as second} from '../ice-second/drawings.js';
import {views} from './views.js';

// The same rows for every effect. A scene is a seed, a frame, what else the link holds, and
// what there is to see.
const scenes=(main,named,more,close,weak,seam)=>[
  ['대표 장면',named.map(n=>[main,n])],
  ['추가 시드',[5,17,53].filter(seed=>seed!==main).flatMap(seed=>more.map(n=>[seed,n]))],
  ['빛 끔과 가까이',[[main,close,'&light=0'],[main,close,'&zoom=4'],[53,more[0],'&light=0']]],
  ['1배속 재생',[[main,0,'&play=1'],[main===17?3:17,0,'&play=1'],[53,0,'&light=0&play=1']]],
  ...seam?[['이음매',seam.map(n=>[main,n])]]:[],
  ['약한 장면',weak.map(([seed,n,seen])=>[seed,n,'',seen])]
];
const said={
  freeze:{
    about:'얼었던 몸이 터질 때 나오는 조각의 모서리만 다릅니다. 원본은 조각마다 모든 모서리를 희거나 옅게 그어, 76번부터 79번까지 흰 그물이 결정 속을 덮었습니다. 새 그림은 빛을 받는 모서리를 희게, 그늘진 단면을 짙게 긋고 그 사이의 짧은 모서리는 비웁니다. 첫 장에는 짙은 금만 있어 갈라지는 순간이 먼저 보입니다. 깨지기 전 74번과 75번의 흰 예고, 빛, 조각의 면과 날아가는 길, 부스러기와 냉기는 원본과 같습니다.',
    whole:'이 효과는 완성 효과가 따로 없어, 편집기에서 열두 층을 쌓은 그림으로 견줍니다. 시간은 원본의 120장 그대로입니다. 76번 한가운데의 흰 자리는 이 재료가 아니라 터질 때의 빛이라 양쪽에 똑같이 남아 있습니다.',
    scenes:scenes(5,[74,75,76,77,78,80,84,90],[76,78,84],77,[[53,76,'어두운 배경에서 조각이 원본보다 덜 보임'],[3,95,'밝은 배경에서 원본보다 조금 덜 읽힘'],[5,98,'남은 조각이 적어 차이가 작음']])
  },
  spikes:{
    about:'가시가 솟고 깨질 때 튀는 작은 부스러기만 다릅니다. 원본은 희고 옅은 한두 칸짜리라 밝은 배경에서 대부분 묻혔습니다. 새 그림은 끝이 뾰족한 쐐기입니다. 위쪽 날은 밝고 아래쪽 면은 짙으며, 구르는 동안 밝은 면, 얇은 날, 그늘진 면이 차례로 돕니다. 막 튀어나온 두 장은 흰 날만 보이고, 바닥에서는 눕거나 비스듬히 기대고, 마지막에는 짧아지며 사라집니다. 가시, 큰 조각, 자라고 깨지는 때, 부스러기의 수와 길과 수명, 빛은 원본과 같습니다.',
    whole:'왼쪽과 오른쪽은 완성 효과 그대로입니다. 편집기의 재료 하나는 원본의 화풍 보정을 켠 상태가 기본이고, 이 버전을 고르면 그 보정 대신 새 그림이 들어갑니다. 원본으로 돌아가면 보정도 그대로 돌아옵니다.',
    scenes:scenes(3,[41,42,43,45,48,52,60,70],[43,48,60],48,[[3,61,'누운 부스러기가 바닥 가장자리에서 푸른 점선처럼 이어짐'],[5,3,'첫 부스러기는 흰 한두 칸이라 밝은 배경에서 묻힘'],[3,88,'마지막 한 칸이 원본보다 먼저 사라짐']])
  },
  blizzard:{
    about:'눈보라의 발치와 입구에서 도는 눈덩이만 다릅니다. 원본은 옅은 원반이라 어두운 배경에서는 안개로 번지고 밝은 배경에서는 보이지 않았습니다. 새 그림은 위가 희고 아래가 푸른 눈덩이입니다. 바람을 따라 돌면서 작아지고, 가는 길에 눈 알갱이 네 개를 차례로 떨굽니다. 나오는 때와 도는 길, 앞뒤 순서는 원본과 같습니다. 소용돌이의 띠, 눈송이와 빛도 원본과 같습니다.',
    whole:'왼쪽과 오른쪽은 완성 효과 그대로입니다. 60장마다 이음매 없이 돕니다. 새 그림은 단단한 덩어리라 칸 수가 원본보다 적습니다.',
    scenes:scenes(17,[0,6,15,24,33,41,50],[9,24,46],24,[[53,9,'발치의 눈덩이가 오른쪽에 뭉쳐 하나로 보임'],[5,23,'흰 윗면이 밝은 배경에서 묻히고 아랫면만 보임'],[3,34,'입구 쪽은 거의 비고 눈덩이가 발치에 몰림']],[57,58,59,0,1,2])
  },
  shatter:{
    about:'얼음덩이가 맞고 터질 때 튀는 작은 부스러기만 다릅니다. 원본은 희고 옅은 한두 칸이라 밝은 배경에서 묻히고 큰 조각과 나뉘지 않았습니다. 새 그림은 밝은 윗면, 중간 면, 짙은 옆면이 있는 모난 토막입니다. 구르면 면의 밝기가 돌고, 떨어지면 눕거나 기대며, 마지막에는 짧아지며 사라집니다. 큰 조각, 충격과 고리, 부스러기의 수와 길과 수명, 빛은 원본과 같습니다.',
    whole:'왼쪽과 오른쪽은 완성 효과 그대로입니다. 바닥에 모로 선 큰 조각이 흰 철사처럼 보이는 장은 원본에도 있고, 이번에는 고치지 않았습니다.',
    scenes:scenes(6,[20,21,23,26,32,40,52],[23,32,52],26,[[11,22,'겹친 부스러기가 짙어 어두운 배경에서 원본보다 덜 읽힘'],[6,9,'첫 한 조각이 흰 덩이 앞이라 밝은 배경에서 안 읽힘'],[6,46,'모로 선 큰 조각의 흰 테는 원본 그대로']])
  },
  icicle:{
    about:'고드름이 부러지고 바닥에 꽂힐 때 튀는 작은 부스러기만 다릅니다. 원본은 희고 옅은 한두 칸이었습니다. 새 그림은 짧은 대롱 토막입니다. 위쪽은 밝고 아래쪽은 짙으며, 구르면 면이 돌고, 바닥에서 서로 띄어 눕고, 마지막에는 짧아지며 사라집니다. 떨어지는 고드름, 꽂히는 때, 큰 조각, 물방울, 부스러기의 수와 길과 수명, 빛은 원본과 같습니다.',
    whole:'왼쪽과 오른쪽은 완성 효과 그대로입니다. 물방울은 원본 그림 그대로 그립니다.',
    scenes:scenes(4,[24,29,30,33,36,42,50,62],[30,36,50],33,[[5,18,'부러진 첫 장은 뿌리에 가려 양쪽 모두 안 읽힘'],[11,19,'원본보다 한두 칸 덜 보임'],[5,73,'원본이 다 사라진 장에 세 칸이 더 남음']])
  }
};
// How to come to each one. The names of the confirmed ones are those of the editor's own lists.
const pages=Object.fromEntries(Object.entries(said).map(([name,page])=>{
  const {title,noun,kinds,confirmed}=effects[name],kept=name==='icicle',later=second[name];
  return [name,{...page,use:(confirmed?choosing(effects[name],noun)+' '
    :'‘'+title+'’'+((title.charCodeAt(title.length-1)-0xac00)%28?'은':'는')+(kept?' 확정하지 않고 원본을 그대로 쓰기로 해 그림 버전 목록에 나오지 않습니다. 비교용으로만 남아 아래 파일로 엽니다.':' 1차 그림이고 확정하지 않아 그림 버전 목록에 나오지 않습니다. 검토용으로만 남아 아래 파일로 엽니다. 목록에는 한 번 더 고친 보완판 ‘'+later.title+'’'+((later.title.charCodeAt(later.title.length-1)-0xac00)%28?'이':'가')+' 있습니다.')+' 바뀌는 재료는 '+noun+' 하나입니다. ')+(kinds.whole?'':'완성 효과가 없는 재료라 전체 파일은 열두 층입니다. ')
    +'‘서리 파동’ 파일은 이미 확정된 서리 파동의 냉기를 한 파일에 함께 둔 것으로, 두 버전을 따로 넣고 따로 되돌려 볼 수 있습니다.'}];
}));
const counted=(drawing,f,original)=>{
  const differ=key=>f[key].reduce((n,v,i)=>n+(v!==original[key][i]),0),{dark,bright}=legible(f);
  const data={cells:area(f,1),color:differ('color'),light:differ('light'),shine:shine(f).toFixed(0),dark:dark.toFixed(1),bright:bright.toFixed(1)};
  const said=[data.cells+'칸','밝기 '+data.shine,'읽히는 칸 어두운 배경 '+Math.round(dark)+'%, 밝은 배경 '+Math.round(bright)+'%'];
  if(f!==original&&data.color+data.light)said.push('원본과 다른 칸 '+data.color+'개');
  return {data,text:data.cells?said.join(' · '):faint(f)};
};
const extra=()=>Object.entries(pairs).map(([form,label])=>['pair',form,'서리 파동 · '+label]);
smokePage({effects,pages,views,drawing:iceDrawing,work:iceDocument,save:saveIce,centred:true,noun:'얼음',counted,extra});
