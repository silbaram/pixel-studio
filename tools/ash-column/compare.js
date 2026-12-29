import {fx} from '../../src/core/runtime.js';
import {composite} from '../../upstream/src/core/fx.js';
import {backs,candidate,columnCue,columnDrawing,differ,editions,length,look,original,seeds,shown} from './drawings.js';

const $=selector=>document.querySelector(selector);
const time=$('#time'),play=$('#play'),speed=$('#speed'),seed=$('#seed'),zoom=$('#zoom'),edition=$('#edition'),glow=$('#glow'),gray=$('#gray'),light=$('#light');
const presets={original,candidate},titles={original:'원본 프리셋',candidate:'회색 윗면'};
// The editor's 256 × 192 px layer. The larger view shows the half around the smoke.
const size={width:256,height:192},smoke={x:0,y:-26},fps=30;
// The empty pause between two rounds, so the end is seen as an end.
const rest=14;
// Where the gray fades into a background first, see the record.
const weak=[[5,33],[5,42],[9,36]];
let drawings,view,frame=18,request=null,since=null,gap=0;

for(const box of document.querySelectorAll('[data-preset]'))for(const back of Object.keys(backs)){
  const stage=document.createElement('div'),canvas=document.createElement('canvas');
  stage.className='stage'+(back==='bright'?' bright':'');
  Object.assign(canvas.dataset,{name:box.dataset.preset,back});
  canvas.setAttribute('aria-label',titles[box.dataset.preset]+', '+(back==='dark'?'어두운 배경':'밝은 배경'));
  stage.append(canvas);
  box.append(stage);
}
const canvases=[...document.querySelectorAll('canvas')];
for(const [s,n] of weak)$('#weak').append(Object.assign(document.createElement('a'),{textContent:'시드 '+s+' · '+n+'번',href:'?seed='+s+'&frame='+n}),' ');

// Drawn frames are kept, so the second round never waits for a drawing.
function cached(drawing){
  const frames=[];
  return n=>frames[n]??=drawing.read(n);
}
function load(){
  const settings={edition:edition.value,glow:Number(glow.value)};
  drawings=Object.fromEntries(Object.entries(presets).map(([name,preset])=>[name,cached(columnDrawing(seed.valueAsNumber,preset,settings))]));
}
function paint(canvas){
  const source=drawings[canvas.dataset.name](frame),image=new ImageData(source.w,source.h);
  composite(source,image.data,fx.hex(backs[canvas.dataset.back]),light.checked?1:0);
  if(gray.checked)for(let i=0;i<image.data.length;i+=4){
    const [r,g,b]=image.data.subarray(i,i+3);
    image.data.fill(Math.round(.2126*r+.7152*g+.0722*b),i,i+3);
  }
  canvas.getContext('2d').putImageData(image,view.left-size.width/2,view.top-size.height/2);
}
function draw(){
  canvases.forEach(paint);
  time.value=frame;
  $('#clock').textContent=frame+' / '+(length-1)+'번 · '+(frame/fps).toFixed(2)+'초';
  time.setAttribute('aria-valuetext',frame+'번 프레임');
  for(const button of $('#frames').children)button.setAttribute('aria-pressed',String(Number(button.value)===frame));
  // Nothing is measured while playing, so it never slows the normal-speed view.
  const match=$('#match'),outputs=document.querySelectorAll('[data-look]');
  if(request===null){
    const {shape,colour}=differ(drawings.original(frame),drawings.candidate(frame));
    match.textContent=frame+'번에서 모양이 다른 칸 '+shape+'개, 색이 다른 칸 '+colour+'개';
    Object.assign(match.dataset,{shape,colour});
    for(const output of outputs){
      const [dark,bright]=['dark','bright'].map(back=>look(drawings[output.dataset.look](frame),back));
      const words=(title,{shade,lost})=>title+' 명암 '+shade.toFixed(1)+', 묻힌 윤곽 '+Math.round(lost)+'%';
      output.textContent='노란 면 '+Math.round(dark.yellow)+'% · '+words('어두운 배경',dark)+' · '+words('밝은 배경',bright);
      Object.assign(output.dataset,{yellow:dark.yellow,dark:dark.shade,bright:bright.shade});
    }
  }else if(match.dataset.shape){
    match.textContent='재생을 멈추면 달라진 칸을 셉니다.';
    delete match.dataset.shape;
    for(const output of outputs)output.textContent='재생을 멈추면 색의 차이를 잽니다.';
  }
}
// The link to what is on screen, so a reload or a shared link opens it again.
function address(){
  const at={seed:seed.value,frame};
  if(edition.value)at.edition=edition.value;
  if(zoom.value!=='1')at.zoom=zoom.value;
  if(glow.value!=='0')at.glow=glow.value;
  if(gray.checked)at.gray=1;
  if(!light.checked)at.light=0;
  if(speed.value!=='1')at.speed=speed.value;
  if(request!==null)at.play=1;
  history.replaceState(null,'','?'+new URLSearchParams(at));
}
function tick(now){
  since??=now;
  const interval=1000/(fps*Number(speed.value)),steps=Math.floor((now-since)/interval);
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
  for(const read of Object.values(drawings))for(let n=0;n<length;n++)read(n);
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
  const scale=Number(zoom.value),width=size.width/scale,height=size.height/scale,middle=scale===1?{x:0,y:0}:smoke;
  view={left:width/2-middle.x,top:height/2-middle.y};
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
edition.onchange=glow.onchange=refresh;
$('#review').onclick=async()=>{
  const {saveReview}=await import('../review-file.js'),value=seed.valueAsNumber;
  saveReview(columnCue(candidate,{edition:edition.value,glow:Number(glow.value)}),candidate.name+' 검토',candidate.id+(edition.value?'-'+edition.value:'')+'-seed'+value+'.guided.json',value);
};
const valid=value=>Number.isInteger(value)&&value>=0&&value<=999999;
function choose(value){
  seed.value=valid(value)?value:seeds[0];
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
const names={4:' 부풀기',18:' 덩어리',33:' 옅어짐',42:' 흔적'};
for(const n of shown){
  const b=button(n,n+'번'+(names[n]??''));
  b.onclick=()=>{seek(n);address();};
  $('#frames').append(b);
}
for(const [id,label] of Object.entries(editions))edition.add(new Option(label,id));
$('main').style.setProperty('--size',size.width+'px');
time.max=length-1;

const query=new URLSearchParams(location.search),wanted=(key,fallback)=>query.get(key)?Number(query.get(key)):fallback;
for(const [control,key] of [[edition,'edition'],[zoom,'zoom'],[glow,'glow'],[speed,'speed']])
  if([...control.options].some(o=>o.value===query.get(key)))control.value=query.get(key);
gray.checked=query.get('gray')==='1';
light.checked=query.get('light')!=='0';
if(Number.isInteger(wanted('frame'))&&wanted('frame')>=0)frame=Math.min(wanted('frame'),length-1);
resize();
choose(wanted('seed',seeds[0]));
if(query.get('play')==='1')play.click();
