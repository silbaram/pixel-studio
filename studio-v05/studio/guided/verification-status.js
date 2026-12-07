/** Read-only verification metadata. This module never loads archived effect code. */
const statusLabels={running:'검사 중',pass:'통과',fail:'실패','not-run':'검사 전','prior-verification':'이전 자동검사 기록',pending:'대기',excluded:'이번 범위에서 제외','not-required':'해당 없음',deferred:'보류',approved:'승인',imported:'확보',unavailable:'미확인'};
const automationKeys=['bundling','defaultsParity','options','restoreSeek'];
export const verificationFilters=[['all','전체 검사 상태'],['auto-passed','자동검사 통과'],['prior-verification','이전 자동검사 기록'],['running','자동검사 중'],['pending','자동검사 대기'],['failed','실패·보류 사유 있음'],['visual-pending','개별 동작 시각검수 대기'],['deferred','캐릭터 의존·복합 연출 제외·보류']];
export const verificationStageLabels={bundling:'번들 검사',defaultsParity:'원본 기본값·픽셀 대조',options:'옵션 검사',restoreSeek:'복원·시간 탐색',visualReview:'개별 동작 시각검수',actorComposite:'캐릭터 의존·복합 연출'};
export const verificationStatusLabel=status=>statusLabels[status]??'미확인';
const stage=value=>typeof value==='string'?{status:value}:value&&typeof value==='object'?{...value,status:value.status??'not-run'}:{status:'not-run'};
export function createVerificationModel(inventory,effects,report={}){
 const records=new Map((report.effects??[]).map(record=>[record.id,record]));
 const bySource=new Map(effects.filter(effect=>effect.upstream?.path).map(effect=>[effect.upstream.path,effect]));
 const states=inventory.map(item=>{
  // Availability requires the archived source's exact identity in the executable catalog.
  // A report entry (even one naming another existing adapter) cannot unlock it.
  const record=records.get(item.id)??{},effect=bySource.get(item.sourcePath);
  const result={id:item.id,adapterId:effect?.id??null,rawImported:record.rawImported!==false,connection:effect?'connected':'source-only',recordedConnection:record.connection??null,failureReason:record.failureReason??null};
  for(const key of automationKeys)result[key]=stage(record[key]);
  result.visualReview=stage(record.visualReview??{status:'pending'});
  result.actorComposite=stage(record.actorComposite??{status:'not-run'});
  result.autoPassed=automationKeys.every(key=>result[key].status==='pass');
  result.previouslyVerified=automationKeys.some(key=>result[key].status==='prior-verification');
  result.failed=Boolean(result.failureReason)||automationKeys.some(key=>result[key].status==='fail');
  result.running=automationKeys.some(key=>result[key].status==='running');
  result.pending=automationKeys.some(key=>['not-run','pending','unavailable'].includes(result[key].status));
  result.visualPending=result.visualReview.status!=='approved';
  result.deferred=['excluded','deferred'].includes(result.actorComposite.status);
  return result;
 });
 const byId=new Map(states.map(state=>[state.id,state])),byAdapter=new Map(states.filter(state=>state.adapterId).map(state=>[state.adapterId,state]));
 return {states,forSource:id=>byId.get(id),forEffect:id=>byAdapter.get(id),summary:{total:inventory.length,connected:states.filter(state=>state.connection==='connected').length,autoPassed:states.filter(state=>state.autoPassed).length,previouslyVerified:states.filter(state=>state.previouslyVerified).length,failed:states.filter(state=>state.failed).length,visualPending:states.filter(state=>state.visualPending).length}};
}
export function matchesVerification(state,filter){
 if(filter==='all')return true;
 if(!state)return false;
 return Boolean({'auto-passed':state.autoPassed,'prior-verification':state.previouslyVerified,running:state.running,pending:state.pending,failed:state.failed,'visual-pending':state.visualPending,deferred:state.deferred}[filter]);
}
export function verificationSummary(state){
 if(!state)return '기존 Studio 프리셋 · 개별 검수 기록 없음';
 const automation=state.failed?'실패·보류 사유 있음':state.autoPassed?'자동검사 통과':state.previouslyVerified?'이전 자동검사 기록':state.running?'자동검사 중':'자동검사 대기';
 return automation+' · '+(state.visualPending?'개별 동작 시각검수 대기':'개별 동작 시각검수 승인');
}

export function verificationStageDetail(key,entry){
 const details=[];if(entry.detail)details.push(entry.detail);
 if(key==='defaultsParity'&&Number.isInteger(entry.frames)){details.push(`${entry.frames}프레임 대조`);if(Number.isInteger(entry.edgeFrames))details.push(`경계 접촉 ${entry.edgeFrames}프레임 (잘림 없음 보장 아님)`);}
 if(key==='options'&&Array.isArray(entry.checks))details.push(`옵션 ${entry.checks.length}개 검사; 모든 값 조합 검사는 아님`);
 if(key==='restoreSeek'&&Number.isInteger(entry.defaultSamples))details.push(`기본값 ${entry.defaultSamples}시점 · 변경 옵션 ${entry.changedOptions??0}개`);
 if(key==='bundling'&&Number.isInteger(entry.width)&&Number.isInteger(entry.height))details.push(`${entry.width} × ${entry.height}px`);
 return details.join(' · ');
}
