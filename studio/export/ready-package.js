import {buildAtlas,frameSchedule} from '../../src/core/export.js';
import {countCut} from '../../src/core/stage-room.js';
import {cutNote} from '../particles/room-words.js';
import {encodeAtlasPng} from '../../src/core/png.js';
import {sheetReport,sheetNote} from '../../src/core/sheet-size.js';
import {zipBlob} from './download.js';
import {packageNotices, rendererNotice} from './game-notices.js';
import {createVfxPlayer, startParticlePreview} from './particle-player.js';

import {gamePackageFilename} from './game-package-filename.js';

function previewHtml(project, atlas) {
  // This is an HTML raw-text element even though the content is JSON.
  const {vfx} = atlas.meta, shown = vfx.omittedAtMs ? {...atlas, meta:{...atlas.meta, vfx:{...vfx, fps:'최대 ' + vfx.fps}}} : atlas;
  const data = JSON.stringify({name: project.name, atlas: shown}).replaceAll('<', '\\u003c');
  return `<!doctype html>
<html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>VFX 미리보기</title><style>
:root{color-scheme:dark;font:1rem Inter,system-ui,sans-serif;background:#10151e;color:#edf1f5}
*{box-sizing:border-box}body{margin:0}main{max-width:56rem;margin:clamp(1rem,6vh,5rem) auto;padding:1rem}
h1{font-size:clamp(1.6rem,4vw,2.5rem);margin:0;overflow-wrap:anywhere}#timing,#status{color:#bac4d0}
canvas{display:block;width:100%;height:auto;background:#141b26;outline:1px solid #354254;image-rendering:pixelated;cursor:crosshair;touch-action:manipulation}
canvas.light{background:#e5e9ef}.controls{display:flex;align-items:center;gap:1rem;margin-top:1rem;flex-wrap:wrap}
button{font:inherit;font-weight:600;color:#102423;background:#8de6d4;border:0;border-radius:.4rem;padding:.65rem 1rem;cursor:pointer}
</style><script defer src="player.js"></script><script defer src="preview.js"></script></head>
<body><main><h1>VFX 미리보기</h1><p id="timing"></p>
<canvas width="${Math.max(768, project.width + 64)}" height="${Math.max(432, project.height + 64)}" aria-label="효과 재생 화면"></canvas>
<div class="controls"><button id="replay" disabled>가운데에서 다시 재생</button><label><input id="light" type="checkbox"> 밝은 배경</label></div>
<p id="status" role="status">이미지를 여는 중…</p></main><script type="application/json" id="effect-data">${data}</script></body></html>`;
}

export const playerUsage = (workspace, sourceFile, reopenHint, runtimeProject = true) => `ZIP 전체를 풀고 preview.html을 브라우저에서 여세요. 화면을 누르면 해당 위치에서 효과를 한 번 재생합니다.

${reopenHint ?? `다시 편집하려면 ${workspace}에서 '열기'를 누르고 ZIP을 선택하세요.`}

atlas.png와 atlas.json은 스프라이트 시트와 프레임 정보입니다. 각 프레임의 duration은 밀리초이고 pivot은 프레임 너비·높이에 대한 비율입니다.
${sourceFile} 파일은 ${workspace}의 '열기' 또는 render --project 입력으로 사용합니다.${runtimeProject?' effect.vfx.json은 Studio 실행 프로젝트입니다.':''}

기존 웹 게임에 붙이기
1. atlas.png, atlas.json, player.js를 게임으로 복사하고 <script src="player.js"></script>로 재생기를 읽으세요.
2. 게임 웹 페이지에서 다음처럼 이미지와 메타데이터를 한 번 준비하세요. 경로는 게임에 맞게 지정합니다.

const atlasUrl = new URL('atlas.json', location.href);
const atlas = await (await fetch(atlasUrl)).json();
const image = new Image();
image.src = new URL(atlas.meta.image, atlasUrl).href;
await image.decode();
const vfx = createVfxPlayer(atlas, image);

3. 명중이나 클릭 시 vfx.play(x, y)를 호출하세요. x, y는 게임 Canvas의 그리기 좌표입니다.
4. 게임의 requestAnimationFrame 루프에서 배경을 그린 뒤 vfx.draw(context, now)를 호출하세요. now는 해당 프레임의 밀리초 타임스탬프입니다. 재생기는 완료된 효과를 제거합니다. 화면을 지우는 작업은 게임이 담당합니다.
`;

export function playerFiles(project, metadata, png) {
  return {
    'preview.html': previewHtml(project, metadata),
    'preview.js': '(' + startParticlePreview.toString() + ')(createVfxPlayer);\n',
    'player.js': createVfxPlayer.toString() + '\n',
    'atlas.png': png,
    'atlas.json': JSON.stringify(metadata, null, 2)
  };
}

async function previewCharacter(){
  const url = new URL('../particles/character-guide.png', import.meta.url);
  if (url.protocol === 'file:') return (await import('node:fs/promises')).readFile(url);
  const response = await fetch(url);
  if (!response.ok) throw Error('미리보기 캐릭터 이미지를 열 수 없습니다.');
  return response.blob();
}

const depthUsage = `
캐릭터 앞·뒤로 재생하기
atlas.json의 frames와 pivot은 atlas-back.png, atlas-front.png에 공통입니다.
두 이미지를 비트맵으로 읽고 같은 시각에 뒤 효과, 캐릭터, 앞 효과 순서로 그리세요.

const depth = {};
for (const [side, file] of Object.entries(atlas.meta.vfx.depthSheets)) {
  const sheet = new Image();
  sheet.src = new URL(file, atlasUrl).href;
  await sheet.decode();
  depth[side] = sheet;
}
const layered = createVfxPlayer(atlas, image, depth);
layered.play(x, y);
// 게임의 매 프레임
layered.drawBack(context, now);
drawCharacter(context);
layered.drawFront(context, now);
`;

export async function buildReadyPackage(project, {sourceFile, sourceText, workspace, document, reopenHint, columns, depthLayers, cutAt, notes = [], includePreview = false, filename = gamePackageFilename(document)}, renderAtlas = buildAtlas) {
  async function sheet(disabledLayers, keep = false) {
    const options = {pass:'composite', columns};
    if (disabledLayers) options.disabledLayers = disabledLayers;
    const atlas = await renderAtlas(project, options, keep);
    const png = atlas.png ?? await encodeAtlasPng(atlas);
    const preview=keep ? {png,width:atlas.width,rgba:atlas.rgba,metadata:atlas.metadata} : undefined;
    return {png,metadata:atlas.metadata,clipped:atlas.stats.clippedFrames,preview};
  }
  const {metadata, png, clipped, preview} = await sheet(undefined, includePreview);
  metadata.meta.image = 'atlas.png';
  metadata.meta.vfx.sourceProject = 'effect.vfx.json';
  metadata.meta.vfx.renderer.notice = rendererNotice;

  // `clipped` counts the pictures that touch the border. Only the source itself can tell in which of them something is missing.
  const cutFrames = cutAt && countCut(frameSchedule(project), cutAt);
  if (cutFrames) {
    metadata.meta.vfx.cutFrames = cutFrames;
    notes = [...notes, cutNote(cutFrames)];
  }
  const size = sheetReport(metadata), extra = {};
  if (depthLayers) {
    metadata.meta.vfx.depthSheets = {back:'atlas-back.png', front:'atlas-front.png'};
    extra['atlas-back.png'] = (await sheet(depthLayers.front)).png;
    extra['atlas-front.png'] = (await sheet(depthLayers.back)).png;
    extra['character-guide.png'] = await previewCharacter();
  }
  const entries = {
    ...extra,
    ...playerFiles(project, metadata, png),
    [sourceFile]: sourceText,
    'effect.vfx.json': JSON.stringify(project, null, 2),
    'START-HERE-KO.txt': playerUsage(workspace, sourceFile, reopenHint) + (depthLayers ? depthUsage : '') +
      (project.sheet && !size.compatible ? '\n' + sheetNote(size) + '\n' : '') + notes.map(note => '\n' + note + '\n').join(''),
    ...packageNotices()
  };
  return {
    ...(includePreview && {preview}),
    blob: await zipBlob(entries),
    filename,
    frames: metadata.frames.length,
    durationMs: metadata.meta.vfx.durationMs,
    sheet: size,
    clippedFrames: clipped,
    ...(cutAt && {cutFrames})
  };
}
