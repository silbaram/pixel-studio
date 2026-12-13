import {frameFormat} from '../../src/core/frame-source.js';
import {studioOptions,studioProject,patchStudioOptions} from '../../src/core/studio-source.js';

export function frameNode(document,cue){
 const {values,options}=frameFormat.describe(document);
 const value={id:cue.id,enabled:cue.enabled,options:values};
 const materialize=draft=>frameFormat.patchOptions(document,draft.options);
 return {value,options,materialize,build:draft=>frameFormat.project(materialize(draft))};
}

export function studioNode(document,cue){
 const value={id:cue.id,enabled:cue.enabled,options:studioProject(document).params};
 const materialize=draft=>patchStudioOptions(document,draft.options);
 return {value,options:studioOptions(document),materialize,build:draft=>studioProject(materialize(draft))};
}
