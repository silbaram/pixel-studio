import {createParticleLabProject, particleDepthLayers, serializeParticleLabDocument} from '../../src/effects/particle-lab.js';
import {particleCutter} from '../../src/effects/particle-room.js';
import {buildReadyPackage} from './ready-package.js';

export async function buildParticleReadyPackage(input, renderAtlas, {stageSourceId,sheet,includePreview} = {}) {
  const document = stageSourceId === undefined ? input : {...input, stageSourceId};
  const project = createParticleLabProject(document);
  return buildReadyPackage(sheet ? {...project, sheet} : project, {
    sourceFile:'effect.particles.json', sourceText:serializeParticleLabDocument(project.particleLab),
    reopenHint:"다시 편집하려면 파티클 작업실에 ZIP을 그대로 끌어놓거나 '열기'에서 ZIP을 선택하세요.",
    workspace:'파티클 작업실', includePreview, cutAt:particleCutter(project.particleLab), document:project.particleLab,
    depthLayers:document.splitDepth ? particleDepthLayers(document) : null
  }, renderAtlas);
}
