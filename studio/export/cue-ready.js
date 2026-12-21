import {GUIDED_SCHEMA, createCatalogCueProject, serializeGuidedDocument} from '../../src/core/guided-authoring.js';
import {stageSource, stageFormat, stageProject} from '../../src/core/stage-sources.js';
import {atlasLayout, frameSchedule} from '../../src/core/export.js';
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

export async function buildCueReadyPackage(stage, cueId, renderAtlas, {includePreview} = {}) {
  const cue = stage.cues.find(item => item.id === cueId);
  if (!cue) throw Error('선택한 구간 효과를 찾을 수 없습니다.');
  const source = stageSource(stage, cue.effect);
  if (source && ['particle','skeleton'].includes(stageFormat(source.document).kind)) {
    const build = stageFormat(source.document).kind === 'skeleton' ? buildSkeletonReadyPackage : buildParticleReadyPackage;
    return build(source.document, renderAtlas, {stageSourceId:source.id,includePreview});
  }
  const document = {schema:GUIDED_SCHEMA, id:stage.id, name:stage.name, seed:stage.seed, ...(stage.scene?{scene:stage.scene}:{}), cues:[cue]};
  if (source) {
    document.schema=stage.schema;
    document.sources=[source];
  }
  const project = source ? stageProject(source) : createCatalogCueProject(cue, cue.group?.seed??stage.seed);
  const {columns, fps} = catalogSheetSettings(project);
  const result = await buildReadyPackage({...project, fps}, {
    filename:`cue-${stage.id}.${cue.id}.zip`,
    sourceFile:'effect.guided.json', sourceText:serializeGuidedDocument(document),
    workspace:'구간 편집기', document, columns, includePreview
  }, renderAtlas);
  return {...result, fps, sourceFps:project.fps};
}
