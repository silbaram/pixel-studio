import {createParticleLabProject, particleFileStem, serializeParticleLabDocument} from '../../src/effects/particle-lab.js';
import {buildAtlas} from '../../src/core/export.js';
import {encodeAtlasPng} from '../../src/core/png.js';
import {zipBlob} from './download.js';
import {STUDIO_LICENSE, PIXELFX_LICENSE, PIXELFX_NOTICE} from './licenses.js';
import {createVfxPlayer, startParticlePreview} from './particle-player.js';

function previewHtml(project, atlas) {
  // This is an HTML raw-text element even though the content is JSON.
  const data = JSON.stringify({name: project.name, atlas}).replaceAll('<', '\\u003c');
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

const usage = `ZIP 전체를 풀고 preview.html을 브라우저에서 여세요. 화면을 누르면 해당 위치에서 효과를 한 번 재생합니다.

다시 편집하려면 파티클 작업실에 ZIP을 그대로 끌어놓거나 '열기'에서 ZIP을 선택하세요.

atlas.png와 atlas.json은 스프라이트 시트와 프레임 정보입니다. 각 프레임의 duration은 밀리초이고 pivot은 프레임 너비·높이에 대한 비율입니다.
effect.particles.json은 파티클 작업실의 '열기' 또는 render --project 입력으로 사용합니다. effect.vfx.json은 Studio 실행 프로젝트입니다.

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

export async function buildParticleReadyPackage(input, renderAtlas = buildAtlas, {stageSourceId} = {}) {
  const document = stageSourceId === undefined ? input : {...input, stageSourceId};
  const project = createParticleLabProject(document);
  const atlas = await renderAtlas(project, {pass: 'composite'});
  const metadata = atlas.metadata;
  metadata.meta.image = 'atlas.png';
  metadata.meta.vfx.sourceProject = 'effect.vfx.json';
  metadata.meta.vfx.renderer.notice = 'third-party/pixelfx-LICENSE.txt';

  const entries = {
    'preview.html': previewHtml(project, metadata),
    'preview.js': '(' + startParticlePreview.toString() + ')(createVfxPlayer);\n',
    'player.js': createVfxPlayer.toString() + '\n',
    'atlas.png': await encodeAtlasPng(atlas),
    'atlas.json': JSON.stringify(metadata, null, 2),
    'effect.particles.json': serializeParticleLabDocument(project.particleLab),
    'effect.vfx.json': JSON.stringify(project, null, 2),
    'START-HERE-KO.txt': usage,
    'LICENSE.txt': STUDIO_LICENSE,
    'third-party/pixelfx-LICENSE.txt': PIXELFX_LICENSE,
    'third-party/pixelfx-NOTICE.md': PIXELFX_NOTICE
  };
  return {
    blob: await zipBlob(entries),
    filename: 'vfx-' + particleFileStem(project.particleLab) + '.zip',
    frames: metadata.frames.length,
    durationMs: metadata.meta.vfx.durationMs,
    clippedFrames: atlas.stats.clippedFrames
  };
}
