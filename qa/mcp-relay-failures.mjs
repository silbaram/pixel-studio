// Run alone on a vacant QA port. No host configuration, user docs or real tabs.
import assert from 'node:assert/strict';
import {createServer,request} from 'node:http';
import {once} from 'node:events';
import {studioRelay} from '../tools/mcp/relay.mjs';
import * as live from '../tools/mcp/live.mjs';
import {versionTool} from '../tools/mcp/versions.mjs';

const port=Number(process.argv[2]??4184);
assert.ok([4183,4184].includes(port));
const hostname='127.0.0.1';
const faults=[];
const server=createServer((req,res)=>{
  const fault=faults.shift();
  if(fault==='drop'){req.destroy();return;}
  if(fault==='lostReply')res.end=()=>res.destroy();
  else if(fault){
    req.resume();
    res.writeHead(fault[0],{'Content-Type':'application/json'});
    res.end(fault[1]);
    return;
  }
  studioRelay(req,res).catch(()=>res.destroy());
});
function tab(action,fields={}){
  const body=JSON.stringify({action,...fields});
  return new Promise((resolve,reject)=>{
    const req=request({hostname,port,method:'POST',path:'/api/mcp',agent:false,headers:{
      Origin:'http://'+hostname+':'+port,'Sec-Fetch-Site':'same-origin',
      'Content-Type':'application/json','Content-Length':Buffer.byteLength(body)
    }},res=>{
      let text='';
      res.on('data',chunk=>text+=chunk);
      res.on('end',()=>resolve({status:res.statusCode,data:JSON.parse(text)}));
    });
    req.on('error',reject);req.end(body);
  });
}
const diagnose=async()=>(await versionTool('diagnose_mcp',{})).data;
server.listen(port,hostname);
await once(server,'listening'); // Fail before any client request if in use.
try{
  const code=port+'-'+'x'.repeat(24);
  for(const [status,body,state] of [
    [404,'missing','unsupportedRelay'],[403,'denied','accessDenied'],
    [500,'failure','serverError'],[200,'not JSON','invalidResponse'],
    [200,'{}','invalidResponse'],[409,'{"error":"other"}','conflict']
  ]){
    faults.push([status,body]);
    await assert.rejects(live.connect(code),e=>e.state===state&&!e.message.includes(code));
    const info=await diagnose();
    assert.equal(info.studio.state,state);
    assert.equal(info.next,info.studio.reason);
  }
  await assert.rejects(live.connect(code),e=>e.state==='invalidOrExpiredCode');
  assert.equal((await diagnose()).studio.state,'invalidOrExpiredCode');
  for(const mode of ['drop','lostReply','unconfirmed']){
    const {key,code:invite}=(await tab('invite',{compare:true})).data;
    await live.connect(invite);
    const fields={key};
    await tab('poll',{key,revision:1,doc:{}});
    faults.push([403,'denied'],[200,'{}']);
    assert.equal((await diagnose()).studio.state,'accessDenied');
    assert.equal((await diagnose()).studio.state,'invalidResponse');
    assert.equal((await live.status()).state,'ready');
    if(mode==='unconfirmed')faults.push('drop','drop');
    else faults.push(mode);
    const result=await live.disconnect();
    assert.throws(()=>live.current());
    assert.equal(result.confirmed,mode!=='unconfirmed');
    if(mode==='unconfirmed'){
      assert.equal((await diagnose()).studio.state,'closeUnconfirmed');
      assert.equal((await live.disconnect()).confirmed,false);
      assert.equal((await tab('poll',fields)).data.paired,true);
      assert.equal((await tab('close',fields)).data.closed,true);
    }
    assert.equal((await tab('poll',fields)).data.closed,true);
    assert.equal((await tab('close',fields)).data.closed,true);
    assert.equal((await tab('claim',fields)).status,409);
    assert.equal((await tab('close',{key:'x'.repeat(24)})).status,409);
  }
  for(const options of [{},{compare:true},{closedPoll:true}]){
    const {key,code}=(await tab('invite',options)).data;
    await live.connect(code);
    assert.equal((await live.disconnect()).confirmed,true);
    const final=await tab('poll',{key});
    assert.equal(final.status,options.compare||options.closedPoll?200:409);
    if(final.status===409)assert.equal(final.data.gone,true);
    else assert.equal(final.data.closed,true);
    assert.equal((await tab('close',{key})).data.closed,true);
  }
  for(const stage of ['reserved','authorized','finished']){
    const {key,code,confirmApply}=(await tab('invite',{compare:true,confirmApply:true})).data;
    assert.equal(confirmApply,true);
    const {session}=await live.connect(code);
    await tab('poll',{key,revision:1,doc:{}});
    const {id}=await live.compare({session,base:1},[{current:true},{current:false}],'dark',1);
    const fields={key,id,base:1,choice:1,adjusted:true};
    assert.equal((await tab('authorize',fields)).status,409);
    assert.equal((await tab('claim',fields)).data.claimed,true);
    assert.equal((await tab('claim',fields)).status,409);
    assert.equal((await tab('finish',{...fields,status:'applied'})).status,409);
    for(const mismatch of [{choice:0},{base:2},{adjusted:false}]){
      assert.equal((await tab('authorize',{...fields,...mismatch})).status,409);
    }
    if(stage!=='reserved'){
      assert.equal((await tab('authorize',fields)).data.authorized,true);
      assert.equal((await tab('authorize',fields)).status,409);
      assert.equal((await tab('finish',{...fields,choice:0,status:'applied'})).status,409);
      if(stage==='finished')assert.equal((await tab('finish',{...fields,status:'applied'})).data.status,'applied');
      else faults.push('lostReply');
    }
    const result=await live.disconnect();
    assert.equal(result.confirmed,true);
    assert.equal(!!result.applyInFlight,stage==='authorized');
    const next=(await tab('invite',{confirmApply:true})).data;
    await live.connect(next.code);
    assert.equal((await tab('authorize',fields)).status,409);
    assert.equal((await tab('finish',{...fields,status:'applied'})).status,409);
    assert.equal((await live.status()).last,undefined);
    await live.disconnect();
  }
  console.log('Relay diagnostics, close receipts, legacy polls and one-shot apply authorization OK');
}finally{
  await live.disconnect();
  server.close();
}
