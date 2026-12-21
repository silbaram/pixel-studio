import {candidate,contact,strikes,fps,duration} from './bolt.js';
import {player,screen,sourceId,download} from './playback.js';
import {preset} from './preset.js';

const $=s=>document.querySelector(s);
const panels=[...document.querySelectorAll('canvas')].map(screen);
const seed=$('#seed'),style=$('#style'),time=$('#time'),speed=$('#speed');
let at=contact,handle,started,mode='base',reference,old;
const hints={
  base:'첫 섬광이 약해진 25~28f를 보세요. 재방전 사이에도 가는 줄기가 남고 이후 위쪽부터 흩어집니다.',
  forks:'첫 방전의 가는 갈래만 제거했습니다. 본줄기의 굴곡과 타격점은 같습니다.',
  gaps:'방전이 약해지는 8프레임에서 본줄기만 지웁니다. 첫 방전에서 두 칸 앞으로 가서 25f를 기본과 대조하세요.',
  steady:'방전별 강도는 유지하고 각 방전 안의 밝기 변화를 고정했습니다. 0.25배속에서 비교하세요.',
  surface:'타격점의 섬광, 지면 전류, 튀는 불티를 뺀 상태입니다. 공중의 줄기를 비교하세요.'
};
const marks=[[20,'전조'],[contact,'첫 방전'],[25,'약한 줄기'],[26,'점멸'],[strikes[1],'재방전'],[strikes[2],'마지막 방전'],[50,'냉각']];
for(const [n,label] of marks){
  const button=document.createElement('button');
  button.textContent=label+' '+n+'f';
  button.value=n;
  button.onclick=()=>seek(n);
  $('#marks').append(button);
}
function draw(){
  const view={bright:$('#bright').checked,mono:$('#mono').checked,unlit:$('#unlit').checked};
  $('.tiles').classList.toggle('bright',view.bright);
  $('.tiles').classList.toggle('mono',view.mono);
  $('.tiles').classList.toggle('actual',$('#actual').checked);
  const variant={retro:style.value==='B',forks:mode!=='forks',surface:mode!=='surface',steady:mode==='steady',gaps:mode==='gaps'};
  panels[0](reference(at),view);
  panels[1](old(at),view);
  panels[2](candidate(+seed.value,at,variant),view);
  $('#title').textContent='새 시안 '+style.value;
  time.value=at;
  $('output').textContent=at+' / 89f';
  for(const button of $('#marks').children)button.setAttribute('aria-pressed',Number(button.value)===at);
  for(const button of $('#options').children)button.setAttribute('aria-pressed',button.value===mode);
  $('#hint').textContent=hints[mode];
}
function init(){
  reference=player(sourceId,+seed.value);
  old=player('previous',+seed.value);
  draw();
}
function tick(now){
  const n=Math.floor(Math.max(0,now-started)*fps*Number(speed.value)/1000)%duration;
  if(at!==n){at=n;draw()}
  handle=requestAnimationFrame(tick);
}
function play(on){
  cancelAnimationFrame(handle);
  handle=0;
  $('#play').textContent=on?'일시정지':'재생';
  if(on){
    started=performance.now()-at*1000/(fps*Number(speed.value));
    handle=requestAnimationFrame(tick);
  }
}
function seek(n){
  play(false);
  at=(n+duration)%duration;
  draw();
}
for(const b of $('#options').children)b.onclick=()=>{mode=b.value;draw()};
for(const box of document.querySelectorAll('input[type=checkbox]'))box.onchange=draw;
$('#play').onclick=()=>play(!handle);
$('#prev').onclick=()=>seek(at-1);
$('#next').onclick=()=>seek(at+1);
seed.onchange=init;
style.onchange=draw;
speed.onchange=()=>play(!!handle);
time.oninput=()=>seek(+time.value);
$('#save').onclick=()=>{
  play(false);
  try{
    download(preset(+seed.value,style.value==='B'),'strike-'+style.value+'-'+seed.value+'.guided.json');
    $('#notice').textContent='스킬 제작 → 작업 파일 열기에서 방금 받은 JSON 파일을 선택하세요.';
  }catch(error){$('#notice').textContent=error.message}
};
document.addEventListener('visibilitychange',()=>{if(document.hidden)play(false)});
init();
