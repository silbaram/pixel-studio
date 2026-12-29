import {fx} from '../../src/core/runtime.js';
import {composite} from '../../upstream/src/core/fx.js';
import {ballDrawing,length,seeds,shown} from './drawings.js';

const $=selector=>document.querySelector(selector);
const time=$('#time'),play=$('#play'),speed=$('#speed'),seed=$('#seed'),range=$('#range');
// The original 136 × 104 px drawing. The floor sits 92 px below its top.
const view={left:68,top:92,width:136,height:104};
const colors={dark:'#101721',bright:'#dde2eb'};
// The strike with half a second before it and the afterglow behind it.
const ranges={strike:[45,89],all:[0,length-1]};
const labels={whole:'전체 효과',bolt:'번개 줄기만'};
let drawings,frame=62,request=null,since=null;

for(const box of document.querySelectorAll('[data-edition]'))for(const [kind,label] of Object.entries(labels)){
  box.append(Object.assign(document.createElement('p'),{textContent:label}));
  for(const back of Object.keys(colors)){
    const stage=document.createElement('div'),canvas=document.createElement('canvas');
    stage.className='stage'+(back==='bright'?' bright':'');
    Object.assign(canvas,{width:view.width,height:view.height});
    Object.assign(canvas.dataset,{edition:box.dataset.edition,kind,back});
    canvas.setAttribute('aria-label',[box.dataset.edition?'경로 유지':'원본',label,back==='dark'?'어두운 배경':'밝은 배경'].join(', '));
    stage.append(canvas);
    box.append(stage);
  }
}
const canvases=[...document.querySelectorAll('canvas')];
const at=canvas=>drawings[canvas.dataset.kind+canvas.dataset.edition];

// Drawn frames are kept, so the second round never waits for a drawing.
function cached(drawing){
  const frames=[];
  return {...drawing,read:n=>frames[n]??=drawing.read(n)};
}
function load(value){
  drawings={};
  for(const canvas of canvases){
    const {kind,edition}=canvas.dataset;
    drawings[kind+edition]??=cached(ballDrawing(kind,value,edition||undefined));
  }
}
function paint(canvas){
  const {read,x,y}=at(canvas),source=read(frame),back=colors[canvas.dataset.back];
  const image=new ImageData(source.w,source.h),c=canvas.getContext('2d');
  composite(source,image.data,fx.hex(back),$('#light').checked?1:0);
  c.fillStyle=back;
  c.fillRect(0,0,view.width,view.height);
  c.putImageData(image,view.left-x,view.top-y);
}
function differences(kind){
  const a=drawings[kind].read(frame),b=drawings[kind+'held-path'].read(frame);
  return a.color.reduce((n,c,i)=>n+(c!==b.color[i]||a.light[i]!==b.light[i]),0);
}
function draw(){
  canvases.forEach(paint);
  time.value=frame;
  $('#clock').textContent=frame+' / '+(length-1)+'번 · '+(frame/30).toFixed(2)+'초';
  time.setAttribute('aria-valuetext',frame+'번 프레임');
  for(const button of $('#frames').children)button.setAttribute('aria-pressed',String(Number(button.value)===frame));
  // Skip the count while playing so it never slows the normal-speed view.
  const match=$('#match');
  if(request===null){
    const count=differences('whole');
    match.textContent=count?frame+'번의 전체 효과에서 달라진 칸: '+count+'개':frame+'번은 두 그림이 같습니다.';
    match.dataset.count=count;
  }else if(match.dataset.count){
    match.textContent='재생을 멈추면 달라진 칸을 셉니다.';
    delete match.dataset.count;
  }
}
// The link to the still on screen, so a reload or a shared link opens it again.
function address(){
  history.replaceState(null,'','?'+new URLSearchParams({seed:seed.value,frame}));
}
function tick(now){
  since??=now;
  const interval=1000/(30*Number(speed.value)),steps=Math.floor((now-since)/interval);
  if(steps>0){
    since+=steps*interval;
    const [first,last]=ranges[range.value];
    frame=first+(Math.max(0,frame-first)+steps)%(last-first+1);
    draw();
  }
  request=requestAnimationFrame(tick);
}
function pause(){
  cancelAnimationFrame(request);
  request=null;
  play.textContent='▶ 재생';
}
function seek(n){
  pause();
  frame=n;
  draw();
}
play.onclick=()=>{
  if(request!==null){pause();draw();return address();}
  const [first,last]=ranges[range.value];
  if(frame<first||frame>last)frame=first;
  // Draw the range once before the clock starts.
  for(const drawing of Object.values(drawings))for(let n=first;n<=last;n++)drawing.read(n);
  since=null;
  request=requestAnimationFrame(tick);
  play.textContent='Ⅱ 일시 정지';
};
speed.onchange=()=>{since=null;};
range.onchange=()=>{
  const playing=request!==null;
  pause();
  if(playing)play.click();else draw();
};
time.oninput=()=>seek(time.valueAsNumber);
// Once per drag: browsers limit how often a page may change its address.
time.onchange=address;
$('#light').onchange=draw;
$('#zoom').onchange=()=>$('main').style.setProperty('--size',view.width*Number($('#zoom').value)+'px');
function choose(value){
  pause();
  seed.value=value;
  for(const button of $('#presets').children)button.setAttribute('aria-pressed',String(Number(button.value)===value));
  load(value);
  draw();
  address();
}
const valid=value=>Number.isInteger(value)&&value>=0&&value<=999999;
seed.onchange=()=>choose(valid(seed.valueAsNumber)?seed.valueAsNumber:9);
const button=(value,label)=>Object.assign(document.createElement('button'),{value,textContent:label});
for(const value of seeds){
  const b=button(value,value);
  b.onclick=()=>choose(value);
  $('#presets').append(b);
}
const names={61:' 방전 전',62:' 방전 시작',65:' 방전 끝',66:' 방전 뒤'};
for(const n of shown){
  const b=button(n,n+'번'+(names[n]??''));
  b.onclick=()=>{seek(n);address();};
  $('#frames').append(b);
}
$('#zoom').onchange();
const query=new URLSearchParams(location.search),wanted=Number(query.get('frame'));
if(query.get('frame')&&Number.isInteger(wanted)&&wanted>=0&&wanted<length)frame=wanted;
choose(query.get('seed')&&valid(Number(query.get('seed')))?Number(query.get('seed')):9);
