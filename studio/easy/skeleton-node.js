import {createSkeletonProject,patchSkeletonOptions,skeletonOptionSpecs} from '../../src/core/skeleton.js';

// A rig is one graph input. Its attachment controls edit the rig, its output switch edits the cue.
export function skeletonNode(document,cue){
 const value={id:cue.id,enabled:cue.enabled,options:{
  bone:document.attachment.bone,along:document.attachment.along,frame:document.impact.frame,seed:document.seed
 }};
 const materialize=draft=>patchSkeletonOptions(document,draft.options);
 return {value,options:skeletonOptionSpecs(document),materialize,build:draft=>createSkeletonProject(materialize(draft))};
}
