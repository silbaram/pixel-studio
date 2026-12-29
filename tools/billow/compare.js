import {fx} from '../../src/core/runtime.js';
import {composite} from '../../upstream/src/core/fx.js';
import {billowDrawing,center,edition,loose,second,seeds,settings,shape,shown} from './drawings.js';

const $=selector=>document.querySelector(selector);
const time=$('#time'),play=$('#play'),speed=$('#speed'),seed=$('#seed'),zoom=$('#zoom'),setting=$('#setting'),gray=$('#gray'),light=$('#light');
const editions=['',edition,second],titles={'':'원본',[edition]:'크고 작은 말림',[second]:'크고 작은 말림 2차'};
// The editor's 256 × 192 px layer. The larger view keeps the canvas and shows
// the half of the picture around the smoke, which rises above the centre.
const size={width:256,height:192},smoke={x:0,y:-26};
const colors={dark:'#101721',bright:'#dde2eb'};
// The empty pause between two rounds, so the end is seen as an end.
const rest=14;
let drawings,view,length,frame=16,request=null,since=null,gap=0;

for(const box of document.querySelectorAll('[data-edition]')){
  const output=document.createElement('output');
  output.dataset.shape=box.dataset.edition;
  box.before(output);
  for(const back of Object.keys(colors))box.append(stageOf(box.dataset.edition,back));
}
function stageOf(edition,back){
  const stage=document.createElement('div'),canvas=document.createElement('canvas');
  stage.className='stage'+(back==='bright'?' bright':'');
  Object.assign(canvas.dataset,{edition,back});
  canvas.setAttribute('aria-label',[titles[edition],back==='dark'?'어두운 배경':'밝은 배경'].join(', '));
  stage.append(canvas);
  return stage;
}
const canvases=[...document.querySelectorAll('canvas')];

// Drawn frames are kept, so the second round never waits for a drawing.
function cached(drawing){
  const frames=[];
  return {...drawing,read:n=>frames[n]??=drawing.read(n)};
}
function load(){
  const chosen=settings.find(s=>s.id===setting.value);
  drawings=editions.map(e=>cached(billowDrawing(seed.valueAsNumber,e||undefined,chosen)));
  length=drawings[0].length;
  time.max=length-1;
  frame=Math.min(frame,length-1);
}
function paint(canvas){
  const source=drawings[editions.indexOf(canvas.dataset.edition)].read(frame),back=colors[canvas.dataset.back];
  const image=new ImageData(source.w,source.h),c=canvas.getContext('2d');
  composite(source,image.data,fx.hex(back),light.checked?1:0);
  if(gray.checked)for(let i=0;i<image.data.length;i+=4){
    const [r,g,b]=image.data.subarray(i,i+3);
    image.data.fill(Math.round(.2126*r+.7152*g+.0722*b),i,i+3);
  }
  c.putImageData(image,view.left-center.x,view.top-center.y);
}
function draw(){
  canvases.forEach(paint);
  time.value=frame;
  $('#clock').textContent=frame+' / '+(length-1)+'번 · '+(frame/drawings[0].project.fps).toFixed(2)+'초';
  time.setAttribute('aria-valuetext',frame+'번 프레임');
  for(const button of $('#frames').children)button.setAttribute('aria-pressed',String(Number(button.value)===frame));
  // Skip the count while playing so it never slows the normal-speed view.
  const match=$('#match');
  if(request===null){
    const counts=drawings.map(d=>loose(d.read(frame)));
    match.textContent=frame+'번에서 본체와 떨어진 조각: '+editions.map((e,i)=>titles[e]+' '+counts[i]+'개').join(', ');
    match.dataset.loose=counts.join();
    for(const output of document.querySelectorAll('[data-shape]')){
      const {width,hole}=shape(drawings[editions.indexOf(output.dataset.shape)].read(frame));
      output.textContent='너비 '+width+'칸 · 연기에 둘러싸인 가장 큰 구멍 '+hole+'칸';
    }
  }else if(match.dataset.loose){
    match.textContent='재생을 멈추면 떨어진 조각을 셉니다.';
    delete match.dataset.loose;
    for(const output of document.querySelectorAll('[data-shape]'))output.textContent='재생을 멈추면 너비를 잽니다.';
  }
}
// The link to what is on screen, so a reload or a shared link opens it again:
// a still, or a round that starts from this frame at this speed.
function address(){
  const at={seed:seed.value,frame};
  if(setting.value!=='default')at.set=setting.value;
  if(zoom.value!=='1')at.zoom=zoom.value;
  if(gray.checked)at.gray=1;
  if(!light.checked)at.light=0;
  if(speed.value!=='1')at.speed=speed.value;
  if(request!==null)at.play=1;
  history.replaceState(null,'','?'+new URLSearchParams(at));
}
function tick(now){
  since??=now;
  const interval=1000/(drawings[0].project.fps*Number(speed.value)),steps=Math.floor((now-since)/interval);
  if(steps>0){
    since+=steps*interval;
    const at=(frame+gap+steps)%(length+rest);
    frame=Math.min(at,length-1);
    gap=at-frame;
    draw();
  }
  request=requestAnimationFrame(tick);
}
function pause(){
  cancelAnimationFrame(request);
  request=null;
  gap=0;
  play.textContent='▶ 재생';
}
function start(){
  // Draw the whole length once before the clock starts.
  for(const drawing of drawings)for(let n=0;n<length;n++)drawing.read(n);
  since=null;
  request=requestAnimationFrame(tick);
  play.textContent='Ⅱ 일시 정지';
}
function seek(n){
  pause();
  frame=n;
  draw();
}
play.onclick=()=>{
  if(request===null){start();return address();}
  pause();
  draw();
  address();
};
speed.onchange=()=>{since=null;address();};
time.oninput=()=>seek(time.valueAsNumber);
// Once per drag: browsers limit how often a page may change its address.
time.onchange=address;
function resize(){
  const scale=Number(zoom.value),width=size.width/scale,height=size.height/scale;
  const middle=scale===1?{x:0,y:0}:smoke;
  view={width,height,left:width/2-middle.x,top:height/2-middle.y};
  for(const canvas of canvases){
    Object.assign(canvas,{width,height});
    const stage=canvas.parentElement;
    // On a narrow screen the middle of the smoke is what shows first.
    stage.scrollLeft=(stage.scrollWidth-stage.clientWidth)/2;
  }
}
function refresh(){
  const playing=request!==null;
  pause();
  load();
  draw();
  if(playing)start();
  address();
}
zoom.onchange=()=>{resize();draw();address();};
gray.onchange=light.onchange=()=>{draw();address();};
setting.onchange=refresh;
const valid=value=>Number.isInteger(value)&&value>=0&&value<=999999;
function choose(value){
  seed.value=valid(value)?value:5;
  for(const button of $('#presets').children)button.setAttribute('aria-pressed',String(button.value===seed.value));
  refresh();
}
seed.onchange=()=>choose(seed.valueAsNumber);
const button=(value,label)=>Object.assign(document.createElement('button'),{value,textContent:label});
for(const value of seeds){
  const b=button(value,value);
  b.onclick=()=>choose(value);
  $('#presets').append(b);
}
const names={4:' 부풀기',16:' 덩어리',28:' 갈라짐',36:' 흔적'};
for(const n of shown){
  const b=button(n,n+'번'+(names[n]??''));
  b.onclick=()=>{seek(n);address();};
  $('#frames').append(b);
}
for(const {id,label} of settings)setting.add(new Option(label,id));
$('main').style.setProperty('--size',size.width+'px');

const query=new URLSearchParams(location.search);
const wanted=(key,fallback)=>query.get(key)?Number(query.get(key)):fallback;
if(settings.some(s=>s.id===query.get('set')))setting.value=query.get('set');
if(query.get('zoom')==='2')zoom.value='2';
gray.checked=query.get('gray')==='1';
light.checked=query.get('light')!=='0';
if(['0.25','0.5'].includes(query.get('speed')))speed.value=query.get('speed');
if(Number.isInteger(wanted('frame'))&&wanted('frame')>=0)frame=wanted('frame');
resize();
choose(wanted('seed',5));
if(query.get('play')==='1')play.click();
