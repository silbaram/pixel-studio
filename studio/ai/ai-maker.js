// The window that turns a sentence into a draft. It asks the server of the Studio for a plan, checks it once more by itself and plays what was built out
// of it. Until somebody presses 적용 the open work is only looked at: `accept` is the one way from here into it.
import {compileGuidedDocument} from '../../src/core/guided-authoring.js';
import {createDialogPreview} from '../easy/dialog-preview.js';
import {FPS,frameText} from '../easy/frame-time.js';
import {josa} from '../josa.js';
import {checkPlan,planEnd} from './plan.js';
import {buildPlan,mergeDraft} from './plan-document.js';
import {planMaterial} from './plan-materials.js';
import {exampleDrafts} from './examples.js';
import {uiText} from '../i18n/labels.js';

const $=id=>document.querySelector('#'+id);
const DRAFTS=8;
function el(tag,text,cls){const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;return n;}

class DraftError extends Error{constructor(message,{problems=[],code=''}={}){super(message);Object.assign(this,{problems,code});}}

// ---- the server of the Studio
const NO_ROUTE='이 Studio 서버에는 AI 연결 기능이 없습니다. 서버를 새 버전으로 다시 시작하세요.';
async function call(path,options){
  let response;
  try{response=await fetch(path,{cache:'no-store',redirect:'error',credentials:'same-origin',...options});}
  catch(error){
    if(error.name==='AbortError')throw error;
    throw new DraftError('Studio 서버에 연결하지 못했습니다. 실행 창이 열려 있는지 확인한 뒤 다시 시도하세요.',{code:'studio'});
  }
  if(!/^application\/json\b/.test(response.headers.get('content-type')??''))throw new DraftError(NO_ROUTE,{code:'route'});
  let body;
  try{body=await response.json();}
  catch(error){
    if(error.name==='AbortError')throw error;
    throw new DraftError('Studio 서버의 답이 끊겼습니다. 다시 시도하세요.',{code:'studio'});
  }
  if(body?.ok!==true)throw new DraftError(typeof body?.message==='string'?body.message:'초안을 받지 못했습니다. 다시 시도하세요.',
    {code:String(body?.code??''),problems:Array.isArray(body?.problems)?body.problems.filter(p=>typeof p==='string').slice(0,12):[]});
  return body;
}
/** A draft out of a plan, whoever wrote it. */
export function draftOf(given,source){
  const {plan,problems,notes}=checkPlan(given);
  if(!plan)throw new DraftError('받은 조립안이 Studio의 규칙에 맞지 않아 열지 않았습니다.',{problems});
  const built=buildPlan(plan);
  return {...source,plan,notes,document:built.document,layers:built.layers};
}

export function createAiMaker({accept}){
  const dialog=$('ai-maker'),prompt=$('ai-prompt'),make=$('ai-make'),stop=$('ai-stop'),apply=$('ai-apply'),status=$('ai-status'),progress=$('ai-progress'),trouble=$('ai-trouble');
  const preview=createDialogPreview('ai',error=>{status.textContent='미리보기를 그리지 못했습니다. '+error.message;});
  // Drafts stay for as long as the page is open, so that closing the window by mistake loses none of them.
  const drafts=[];
  let session=null,at=-1,model=null,turn=0,running=null,clock=0;
  const shown=()=>drafts[at]??null;

  // ---- the connection
  function showModel(){
    const chip=$('ai-connection'),ready=!!model?.ready;
    chip.dataset.state=model?ready?'ready':'off':'wait';
    chip.textContent=!model?'연결 확인 중':ready?'연결됨 · '+model.model:model.route===false?'서버를 다시 시작하면 연결할 수 있어요':'AI 모델이 연결되지 않았어요';
    $('ai-connect').hidden=ready||!model;
    $('ai-connect-why').textContent=ready||!model?'':model.route===false?NO_ROUTE:
      model.message??(model.problem?'연결 설정을 확인하세요. '+model.problem:'모델을 연결하면 적은 설명으로 새 초안을 만듭니다.');
    $('ai-privacy').textContent=ready?'적은 설명과 재료 목록, 조립 규칙만 '+(model.local?'이 컴퓨터의 모델('+model.host+')에 보냅니다.':model.host+'에 보냅니다.')+' 작업, 이미지와 작업 이름은 보내지 않습니다.':
      '연결하면 적은 설명과 재료 목록, 조립 규칙만 모델에 보냅니다. 작업, 이미지와 작업 이름은 보내지 않습니다.';
    refresh();
  }
  async function connect(){
    model=null;showModel();
    try{const {ready,problem,model:name,host,local,seconds}=await call('/api/ai/status');model={ready:!!ready,problem,model:String(name??''),host:String(host??''),local:!!local,seconds};}
    catch(error){model={ready:false,...(error.code==='route'?{route:false}:{message:error.message})};}
    showModel();
  }

  // ---- asking
  const text=()=>prompt.value.trim();
  /** Whether the draft on the screen is an answer to what stands in the field: the next one is then another try and not a new question. */
  const again=()=>shown()?.ai&&shown().prompt===text();
  function refresh(){
    make.textContent=again()?'↻ 다시 만들기':'✦ 초안 만들기';
    make.disabled=!!running||!model?.ready||text().length<2;
    make.hidden=!!running;stop.hidden=!running;
    $('ai-count').textContent=prompt.value.length+' / '+prompt.maxLength;
    for(const b of document.querySelectorAll('#ai-examples button, #ai-older, #ai-newer'))b.disabled=!!running;
    if(!running){$('ai-older').disabled=at<=0;$('ai-newer').disabled=at>=drafts.length-1;}
    apply.disabled=!!running||!session?.next;
    apply.title=shown()&&!chosen()?'적용 방법을 먼저 고르세요.':'';
  }
  function wait(on){
    clearInterval(clock);
    if(!on){progress.textContent='';return;}
    const from=performance.now(),tell=()=>{progress.textContent='재료를 고르고 시간을 맞추는 중… '+Math.floor((performance.now()-from)/1000)+'초'+(model?.seconds?' (최대 '+model.seconds+'초)':'');};
    tell();clock=setInterval(tell,1000);
  }
  function fault(message='',problems=[]){
    trouble.hidden=!message;
    trouble.replaceChildren(...(message?[el('p',message)]:[]));
    if(problems.length){
      const more=el('details');more.append(el('summary','검사에서 걸린 곳 '+problems.length+'가지'));
      const list=el('ul');list.append(...problems.map(p=>el('li',p)));more.append(list);trouble.append(more);
    }
  }
  async function ask(){
    const words=text();
    if(running||!model?.ready||words.length<2)return;
    const mine=++turn,control=new AbortController(),before=again()?shown():null;
    running=control;fault();status.textContent='';wait(true);refresh();stop.focus();
    try{
      const {plan,model:name,calls}=await call('/api/ai/plan',{method:'POST',signal:control.signal,headers:{'Content-Type':'application/json'},
        body:JSON.stringify({prompt:words,...(before?{previous:before.plan.layers.map(l=>l.material)}:{})})});
      // An answer that comes after 중단, or after the window was closed, belongs to nobody any more.
      if(mine!==turn)return;
      finish();
      keep(draftOf(plan,{ai:true,label:'AI 초안 · '+String(name??model.model),prompt:words,repaired:calls>1}));
      status.textContent=chosen()?'초안을 만들었습니다. 재생해 보고 적용하세요.':'초안을 만들었습니다. 재생해 보고 적용 방법을 고르세요.';
    }catch(error){
      if(mine!==turn)return;
      finish();
      if(error.name==='AbortError')return;
      fault(error.message+(shown()?' 앞에서 만든 초안과 지금 작업은 그대로입니다.':' 지금 작업은 그대로입니다.'),error.problems);
      if(error.code==='route'||error.code==='unset'){model={ready:false,...(error.code==='route'?{route:false}:{})};showModel();}
    }finally{if(mine===turn){refresh();if(dialog.open)(!shown()||trouble.textContent?make:chosen()?apply:$('ai-mode')).focus();}}
  }
  function finish(){running=null;wait(false);}
  function halt(message){
    if(!running)return;
    turn++;running.abort();finish();refresh();
    if(message){status.textContent=message;make.focus();}
  }

  // ---- drafts
  function keep(draft){
    drafts.push(draft);
    if(drafts.length>DRAFTS)drafts.shift();
    at=drafts.length-1;show();
  }
  const momentOf=l=>l.when==='free'?frameText(l.start/FPS)+'부터':{launch:'발사',flight:'비행',hit:'충돌'}[l.when]+(l.gap?' '+(l.gap>0?'+':'−')+Math.abs(l.gap)+'장':'');
  function row(layer,length){
    const li=el('li'),material=planMaterial(layer.material),name=el('span',undefined,'ai-role'),track=el('span',undefined,'ai-track'),bar=el('i');
    name.append(el('b',layer.role),el('small',material.name));
    bar.dataset.when=layer.when;bar.style.left=layer.start/length*100+'%';bar.style.width=Math.max(1.5,layer.frames/length*100)+'%';
    track.append(bar);
    const body=layer.follow&&shown().layers.find(l=>l.id===layer.follow);
    const moment=el('span',momentOf(layer)+(body?' · 「'+body.role+'」 따라감':''),'ai-moment');
    if(body&&globalThis.studioLocale){
      const {english}=globalThis.studioLocale;
      moment.dataset.uiEn=english(momentOf(layer))+' · Follows “'+(shown().ai?body.role:english(body.role))+'”';
    }
    li.append(name,track,moment);
    return li;
  }
  const add=$('ai-mode-add'),fresh=$('ai-mode-new'),together=$('ai-together');
  /** How the draft becomes part of the work. With layers in the work only a person says whether they stay beside it or make room: until then it is null. */
  const chosen=()=>!session?.doc.cues.length?'new':add.checked?'add':fresh.checked?'new':null;
  /** What pressing 적용 would lead to, and with it what the preview plays. Without a choice it leads nowhere and the draft is played alone. */
  function settle(){
    const draft=shown(),old=session?.doc;session.next=null;
    if(!draft)return;
    const mode=chosen();
    if(!mode){preview.load(draft.document,compileGuidedDocument(draft.document),0);preview.start();$('ai-note').textContent='';return;}
    try{
      const next=mode==='add'?mergeDraft(old,draft.document):{document:draft.document,ids:draft.document.cues.map(c=>c.id),note:''},compiled=compileGuidedDocument(next.document);
      session.next={...next,mode,draft,name:draft.plan.title};
      // The new-work preview already has the compiled draft. Only a solo
      // preview of an addition differs from the validated work to apply.
      const solo=mode==='add'&&!together.checked;
      preview.load(solo?draft.document:next.document,solo?compileGuidedDocument(draft.document):compiled,0);
      preview.start();
      $('ai-note').textContent=(next.note??'').trim();
    }catch(error){preview.reset();status.textContent=error.message;}
  }
  function show(){
    const draft=shown(),count=session.doc.cues.length,more=draft?.document.cues.length??0,full=count+more>16;
    $('ai-blank').hidden=!!draft;$('ai-draft').hidden=!draft;$('ai-canvas').dataset.empty=String(!draft);
    $('ai-mode').hidden=!count||!draft;
    // What does not fit is no longer chosen, and nothing else is chosen instead of it.
    add.disabled=full;if(full)add.checked=false;
    $('ai-mode-ask').textContent=chosen()?'적용 방법':'적용 방법을 고르세요';$('ai-mode').dataset.chosen=chosen()??'';
    $('ai-mode-add-text').textContent=full?'지금 '+count+'개 + 초안 '+more+'개는 16개를 넘어 추가할 수 없습니다':'지금 '+count+'개 + 초안 '+more+'개 = 레이어 '+(count+more)+'개';
    $('ai-mode-new-text').textContent='초안 '+more+'개만 열고 지금 '+count+'개는 이전 작업으로 보관';
    $('ai-together-row').hidden=!count||!add.checked;
    if(!draft){preview.reset();refresh();return;}
    const {plan}=draft,end=planEnd(plan),flight=plan.layers.some(l=>l.when==='flight');
    $('ai-badge').textContent=draft.label;$('ai-badge').dataset.kind=draft.ai?'ai':'example';
    $('ai-draft').classList.toggle('model-output',!!draft.ai);
    $('ai-name').textContent=plan.title;$('ai-summary').textContent=plan.summary;
    $('ai-place').textContent=(at+1)+' / '+drafts.length;$('ai-steps').hidden=drafts.length<2;
    $('ai-facts').textContent='레이어 '+plan.layers.length+'개 · '+(flight?'비행 '+(plan.hit.frame-plan.launch.frame)+'장 · ':'')+(plan.layers.some(l=>l.when==='hit')?'충돌 '+plan.hit.frame+'장 · ':'')+'전체 '+end+'장('+(end/FPS).toFixed(2)+'초)';
    $('ai-layers').replaceChildren(...[...draft.layers].sort((a,b)=>a.start-b.start).map(l=>row(l,end)));
    const adjusted=[...(draft.repaired?['첫 답이 검사에 걸려 모델이 한 번 고쳤습니다.']:[]),...draft.notes];
    $('ai-adjusted').hidden=!adjusted.length;
    $('ai-adjusted-list').replaceChildren(...adjusted.map(note=>el('li',note)));
    settle();refresh();
  }
  function step(by){at=Math.max(0,Math.min(drafts.length-1,at+by));status.textContent='';fault();show();}

  // ---- the page
  for(const {id,label,prompt:words,plan} of exampleDrafts){
    const idea=el('button',label+' 요청');idea.type='button';idea.title=words;
    idea.onclick=()=>{prompt.value=uiText(words);refresh();prompt.focus();};
    $('ai-ideas').append(idea);
    const open=el('button',label+' 초안');open.type='button';open.dataset.example=id;
    open.onclick=()=>{
      fault();status.textContent='';
      try{keep(draftOf(plan,{ai:false,label:'예시 초안 · AI 결과 아님',prompt:words}));}catch(error){fault(error.message,error.problems);}
    };
    $('ai-samples').append(open);
  }
  $('ai-form').onsubmit=event=>{event.preventDefault();ask();};
  prompt.oninput=refresh;
  prompt.onkeydown=event=>{if(event.key==='Enter'&&(event.ctrlKey||event.metaKey)&&!event.isComposing){event.preventDefault();ask();}};
  stop.onclick=()=>halt('중단했습니다. 지금 작업은 그대로입니다.');
  $('ai-older').onclick=()=>step(-1);$('ai-newer').onclick=()=>step(1);
  $('ai-retry').onclick=()=>connect();
  // Another port is another place for saved work, so the lines to copy lead back to this one.
  if(location.port&&location.port!=='4181')$('ai-commands').prepend('$env:PORT = "'+location.port+'"\n');
  for(const input of [add,fresh,together])input.onchange=()=>{status.textContent='';show();};
  function close(){
    if(!session)return;
    halt();session=null;preview.close();fault();status.textContent='';
    if(dialog.open)dialog.close();
  }
  $('ai-close').onclick=$('ai-cancel').onclick=close;
  dialog.addEventListener('cancel',event=>{event.preventDefault();close();});
  apply.onclick=()=>{
    if(!session?.next||running)return;
    const {doc,next}=session;
    try{if(accept({original:doc,...next}))close();}
    catch(error){status.textContent=error.message;}
  };
  function open(doc){
    session={doc,next:null};
    // A choice counts for as long as the window is open. It is made anew for whatever work is there the next time.
    add.checked=fresh.checked=together.checked=false;
    dialog.showModal();show();connect();prompt.focus();
  }
  return {open,close,render:preview.render,get active(){return !!session;},get running(){return !!running;}};
}
/** What a person reads once a draft has become part of a work. */
export const appliedText=({mode,name,draft,note})=>(mode==='add'?'「'+name+'」의 레이어 '+draft.document.cues.length+'개를 추가했어요.':'「'+name+'」'+josa(name,'을')+' 새 작업으로 열었어요.')+
  ' 실행 취소 한 번으로 되돌릴 수 있습니다.'+(note??'');
