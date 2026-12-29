import {createDefaultCue,validateGuidedDocument} from '../../src/core/guided-authoring.js';
import {getMaterial} from '../../src/effects/material-parts/catalog.js';
import {partEffectId} from '../../src/effects/material-parts/stage.js';
import {applyStage,createEasyDocument,followFireball} from '../easy/easy-model.js';

// A 16-layer skill keeps the editable project's normal layer budget.
export function fireExample(){
  const doc=createEasyDocument();
  doc.id='fire-enhanced';
  doc.name='파이어볼과 대폭발';
  doc.cues=[];
  function add(key,phase,delay=0){
    const flight=phase==='travel';
    const p=getMaterial((flight?'fire/fireball#':'explosions/big-explosion#')+key);
    const cue=createDefaultCue(partEffectId(p),key);
    applyStage(cue,phase,doc);
    followFireball(cue,doc);
    // Restore the native lead-in removed by active timing. The offset is
    // relative to a confirmed hit, never relative to the start of flight.
    cue.delay=(p.first+delay)/p.fps;
    cue.options.repeat=flight;
    // The contact point can be 55 pixels from the edge of the practice
    // field. Keep a common scale for the wave and the ascending plume.
    if(!flight)cue.placement.scale=.4;
    doc.cues.push(cue);
  }
  for(const key of ['smoke','tail','body','corona','core','glow'])add(key,'travel');
  add('column','residual');
  add('plume','residual',2);
  add('fire','impact',2);
  add('wave','impact',1);
  add('dome','impact');
  add('rocks','impact');
  add('flare','impact');
  add('shell','impact',2);
  add('flashes','impact');
  add('lights','impact');
  validateGuidedDocument(doc);
  return doc;
}
