import {plane,floor,dummy} from '../../style-scenes/battle.js';
import {downloadBlob} from '../../../studio/export/download.js';
import {fps,scene,standalone,shapes,materials,scenarios,centre} from './forms.js';
import {render} from './render.js';
import {archive} from './sheets.js';

const $=s=>document.querySelector(s);
const grid=$('#grid'),stage=$('#stage').getContext('2d');
const scenario=$('#scenario'),seed=$('#seed'),time=$('#time'),speed=$('#speed');
const selection={orb:'electric',trail:'electric',burst:'electric'};
let focus='orb',solo=false,clip,n=0,animation=0,startTime;
const actor=new Image();
actor.src='../../../studio/particles/character-guide.png';
const endingText={contact:'명중',cancel:'취소',expire:'빗나감'};
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
for(const [id,name] of Object.entries(scenarios))scenario.add(new Option(name,id));

function button(text,action,parent){
  const b=document.createElement('button');
  b.textContent=text;
  b.onclick=action;
  parent.append(b);
  return b;
}
function paint(ctx,part,x,y){
  const frame=render(part);
  const display=$('#display').value;
  if(display==='mono'){
    for(let i=0;i<frame.color.length;i++){
      const c=frame.color[i];
      if(!c)continue;
      const v=Math.round(.2126*(c&255)+.7152*(c>>8&255)+.0722*(c>>16&255));
      frame.color[i]=(c&0xff000000)|v*0x10101;
    }
  }
  ctx.save();
  plane(ctx,frame,'color',x-part.pivot.x,y-part.pivot.y);
  if(display==='color')plane(ctx,frame,'light',x-part.pivot.x,y-part.pivot.y);
  ctx.restore();
}
function build(){
  for(const name of ['전체',...Object.values(shapes)]){
    const el=document.createElement('span');
    el.textContent=name;
    grid.append(el);
  }
  for(const [m,info] of Object.entries(materials)){
    const row=button(info.name,()=>choose(m),grid);
    row.className='row';
    row.dataset.material=m;
    row.setAttribute('aria-label',info.name+' 전체 적용');
    for(const [s,shape] of Object.entries(shapes)){
      const b=button('',()=>choose(m,s),grid);
      b.className='tile';
      b.dataset.material=m;
      b.dataset.shape=s;
      b.setAttribute('aria-label',info.name+' '+shape);
      b.title=info[s];
      b.append(document.createElement('canvas'));
    }
  }
}
function posters(){
  for(const b of grid.querySelectorAll('.tile')){
    const {shape:s,material:m}=b.dataset;
    const p=standalone(s,m,+seed.value,s==='burst'?materials[m].peak:13);
    const c=b.firstChild;
    c.width=s==='burst'?176:s==='orb'?88:120;
    c.height=s==='burst'?144:s==='orb'?74:98;
    const ctx=c.getContext('2d');
    ctx.fillStyle=$('#bright').checked?'#d8dce3':'#0e1520';
    ctx.fillRect(0,0,c.width,c.height);
    paint(ctx,p,s==='trail'?99:c.width/2,s==='burst'?p.pivot.y:c.height/2);
  }
}
function choose(m,s){
  if(s){selection[s]=m;focus=s}
  else{
    for(const k of Object.keys(selection))selection[k]=m;
    solo=false;
  }
  setup(s==='burst'?'burst':'flight',true);
}
function highlight(){
  for(const b of grid.querySelectorAll('button')){
    const {material:m,shape:s}=b.dataset;
    const on=s?selection[s]===m&&(!solo||s===focus):!solo&&Object.values(selection).every(v=>v===m);
    b.setAttribute('aria-pressed',on);
  }
  $('#batch').setAttribute('aria-pressed',!solo);
  $('#solo').setAttribute('aria-pressed',solo);
}
function guide(point){
  stage.save();
  stage.strokeStyle=$('#bright').checked?'#084057':'#82fbf1';
  stage.beginPath();
  if(!solo){
    stage.setLineDash([2,4]);
    for(let i=0;i<=n;i++){
      for(const e of clip.states[i].events)if(e.type==='shot'||e.type==='move')stage.lineTo(e.x+.5,e.y+.5);
    }
    stage.stroke();
  }
  if(point){
    stage.beginPath();
    stage.setLineDash([]);
    stage.moveTo(point.x+.5,point.y-7);stage.lineTo(point.x+.5,point.y+8);
    stage.moveTo(point.x-7,point.y+.5);stage.lineTo(point.x+8,point.y+.5);
    stage.stroke();
  }
  stage.restore();
}
function draw(){
  const bright=$('#bright').checked;
  const state=clip.states[n];
  const {orb,burst}=state.parts;
  if(solo){
    stage.fillStyle=bright?'#d8dce3':'#101722';
    stage.fillRect(0,0,480,216);
  }else{
    floor(stage,bright);
    stage.drawImage(actor,50,110);
    dummy(stage,clip.target.x,clip.target.y);
  }
  for(const p of Object.values(state.parts))paint(stage,p,p.point.x,p.point.y);
  const point=solo?centre:(orb??burst)?.point;
  if($('#guide').checked)guide(point);
  const phase=solo?'독립 재생':n===0?'발사':orb?'비행':n===clip.stop?endingText[clip.ending]:burst?'명중 후 '+burst.age+'f':'종료';
  $('#phase').textContent=phase+(point?' · ('+point.x+', '+point.y+')':'');
  $('#events').textContent=solo?'사건 없음':'명중 '+state.hits+'회';
  time.value=n;
  $('#position').textContent=n+'f · '+(n/fps).toFixed(2)+'초';
}
function tick(now){
  const next=Math.floor(Math.max(0,now-startTime)*fps*Number(speed.value)/1000)%clip.states.length;
  if(next!==n){n=next;draw()}
  animation=requestAnimationFrame(tick);
}
function play(on){
  cancelAnimationFrame(animation);
  animation=0;
  $('#play').textContent=on?'일시정지':'▶ 재생';
  if(on){
    startTime=performance.now()-n*1000/(fps*Number(speed.value));
    animation=requestAnimationFrame(tick);
  }
}
function seek(at){
  play(false);
  n=(at+clip.states.length)%clip.states.length;
  draw();
}
function setup(where='flight',keep=false){
  const running=clip?!!animation:!reduced.matches;
  const previous=keep?n:-1;
  play(false);
  highlight();
  const m=selection[focus],info=materials[m];
  const title=info.name+' '+shapes[focus];
  $('#individual').textContent=title;
  $('#individual').hidden=$('#export').hidden=!solo;
  $('#scenarioLine').hidden=solo;
  $('#message').textContent='';
  $('#name').textContent=solo?title:Object.keys(shapes).map(k=>materials[selection[k]].name+' '+shapes[k]).join('  →  ');
  $('#note').textContent=(solo?'':title+' · ')+info[focus];
  $('#marks').replaceChildren();
  function mark(text,at){button(text,()=>seek(at),$('#marks')).value=at}
  if(solo){
    const sample=standalone(focus,m,+seed.value,0);
    clip={states:Array.from({length:sample.frames},(_,i)=>({parts:{[focus]:standalone(focus,m,+seed.value,i)}}))};
    n=focus==='burst'?info.peak:13;
    mark('처음',0);mark('대표 장면',n);mark('끝',sample.frames-1);
    $('#rule').textContent='기준점 ('+sample.pivot.x+', '+sample.pivot.y+') · '+sample.frames+'장 · '+
      (sample.loop?'반복용':'한 번 재생용')+' · 미리보기는 반복됩니다.';
  }else{
    clip=scene(selection,scenario.value,+seed.value);
    const {stop,ending,finish}=clip;
    const flight=Math.floor(stop*.6);
    mark('발사',0);mark('비행',flight);
    if(scenario.value==='bend'||scenario.value==='cancel')mark('첫 경유지',16);
    mark(endingText[ending],stop);
    if(ending==='contact')mark('폭발',stop+materials[selection.burst].peak);
    mark('종료',finish);
    n=where==='burst'&&ending==='contact'?stop+materials[selection.burst].peak:flight;
    $('#rule').textContent=stop+'f · '+(stop/fps).toFixed(2)+'초에 '+endingText[ending]+
      (ending==='contact'?' · 명중한 위치에 폭발이 한 번 생깁니다.':' · 구체와 잔상이 사라지고 폭발은 생기지 않습니다.');
  }
  time.max=clip.states.length-1;
  // Keep a paused comparison on the same frame when the chosen layer is visible.
  if(previous>=0&&(where==='seed'||clip.states[previous]?.parts[focus]))n=previous;
  draw();
  play(running);
}
$('#save').onclick=async()=>{
  const save=$('#save'),m=selection[focus],s=focus,k=+seed.value;
  const filename=m+'-'+s+'-'+k+'.zip';
  save.disabled=true;
  try{
    downloadBlob(await archive(s,m,k),filename);
    $('#message').textContent=filename+' 저장 요청을 보냈습니다.';
  }catch(e){$('#message').textContent='시트를 만들 수 없습니다. '+e.message}
  finally{save.disabled=false}
};
$('#batch').onclick=()=>{solo=false;setup()};
$('#solo').onclick=()=>{solo=true;setup()};
scenario.onchange=()=>setup();
seed.onchange=()=>{posters();setup('seed',true)};
for(const id of ['display','bright'])$('#'+id).onchange=()=>{posters();draw()};
$('#guide').onchange=draw;
$('#play').onclick=()=>play(!animation);
$('#prev').onclick=()=>seek(n-1);
$('#next').onclick=()=>seek(n+1);
time.oninput=()=>seek(+time.value);
speed.onchange=()=>play(!!animation);
document.addEventListener('visibilitychange',()=>{if(document.hidden)play(false)});
await actor.decode();
build();
posters();
setup();
