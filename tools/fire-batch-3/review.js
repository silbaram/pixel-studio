// The work files of the comparison page: both sides as they are drawn here. The confirmed
// ones are in the editor's list as well, and what is not can only be opened from here.
import {saveDocument} from '../review-file.js';
import {smokeReview} from '../impact-smoke/review.js';
import {effects,fireCue,layersDocument,pairDocument} from './drawings.js';

const review=smokeReview(effects,fireCue,layersDocument,'불');
export function fireDocument(name,kind,seed,form){
  if(kind==='pair')return pairDocument(name,seed,form);
  const made=review.document(name,kind,seed,form),{base,name:label}=effects[name];
  return base&&kind==='whole'&&form==='original'?{...made,name:label+' 전체 · '+base}:made;
}
// What is beside the fire is part of the name wherever it is in the file, so no two of
// these files are called the same and none of them the original that is not.
export function fireFile(name,kind,seed,form){
  const {edition,beside,base}=effects[name],others=beside?.map(o=>o.edition).join('-with-'),end='-seed'+seed+'.guided.json';
  if(kind==='pair')return edition+'-with-'+others+'-'+form+'-layers'+end;
  if(!base||kind!=='whole')return review.file(name,kind,seed,form);
  return (form==='original'?'original-with-'+others:edition+'-with-'+others+'-candidate')+'-whole'+end;
}
export const saveFire=(...which)=>saveDocument(fireDocument(...which),fireFile(...which));
