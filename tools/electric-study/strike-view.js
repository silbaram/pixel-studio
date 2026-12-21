import {composite} from '../../upstream/src/core/fx.js';
import {groups,frames,fps,width,height,inspectStrike,measure} from './strike-analysis.js';

const $=id=>document.getElementById(id);
const time=$('time');
time.max=frames-1;
const panels=Array.from(document.querySelectorAll('canvas'),canvas=>{
  canvas.width=width;
  canvas.height=height;
  const ctx=canvas.getContext('2d'),pixels=ctx.createImageData(width,height);
  return (frame,bg,k)=>{
    composite(frame,pixels.data,bg,k);
    ctx.putImageData(pixels,0,0);
  };
});
const blank=new Uint32Array(width*height);
const format=n=>n.toLocaleString('ko-KR');
const marks=[[19,'전조'],[23,'첫 방전'],[25,'약화'],[26,'점멸'],[30,'예비 방전'],[32,'재방전'],[38,'마지막 방전'],[50,'냉각'],[72,'여운']];
function observation(n){
  if(n<15)return '바닥에 문양이 먼저 생기고, 5번부터 가장자리에서 짧은 전류가 튑니다.';
  if(n<23)return '배경이 어두워지고 위에서 전류가 내려옵니다. 19번부터 지면에서도 가는 선이 올라옵니다.';
  if(n===23)return '첫 접촉에서 줄기 안쪽이 흰색으로 넓어집니다. 화면 전체에 번지는 푸른빛은 타격광에서 확인할 수 있습니다.';
  if(n===24||n===26)return '줄기만 보면 24번과 26번의 색은 픽셀마다 같습니다. 오른쪽의 빛은 26번에 더 강해집니다.';
  if(n<30)return '첫 방전 중 25번과 29번에는 가는 가지와 흰 중심이 사라집니다. 같은 경로에 푸른 줄기는 남습니다.';
  if(n<32||n===37)return '다음 방전 직전에 가느다란 줄기를 따라 짧고 밝은 선이 아래로 내려갑니다.';
  if(n<45)return '재방전은 첫 줄기를 조금 휘어 다시 쓰고, 가지를 생략합니다. 지면의 균열을 따라 전류가 다시 흐릅니다.';
  if(n<68)return '마지막 줄기는 구간마다 다른 시점에 끊어집니다. 위쪽이 대체로 먼저 식고, 작은 빛이 남아 떨어집니다.';
  return n===frames-1?'마지막 프레임에서 색과 빛이 모두 사라집니다.':'공중의 줄기는 사라졌습니다. 지면과 입자를 번갈아 보며 잔열과 연기를 확인하세요.';
}

let group,read,animation=null,preview=false;
function draw(n){
  time.value=n;
  const frame=read(n);
  const {ink,lit,white,outside}=measure(frame);
  panels[0](frame,0x221710,1);
  panels[1](frame,0x221710,0);
  panels[2]({...frame,color:blank},0,1);
  $('position').textContent=n+' / '+(frames-1)+' · '+(n/fps).toFixed(2)+'초';
  $('ink').textContent=format(ink)+' px';
  $('lit').textContent=format(lit)+' px';
  $('summary').textContent=observation(n);
  const veil=(group==='all'||group==='charge')&&n>=15&&n<=23;
  $('detail').textContent=ink||lit||frame.light.some(c=>c&0xffffff)
    ?groups[group].label+' · 합성 전 순백색 '+format(white)+'칸 · 색이 없는 곳까지 번진 빛 '+format(outside)+'칸'+(veil?' · 색 면적에 배경 암전 포함':'')
    :groups[group].label+' · 이 시점에는 선택한 부분이 비어 있습니다.';
  for(const b of $('marks').children)b.setAttribute('aria-pressed',Number(b.value)===n);
}

function pause(){
  if(animation!==null)cancelAnimationFrame(animation);
  animation=null;
  $('play').textContent='▶ 재생';
}
function play(){
  pause();
  const first=preview||Number(time.value)===frames-1?0:Number(time.value);
  preview=false;
  const start=performance.now(),rate=fps*Number($('speed').value);
  function tick(now){
    const n=Math.min(frames-1,first+Math.floor((now-start)*rate/1000));
    if(n!==Number(time.value))draw(n);
    if(n===frames-1)return pause();
    animation=requestAnimationFrame(tick);
  }
  $('play').textContent='Ⅱ 정지';
  tick(start);
}
function seek(n,key=group){
  pause();
  preview=false;
  if(key!==group){
    group=key;
    read=inspectStrike(key);
    $('chosen').textContent=groups[key].label;
    for(const b of $('groups').children)b.setAttribute('aria-pressed',b.value===key);
  }
  draw((n+frames)%frames);
}
function button(parent,value,label,onClick){
  const b=document.createElement('button');
  b.value=value;
  b.textContent=label;
  b.onclick=onClick;
  $(parent).append(b);
}
for(const [key,{label}] of Object.entries(groups))button('groups',key,label,()=>seek(Number(time.value),key));
for(const [n,label] of marks)button('marks',n,label+' '+n,()=>seek(n));

$('play').onclick=()=>animation===null?play():pause();
$('speed').onchange=()=>{if(animation!==null)play()};
$('prev').onclick=()=>seek(Number(time.value)-1);
$('next').onclick=()=>seek(Number(time.value)+1);
time.oninput=()=>seek(Number(time.value));
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});
function openSample(){
  const [key,value]=location.hash.slice(1).split('-'),n=Number(value);
  seek(Number.isInteger(n)&&n>=0&&n<frames?n:23,Object.hasOwn(groups,key)?key:'all');
  preview=!location.hash;
}
window.addEventListener('hashchange',openSample);
openSample();
