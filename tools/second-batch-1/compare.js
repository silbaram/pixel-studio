// The comparison of five drawings that were not confirmed at their first look: the original, the first
// one and the one that mends what the review found, on the same seed and frame, in the clock of the
// original. Two more pages put versions together. The page itself is the one of the smoke bundles.
import {smokePage} from '../impact-smoke/page.js';
import {faint} from '../impact-smoke/words.js';
import {around,called,cliffs,counts,covered,effects,forms,secondDrawing,told} from './drawings.js';
import {saveSecond,secondDocument} from './review.js';
import {views} from './views.js';

const three='왼쪽부터 원본, 1차, 보완판입니다. ';
const loop='아래 줄은 세 판 모두 완성 효과 그대로입니다. 예순 장마다 이음매 없이 돕니다.';
// Two seeds that a dice gave, so nobody has looked for them.
const drawn=[55326,738053];
// The scenes that were named, those on which this one is weakest, and the same looks for all.
const scenes=(name,named,weak,close,more)=>{
  const {seeds,length}=effects[name],[[main,at]]=named,others=drawn,looping=effects[name].loop;
  return [
    ['지적된 장면과 1차의 약한 장면',named.map(([seed,n,seen])=>[seed,n,'',seen])],
    ['무작위로 뽑은 시드',others.flatMap(seed=>more.map(n=>[seed,n]))],
    ['빛 끔과 가까이',[[main,at,'&light=0'],[main,at,'&zoom=4'],[main,at,'&light=0&zoom=4'],[others[1],close,'&light=0']]],
    ['1배속 재생',[[main,0,'&play=1'],[seeds[1],0,'&play=1'],[others[0],0,'&play=1'],[others[1],0,'&light=0&play=1']]],
    ...looping?[['이음매',[-3,-2,-1,0,1,2].map(n=>[main,(n+length)%length])]]:[],
    ['약한 장면',weak.map(([seed,n,seen])=>[seed,n,'',seen])]
  ];
};
const pages={
  dust:{
    about:three+'회오리 발치에서 도는 흙먼지만 다릅니다. 1차는 단단한 덩이가 깔때기의 발치를 가렸습니다. 보완판은 바닥에 닿은 곳만 짙고, 위로 갈수록 얇아져 뒤가 비치며, 깔때기 앞에서는 틈이 열립니다. 명암은 덩이가 아니라 쓸리는 결을 따릅니다. 쓸리는 쪽으로 늘어나고 오래된 끝이 찢어지는 점은 1차와 같습니다. 나오는 때와 수, 도는 길, 흙 알갱이, 바람 띠와 빛은 원본과 같습니다.',
    whole:loop+' 윗구름의 보완판과 함께 쓴 그림은 ‘둘 함께’에서 봅니다.',
    scenes:scenes('dust',[[40,18,'발치를 가리던 장. 가려진 칸 1차 103, 보완판 71'],[13,26,'발치를 가장 많이 가리던 장. 가려진 칸 1차 213, 보완판 163'],[46,35,'앞쪽 덩이. 가려진 칸 1차 144, 보완판 106']],[[37,25,'밝은 배경에서 원본 320, 보완판 234로 가장 많이 덜 읽힘'],[45,38,'밝은 배경에서 원본 399, 보완판 334'],[45,33,'흙먼지가 가장 적은 장'],[40,18,'발치가 원본보다는 여전히 더 가려짐']],20,[12,40])
  },
  cloud:{
    about:three+'회오리 꼭대기에서 도는 구름만 다릅니다. 1차는 굵은 두 갈래 사이가 비어 밝은 배경이 드러났습니다. 보완판은 갈래 아래에 어두운 구름 한 겹을 깔아 사이를 메웠고, 이 겹도 갈래와 함께 감기고 가장자리는 찢어져 있습니다. 두 갈래가 가운데로 감겨 들고 아래 띠가 깔때기로 이어지는 점은 1차와 같습니다. 자리와 도는 빠르기, 번쩍이는 때와 번개, 빛은 원본과 같습니다.',
    whole:loop+' 위 줄의 원본은 편집기에서 재료를 추가할 때 기본으로 켜지는 색 보정이 들어 있어 아래 줄보다 조금 어둡습니다. 1차나 보완판을 쓰는 동안 이 보정은 쉬고, 원본으로 되돌리면 다시 켜집니다.',
    scenes:scenes('cloud',[[25,30,'밝은 배경에서 원본 1885, 1차 1323, 보완판 1582'],[34,41,'어두운 배경에서 원본 1415, 1차 1032, 보완판 1135'],[11,28]],[[25,30,'밝은 배경에서 원본보다 가장 많이 덜 읽힘'],[34,25,'밝은 배경에서 원본 2050, 보완판 1750'],[34,38,'번쩍인 뒤. 어두운 배경에서 원본 1496, 보완판 1215'],[30,29,'구름이 가장 적은 장']],20,[12,40])
  },
  twister:{
    about:'회오리바람의 흙먼지와 윗구름을 함께 바꾼 그림입니다. 왼쪽은 둘 다 원본, 가운데는 둘 다 1차, 오른쪽은 둘 다 보완판입니다. 재료로 쌓으면 둘을 따로 고르고 따로 되돌립니다. 완성 효과에는 버전을 하나만 고를 수 있어, 둘을 함께 쓴 보완판이 따로 있습니다. 위 줄은 윗구름 하나이고, ‘전체 안에서’의 숫자는 두 재료를 모두 건너뛴 그림과 견줍니다.',
    whole:loop+' 함께 써도 각자의 칸과 빛은 따로 쓸 때와 같습니다.',
    scenes:scenes('twister',[[40,18,'흙먼지가 지적된 장'],[25,30,'윗구름이 지적된 장'],[34,41,'어두운 배경에서 원본 1572, 1차 1305, 보완판 1346']],[[34,41,'어두운 배경에서 원본보다 가장 많이 덜 읽힘'],[34,38,'어두운 배경에서 1차보다도 덜 읽힘'],[11,30,'밝은 배경에서 원본 2077, 보완판 1906']],20,[12,40])
  },
  clods:{
    about:three+'튀어 오르는 흙덩이만 다릅니다. 1차는 떨어진 흙더미가 낮고 빨리 사라져 밝은 배경에서 원본보다 덜 읽혔습니다. 보완판의 흙더미는 더 넓고 높으며, 어두운 밑동 위에 서고, 둘레에 그늘진 부스러기가 깔립니다. 나는 동안의 울퉁불퉁한 흙덩이와 흘리는 부스러기는 1차와 같습니다. 튀는 때와 수, 나는 길, 구덩이, 흙 알갱이, 먼지와 빛은 원본과 같습니다.',
    whole:'아래 줄은 세 판 모두 완성 효과 그대로입니다. 먼지도 원본입니다. 확정된 먼지 위의 그림은 ‘확정된 먼지와’에서 봅니다.',
    scenes:scenes('clods',[[22,32,'밝은 배경에서 원본 449, 1차 284, 보완판 633'],[31,28,'어두운 배경에서 원본 191, 1차 147, 보완판 273'],[16,31]],[[5,0,'첫 장은 1차와 같음'],[22,75,'흙더미가 원본보다 넓게 남음. 원본 244칸, 보완판 502칸'],[1,12,'흙덩이가 가장 큰 장. 1차와 같음']],36,[12,45])
  },
  blast:{
    about:'흙 폭발의 확정된 먼지 두 가지, ‘솟는 흙먼지’와 ‘떨어진 자리마다 이는 흙먼지’ 위에 흙덩이의 원본, 1차, 보완판을 놓았습니다. 먼지는 세 판이 같습니다. 흙덩이의 둘레에는 어두운 테가 있어 색이 비슷한 먼지 앞에서도 나뉩니다.',
    whole:'아래 줄은 재료를 층으로 쌓은 작업 파일의 그림입니다. 완성 효과에는 버전을 하나만 고를 수 있어, 먼지와 흙덩이를 함께 쓰려면 층으로 쌓습니다.',
    scenes:scenes('blast',[[22,32,'밝은 배경에서 원본 374, 1차 223, 보완판 517'],[31,28,'어두운 배경에서 원본 109, 1차 104, 보완판 195'],[16,41]],[[45,24,'어두운 배경에서 원본 107, 보완판 117로 가장 적게 늘어남'],[40,89,'끝에서 거의 가라앉음'],[22,75,'흙더미가 원본보다 넓게 남음']],36,[12,45])
  },
  bolt:{
    about:three+'날아가는 마법탄의 머리만 다릅니다. 1차는 머리의 절반이 흰색이라 여러 발이 가까이 날 때 흰 심이 뭉쳤습니다. 보완판의 흰색은 앞쪽의 한 줄뿐이고, 거기서 두 단계 어두운 보라를 거쳐 짙은 테로 갑니다. 가는 쪽이 뾰족하고 두 갈래 빛이 뒤로 감기는 점은 1차와 같습니다. 나는 길과 때, 꼬리 리본, 표적, 맞는 순간의 그림과 빛은 원본과 같습니다.',
    whole:'아래 줄은 세 판 모두 완성 효과 그대로입니다. 빛을 켜면 원본이 머리에 더하는 빛 때문에 가운데가 다시 희게 보입니다. 이 빛은 바꾸지 않았습니다.',
    scenes:scenes('bolt',[[9,16,'희고 단단한 칸 원본 20, 1차 120, 보완판 39'],[39,20,'원본 22, 1차 121, 보완판 42'],[12,14,'원본 21, 1차 106, 보완판 36']],[[49,9,'어두운 배경에서 원본 1049, 보완판 1041'],[6,28,'맞는 순간의 흰빛은 원본 그대로'],[32,20,'보완판에서 흰 칸이 가장 많은 장'],[31,34,'밝은 배경에서 원본 30, 보완판 42']],18,[9,21])
  },
  surge:{
    about:three+'마법진이 발동할 때 바닥으로 퍼지는 파문만 다릅니다. 1차는 퍼지기 시작할 때 물마루 전체가 희었고, 물마루의 한쪽 끝이 계단처럼 곧게 섰습니다. 보완판의 흰색은 새로 솟은 센 곳의 앞줄뿐이고, 물마루는 양쪽으로 비스듬히 내려갑니다. 한쪽으로 쏠려 돌며 퍼지고, 약한 곳부터 끊겨 가라앉는 점은 1차와 같습니다. 퍼지는 때와 빠르기, 마법진, 룬 문자, 빛기둥과 빛은 원본과 같습니다.',
    whole:'아래 줄은 세 판 모두 완성 효과 그대로입니다. 47번과 48번에서 가운데를 덮는 흰색은 원본의 빛기둥입니다. 그 빛은 바꾸지 않았습니다.',
    scenes:scenes('surge',[[1,47,'희고 단단한 칸 원본 135, 1차 278, 보완판 52'],[1,48,'원본 209, 1차 337, 보완판 44'],[1,46,'첫 장. 원본 139, 1차 210, 보완판 45']],[[1,49,'보완판에서 흰 칸이 가장 많은 장. 70'],[1,48,'물마루의 양 끝이 작은 삼각형으로 보임'],[46,46,'어두운 배경에서 원본 89, 보완판 120으로 적게 늘어남'],[6,56,'원본의 흰 점선은 남지 않음']],50,[48,54])
  }
};
const last=word=>(word.charCodeAt(word.length-1)-0xac00)%28;
for(const [name,page] of Object.entries(pages)){
  const {title,noun,earlier,together,base}=effects[name],twister=name==='twister';
  page.use=(twister?'흙먼지와 윗구름의 1차와 보완판은':'‘'+earlier.title+'’의 1차와 보완판은')+' 모두 확정하지 않아 그림 버전 목록에 나오지 않습니다. 아래 파일로 시험합니다. '+
    (twister?'전체 파일은 완성 효과 하나이고, 두 재료가 함께 바뀝니다.':'바뀌는 재료는 '+noun+' 하나입니다.')+' 연 뒤에는 속성의 그림 버전에서 ‘원본’으로 돌아가고, 실행 취소로 다시 옵니다.'+
    (together&&base?' 전체 파일은 세 판 모두 '+base+(last(base)?'을':'를')+' 씁니다.':'');
}
// The numbers of the whole need it with and without the layer, and only when a still is counted.
function drawing(name,kind,seed,form){
  let show;
  return {...secondDrawing(name,kind,seed,form),within:n=>(show??=around(name,seed,form))(n)};
}
const counted=(shown,f,original,effect,before,frame)=>{
  const {cells,mass,white,lump,dark,bright}=counts(f),both=shown.within(frame),inside=told(both),differ=key=>f[key].reduce((n,v,i)=>n+(v!==original[key][i]),0);
  const data={cells,mass:mass.toFixed(1),white,lump,dark,bright,color:differ('color'),light:differ('light'),wholeDark:inside.dark,wholeBright:inside.bright,offDark:inside.darkOff,offBright:inside.brightOff};
  const said=[cells+'칸','희고 단단한 칸 '+white+(white?', 가장 큰 덩이 '+lump:''),'재료만 읽히는 칸 어두운 배경 '+dark+', 밝은 배경 '+bright,'전체 안에서 어두운 배경 '+inside.dark+', 밝은 배경 '+inside.bright+', 빛을 끄면 '+inside.darkOff+', '+inside.brightOff];
  // An effect without one of these leaves nothing of the one that was open before it.
  Object.assign(data,{covered:effect.hides?covered(both):'',cliffs:effect.steps?cliffs(f):''});
  if(effect.hides)said.push(effect.hides+' '+data.covered);
  if(effect.steps)said.push('곧게 선 모서리 '+data.cliffs);
  return {data,text:cells?said.join(' · '):faint(f)};
};
const extra=name=>[['whole','first','전체 · 1차'],['smoke','first',effects[name].noun+' · 1차']];
smokePage({effects,pages,views,drawing,work:secondDocument,save:saveSecond,centred:true,noun:'재료',counted,extra,versions:forms,called});
