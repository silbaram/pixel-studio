import {request} from 'node:http';
import {randomUUID} from 'node:crypto';

let active;
function post(session,action,fields={}){
  const body=JSON.stringify({action,key:session.key,...fields});
  return new Promise((resolve,reject)=>{
    // Fixed loopback host and approved Studio ports only. Never follow a
    // redirect, use an ambient proxy or send a credential in the URL.
    const req=request({hostname:'127.0.0.1',port:session.port,path:'/api/mcp',method:'POST',agent:false,
      headers:{'Content-Type':'application/json','X-Pixel-Client':'stdio','Content-Length':Buffer.byteLength(body)},
      signal:AbortSignal.timeout(4000)},res=>{
      let size=0;const chunks=[];
      res.on('data',chunk=>{
        if((size+=chunk.length)>160*1024)res.destroy(Error('응답 크기 초과'));
        else chunks.push(chunk);
      });
      res.on('error',()=>reject(Error('Studio 응답이 끊겼습니다.')));
      res.on('end',()=>{
        let result;
        try{result=JSON.parse(Buffer.concat(chunks).toString('utf8'));}catch{}
        if(!result||res.statusCode!==200)return reject(Error(result?.error??'MCP 연결을 지원하는 Studio 서버인지 확인하세요.'));
        resolve(result);
      });
    });
    req.on('error',()=>reject(Error('로컬 Studio 연결에 실패했습니다. 연결 상태와 포트를 확인하세요.')));
    req.end(body);
  });
}
function forget(session){
  clearInterval(session.timer);
  if(active===session)active=undefined;
}
export async function disconnect(){
  const session=active;
  if(!session)return {connected:false};
  forget(session);
  await post(session,'close').catch(()=>{});
  return {connected:false};
}
export function current(){
  if(!active)throw Error('Studio에서 연결 코드를 만든 뒤 connect_studio를 호출하세요.');
  return active.id;
}
export async function connect(code){
  if(active)throw Error('이미 연결 중입니다. 탭을 바꾸려면 먼저 disconnect_studio를 호출하세요.');
  if(!/^418[234]-[a-zA-Z0-9_-]{24}$/.test(code))throw Error('4182~4184의 Studio에서 받은 일회용 연결 코드를 입력하세요.');
  const port=Number(code.slice(0,4)),session={id:randomUUID(),port};
  const {key}=await post(session,'pair',{code});
  if(!/^[a-zA-Z0-9_-]{24}$/.test(key))throw Error('연결을 확인하지 못했습니다.');
  session.key=key;
  active=session;
  session.timer=setInterval(()=>post(session,'status').catch(()=>forget(session)),12000);
  session.timer.unref();
  return {connected:true,port,session:session.id,next:'read_vfx({source:"studio"})'};
}
export async function status(){
  const session=active;
  if(!session)return {connected:false};
  try{return {connected:true,session:session.id,port:session.port,...await post(session,'status')};}
  catch(e){forget(session);return {connected:false,reason:e.message};}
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
