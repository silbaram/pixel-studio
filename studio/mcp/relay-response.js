// Shared by the tab and stdio. Never echo an unexpected server's body,
// which might contain credentials or arbitrary HTML.
const errors={
  unsupportedRelay:'Studio 중계를 지원하지 않는 서버입니다. 작업을 보관하고 지원 포트에서 최신 서버를 확인하세요.',
  accessDenied:'Studio 중계 접근이 거부됐습니다. 127.0.0.1의 같은 출처와 포트를 확인하세요.',
  invalidResponse:'Studio 중계 응답 형식이 올바르지 않습니다. 서버 종류와 버전을 확인하세요.',
  serverError:'Studio 중계에서 오류가 발생했습니다. 원래 서버 상태를 확인한 뒤 다시 시도하세요.',
  requestRejected:'Studio 중계가 요청을 거절했습니다. 연결과 요청 크기를 확인하세요.',
  invalidOrExpiredCode:'코드가 틀렸거나 만료·사용됐습니다. 같은 탭에서 새 코드를 받으세요.',
  expiredOrClosed:'연결이 종료되거나 만료됐습니다. 탭에서 새 코드를 받으세요.',
  roomLimit:'연결 창이 많습니다. 사용하지 않는 연결을 닫아 주세요.',
  pending:'이미 검토 중인 제안이 있습니다. 화면에서 적용 또는 취소하세요.',
  conflict:'작업이나 제안 상태가 바뀌었습니다. 대기 중인 제안과 원래 탭을 확인하고 다시 읽으세요.'
};
function fail(state){
  throw Object.assign(Error(errors[state]),{state,gone:state==='expiredOrClosed'});
}
const secret=value=>typeof value==='string'&&/^[a-zA-Z0-9_-]{24}$/.test(value);
const version=value=>typeof value==='string'&&/^\d+\.\d+\.\d+$/.test(value);
export function relayResponse(action,status,data){
  if(status===404||status===405)return fail('unsupportedRelay');
  if(status===401||status===403)return fail('accessDenied');
  if(status>=500)return fail('serverError');
  if(status===409){
    if(typeof data?.error!=='string')return fail('invalidResponse');
    // 1.1 has no typed reason or health endpoint. Only recognize its
    // known replies; a generic 409 is not proof that a code has expired.
    if(action==='pair'&&(data.invalidCode===true||data.error==='연결 코드가 잘못되었거나 이미 사용됐습니다.'))
      return fail('invalidOrExpiredCode');
    if(data.gone===true||data.error==='연결이 만료됐습니다. 탭에서 새 코드를 받으세요.')
      return fail(action==='health'?'unsupportedRelay':'expiredOrClosed');
    if(action==='invite'&&data.error===errors.roomLimit)return fail('roomLimit');
    if(action==='offer'&&data.error===errors.pending)return fail('pending');
    return fail('conflict');
  }
  if(status!==200)return fail('requestRejected');
  if(!data||typeof data!=='object'||Array.isArray(data))return fail('invalidResponse');
  let valid=false;
  switch(action){
    case 'health':valid=version(data.version);break;
    case 'invite':valid=secret(data.key)&&typeof data.code==='string'&&/^418[234]-[a-zA-Z0-9_-]{24}$/.test(data.code)&&
      (data.version===undefined||version(data.version));break;
    case 'pair':valid=secret(data.key);break;
    case 'status':case 'read':
      valid=typeof data.ready==='boolean'&&(!data.ready||Number.isSafeInteger(data.revision))&&
        (data.relay===undefined||version(data.relay))&&
        (data.compare===undefined||typeof data.compare==='boolean')&&
        (data.tabIdleMs===undefined||Number.isFinite(data.tabIdleMs))&&
        (action!=='read'||Number.isSafeInteger(data.poll));break;
    case 'poll':valid=typeof data.paired==='boolean'||data.closed===true;break;
    case 'claim':valid=data.claimed===true;break;
    case 'authorize':valid=data.authorized===true&&secret(data.id)&&Number.isSafeInteger(data.base)&&Number.isSafeInteger(data.validUntil);break;
    case 'finish':valid=secret(data.id)&&['applied','conflict','cancelled'].includes(data.status);break;
    case 'offer':valid=secret(data.id)&&data.status==='pending';break;
    case 'close':valid=data.closed===true;break;
  }
  if(!valid)return fail('invalidResponse');
  return data;
}

// The first close may have succeeded despite losing its reply. One retry
// with the original key can get a receipt but can never close another room.
export async function closeRelay(send){
  try{return await send();}
  catch(error){
    if(!error.offline&&!['serverError','invalidResponse'].includes(error.state))throw error;
    return send();
  }
}
