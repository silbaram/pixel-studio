// The work files of the comparison page: both sides as they are drawn here. The confirmed
// ones are in the editor's list as well, and what is not can only be opened from here.
import {saveDocument} from '../review-file.js';
import {smokeReview} from '../impact-smoke/review.js';
import {effects,fireCue,layersDocument,pairDocument} from './drawings.js';

const fires=smokeReview(effects,fireCue,layersDocument,'불'),smokes=smokeReview(effects,fireCue,layersDocument,'내장 연기');
const review=name=>effects[name].builtIn?smokes:fires;
export function fireDocument(name,kind,seed,form){
  if(kind==='pair')return pairDocument(name,seed,form);
  const made=review(name).document(name,kind,seed,form),{base}=effects[name];
  return base&&kind==='whole'&&form==='original'?{...made,name:effects[name].name+' 전체 · '+base}:made;
}
export function fireFile(name,kind,seed,form){
  const {edition,smoke,base}=effects[name];
  if(kind!=='pair'&&!(base&&kind==='whole'))return review(name).file(name,kind,seed,form);
  // Its left side is no version of its own: the original fire with that smoke.
  const left=kind==='whole'&&form==='original';
  return (left?'original-with-'+smoke.edition:edition+'-with-'+smoke.edition+'-'+form)+'-'+(kind==='pair'?'layers':kind)+'-seed'+seed+'.guided.json';
}
export const saveFire=(...which)=>saveDocument(fireDocument(...which),fireFile(...which));
