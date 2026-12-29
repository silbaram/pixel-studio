// The work files of the comparison page. Of these drawings the lists offer that of the frozen body
// and that of the shattered block. The others are not confirmed, and opening one of these files in
// the editor is the way to try one.
import {saveDocument} from '../review-file.js';
import {smokeReview} from '../impact-smoke/review.js';
import {effects,iceCue,layersDocument,pairDocument} from './drawings.js';

const reviews=Object.fromEntries(Object.entries(effects).map(([name,{noun}])=>[name,smokeReview(effects,iceCue,layersDocument,noun)]));
export function iceDocument(name,kind,seed,form){
  return kind==='pair'?pairDocument(name,seed,form):reviews[name].document(name,kind,seed,form);
}
export function iceFile(name,kind,seed,form){
  return kind==='pair'?effects[name].edition+'-with-creeping-frost-'+form+'-layers-seed'+seed+'.guided.json':reviews[name].file(name,kind,seed,form);
}
export const saveIce=(...which)=>saveDocument(iceDocument(...which),iceFile(...which));
