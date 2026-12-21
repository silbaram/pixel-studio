import {FRAME_SCHEMA,packFrame} from '../../src/core/frame-source.js';
import {createDefaultGuidedDocument,serializeGuidedDocument} from '../../src/core/guided-authoring.js';
import {addStageSource} from '../../src/core/stage-sources.js';
import {candidate,contact,width,height,x0,y0,fps} from './bolt.js';

// Use a standard area skill, not a new editor type. Splitting on the contact
// event keeps the first strike on the gameplay clock even if the delay changes.
export function preset(seed,retro=false){
  const doc=createDefaultGuidedDocument();
  const style=retro?'B':'A';
  Object.assign(doc,{seed,id:'study-strike-'+style.toLowerCase(),name:'연구용 낙뢰 '+style,
    scene:{type:'area',duration:contact/fps},cues:[]});
  for(const [phase,start,end,name] of [['travel',0,contact,'전조'],['impact',contact,72,'방전과 냉각']]){
    const frames=[];
    for(let n=start;n<end;n++)frames.push(packFrame(candidate(seed,n,{retro})));
    const duration=frames.length/fps;
    const source=addStageSource(doc,{
      schema:FRAME_SCHEMA,width,height,seed,fps,duration,frames,loop:false,opacity:1,light:1,
      id:'strike-'+phase,name:'낙뢰 '+style+' · '+name
    });
    const hit=phase==='impact';
    doc.cues.push({id:'strike-'+phase,effect:source.id,phase,duration,enabled:true,delay:0,
      trigger:hit?'contact':'shot',attachment:hit?'snapshot':'follow',offsetX:0,offsetY:0,
      placement:{scale:1,rotation:0,pivotX:x0-width/2,pivotY:y0-height/2},options:{}});
  }
  return serializeGuidedDocument(doc);
}
