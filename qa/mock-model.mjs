// A stand-in for a language model, for checks and for trying the window without one: node qa/mock-model.mjs [port]
// It speaks the Chat Completions form and gives the answers of fixtures/ai-plans.mjs. It understands nothing and is no model: what comes from it
// says nothing about how good the drafts of a real one are. POST /mock {"mode":…,"delay":…} chooses how it behaves, GET /mock tells what it was asked.
import http from 'node:http';
import {createHash} from 'node:crypto';
import {pathToFileURL} from 'node:url';
import {broken,planFor} from './fixtures/ai-plans.mjs';

export const MODES=['ok','repair','broken','garbage','fenced','refusal','length','html','huge','redirect','drop','hang','400','401','429','500'];
export function startMock(port=0){
  const asked=[];let mode='ok',delay=0;
  const server=http.createServer(async(req,res)=>{
    let text='';for await(const chunk of req)text+=chunk;
    const json=(status,value,headers={})=>{res.writeHead(status,{'Content-Type':'application/json',...headers});res.end(JSON.stringify(value));};
    if(req.url==='/mock'){
      if(req.method==='POST'){const next=JSON.parse(text);if(next.mode)mode=next.mode;delay=next.delay??0;if(next.clear)asked.length=0;}
      json(200,{mode,delay,asked});return;
    }
    const body=JSON.parse(text||'{}'),user=body.messages?.filter(m=>m.role==='user')??[],prompt=user[0]?.content??'',repaired=user.length>1;
    // GET /mock is a test probe. It must never echo an Authorization header.
    const keyHash=req.headers.authorization?createHash('sha256').update(req.headers.authorization).digest('hex'):null;
    const entry={url:req.url,model:body.model,format:body.response_format?.type??null,strict:body.response_format?.json_schema?.strict??null,messages:body.messages,keyHash,closed:false,keys:Object.keys(body)};
    asked.push(entry);
    res.on('close',()=>{entry.closed=!res.writableEnded;});
    const say=(content,more={},reason='stop')=>json(200,{id:'mock',object:'chat.completion',model:body.model,choices:[{index:0,finish_reason:reason,message:{role:'assistant',content,...more}}]});
    if(delay)await new Promise(done=>setTimeout(done,delay));
    if(res.destroyed)return;
    const good=JSON.stringify(planFor(prompt,prompt.includes('앞에서 받은 초안')));
    switch(mode){
      case 'repair':say(repaired?good:JSON.stringify(broken));return;
      case 'broken':say(JSON.stringify(broken));return;
      case 'garbage':say('물론이죠! 멋진 이펙트를 만들어 드릴게요. <img src=x onerror=alert(1)>');return;
      case 'fenced':say('<think>먼저 재료를 고른다.</think>\n```json\n'+good+'\n```');return;
      case 'refusal':say(null,{refusal:'I cannot help with that.'});return;
      case 'length':say(good.slice(0,300),{},'length');return;
      case 'html':res.writeHead(200,{'Content-Type':'text/html'});res.end('<h1>captive portal</h1>');return;
      case 'huge':res.writeHead(200,{'Content-Type':'application/json'});res.end('"'+'x'.repeat(3e6)+'"');return;
      case 'redirect':res.writeHead(307,{Location:'/elsewhere'});res.end();return;
      case 'drop':res.destroy();return;
      case 'hang':return;
      case '400':case '401':case '429':case '500':json(Number(mode),{error:{message:'secret detail of the other server'}});return;
      default:say(good);
    }
  });
  return new Promise(done=>server.listen(port,'127.0.0.1',()=>done({port:server.address().port,url:'http://127.0.0.1:'+server.address().port+'/v1',asked,
    set(next,wait=0){mode=next;delay=wait;},close(){server.closeAllConnections();return new Promise(end=>server.close(end));}})));
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const mock=await startMock(Number(process.argv[2]??0));
  console.log('모의 모델 서버(검사용, AI 아님): '+mock.url);
}
