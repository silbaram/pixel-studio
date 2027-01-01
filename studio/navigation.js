// A classic script keeps the launch instructions usable when index.html is opened on disk.
(() => {
  const script = document.currentScript;
  const home = document.body.classList.contains('studio-home');
  const prefix = home ? 'pages/' : '';
  const path = location.pathname.split('/').pop();
  const layers = new URLSearchParams(location.search).get('layers') === '1';
  const current = path === 'easy.html' ? (layers ? 'layer' : 'skill') : path.replace(/\.html$/, '');
  const entries = [
    ['layer', 'VFX 제작', 'easy.html?layers=1', 'M12 3 2 8l10 5 10-5zM2 12l10 5 10-5M2 16l10 5 10-5'],
    ['shelf', '내 VFX', 'shelf.html', 'M3 6a2 2 0 0 1 2-2h5l3 3h6a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2zM3 10h18'],
    ['skill', '스킬 제작', 'easy.html', 'M14 2 4 14h7l-1 8 10-12h-7z'],
    ['skills', '내 스킬', 'skills.html', 'M6 3h12v18l-6-4-6 4zM9 9h6M12 6v6'],
    ['combat', '전투 테스트', 'combat.html', 'M20 12a8 8 0 1 1-16 0 8 8 0 1 1 16 0M12 2v5m0 10v5M2 12h5m10 0h5M12 12h.01']
  ];
  const nav = document.createElement('nav');
  nav.className = 'studio-nav';
  nav.setAttribute('aria-label', '기본 메뉴');
  for (const [id, label, href, icon] of entries) {
    const link = document.createElement('a');
    link.id = id+'-mode';
    link.href = prefix+href;
    link.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+icon+'"/></svg>';
    link.append(label);
    if (id === current) {
      link.setAttribute('aria-current', 'page');
      // Reloading the current editor would discard its in-memory undo history.
      link.addEventListener('click', event => {
        if (!event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey) event.preventDefault();
      });
    }
    nav.append(link);
  }
  globalThis.studioLocale?.mount(nav);
  script.replaceWith(nav);
})();
