import {fps} from '../electric-study/bolt.js';
import {screen,download} from '../electric-study/playback.js';
import * as previous from './trials.js';
import {Rng} from '../../upstream/src/core/index.js';

const round=new URLSearchParams(location.search).get('study');
const third=round==='4c';
const stage4=['4','4b','4c'].includes(round);
const study=stage4?await import('./round'+round+'.js'):previous;
const {pauseFrames,nativeSize}=previous;
const sessionKey='pixel-studio/research-round'+round+'@1';
if(stage4)study.setup();

const $=s=>document.querySelector(s);
const view=$('#view'),form=$('form'),next=$('#next');
const blockLabel={mono:'흑백 · 가산광 끄기',color:'색 복원 · 가산광 끄기',game:'색 · 가산광 켜기'};
const answers=[['불'],['얼음'],['물'],['전기'],['연기'],['모르겠음']];
const decisions=[['same','같아 보여요'],['different','달라 보여요'],['unsure','잘 모르겠어요']];
const preferences=[['left','①번'],['right','②번'],['tie','둘 다 비슷해요']];
const results=[];
let profile,trials,trial,clip,paints,animation,offset,started,index,seen,loops,output;
let shuffleSeed,sourceSeeds;
function persist(){
  if(!stage4)return;
  try{
    const responses=results.map(({answer,preference,trait,note,loops})=>({answer,preference,trait,note,loops}));
    sessionStorage.setItem(sessionKey,JSON.stringify({profile,shuffleSeed,sourceSeeds,responses,decisions:output?.decisions,iceStyle:output?.iceStyle}));
  }catch{
    $('#count').textContent+=' · 이어하기 불가';
  }
}

function choices(node,name,options){
  node.replaceChildren();
  for(const [value,text=value] of options){
    const label=document.createElement('label'),radio=document.createElement('input');
    radio.type='radio';
    radio.name=name;
    radio.value=value;
    label.append(radio,text);
    node.append(label);
  }
}
choices($('#preferences'),'preference',preferences);
if(third)choices($('#traits'),'trait',[...preferences,['unsure','잘 모르겠어요']]);

function update(){
  const answer=form.elements.answer.value;
  const ask=answer==='different';
  $('#detail').hidden=!ask;
  if(third)$('#feature').hidden=!ask;
  if(!ask){
    for(const radio of form.elements.preference)radio.checked=false;
    if(third)for(const radio of form.elements.trait)radio.checked=false;
    $('#note').value='';
  }
  const rated=form.elements.preference.value&&(!third||form.elements.trait.value);
  next.disabled=!(seen&&answer&&(!ask||rated));
}

function draw(n){
  const mono=trial.condition==='mono';
  const display=stage4?study.conditions[trial.condition]:{mono,unlit:mono};
  for(const [i,paint] of paints.entries())paint(clip[n]?.[i],display);
}
function tick(now){
  const frame=Math.max(0,Math.floor((now-started)*fps/1000));
  const duration=clip.length+pauseFrames;
  loops=Math.floor(frame/duration);
  if(index!==frame%duration){
    index=frame%duration;
    draw(index);
  }
  if(!seen&&frame>=clip.length-1){
    seen=true;
    $('#status').textContent='응답 가능';
    update();
  }
  animation=requestAnimationFrame(tick);
}
function play(on){
  if(animation){
    cancelAnimationFrame(animation);
    offset=Math.max(0,performance.now()-started);
    animation=0;
  }
  $('#play').textContent=on?'일시정지':'재생';
  if(on){
    started=performance.now()-offset;
    animation=requestAnimationFrame(tick);
  }
}
function beginClip(autoplay){
  play(false);
  offset=index=loops=0;
  draw(0);
  play(autoplay);
}
function show(){
  play(false);
  trial=trials[results.length];
  const single=trial.kind==='identify',mono=trial.condition==='mono';
  $('#count').textContent=(results.length+1)+' / '+trials.length;
  $('progress').value=results.length;
  $('#phase').textContent=single?'재질 식별':'품질 비교';
  $('#condition').textContent=blockLabel[trial.condition];
  $('#question').textContent=single?'어떤 재질로 보이나요?':'두 영상이 다르게 보이나요?';
  view.replaceChildren();
  view.classList.toggle('mono',mono||trial.condition==='color');
  clip=study.clipFor(trial);
  const tall=stage4&&!single&&trial.material==='fire';
  view.classList.toggle('tall',tall);
  paints=(single?['판별 영상']:['①','②']).map(label=>{
    const figure=document.createElement('figure'),canvas=document.createElement('canvas');
    canvas.setAttribute('aria-label',label);
    if(!single){
      const caption=document.createElement('figcaption');
      caption.textContent=label;
      figure.append(caption);
    }
    figure.append(canvas);
    view.append(figure);
    return screen(canvas,single?{size:nativeSize}:tall?{size:256}:{});
  });
  form.reset();
  if(third)$('#feature legend').textContent=study.question(trial.material);
  choices($('#choices'),'answer',single?answers:decisions);
  seen=false;
  next.textContent=results.length===trials.length-1?'결과 확인':'다음 →';
  update();
  const auto=!matchMedia('(prefers-reduced-motion: reduce)').matches;
  $('#status').textContent=auto?'한 번 보고 응답해 주세요':'재생을 눌러 주세요';
  $('#question').focus({preventScroll:true});
  window.scrollTo(0,0);
  beginClip(auto);
}

function finish({decisions={},iceStyle}={}){
  play(false);
  clip=paints=null;
  $('#quiz').hidden=true;
  $('#links').hidden=$('#result').hidden=false;
  $('#count').textContent=results.length+'개 응답 완료';
  output=study.report(profile,results);
  const {identification:id,comparison}=output.summary;
  function append(tag,text){
    const el=document.createElement(tag);
    el.textContent=text;
    $('#summary').append(el);
    return el;
  }
  if(stage4){
    output.decisions=decisions;
    if(third&&iceStyle)output.iceStyle=iceStyle;
    study.showSummary(output,append,persist);
  }else if(id.total){
    append('h2','재질 식별');
    append('p',id.total+'개 중 '+id.correct+'개 일치 · 모름 '+id.unsure+'개');
    const table=append('table','');
    const header=table.createTHead().insertRow();
    for(const title of ['영상','의도한 재질','내 응답']){
      const th=document.createElement('th');
      th.textContent=title;
      header.append(th);
    }
    const body=table.createTBody();
    for(const r of results.filter(r=>r.kind==='identify')){
      const row=body.insertRow();
      for(const value of [r.label,r.target,r.answer])row.insertCell().textContent=value;
    }
  }
  if(!stage4)showPreviousComparison(comparison,append);
  $('#result h1').focus();
  window.scrollTo(0,0);
}
function showPreviousComparison(comparison,append){
  if(comparison.length)append('p','품질 비교에서는 방전이 약할 때 가는 줄기를 남기거나 잠시 지웠습니다.');
  for(const s of comparison){
    append('h2',blockLabel[s.condition]);
    append('p',`같은 쌍 ${s.controls}회　같음 ${s.matched} · 다름 ${s.falseAlarms} · 모름 ${s.controlUnsure}`);
    append('p',`다른 쌍 ${s.different}회　다름 ${s.detected} · 같음 ${s.missed} · 모름 ${s.unsure}`);
    append('strong',`차이를 본 ${s.detected}회 중　줄기 유지 ${s.keep} · 끊김 ${s.gap} · 비슷함 ${s.tie}`);
  }
  if(comparison.length)append('p','같은 영상끼리의 선택은 선호 집계에서 제외했습니다. 한 번의 결과로 규칙을 확정하지 않습니다.');
}

for(const button of $('#start').children){
  button.onclick=()=>start(button.dataset.mode);
  button.disabled=false;
}
function start(mode,saved){
  profile=saved?.profile??{mode,role:$('#role').value,prior:$('#prior').value};
  shuffleSeed=saved?.shuffleSeed??crypto.getRandomValues(new Uint32Array(1))[0];
  const rng=new Rng(shuffleSeed);
  // The first round 4 tabs used seed 41 for ice identification. Preserve
  // both blocks of any such session, including answers already submitted.
  sourceSeeds=round==='4'&&saved?(saved.sourceSeeds??{...study.sourceSeeds,'ice/ice-spikes':41}):study.sourceSeeds;
  trials=study.makeTrials(mode,()=>rng.next(),sourceSeeds);
  if(saved){
    for(const [i,{answer,preference,trait,note,loops}] of saved.responses.entries()){
      const rating=answer==='different'?{preference,note}:{};
      if(third&&answer==='different')rating.trait=trait;
      results.push({...trials[i],answer,...rating,loops});
    }
  }
  $('progress').max=trials.length;
  $('#intro').hidden=true;
  $('#quiz').hidden=false;
  if(results.length===trials.length)finish(saved);
  else{
    if((third||round==='4b')&&!saved)persist();
    show();
  }
}
$('#play').onclick=()=>play(!animation);
$('#restart').onclick=()=>beginClip(true);
form.onchange=update;
form.onsubmit=event=>{
  event.preventDefault();
  if(next.disabled||output)return;
  const answer=form.elements.answer.value;
  const rating=answer==='different'?{preference:form.elements.preference.value,note:$('#note').value.trim()}:{};
  if(third&&answer==='different')rating.trait=form.elements.trait.value;
  results.push({...trial,answer,...rating,loops});
  persist();
  if(results.length===trials.length)finish();
  else show();
};
$('#save').onclick=()=>{
  const name='material-review-v'+({'4':3,'4b':4,'4c':5}[round]??2)+'.json';
  download(JSON.stringify(output,null,2),name);
  $('#result .tip').textContent=name+' 다운로드를 요청했습니다. 내려받은 파일을 확인한 뒤 대화에 첨부해 주세요.';
};
$('#again').onclick=()=>{
  if(stage4)try{sessionStorage.removeItem(sessionKey)}catch{}
  location.reload();
};
document.addEventListener('visibilitychange',()=>{if(document.hidden&&animation)play(false)});

if(stage4){
  try{
    const saved=JSON.parse(sessionStorage.getItem(sessionKey));
    if(saved&&Number.isInteger(saved.shuffleSeed)&&Array.isArray(saved.responses)){
      start(saved.profile.mode,saved);
    }
  }catch{
    $('#intro .tip').textContent='이 탭에서는 이전 응답을 복원하지 못했습니다. 끝나면 결과를 저장하세요.';
  }
}
