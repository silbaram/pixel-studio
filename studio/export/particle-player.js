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

  // A browser that was just opened stops the screen for 40 to 70 ms while it prepares the
  // first pictures, and often misses one or two refreshes right after. Real time ran on meanwhile
  // and skipped pictures nobody had seen. So a playback starts at the refresh that draws its
  // first picture, and for its first 7/30 s the time waits for the screen:
  // - a late refresh does not count, up to three for the first picture and one for each other.
  //   If all are late, time goes on,
  // - no picture of 1/30 s or more is passed over, or replaced before it had two refreshes
  //   of a usual screen.
  // Without a late refresh, and after the opening, it is the real time. Nothing is caught up.
  const OPENING = 7000 / 30, SEEN = 19;
  let end = 0;
  const ends = atlas.frames.map(frame => (end += frame.duration));
  const lasts = picture => atlas.frames[picture]?.duration ?? 0;
  const clock = {
    time: 0, uncounted: 0, last: null, late: false, start: 0,
    // The picture on the canvas: how long it was seen, and how many late refreshes were not counted.
    picture: 0, seen: 0, excused: 0,
    // Time between two refreshes, at most that of a screen with 43 of them a second. A
    // screen with 30 is no late one. Not known at first: 27 ms can be a slow screen, but in
    // a new browser it is nearly always a missed refresh, so there it counts as a late one.
    usual: null,
    rest() { this.last = null; this.late = false; },
    begin() { this.start = this.time; this.show(0); },
    show(picture) { this.picture = picture; this.seen = 0; this.excused = 0; },
    refresh(now) {
      if (this.last === null) this.uncounted = now - this.time;
      const passed = now - (this.last ?? now), time = now - this.uncounted, wasLate = this.late;
      this.last = now;
      this.late = passed > Math.max(20, (this.usual ?? 14) * 1.5);
      if (passed) this.usual = Math.min(this.usual ?? 70 / 3, passed);
      if (this.time - this.start >= OPENING) { this.time = time; return; }
      const {picture} = this, excuse = this.late && (picture ? !wasLate && !this.excused : this.excused < 3);
      if (excuse) { this.excused++; this.seen = 0; } else this.seen += passed;
      let limit = Infinity;
      if (excuse) limit = this.time;
      else if (this.seen < (lasts(picture) < 30 ? lasts(picture) / 2 : SEEN)) limit = this.start + ends[picture] - 0.1;
      else if (this.late || lasts(picture + 1) >= 30) limit = this.start + (ends[picture + 1] ?? Infinity) - 0.1;
      this.time = Math.max(this.time, Math.min(time, limit));
      if (this.time < time) this.uncounted = now - this.time;
      const next = ends.findIndex(end => this.time - this.start < end);
      if (next !== picture && next >= 0) {
        this.show(next);
        // The screen puts what is drawn at a late refresh and at the next one up as one.
        if (this.late && !wasLate) this.seen = -this.usual;
      }
    }
  };

  const image = new Image();
  image.onerror = () => { status.textContent = '스프라이트 시트를 열 수 없습니다. ZIP 전체를 같은 폴더에 풀어 주세요.'; };
  image.onload = async () => {
    let depth, character;
    const load = async src => {
      const sprite = new Image();
      sprite.src = src;
      await sprite.decode();
      return sprite;
    };
    try {
      // Decoded only by the first drawing, a sheet would hold up the first pictures.
      await image.decode();
      if (meta.depthSheets) {
        const [back, front, actor] = await Promise.all([
          load(meta.depthSheets.back), load(meta.depthSheets.front), load('character-guide.png')
        ]);
        depth = {back, front};
        character = actor;
      }
    } catch { image.onerror(); return; }
    const player = makePlayer(atlas, image, depth);
    let pending = false, waiting = [];
    function draw(now) {
      clock.refresh(now);
      for (const [x, y] of waiting) {
        player.play(x, y, clock.time);
        clock.begin();
      }
      waiting = [];
      context.clearRect(0, 0, canvas.width, canvas.height);
      if (depth) {
        player.drawBack(context, clock.time);
        context.drawImage(character, Math.floor(canvas.width/2)-15, Math.floor(canvas.height/2)-38);
        pending = player.drawFront(context, clock.time) > 0;
      } else pending = player.draw(context, clock.time) > 0;
      if (pending) requestAnimationFrame(draw);
      else clock.rest();
    }
    function play(x, y) {
      waiting.push([x, y]);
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
