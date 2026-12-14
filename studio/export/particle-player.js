// This function is also shipped as a classic script for use from file://.
export function createVfxPlayer(atlas, image, depthImages) {
  const {frames, meta} = atlas;
  const duration = meta.vfx.durationMs;
  let end = 0;
  const ends = frames.map(frame => (end += frame.duration));
  let active = [];

  function paint(sheet, context, x, y, age) {
    let index = 0;
    while (index < frames.length - 1 && age >= ends[index]) index++;
    const {frame, pivot} = frames[index];
    context.drawImage(sheet, frame.x, frame.y, frame.w, frame.h,
      x - pivot.x * frame.w, y - pivot.y * frame.h, frame.w, frame.h);
  }

  function drawSheet(sheet, context, now) {
    active = active.filter(effect => now < effect.start + duration);
    if (!active.length) return 0;
    context.save();
    context.imageSmoothingEnabled = false;
    for (const {x, y, start} of active) {
      if (now < start) continue;
      paint(sheet, context, x, y, now - start);
    }
    context.restore();
    return active.length;
  }
  const player = {
    // The game owns moving entities and supplies their current position and clip age in ms.
    drawFrame(context, x, y, age) {
      if (age < 0 || age >= duration) return;
      context.save();
      context.imageSmoothingEnabled = false;
      paint(image, context, x, y, age);
      context.restore();
    },
    play(x, y, start = performance.now()) { active.push({x, y, start}); },
    clear() { active.length = 0; },
    draw(context, now = performance.now()) { return drawSheet(image, context, now); }
  };
  if (depthImages) {
    if (!depthImages.back || !depthImages.front) throw Error('Both depth sheets are required');
    player.drawBack = (context, now = performance.now()) => drawSheet(depthImages.back, context, now);
    player.drawFront = (context, now = performance.now()) => drawSheet(depthImages.front, context, now);
  }
  return player;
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
    atlas.frames.length + '프레임 · ' + (meta.stage ? '가변 간격' : meta.fps + ' fps') + ' · ' + (meta.durationMs / 1000).toFixed(2) + '초';
  const background = document.querySelector('#light');
  background.onchange = () => { canvas.classList.toggle('light', background.checked); };

  const image = new Image();
  image.onerror = () => { status.textContent = '스프라이트 시트를 열 수 없습니다. ZIP 전체를 같은 폴더에 풀어 주세요.'; };
  image.onload = async () => {
    let depth, character;
    if (meta.depthSheets) {
      const load = async src => {
        const sprite = new Image();
        sprite.src = src;
        await sprite.decode();
        return sprite;
      };
      try {
        const [back, front, actor] = await Promise.all([
          load(meta.depthSheets.back), load(meta.depthSheets.front), load('character-guide.png')
        ]);
        depth = {back, front};
        character = actor;
      } catch { image.onerror(); return; }
    }
    const player = makePlayer(atlas, image, depth);
    let pending = false;
    function draw(now) {
      context.clearRect(0, 0, canvas.width, canvas.height);
      if (depth) {
        player.drawBack(context, now);
        context.drawImage(character, Math.floor(canvas.width/2)-15, Math.floor(canvas.height/2)-38);
        pending = player.drawFront(context, now) > 0;
      } else pending = player.draw(context, now) > 0;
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
