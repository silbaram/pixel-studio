import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import {createHash} from 'node:crypto';
import {spawn} from 'node:child_process';
import {createAi} from '../tools/ai/route.mjs';
import {connectModel} from '../tools/ai/model.mjs';
import {checkPlan} from '../studio/ai/plan.js';
import {startMock} from '../qa/mock-model.mjs';
import * as answers from '../qa/fixtures/ai-plans.mjs';

const KEY='sk-check-0123456789',ASK='푸른 불덩이가 1초 동안 날아가 터지고, 2프레임 뒤에 파편이 튀게 해 줘';
const settings=(mock,more={})=>({PIXEL_STUDIO_AI_URL:mock.url,PIXEL_STUDIO_AI_MODEL:'mock-vfx',PIXEL_STUDIO_AI_KEY:KEY,...more});
/** The route behind a server of its own, without the rest of the Studio. */
async function serve(t,env){
  const ai=createAi(env),server=http.createServer((req,res)=>ai.answer(req,res,new URL(req.url,'http://x').pathname));
  await new Promise(done=>server.listen(0,'127.0.0.1',done));
  t.after(()=>{server.closeAllConnections();server.close();});
  const base='http://127.0.0.1:'+server.address().port;
  const post=(body,{headers={},signal}={})=>fetch(base+'/api/ai/plan',{method:'POST',signal,headers:{'Content-Type':'application/json',...headers},body:typeof body==='string'?body:JSON.stringify(body)});
  return {ai,base,post,ask:async(prompt=ASK,more={})=>{const response=await post({prompt,...more}),text=await response.text();assert.ok(!text.includes(KEY));return {status:response.status,...JSON.parse(text)};}};
}
async function mocked(t,more){const mock=await startMock();t.after(()=>mock.close());return {mock,...await serve(t,settings(mock,more))};}

test('without settings the Studio says that no model is connected and asks nobody',async t=>{
  const {base,ask,ai}=await serve(t,{});
  assert.equal(ai.line,null);
  assert.deepEqual(await(await fetch(base+'/api/ai/status')).json(),{ok:true,ready:false,problem:null,model:null,host:null,local:false,seconds:null});
  const none=await ask();
  assert.equal(none.status,503);assert.equal(none.code,'unset');
});
test('settings that cannot work are named, and none of them leaves with the key in it',()=>{
  const problem=(url,more={})=>connectModel({PIXEL_STUDIO_AI_URL:url,PIXEL_STUDIO_AI_MODEL:'m',PIXEL_STUDIO_AI_KEY:KEY,...more});
  for(const [url,more,pattern] of [['',{},/URL이 비어/],['http://localhost:1/v1',{PIXEL_STUDIO_AI_MODEL:''},/MODEL이 비어/],['ftp://localhost',{},/http나 https/],['nowhere',{},/주소가 아닙니다/],
    ['https://user:pw@example.com/v1',{},/계정/],['https://example.com/v1?key=1',{},/계정/],['http://example.com/v1',{},/https 주소를 쓰세요/],
    ['http://localhost:1/v1',{PIXEL_STUDIO_AI_FORMAT:'xml'},/json_schema, json_object, text/],['http://localhost:1/v1',{PIXEL_STUDIO_AI_TIMEOUT:'1'},/5부터 280/],['http://localhost:1/v1',{PIXEL_STUDIO_AI_KEY:'키'},/쓸 수 없는 글자/]]){
    const model=problem(url,more);
    assert.equal(model.ready,false);assert.match(model.problem,pattern);assert.ok(!JSON.stringify(model).includes(KEY));
  }
  // Another computer at home without a key is fine, and so is a full address.
  assert.equal(problem('http://192.168.0.7:11434/v1',{PIXEL_STUDIO_AI_KEY:''}).ready,true);
  assert.equal(problem('https://example.com/v1/').host,'example.com');
  const env={PIXEL_STUDIO_AI_KEY:KEY,PIXEL_STUDIO_AI_URL:'https://example.com/v1',PIXEL_STUDIO_AI_MODEL:'m'},ai=createAi(env);
  assert.equal('PIXEL_STUDIO_AI_KEY' in env,false);assert.equal(ai.line,'AI 초안: m · example.com');
});
test('a request reaches the model as a sentence, rules and materials, and the plan comes back checked',async t=>{
  const {mock,ask,base}=await mocked(t);
  const status=await(await fetch(base+'/api/ai/status')).json();
  assert.deepEqual([status.ready,status.model,status.local,status.seconds],[true,'mock-vfx',true,120]);assert.ok(!JSON.stringify(status).includes(KEY));
  const {status:code,plan,calls,model}=await ask();
  assert.deepEqual([code,calls,model],[200,1,'mock-vfx']);assert.deepEqual(plan,answers.fireball);assert.ok(checkPlan(plan).plan);
  const [sent]=mock.asked;
  assert.equal(sent.url,'/v1/chat/completions');
  assert.equal(sent.keyHash,createHash('sha256').update('Bearer '+KEY).digest('hex'));
  assert.ok(!JSON.stringify(mock.asked).includes(KEY));
  assert.deepEqual([sent.format,sent.strict],['json_schema',true]);
  assert.deepEqual(sent.keys.sort(),['messages','model','response_format','stream']);
  assert.equal(sent.messages[1].content,'요청: '+ASK);
  assert.ok(!/C:\\|Users|localStorage/i.test(JSON.stringify(sent.messages)));
  // Another try tells what the last draft was made of, and unknown names never get that far.
  const second=await ask(ASK,{previous:['kit-fire-ball','<script>']});
  assert.deepEqual(second.plan,answers.fireballAgain);
  assert.match(mock.asked[1].messages[1].content,/앞에서 받은 초안의 재료: kit-fire-ball\n/);assert.ok(!mock.asked[1].messages[1].content.includes('script'));
});
test('three requests lead to three different plans',async t=>{
  const {ask}=await mocked(t),titles=[];
  for(const prompt of [ASK,'무겁게 지면을 내리찍어 돌이 튀고 낮은 먼지가 퍼지게 해 줘','몸을 감싸며 천천히 올라가는 부드러운 회복 효과'])titles.push((await ask(prompt)).plan.title);
  assert.deepEqual(titles,[answers.fireball,answers.slam,answers.heal].map(p=>p.title));
});
test('an answer that cannot be built goes back once with the reasons, and never a third time',async t=>{
  const {mock,ask}=await mocked(t);
  mock.set('repair');
  const mended=await ask('지면 내리찍기');
  assert.deepEqual([mended.status,mended.calls],[200,2]);
  const [,,answer,again]=mock.asked[1].messages;
  assert.equal(answer.role,'assistant');assert.match(again.content,/kit-dragon-breath/);assert.match(again.content,/서로를 따라갑니다/);
  mock.asked.length=0;mock.set('broken');
  const lost=await ask('지면 내리찍기');
  assert.deepEqual([lost.status,lost.code,mock.asked.length],[422,'plan',2]);assert.ok(lost.problems.length>=5);assert.equal(lost.plan,undefined);
  mock.set('garbage');
  const talk=await ask();
  assert.equal(talk.code,'plan');assert.ok(!JSON.stringify(talk).includes('<img'));
});
test('servers without schemas get the form in words, and thoughts and fences round an answer are taken off',async t=>{
  const {mock,ask}=await mocked(t,{PIXEL_STUDIO_AI_FORMAT:'text'});
  mock.set('fenced');
  assert.equal((await ask()).status,200);
  assert.equal(mock.asked[0].format,null);assert.match(mock.asked[0].messages[0].content,/"additionalProperties":false/);
});
test('every way in which the other server can fail has its own words, and nothing it wrote is passed on',async t=>{
  const {mock,ask}=await mocked(t);
  for(const [mode,status,code] of [['401',502,'auth'],['429',502,'limited'],['500',502,'server'],['400',502,'format'],['refusal',502,'refusal'],['length',502,'length'],['html',502,'shape'],['huge',502,'shape'],['redirect',502,'network'],['drop',502,'network']]){
    mock.set(mode);
    const answer=await ask();
    assert.deepEqual([answer.status,answer.code],[status,code],mode);assert.ok(!/secret|portal|cannot help/.test(JSON.stringify(answer)),mode);
  }
  assert.ok(!mock.asked.some(a=>a.url==='/elsewhere'),'the key is not carried along a redirect');
  mock.set('ok');assert.equal((await ask()).status,200,'and the next one can go well');
  const {ask:nobody}=await serve(t,{PIXEL_STUDIO_AI_URL:'http://127.0.0.1:9/v1',PIXEL_STUDIO_AI_MODEL:'m'});
  assert.match((await nobody()).message,/모델 서버가 켜져 있는지/);
});
test('an answer that is too late is given up, and one that nobody waits for is stopped at the model too',async t=>{
  const {mock,ask,post}=await mocked(t,{PIXEL_STUDIO_AI_TIMEOUT:'5'});
  const closed=async i=>{for(let n=0;n<100&&!mock.asked[i].closed;n++)await new Promise(done=>setTimeout(done,20));assert.equal(mock.asked[i].closed,true);};
  mock.set('hang');
  const late=await ask();
  assert.deepEqual([late.status,late.code],[504,'timeout']);await closed(0);
  const stop=new AbortController(),pending=post({prompt:ASK},{signal:stop.signal}).catch(error=>error.name);
  for(let i=0;i<100&&mock.asked.length<2;i++)await new Promise(done=>setTimeout(done,20));
  stop.abort();assert.equal(await pending,'AbortError');
  await closed(1);
  // Two at a time, and those that were given up count no more.
  mock.set('ok',300);
  const three=await Promise.all([ask(),ask(),ask()]);
  assert.deepEqual(three.map(a=>a.status).sort(),[200,200,429]);
});
test('only a page of this Studio on this computer may ask, and only with a sentence',async t=>{
  const {mock,base,post,ask}=await mocked(t),status=async(...a)=>(await post(...a)).status;
  for(const headers of [{Origin:'http://evil.example'},{Origin:'null'},{'Sec-Fetch-Site':'cross-site'}])assert.equal(await status({prompt:ASK},{headers}),403);
  const rebound=await new Promise((done,fail)=>http.get(base+'/api/ai/status',{headers:{Host:'evil.example'}},res=>{res.resume();done(res.statusCode);}).on('error',fail));
  assert.equal(rebound,403);
  assert.equal(await status({prompt:ASK},{headers:{'Content-Type':'text/plain'}}),405);
  assert.equal((await fetch(base+'/api/ai/plan')).status,405);assert.equal((await fetch(base+'/api/ai/other')).status,404);
  for(const body of ['','{','[]','null',{prompt:1},{prompt:'a'},{prompt:'가'.repeat(501)},{prompt:ASK,url:'http://evil.example'},{prompt:ASK,model:'x'},{prompt:ASK,previous:'x'},{prompt:ASK,previous:[1]}])assert.equal(await status(body),400,JSON.stringify(body));
  assert.equal(await status('"'+'x'.repeat(9000)+'"'),413);
  assert.equal(mock.asked.length,0);
  assert.equal((await ask(ASK,{})).status,200);
  assert.equal(await status({prompt:ASK},{headers:{Origin:base,'Sec-Fetch-Site':'same-origin'}}),200);
});
test('the server of the Studio answers on the same address, says who is connected and never prints the key',async t=>{
  const mock=await startMock();t.after(()=>mock.close());
  const child=spawn(process.execPath,['tools/start.cjs'],{env:{...process.env,HOST:'127.0.0.1',PORT:'0',...settings(mock)},stdio:['ignore','pipe','pipe']});
  t.after(()=>child.kill());
  let printed='';child.stdout.on('data',d=>{printed+=d;});child.stderr.on('data',d=>{printed+=d;});
  for(let i=0;i<200&&!printed.includes('AI 초안');i++)await new Promise(done=>setTimeout(done,50));
  const [first,second]=printed.trim().split(/\r?\n/);
  assert.match(first,/^Pixel VFX Studio: http:\/\/127\.0\.0\.1:\d+\/$/);assert.match(second,/^AI 초안: mock-vfx · 127\.0\.0\.1:\d+ \(이 컴퓨터\)$/);
  const base=first.split(': ')[1];
  const answer=await fetch(new URL('api/ai/plan',base),{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({prompt:ASK})});
  assert.equal((await answer.json()).plan.title,answers.fireball.title);assert.equal(answer.headers.get('cache-control'),'no-store');
  assert.equal((await fetch(new URL('pages/easy.html?layers=1',base))).status,200);assert.equal((await fetch(new URL('nothing',base))).status,404);
  assert.ok(!printed.includes(KEY));assert.ok(!printed.includes(ASK));
});
