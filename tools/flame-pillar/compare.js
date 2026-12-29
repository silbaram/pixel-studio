import {fx} from '../../src/core/runtime.js';
import {composite} from '../../upstream/src/core/fx.js';
import {length,pillarDrawing,seeds,shown} from './drawings.js';

const $=selector=>document.querySelector(selector);
const time=$('#time'),play=$('#play'),speed=$('#speed'),seed=$('#seed'),range=$('#range'),zoom=$('#zoom'),light=$('#light');
// Everything from the highest smoke to the cracks below the foot. Larger sizes
// keep the canvas and show less of the picture, centred on the column.
const size={width:184,height:240},foot=222,middle=74;
const colors={dark:'#101721',bright:'#dde2eb'};
const ranges={column:[14,73],all:[0,length-1]};
const labels={whole:'전체 효과',column:'기둥만'};
let drawings,view,frame=43,request=null,since=null;

for(const box of document.querySelectorAll('[data-edition]'))for(const [kind,label] of Object.entries(labels)){
  box.append(Object.assign(document.createElement('p'),{textContent:label}));
  for(const back of Object.keys(colors)){
    const stage=document.createElement('div'),canvas=document.createElement('canvas');
    stage.className='stage'+(back==='bright'?' bright':'');
    Object.assign(canvas.dataset,{edition:box.dataset.edition,kind,back});
    canvas.setAttribute('aria-label',[box.dataset.edition?'좁은 흰 심':'원본',label,back==='dark'?'어두운 배경':'밝은 배경'].join(', '));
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
    drawings[kind+edition]??=cached(pillarDrawing(kind,value,edition||undefined));
  }
}
function paint(canvas){
  const {read,x,y}=at(canvas),source=read(frame),back=colors[canvas.dataset.back];
  const image=new ImageData(source.w,source.h),c=canvas.getContext('2d');
  composite(source,image.data,fx.hex(back),light.checked?1:0);
  c.fillStyle=back;
  c.fillRect(0,0,view.width,view.height);
  c.putImageData(image,view.left-x,view.top-y);
}
function differences(){
  const a=drawings.whole.read(frame),b=drawings['wholeslim-core'].read(frame);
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
    const count=differences();
    match.textContent=count?frame+'번의 전체 효과에서 색이 달라진 칸: '+count+'개':frame+'번은 두 그림이 같습니다.';
    match.dataset.count=count;
  }else if(match.dataset.count){
    match.textContent='재생을 멈추면 달라진 칸을 셉니다.';
    delete match.dataset.count;
  }
}
// The link to the still on screen, so a reload or a shared link opens it again.
function address(){
  const query=new URLSearchParams({seed:seed.value,frame});
  if(!light.checked)query.set('light',0);
  if(zoom.value!=='1')query.set('zoom',zoom.value);
  history.replaceState(null,'','?'+query);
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
  if(frame>last)frame=first;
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
function resize(){
  const scale=Number(zoom.value),width=size.width/scale,height=size.height/scale;
  view={width,height,left:width/2,top:scale===1?foot:height/2+middle};
  for(const canvas of canvases){
    Object.assign(canvas,{width,height});
    const stage=canvas.parentElement;
    // On a narrow screen the middle of the effect is what shows first.
    stage.scrollLeft=(stage.scrollWidth-stage.clientWidth)/2;
  }
}
light.onchange=()=>{draw();address();};
zoom.onchange=()=>{resize();draw();address();};
function choose(value){
  pause();
  seed.value=value;
  for(const button of $('#presets').children)button.setAttribute('aria-pressed',String(Number(button.value)===value));
  load(value);
  draw();
  address();
}
const valid=value=>Number.isInteger(value)&&value>=0&&value<=999999;
seed.onchange=()=>choose(valid(seed.valueAsNumber)?seed.valueAsNumber:5);
const button=(value,label)=>Object.assign(document.createElement('button'),{value,textContent:label});
for(const value of seeds){
  const b=button(value,value);
  b.onclick=()=>choose(value);
  $('#presets').append(b);
}
const names={17:' 분출',19:' 좁아지기 시작',59:' 꺼지기 시작',71:' 꺼지기 직전'};
for(const n of shown){
  const b=button(n,n+'번'+(names[n]??''));
  b.onclick=()=>{seek(n);address();};
  $('#frames').append(b);
}
$('main').style.setProperty('--size',size.width+'px');
const query=new URLSearchParams(location.search),wanted=Number(query.get('frame'));
if(query.get('frame')&&Number.isInteger(wanted)&&wanted>=0&&wanted<length)frame=wanted;
light.checked=query.get('light')!=='0';
if(['2','4'].includes(query.get('zoom')))zoom.value=query.get('zoom');
resize();
choose(query.get('seed')&&valid(Number(query.get('seed')))?Number(query.get('seed')):5);
