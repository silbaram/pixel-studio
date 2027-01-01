import {studioURL} from '../i18n/labels.js';
import {bindSheetPreview} from '../export/sheet-preview.js';
import example from '../../docs/examples/sword-swing.skeleton.json' with {type:'json'};
import {sampleSkeletonPose, attachmentPoint, createSkeletonProject} from '../../src/core/skeleton.js';
import {createRenderClient} from '../../src/core/worker-client.js';
import {upsertKey} from '../advanced/curve-model.js';
import {downloadBlob, jsonBlob} from '../export/download.js';
import {buildSkeletonReadyPackage} from '../export/skeleton-ready.js';
import {readEditableSource} from '../export/editable-source.js';
import {createDocumentAutosave} from '../document-autosave.js';

import {prepareStageTransfer} from '../easy/stage-transfer.js';
import {STAGES} from '../../src/core/stage-routes.js';

const el = id => document.getElementById(id);
const canvas = el('preview'), context = canvas.getContext('2d');
const renderer = createRenderClient();
const autosave = createDocumentAutosave('pixel-vfx-studio.skeleton.v1', el('save-status'), el('autosave-copies'));
let doc = structuredClone(example), project = createSkeletonProject(doc);
let boneId = doc.bones[0].id, frame = doc.impact.frame, playing = false;
let paintPending = false, dirty = false, clockStart = 0, playbackId = 0, openRequest = 0;

function stop() {
  playing = false;
  cancelAnimationFrame(playbackId);
  el('play').textContent = '▶ 재생';
}

function showFrame() {
  const pose = sampleSkeletonPose(doc, frame / doc.fps);
  const angle = Number(pose.get(boneId).localAngle.toFixed(3));
  el('angle').value = angle;
  el('rotate').min = Math.min(-180, Math.floor(angle));
  el('rotate').max = Math.max(180, Math.ceil(angle));
  el('rotate').value = angle;
  el('frame').value = frame;
  el('frame-text').textContent = frame + ' / ' + (doc.frameCount-1);
  let onKey = false;
  for (const button of el('keys').children) {
    const current = Number(button.value) === frame;
    button.setAttribute('aria-current', current);
    onKey ||= current;
  }
  el('remove-key').disabled = !onKey;
}

async function paint() {
  dirty = true;
  if (paintPending) return;
  paintPending = true;
  try {
    while (dirty) {
      dirty = false;
      const snapshot = project, at = frame;
      const result = await renderer.render(snapshot, at / doc.fps);
      if (snapshot !== project || (!playing && at !== frame)) continue;
      context.putImageData(new ImageData(result.rgba, result.width, result.height), 0, 0);
      const point = attachmentPoint(sampleSkeletonPose(doc, at/doc.fps), doc.attachment);
      el('marker').style.left = (50 + point.x/doc.width*100) + '%';
      el('marker').style.top = (50 + point.y/doc.height*100) + '%';
      el('marker').hidden = !el('show-marker').checked;
      canvas.dataset.frame = at;
    }
  } catch (error) {
    stop();
    el('status').textContent = '미리보기 오류 · ' + error.message;
  } finally {
    paintPending = false;
  }
}

function seek(value) {
  frame = value;
  showFrame();
  paint();
}

function refresh() {
  el('project-name').textContent = doc.name;
  el('format').textContent = doc.width + ' × ' + doc.height + ' · ' + doc.fps + ' fps';
  if (canvas.width !== doc.width || canvas.height !== doc.height) {
    canvas.width = doc.width;
    canvas.height = doc.height;
  }
  canvas.parentElement.style.setProperty('--preview-width', Math.min(42, 26 * doc.width/doc.height) + 'rem');
  for (const id of ['bone','socket']) {
    const select = el(id);
    const depths = new Map();
    select.replaceChildren(...doc.bones.map(b => {
      const depth = b.parent === null ? 0 : depths.get(b.parent) + 1;
      depths.set(b.id, depth);
      return new Option('└ '.repeat(depth) + b.name, b.id);
    }));
    select.value = id === 'bone' ? boneId : doc.attachment.bone;
  }
  el('frame').max = el('hit').max = doc.frameCount - 1;
  el('hit').value = doc.impact.frame;
  el('along').value = doc.attachment.along * 100;
  el('along-text').textContent = Number((doc.attachment.along*100).toFixed(2)) + '%';
  const bone = doc.bones.find(b => b.id === boneId);
  el('keys').replaceChildren(...(bone.tracks?.angle ?? []).map(key => {
    const button = document.createElement('button');
    const at = Math.round(key.time * doc.fps);
    button.value = at;
    button.textContent = at + 'F';
    button.setAttribute('aria-label', at + '프레임 키로 이동');
    button.onclick = () => { stop(); seek(at); };
    return button;
  }));
  seek(frame);
}

function edit(apply) {
  stop();
  const next = structuredClone(doc);
  try {
    apply(next);
    const nextProject = createSkeletonProject(next);
    doc = next;
    project = nextProject;
    el('status').textContent = '';
    autosave.save(JSON.stringify(doc));
  } catch (error) {
    el('status').textContent = error.message;
  }
  refresh();
}

function editAngle(value) {
  edit(next => {
    const bone = next.bones.find(b => b.id === boneId);
    const keys = bone.tracks?.angle ?? (frame === 0 ? [] : [{time:0,value:bone.angle}]);
    const key = keys.find(k => Math.round(k.time*next.fps) === frame);
    const result = upsertKey(keys, {property:'angle', time:key?.time ?? frame/next.fps, value,
      duration:next.frameCount/next.fps, fps:next.fps, snap:false});
    bone.tracks = {angle:result.keys};
  });
}

el('bone').onchange = event => { stop(); boneId = event.target.value; refresh(); };
el('angle').onchange = event => {
  if (event.target.value && event.target.validity.valid) editAngle(event.target.valueAsNumber);
  else showFrame();
};
el('rotate').oninput = event => editAngle(event.target.valueAsNumber);
el('remove-key').onclick = () => edit(next => {
  const bone = next.bones.find(b => b.id === boneId);
  const keys = bone.tracks.angle.filter(k => Math.round(k.time*next.fps) !== frame);
  if (keys.length) bone.tracks.angle = keys;
  else delete bone.tracks;
});
el('socket').onchange = event => edit(next => { next.attachment.bone = event.target.value; });
el('along').oninput = event => edit(next => { next.attachment.along = event.target.valueAsNumber / 100; });
el('hit').onchange = event => edit(next => { next.impact.frame = event.target.valueAsNumber; });
el('show-marker').onchange = () => { el('marker').hidden = !el('show-marker').checked; };
el('frame').oninput = event => { stop(); seek(event.target.valueAsNumber); };
for (const id of ['angle','rotate','hit','along']) {
  el(id).addEventListener('focus', stop);
  el(id).addEventListener('pointerdown', stop);
}
el('play').onclick = () => {
  if (playing) { stop(); return; }
  playing = true;
  clockStart = performance.now() - frame / doc.fps * 1000;
  el('play').textContent = 'Ⅱ 일시 정지';
  function tick(now) {
    const next = Math.max(0, Math.floor((now-clockStart) * doc.fps / 1000)) % doc.frameCount;
    if (next !== frame) seek(next);
    playbackId = requestAnimationFrame(tick);
  }
  playbackId = requestAnimationFrame(tick);
};

for (const stage of STAGES) el('placement-stage').add(new Option(stage.label,stage.id));
el('placement-stage').value='impact';
el('place-stage').onclick=()=>{
  try { location.assign(studioURL(prepareStageTransfer(sessionStorage,doc,el('placement-stage').value))); }
  catch (error) { el('status').textContent=error.message; }
};

function openDocument(text) {
  const next = JSON.parse(text);
  const nextProject = createSkeletonProject(next);
  stop();
  doc = next;
  project = nextProject;
  boneId = doc.bones[0].id;
  frame = doc.impact.frame;
}

el('open').onclick = () => el('file').click();
el('file').onchange = async event => {
  const file = event.target.files[0];
  event.target.value = '';
  if (!file) return;
  stop();
  const request = ++openRequest, previous = doc;
  try {
    const source = await readEditableSource(file, '.skeleton.json');
    if (request !== openRequest) return;
    if (previous !== doc) throw Error('읽는 동안 편집한 내용이 있습니다. 파일을 다시 선택하세요.');
    openDocument(source);
    autosave.save(JSON.stringify(doc));
    refresh();
    el('status').textContent = doc.name + ' 작업을 열었습니다.';
  } catch (error) {
    if (request === openRequest) el('status').textContent = '열기 실패 · ' + error.message;
  }
};
el('save').onclick = () => downloadBlob(jsonBlob(doc), doc.id + '.skeleton.json');
const showExportedSheet=bindSheetPreview(document.querySelector('#sheet-result'));
el('export').onclick = async () => {
  const button = el('export');
  button.disabled = true;
  const exporter = createRenderClient({atlasTimeoutMs:120000});
  try {
    el('status').textContent = '게임용 스프라이트 시트를 만드는 중…';
    const result = await buildSkeletonReadyPackage(doc, exporter.atlasPng,{includePreview:true});
    downloadBlob(result.blob, result.filename);
    showExportedSheet(result.preview,result.filename);
    el('status').textContent = result.filename + ' · ' + result.frames + '프레임 내보내기 완료';
  } catch (error) {
    el('status').textContent = '내보내기 실패 · ' + error.message;
  } finally {
    exporter.dispose();
    button.disabled = false;
  }
};
window.addEventListener('pagehide', event => { stop(); event.persisted ? renderer.cancel() : renderer.dispose(); });
window.addEventListener('pageshow', event => { if (event.persisted) paint(); });
try { autosave.restore(text => { openDocument(text); refresh(); }); }
catch (error) { el('status').textContent = '저장된 뼈대 작업 복원 실패 · ' + error.message; }
refresh();
