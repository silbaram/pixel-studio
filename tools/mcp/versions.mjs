import {randomUUID} from 'node:crypto';
import {basename} from 'node:path';
import {checkedWork,describeWork,diffWork,endOf} from '../../studio/mcp/work.js';
import {mergeDraft} from '../../studio/ai/plan-document.js';
import {compileGuidedDocument} from '../../src/core/guided-authoring.js';
import {readVersion,save} from './files.mjs';
import {editWork} from './edits.mjs';
import {review,MAX_TRIES} from './review.mjs';
import * as live from './live.mjs';
import {tools} from './schema.mjs';
import {serverInfo} from './info.mjs';
import {alignment} from '../../studio/mcp/battle.js';
import {runCombat} from './combat.mjs';

// Bounded process-local immutable versions. IDs never grant access after a
// disconnect, to another stdio client, or to arbitrary files on disk.
const works=new Map(),reviews=new Map();
// The bare UUID namespace belongs exclusively to temporary handles, even
// if no entry survived eviction or a process restart.
const handle=/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i;
function put(store,record){
  if(store.size>=32)store.delete(store.keys().next().value);
  const id=randomUUID();
  store.set(id,{...record,until:Date.now()+30*60_000});
  return id;
}
function lookup(store,id){
  const record=store.get(id);
  if(!record||record.until<=Date.now()){
    if(store===reviews)throw Error('임시 review ID가 만료됐거나 이 프로세스에 없습니다. 유효한 work로 review_vfx를 다시 실행하세요.');
    throw Error('임시 work ID가 만료됐거나 이 프로세스에 없습니다. 원래 파일이나 탭을 다시 읽거나 초안을 다시 검증하세요.');
  }
  if(record.session&&record.session!==live.current())throw Error('이전 연결의 작업입니다. 다시 읽으세요.');
  return record;
}
function remember(doc,origin={},snapshot=false){
  return put(works,{doc,base:origin.base,session:origin.session,generated:origin.generated,snapshot});
}
export const generated=doc=>remember(doc,{generated:true});
const describe=(id,item)=>({work:id,revision:item.base,...describeWork(item.doc)});
async function read(source){
  let id=source;
  if(source==='studio'){
    const item=await live.snapshot();
    id=remember(checkedWork(item.doc),item,true);
  }else if(reviews.has(id)){
    lookup(reviews,id);
    throw Error('review ID는 refine_vfx에 사용하세요. read_vfx에는 work ID가 필요합니다.');
  }else if(handle.test(id)){
    if(!works.has(id))throw Error('임시 work 또는 review ID가 만료됐거나 이 프로세스에 없습니다. 원래 작업을 다시 읽거나 초안을 다시 검증하세요.');
  }else{
    id=remember(await readVersion(source));
  }
  return describe(id,lookup(works,id));
}
function inspect(args){
  const followUp=args.review!==undefined;
  const session=followUp?lookup(reviews,args.review):{work:args.work,range:args,tries:0};
  if(session.tries>=MAX_TRIES)throw Error('이번 검토의 보완 상한은 3회입니다. 가장 나은 검증본과 원안을 비교해 마치세요.');
  if(args.useCandidate&&!session.option)throw Error('직전 검토에 선택 가능한 대안이 없습니다.');
  const original=args.useCandidate?session.option:session.work;
  const item=lookup(works,original);
  const {data,png,candidate}=review(item.doc,session.range,args.changes);
  if(followUp||data.changes)session.tries++;
  const option=candidate?remember(candidate,item):undefined;
  session.option=option;
  session.work=option&&data.decision==='measuredImprovement'?option:original;
  const reviewId=args.review??put(reviews,session);
  return {png,data:{...data,review:reviewId,original,work:session.work,candidate:option,reason:args.reason,
    remaining:MAX_TRIES-session.tries,
    next:'work는 계측 기준으로 유지한 안입니다. visualCheck에서는 모양·동작이 실제 좋아진 경우에만 candidate를 선택하세요. 파일 저장과 적용은 별도입니다.'}};
}

function proposal(target,args){
  const revision=lookup(works,args.work);
  if(!target.session||!target.snapshot)throw Error('현재 탭에서 read_vfx로 읽은 원래 work를 base로 사용하세요.');
  let doc;
  if(args.mode==='patch'){
    if(revision.session!==target.session||revision.base!==target.base)throw Error('같은 탭의 같은 편집 시점에서 만든 수정안이 필요합니다.');
    doc=revision.doc;
  }else if(args.mode==='version'){
    if(revision.session&&(revision.session!==target.session||revision.base!==target.base))
      throw Error('이전 탭 또는 편집 시점의 작업입니다. 기준부터 다시 읽으세요.');
    doc={...revision.doc,id:target.doc.id};
  }else{
    if(!revision.generated)throw Error('append는 validate_plan으로 생성한 작업만 지원합니다.');
    const result=mergeDraft(target.doc,revision.doc);
    if(result.note)throw Error('시간·위치 연결을 보존할 수 없습니다. '+result.note);
    doc=result.document;
    const added=doc.cues.slice(target.doc.cues.length);
    if(added.length!==revision.doc.cues.length||added.some((c,i)=>c.link!==revision.doc.cues[i].link))
      throw Error('기준이 다른 작업에는 자동 추가하지 않습니다. 먼저 발사와 충돌 시점을 맞추세요.');
  }
  compileGuidedDocument(checkedWork(doc));
  return doc;
}
async function propose(args){
  const target=lookup(works,args.base),doc=proposal(target,args);
  const changes=diffWork(target.doc,doc);
  if(!changes.length)throw Error('변경이 없습니다.');
  const end=endOf(doc),frame=args.frame??Math.min(Math.round((doc.beats?.hit??0)*30),end-1);
  if(frame<0||frame>=end)throw Error('보이는 레이어와 그 범위 내 미리보기 프레임이 필요합니다.');
  return {...await live.offer(target,doc,frame),frame,changes};
}

// Match the document sent over JSON. Only sort object members; layer,
// keyframe, palette and other array order is part of the authored work.
function comparisonKey(doc){
  return JSON.stringify(doc,(_,v)=>v&&typeof v==='object'&&!Array.isArray(v)?
    Object.fromEntries(Object.keys(v).sort().map(k=>[k,v[k]])):v);
}
async function compare({base,choices,background='dark',scale=1}){
  const target=lookup(works,base);
  const original=comparisonKey(target.doc);
  const distinct=new Set();
  const items=choices.map(args=>{
    const doc=proposal(target,args);
    const key=comparisonKey(doc);
    if(distinct.has(key))throw Error('같은 안을 중복 전송할 수 없습니다.');
    distinct.add(key);
    const current=key===original;
    if(args.mode!=='version')diffWork(target.doc,doc);
    return {doc,current,label:args.label?.trim()||doc.name,mode:args.mode,...alignment(doc,args.hit)};
  });
  return {...await live.compare(target,items,background,scale),background,scale,
    choices:items.map(({doc,...info},choice)=>({choice,...info,work:choices[choice].work,seed:doc.seed}))};
}

async function diagnose(){
  const studio=await live.status();
  const next={
    ready:studio.compare?'연결한 탭의 작업은 read_vfx로 읽으세요.':'단일 제안 가능. 비교에는 최신 서버와 새로 연 탭이 필요합니다.',
    waiting:'연결된 탭을 표시하고 작업 전송 후 다시 조회하세요.',
    stale:'5초 넘게 탭 응답이 없습니다. 원래 탭을 표시하고 같은 연결 재시도 안내를 확인하세요.',
    retrying:'같은 탭에서 연결 재시도를 누른 뒤 다시 조회하세요. 다른 탭으로 전환하지 마세요.',
    unreachable:'기존 작업을 보관하고 로컬 Studio 서버와 포트를 확인하세요.',
    unpaired:'파일과 전투 검사는 바로 사용 가능합니다. 탭 작업에만 MCP 연결에서 코드를 받으세요.'
  };
  return {serverInfo,node:process.versions.node,toolCount:tools.length,tools:tools.map(t=>t.name),
    host:'이 호출만 확인됩니다. 호스트에서 보이는 전체 목록과 권한은 해당 앱에서 확인하세요.',
    studio,next:studio.next??next[studio.state]??studio.reason??'같은 탭에서 새 코드로 연결한 뒤 read_vfx부터 다시 시작하세요.'};
}

export async function versionTool(name,args){
  if(name==='diagnose_mcp')return {data:await diagnose()};
  if(name==='connect_studio')return {data:await live.connect(args.code)};
  if(name==='disconnect_studio')return {data:await live.disconnect()};
  if(name==='studio_status')return {data:await live.status()};
  // Check the relay now, not just on the periodic heartbeat. Plain local
  // file/plan operations stay offline.
  const source=args.review?reviews.get(args.review)?.work:args.work??args.source;
  const ids=[source,args.base,...(args.entries??[]).map(e=>e.work)];
  const fromTab=ids.some(id=>works.get(id)?.session);
  if(fromTab&&(await live.status()).state!=='ready')throw Error('탭 연결을 확인하세요. diagnose_mcp로 상태를 확인한 뒤 다시 읽으세요.');
  if(name==='combat_vfx'){
    const entries=args.entries.map(e=>({...e,doc:lookup(works,e.work).doc}));
    const result=await runCombat({...args,entries});
    if(fromTab&&(await live.status()).state!=='ready')throw Error('검토 도중 탭 연결이 끊기거나 작업이 바뀌었습니다.');
    return result;
  }
  if(name==='compare_studio')return {data:await compare(args)};
  if(name==='read_vfx')return {data:await read(args.source)};
  if(name==='review_vfx'||name==='refine_vfx')return inspect(args);
  if(name==='propose_studio')return {data:await propose(args)};
  const item=lookup(works,args.work);
  if(name==='edit_vfx'){
    const {doc,rows}=editWork(item.doc,args.changes);
    const work=remember(doc,item);
    return {data:{original:args.work,work,changes:rows,frames:endOf(doc)}};
  }
  if(name==='save_version'&&args.confirmSave===true){
    // A dropped tab close can leave an apparently ready room. Require a
    // fresh tab tick before writing, still saving the requested work only.
    if(item.session){
      const tick=await live.snapshot();
      if(tick.session!==item.session||lookup(works,args.work)!==item)throw Error('원래 탭의 연결을 다시 확인하세요.');
    }
    const doc={...item.doc,id:'layers-'+randomUUID()};
    compileGuidedDocument(doc);
    const path=await save(doc);
    return {data:{path,source:basename(path),work:remember(doc),frames:endOf(doc)}};
  }
  throw Error('지원하지 않는 요청입니다.');
}
