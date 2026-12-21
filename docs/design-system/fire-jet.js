import {composite} from '../../upstream/src/core/fx.js';
import {parseSeed} from '../../src/core/seed.js';
import {fireJet,nozzle,loop,turn,stop,last} from '../../tools/material-research/fire-jet.js';

const segments={
  full:['전체 재생',0,last,'점화부터 마지막 연기까지','분출구의 좁은 불이 끝으로 갈수록 넓어지고, 방향을 바꾼 뒤에도 먼저 나온 불이 자연스럽게 남나요?'],
  start:['점화',0,45,'분출구에서 시작하는 불길','불이 한꺼번에 나타나는지, 좁은 시작점에서 먼 곳까지 차례로 번지는지 보세요.'],
  loop:['지속 분사',loop,turn-1,'유지 구간 · 3.2초 반복','밝은 결이 앞으로 흐르고 끝에서 위로 말리나요? 191번에서 96번으로 돌아갈 때 흐름을 보세요.'],
  turn:['방향 전환',turn-9,stop-1,'위로 20°에서 아래로 14°까지','224번에서 새 불길과 이전 방향으로 나아가는 불끝을 비교하세요.'],
  end:['분사 중단',stop-12,last,'분사를 멈춘 뒤 남는 열','분출구가 빈 뒤 먼 불길부터 연기까지 얼마나 오래 남는지 보세요.']
};
const $=id=>document.getElementById(id);
const query=new URLSearchParams(location.search);
const reference='second';
const guideNotes={
  full:'분출구에 붙은 흰 중심에서 시작합니다. 방향을 바꾸면 먼저 나온 불은 이전 방향으로 이어지고, 공급이 끊기면 잔열이 갈라진 뒤 연기가 남습니다.',
  start:'0번의 밝은 점에서 18번까지 불길이 뻗습니다. 가느다란 시작점과 넓게 갈라지는 불끝을 구분합니다.',
  loop:'96~191번의 불결과 연기를 함께 반복합니다. 191번에서 96번으로 넘어갈 때 분사의 폭과 흐름이 이어집니다.',
  turn:'239번에 분출구는 아래로 14°를 향합니다. 위로 나간 불끝은 제 방향을 유지하며 짧게 말려 식습니다.',
  end:'264번에 공급을 끊습니다. 분출구가 먼저 비고 278번에는 잔열이 갈라집니다. 불길이 사라진 뒤에도 연기가 떠오릅니다.'
};
const comparisons={
  second:['first',reference,'1차','2차 · 불결과 불끝, 연기','오른쪽 2차를 기준작으로 선택했습니다. 239번의 불끝 높이와 278번의 잔열, 그 뒤에 남는 연기를 비교하세요.'],
  cooling:['first','cooling','1차','냉각 중 불결 보완','분사 중단 뒤 식는 모양만 다릅니다. 272~288번에서 남은 불이 갈라지며 줄어드는지 보세요.'],
  motion:['first','motion','1차','불끝 감속과 냉각 시점 조절','방향 전환 때 불끝 움직임만 바꿨습니다. 230~248번에서 이전 불이 얼마나 위로 휘는지 보세요.'],
  smoke:['both',reference,'2차 불길 · 기존 연기','2차 불길 · 새 연기','같은 불길에서 연기만 바꿨습니다. 밝은 배경에서 248번과 296번을 비교하세요.']
};
const key=Object.hasOwn(segments,query.get('segment'))?query.get('segment'):'full';
const [,lo,hi,title,question]=segments[key];
const controls=['mode','speed','backdrop','layer','view'];
let seed=parseSeed(query.get('seed'))??53,study=fireJet(seed);
let n,start,time,playing;
$('title').textContent=title;
$('seed').value=seed;
$('loop').checked=query.get('loop')!=='0';
$('frame').min=lo;
$('frame').max=hi;
// Historical comparisons stored the segment but omitted the original view.
if(!query.has('view')&&['segment','frame','layer','speed','mode','backdrop','zoom','loop'].some(k=>query.has(k))){
  $('view').value='original';
}
for(const id of controls){
  const el=$(id);
  if(Array.from(el.options).some(o=>o.value===query.get(id)))el.value=query.get(id);
}
const originalNote=$('reading').textContent;
const layerNames=['모두 보기','불길만','불티와 연기만'];
const pairBox=document.querySelector('.pair');
const rightFigure=$('right').closest('figure');
let single;
function caption(id,text,selected){
  const label=$(id);
  label.textContent=text;
  if(selected){
    const badge=document.createElement('strong');
    badge.className='chosen';
    badge.textContent='기준작';
    label.prepend(badge);
  }
}
function describe(){
  const view=$('view').value,pair=comparisons[view];
  single=view==='guide'||view==='example';
  pairBox.classList.toggle('single',single);
  if(single)rightFigure.remove();
  else if(!rightFigure.isConnected)pairBox.append(rightFigure);
  const scope=single?'2차':pair?'양쪽':'1차';
  $('layer').setAttribute('aria-label',scope+' 표시 요소');
  for(const o of $('layer').options)o.textContent=scope+' · '+layerNames[o.index];
  $('status').textContent=single?'A 화풍 · 2차 기준작':'화염방사기 2차 확정 · 비교 기록';
  $('question').textContent=single?guideNotes[key]:question;
  $('reading').textContent=single?(view==='guide'?
    '정속 1배에서 전체 흐름을 보고, 프레임 버튼으로 불끝과 잔열을 살펴보세요. 표시 요소에서 불길과 분리된 입자를 나눠 볼 수 있습니다.':
    '승인한 2차의 불길과 불티, 연기, 빛을 같은 시간에 재생합니다.'):pair?pair[4]:originalNote;
  caption('leftLabel',single?'화염방사기 2차':pair?pair[2]:'원본 · 분출구와 함께 회전',single);
  if(!single)caption('rightLabel',pair?pair[3]:$('layer').value==='all'?'1차 · 나온 방향으로 계속 진행':
    $('layer').selectedOptions[0].textContent,pair?.[1]===reference);
  document.querySelector('.viewer').setAttribute('aria-label',$('view').selectedOptions[0].textContent);
  $('turnLink').hidden=$('coolLink').hidden=view!=='guide';
}
for(const [name,[label]] of Object.entries(segments)){
  const a=document.createElement('a');
  a.textContent=label;
  a.dataset.segment=name;
  if(key===name)a.setAttribute('aria-current','page');
  $('views').append(a);
}
for(const [at,label] of [[0,'점화'],[6,'분출'],[18,'확장'],[30,'말림'],[96,'유지'],[144,'불결'],[191,'반복 직전'],
  [192,'전환'],[206,'상향'],[224,'교차'],[239,'하향'],[248,'말림'],[256,'수평'],[264,'중단'],[270,'잔열'],[278,'갈래'],[282,'불끝'],[296,'연기'],[last,'끝']]){
  if(at<lo||at>hi)continue;
  const b=document.createElement('button');
  b.textContent=at+' · '+label;
  b.dataset.frame=at;
  b.onclick=()=>seek(at);
  $('marks').append(b);
}

function save(){
  const params=new URLSearchParams({segment:key,seed});
  for(const id of controls)if(id==='view'||$(id).selectedIndex)params.set(id,$(id).value);
  if(!$('loop').checked)params.set('loop',0);
  if(document.body.classList.contains('large'))params.set('zoom',2);
  for(const a of $('views').children){
    const other=new URLSearchParams(params);
    other.set('segment',a.dataset.segment);
    a.href='?'+other;
  }
  if(!playing)params.set('frame',n);
  history.replaceState(null,'','?'+params);
  for(const [id,view] of [['guideLink','guide'],['exampleLink','example'],['compareLink','second']]){
    const link=new URLSearchParams(params);
    link.set('view',view);
    $(id).href='?'+link;
    $(id).hidden=$('view').value===view;
  }
  $('hearth').href='./fire-hearth.html?view=move&seed='+seed;
  $('zones').href='./fire-zones.html?view=standards&seed='+seed;
  $('fireGuide').href='./fire-guide.html?view=jet&seed='+seed;
  $('fire').href='./materials.html?seed='+seed+'#fire';
}

function draw(){
  const mono=$('mode').value==='mono',bright=$('backdrop').value==='light';
  const bg=bright?(mono?0xe6e6e6:0xdce5ec):(mono?0x161616:0x221710);
  const layer=$('layer').value;
  const pair=comparisons[$('view').value];
  const frames=single?[study.read(n,layer,reference)]:pair?
    [study.read(n,layer,pair[0]),study.read(n,layer,pair[1])]:study.pair(n,layer);
  frames.forEach((f,i)=>{
    const canvas=$(i?'right':'left'),ctx=canvas.getContext('2d');
    const img=ctx.createImageData(f.w,f.h),rgba=img.data;
    composite(f,rgba,bg,Number($('mode').value==='color'));
    if(mono)for(let j=0;j<rgba.length;j+=4){
      const v=Math.round(.2126*rgba[j]+.7152*rgba[j+1]+.0722*rgba[j+2]);
      rgba[j]=rgba[j+1]=rgba[j+2]=v;
    }
    canvas.parentElement.style.background=bright?(mono?'#e6e6e6':'#ece5dc'):(mono?'#161616':'#101722');
    ctx.putImageData(img,0,0);
  });
  const deg=Math.round(nozzle(n).angle*180/Math.PI);
  $('stage').textContent=n<8?'점화':n<30?'분출':n<turn?'수평 분사':n<stop?(deg<0?'상향 '+(-deg)+'°':deg>0?'하향 '+deg+'°':'수평 분사'):
    n===stop?'공급 중단':n<stop+30?'잔열':n===last?'종료':'불티와 연기';
  $('frame').value=n;
  $('counter').textContent=n+' / '+hi+'장';
  $('play').textContent=playing?'일시정지':n===hi?'다시 재생':'재생';
  for(const b of $('marks').children)b.setAttribute('aria-pressed',String(!playing&&Number(b.dataset.frame)===n));
}
function seek(value,play=false){
  n=start=Math.max(lo,Math.min(hi,value));
  time=performance.now();
  playing=play;
  draw();
  save();
}
function tick(now){
  if(playing){
    const at=start+Math.floor(Math.max(0,now-time)*.03*Number($('speed').value));
    if(at>=hi&&!$('loop').checked)seek(hi);
    else{
      const next=lo+(at-lo)%(hi-lo+1);
      if(n!==next){n=next;draw()}
    }
  }
  requestAnimationFrame(tick);
}
function zoom(large){
  document.body.classList.toggle('large',large);
  $('zoom').setAttribute('aria-pressed',String(large));
  $('zoom').textContent=large?'1배 복귀':'2배 확대';
}
for(const id of [...controls,'loop'])$(id).onchange=()=>{
  if(id==='view'||id==='layer')describe();
  seek(n,playing);
};
$('zoom').onclick=()=>{zoom(!document.body.classList.contains('large'));save()};
$('prev').onclick=()=>seek(n>lo?n-1:$('loop').checked?hi:lo);
$('next').onclick=()=>seek(n<hi?n+1:$('loop').checked?lo:hi);
$('play').onclick=()=>seek(!playing&&n===hi?lo:n,!playing);
$('restart').onclick=()=>seek(lo,true);
$('frame').oninput=()=>seek($('frame').valueAsNumber);
$('seed').oninput=()=>$('seed').setCustomValidity('');
$('seeds').onsubmit=e=>{
  e.preventDefault();
  const value=parseSeed($('seed').value);
  if(value===null){
    $('seed').setCustomValidity('0부터 4294967295까지의 정수를 입력하세요.');
    $('seed').reportValidity();
    return;
  }
  seed=value;
  study=fireJet(seed);
  seek(n,playing);
};
zoom(query.get('zoom')==='2');
describe();
const mark=parseSeed(query.get('frame'));
seek(mark??lo,mark===null);
requestAnimationFrame(tick);
