import {compileGuidedDocument} from '../../src/core/guided-authoring.js';
import {createRenderClient} from '../../src/core/worker-client.js';
import {checkedWork,diffWork,endOf} from './work.js';

async function post(action,data,leaving=false){
  const r=await fetch('/api/mcp',{method:'POST',credentials:'omit',redirect:'error',mode:'same-origin',
    headers:{'Content-Type':'application/json'},body:JSON.stringify({action,...data}),
    keepalive:leaving,signal:AbortSignal.timeout(5000)});
  if(r.status===404)throw Error('이 서버에는 연결 기능이 없습니다. 최신 Studio 서버의 4183 포트를 사용하세요.');
  const result=await r.json();
  if(!r.ok)throw Error(result.error||'연결 오류');
  return result;
}

const pretty=value=>value===null?'없음':typeof value==='object'?JSON.stringify(value):String(value);
const labels={offsetX:'가로',offsetY:'세로','beats.hit (F)':'충돌 (F)','beats.launch (F)':'발사 (F)','delay (F)':'시작 (F)','duration (F)':'길이 (F)',effect:'재료',follow:'따라가기',link:'시간 연결',enabled:'표시','placement.scale':'크기'};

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
    '<label id="mcp-pair" hidden>대화에 붙여 넣을 일회용 코드 · 2분 이내<input id="mcp-code" readonly autocomplete="off"></label>'+
    '<section id="mcp-proposal" hidden><header><strong id="mcp-version">수정안 미리보기</strong><button id="mcp-compare">현재 작업 보기</button></header>'+
    '<canvas width="768" height="560" aria-label="수정안"></canvas>'+
    '<label id="mcp-scrub"><output></output><input aria-label="수정안 프레임" type="range" min="0" step="1"></label>'+
    '<ol aria-label="변경 내역" tabindex="0"></ol></section>'+
    '<div id="mcp-actions"><div hidden id="mcp-decision"><button id="mcp-apply" class="primary">이 수정안 적용</button><button id="mcp-cancel">취소</button></div>'+
    '<button hidden id="mcp-close">연결 해제</button></div>';
  document.body.append(box);
  const $=s=>box.querySelector(s),message=text=>$('#mcp-message').textContent=text;
  const slider=$('input[type=range]'),canvas=$('canvas'),accept=$('#mcp-apply'),cancel=$('#mcp-cancel'),compare=$('#mcp-compare');
  let session=null,proposal=null;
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
    proposal?.worker.dispose();proposal=null;
    button.classList.remove('has-proposal');
    if($('#mcp-proposal').contains(document.activeElement)||$('#mcp-decision').contains(document.activeElement))$('#mcp-hide').focus();
    $('#mcp-proposal').hidden=$('#mcp-decision').hidden=true;$('ol').replaceChildren();
    canvas.getContext('2d').clearRect(0,0,canvas.width,canvas.height);
  }
  function stop(reason,leaving=false){
    const s=session;session=null;
    if(s){
      clearTimeout(s.timer);
      if(s.key)post('close',{key:s.key},leaving).catch(()=>{});
    }
    clearPreview();
    $('#mcp-code').value='';$('#mcp-pair').hidden=$('#mcp-close').hidden=true;
    $('#mcp-invite').hidden=$('#mcp-intro').hidden=false;
    button.textContent='MCP 연결';button.classList.remove('connected');message(reason);
  }
  $('#mcp-close').onclick=()=>{stop('연결을 해제했습니다.');$('#mcp-invite').focus();};
  window.addEventListener('pagehide',()=>stop('연결이 종료됐습니다.',true));

  async function draw(p){
    if(p.drawing||proposal!==p)return;
    p.drawing=true;accept.disabled=true;
    const n=Number(slider.value),before=p.before,{recipe,scenario}=before?p.current:p.compiled;
    try{
      const result=n/30>scenario.duration?null:await p.worker.renderScenario(recipe,scenario.id,n/30,{...recipe.preview,background:'#101722',pass:'composite'});
      if(proposal!==p||p.busy)return;
      p.drawing=false;
      if(n!==Number(slider.value)||before!==p.before)return draw(p);
      const ctx=canvas.getContext('2d');
      if(result)ctx.putImageData(new ImageData(result.rgba,result.width,result.height),0,0);
      else ctx.clearRect(0,0,canvas.width,canvas.height);
      $('#mcp-version').textContent=before?'현재 작업':'수정안 미리보기';
      $('output').textContent='F'+n;
      accept.disabled=before;
    }catch(e){
      if(proposal===p){p.drawing=false;message('미리보기 실패 · '+e.message);}
    }
  }
  slider.oninput=()=>{if(proposal)draw(proposal);};
  compare.onclick=()=>{
    if(!proposal||proposal.busy)return;
    proposal.before=!proposal.before;
    compare.textContent=proposal.before?'수정안 보기':'현재 작업 보기';
    draw(proposal);
  };

  function show(s,item){
    if(item.base!==s.revision||s.original!==read())return;
    const doc=checkedWork(item.candidate);
    if(doc.id!==s.original.id||!endOf(doc))throw Error('작업 ID가 다르거나 보이는 레이어가 없습니다.');
    const rows=diffWork(s.original,doc);
    if(!rows.length)throw Error('차이가 없습니다.');
    const compiled=compileGuidedDocument(doc);
    for(const r of rows){
      const li=document.createElement('li');
      li.textContent=(r.via==='linked'?'[연동] ':'')+(r.layer??'기준')+' · '+(labels[r.field]??r.field)+'  '+pretty(r.before)+' → '+pretty(r.after);
      $('ol').append(li);
    }
    proposal={id:item.id,base:item.base,doc,original:s.original,compiled,before:false,
      current:compileGuidedDocument(s.original),worker:createRenderClient({timeoutMs:8000})};
    compare.textContent='현재 작업 보기';
    slider.max=String(Math.max(endOf(doc),endOf(s.original))-1);slider.value=String(item.frame);slider.disabled=false;
    cancel.disabled=false;$('#mcp-proposal').hidden=$('#mcp-decision').hidden=false;
    button.classList.add('has-proposal');button.textContent='MCP 제안';
    setOpen(true);message('현재 작업은 그대로입니다. 변경 '+rows.length+'개를 확인하세요.');
    draw(proposal);
  }
  async function finish(approve){
    const p=proposal,s=session;
    if(!p||p.busy||!s)return;
    if(document.activeElement===accept||document.activeElement===cancel)$('#mcp-hide').focus();
    p.busy=true;accept.disabled=cancel.disabled=slider.disabled=true;
    const fields={key:s.key,id:p.id,base:p.base};
    let status='cancelled',note='제안을 취소했습니다.';
    if(approve){
      try{
        if(read()!==p.original)throw Error('작업이 이미 바뀌었습니다.');
        await post('claim',fields);
        if(session!==s||proposal!==p)return;
        if(read()!==p.original)throw Error('작업이 바뀌었습니다.');
        apply(p.doc,Number(slider.value));
        status='applied';note='적용했습니다. 실행 취소 한 번으로 되돌릴 수 있습니다.';
      }catch(e){status='conflict';note='적용하지 않았습니다. '+e.message;}
    }
    if(session!==s)return;
    try{await post('finish',{...fields,status});}
    catch{if(session===s)stop(note+' 연결 상태를 다시 확인하세요.');return;}
    if(session!==s)return;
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
      if(reply.paired&&!s.paired){
        if(document.activeElement===$('#mcp-code'))$('#mcp-hide').focus();
        s.paired=true;$('#mcp-code').value='';$('#mcp-pair').hidden=true;
        button.classList.add('connected');button.textContent='MCP 연결 중';
        message('이 탭의 작업을 공유 중입니다. 탭을 새로 열면 다시 연결하세요.');
      }
      s.sent=reply.revision;
      if(reply.proposal&&!proposal&&read()===original)show(s,reply.proposal);
    }catch(e){
      if(session===s)stop(e.message);
    }finally{
      if(session===s)s.timer=setTimeout(()=>poll(s),s.paired&&!s.sent?0:650);
    }
  }
  $('#mcp-invite').onclick=async()=>{
    if(session)return;
    const s=session={revision:0,work:read().id};
    if(document.activeElement===$('#mcp-invite'))$('#mcp-hide').focus();
    $('#mcp-invite').hidden=true;
    try{
      checkedWork(read());
      const invite=await post('invite',{});
      if(session!==s)return;
      s.key=invite.key;
      $('#mcp-code').value=invite.code;$('#mcp-pair').hidden=$('#mcp-close').hidden=false;
      $('#mcp-intro').hidden=true;message('연결할 대화에만 코드를 알려 주세요.');
      poll(s);
    }catch(e){if(session===s)stop(e.message);}
  };
}
