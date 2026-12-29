import {compileProject,renderProject} from '../../src/core/runtime.js';
import {createGuidedCue} from '../../src/core/guided-authoring.js';
import {materialById,baseStyles} from '../../src/effects/stage-materials.js';
import {cameraFor,materialPair} from './compare.js';

const $=selector=>document.querySelector(selector);
const time=$('#time'),play=$('#play'),speed=$('#speed'),frames=$('#frames'),shape=$('#shape');
const notes={
  glow:['단계별 광채와 반짝임','빛살의 중심선과 잔광','겹겹이 번지는 빛'],
  body:['회전하는 빛과 반사광','결정의 반사면','별의 앞면과 그늘'],
  trail:['불꽃 결, 꼬리와 잔불','입자마다 남는 꼬리','꼬이며 겹치는 빛의 띠'],
  shards:['입체적인 단면과 불티','결정의 단면과 모서리','빛나는 별의 중심'],
  smoke:['6단계 명암과 소용돌이','바람에 흐르는 안개 층','겹쳐 말리는 연기'],
  ring:['두께 변화와 반사광','앞면의 반사광','뒷면의 반사광'],
  beam:['흐르는 빛과 끝 섬광','곡선을 타고 흐르는 빛','교차하는 빛의 결'],
  wave:['파동의 앞면과 잔상','빛나는 꼭짓점','회전하는 파동의 끝']
};
let seconds,views,duration,fps,crop,spec,request=null,last=null;

function drawPair(canvases,at){
  views.forEach(({project,compiled},i)=>{
    const canvas=canvases[i];
    if(canvas.width!==crop.width||canvas.height!==crop.height){
      canvas.width=crop.width;
      canvas.height=crop.height;
    }
    const {rgba,width,height}=renderProject(project,at,{compiled,background:$('#bright').checked?'#dde2eb':'#101721'});
    canvas.getContext('2d').putImageData(new ImageData(rgba,width,height),-crop.x,-crop.y);
  });
}
function draw(){
  drawPair([$('#original'),$('#pixel')],seconds);
  time.value=seconds;
  $('#clock').textContent=seconds.toFixed(2)+' / '+duration.toFixed(2)+'초';
  time.setAttribute('aria-valuetext',seconds.toFixed(2)+'초');
  for(const button of frames.children){
    button.setAttribute('aria-pressed',String(Math.abs(seconds-Number(button.value))<.005));
  }
}
function tick(now){
  if(last===null)last=now;
  // Keep the fractional remainder between display refreshes, even at slow speed.
  const interval=1000/(fps*Number(speed.value));
  const steps=Math.floor((now-last)/interval);
  if(steps>0){
    last+=steps*interval;
    seconds=(seconds+steps/fps)%duration;
    draw();
  }
  request=requestAnimationFrame(tick);
}
function pause(){
  cancelAnimationFrame(request);
  request=null;
  play.textContent='▶ 재생';
}
function seek(at){
  pause();
  seconds=at;
  draw();
}
play.onclick=()=>{
  if(request!==null)return pause();
  if(seconds>=duration)seek(0);
  last=null;
  request=requestAnimationFrame(tick);
  play.textContent='Ⅱ 일시 정지';
};
speed.onchange=()=>{last=null;};
time.oninput=()=>seek(time.valueAsNumber);

function show(){
  const cue=createGuidedCue(spec.id);
  cue.options.style=shape.value;
  const {original,pixel}=materialPair(cue);
  const role=spec.material;
  views=[original,pixel].map(project=>({project,compiled:compileProject(project)}));
  duration=pixel.duration;
  fps=pixel.fps;
  crop=cameraFor(cue);
  const zoom=Math.floor(Math.min(516/crop.width,400/crop.height));
  $('main').style.setProperty('--size',crop.width+'px');
  $('main').style.setProperty('--zoom',crop.width*zoom+'px');
  $('#before').textContent=shape.value;
  $('#after').textContent=notes[role][shape.selectedIndex];
  $('#settings').textContent=shape.value+' · '+duration+'초 · '+fps+' fps';
  time.max=duration;
  const scenes=role==='smoke'?[[.2,'피어남'],[.6,'부풀기'],[.8,'말림'],[1.1,'흩어짐']]:
    [.1,.32,.55,.8].map(q=>[Number((duration*q).toFixed(2)),Math.round(q*100)+'%']);
  frames.replaceChildren();
  for(const [at,name] of scenes){
    const button=document.createElement('button');
    const label=document.createElement('div'),stamp=document.createElement('span');
    stamp.textContent=at.toFixed(2)+'초';
    label.append(name,stamp);
    const preview=document.createElement('div');
    preview.className='preview';
    preview.setAttribute('aria-hidden','true');
    preview.append(document.createElement('canvas'),document.createElement('canvas'));
    button.append(label,preview);
    button.value=at;
    button.onclick=()=>seek(at);
    frames.append(button);
  }
  seconds=scenes[1][0];
  last=null;
  updateView();
}
function updateView(){
  $('main').classList.toggle('bright',$('#bright').checked);
  $('main').classList.toggle('actual',$('#actual').checked);
  for(const button of frames.children)drawPair(button.querySelectorAll('canvas'),Number(button.value));
  draw();
}
function select(role){
  spec=materialById('part-'+role);
  for(const button of $('#materials').children)button.setAttribute('aria-pressed',String(button.value===role));
  // Only shapes with an earlier drawing have something to compare with.
  shape.replaceChildren(...baseStyles(spec).map(style=>new Option(style,style)));
  $('#presets').hidden=role==='wave';
  $('#presets').hash=role;
  show();
}
for(const role of Object.keys(notes)){
  const button=document.createElement('button');
  button.textContent=role==='body'?'구체':materialById('part-'+role).label;
  button.value=role;
  button.onclick=()=>{
    select(role);
    history.replaceState(null,'','#'+role);
  };
  $('#materials').append(button);
}
shape.onchange=show;
$('#bright').onchange=$('#actual').onchange=updateView;
const fromHash=()=>select(Object.hasOwn(notes,location.hash.slice(1))?location.hash.slice(1):'smoke');
window.addEventListener('hashchange',fromHash);
fromHash();
