// The OS launchers serve the editors on port 4181. ES modules need that server.
if (location.protocol === 'file:') {
  document.querySelector('#local-start').hidden = false;
  for (const link of document.querySelectorAll('a[href^="pages/"]'))
    link.href = new URL(link.getAttribute('href'), 'http://127.0.0.1:4181/').href;
} else {
  // Read the two drafts independently. The editor validates the full document on open.
  function refreshDrafts() {
    for (const [id, slot] of [['recent-vfx','layers'], ['recent-skill','easy']]) {
      const card = document.getElementById(id);
      card.hidden = true;
      try {
        const doc = JSON.parse(localStorage.getItem('pixel-vfx-studio.'+slot+'.v1'));
        if (!Array.isArray(doc?.cues) || typeof doc.name !== 'string' ||
            (doc.scene?.type === 'layers') !== (slot === 'layers')) continue;
        card.querySelector('strong').textContent = doc.name || '이름 없는 작업';
        card.hidden = false;
      } catch { /* An unavailable draft must not block the other shortcuts. */ }
    }
    document.querySelector('#recent').hidden = !document.querySelector('.drafts a:not([hidden])');
    document.querySelector('.start span').textContent = document.querySelector('#recent-vfx').hidden
      ? 'VFX 제작 시작' : 'VFX 제작 열기';
  }
  window.addEventListener('pageshow', refreshDrafts);
  window.addEventListener('storage', refreshDrafts);
  window.addEventListener('project-restored',refreshDrafts);
  const panel=document.getElementById('project-panel');
  panel.hidden=false;
  panel.addEventListener('toggle',async()=>{
    if(!panel.open||panel.dataset.ready)return;
    try{await import('./project-ui.js');panel.dataset.ready='yes';}
    catch{document.getElementById('project-status').textContent='프로젝트 도구를 열 수 없습니다. 새로 고침해 주세요.';}
  });
  refreshDrafts();
}

const tools = document.querySelector('#studio-tools');
document.addEventListener('click', event => {
  if (!tools.contains(event.target)) tools.open = false;
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && tools.open) {
    tools.open = false;
    tools.querySelector('summary').focus();
  }
});
tools.addEventListener('focusout', event => {
  if (event.relatedTarget && !tools.contains(event.relatedTarget)) tools.open = false;
});
