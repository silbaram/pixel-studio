import {compileProject,fx,renderProject} from '../../src/core/runtime.js';
import {composite} from '../../upstream/src/core/fx.js';
import {createGuidedCue} from '../../src/core/guided-authoring.js';
import {materialById,materialProject,restyle} from '../../src/effects/stage-materials.js';
import {smokeStudy} from '../material-research/smoke-study.js';
import {cx,ground} from '../material-research/study-paint.js';

const $=selector=>document.querySelector(selector);
const time=$('#time'),play=$('#play'),speed=$('#speed'),seed=$('#seed');
// The area around the foot that holds both drawings for seeds 1–1000.
const view={left:84,top:120,width:176,height:136};
const colors={dark:fx.hex('#101721'),bright:fx.hex('#dde2eb')};
const spec=materialById('part-smoke');
const last=40,rest=14;
let sources,frame=0,request=null,since=null,gap=0;

function editorSmoke(style,seed){
  const cue=createGuidedCue('part-smoke');
  cue.options=restyle(spec,cue.options,style);
  const project=materialProject(cue,seed),compiled=compileProject(project);
  return n=>({frame:renderProject(project,n/project.fps,{compiled,planesOnly:true}).frame,x:project.width/2,y:project.height/2});
}
function load(value){
  const study=smokeStudy('ground',value);
  sources={
    billow:editorSmoke('뭉게연기',value),
    study:n=>({frame:study.read(n,'guide')[0],x:cx,y:ground.smoke}),
    ported:editorSmoke('지면 연막',value)
  };
}
// Compare every pixel of the two whole drawings, not just the visible crop.
function differences(a,b){
  let count=0;
  const at=({frame,x,y},dx,dy)=>{
    const u=x+dx,v=y+dy;
    return u>=0&&v>=0&&u<frame.w&&v<frame.h?frame.color[v*frame.w+u]>>>0:0;
  };
  for(let dy=-160;dy<160;dy++)for(let dx=-160;dx<160;dx++)if(at(a,dx,dy)!==at(b,dx,dy))count++;
  return count;
}
function paint(canvas,{frame:source,x,y}){
  const image=new ImageData(source.w,source.h);
  composite(source,image.data,colors[canvas.dataset.back]);
  const c=canvas.getContext('2d');
  if(canvas.width!==view.width||canvas.height!==view.height)Object.assign(canvas,{width:view.width,height:view.height});
  c.fillStyle=canvas.dataset.back==='dark'?'#101721':'#dde2eb';
  c.fillRect(0,0,view.width,view.height);
  c.putImageData(image,view.left-x,view.top-y);
  if($('#foot').checked){
    c.fillStyle='#ff4d6d';
    c.fillRect(view.left-7,view.top,5,1);
    c.fillRect(view.left+3,view.top,5,1);
  }
}
function draw(){
  const drawn=Object.fromEntries(Object.entries(sources).map(([key,read])=>[key,read(frame)]));
  for(const canvas of document.querySelectorAll('canvas'))paint(canvas,drawn[canvas.dataset.view]);
  time.value=frame;
  $('#clock').textContent=frame+' / '+last+'번 · '+(frame/30).toFixed(2)+'초';
  time.setAttribute('aria-valuetext',frame+'번 프레임');
  for(const button of $('#frames').children)button.setAttribute('aria-pressed',String(Number(button.value)===frame));
  // Skip the count while playing so it never slows the normal-speed view.
  if(request===null){
    const count=differences(drawn.study,drawn.ported);
    $('#match').textContent='이 프레임에서 연구 그림과 옮긴 그림이 다른 칸: '+count+'개';
    $('#match').dataset.count=count;
  }
}
function tick(now){
  since??=now;
  const interval=1000/(30*Number(speed.value)),steps=Math.floor((now-since)/interval);
  if(steps>0){
    since+=steps*interval;
    // Hold the empty last frame briefly before the next loop.
    const next=(frame+gap+steps)%(last+1+rest);
    gap=Math.max(0,next-last);
    frame=Math.min(last,next);
    draw();
  }
  request=requestAnimationFrame(tick);
}
function pause(){
  cancelAnimationFrame(request);
  request=null;gap=0;
  play.textContent='▶ 재생';
}
function seek(n){
  pause();
  frame=n;
  draw();
}
play.onclick=()=>{
  if(request!==null){pause();return draw();}
  since=null;
  request=requestAnimationFrame(tick);
  play.textContent='Ⅱ 일시 정지';
};
speed.onchange=()=>{since=null;};
time.oninput=()=>seek(time.valueAsNumber);
$('#foot').onchange=draw;
$('#zoom').onchange=()=>{
  $('main').style.setProperty('--size',view.width*Number($('#zoom').value)+'px');
};
function choose(value){
  seed.value=value;
  for(const button of $('#presets').children)button.setAttribute('aria-pressed',String(Number(button.value)===value));
  load(value);
  history.replaceState(null,'','?seed='+value);
  draw();
}
seed.onchange=()=>{
  const value=seed.valueAsNumber;
  choose(Number.isInteger(value)&&value>=1&&value<=1000?value:5);
};
const button=(value,label)=>Object.assign(document.createElement('button'),{value,textContent:label});
for(const value of [5,17,53,73,79,3]){
  const b=button(value,value);
  b.onclick=()=>choose(value);
  $('#presets').append(b);
}
for(const [n,label] of [[2,'발생'],[8,'팽창'],[16,'감속'],[20,'떠오름'],[28,'틈'],[36,'잔연기']]){
  const b=button(n,n+'번 '+label);
  b.onclick=()=>seek(n);
  $('#frames').append(b);
}
$('#zoom').onchange();
frame=16;
const asked=Number(new URLSearchParams(location.search).get('seed'));
choose(Number.isInteger(asked)&&asked>=1&&asked<=1000?asked:5);
