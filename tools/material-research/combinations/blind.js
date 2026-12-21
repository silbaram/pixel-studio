import {download} from '../../electric-study/playback.js';
import {materials} from './forms.js';
import {prepare} from './trial-frames.js';
import {answers,cohort,display,firstCount,groups,itinerary,questions,report,revision,
  schedule,validateResponse,validateSession} from './trial-plan.js';

const $=selector=>document.querySelector(selector);
const review=new URLSearchParams(location.search).get('mode')==='review';
const key=revision+(review?'/review':'/participant');
const usedKey=revision+'/completed';
const labels={first:'첫 판별',review:'제작자 점검',exposed:'사전 노출 · 별도 기록'};
const prompts={
  natural:'어느 쪽 움직임이 더 자연스러운가요?',
  direction:'어느 쪽에서 진행 방향이 더 잘 보이나요?',
  position:'어느 쪽에서 터지는 위치가 더 뚜렷한가요?',
  timing:'어느 쪽에서 터지는 순간이 더 뚜렷한가요?'
};
const identify=[...answers.map(m=>[m,materials[m].name]),['unsure','모르겠어요']];
const difference=[['same','같아 보여요'],['different','달라 보여요'],['unsure','모르겠어요']];
const sides=[['left','①번'],['right','②번'],['tie','비슷해요'],['unsure','모르겠어요']];
const form=$('#form'),slot=$('#slot');
let state,plan,trial,group,seen=false,images=[],animation=0,view=null,request=0;
const warn=message=>$('#warning').textContent=message;

function persist(){
  try{sessionStorage.setItem(key,JSON.stringify(state))}
  catch{warn('이 탭의 임시 저장 공간을 사용할 수 없습니다. 창을 닫지 말고 끝까지 진행한 뒤 결과를 저장해 주세요.')}
}
function used(){
  try{
    const numbers=JSON.parse(localStorage.getItem(usedKey)??'[]');
    return Array.isArray(numbers)?numbers:[];
  }catch{return []}
}
function profile(){
  const role=$('#role').value,prior=$('#prior').value;
  if(!role||!prior)return null;
  return {role,prior,slot:Number(slot.value)};
}
function configure(){
  const p=profile(),type=p&&cohort(p);
  const completed=used();
  for(const option of slot.options){
    const taken=type==='first'&&completed.includes(Number(option.value));
    option.disabled=taken;
    option.textContent=option.value+'번'+(taken?' · 저장됨':'');
  }
  if(slot.selectedIndex<0||slot.selectedOptions[0].disabled){
    slot.selectedIndex=Array.from(slot.options).findIndex(o=>!o.disabled);
  }
  $('#start').disabled=!p||slot.selectedIndex<0;
  $('#badge').textContent=labels[type]??'참여 준비';
  $('#guide').textContent=!p?'두 질문에 답한 뒤 시작하세요.':type!=='first'?
    '첫 판별 집계에서 제외됩니다. 순번은 문항 배치에만 사용됩니다.':
    slot.selectedIndex<0?'이 브라우저에서는 여섯 순번 모두 저장했습니다.':'안내받은 번호를 골라 주세요. 같은 번호는 한 사람만 사용해요.';
}

function options(container,name,title,items){
  const field=document.createElement('fieldset'),legend=document.createElement('legend');
  legend.textContent=title;
  field.append(legend);
  const row=document.createElement('div');
  for(const [value,text] of items){
    const input=document.createElement('input'),label=document.createElement('label');
    input.type='radio';input.name=name;input.value=value;
    label.append(input,text);row.append(label);
  }
  field.append(row);container.append(field);
}

function update(){
  const answer=form.elements.answer.value,ask=answer==='different';
  $('#details').hidden=!ask;
  if(!ask){
    for(const radio of $('#ratings').querySelectorAll('input'))radio.checked=false;
    $('#note').value='';
  }
  const complete=!ask||questions(trial).every(name=>form.elements[name].value);
  $('#next').disabled=!(seen&&answer&&complete);
}

function stop(){
  ++request;
  cancelAnimationFrame(animation);
  view=null;
}

function paint(n){
  for(const {ctx,clip} of view.layers){
    if(n<view.length)ctx.putImageData(new ImageData(clip.frame(n),display.w,display.h),0,0);
    else{ctx.fillStyle=display.background;ctx.fillRect(0,0,display.w,display.h)}
  }
  if(view.extra&&n<view.length){
    $('#scrub').value=n;
    $('#frame').textContent=n+'번';
  }
}

function step(now){
  if(!view||view.paused||document.hidden)return;
  // Advance by at most one image per repaint so a slow tab cannot skip the flash.
  if(now>=view.due){
    view.n=(view.n+1)%(view.length+display.gap);
    paint(view.n);
    view.due=Math.max(view.due+1000/display.fps,now);
    if(view.n===view.length-1){
      view.loops++;
      if(!view.extra){
        state.current.loops++;
        persist();
        if(!seen){
          seen=true;$('#watch').textContent='반복 재생 중 · 응답할 수 있어요.';
          update();
        }
      }
    }
  }
  animation=requestAnimationFrame(step);
}

async function show(clips,mode='mono',extra=false){
  stop();
  const token=request,box=$(extra?'#replay':'#screen');
  box.textContent='영상 준비 중…';
  const sources=await Promise.all(clips.map(c=>prepare(c,mode)));
  if(request!==token)return;
  box.replaceChildren();
  const layers=sources.map((clip,i)=>{
    const figure=document.createElement('figure'),canvas=document.createElement('canvas');
    canvas.width=display.w;canvas.height=display.h;
    const name=clips.length>1?['①','②'][i]:'판별 영상';
    canvas.setAttribute('aria-label',name);
    if(clips.length>1){
      const caption=document.createElement('figcaption');
      caption.textContent=name;
      figure.append(caption);
    }
    figure.append(canvas);box.append(figure);
    return {clip,ctx:canvas.getContext('2d')};
  });
  const length=clips[0].frames;
  view={layers,length,extra,n:-1,due:performance.now(),loops:0,paused:false};
  if(extra){
    $('#scrub').max=length-1;
    $('#play').textContent='일시정지';
    $('#save').disabled=false;
    $('#play').disabled=$('#scrub').disabled=false;
    state.replays.push({number:Number($('#number').value),mode,image:sources[0].id,observations:[]});
    persist();
  }else{
    images=sources.map(c=>c.id);
    if(state.current.images&&state.current.images.some((v,i)=>v!==images[i])){
      stop();warn('저장된 회차와 영상이 달라졌습니다. 같은 버전에서 이어 주세요.');return;
    }
    state.current.images=images;
    persist();
  }
  step(performance.now());
}

const failed=()=>warn('영상을 준비할 수 없습니다. 작업실의 127.0.0.1 주소에서 다시 열어 주세요.');
function present(){
  const list=itinerary(plan,state.responses),index=state.responses.length;
  trial=list[index];
  if(!trial)return finish();
  seen=false;
  const first=trial.kind==='first',extra=trial.kind==='followup';
  $('#quiz').hidden=false;
  $('#phase').textContent=first?'01　첫인상':extra?'02　추가 비교':'02　두 영상 비교';
  const n=first?index+1:extra?1:index-firstCount+1;
  const total=first?firstCount:extra?1:plan.main.length-firstCount;
  $('#progress').textContent=n+' / '+total;
  $('progress').max=total;$('progress').value=n;
  $('#question').textContent=first?'어떤 재질로 보이나요?':'두 영상에 차이가 보이나요?';
  $('#watch').textContent='흑백 · 1배 · 한 번 재생 후 응답 가능';
  $('#answers').replaceChildren();$('#ratings').replaceChildren();$('#note').value='';
  options($('#answers'),'answer',first?'한 가지를 선택해 주세요.':'두 영상을 함께 봐 주세요.',first?identify:difference);
  if(!first)for(const field of questions(trial))options($('#ratings'),field,prompts[field],sides);
  $('#next').textContent=index===firstCount-1?'두 영상 비교로 →':'다음 →';
  update();
  $('#question').focus({preventScroll:true});window.scrollTo(0,0);
  show(trial.clips).catch(failed);
}

function begin(saved){
  state=saved;
  group=cohort(state.profile);
  plan=schedule(state.profile);
  $('#intro').hidden=true;
  $('#badge').textContent=labels[group];
  persist();
  present();
}
$('#profile').onchange=configure;
$('#profile').onsubmit=event=>{
  event.preventDefault();
  configure();
  if($('#start').disabled)return;
  const p=profile();
  p.orderSeed=crypto.getRandomValues(new Uint32Array(1))[0];
  begin({revision,profile:p,responses:[],replays:[],current:{loops:0,resumes:0}});
};
form.onchange=update;
form.onsubmit=event=>{
  event.preventDefault();
  if(!trial||$('#next').disabled||!seen)return;
  const answer=form.elements.answer.value;
  const row={...state.current,images,answer,note:$('#note').value.trim()};
  if(answer==='different')for(const field of questions(trial))row[field]=form.elements[field].value;
  validateResponse(trial,row);
  stop();
  state.responses.push(row);
  state.current={loops:0,resumes:0};
  persist();present();
};

function finish(){
  stop();
  $('#quiz').hidden=true;$('#finish').hidden=false;
  $('#screen').replaceChildren();
  $('#finish h1').focus();
  $('#counts').textContent='첫인상 12편과 두 영상 비교 '+(state.responses.length-firstCount)+'쌍을 기록했습니다.';
  $('#resultInfo').textContent=group==='first'?'진행자에게 저장한 파일을 전달해 주세요.':
    labels[group]+' 기록입니다. 처음 보는 참여자의 집계에는 포함되지 않아요.';
  for(let n=1;n<=firstCount;n++)$('#number').add(new Option(n+'번',n));
  options($('#recheck'),'reanswer','다시 본 뒤에는 어떤 재질로 보이나요?',identify);
}
function showExtra(){
  stop();
  $('#save').disabled=$('#extra').open;
  if(!$('#extra').open)return;
  $('#play').disabled=$('#scrub').disabled=$('#record').disabled=true;
  $('#repeatForm').reset();$('#added').textContent='';
  $('#saved').textContent='추가 관찰을 포함하려면 결과 파일을 다시 저장하세요.';
  $('#again').disabled=true;
  show(plan.main[Number($('#number').value)-1].clips,$('#mode').value,true).catch(()=>{$('#save').disabled=false;failed()});
}
$('#extra').ontoggle=showExtra;
$('#number').onchange=$('#mode').onchange=showExtra;
function pause(flag){
  if(!view?.extra||view.paused===flag)return;
  view.paused=flag;
  cancelAnimationFrame(animation);
  $('#play').textContent=flag?'재생':'일시정지';
  if(flag&&view.n>=view.length){view.n=view.length-1;paint(view.n)}
  if(!flag){view.due=performance.now();step(view.due)}
}
$('#play').onclick=()=>{if(view?.extra)pause(!view.paused)};
$('#scrub').oninput=event=>{
  const n=Number(event.target.value);
  pause(true);view.n=n;paint(n);
};
$('#repeatForm').onchange=()=>{$('#record').disabled=!view?.extra};
$('#repeatForm').onsubmit=event=>{
  event.preventDefault();
  if(!view?.extra||$('#record').disabled)return;
  const answer=event.target.elements.reanswer.value;
  state.replays.at(-1).observations.push({answer,still:view.paused?view.n:null,loops:view.loops});
  $('#added').textContent='기록했어요. 결과 파일을 다시 저장해 주세요.';
  $('#record').disabled=$('#again').disabled=true;
  event.target.reset();persist();
};
$('#save').onclick=()=>{
  const data=report(state);
  const suffix=group==='first'?'p'+state.profile.slot:group;
  const name=revision+'-'+suffix+'.json';
  download(JSON.stringify(data,null,2),name);
  if(group==='first'){
    try{localStorage.setItem(usedKey,JSON.stringify([...new Set([...used(),state.profile.slot])]))}
    catch{warn('이 브라우저에 사용한 순번을 표시하지 못했습니다. 다음에는 다른 순번을 선택해 주세요.')}
  }
  $('#saved').textContent=name+' 다운로드를 요청했습니다. 파일을 확인한 뒤 다음 회차를 준비하세요.';
  $('#again').disabled=false;
};
$('#again').onclick=()=>{
  try{sessionStorage.removeItem(key)}catch{}
  location.reload();
};
document.addEventListener('visibilitychange',()=>{
  cancelAnimationFrame(animation);
  if(view&&!document.hidden){view.due=performance.now();step(view.due)}
});

for(let n=1;n<=groups.length;n++)slot.add(new Option(n+'번',n));
if(review){
  $('#role').value='maker';$('#prior').value='unsure';
  $('#roleLabel').hidden=true;
  $('#slotLabel').textContent='미리 볼 배정 순번';
  $('#start').textContent='점검 시작 →';
}
function init(){
  let saved;
  try{saved=JSON.parse(sessionStorage.getItem(key))}
  catch{warn('이 탭에서 이전 응답을 복원할 수 없습니다.')}
  if(saved){
    try{
      validateSession(saved);
      if(review&&saved.profile.role!=='maker')throw Error('Unexpected profile');
      saved.current.resumes++;
      begin(saved);
      return;
    }catch{warn('이 탭의 이전 회차를 복원하지 못했습니다. 시작하면 새 회차로 기록됩니다.')}
  }
  $('#intro').hidden=false;
  configure();
}
init();
