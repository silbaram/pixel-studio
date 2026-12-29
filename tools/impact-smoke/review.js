// The work files of the comparison page: one layer, a complete effect, or for
// the thunderclap all of its layers. No list offers its drawing, which is under
// review, so opening one of these in the editor is the way to try it.
import {reviewDocument,saveDocument} from '../review-file.js';
import {effects,impactCue,layersDocument} from './drawings.js';
import {fileName,offered} from './words.js';

// For any table of effects with the cues and the layer documents made from it.
export function smokeReview(effects,cue,layersDocument,noun='연기'){
  function document(name,kind,seed,form){
    const {name:effect,title:version,kinds,whole,before:other}=effects[name],before=(kind==='whole'?whole:other)?.label??'원본';
    const title=effect+' '+(kind==='whole'?'전체':noun)+' · '+(form==='original'?before:offered(effects[name],kind)?version:'검토 중인 그림');
    if(kind==='whole'&&!kinds.whole)return {...layersDocument(name,seed,form),name:title};
    return reviewDocument(cue(name,kind,seed,form),title);
  }
  const file=(name,kind,seed,form)=>fileName(effects[name],kind,seed,form);
  const save=(name,kind,seed,form)=>saveDocument(document(name,kind,seed,form),file(name,kind,seed,form));
  return {document,file,save};
}
export const {document:impactDocument,file:impactFile,save:saveImpact}=smokeReview(effects,impactCue,layersDocument);
