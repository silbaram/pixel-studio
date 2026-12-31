// A real stdio peer. Default: read-only. --save creates one new file and
// writes only its path to stdout for the separate editor check.
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {readFile} from 'node:fs/promises';
import {homedir,tmpdir} from 'node:os';
import {basename,dirname,join} from 'node:path';
import {createInterface} from 'node:readline';
import {fileURLToPath} from 'node:url';
import {once} from 'node:events';

const mode=process.argv[2];
assert([undefined,'--smoke','--save'].includes(mode)&&process.argv.length<=3);
const entry=fileURLToPath(new URL('../tools/mcp/stdio.mjs',import.meta.url));
const child=spawn(process.execPath,[entry],{cwd:tmpdir(),windowsHide:true,stdio:['pipe','pipe','inherit']});
const exit=once(child,'close');
const lines=createInterface({input:child.stdout,crlfDelay:Infinity})[Symbol.asyncIterator]();
const timer=setTimeout(()=>child.kill(),45000);
let serial=0;
function send(data){child.stdin.write(JSON.stringify({jsonrpc:'2.0',...data})+'\n');}
async function receive(){
  const {value,done}=await lines.next();
  assert(!done,'Server closed stdout before replying');
  const reply=JSON.parse(value);
  assert.equal(reply.jsonrpc,'2.0');
  return reply;
}
async function rpc(method,params={},errorCode){
  const id=++serial;
  send({id,method,params});
  const reply=await receive();
  assert.equal(reply.id,id);
  assert.equal(reply.error?.code,errorCode,JSON.stringify(reply.error));
  return reply.result;
}
async function call(name,args,fail=false){
  const result=await rpc('tools/call',{name,arguments:args});
  const data=JSON.parse(result.content[0].text);
  assert.deepEqual(result.structuredContent,data);
  assert.equal(result.isError,fail,JSON.stringify(data.problems));
  if(fail)assert(data.problems.length);
  if(!fail&&name==='preview_plan'){
    const image=result.content[1];
    assert.equal(image.type,'image');
    assert.equal(image.mimeType,'image/png');
    const png=Buffer.from(image.data,'base64');
    assert.equal(png.subarray(0,8).toString('hex'),'89504e470d0a1a0a');
    assert.equal(png.readUInt32BE(16),data.width);
    assert.equal(png.readUInt32BE(20),data.height);
    assert.deepEqual(data.cells.map(c=>c.frame),args.frames);
    assert(data.cells.some(c=>c.bounds),'Preview has no visible ink');
    console.error('PNG',data.width,data.height,png.length,'bytes');
  }
  return data;
}

async function run(){
  const protocolVersion='2025-11-25';
  const init=await rpc('initialize',{protocolVersion,capabilities:{},clientInfo:{name:'studio-qa',version:'1'}});
  assert.equal(init.protocolVersion,protocolVersion);
  assert(init.capabilities.tools);
  send({method:'notifications/initialized'});
  const names=(await rpc('tools/list')).tools.map(t=>t.name);
  assert.deepEqual(names.slice(0,5),['search_materials','describe_materials','validate_plan','preview_plan','save_guided']);
  assert.deepEqual(names.slice(5,14),['read_vfx','edit_vfx','review_vfx','refine_vfx','save_version','connect_studio','studio_status','propose_studio','disconnect_studio']);
  assert.deepEqual(names.slice(14),['diagnose_mcp','combat_vfx','compare_studio']);
  const status=await call('diagnose_mcp',{});
  assert.equal(status.serverInfo.version,'1.2.0');
  assert.deepEqual(status.tools,names);
  assert.equal(status.studio.state,'unpaired');
  console.error('MCP',init.protocolVersion,names.join(', '));
  const found=await call('search_materials',{query:'part-body'});
  assert.equal(found.materials[0].id,'part-body');
  const ids=['part-body','part-wave','kit-ice-shard'];
  const details=await call('describe_materials',{ids});
  assert.deepEqual(details.materials.map(m=>m.id),ids);
  const plan={
    title:'수정의 파문',launch:{frame:0,x:-52,y:0},hit:{frame:12,x:32,y:0},
    layers:[
      {id:'orb',material:'part-body',when:'flight',place:'path',settings:[{key:'color',value:'#64dfff'}]},
      {id:'wave',material:'part-wave',when:'hit',place:'hit',frames:12},
      {id:'shards',material:'kit-ice-shard',motion:'ice.shatter',when:'hit',gap:2,place:'hit'}
    ]
  };
  const checked=await call('validate_plan',{plan});
  assert.deepEqual(checked.timeline.map(l=>l.start),[0,12,14]);
  await call('preview_plan',{plan:checked.plan,frames:mode==='--smoke'?[6]:[6,12,15,14],background:'transparent'});
  if(mode==='--smoke')return;
  const later={...checked.plan,hit:{...plan.hit,frame:15}};
  assert.deepEqual((await call('validate_plan',{plan:later})).timeline.map(l=>l.start),[0,15,17]);
  await call('preview_plan',{plan:later,frames:[16,17],background:'#ececec'});
  await rpc('tools/call',{name:'not_a_tool'},-32602);
  await call('describe_materials',{ids:['not-a-material']},true);
  for(const patch of [{motion:'unknown'},{follow:'orb'},{material:'missing'},{settings:[{key:'color',value:'bad'}]}]){
    await call('validate_plan',{plan:{...plan,layers:[{...plan.layers[0],...patch}]}},true);
  }
  await call('validate_plan',{plan:{...plan,layers:Array(13).fill(plan.layers[0])}},true);
  await call('preview_plan',{plan,frames:[checked.frames]},true);
  await call('preview_plan',{plan,frames:[0,1,2,3,4,5,6]},true);
  await call('save_guided',{plan},true);
  await call('save_guided',{plan,confirmSave:false},true);
  await call('save_guided',{plan,confirmSave:true,path:'../outside.guided.json'},true);
  child.stdin.write('{\n'+'x'.repeat(100000)+'\n');
  assert.equal((await receive()).error.code,-32700);
  assert.equal((await receive()).error.code,-32600);
  assert.deepEqual(await rpc('ping'),{});
  if(mode==='--save'){
    const {path}=await call('save_guided',{plan:checked.plan,confirmSave:true});
    assert.equal(dirname(path),join(homedir(),'Pixel-Studio-MCP'));
    assert.match(basename(path),/^vfx-[0-9a-f-]{36}\.guided\.json$/);
    const {parseGuidedDocument}=await import('../src/core/guided-authoring.js');
    const doc=parseGuidedDocument(await readFile(path,'utf8'));
    assert.equal(doc.name,plan.title);
    assert.deepEqual(doc.cues.map(c=>c.effect),ids);
    assert.deepEqual(doc.cues.map(c=>Math.round(c.delay*30)),[0,12,14]);
    console.log(path);
  }
}
try{
  await run();
  child.stdin.end();
  assert.equal((await lines.next()).done,true);
  assert.equal((await exit)[0],0);
  console.error('OK',mode??'read-only');
}finally{
  clearTimeout(timer);
  if(child.exitCode===null)child.kill();
}
