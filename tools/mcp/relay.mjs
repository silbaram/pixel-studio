// Same-origin rendezvous inside the Studio HTTP server. Only an explicit tab
// invitation creates a room. A pairing code is exchanged once for a different
// credential. No browser storage, URLs, cookies or filesystem rendezvous.
import {createHash,randomBytes} from 'node:crypto';
import {serverInfo} from './info.mjs';

const secret=()=>randomBytes(18).toString('base64url');
const sessions=new Set();
// A normal close revokes both keys immediately. Keep only a short-lived
// receipt per role for a final tab poll or repeated close, never a doc.
const receipts=new Map();
const receipt=(port,browser,key)=>createHash('sha256').update(port+':'+browser+':'+key).digest('hex');
const maxBytes=160*1024;
const pendingMs=120000;
const expired=(s,now)=>s.client?now-s.tabAt>30000||now-s.clientAt>60000:now>s.expires;
function sweep(){
  const now=Date.now();
  for(const [id,r] of receipts)if(r.until<=now)receipts.delete(id);
  for(const s of sessions){
    if(expired(s,now))sessions.delete(s);
    else if(s.pending&&(!s.pending.claimed||(s.confirmApply&&!s.pending.authorized))&&s.pending.until<=now){
      s.last={id:s.pending.id,status:'expired'};s.pending=null;
    }
  }
}
setInterval(sweep,10000).unref();

function exchange(input,browser,port){
  sweep();
  const now=Date.now(),{action,key}=input;
  if(browser&&action==='health')return {version:serverInfo.version};
  if(browser&&action==='invite'){
    if(sessions.size>=8)throw Error('연결 창이 많습니다. 사용하지 않는 연결을 닫아 주세요.');
    const room={port,tab:secret(),code:port+'-'+secret(),expires:now+pendingMs,tabAt:now,compare:input.compare===true,
      // Pre-1.2 tabs only stop polling on an HTTP error. All existing
      // comparison tabs already understand the normal closed response.
      closedPoll:input.closedPoll===true||input.compare===true,confirmApply:input.confirmApply===true};
    sessions.add(room);
    return {key:room.tab,code:room.code,version:serverInfo.version,confirmApply:room.confirmApply};
  }
  if(!browser&&action==='pair'){
    const room=[...sessions].find(s=>s.port===port&&s.code===input.code&&s.code);
    if(!room)throw Object.assign(Error('연결 코드가 잘못되었거나 이미 사용됐습니다.'),{invalidCode:true});
    delete room.code;
    room.client=secret();room.clientAt=now;room.tabAt=now;
    return {key:room.client};
  }
  const room=key&&[...sessions].find(s=>s.port===port&&s[browser?'tab':'client']===key);
  if(!room){
    const r=typeof key==='string'&&key.length===24&&receipts.get(receipt(port,browser,key));
    if(r&&browser&&action==='poll'&&!r.closedPoll)
      throw Object.assign(Error('연결이 해제됐습니다. 이 탭에서 새 코드를 받으세요.'),{gone:true});
    if(r&&((browser&&action==='poll')||action==='close'))return {closed:true,reason:'disconnected',...r.notice};
    throw Object.assign(Error('연결이 만료됐습니다. 탭에서 새 코드를 받으세요.'),{gone:true});
  }
  if(action==='close'){
    sessions.delete(room);
    // Once the final permit has left the relay, closing cannot prove that
    // local persistence was cancelled. Preserve that warning on retry.
    const notice=(room.confirmApply?room.pending?.authorized:room.pending?.claimed)?{applyInFlight:true}:{};
    for(const [role,token] of [[true,room.tab],[false,room.client]]){
      if(!token)continue;
      if(receipts.size>=128)receipts.delete(receipts.keys().next().value);
      receipts.set(receipt(port,role,token),{until:now+30000,closedPoll:room.closedPoll,notice});
    }
    return {closed:true,...notice};
  }
  if(browser){
    room.tabAt=now;
    if(action==='poll'){
      if(!room.client)return {paired:false};
      room.poll=(room.poll??0)+1;
      if(input.revision&&input.revision!==room.revision){
        if(!input.doc||!Number.isSafeInteger(input.revision)||input.revision<=(room.revision??0))throw Error('작업 순서가 바뀌었습니다.');
        if(room.pending){room.last={id:room.pending.id,status:'conflict'};room.pending=null;}
        room.doc=input.doc;room.revision=input.revision;
      }
      const item=room.pending;
      if(item&&item.base!==room.revision)throw Error('기준 작업이 바뀌었습니다.');
      return {paired:true,revision:room.revision,expired:room.last?.status==='expired'?room.last.id:undefined,
        ...(item&&!item.claimed&&item.id!==input.shown?{proposal:item}:{})};
    }
    const item=room.pending;
    if(!item||item.id!==input.id||input.base!==room.revision)throw Error('만료된 제안입니다.');
    if(action==='claim'&&!item.claimed){
      if(item.choices){
        if(!Number.isInteger(input.choice)||!item.choices[input.choice]||item.choices[input.choice].current)
          throw Error('적용할 안을 선택하세요.');
        item.choice=input.choice;
      }
      item.claimed=true;
      if(room.confirmApply){
        item.adjusted=input.adjusted===true;
        item.until=Math.min(item.until,now+5000);
      }
      return {claimed:true};
    }
    // For capable tabs claim only reserves the chosen proposal. This is
    // the last revocable point, immediately before the synchronous UI edit.
    if(action==='authorize'&&room.confirmApply&&item.claimed&&!item.authorized&&
      item.choice===input.choice&&item.adjusted===(input.adjusted===true)){
      item.authorized=true;
      return {authorized:true,id:item.id,base:item.base,choice:item.choice,validUntil:Math.min(item.until,now+1500)};
    }
    if(action==='finish'&&['cancelled','conflict','applied'].includes(input.status)){
      if(input.status==='applied'&&!item.claimed)throw Error('먼저 화면에서 적용하세요.');
      if(room.confirmApply&&input.status==='applied'&&(!item.authorized||
        item.choice!==input.choice||item.adjusted!==(input.adjusted===true)))throw Error('승인된 제안과 다릅니다.');
      room.pending=null;
      room.last={id:item.id,status:input.status,...(input.status==='applied'&&item.choices?{choice:item.choice,adjusted:input.adjusted===true}:{})};
      if(input.status!=='cancelled')room.doc=null;
      return room.last;
    }
  }else{
    room.clientAt=now;
    const status={revision:room.revision,ready:!!room.doc,pending:room.pending?.id,last:room.last,
      relay:serverInfo.version,compare:room.compare,tabIdleMs:now-room.tabAt};
    if(action==='status')return status;
    if(action==='read')return {...status,poll:room.poll??0,doc:room.poll>input.after?room.doc:undefined};
    if(action==='offer'){
      if(status.tabIdleMs>5000)throw Error('탭 응답을 기다리고 있습니다. 원래 탭에서 연결을 확인하세요.');
      if(!room.doc||room.revision!==input.base)throw Error('작업이 바뀌었습니다. read_vfx로 다시 읽으세요.');
      if(room.pending)throw Error('이미 검토 중인 제안이 있습니다. 화면에서 적용 또는 취소하세요.');
      const id=secret();
      if(input.choices!==undefined){
        if(!room.compare||!Array.isArray(input.choices)||input.choices.length<2||input.choices.length>3)
          throw Error('최신 탭에서 2~3개 안을 비교하세요.');
        room.pending={id,base:room.revision,choices:input.choices,scale:input.scale,background:input.background};
      }else room.pending={id,base:room.revision,candidate:input.candidate,frame:input.frame};
      room.pending.until=now+30*60_000;
      return {id,status:'pending'};
    }
  }
  throw Error('이 연결에서 허용하지 않는 요청입니다.');
}

export async function studioRelay(req,res){
  const send=(code,body)=>{
    res.writeHead(code,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});
    res.end(JSON.stringify(body));
  };
  const h=req.headers,port=req.socket.localPort,host='127.0.0.1:'+port;
  const browser=h.origin==='http://'+host&&h['sec-fetch-site']==='same-origin';
  const machine=!h.origin&&!h['sec-fetch-site']&&h['x-pixel-client']==='stdio';
  if(req.method!=='POST'||h.host!==host||!/^127\.0\.0\.1$/.test(req.socket.remoteAddress)||
     h['content-type']!=='application/json'||(!browser&&!machine))
    return send(403,{error:'로컬 Studio 연결만 지원합니다.'});
  const size=Number(h['content-length']);
  if(!Number.isInteger(size)||size<2||size>(machine?224*1024:maxBytes))return send(413,{error:'연결 메시지 크기를 확인하세요.'});
  const chunks=[];
  for await(const chunk of req)chunks.push(chunk);
  let input;
  try{input=JSON.parse(Buffer.concat(chunks).toString('utf8'));}catch{}
  if(!input||typeof input!=='object')return send(400,{error:'잘못된 요청입니다.'});
  try{send(200,exchange(input,browser,port));}
  catch(e){send(409,{error:e.message,...(e.gone?{gone:true}:{}),...(e.invalidCode?{invalidCode:true}:{})});}
}
