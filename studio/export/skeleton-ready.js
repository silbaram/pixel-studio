import {createSkeletonProject} from '../../src/core/skeleton.js';
import {buildReadyPackage} from './ready-package.js';

export function buildSkeletonReadyPackage(input, renderAtlas, {stageSourceId = input.stageSourceId,sheet,includePreview} = {}) {
  const doc = stageSourceId === undefined ? input : {...input,stageSourceId};
  const project = createSkeletonProject(doc);
  return buildReadyPackage(sheet ? {...project, sheet} : project, {
    sourceFile:'effect.skeleton.json', sourceText:JSON.stringify(doc, null, 2),
    workspace:'뼈대 편집기', includePreview, document:doc
  }, renderAtlas);
}
