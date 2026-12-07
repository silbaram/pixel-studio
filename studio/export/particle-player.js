// This function is also shipped as a classic script for use from file://.
export function createVfxPlayer(atlas, image) {
  const {frames, meta} = atlas;
  const duration = meta.vfx.durationMs;
  let end = 0;
  const ends = frames.map(frame => (end += frame.duration));
  let active = [];

  return {
    play(x, y, start = performance.now()) {
      active.push({x, y, start});
    },
    draw(context, now = performance.now()) {
      active = active.filter(effect => now < effect.start + duration);
      if (!active.length) return 0;
      context.save();
      context.imageSmoothingEnabled = false;
      for (const {x, y, start} of active) {
        if (now < start) continue;
        let index = 0;
        while (index < frames.length - 1 && now >= start + ends[index]) index++;
        const {frame, pivot} = frames[index];
        context.drawImage(image, frame.x, frame.y, frame.w, frame.h,
          x - pivot.x * frame.w, y - pivot.y * frame.h, frame.w, frame.h);
      }
      context.restore();
      return active.length;
    }
  };
}

export function startParticlePreview(makePlayer) {
  const canvas = document.querySelector('canvas');
  const context = canvas.getContext('2d');
  const replay = document.querySelector('#replay');
  const status = document.querySelector('#status');
  const {name, atlas} = JSON.parse(document.querySelector('#effect-data').textContent);
  document.title = name;
  document.querySelector('h1').textContent = name;
  const meta = atlas.meta.vfx;
  document.querySelector('#timing').textContent =
    atlas.frames.length + '프레임 · ' + meta.fps + ' fps · ' + (meta.durationMs / 1000).toFixed(2) + '초';
  const background = document.querySelector('#light');
  background.onchange = () => { canvas.classList.toggle('light', background.checked); };

  const image = new Image();
  image.onerror = () => { status.textContent = '스프라이트 시트를 열 수 없습니다. ZIP 전체를 같은 폴더에 풀어 주세요.'; };
  image.onload = () => {
    const player = makePlayer(atlas, image);
    let pending = false;
    function draw(now) {
      context.clearRect(0, 0, canvas.width, canvas.height);
      pending = player.draw(context, now) > 0;
      if (pending) requestAnimationFrame(draw);
    }
    function play(x, y) {
      player.play(x, y);
      if (!pending) {
        pending = true;
        requestAnimationFrame(draw);
      }
    }
    replay.onclick = () => play(canvas.width / 2, canvas.height / 2);
    canvas.onpointerdown = event => {
      const rect = canvas.getBoundingClientRect();
      play((event.clientX - rect.left) * canvas.width / rect.width,
        (event.clientY - rect.top) * canvas.height / rect.height);
    };
    replay.disabled = false;
    status.textContent = '화면을 누르면 그 위치에서 재생합니다.';
    replay.onclick();
  };
  image.src = atlas.meta.image;
}
