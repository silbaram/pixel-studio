// The one connection to a language model: a server that speaks the Chat Completions form, on this computer (Ollama, LM Studio, llama.cpp) or elsewhere.
// Where it is, which model answers and the key come from the environment of the server and from nowhere else. A page cannot name an address, and
// nothing that comes from here says more about the key than whether there is one. This module knows nothing about effects.
const FORMATS=['json_schema','json_object','text'],LARGEST=1<<20;
const LOOPBACK=/^(localhost|127(?:\.\d{1,3}){3}|\[::1\])$/i;

/** Something that went wrong, in words for the person in front of the Studio. What the other server wrote is never passed on: it could hold anything. */
export class ModelError extends Error{
  constructor(code,message,status=502){super(message);this.code=code;this.status=status;}
}

/**
 * Reads the settings once and takes the key out of the environment, so that no program that is started from here inherits it.
 * `problem` says what is missing or wrong. The key itself is no part of what comes back: it lives in `ask` alone.
 */
export function connectModel(env,{fetch:send=fetch}={}){
  const read=name=>String(env[name]??'').trim(),given=read('PIXEL_STUDIO_AI_URL'),model=read('PIXEL_STUDIO_AI_MODEL'),key=read('PIXEL_STUDIO_AI_KEY');
  delete env.PIXEL_STUDIO_AI_KEY;
  const format=read('PIXEL_STUDIO_AI_FORMAT')||'json_schema',wait=read('PIXEL_STUDIO_AI_TIMEOUT')||'120',seconds=Number(wait);
  let url=null,problem=null;
  if(!given&&!model&&!key)problem='';
  else if(!given)problem='PIXEL_STUDIO_AI_URL이 비어 있습니다.';
  else if(!model)problem='PIXEL_STUDIO_AI_MODEL이 비어 있습니다.';
  else if(model.length>120||/[\u0000-\u001f]/.test(model))problem='PIXEL_STUDIO_AI_MODEL을 확인하세요.';
  else if(!FORMATS.includes(format))problem='PIXEL_STUDIO_AI_FORMAT은 '+FORMATS.join(', ')+' 가운데 하나입니다.';
  else if(!(seconds>=5&&seconds<=280))problem='PIXEL_STUDIO_AI_TIMEOUT은 5부터 280까지의 초입니다.';
  // Such a character cannot stand in a header, and the error about it would show the key.
  else if(/[^\x21-\x7e]/.test(key))problem='PIXEL_STUDIO_AI_KEY에 쓸 수 없는 글자가 있습니다.';
  else{
    try{url=new URL(given);}catch{problem='PIXEL_STUDIO_AI_URL이 주소가 아닙니다.';}
    if(url){
      if(!['http:','https:'].includes(url.protocol))problem='PIXEL_STUDIO_AI_URL은 http나 https 주소여야 합니다.';
      else if(url.username||url.password||url.search||url.hash)problem='PIXEL_STUDIO_AI_URL에는 계정, ?나 #를 적을 수 없습니다. 키는 PIXEL_STUDIO_AI_KEY에 적으세요.';
      else if(key&&url.protocol==='http:'&&!LOOPBACK.test(url.hostname))problem='키를 암호화하지 않고 보내게 됩니다. 다른 컴퓨터의 모델에는 https 주소를 쓰세요.';
      else if(!/\/chat\/completions\/?$/.test(url.pathname))url.pathname=url.pathname.replace(/\/+$/,'')+'/chat/completions';
    }
  }
  const ready=problem===null,local=ready&&LOOPBACK.test(url.hostname);
  return {ready,problem:problem||null,model:ready?model:null,host:ready?url.host:null,local,format,seconds:ready?seconds:null,
    async ask(messages,schema,signal){
      if(!ready)throw new ModelError('unset','AI 모델이 연결되지 않았습니다.',503);
      const response_format=format==='json_schema'?{type:'json_schema',json_schema:{name:'assembly_plan',strict:true,schema}}:format==='json_object'?{type:'json_object'}:undefined;
      let answer;
      try{
        // A redirect could carry the key and the request somewhere that nobody chose.
        answer=await send(url,{method:'POST',redirect:'error',signal,headers:{'Content-Type':'application/json',Accept:'application/json',...(key?{Authorization:'Bearer '+key}:{})},
          body:JSON.stringify({model,messages,stream:false,...(response_format?{response_format}:{})})});
        if(!answer.ok){await answer.body?.cancel().catch(()=>{});throw refusalOf(answer.status);}
        return contentOf(await bodyOf(answer));
      }catch(error){
        if(error instanceof ModelError||signal?.aborted)throw error;
        throw new ModelError('network',local?'이 컴퓨터의 모델 서버('+url.host+')에 연결하지 못했습니다. 모델 서버가 켜져 있는지 확인하세요.':'모델 서버에 연결하지 못했습니다. 인터넷 연결과 PIXEL_STUDIO_AI_URL을 확인하세요.');
      }
    }};
}
function refusalOf(status){
  if(status===401||status===403)return new ModelError('auth','모델 서버가 키를 받아들이지 않았습니다('+status+'). PIXEL_STUDIO_AI_KEY와 모델 사용 권한을 확인하세요.');
  if(status===404)return new ModelError('missing','모델 서버에서 주소나 모델을 찾지 못했습니다(404). PIXEL_STUDIO_AI_URL과 PIXEL_STUDIO_AI_MODEL을 확인하세요.');
  if(status===429||status===402)return new ModelError('limited','모델의 사용 한도에 걸렸습니다('+status+'). 잠시 뒤 다시 시도하거나 요금과 한도를 확인하세요.');
  if(status===400||status===413||status===422)return new ModelError('format','모델 서버가 요청 형식을 받지 않았습니다('+status+'). 구조화 출력을 지원하지 않는 모델이면 PIXEL_STUDIO_AI_FORMAT을 json_object나 text로 바꾸고, 문맥 길이도 확인하세요.');
  return new ModelError('server','모델 서버에 문제가 생겼습니다('+status+'). 잠시 뒤 다시 시도하세요.');
}
async function bodyOf(answer){
  const chunks=[];let size=0;
  for await(const chunk of answer.body??[]){
    size+=chunk.length;
    if(size>LARGEST)throw new ModelError('shape','모델 서버의 응답이 너무 큽니다.');
    chunks.push(chunk);
  }
  try{return JSON.parse(Buffer.concat(chunks).toString('utf8'));}
  catch{throw new ModelError('shape','모델 서버가 알 수 없는 형식으로 답했습니다. PIXEL_STUDIO_AI_URL이 OpenAI 호환 주소인지 확인하세요.');}
}
/** The text of an answer. A model that thinks aloud first is only read from where it begins to answer. */
function contentOf(body){
  const choice=body?.choices?.[0],message=choice?.message;
  if(!message)throw new ModelError('shape','모델 서버가 알 수 없는 형식으로 답했습니다. PIXEL_STUDIO_AI_URL이 OpenAI 호환 주소인지 확인하세요.');
  if(typeof message.refusal==='string'&&message.refusal||choice.finish_reason==='content_filter')throw new ModelError('refusal','모델이 이 요청에 답하지 않았습니다. 다른 말로 적어 보세요.');
  if(choice.finish_reason==='length')throw new ModelError('length','모델의 답이 길이 제한에서 끊겼습니다. 문맥과 출력 길이가 더 긴 모델을 쓰거나 요청을 줄이세요.');
  const text=typeof message.content==='string'?message.content:Array.isArray(message.content)?message.content.filter(p=>p?.type==='text'&&typeof p.text==='string').map(p=>p.text).join(''):'';
  return text.replace(/^\s*<think>[\s\S]*?<\/think>/,'').trim();
}
