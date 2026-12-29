// A row of changes applied to an assembly. The examples are written this way, and the page keeps its own changes as whole documents.
import {addModule,swapModule,validateAssembly} from './document.js';

export function applySteps(document,steps){
  let d=structuredClone(document);
  for(const {slot,module,add,off,material,tint,knobs} of steps){
    if(add){d=addModule(d,add).document;continue;}
    if(module)d=swapModule(d,slot,module);
    const s=d.slots.find(s=>s.id===slot);if(!s)throw Error('모르는 자리입니다. '+slot);
    if(off)s.off=true;
    if(material)s.material=material;
    if(tint)s.tint=tint;
    if(knobs)s.knobs={...s.knobs,...knobs};
  }
  return validateAssembly(d);
}
