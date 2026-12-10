// The OS launchers serve the editors on port 4181. ES modules need that server.
if (location.protocol === 'file:') {
  document.querySelector('#local-start').hidden = false;
  for (const link of document.querySelectorAll('a[href^="pages/"]'))
    link.href = new URL(link.getAttribute('href'), 'http://127.0.0.1:4181/').href;
}
