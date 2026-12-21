import {sourceId,player,screen,download} from './playback.js';
import {fps} from './bolt.js';

const cases=[
  [sourceId,'낙뢰 원본','전기',12],
  ['candidate','낙뢰 시안 A','전기',12],
  ['steady','시안 A · 점멸 강도 고정','전기',12],
  ['previous','이전 낙뢰 시안','전기',12],
  ['fire/flame-pillar','화염 기둥','불',9],
  ['water/geyser','간헐천','물',36],
  ['ice/ice-spikes','얼음 가시','얼음',7],
  ['explosions/smoke-bomb','연막','연기',23]
];
const $=s=>document.querySelector(s);
const paint=screen($('canvas'),{legacySmoothing:true}),form=$('form'),next=$('[type=submit]');
const count=cases.length,frames=45,seed=5;
const deck=[...cases];
for(let i=deck.length-1;i>0;i--){
  const j=Math.floor(Math.random()*(i+1));
  [deck[i],deck[j]]=[deck[j],deck[i]];
}
const results=[];
let sample,started,at=0,handle,played;
function choose(container,name,labels){
  for(const value of labels){
    const label=document.createElement('label'),input=document.createElement('input');
    input.type='radio';
    input.name=name;
    input.value=value;
    label.append(input,value);
    $(container).append(label);
  }
}
choose('#choices','answer',['불','얼음','물','전기','연기','모르겠음']);
choose('#scores','score',['1 매우 어색','2','3 보통','4','5 매우 자연스러움']);
function enable(){
  next.disabled=!(played&&form.elements.answer.value&&form.elements.score.value);
}
function tick(now){
  const index=Math.max(0,Math.floor((now-started)*fps/1000));
  if(index>=frames-1&&!played){played=true;enable()}
  if(index%frames!==at){
    at=index%frames;
    sample(at);
  }
  handle=requestAnimationFrame(tick);
}
function play(on){
  cancelAnimationFrame(handle);
  handle=0;
  $('#play').textContent=on?'일시정지':'재생';
  if(on){
    started=performance.now()-at*1000/fps;
    handle=requestAnimationFrame(tick);
  }
}
function show(){
  const [id,,,start]=deck[results.length];
  const render=player(id,seed);
  sample=i=>paint(render(start+i),{unlit:true,mono:true,fit:id.includes('/')&&id!==sourceId});
  form.reset();
  played=false;
  enable();
  at=0;
  sample(0);
  const last=results.length===count-1;
  $('#count').textContent=(results.length+1)+' / '+count;
  next.textContent=last?'결과 확인':'다음 영상 →';
  play(!matchMedia('(prefers-reduced-motion: reduce)').matches);
}
function finish(){
  play(false);
  $('#quiz').hidden=true;
  $('#result').hidden=false;
  const correct=results.filter(r=>r.answer===r.target).length;
  $('#summary').textContent=count+'개 중 '+correct+'개가 의도한 재질과 일치했습니다. 한 사람의 응답이며 대조 영상도 포함됩니다.';
  for(const [i,r] of results.entries()){
    const tr=$('tbody').insertRow();
    for(const text of [i+1,r.label,r.answer,r.score+' / 5'])tr.insertCell().textContent=text;
  }
}
$('#play').onclick=()=>play(!handle);
form.onchange=enable;
form.onsubmit=event=>{
  event.preventDefault();
  if(next.disabled||results.length>=count)return;
  const [id,label,target,start]=deck[results.length];
  results.push({id,label,target,start,answer:form.elements.answer.value,score:Number(form.elements.score.value[0])});
  if(results.length===count)finish();
  else show();
};
$('#save').onclick=()=>download(JSON.stringify({
  schema:'pixel-studio/material-review@1',seed,fps,frames,mono:true,unlit:true,results
},null,2),'material-review.json');
$('#again').onclick=()=>location.reload();
document.addEventListener('visibilitychange',()=>{if(document.hidden)play(false)});
show();
