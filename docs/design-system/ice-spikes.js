import {composite} from '../../upstream/src/core/fx.js';
import {parseSeed} from '../../src/core/seed.js';
import {fps,frames,studySeed,width,height,x,y} from '../../tools/material-research/ice-analysis.js';
import {spikeStudy} from '../../tools/material-research/ice-spike-paint.js';
import {spikeFourth} from '../../tools/material-research/ice-spike-fourth.js';
import {spikeFifth} from '../../tools/material-research/ice-spike-fifth.js';
import {spikeSculpt} from '../../tools/material-research/ice-spike-sculpt.js';
import {studyBackgrounds} from '../../tools/material-research/analysis-display.js';
import {spikeStage,spikeView} from '../../tools/material-research/ice-spike-view.js';
import {bindStudyAngle,studyAngle} from './view-angle.js';

const $=id=>document.getElementById(id);
const pair=document.querySelector('.pair');
const intro=$('intro').textContent;
const backgrounds=studyBackgrounds(width,height,96);
const frame=$('frame'),mode=$('mode'),speed=$('speed'),palette=$('palette'),pairing=$('pairing');
// Each reader owns its buffers, so the two sides never overwrite each other.
const reference='5차 · 4차 + 강한 반사';
const pairs={
  view:[reference,'시점 3차',(n,probe)=>[read5(n,probe).variant,readView(n,angle.valueAsNumber,probe)]],
  compareView3:['시점 2차','시점 3차',(n,probe)=>[readSecondView(n,angle.valueAsNumber,probe),readView(n,angle.valueAsNumber,probe)]],
  compareView:['시점 1차','시점 2차',(n,probe)=>[readFirstView(n,angle.valueAsNumber,probe),readSecondView(n,angle.valueAsNumber,probe)]],
  fifth:['원본',reference,(n,probe)=>{const {original,variant}=read5(n,probe);return [original,variant]}],
  compare5:['4차 · 두 면 정리',reference,(n,probe)=>[read4(n,probe).variant,read5(n,probe).variant]],
  versus5:[reference,'Gemini · 결정 조형',(n,probe)=>[read5(n,probe).variant,readG(n,probe).variant]],
  gemini:['원본','Gemini · 결정 조형',(n,probe)=>{const {original,variant}=readG(n,probe);return [original,variant]}],
  compare4:['4차 · 두 면 정리','Gemini · 결정 조형',(n,probe)=>[read4(n,probe).variant,readG(n,probe).variant]],
  fourth:['원본','4차 · 두 면 정리',(n,probe)=>{const {original,variant}=read4(n,probe);return [original,variant]}],
  rounds:['3차 · 구체 3차 작화','4차 · 두 면 정리',(n,probe)=>[read3(n,probe).variant,read4(n,probe).variant]],
  third:['원본','3차 · 구체 3차 작화',(n,probe)=>{const {original,variant}=read3(n,probe);return [original,variant]}]
};
const chapters={
  all:[0,frames-1,'처음에는 1배 정속으로 보세요. 구간을 누르면 해당 장면만 반복하고, 번호를 누르면 그 순간에 멈춥니다.'],
  growth:[0,22,'양쪽 모두 같은 순서로 솟습니다. 밝은 쪽 모서리와 뒤쪽 가시의 그늘을 비교하세요.'],
  reflection:[15,36,'22번과 30번을 번갈아 보세요. 이동 반사를 끄면 두 시점의 고정된 면을 확인할 수 있습니다.'],
  shatter:[37,frames-1,'41·42번은 깨지기 직전의 흰색 예고입니다. 43번 이후 큰 조각이 회전할 때 면이 어떻게 이어지는지 보세요.']
};
const marks=[[7,'성장'],[22,'정지'],[30,'반사'],[41,'예고'],[43,'분리'],[51,'파편'],[61,'착지']];
const query=new URLSearchParams(location.search);
let seed=parseSeed(query.get('seed'))??studySeed;
let read3=spikeStudy(seed),read4=spikeFourth(seed),read5=spikeFifth(seed),readG=spikeSculpt(seed),n,first,last,playing=false,startFrame,startTime;
let readFirstView=spikeView(seed,false,1),readSecondView=spikeView(seed,false,2),readView=spikeView(seed);
const isSpatial=()=>['view','compareView','compareView3'].includes(pairing.value);
const {slider:angle,sync:syncAngle}=bindStudyAngle($('ringControls'),previewAngle,savePair);
pairing.value=Object.hasOwn(pairs,query.get('pair'))?query.get('pair'):'view';
angle.value=studyAngle(query.get('angle'),pairing.value==='compareView3'?85:45);
$('seed').value=seed;

function picture(canvas){
  const ctx=canvas.getContext('2d');
  let image;
  return f=>{
    if(!image||image.width!==f.w||image.height!==f.h)image=ctx.createImageData(f.w,f.h);
    const bg=pair.classList.contains('bright')?backgrounds.bright:backgrounds.dark;
    composite(f,image.data,bg,['ink','mono'].includes(mode.value)?0:1);
    if(mode.value==='mono'){
      const v=image.data;
      for(let i=0;i<v.length;i+=4)v[i]=v[i+1]=v[i+2]=.2126*v[i]+.7152*v[i+1]+.0722*v[i+2];
    }
    // Pad the untouched fifth reference to the new pivot without scaling it.
    if(f.w!==canvas.width){
      ctx.fillStyle=pair.classList.contains('bright')?'#d8dce3':'#101722';
      ctx.fillRect(0,0,canvas.width,canvas.height);
      ctx.putImageData(image,spikeStage.x-x,spikeStage.y-y);
    }else ctx.putImageData(image,0,0);
  };
}
const [left,right]=[...pair.querySelectorAll('canvas')].map(picture);
function show(index){
  n=index;
  const probe=['body','glint'].includes(mode.value)?mode.value:'control';
  const [a,b]=pairs[pairing.value][2](n,probe);
  left(a);
  right(b);
  frame.value=n;
  $('counter').textContent=n+'번';
  for(const b of $('marks').children)b.setAttribute('aria-pressed',String(!playing&&Number(b.dataset.frame)===n));
}
function play(active){
  playing=active;
  startTime=performance.now();
  startFrame=n;
  $('play').textContent=playing?'일시정지':'재생';
}
function seek(index){
  play(false);
  show(index);
}
function tick(now){
  if(playing){
    const step=Math.floor(Math.max(0,now-startTime)*fps*Number(speed.value)/1000);
    const next=first+(startFrame-first+step)%(last-first+1);
    if(next!==n)show(next);
  }
  requestAnimationFrame(tick);
}
function chapterKey(){
  const hash=location.hash.slice(1);
  return Object.hasOwn(chapters,hash)?hash:'all';
}
function choose(){
  const key=chapterKey();
  const [lo,hi,instructions]=chapters[key];
  first=lo;
  last=hi;
  frame.min=first;
  frame.max=last;
  for(const link of $('chapters').children){
    if(link.hash==='#'+key)link.setAttribute('aria-current','page');
    else link.removeAttribute('aria-current');
  }
  $('marks').replaceChildren();
  for(const [i,name] of marks){
    if(i<lo||i>hi)continue;
    const b=document.createElement('button');
    b.dataset.frame=i;
    b.textContent=name+' '+i;
    b.onclick=()=>seek(i);
    $('marks').append(b);
  }
  reading(instructions);
  show(first);
  play(!matchMedia('(prefers-reduced-motion: reduce)').matches);
}
$('play').onclick=()=>{play(!playing);show(n)};
frame.oninput=()=>seek(Number(frame.value));
speed.onchange=()=>play(playing);
mode.onchange=()=>show(n);
for(const [id,name] of [['light','bright'],['zoom','large']]){
  $(id).onclick=()=>{
    const active=pair.classList.toggle(name);
    $(id).setAttribute('aria-pressed',String(active));
    if(id==='zoom')$(id).textContent=active?'1배로 보기':'2배 확대';
    else show(n);
  };
}
function rebuild(){
  read3=spikeStudy(seed,palette.checked);
  read4=spikeFourth(seed,palette.checked);
  read5=spikeFifth(seed,palette.checked);
  readG=spikeSculpt(seed,palette.checked);
  readFirstView=spikeView(seed,palette.checked,1);
  readSecondView=spikeView(seed,palette.checked,2);
  readView=spikeView(seed,palette.checked);
  show(n);
  play(playing);
}
function reading(instructions){
  const tip=isSpatial()?' 각도를 바꾸면 현재 장면에서 멈춥니다.':'';
  $('reading').textContent=first+'~'+last+'번 · '+instructions+tip;
}
function captions(){
  const [a,b]=pairs[pairing.value];
  for(const [id,name] of [['leftLabel',a],['rightLabel',b]]){
    $(id).textContent=isSpatial()&&name!==reference?name+' · '+angle.value+'°':name;
    $(id).classList.toggle('reference',name===reference);
  }
}
function previewAngle(){
  captions();
  seek(n);
}
function label(){
  const spatial=isSpatial(),both=spatial&&pairing.value!=='view';
  pair.classList.toggle('spatial',spatial);
  $('ringControls').hidden=!spatial;
  $('angleLabel').textContent=both?'양쪽 시점':'오른쪽 시점';
  $('ringControls').querySelector('[role="group"]').setAttribute('aria-label',both?'양쪽 시점 선택':'오른쪽 시점 선택');
  $('intro').textContent=pairing.value==='compareView3'?'정지 22번에서 80~90°로 돌려 보세요. 오른쪽은 가시 끝으로 갈수록 윗면이 가늘어집니다. 70°까지는 두 그림이 같습니다.':
    both?'두 그림의 시점이 함께 바뀝니다. 정지 22번에서 ‘가시와 파편만’을 선택하고 0°와 45°의 가시 높이와 윗면을 비교하세요.':
    spatial?'예고 보완 전 비교입니다. 왼쪽은 5차 작화, 오른쪽은 시점 3차입니다. 각도를 바꿔 성장과 반사, 파편의 착지를 비교하세요.':intro;
  const size=spatial?spikeStage:{width,height};
  for(const canvas of pair.querySelectorAll('canvas')){
    canvas.width=size.width;
    canvas.height=size.height;
  }
  $('resolution').textContent=size.width+' × '+size.height+'px';
  syncAngle();
  captions();
  $('comparisonTip').hidden=pairing.value!=='compare5';
  if(n!==undefined)reading(chapters[chapterKey()][2]);
}
function savePair(){
  const url=new URL(location.href);
  url.searchParams.set('pair',pairing.value);
  if(isSpatial())url.searchParams.set('angle',angle.value);
  else url.searchParams.delete('angle');
  history.replaceState(null,'',url);
}
pairing.onchange=()=>{
  if(pairing.value==='compareView3'&&angle.valueAsNumber<=70)angle.value=85;
  savePair();
  label();
  show(n);
};
label();
palette.onchange=rebuild;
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
  const url=new URL(location.href);
  url.searchParams.set('seed',seed);
  history.replaceState(null,'',url);
  rebuild();
};
window.addEventListener('hashchange',choose);
choose();
requestAnimationFrame(tick);
