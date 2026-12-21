// Shared actions keep their skill layout and handlers. Place them next to the
// layer editor controls only when this page is hosting the VFX workspace.
export function setupLayerWorkspace({saveHint}){
  const $=selector=>document.querySelector(selector);
  const intro=$('.intro'),save=$('#save-assembly'),handoff=$('.handoff');
  const store=$('#layer-save'),download=$('#layer-export'),name=$('#assembly-vfx-name');
  const link=document.createElement('button');
  link.id='view-stored-vfx';
  link.textContent='내 VFX에서 보기';
  link.type='button';
  link.hidden=true;
  link.onclick=()=>{location.href='shelf.html?'+new URLSearchParams({selected:name.value});};
  save.append(link);
  handoff.id='layer-downloads';
  intro.after(save,handoff);
  $('.file-actions .more > div').prepend($('#practice-stage'));
  $('#practice-stage').textContent='전투 테스트로 보내기';
  $('#practice-tip').remove();
  handoff.querySelector('h2').textContent='게임용 내보내기';
  $('#export-selected-particle').textContent='선택 레이어만 ZIP 저장';
  $('#selected-export-info').textContent='선택한 레이어의 원본 시트와 재생기만 받습니다. 위치와 시작 지연은 포함되지 않습니다.';
  $('#save-document').textContent='작업 파일 저장';
  $('#save-document').title='편집용 JSON을 다운로드합니다. 다른 컴퓨터에서는 열기로 이어서 작업하세요.';
  $('#open-document').title='편집용 JSON 또는 게임용 ZIP을 열거나 이 화면에 끌어 놓으세요.';
  $('#save-status').title='이 브라우저의 같은 주소에서 VFX와 스킬을 따로 이어서 편집할 수 있습니다.';
  $('#save-status').textContent||='편집하면 자동 저장';
  $('.preview .stage-heading h2').textContent='캔버스';
  $('.inspector .panel-heading h2').textContent='레이어 속성';
  $('#timeline-name').after($('#cue-count'));
  const player=document.createElement('div');
  player.id='layer-player';
  $('.preview').prepend(player);
  player.append($('.stage-heading'),$('#vfx-seeds'),$('#preview-stage'),$('#scene-error'),$('.transport'),$('#seek'));
  // Keep feedback with the sticky player even while the inspector scrolls.
  player.append($('#notice'));
  const tracks=document.createElement('div');
  tracks.id='layer-tracks';
  $('.preview').append(tracks);
  tracks.append($('#timeline'),$('#preview-message'),$('.preview-bottom'));
  $('#layer-sources').append($('#open-library'),$('#layer-add'),$('#create-vfx'));
  $('#base-materials').append($('#open-materials'));
  $('#open-library').textContent='여러 개 선택 · 내 묶음';
  $('#layer-add').textContent='효과 · 내 VFX';
  $('#layer-add').classList.remove('primary');
  $('#open-materials span').textContent='＋ 재료 조합';
  $('#open-materials small').textContent='여러 재료를 한 번에 추가';
  $('#assembly-vfx-status').textContent=saveHint;

  function expand(panel){
    save.open=panel===save;
    handoff.hidden=panel!==handoff;
    store.setAttribute('aria-expanded',String(save.open));
    download.setAttribute('aria-expanded',String(!handoff.hidden));
  }
  expand(null);
  store.onclick=()=>{
    expand(save.open?null:save);
    if(save.open){name.focus();name.select();}
  };
  download.onclick=()=>{
    expand(handoff.hidden?handoff:null);
    if(!handoff.hidden)$('#export-composite').focus();
  };
  save.addEventListener('toggle',()=>store.setAttribute('aria-expanded',String(save.open)));
  for(const panel of [save,handoff]){
    const close=document.createElement('button');
    close.type='button';
    close.className='panel-close';
    close.textContent='닫기';
    const hide=()=>{
      expand(null);
      (panel===save?store:download).focus();
    };
    close.onclick=hide;
    panel.append(close);
    panel.addEventListener('keydown',e=>{if(e.key==='Escape')hide();});
  }
  return {
    reset(){link.hidden=true;},
    saved(){link.hidden=false;},
    sync(doc){
      const empty=!doc.cues.length;
      document.body.classList.toggle('empty-layers',empty);
      store.disabled=download.disabled=empty;
      if(empty)expand(null);
      $('#play').disabled=$('#seek').disabled=empty;
    }
  };
}
