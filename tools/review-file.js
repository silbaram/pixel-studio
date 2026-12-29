// A work file with one layer that already names a second drawing under review.
// No list in the editor offers these drawings, so this file is the way to try
// one: open it, compare, save, export, or go back to a confirmed version.
import {serializeGuidedDocument} from '../src/core/guided-authoring.js';
import {createLayerDocument} from '../studio/easy/layer-model.js';

export function reviewDocument(cue,name){
  const {reason,...layer}=structuredClone(cue),seed=cue.options.seed;
  return {...createLayerDocument(),name,...(seed===undefined?{}:{seed}),
    cues:[{...layer,phase:'impact',trigger:'contact',attachment:'snapshot'}]};
}
export function saveDocument(work,file){
  const text=serializeGuidedDocument(work),link=document.createElement('a');
  link.href=URL.createObjectURL(new Blob([text],{type:'application/json'}));
  link.download=file;
  link.click();
  setTimeout(()=>URL.revokeObjectURL(link.href),1000);
}
export const saveReview=(cue,name,file,seed=cue.options.seed)=>saveDocument({...reviewDocument(cue,name),seed},file);
