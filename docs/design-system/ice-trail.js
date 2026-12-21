import {iceTrailStudy} from '../../tools/material-research/ice-trail.js';
import {fps,reach} from '../../tools/material-research/combinations/forms.js';
import {composite} from '../../upstream/src/core/fx.js';
import {parseSeed,randomSeed} from '../../src/core/seed.js';

const $=id=>document.getElementById(id);
const routes={
  solo:[[3,'앞면'],[7,'두께'],[11,'꼬리'],[17,'바탕']],
  normal:[[5,'출발'],[12,'연장'],[21,'반사'],[32,'이동']],
  bend:[[15,'상승'],[20,'첫 굽이'],[26,'두 번째 굽이'],[33,'하강']]
};
const frame=$('frame'),speed=$('speed'),input=$('seed'),pairing=$('pairing');
const canvases=[...document.querySelectorAll('canvas')];
const tile=document.createElement('canvas'),ctx=tile.getContext('2d');
const pressed=id=>$(id).getAttribute('aria-pressed')==='true';
const press=(id,value)=>$(id).setAttribute('aria-pressed',String(value));
let route,study,n,scale,playing,start,origin,image;
const query=new URLSearchParams(location.search);
let seed=parseSeed(query.get('seed'))??53;
pairing.value=query.get('pair')??'frost';
if(!pairing.value)pairing.value='frost';
let left,right;
input.value=seed;
const coldIntro=$('intro').textContent;
const chillIntro='4차는 3차의 냉기를 지나온 자리에 남기고 아래로 가라앉게 바꿨습니다. 색은 얼음 팔레트의 세 단계로 정리하고 결정과 한 칸 띄웠습니다.';

function selectPaint(){
  const frost=pairing.value==='frost',chill=pairing.value==='chill',detail=pressed('glint');
  $('coldNotes').hidden=!frost;
  $('chillNotes').hidden=!chill;
  $('steadyNotes').hidden=frost||chill;
  $('intro').textContent=frost?coldIntro:chill?chillIntro:'잔상 앞부분의 두께와 반사를 비교해 보세요. 2차는 앞쪽 결정의 모양을 고정했습니다.';
  if(chill){
    left=detail?'cold':'frost';
    right=detail?'chill':'fourth';
    $('whole').textContent='전체 비교';
    $('glint').textContent='냉기만 보기';
    $('leftLabel').textContent=detail?'3차 · 냉기와 서리만':'3차 기준작 · 냉기와 서리';
    $('rightLabel').textContent=detail?'4차 · 냉기와 서리만':'4차 · 공중에 남는 냉기';
  }else if(frost){
    left='steady';
    right=detail?'cold':'frost';
    $('whole').textContent='전체 비교';
    $('glint').textContent='냉기만 보기';
    $('leftLabel').textContent='2차 · 앞부분 고정';
    $('rightLabel').textContent=detail?'3차 · 냉기와 서리만':'3차 기준작 · 냉기와 서리';
  }else if(pairing.value==='steady'){
    left=detail?'planes':'candidate';
    right=detail?'steadyPlanes':'steady';
    $('whole').textContent='반사 켬';
    $('glint').textContent='양쪽 반사 끔';
    $('leftLabel').textContent='1차 · 기존 시안';
    $('rightLabel').textContent='2차 · 앞부분 고정';
  }else{
    const first=pairing.value==='first',version=first?'1차':'2차';
    left=detail?(first?'planes':'steadyPlanes'):'original';
    right=first?'candidate':'steady';
    $('whole').textContent='원본과 시안';
    $('glint').textContent='반사만 비교';
    $('leftLabel').textContent=detail?version+' · 반사 끔':'5-4 원본';
    $('rightLabel').textContent=detail?version+' · 반사 켬':first?'1차 · 기존 시안':'2차 · 앞부분 고정';
  }
}

function draw(canvas,sample,key){
  const target=canvas.getContext('2d');
  const mono=pressed('mono'),bright=pressed('light');
  const bg=mono?(bright?'#e6e6e6':'#161616'):(bright?'#ece5dc':'#101722');
  target.fillStyle=bg;
  target.fillRect(0,0,canvas.width,canvas.height);
  if(!sample)return;
  const f=sample[key];
  if(tile.width!==f.w||tile.height!==f.h){
    tile.width=f.w;
    tile.height=f.h;
    image=ctx.createImageData(f.w,f.h);
  }
  const data=image.data;
  composite(f,data,mono?(bright?0xe6e6e6:0x161616):(bright?0xdce5ec:0x221710),0);
  if(mono){
    for(let i=0;i<data.length;i+=4){
      data[i]=data[i+1]=data[i+2]=.2126*data[i]+.7152*data[i+1]+.0722*data[i+2];
    }
  }
  ctx.putImageData(image,0,0);
  // At 1x both flight views use fixed world coordinates. Zoom tracks the
  // attachment so the whole wake fits, including the older part of a turn.
  const track=route==='solo'||scale>1;
  const x=track?reach/2:sample.point.x-213;
  const y=track?0:sample.point.y-(route==='normal'?135:107);
  target.imageSmoothingEnabled=false;
  target.drawImage(tile,Math.round(canvas.width/2+(x-sample.pivot.x)*scale),
    Math.round(canvas.height/2+(y-sample.pivot.y)*scale),f.w*scale,f.h*scale);
}
function show(i){
  n=i;
  const sample=study.read(n);
  draw(canvases[0],sample,left);
  draw(canvases[1],sample,right);
  frame.value=n;
  $('counter').textContent=n+' / '+(study.length-1);
  for(const b of $('marks').children)b.setAttribute('aria-pressed',String(!playing&&n===Number(b.dataset.frame)));
}
function fit(){
  const max=Math.min(route==='bend'?3:4,Math.floor(canvases[0].clientWidth/96));
  scale=pressed('scale')?Math.max(1,max):1;
  $('scale').hidden=max<2;
  $('scale').textContent=scale===1?max+'배 확대':'1배로 보기';
  for(const c of canvases){
    const height=Math.max(140,scale*(route==='bend'?108:46));
    if(c.width!==c.clientWidth)c.width=c.clientWidth;
    if(c.height!==height)c.height=height;
    c.style.height=c.height+'px';
  }
  $('reading').textContent=scale>1&&route!=='solo'
    ?'확대 중에는 부착점을 따라갑니다. 1배로 돌아가면 화면에서 이동하는 실제 거리를 볼 수 있습니다.'
    :right==='chill'?'양쪽 모두 냉기와 서리만 보여 줍니다. 직선 이동 1배에서 왼쪽은 구체를 따라가고 오른쪽은 제자리에 머뭅니다.'
    :right==='fourth'?'먼저 직선 이동을 1배 정속으로 보세요. 4차의 냉기는 생긴 자리에 남아 가라앉고, 구체만 앞으로 빠져나갑니다.'
    :right==='cold'?'왼쪽은 2차 잔상입니다. 오른쪽은 같은 순간에 3차에서 추가한 냉기와 서리만 보여 줍니다.'
    :right==='frost'?'먼저 1배 정속으로 보세요. 반사가 지나간 뒤에도 결정 주변의 냉기가 자연스럽게 이어지는지 확인할 수 있습니다.'
    :pairing.value==='steady'&&route==='solo'?'오른쪽 끝이 부착점입니다. 확대하고 3번과 7번을 누르면 두께 변화를 비교할 수 있습니다.'
    :pairing.value==='steady'?'앞부분의 두께와 뒤쪽 꼬리가 이동 방향을 따라 이어지는지 보세요. 두 그림은 같은 경로를 사용합니다.'
    :pressed('glint')?'왼쪽은 시안에서 이동 반사만 뺀 그림입니다. 같은 시점에 반사가 면과 꼬리의 흐름을 어떻게 바꾸는지 보세요.'
    :'번호를 누르면 그 장면에서 멈춥니다. 양쪽의 시드와 속도, 이동 경로가 같습니다.';
  show(n);
}
function play(active){
  playing=active;
  start=performance.now();
  origin=n;
  $('play').textContent=playing?'일시정지':'재생';
}
function tick(now){
  if(playing){
    const step=Math.floor(Math.max(0,now-start)*fps*Number(speed.value)/1000);
    const next=(origin+step)%study.length;
    if(next!==n)show(next);
  }
  requestAnimationFrame(tick);
}
function seek(i){
  play(false);
  show(i);
}
function choose(){
  const key=location.hash.slice(1);
  route=Object.hasOwn(routes,key)?key:'solo';
  study=iceTrailStudy(seed,route);
  for(const a of $('chapters').children){
    if(a.hash==='#'+route)a.setAttribute('aria-current','page');
    else a.removeAttribute('aria-current');
  }
  $('marks').replaceChildren();
  for(const [i,label] of routes[route]){
    const b=document.createElement('button');
    b.dataset.frame=i;
    b.textContent=label+' '+i;
    b.onclick=()=>seek(i);
    $('marks').append(b);
  }
  frame.max=study.length-1;
  n=routes[route][0][0];
  selectPaint();
  play(!matchMedia('(prefers-reduced-motion: reduce)').matches);
  fit();
}
for(const id of ['whole','glint','mono','light','scale']){
  $(id).onclick=()=>{
    if(id==='whole'||id==='glint'){
      press('whole',id==='whole');
      press('glint',id==='glint');
      selectPaint();
    }else press(id,!pressed(id));
    fit();
  };
}
pairing.onchange=()=>{
  press('whole',true);
  press('glint',false);
  const url=new URL(location.href);
  url.searchParams.set('pair',pairing.value);
  history.replaceState(null,'',url);
  selectPaint();
  fit();
};
$('play').onclick=()=>{play(!playing);show(n)};
frame.oninput=()=>seek(Number(frame.value));
speed.onchange=()=>play(playing);
function applySeed(value){
  input.setCustomValidity('');
  seed=value;
  input.value=seed;
  const url=new URL(location.href);
  url.searchParams.set('seed',seed);
  history.replaceState(null,'',url);
  study=iceTrailStudy(seed,route);
  show(n);
  play(playing);
}
$('random').onclick=()=>applySeed(randomSeed(seed));
input.oninput=()=>input.setCustomValidity('');
$('seeds').onsubmit=e=>{
  e.preventDefault();
  const next=parseSeed(input.value);
  if(next===null){
    input.setCustomValidity('0부터 4294967295까지의 정수를 입력하세요.');
    input.reportValidity();
  }else applySeed(next);
};
window.addEventListener('hashchange',choose);
choose();
new ResizeObserver(fit).observe(canvases[0]);
requestAnimationFrame(tick);
