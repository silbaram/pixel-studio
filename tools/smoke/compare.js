import {createGuidedCue,createCatalogCueProject} from '../../src/core/guided-authoring.js';
import {materialSource,materialById} from '../../src/effects/stage-materials.js';
import {previous} from './previous.js';

// Read the live renderer and settings from the editor. Keep the earlier
// drawings local to this tool, with the same placement and random sequence.
export function materialPair(cue,seed=5){
  const {material}=materialById(cue.effect);
  const pixel=createCatalogCueProject(cue,seed);
  const original=structuredClone(pixel);
  original.source=materialSource(previous[material]);
  return {original,pixel};
}

// One fixed camera per material, including both drawings and all frames.
// The wider fog bank needs more room than the default smoke.
export const crop={x:63,y:20,width:120,height:100};
const cameras={
  body:[94,68,68,56],trail:[29,48,116,96],glow:[64,32,128,128],
  shards:[56,44,144,144],wave:[48,16,160,160],ring:[32,12,256,168],
  beam:[18,2,220,180],smoke:[38,6,166,128]
};
export function cameraFor(cue){
  const role=materialById(cue.effect).material;
  if(role==='smoke'&&cue.options.style==='뭉게연기')return crop;
  const [x,y,width,height]=cameras[role];
  return {x,y,width,height};
}
export const smokePair=()=>materialPair(createGuidedCue('part-smoke'));
