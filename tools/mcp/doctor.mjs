// Run from a terminal even when no tools are visible in the conversation.
// Never connect a tab, load a project, or print environment/stderr contents.
import {spawn} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {createInterface} from 'node:readline';
import {serverInfo} from './info.mjs';

const required='search_materials describe_materials validate_plan preview_plan save_guided read_vfx edit_vfx review_vfx refine_vfx save_version connect_studio studio_status propose_studio disconnect_studio diagnose_mcp combat_vfx compare_studio'.split(' ');
async function diagnose(){
  if(Number(process.versions.node.split('.')[0])<20)throw Error('Node.js 20 이상으로 실행하세요.');
  const child=spawn(process.execPath,[fileURLToPath(new URL('./stdio.mjs',import.meta.url))],
    {stdio:['pipe','pipe','ignore'],windowsHide:true});
  child.stdin.on('error',()=>{});
  const lines=createInterface({input:child.stdout})[Symbol.asyncIterator]();
  let step='서버 시작',id=0;
  const deadline=setTimeout(()=>child.kill(),15000);
  const failed=new Promise((_,reject)=>child.once('error',()=>reject(Error('실행 실패'))));
  function send(method,params,notify=false){
    child.stdin.write(JSON.stringify({jsonrpc:'2.0',method,params,...(notify?{}:{id:++id})})+'\n');
  }
  async function rpc(method,params={}){
    send(method,params);
    const line=await Promise.race([lines.next(),failed]);
    const reply=JSON.parse(line.value);
    if(reply.id!==id||!reply.result||reply.result.isError)throw Error();
    return reply.result;
  }
  try{
    const init=await rpc('initialize',{protocolVersion:'2025-11-25',capabilities:{},clientInfo:{name:'pixel-doctor',version:'1'}});
    step='서버 버전 불일치';
    if(init.serverInfo?.name!==serverInfo.name||init.serverInfo.version!==serverInfo.version)throw Error();
    console.log('Node',process.version,'·',serverInfo.name,serverInfo.version);
    send('notifications/initialized',{},true);
    step='도구 목록';
    const names=(await rpc('tools/list')).tools.map(t=>t.name);
    const missing=required.filter(n=>!names.includes(n));
    if(missing.length||names.length!==required.length){
      console.error('목록 수',names.length,'· 누락',missing.join(', '));
      throw Error();
    }
    console.log(names.length,'도구 ·',required.join(', '));
    step='재료 검색';
    const result=await rpc('tools/call',{name:'search_materials',arguments:{query:'얼음 파편'}});
    if(!result.structuredContent.materials.some(m=>m.id==='kit-ice-shard'))throw Error();
    console.log('kit-ice-shard 확인 · 독립 서버 정상. 호스트 등록·현재 대화 노출·탭 연결은 별도입니다.');
    console.log('도구가 없으면 프로젝트와 실행 경로를 대조하고 호스트 목록을 갱신하세요. docs/MCP-SETUP.md 참고');
  }catch{
    throw Error(step+' 실패 · Node 버전, stdio.mjs 경로와 같은 버전의 소스가 모두 있는지 확인하세요.');
  }finally{
    clearTimeout(deadline);
    child.stdin.end();
    if(child.exitCode===null)child.kill();
  }
}
diagnose().catch(e=>{console.error(e.message);process.exitCode=1;});
