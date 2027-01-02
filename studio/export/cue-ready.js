import {GUIDED_SCHEMA, createCatalogCueProject, serializeGuidedDocument} from '../../src/core/guided-authoring.js';
import {stageSource, stageFormat, stageProject} from '../../src/core/stage-sources.js';
import {atlasLayout, frameSchedule} from '../../src/core/export.js';
import {layoutReport} from '../../src/core/sheet-size.js';
import {enlarge, fitsSheet, keptFrames, keyMoments, largestScale, needsAnswer, percent, scaledCue, validSheetScale} from '../../src/core/sheet-fit.js';
import {sourceCutter} from '../../src/core/stage-room.js';
import {loneCue} from '../../src/core/layer-links.js';
import {buildReadyPackage} from './ready-package.js';
import {buildParticleReadyPackage} from './particle-ready.js';
import {buildSkeletonReadyPackage} from './skeleton-ready.js';

// Retain the authored canvas and duration. Try packing every frame before
// reducing the sampling rate of a catalog effect's standalone game sheet.
export function catalogSheetSettings(project) {
  for (let fps = project.fps; fps >= 1; fps--) {
    const count = frameSchedule({...project, fps}).length;
    const layout = atlasLayout(project, count);
    if (!layout.limitError) return {columns:layout.columns, fps};
  }
  throw Error('이 효과를 한 장의 시트로 내보내려면 구간의 재생 시간을 줄여 주세요.');
}

const sheetOf = stage => stage.sheet ? {sheet:stage.sheet} : {};

// An assembly keeps its 30 frames a second, and so does a separate material that has room for every seed. How many of them the area holds
// is known before anything is drawn.
function assemblyLayout(project) {
  const requestedFrames = frameSchedule(project).length;
  let frameCount = requestedFrames, layout = atlasLayout(project, frameCount);
  while (layout.limitError && frameCount > 1) layout = atlasLayout(project, --frameCount);
  if (layout.limitError) throw Error(layout.limitError);
  return {layout, frameCount, requestedFrames, whole:frameCount === requestedFrames && fitsSheet(layout, project.sheet)};
}
const assemblyProject = (stage, cue, scale) => {
  const drawn = scale < 1 ? scaledCue(cue, scale) : cue;
  return drawn && {...createCatalogCueProject(drawn, cue.group?.seed??stage.seed, stage), ...sheetOf(stage)};
};

/**
 * What the ZIP of one such layer would hold: {width, height, compatible, frameCount, requestedFrames, fps, whole}. `whole` says that
 * nothing is left out and that it has the size the work asks for. If not, `scaled` is the largest scale at which it would, with its size.
 */
export function planCueSheet(stage, cue, scale = 1) {
  const project = assemblyProject(stage, cue, scale);
  if (!project) throw Error('이 배율로는 효과가 너무 작아집니다.');
  const {layout, frameCount, requestedFrames, whole} = assemblyLayout(project);
  const report = {...layoutReport(layout, frameCount), frameCount, requestedFrames, fps:project.fps, durationMs:project.duration*1000, whole};
  if (!whole) report.scaled = largestScale(step => {
    const small = assemblyProject(stage, cue, scale*step);
    if (!small) return null;
    const next = atlasLayout(small, requestedFrames);
    return {...next, fits:fitsSheet(next, small.sheet)};
  });
  return report;
}

// `onLayout` gets the plan before anything is drawn and may throw to stop there. `sheetScale` draws the layer smaller for this sheet
// alone: the work inside the package keeps its size.
export async function buildCueReadyPackage(stage, cueId, renderAtlas, {includePreview, onLayout, sheetScale = 1} = {}) {
  const cue = stage.cues.find(item => item.id === cueId);
  if (!cue) throw Error('선택한 구간 효과를 찾을 수 없습니다.');
  const source = stageSource(stage, cue.effect);
  if (source && ['particle','skeleton'].includes(stageFormat(source.document).kind)) {
    const build = stageFormat(source.document).kind === 'skeleton' ? buildSkeletonReadyPackage : buildParticleReadyPackage;
    return build(source.document, renderAtlas, {stageSourceId:source.id,sheet:stage.sheet,includePreview});
  }
  const sheet = sheetOf(stage);
  const document = {schema:GUIDED_SCHEMA, id:stage.id, name:stage.name, seed:stage.seed, ...(stage.scene?{scene:stage.scene}:{}), ...sheet, cues:[loneCue(cue)]};
  if(stage.viewElevation!==undefined)document.viewElevation=stage.viewElevation;
  if (source) {
    document.schema=stage.schema;
    document.sources=[source];
  }
  const packed = {filename:`cue-${stage.id}.${cue.id}.zip`, sourceFile:'effect.guided.json', sourceText:serializeGuidedDocument(document), workspace:'구간 편집기', document, includePreview};
  if (!source && needsAnswer(cue)) return assemblyPackage(stage, cue, validSheetScale(sheetScale), packed, renderAtlas, onLayout);
  if (sheetScale !== 1) throw Error('재료와 모듈로 조립한 효과만 시트에 맞춰 줄여 저장할 수 있습니다.');
  const project = {...(source ? stageProject(source) : createCatalogCueProject(cue, cue.group?.seed??stage.seed,stage)), ...sheet};
  const {columns, fps} = catalogSheetSettings(project);
  if (onLayout) {
    const requestedFrames = frameSchedule(project).length, frameCount = frameSchedule({...project, fps}).length;
    await onLayout({...layoutReport(atlasLayout(project, frameCount, {columns}), frameCount), frameCount, requestedFrames});
  }
  const result = await buildReadyPackage({...project, fps}, {...packed, columns, cutAt:source && sourceCutter(source.document)}, renderAtlas);
  return {...result, fps, sourceFps:project.fps};
}

async function assemblyPackage(stage, cue, sheetScale, packed, renderAtlas, onLayout) {
  const plan = planCueSheet(stage, cue, sheetScale), {frameCount, requestedFrames, fps} = plan;
  await onLayout?.(plan);
  const project = assemblyProject(stage, cue, sheetScale), notes = [];
  if (sheetScale < 1) {
    project.provenance.sheetScale = sheetScale;
    notes.push(`시트의 그림은 작업의 ${percent(sheetScale)} 크기입니다. 원래 크기로 보이려면 ${enlarge(sheetScale)}배로 그리세요. effect.guided.json은 원래 크기 그대로입니다.`);
  }
  if (frameCount < requestedFrames) {
    const {firm, soft} = keyMoments(cue, project.seed, requestedFrames), keep = keptFrames(requestedFrames, frameCount, firm, soft);
    if (!keep) throw Error('이 효과를 한 장의 시트로 내보내려면 구간의 재생 시간을 줄여 주세요.');
    project.sheetFrames = {of:requestedFrames, keep};
    notes.push(`${requestedFrames}장 가운데 ${frameCount}장이 들어 있습니다. 빠진 시각은 atlas.json의 omittedAtMs에 있고, 그동안 앞 장이 더 오래 보입니다.`);
  }
  const {columns} = atlasLayout(project, frameCount);
  const result = await buildReadyPackage(project, {...packed, columns, notes}, renderAtlas);
  return {...result, fps, sourceFps:fps, requestedFrames, sheetScale};
}
