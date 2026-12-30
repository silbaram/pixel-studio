// The two addresses that the Studio itself calls: whether a model is connected, and a plan for a request. A page sends the sentence that somebody typed
// and, for another try, the materials of the draft before. Everything else that a model reads is put together here, so a page can neither choose
// where a request goes nor what it is made of. Only this computer may ask: another one could spend the money of whoever set the key.
import {connectModel,ModelError} from './model.mjs';

const LARGEST=8192,TOGETHER=2;
export const PROMPT={least:2,most:500};
const LOCAL_ADDRESS=/^(127(\.\d{1,3}){3}|::1|::ffff:127(\.\d{1,3}){3})$/,LOCAL_NAME=/^(localhost|127(\.\d{1,3}){3}|\[::1\])(:\d+)?$/i;
/** Whether a request comes from a page of this Studio on this computer, or from a program on it. */
export function allowed({headers,socket}){
  const {host='',origin}=headers,site=headers['sec-fetch-site'];
  return LOCAL_ADDRESS.test(socket.remoteAddress??'')&&LOCAL_NAME.test(host)&&(origin===undefined||origin==='http://'+host)&&(site===undefined||site==='same-origin'||site==='none');
}
async function bodyOf(req){
  if(Number(req.headers['content-length'])>LARGEST)throw new ModelError('request','요청이 너무 깁니다.',413);
  const chunks=[];let size=0;
  for await(const chunk of req){
    size+=chunk.length;
    if(size>LARGEST)throw new ModelError('request','요청이 너무 깁니다.',413);
    chunks.push(chunk);
  }
  try{return JSON.parse(Buffer.concat(chunks).toString('utf8'));}catch{throw new ModelError('request','요청을 읽지 못했습니다.',400);}
}
function readRequest(body){
  if(!body||typeof body!=='object'||Array.isArray(body)||Object.keys(body).some(key=>!['prompt','previous'].includes(key))||typeof body.prompt!=='string')
    throw new ModelError('request','요청을 읽지 못했습니다.',400);
  const prompt=body.prompt.normalize('NFC').replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2066-\u2069]+/g,' ').replace(/\s+/g,' ').trim(),previous=body.previous??[];
  if(prompt.length<PROMPT.least||prompt.length>PROMPT.most)throw new ModelError('request','요청은 '+PROMPT.least+'자부터 '+PROMPT.most+'자까지 적을 수 있습니다.',400);
  if(!Array.isArray(previous)||previous.length>16||previous.some(id=>typeof id!=='string'||id.length>64))throw new ModelError('request','요청을 읽지 못했습니다.',400);
  return {prompt,previous};
}

/** `answer(req,res,pathname)` takes a request to /api/ai/. `line` is what the window of the server says about the connection. */
export function createAi(env,{fetch}={}){
  const model=connectModel(env,fetch?{fetch}:{});
  let running=0,parts;
  // The list of materials is large. Who never asks for a draft does not wait for it.
  const load=()=>parts??=Promise.all([import('../../studio/ai/plan-guide.js'),import('../../studio/ai/plan.js'),import('../../studio/ai/plan-document.js')]).then(all=>Object.assign({},...all));
  /** A plan that the Studio can build. An answer that it cannot build is sent back once, with what was wrong. */
  async function plan({prompt,previous},signal){
    const {planRequest,repairRequest,readPlan,checkPlan,buildPlan}=await load(),{messages,schema}=planRequest(prompt,{previous,spelled:model.format!=='json_schema'});
    let problems=[];
    for(let call=1;call<=2;call++){
      const text=await model.ask(messages,schema,signal);
      try{
        const given=readPlan(text),checked=checkPlan(given);
        problems=checked.problems;
        if(checked.plan){buildPlan(checked.plan);return {plan:given,calls:call};}
      }catch(error){problems=[error.message];}
      messages.push(...repairRequest(text,problems));
    }
    throw Object.assign(new ModelError('plan','모델이 두 번 모두 조립할 수 없는 답을 보냈습니다. 다시 만들거나 요청을 더 짧고 분명하게 적어 보세요.',422),{problems});
  }
  async function answer(req,res,pathname){
    const send=(status,value)=>{
      if(res.destroyed||res.writableEnded)return;
      res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer'});
      res.end(JSON.stringify(value));
    };
    if(!allowed(req)){send(403,{ok:false,code:'origin',message:'이 컴퓨터에서 연 Studio에서만 사용할 수 있습니다.'});return;}
    const {ready,problem,host,local,seconds}=model;
    if(pathname==='/api/ai/status'&&req.method==='GET'){send(200,{ok:true,ready,problem,model:model.model,host,local,seconds});return;}
    if(pathname!=='/api/ai/plan'){send(404,{ok:false,code:'missing',message:'없는 주소입니다.'});return;}
    if(req.method!=='POST'||!/^application\/json\b/i.test(req.headers['content-type']??'')){send(405,{ok:false,code:'request',message:'요청을 읽지 못했습니다.'});return;}
    const stop=new AbortController(),gone=()=>{if(!res.writableEnded)stop.abort();};
    // Somebody who pressed 중단 or closed the page does not pay for the rest of the answer.
    res.on('close',gone);
    let timer,late=false,counted=false;
    try{
      const wanted=readRequest(await bodyOf(req));
      if(!ready)throw new ModelError('unset','AI 모델이 연결되지 않았습니다.',503);
      if(running>=TOGETHER)throw new ModelError('busy','다른 창에서 초안을 만들고 있습니다. 끝난 뒤 다시 시도하세요.',429);
      running++;counted=true;
      timer=setTimeout(()=>{late=true;stop.abort();},seconds*1000);
      send(200,{ok:true,model:model.model,local,...await plan(wanted,stop.signal)});
    }catch(error){
      if(late)send(504,{ok:false,code:'timeout',message:seconds+'초 안에 답이 오지 않아 멈췄습니다. 다시 시도하거나 PIXEL_STUDIO_AI_TIMEOUT을 늘리세요.'});
      else if(error instanceof ModelError)send(error.status,{ok:false,code:error.code,message:error.message,...(error.problems?{problems:error.problems.slice(0,12)}:{})});
      else if(!stop.signal.aborted)send(500,{ok:false,code:'server',message:'초안을 만드는 중 Studio 서버에 문제가 생겼습니다. 다시 시도하세요.'});
    }finally{clearTimeout(timer);if(counted)running--;res.off('close',gone);}
  }
  const line=model.ready?'AI 초안: '+model.model+' · '+model.host+(model.local?' (이 컴퓨터)':''):model.problem?'AI 초안: 연결 설정을 확인하세요. '+model.problem:null;
  return {answer,line,ready:model.ready};
}
