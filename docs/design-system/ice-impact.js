import {composite} from '../../upstream/src/core/fx.js';
import {parseSeed,randomSeed} from '../../src/core/seed.js';
import {iceImpact,defaultRingAngle,defaultViewAngle} from '../../tools/material-research/ice-impact.js';
import {studyBackgrounds} from '../../tools/material-research/analysis-display.js';
import {bindStudyAngle,studyAngle} from './view-angle.js';

const topics={
  compareView:{
    labels:['시점 1차 · 기존 가시','시점 2차 · 기준작'],
    question:'위에서 봐도 가시 끝이 뾰족하고, 그 자리에서 파편이 갈라져 나오나요?',
    ranges:[['가시와 첫 파편',0,8]],
    marks:[[0,'가시'],[1,'섬광'],[2,'첫 파편'],[4,'분리'],[6,'보정 종료'],[8,'회전'],[17,'반동'],[25,'잔해']],
    reading:'두 그림의 각도가 함께 바뀝니다. 0번에서 가운데 가시 끝을 보고, ¼ 속도로 재생해 처음 갈라지는 조각을 따라가 보세요.',
    notes:[
      ['0번 · 가시 끝','80~90°에서 밝은 능선과 어두운 면이 한 점으로 모이는지 보세요. 70° 이하는 두 그림이 같습니다.'],
      ['1~5번 · 첫 파편','섬광을 지나 가시가 갈라질 때 끝부분이 갑자기 넓어지지 않는지 보세요. 반사 강조를 끄면 양쪽 면이 잘 보입니다.'],
      ['6번 이후 · 같은 궤적','보정은 6번에 끝납니다. 전체 반복으로 바꿔 파편과 접촉 그림자가 같은 곳에 남는지 확인하세요.']
    ]
  },
  burstView:{
    labels:['3차 · 앞뒤로 퍼지는 잔해','공통 시점'],
    question:'각도를 바꿔도 가시가 깨진 자리와 파편이 떨어지는 바닥이 이어져 보이나요?',
    ranges:[['가시와 분리',0,8],['낙하와 반동',8,24],['잔해와 서리',17,42]],
    marks:[[0,'가시'],[1,'섬광'],[5,'분리'],[8,'회전'],[14,'착지'],[17,'반동'],[25,'잔해'],[36,'서리']],
    reading:'오른쪽은 고리부터 파편과 냉기까지 함께 움직입니다. 각도를 바꾸면 그 장면에서 멈춥니다. 재생을 눌러 움직임을 비교하세요.',
    notes:[
      ['0번 · 가시','0°와 90°를 번갈아 보세요. 옆에서 보던 긴 결정의 앞뒤 기울기와 두께가 위에서 보입니다.'],
      ['5~17번 · 파쇄','한 조각을 골라 회전하는 면과 모서리를 따라가 보세요. 같은 프레임에서 각도를 바꿔도 바닥에 닿는 순간은 같습니다.'],
      ['25번 · 잔해','0°에서는 바닥이 한 줄로 모이고 90°에서는 앞뒤로 펼쳐집니다. 냉기를 끄면 접촉 그림자와 조각만 볼 수 있습니다.']
    ]
  },
  burstAngle:{
    labels:['2차 · 기존 고리','2차 · 각도 조절'],
    question:'같은 크기의 고리를 어느 각도로 내려다볼 때 한 줄로 떨어지는 파편과 잘 이어지나요?',
    ranges:[['고리의 퍼짐',0,12],['고리와 착지',3,21]],
    marks:[[1,'섬광'],[3,'분리'],[5,'퍼짐'],[8,'고리'],[12,'최대 폭'],[17,'반동'],[25,'잔해']],
    reading:'각도를 조절하면 고리가 보이는 장면에서 멈춥니다. 재생을 눌러 파편이 착지할 때까지 비교하세요.',
    notes:[
      ['같은 너비','양쪽 모두 가로 지름이 96px에서 124px까지 커집니다. 왼쪽은 세로 지름이 24px로 고정됩니다.'],
      ['오른쪽 고리만 조절','0°는 옆에서 본 선이고 90°는 위에서 본 원입니다. 낮은 각도는 슬라이더에서 방향키로 1°씩 비교하세요.'],
      ['같은 착지','양쪽 모두 2차의 파편과 반동을 유지합니다. 기본 반사와 냉기를 켜 두면 고리가 사라진 17번부터 두 화면이 같습니다.']
    ]
  },
  burstSide:{
    labels:['2차 · 기존 고리','2차 · 횡스크롤용 작은 고리'],
    question:'작은 고리가 바닥을 따라 퍼지고, 그 자리에 얼음이 떨어지는 느낌이 드나요?',
    ranges:[['고리의 퍼짐',0,12],['고리와 착지',3,21]],
    marks:[[1,'섬광'],[3,'작은 고리'],[5,'퍼짐'],[8,'양끝'],[14,'착지'],[17,'반동'],[25,'잔해']],
    reading:'양쪽 모두 2차입니다. 오른쪽은 바닥 고리만 낮고 작게 그렸습니다. ‘고리와 착지’를 반복하면 파편이 떨어지는 위치와 비교할 수 있습니다.',
    notes:[
      ['0~3번 · 시작','가시가 갈라질 때 밑동 바로 아래에서 고리가 보이는지 확인하세요.'],
      ['4~9번 · 퍼짐','오른쪽 고리는 높이를 네 칸 안에 유지합니다. 가운데가 먼저 옅어지고 양끝이 바닥을 따라 퍼집니다.'],
      ['10~25번 · 착지','파편이 튀고 멈추는 바닥과 고리의 높이가 이어지는지 보세요. 기본 설정에서는 17번부터 두 화면이 같습니다.']
    ]
  },
  burst3:{
    labels:['2차 · 한 줄에 착지','3차 · 고리 안에 퍼지는 잔해'],
    question:'고리가 사라진 뒤에도 파편이 같은 바닥 위에 놓여 보이나요?',
    ranges:[['고리와 첫 착지',4,18],['착지와 반동',8,29],['잔해와 서리',17,42]],
    marks:[[1,'섬광'],[8,'고리'],[14,'착지'],[17,'반동'],[22,'앞뒤 간격'],[25,'잔해'],[36,'서리']],
    reading:'같은 조각이 같은 순간에 부딪힙니다. 14번에서 고리의 앞뒤 폭을 보고, 22번과 25번에서 잔해가 퍼진 범위를 비교하세요.',
    notes:[
      ['0~8번 · 바닥의 각도','두 그림은 같은 고리로 시작합니다. 3차의 조각은 날아갈 때부터 화면 앞뒤로도 퍼집니다.'],
      ['9~21번 · 착지','앞쪽 조각은 아래로, 뒤쪽 조각은 위로 떨어져 보입니다. 각 조각이 닿은 자리에 작은 얼음과 냉기가 남습니다.'],
      ['22~42번 · 잔해','고리가 사라진 뒤에도 같은 시점이 유지되는지 보세요. 오른쪽의 냉기와 서리를 끄면 조각의 배치와 접촉 그림자가 남습니다.']
    ]
  },
  burst2:{
    labels:['1차 · 축소하며 소멸','2차 · 충돌과 반동'],
    question:'떨어진 조각이 지면에서 튀고 부서질 때 얼음의 무게가 느껴지나요?',
    ranges:[['같은 시간',0,21],['분리와 회전',0,12],['착지와 반동',8,29],['잔해와 서리',22,53]],
    marks:[[1,'섬광'],[4,'분리'],[8,'회전'],[14,'착지'],[17,'반동'],[25,'잔해'],[36,'서리']],
    reading:'왼쪽은 21번에서 끝납니다. 두 그림을 같은 시간만큼만 보려면 ‘같은 시간’을 선택하세요. 착지 시점은 조각과 시드에 따라 달라집니다.',
    notes:[
      ['0~7번 · 결정의 분리','1차와 2차는 처음 두 장이 같습니다. 2차에서는 조각이 뒤집힐 때 빛을 받는 면이 어떻게 바뀌는지 보세요.'],
      ['8~21번 · 착지와 반동','17번은 첫 분리에서 0.5초가 지난 장면입니다. 큰 조각이 닿은 자리에 작은 파편과 냉기가 생기는지 확인하세요.'],
      ['22~53번 · 잔해와 서리','오른쪽만 재생됩니다. 조각이 바닥에서 미끄러지고 기울다가 잘게 부서지는 과정을 보세요.']
    ]
  },
  burst:{
    labels:['5-4 원본 · 지면 폭발','1차 · 가시에서 갈라지는 파편'],
    question:'폭발 순간, 솟아 있던 가시가 그대로 깨져 나가는 느낌이 드나요?',
    ranges:[['결정 분리',0,7],['파편과 냉기',5,20]],
    marks:[[0,'결정'],[1,'섬광'],[3,'분리'],[7,'회전'],[12,'낙하'],[17,'잔류']],
    reading:'두 그림의 지면 고리와 중앙 섬광은 같은 시간에 나옵니다. 오른쪽의 냉기를 끄면 파편 아래에 남는 옅은 서리의 역할을 비교할 수 있습니다.',
    notes:[
      ['0~1번 · 결정면','가시의 흰 끝과 짙은 옆면이 섬광 속에서도 구분되는지 보세요.'],
      ['2~7번 · 파편의 출발점','원본은 중심에서 파편이 날아갑니다. 시안은 가시마다 비스듬하게 잘린 조각이 제자리에서 떨어집니다.'],
      ['8~20번 · 낙하와 냉기','회전하는 조각에 밝은 변이 남는지, 지면 가까운 냉기가 파편보다 먼저 눈에 띄는지 확인하세요.']
    ]
  },
  shatterView:{
    labels:['원본 · 얼음 블록 파쇄','2차 · 이전 기준작'],
    question:'왼쪽에서 퍼진 금을 따라 얼음이 갈라지고, 두께가 있는 조각이 바닥에 튀어 오르나요?',
    ranges:[['반사와 균열',0,18],['균열과 분리',12,28],['반동과 잔해',26,62]],
    marks:[[5,'반사'],[8,'피격'],[17,'균열'],[19,'예고'],[21,'분리'],[26,'회전'],[36,'반동'],[45,'잔해']],
    reading:'오른쪽만 시점이 바뀝니다. 17번의 금과 21번의 절단면을 비교한 뒤 26번과 45번에서 각도를 바꿔 보세요.',
    notes:[
      ['5~17번 · 반사와 금','반사가 윗면을 지나가고, 왼쪽을 맞은 자리부터 금이 퍼집니다. 탑뷰에서는 윗면의 균열을 따라가 보세요.'],
      ['19~26번 · 분리','흰색 예고가 끝나면 갈라진 면이 벌어집니다. 가산광을 끄고 ¼ 속도로 보면 원래 겉면이 어느 조각에 남았는지 보입니다.'],
      ['36~62번 · 착지','옆에서 반동을 보고 위에서 앞뒤 간격을 비교하세요. 냉기와 서리를 끄면 바닥에 닿는 모서리와 그림자가 남습니다.']
    ]
  },
  shatter:{
    labels:['원본 · 얼음 블록 파쇄','1차 · 결정면과 파편 반사'],
    question:'빛이 지나간 뒤에도 단단한 면이 남고, 깨진 조각에도 같은 얼음의 질감이 보이나요?',
    ranges:[['반사와 균열',0,18],['파쇄 순간',16,36],['낙하와 소멸',32,83]],
    marks:[[5,'반사'],[14,'균열'],[19,'예고'],[21,'분리'],[26,'회전'],[43,'낙하']],
    reading:'양쪽의 균열, 파편 궤적과 빛은 같습니다. 오른쪽은 면을 다시 칠했습니다. 가산광을 끄고 2배로 확대하면 작은 파편의 그늘이 잘 보입니다.',
    notes:[
      ['0~7번 · 빛의 이동','블록의 앞면을 빛이 사선으로 가로지릅니다. 반사가 지나간 다음 윗면과 옆면의 깊이를 비교하세요.'],
      ['8~20번 · 균열과 예고','왼쪽에서 시작한 균열이 얼마나 또렷한지 보세요. 19·20번의 흰색 예고는 원본과 같습니다.'],
      ['21번 이후 · 파편의 면','큰 조각이 회전할 때 밝은 면과 그늘이 함께 돌아갑니다. 같은 조각을 양쪽에서 따라가 보세요.']
    ]
  }
};

const $=id=>document.getElementById(id);
const canvases=[...document.querySelectorAll('.pair canvas')];
const pair=document.querySelector('.pair');
const slider=$('frame'),speed=$('speed'),input=$('seed'),range=$('range'),pairing=$('pairing');
let key,topic,compareViews,study,ranges,backgrounds,image,n,first,last,playing,origin,start;
const query=new URLSearchParams(location.search);
let seed=parseSeed(query.get('seed'))??53;
const {slider:angle,sync:syncAngle}=bindStudyAngle($('ringControls'),previewAngle,saveComparison);
const reference=$('reference'),blockPair=$('blockPair');
blockPair.value=query.get('block')??'view';
if(!blockPair.value)blockPair.value='view';
let blockAngle=studyAngle(query.get('blockAngle'),defaultViewAngle);
pairing.value=query.get('pair')??'view';
if(!pairing.value)pairing.value='view';
reference.value=query.get('ref')==='second'?'second':'third';
const angles={view:defaultViewAngle,compareView:85,side:defaultRingAngle};
const initialAngle=query.get('angle');
if(Object.hasOwn(angles,pairing.value))angles[pairing.value]=studyAngle(initialAngle,angles[pairing.value]);
let enlarged=false;
const autoplay=!matchMedia('(prefers-reduced-motion: reduce)').matches;

function show(index){
  n=index;
  const mode=$('mode').value,background=$('background').value;
  pair.classList.toggle('bright',background==='bright');
  pair.classList.toggle('arena',background==='arena');
  $('ended').hidden=key!=='burst2'||n<study.referenceLength;
  const left=key==='shatterView'&&blockPair.value==='compare2'?'first':compareViews?'view1':reference.value;
  const frames=study.read(n,{shine:$('shine').checked,mist:$('mist').checked,
    original:pairing.value==='second',angle:angle.valueAsNumber,reference:left});
  frames.forEach((f,i)=>{
    const data=image.data;
    composite(f,data,backgrounds[background],mode==='full'?1:0);
    if(mode==='mono'){
      for(let k=0;k<data.length;k+=4)data[k]=data[k+1]=data[k+2]=.2126*data[k]+.7152*data[k+1]+.0722*data[k+2];
    }
    canvases[i].getContext('2d').putImageData(image,0,0);
  });
  slider.value=n;
  $('counter').textContent=n+' / '+last;
  for(const b of $('marks').children)b.setAttribute('aria-pressed',String(!playing&&Number(b.dataset.frame)===n));
}

function play(active){
  playing=active;
  origin=n;
  start=performance.now();
  $('play').textContent=playing?'일시정지':'재생';
}
function seek(i){
  play(false);
  show(i);
}
function tick(time){
  if(playing){
    // Both canvases follow a single clock. The slight rest belongs to
    // the viewer only and never inserts frames into the selected interval.
    const length=last-first+1,rate=study.fps*Number(speed.value);
    const rest=range.selectedIndex===0?Math.round(.4*rate):0;
    const elapsed=Math.floor(Math.max(0,time-start)*rate/1000);
    const index=first+Math.min(length-1,(origin-first+elapsed)%(length+rest));
    if(index!==n)show(index);
  }
  requestAnimationFrame(tick);
}

function fit(){
  const available=Math.min(...canvases.map(c=>c.parentElement.clientWidth));
  const canDouble=available>=study.width*2;
  const scale=enlarged&&canDouble?2:1;
  $('scale').hidden=!canDouble;
  $('scale').textContent=scale===1?'2배 확대':'1배로 보기';
  $('scale').setAttribute('aria-pressed',String(scale>1));
  $('settings').textContent=scale+'배 · '+study.fps+'fps · '+study.length+'장';
  for(const c of canvases)c.style.width=study.width*scale+'px';
}

function interval(active=autoplay){
  [,first,last]=ranges[range.selectedIndex];
  slider.min=first;
  slider.max=last;
  $('marks').replaceChildren();
  for(const [i,name] of topic.marks){
    if(i<first||i>last)continue;
    const b=document.createElement('button');
    b.textContent=name+' '+i;
    b.dataset.frame=i;
    b.onclick=()=>seek(i);
    $('marks').append(b);
  }
  n=first;
  play(active);
  show(n);
}

function openTopic(keepFrame=false){
  const chapter=location.hash==='#shatter'?'shatter':'burst';
  $('guide').href='./ice-guide.html#'+(chapter==='shatter'?'block':'burst');
  pairing.hidden=chapter==='shatter';
  blockPair.hidden=chapter!=='shatter';
  const pairs={view:'burstView',compareView:'burstView',first:'burst',second:'burst2',compare2:'burst2',compare3:'burst3',side:'burstAngle',small:'burstSide'};
  key=chapter==='burst'?pairs[pairing.value]:blockPair.value==='first'?'shatter':'shatterView';
  compareViews=key==='burstView'&&pairing.value==='compareView';
  const saved=keepFrame&&!playing&&!compareViews?n:null;
  topic=compareViews?topics.compareView:topics[key];
  study=iceImpact(key,seed);
  for(const link of $('chapters').children){
    if(link.hash==='#'+chapter)link.setAttribute('aria-current','page');
    else link.removeAttribute('aria-current');
  }
  const {width,height,ground}=study;
  backgrounds=studyBackgrounds(width,height,ground);
  image=new ImageData(width,height);
  for(const c of canvases){c.width=width;c.height=height}
  $('leftLabel').textContent=key==='burst2'&&pairing.value==='second'?topics.burst.labels[0]:topic.labels[0];
  $('rightLabel').textContent=topic.labels[1];
  $('question').textContent=topic.question;
  $('reading').textContent=topic.reading;
  reference.hidden=key!=='burstView'||compareViews;
  $('layers').querySelector('strong').textContent=compareViews?'양쪽 공통':'오른쪽 그림';
  $('ringControls').hidden=!['burstAngle','burstView','shatterView'].includes(key);
  if(!$('ringControls').hidden){
    angle.value=key==='shatterView'?blockAngle:angles[pairing.value];
    $('angleLabel').textContent=compareViews?'양쪽 시점':key==='burstAngle'?'오른쪽 고리 각도':'내려다보는 각도';
    $('ringControls').querySelector('[role="group"]').setAttribute('aria-label',compareViews?'양쪽 시점 선택':'오른쪽 시점 선택');
    updateAngle();
  }
  $('cold').hidden=key==='shatter';
  $('notes').replaceChildren();
  for(const [title,detail] of topic.notes){
    const li=document.createElement('li'),b=document.createElement('b');
    b.textContent=title;
    li.append(b,detail);
    $('notes').append(li);
  }
  ranges=[['전체 반복',0,study.length-1],...topic.ranges];
  range.replaceChildren(...ranges.map(([name,a,b])=>new Option(name+' · '+a+'~'+b)));
  range.selectedIndex=compareViews?1:0;
  fit();
  interval(autoplay&&!compareViews);
  if(saved!==null)seek(Math.min(saved,last));
}

function updateAngle(){
  if(compareViews){
    $('leftLabel').textContent=topic.labels[0]+' · '+angle.value+'°';
    $('rightLabel').textContent=topic.labels[1]+' · '+angle.value+'°';
  }else if(key==='shatterView'){
    $('leftLabel').textContent=blockPair.value==='compare2'?topics.shatter.labels[1]:topic.labels[0];
    $('rightLabel').textContent=topic.labels[1]+' · '+angle.value+'°';
  }else if(key==='burstView'){
    $('leftLabel').textContent=reference.value==='second'?topics.burst3.labels[0]:topic.labels[0];
    $('rightLabel').textContent='공통 시점 · '+angle.value+'°';
  }
  syncAngle();
}
function saveComparison(){
  const url=new URL(location.href);
  if(location.hash==='#shatter'){
    url.searchParams.set('block',blockPair.value);
    if(blockPair.value==='first')url.searchParams.delete('blockAngle');
    else url.searchParams.set('blockAngle',blockAngle);
    history.replaceState(null,'',url);
    return;
  }
  url.searchParams.set('pair',pairing.value);
  if(Object.hasOwn(angles,pairing.value))url.searchParams.set('angle',angles[pairing.value]);
  else url.searchParams.delete('angle');
  if(pairing.value==='view'&&reference.value==='second')url.searchParams.set('ref','second');
  else url.searchParams.delete('ref');
  history.replaceState(null,'',url);
}
function previewAngle(){
  if(key==='shatterView')blockAngle=angle.valueAsNumber;
  else angles[pairing.value]=angle.valueAsNumber;
  updateAngle();
  seek(key==='burstAngle'&&n>12?5:n);
}
reference.onchange=()=>{updateAngle();saveComparison();show(n)};

function setSeed(value){
  seed=value;
  input.value=seed;
  input.setCustomValidity('');
  study=iceImpact(key,seed);
  const url=new URL(location.href);
  url.searchParams.set('seed',seed);
  history.replaceState(null,'',url);
  play(playing);
  show(n);
}
input.value=seed;
input.oninput=()=>input.setCustomValidity('');
$('seeds').onsubmit=e=>{
  e.preventDefault();
  const value=parseSeed(input.value);
  if(value===null){
    input.setCustomValidity('0부터 4294967295까지 정수로 입력하세요.');
    input.reportValidity();
  }else setSeed(value);
};
$('random').onclick=()=>setSeed(randomSeed(seed));
$('scale').onclick=()=>{enlarged=!enlarged;fit()};
$('prev').onclick=()=>seek(n===first?last:n-1);
$('next').onclick=()=>seek(n===last?first:n+1);
$('play').onclick=()=>{play(!playing);show(n)};
slider.oninput=()=>seek(Number(slider.value));
speed.onchange=()=>play(playing);
range.onchange=()=>interval();
pairing.onchange=blockPair.onchange=()=>{
  saveComparison();
  openTopic(true);
};
for(const id of ['mode','background','shine','mist'])$(id).onchange=()=>show(n);
window.addEventListener('hashchange',()=>openTopic());
openTopic();
new ResizeObserver(fit).observe(canvases[0].parentElement);
requestAnimationFrame(tick);
