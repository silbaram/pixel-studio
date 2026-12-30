import {randomUUID} from 'node:crypto';
import {basename} from 'node:path';
import {checkedWork,describeWork,diffWork,endOf} from '../../studio/mcp/work.js';
import {mergeDraft} from '../../studio/ai/plan-document.js';
import {compileGuidedDocument} from '../../src/core/guided-authoring.js';
import {readVersion,save} from './files.mjs';
import {editWork} from './edits.mjs';
import {review,MAX_TRIES} from './review.mjs';
import * as live from './live.mjs';

// Bounded process-local immutable versions. IDs never grant access after a
// disconnect, to another stdio client, or to arbitrary files on disk.
const works=new Map(),reviews=new Map();
function put(store,record){
  if(store.size>=32)store.delete(store.keys().next().value);
  const id=randomUUID();
  store.set(id,{...record,until:Date.now()+30*60_000});
  return id;
}
function lookup(store,id){
  const record=store.get(id);
  if(!record||record.until<Date.now())throw Error('임시 ID가 만료됐습니다. 작업을 다시 읽으세요.');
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
  }else if(!works.has(id)){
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

async function propose(args){
  const target=lookup(works,args.base),revision=lookup(works,args.work);
  if(!target.session||!target.snapshot)throw Error('현재 탭에서 read_vfx로 읽은 원래 work를 base로 사용하세요.');
  let doc;
  if(args.mode==='patch'){
    if(revision.session!==target.session||revision.base!==target.base)throw Error('같은 탭의 같은 편집 시점에서 만든 수정안이 필요합니다.');
    doc=revision.doc;
  }else{
    if(!revision.generated)throw Error('append는 validate_plan으로 생성한 작업만 지원합니다.');
    const result=mergeDraft(target.doc,revision.doc);
    if(result.note)throw Error('시간·위치 연결을 보존할 수 없습니다. '+result.note);
    doc=result.document;
    const added=doc.cues.slice(target.doc.cues.length);
    if(added.length!==revision.doc.cues.length||added.some((c,i)=>c.link!==revision.doc.cues[i].link))
      throw Error('기준이 다른 작업에는 자동 추가하지 않습니다. 먼저 발사와 충돌 시점을 맞추세요.');
  }
  const changes=diffWork(target.doc,checkedWork(doc));
  if(!changes.length)throw Error('변경이 없습니다.');
  compileGuidedDocument(doc);
  const end=endOf(doc),frame=args.frame??Math.min(Math.round((doc.beats?.hit??0)*30),end-1);
  if(frame<0||frame>=end)throw Error('보이는 레이어와 그 범위 내 미리보기 프레임이 필요합니다.');
  return {...await live.offer(target,doc,frame),frame,changes};
}

export async function versionTool(name,args){
  if(name==='connect_studio')return {data:await live.connect(args.code)};
  if(name==='disconnect_studio')return {data:await live.disconnect()};
  if(name==='studio_status')return {data:await live.status()};
  // Revoke handles immediately when the tab closes instead of waiting for
  // the periodic heartbeat. Plain local file/plan operations stay offline.
  const source=args.review?reviews.get(args.review)?.work:args.work??args.source;
  if(works.get(source)?.session&&!(await live.status()).connected)throw Error('연결이 해제된 탭의 작업입니다. 다시 연결하세요.');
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
    const doc={...item.doc,id:'layers-'+randomUUID()};
    compileGuidedDocument(doc);
    const path=await save(doc);
    return {data:{path,source:basename(path),work:remember(doc),frames:endOf(doc)}};
  }
  throw Error('지원하지 않는 요청입니다.');
}
