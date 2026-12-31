import {request} from 'node:http';
import {randomUUID} from 'node:crypto';
import {closeRelay,relayResponse} from '../../studio/mcp/relay-response.js';

let active;
let last={state:'unpaired'};
const unavailable=()=>Object.assign(Error('로컬 Studio 응답이 없습니다. 포트와 이 탭의 연결을 확인하세요.'),{offline:true});
function post(session,action,fields={}){
  const body=JSON.stringify({action,key:session.key,...fields});
  return new Promise((resolve,reject)=>{
    // Fixed loopback host and approved Studio ports only. Never follow a
    // redirect, use an ambient proxy or send a credential in the URL.
    const req=request({hostname:'127.0.0.1',port:session.port,path:'/api/mcp',method:'POST',agent:false,
      headers:{'Content-Type':'application/json','X-Pixel-Client':'stdio','Content-Length':Buffer.byteLength(body)},
      signal:AbortSignal.timeout(action==='close'?1500:4000)},res=>{
      let size=0;const chunks=[];
      res.on('data',chunk=>{
        if((size+=chunk.length)>160*1024)res.destroy(Error('응답 크기 초과'));
        else chunks.push(chunk);
      });
      res.on('error',()=>reject(unavailable()));
      res.on('end',()=>{
        let result;
        try{result=JSON.parse(Buffer.concat(chunks).toString('utf8'));}catch{}
        try{resolve(relayResponse(action,res.statusCode,result));}
        catch(error){reject(error);}
      });
    });
    req.on('error',()=>reject(unavailable()));
    req.end(body);
  });
}
function forget(session,state='disconnected'){
  clearInterval(session.timer);
  if(active===session){active=undefined;last={state,port:session.port};}
}
export async function disconnect(){
  const session=active;
  if(!session)return last.state==='closeUnconfirmed'?{connected:false,...last}:{connected:false};
  forget(session,'closing');
  const closing=last;
  try{
    const receipt=await closeRelay(()=>post(session,'close'));
    closing.state='disconnected';
    if(receipt.applyInFlight){
      Object.assign(closing,{applyInFlight:true,next:'이미 적용 승인이 발급됐습니다. 원래 탭의 현재 작업과 실행 취소 이력을 확인한 뒤 다시 제안하세요.'});
      return {connected:false,confirmed:true,...closing};
    }
    return {connected:false,confirmed:true};
  }catch(error){
    Object.assign(closing,{state:'closeUnconfirmed',confirmed:false,reason:error.message,
      next:'이 프로세스의 권한은 해제했지만 중계 종료는 미확인입니다. 원래 탭에서 연결을 해제하세요. 마지막 클라이언트 응답 후 60초까지 이전 제안을 적용하지 마세요.'});
    return {connected:false,...closing};
  }
}
export function current(){
  if(!active)throw Error('Studio에서 연결 코드를 만든 뒤 connect_studio를 호출하세요.');
  return active.id;
}
export async function connect(code){
  if(active)throw Error('이미 연결 중입니다. 탭을 바꾸려면 먼저 disconnect_studio를 호출하세요.');
  if(!/^418[234]-[a-zA-Z0-9_-]{24}$/.test(code))throw Error('4182~4184의 Studio에서 받은 일회용 연결 코드를 입력하세요.');
  const port=Number(code.slice(0,4)),session={id:randomUUID(),port};
  let key;
  try{({key}=await post(session,'pair',{code}));}
  catch(e){last={state:e.offline?'unreachable':e.state,port,reason:e.message};throw e;}
  session.key=key;
  active=session;
  session.seen=Date.now();
  session.timer=setInterval(status,12000);
  session.timer.unref();
  return {connected:true,port,session:session.id,next:'read_vfx({source:"studio"})'};
}
export async function status(){
  const session=active;
  if(!session)return {connected:false,...last};
  try{
    const result=await post(session,'status');
    if(active!==session)return {connected:false,state:'disconnected'};
    session.seen=Date.now();
    const {revision,ready,pending,last,relay,compare,tabIdleMs}=result;
    return {connected:true,state:tabIdleMs>5000?'stale':ready?'ready':'waiting',
      session:session.id,port:session.port,revision,ready,pending,last,relay,compare,tabIdleMs};
  }catch(e){
    if(active!==session)return {connected:false,state:'disconnected'};
    if(e.offline&&Date.now()-session.seen<60000)
      return {connected:false,state:'retrying',port:session.port,reason:e.message};
    if(!e.offline&&!e.gone&&Date.now()-session.seen<60000)
      return {connected:false,state:e.state,port:session.port,reason:e.message};
    forget(session,e.offline?'unreachable':e.state);
    last.reason=e.message;
    return {connected:false,...last};
  }
}
export async function snapshot(){
  const session=active;
  current();
  // Wait for a new tick from this tab, even if the server already had a
  // snapshot before the user's last input, undo, or canvas drag.
  const {poll:after}=await post(session,'read');
  for(let i=0;i<14;i++){
    const {doc,revision}=await post(session,'read',{after});
    if(doc)return {doc,base:revision,session:session.id};
    await new Promise(resolve=>setTimeout(resolve,250));
  }
  throw Error('탭에서 작업을 전송할 때까지 기다린 뒤 다시 읽으세요.');
}
export async function offer(target,candidate,frame){
  if(!target.session||target.session!==current())throw Error('현재 연결된 탭에서 읽은 기준 작업이 필요합니다.');
  return post(active,'offer',{base:target.base,candidate,frame});
}
export async function compare(target,choices,background,scale){
  const state=await status();
  if(!state.connected||target.session!==current())throw Error('이 탭의 연결 상태를 확인하고 다시 읽으세요.');
  if(!state.compare)throw Error('비교를 지원하는 최신 Studio 서버와 VFX 제작 탭이 필요합니다. 기존 작업을 먼저 보관하세요.');
  return post(active,'offer',{base:target.base,choices,background,scale});
}
