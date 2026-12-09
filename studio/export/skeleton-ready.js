import {createSkeletonProject} from '../../src/core/skeleton.js';
import {buildReadyPackage} from './ready-package.js';

export function buildSkeletonReadyPackage(input, renderAtlas, {stageSourceId = input.stageSourceId} = {}) {
  const doc = stageSourceId === undefined ? input : {...input,stageSourceId};
  return buildReadyPackage(createSkeletonProject(doc), {
    sourceFile:'effect.skeleton.json', sourceText:JSON.stringify(doc, null, 2),
    workspace:'뼈대 편집기', document:doc
  }, renderAtlas);
}
