import {createDefaultCue,validateGuidedDocument} from '../../src/core/guided-authoring.js';
import {sceneDefaults} from '../../src/core/stage-scenes.js';
import {getMaterial} from '../../src/effects/material-parts/catalog.js';
import {partEffectId} from '../../src/effects/material-parts/stage.js';
import {applyStage,createEasyDocument} from '../easy/easy-model.js';

// Keep a common pivot and scale across layers. Ice grows to the right,
// lightning and the funnel extend above the target. The small drop gets
// enough space for its reflection even at half the practice field scale.
export const elementExamples={
  lightning:{name:'번개 · 낙뢰',source:'lightning/lightning-strike',scale:.58,
    keys:'sigil cracks scorch static leader bolt impact cooling arcs sparks embers grit dust smoke motes lights'},
  ice:{name:'얼음 · 결정과 파쇄',source:'ice/ice-spikes',scale:.58,
    keys:'pixels blade glow sparkle shape line bits-draw sim-vapour sim-streak sim-flake sim-star lights-draw'},
  water:{name:'물 · 낙하와 파문',source:'water/drip',scale:1.7,loop:true,
    keys:'puddle paint line solid ring pixels glow'},
  wind:{name:'바람 · 회오리',source:'nature/tornado',scale:.86,loop:true,
    keys:'body pixels crown solid debris glow rays line'}
};

export function elementExample(type,seed){
  if(!Object.hasOwn(elementExamples,type))throw Error('속성 예제를 확인하세요.');
  const {name,source,keys,scale,loop}=elementExamples[type];
  const doc=createEasyDocument();
  doc.id='element-'+type;
  doc.name=name;
  doc.scene=sceneDefaults(loop?'sustain':'burst');
  doc.cues=keys.split(' ').map(key=>{
    const part=getMaterial(source+'#'+key);
    const cue=createDefaultCue(partEffectId(part),key);
    applyStage(cue,loop?'travel':'impact',doc);
    // A short ring must stay silent through the next drop's fall.
    // Every layer repeats on the source period, never on its active span.
    cue.options.timing='original';
    cue.options.repeat=!!loop;
    cue.duration=part.frames/part.fps*(loop?2:1);
    if(loop)doc.scene.duration=cue.duration;
    if(seed!==undefined)cue.options.seed=seed;
    cue.placement.scale=scale;
    return cue;
  });
  return validateGuidedDocument(doc);
}
