import {confirmUI} from '../i18n/labels.js';
import {compileGuidedDocument} from '../../src/core/guided-authoring.js';
import {createRenderClient} from '../../src/core/worker-client.js';
import {checkedWork,diffWork,endOf,frame} from './work.js';
import {mountChoices} from './choices.js';
import {FPS,frameTime,moveFrames} from '../easy/frame-time.js';
import {closeRelay,relayResponse} from './relay-response.js';

async function post(action,data,leaving=false){
  let r,text;
  try{
    r=await fetch('/api/mcp',{method:'POST',credentials:'omit',redirect:'error',mode:'same-origin',
      headers:{'Content-Type':'application/json'},body:JSON.stringify({action,...data}),
      keepalive:leaving,signal:AbortSignal.timeout(action==='close'?1500:5000)});
    text=await r.text();
  }catch{
    throw Object.assign(Error('Studio 서버의 응답이 없습니다. 서버와 포트를 확인하세요.'),{offline:true});
  }
  let result;
  try{result=JSON.parse(text);}catch{}
  return relayResponse(action,r.status,result);
}

function pretty(value,field){
  if(value===null)return '없음';
  if(field==='beats')return '발사 F'+frame(value.launch)+' · 충돌 F'+frame(value.hit);
  return typeof value==='object'?JSON.stringify(value):String(value);
}
const labels={offsetX:'가로',offsetY:'세로',beats:'기준 시점','beats.hit (F)':'충돌 (F)','beats.launch (F)':'발사 (F)','delay (F)':'시작 (F)','duration (F)':'길이 (F)',effect:'재료',follow:'따라가기',link:'시간 연결',enabled:'표시','placement.scale':'크기'};

// The candidate has its own worker and canvas. Only the editor-supplied
// commit callback can reach undo history or the local autosave.
export function mountStudioLink({read,apply}){
  if(location.hostname!=='127.0.0.1'||!['4182','4183','4184'].includes(location.port))return;
  const button=document.createElement('button');
  button.id='mcp-open';button.type='button';button.textContent='MCP 연결';
  button.setAttribute('aria-controls','mcp-panel');
  button.setAttribute('aria-expanded','false');
  button.setAttribute('aria-live','polite');
  document.querySelector('#ai-open').after(button);
  const box=document.createElement('aside');
  box.id='mcp-panel';box.hidden=true;box.setAttribute('aria-label','대화 연결');
  box.innerHTML='<header><strong>대화와 연결</strong><button id="mcp-hide">접기</button></header>'+
    '<p role="status" id="mcp-message"></p><div id="mcp-intro">이 탭의 현재 VFX와 이후 편집 내용을 연결한 대화에 공유합니다. 제안은 여기에서 적용할 때만 작업에 반영됩니다.</div>'+
    '<button id="mcp-invite">이 작업의 연결 코드 만들기</button>'+
    '<button id="mcp-check">서버 확인</button><button hidden id="mcp-retry">같은 연결 재시도</button>'+
    '<label id="mcp-pair" hidden>대화에 붙여 넣을 일회용 코드 · 2분 이내<input id="mcp-code" readonly autocomplete="off"></label>'+
    '<section id="mcp-choices" hidden aria-label="전투 비교"></section>'+
    '<section id="mcp-proposal" hidden><header><strong id="mcp-version">수정안 미리보기</strong><button id="mcp-back" hidden>다시 비교</button><button id="mcp-compare">현재 작업 보기</button></header>'+
    '<canvas width="768" height="560" aria-label="수정안"></canvas>'+
    '<label id="mcp-scrub"><output></output><input aria-label="수정안 프레임" type="range" min="0" step="1"></label>'+
    '<div id="mcp-adjust" hidden><select aria-label="조절할 레이어"></select>'+
    '<select aria-label="조절 항목"><option value="start">시작 F</option><option value="x">가로 px</option><option value="y">세로 px</option></select>'+
    '<span></span><button data-step="-1">−1</button><button data-step="1">+1</button><button id="mcp-reset">초기화</button></div>'+
    '<ol aria-label="변경 내역" tabindex="0"></ol></section>'+
    '<div id="mcp-actions"><div hidden id="mcp-decision"><button id="mcp-apply" class="primary">이 수정안 적용</button><button id="mcp-cancel">취소</button></div>'+
    '<button hidden id="mcp-close">연결 해제</button></div>';
  document.body.append(box);
  const $=s=>box.querySelector(s),message=text=>$('#mcp-message').textContent=text;
  const slider=$('input[type=range]'),canvas=$('canvas'),accept=$('#mcp-apply'),cancel=$('#mcp-cancel'),compare=$('#mcp-compare');
  const [layer,field]=$('#mcp-adjust').querySelectorAll('select');
  let session=null,proposal=null,closing=null;
  // The canvas bar can move when the library expands or a file panel opens.
  const bar=button.closest('.stage-heading');
  function positionPanel(){
    if(box.hidden)return;
    const {top,bottom}=bar.getBoundingClientRect();
    const above=top>innerHeight-bottom;
    box.classList.toggle('above',above);
    box.style.setProperty('--panel-offset',Math.max(10,(above?innerHeight-top:bottom)+8)+'px');
  }
  const layout=new ResizeObserver(positionPanel);
  layout.observe(bar);
  layout.observe(document.querySelector('#editor-main'));
  window.addEventListener('scroll',positionPanel,{passive:true});
  window.addEventListener('resize',positionPanel);
  function setOpen(open,focus=false){
    if(!open)proposal?.grid?.pause();
    box.hidden=!open;
    button.setAttribute('aria-expanded',String(open));
    positionPanel();
    if(focus)(open?$('#mcp-hide'):button).focus();
  }
  button.onclick=()=>setOpen(box.hidden,true);
  $('#mcp-hide').onclick=()=>setOpen(false,true);
  box.onkeydown=button.onkeydown=event=>{
    if(event.key==='Escape'&&!box.hidden){
      event.preventDefault();event.stopPropagation();setOpen(false,true);
    }
  };
  $('#mcp-code').onclick=e=>e.target.select();
  function clearPreview(){
    proposal?.worker?.dispose();proposal?.grid?.dispose();proposal=null;
    button.classList.remove('has-proposal');
    if($('#mcp-proposal').contains(document.activeElement)||$('#mcp-decision').contains(document.activeElement)||$('#mcp-choices').contains(document.activeElement))$('#mcp-hide').focus();
    $('#mcp-adjust').hidden=$('#mcp-choices').hidden=$('#mcp-back').hidden=accept.hidden=true;
    $('#mcp-proposal').hidden=$('#mcp-decision').hidden=true;$('ol').replaceChildren();
    canvas.getContext('2d').clearRect(0,0,canvas.width,canvas.height);
  }
  async function stop(reason,{leaving=false,gone=false}={}){
    const s=session;session=null;
    const discarded=s?.held?' 이전 제안의 임시 조절을 폐기했습니다.':'';
    if(s)clearTimeout(s.timer);
    clearPreview();
    $('#mcp-code').value='';$('#mcp-pair').hidden=$('#mcp-close').hidden=true;
    $('#mcp-invite').hidden=$('#mcp-intro').hidden=false;
    $('#mcp-check').hidden=false;$('#mcp-retry').hidden=true;
    button.textContent='MCP 연결';button.classList.remove('connected');
    if(!s?.key||gone)return message(reason+discarded);
    // Drop the local proposal immediately. Keep the old key only for
    // the close receipt, and never update the UI of a subsequent room.
    closing=s;
    $('#mcp-invite').disabled=$('#mcp-check').disabled=true;
    message('이 탭의 공유를 중단했습니다. 중계 해제 확인 중…');
    const send=()=>post('close',{key:s.key},leaving);
    try{
      if(leaving)await send();
      else await closeRelay(send);
    }catch(e){
      const next=s.paired?'대화에서도 disconnect_studio를 호출하세요. 마지막 탭 응답 후 30초까지 연결이 남을 수 있습니다.':
        '이전 코드를 공유하지 마세요. 이미 연결했다면 대화에서도 해제하세요. 초대는 발급 후 2분간 유효합니다.';
      reason+=(e.gone?' '+e.message:' 중계 해제 미확인. '+e.message+' '+next);
    }
    if(closing!==s)return;
    closing=null;
    $('#mcp-invite').disabled=$('#mcp-check').disabled=false;
    if(!session)message((reason||'연결을 해제했습니다.')+discarded);
  }
  $('#mcp-close').onclick=async()=>{
    $('#mcp-hide').focus();
    await stop('');
    if(!session&&!box.hidden&&document.activeElement===$('#mcp-hide'))$('#mcp-invite').focus();
  };
  window.addEventListener('pagehide',()=>stop('연결이 종료됐습니다.',{leaving:true}));
  $('#mcp-check').onclick=async()=>{
    if(session||closing)return;
    try{
      const result=await post('health',{});
      if(!session&&!closing)message('Studio 중계 '+result.version+' · 포트 '+location.port+' · 탭 미연결. 대화 도구가 없으면 프로젝트에서 node tools/mcp/doctor.mjs 실행');
    }catch(e){
      if(!session&&!closing)message(e.message);
    }
  };

  async function draw(p){
    if(p.drawing||proposal!==p)return;
    p.drawing=true;accept.disabled=true;
    const n=Number(slider.value),before=p.before,{recipe,scenario}=before?p.current:p.compiled;
    try{
      const time=frameTime(n);
      const result=time>scenario.duration?null:await p.worker.renderScenario(recipe,scenario.id,time,{...recipe.preview,background:'#101722',pass:'composite'});
      if(proposal!==p||p.busy)return;
      p.drawing=false;
      if(n!==Number(slider.value)||before!==p.before)return draw(p);
      const ctx=canvas.getContext('2d');
      if(result)ctx.putImageData(new ImageData(result.rgba,result.width,result.height),0,0);
      else ctx.clearRect(0,0,canvas.width,canvas.height);
      $('#mcp-version').textContent=before?'현재 작업':p.item?(p.choice+1)+'안 미리보기':'수정안 미리보기';
      $('output').textContent='F'+n;
      accept.disabled=before;
    }catch(e){
      if(proposal===p){p.drawing=false;message('미리보기 실패 · '+e.message);}
    }
  }
  slider.oninput=()=>{if(proposal)draw(proposal);};
  compare.onclick=()=>{
    if(!proposal?.worker||proposal.busy)return;
    proposal.before=!proposal.before;
    compare.textContent=proposal.before?'수정안 보기':'현재 작업 보기';
    draw(proposal);
  };

  function adjustment(){
    const cue=proposal.doc.cues.find(c=>c.id===layer.value);
    return {start:frame(cue.delay),x:cue.offsetX,y:cue.offsetY}[field.value];
  }
  layer.onchange=field.onchange=()=>{$('#mcp-adjust span').textContent=adjustment();};
  $('#mcp-adjust').onclick=event=>{
    const p=proposal,control=event.target.closest('button');
    if(!control||!p?.item||p.busy||p.before||p.original!==read())return;
    const source=p.item.choices[p.choice],id=layer.value;
    try{
      let cursor=Number(slider.value);
      const doc=control.id==='mcp-reset'?source.doc:structuredClone(p.doc);
      if(control.id!=='mcp-reset'){
        const cue=doc.cues.find(c=>c.id===id);
        const step=Number(control.dataset.step);
        if(field.value==='start'){
          const initial=source.doc.cues.find(c=>c.id===id).delay;
          // Derive each step from the source so a round trip restores its
          // exact seconds, including values between two sampled frames.
          const steps=Math.round((cue.delay-initial)*FPS)+step;
          cue.delay=moveFrames(initial,steps);
          cursor=Math.ceil(frame(cue.delay));
        }else cue[field.value==='x'?'offsetX':'offsetY']+=step;
        compileGuidedDocument(checkedWork(doc));
      }
      if(!endOf(doc)||!p.replace&&!diffWork(p.original,doc).length)throw Error('원안과 같습니다. 취소로 유지하세요.');
      clearPreview();show(session,p.item,p.choice,{doc,id,frame:cursor});
      control.focus();
    }catch(e){message('조절하지 않았습니다. '+e.message);}
  };
  function showProposal(section,open=true){
    cancel.disabled=false;
    $(section).hidden=$('#mcp-decision').hidden=false;
    button.classList.add('has-proposal');button.textContent='MCP 제안';
    setOpen(open);
  }
  function show(s,item,choice,edit){
    if(item.base!==s.revision||s.original!==read())return;
    if(item.choices&&choice===undefined){
      proposal={id:item.id,base:item.base,original:s.original,item};
      proposal.grid=mountChoices($('#mcp-choices'),s.original,item,index=>{
        if(session!==s||proposal?.item!==item||proposal.busy||s.original!==read())return;
        clearPreview();
        show(s,item,index);
        $('#mcp-back').focus();
      },message);
      accept.disabled=accept.hidden=true;
      showProposal('#mcp-choices');
      message('충돌 기준을 맞춘 전투 테스트 · '+(item.scale*100)+'% · 한 안을 선택해 변경 내역을 확인하세요. 아직 적용되지 않았습니다.');
      return;
    }
    const option=item.choices?.[choice],doc=checkedWork(edit?.doc??option?.doc??item.candidate);
    if(doc.id!==s.original.id||!endOf(doc))throw Error('작업 ID가 다르거나 보이는 레이어가 없습니다.');
    const replace=option?.mode==='version';
    const rows=replace?[{field:'작업 전체 교체',before:s.original.name+' · '+s.original.cues.length+'층',after:doc.name+' · '+doc.cues.length+'층'},
      ...doc.cues.map(c=>({layer:c.id,field:c.effect,before:null,after:(c.enabled?'F'+frame(c.delay):'꺼짐')}))]:diffWork(s.original,doc);
    if(!rows.length)throw Error('차이가 없습니다.');
    // Added layers have no old counterpart in the editor diff. Include
    // their manual changes relative to the proposed draft as well.
    if(edit&&option.mode!=='patch'){
      const added=new Set(doc.cues.slice(s.original.cues.length).map(c=>c.id));
      rows.push(...diffWork(option.doc,doc).filter(r=>replace||added.has(r.layer)));
    }
    const compiled=compileGuidedDocument(doc);
    for(const r of rows){
      const li=document.createElement('li');
      const prefix=r.layer??(r.field==='beats'?'':'기준');
      li.textContent=(r.via==='linked'?'[연동] ':'')+(prefix?prefix+' · ':'')+(labels[r.field]??r.field)+'  '+pretty(r.before,r.field)+' → '+pretty(r.after,r.field);
      $('ol').append(li);
    }
    proposal={id:item.id,base:item.base,doc,original:s.original,compiled,before:false,choice,item:option?item:null,replace,
      current:compileGuidedDocument(s.original),worker:createRenderClient({timeoutMs:8000})};
    if(edit?.before)proposal.before=true;
    compare.textContent=proposal.before?'수정안 보기':'현재 작업 보기';
    slider.max=String(Math.max(endOf(doc),endOf(s.original))-1);slider.value=String(edit?.frame??option?.hit??item.frame);slider.disabled=false;
    if(option){
      $('#mcp-adjust').hidden=false;
      layer.replaceChildren(...doc.cues.map(c=>new Option(c.id+' · '+c.effect,c.id)));
      if(edit){
        layer.value=edit.id;
        if(edit.field)field.value=edit.field;
      }
      else field.value='start';
      layer.onchange();
      proposal.adjusted=JSON.stringify(doc)!==JSON.stringify(option.doc);
    }
    $('#mcp-back').hidden=!option;accept.hidden=false;
    accept.textContent=replace?'이 안으로 전체 교체':'이 수정안 적용';
    showProposal('#mcp-proposal',edit?.open??true);
    message((edit?.open!==undefined?'같은 제안의 선택과 조절을 복원했습니다. ':'')+
      (replace?'현재 레이어와 설정 전체 교체 · 적용 전 작업을 보관하세요.':'현재 작업 유지 중 · 변경 '+rows.length+'개')+
      (proposal.adjusted?' · 다시 비교하면 조절이 초기화됩니다.':''));
    draw(proposal);
  }
  $('#mcp-back').onclick=()=>{
    const p=proposal;
    if(!p?.item||p.busy||p.original!==read())return;
    clearPreview();show(session,p.item);$('#mcp-playback button').focus();
  };
  async function finish(approve){
    const p=proposal,s=session;
    if(!p||p.busy||!s)return;
    if(approve&&(!p.doc||p.before||p.drawing||accept.disabled||
      (p.replace&&!confirmUI('현재 작업의 레이어·묶음·시드·설정을 이 안으로 모두 교체할까요? 파일은 변경하지 않습니다.'))))return;
    if(document.activeElement===accept||document.activeElement===cancel)$('#mcp-hide').focus();
    p.busy=true;accept.disabled=cancel.disabled=slider.disabled=true;
    const fields={key:s.key,id:p.id,base:p.base,choice:p.choice,adjusted:p.adjusted};
    let status='cancelled',note='제안을 취소했습니다.';
    if(approve){
      try{
        if(read()!==p.original)throw Error('작업이 이미 바뀌었습니다.');
        await post('claim',fields);
        if(session!==s||proposal!==p)return;
        if(read()!==p.original)throw Error('작업이 바뀌었습니다.');
        // A close or copy change may have happened while claim was in
        // flight. Old relays support only a fresh same-room poll here.
        const started=Date.now();
        const grant=s.confirmApply?await post('authorize',fields):await post('poll',{key:s.key,shown:p.id});
        if(session!==s||proposal!==p)return;
        if(grant.closed)return stop('적용하지 않았습니다. 연결이 해제됐습니다. 새 코드를 받으세요.',{gone:true});
        const valid=s.confirmApply?
          grant.id===p.id&&grant.base===p.base&&grant.choice===p.choice&&Date.now()<grant.validUntil:
          grant.paired&&grant.revision===p.base&&grant.expired!==p.id&&!grant.proposal;
        if(!valid||Date.now()-started>=1500)throw Error('적용 확인 시간이 지났습니다. 작업을 다시 읽어 주세요.');
        if(read()!==p.original)throw Error('작업이 바뀌었습니다.');
        apply(p.doc,Number(slider.value),p.replace);
        status='applied';note='적용했습니다. 실행 취소 한 번으로 되돌릴 수 있습니다.';
      }catch(e){
        if(session!==s)return;
        if(e.gone)return stop('적용하지 않았습니다. '+e.message,{gone:true});
        status='conflict';note='적용하지 않았습니다. '+e.message;
      }
    }
    if(session!==s||proposal!==p)return;
    try{
      const outcome=await post('finish',{...fields,status});
      if(outcome.id!==p.id||outcome.status!==status)throw Error('제안 처리 결과가 다릅니다.');
    }
    catch(e){if(session===s)stop(note+' 연결 상태를 다시 확인하세요.',{gone:e.gone});return;}
    if(session!==s||proposal!==p)return;
    clearPreview();button.textContent='MCP 연결 중';message(note);
    if(status==='conflict')stop(note+' 다시 연결하세요.');
  }
  accept.onclick=()=>finish(true);cancel.onclick=()=>finish(false);

  async function poll(s){
    if(session!==s)return;
    try{
      if(proposal?.busy)return;
      const original=read();
      if(original.id!==s.work)throw Error('다른 작업을 열어 연결이 종료됐습니다.');
      if(original!==s.original){
        s.original=original;s.revision++;
        if(proposal){clearPreview();message('편집 내용이 바뀌어 제안을 폐기했습니다. 대화에서 다시 읽어 주세요.');button.textContent='MCP 연결 중';}
      }
      const fields={key:s.key,shown:proposal?.id};
      if(s.paired&&s.sent!==s.revision)Object.assign(fields,{revision:s.revision,doc:checkedWork(original)});
      const reply=await post('poll',fields);
      if(session!==s||proposal?.busy)return;
      if(reply.closed)return stop('연결이 해제됐습니다. 다시 연결하려면 이 탭에서 새 코드를 만드세요.',{gone:true});
      if(s.retrying){
        s.retrying=false;
        button.classList.toggle('connected',reply.paired);
        button.textContent=reply.paired?'MCP 연결 중':'MCP 연결';
        message(reply.paired?'같은 탭에 다시 연결했습니다.':'연결할 대화에만 코드를 알려 주세요.');
      }
      if(reply.paired&&!s.paired){
        if(document.activeElement===$('#mcp-code'))$('#mcp-hide').focus();
        s.paired=true;$('#mcp-code').value='';$('#mcp-pair').hidden=true;
        button.classList.add('connected');button.textContent='MCP 연결 중';
        message('이 탭의 작업을 공유 중입니다. 탭을 새로 열면 다시 연결하세요.');
      }
      s.sent=reply.revision;
      if(proposal&&reply.expired===proposal.id){
        clearPreview();button.textContent='MCP 연결 중';message('검토 시간이 지나 제안을 폐기했습니다. 작업을 다시 읽어 주세요.');
      }
      const held=s.held;
      s.held=null;
      if(held&&reply.paired&&reply.proposal?.id===held.id&&reply.revision===held.base&&
        reply.proposal.base===held.base&&original===held.original&&read()===original&&
        reply.expired!==held.id&&reply.proposal.choices?.[held.choice]){
        // The relay returns only unclaimed, unexpired proposals. Never
        // restore across a room, revision or document identity change.
        show(s,reply.proposal,held.choice,held.edit);
      }else if(reply.proposal&&!proposal&&read()===original)show(s,reply.proposal);
      else if(held)message('작업이 바뀌었거나 제안이 만료되어 임시 조절을 폐기했습니다. 다시 읽어 주세요.');
    }catch(e){
      if(session!==s||proposal?.busy)return;
      if(e.offline||e.state==='serverError'){
        if(proposal?.item&&proposal.doc){
          const {id,base,original,choice,doc,before}=proposal;
          s.held={id,base,original,choice,edit:{doc,before,id:layer.value,field:field.value,frame:Number(slider.value),open:!box.hidden}};
        }
        clearPreview();
        s.paused=true;$('#mcp-retry').hidden=false;
        button.textContent='MCP 재시도';button.classList.remove('connected');
        message(e.message+' 이 탭에서 재시도하세요. '+(s.held?'같은 제안일 때만 임시 조절을 복원합니다.':'만료되면 새 코드가 필요합니다.'));
      }else stop(e.message,{gone:e.gone});
    }finally{
      if(session===s&&!s.paused)s.timer=setTimeout(()=>poll(s),s.paired&&!s.sent?0:650);
    }
  }
  $('#mcp-retry').onclick=()=>{
    const s=session;
    if(!s?.paused)return;
    s.paused=false;s.retrying=true;$('#mcp-retry').hidden=true;
    $('#mcp-hide').focus();message('같은 탭의 연결 확인 중…');
    poll(s);
  };
  $('#mcp-invite').onclick=async()=>{
    if(session||closing)return;
    const s=session={revision:0,work:read().id};
    if(document.activeElement===$('#mcp-invite'))$('#mcp-hide').focus();
    $('#mcp-invite').hidden=$('#mcp-check').hidden=true;
    try{
      checkedWork(read());
      const invite=await post('invite',{compare:true,closedPoll:true,confirmApply:true});
      if(session!==s){
        // The user switched copies while the invitation was in flight.
        // No code was displayed and no document went to this room.
        await closeRelay(()=>post('close',{key:invite.key}));
        return;
      }
      s.key=invite.key;
      s.confirmApply=invite.confirmApply===true;
      $('#mcp-code').value=invite.code;$('#mcp-pair').hidden=$('#mcp-close').hidden=false;
      $('#mcp-intro').hidden=true;message('연결할 대화에만 코드를 알려 주세요.'+(invite.version?'':' 구버전 서버 · 단일 제안만 지원'));
      poll(s);
    }catch(e){if(session===s)stop(e.message);}
  };
  return {
    get sharing(){return !!session;},
    endSharing(){
      if(session)stop('다른 작업을 열어 이 탭의 공유를 중단했습니다. 공유하려면 새 코드를 받으세요.');
    }
  };
}
