import {fx} from '../../src/core/runtime.js';
import {composite} from '../../upstream/src/core/fx.js';
import {backs,jetCause,jetDrawing,length,seeds,shown,tongues} from './drawings.js';

const $=selector=>document.querySelector(selector),edition='varied-tongues';
const time=$('#time'),play=$('#play'),speed=$('#speed'),seed=$('#seed'),zoom=$('#zoom'),light=$('#light');
// The nozzle, the jet and its smoke. The closest size shows the tongues only.
const views={
  1:{size:184,width:184,height:104,left:30,top:60},
  2:{size:368,width:184,height:104,left:30,top:60},
  4:{size:464,width:116,height:52,left:-12,top:34}
};
const colors={dark:'#101721',bright:'#dde2eb'};
const labels={whole:'전체 효과',tongue:'불끝만'};
// `name` of a drawing: a kind and a version, or a cause shown on its own.
const causes={whole:'원본',light:'빛만 · 줄기의 발광 폭 절반',colour:'색만 · 밝은 심을 뺌',shape:'모양만 · 굵기와 간격',['whole'+edition]:'모양과 색 · 새 버전'};
let drawings,view,frame=12,request=null,since=null;

function stage(name,back,label){
  const box=document.createElement('div'),canvas=document.createElement('canvas');
  box.className='stage'+(back==='bright'?' bright':'');
  Object.assign(canvas.dataset,{name,back});
  canvas.setAttribute('aria-label',label+', '+(back==='dark'?'어두운 배경':'밝은 배경'));
  box.append(canvas);
  return box;
}
const line=(tag,textContent)=>Object.assign(document.createElement(tag),{textContent});
for(const box of document.querySelectorAll('[data-edition]'))for(const [kind,label] of Object.entries(labels)){
  box.append(line('p',label));
  for(const back of Object.keys(colors))
    box.append(stage(kind+box.dataset.edition,back,(box.dataset.edition?'크고 작은 불끝, ':'원본, ')+label));
}
for(const [name,label] of Object.entries(causes)){
  const item=document.createElement('div'),output=line('output','');
  output.dataset.cause=name;
  item.append(line('p',label),stage(name,'bright',label),output);
  $('#cause-list').append(item);
}
const canvases=[...document.querySelectorAll('canvas')];

// Drawn frames are kept, so the second round never waits for a drawing.
function cached(drawing){
  const frames=[];
  return {...drawing,read:n=>frames[n]??=drawing.read(n)};
}
function load(value){
  drawings={none:cached(jetCause('none',value))};
  for(const kind of Object.keys(labels))for(const e of ['',edition])drawings[kind+e]=cached(jetDrawing(kind,value,e||undefined));
  for(const name of Object.keys(causes))drawings[name]??=cached(jetCause(name,value));
}
function paint(canvas){
  const {read,x,y}=drawings[canvas.dataset.name],source=read(frame),back=colors[canvas.dataset.back];
  const image=new ImageData(source.w,source.h),c=canvas.getContext('2d');
  composite(source,image.data,fx.hex(back),light.checked?1:0);
  c.fillStyle=back;
  c.fillRect(0,0,view.width,view.height);
  c.putImageData(image,view.left-x,view.top-y);
}
function counts(){
  for(const output of document.querySelectorAll('[data-cause]')){
    const {cause}=output.dataset,found=tongues(drawings[cause],drawings.none,frame,backs.bright,light.checked);
    output.textContent='보이는 불끝 '+found.cells+'칸 중 '+found.clear+'칸이 구분됨';
    output.dataset.clear=found.clear;
  }
}
function draw(){
  canvases.forEach(paint);
  time.value=frame;
  $('#clock').textContent=frame+' / '+(length-1)+'번 · '+(frame/30).toFixed(2)+'초';
  time.setAttribute('aria-valuetext',frame+'번 프레임');
  for(const button of $('#frames').children)button.setAttribute('aria-pressed',String(Number(button.value)===frame));
  // Skip the counts while playing so they never slow the normal-speed view.
  const match=$('#match');
  if(request===null){
    const [a,b]=['whole','whole'+edition].map(name=>drawings[name].read(frame));
    const count=a.color.reduce((n,c,i)=>n+(c!==b.color[i]||a.light[i]!==b.light[i]),0);
    match.textContent=frame+'번의 전체 효과에서 달라진 칸: '+count+'개';
    match.dataset.count=count;
    counts();
  }else if(match.dataset.count){
    match.textContent='재생을 멈추면 달라진 칸을 셉니다.';
    delete match.dataset.count;
    for(const output of document.querySelectorAll('[data-cause]'))output.textContent='\u00a0';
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
    frame=(frame+steps)%length;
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
  // Draw the loop once before the clock starts.
  for(const drawing of Object.values(drawings))for(let n=0;n<length;n++)drawing.read(n);
  since=null;
  request=requestAnimationFrame(tick);
  play.textContent='Ⅱ 일시 정지';
};
speed.onchange=()=>{since=null;};
time.oninput=()=>seek(time.valueAsNumber);
// Once per drag: browsers limit how often a page may change its address.
time.onchange=address;
function resize(){
  view=views[zoom.value];
  $('main').classList.toggle('close',zoom.value!=='1');
  $('main').style.setProperty('--size',view.size+'px');
  for(const canvas of canvases)Object.assign(canvas,{width:view.width,height:view.height});
  // On a narrow screen the middle of the effect is what shows first.
  for(const {parentElement:box} of canvases)box.scrollLeft=(box.scrollWidth-box.clientWidth)/2;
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
seed.onchange=()=>choose(valid(seed.valueAsNumber)?seed.valueAsNumber:3);
const button=(value,label)=>Object.assign(document.createElement('button'),{value,textContent:label});
for(const value of seeds){
  const b=button(value,value);
  b.onclick=()=>choose(value);
  $('#presets').append(b);
}
const names={18:' 끊기기 시작',34:' 다시 이어짐',47:' 마지막',0:' 처음'};
for(const n of [...shown,length-1,0]){
  const b=button(n,n+'번'+(names[n]??''));
  b.onclick=()=>{seek(n);address();};
  $('#frames').append(b);
}
const query=new URLSearchParams(location.search),wanted=Number(query.get('frame'));
if(query.get('frame')&&Number.isInteger(wanted)&&wanted>=0&&wanted<length)frame=wanted;
light.checked=query.get('light')!=='0';
if(['2','4'].includes(query.get('zoom')))zoom.value=query.get('zoom');
resize();
choose(query.get('seed')&&valid(Number(query.get('seed')))?Number(query.get('seed')):3);
