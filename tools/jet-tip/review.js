// The work files of the comparison page. No list offers these drawings, which are under
// review, so opening one of these files in the editor is the way to try one.
import {saveDocument} from '../review-file.js';
import {smokeReview} from '../impact-smoke/review.js';
import {effects,layersDocument,pairDocument,fireCue} from './drawings.js';

const review=smokeReview(effects,fireCue,layersDocument,'끝의 불');
export function fireDocument(name,kind,seed,form){
  if(kind==='pair')return pairDocument(name,seed,form);
  // The layer on its own is the same file whatever is beside it on the page.
  if(kind!=='whole')return review.document('tip',kind,seed,form);
  const {base='원본',name:label,title}=effects[name];
  return {...review.document(name,kind,seed,form),name:label+' 전체 · '+(form==='original'?base:'검토 중인 ‘'+title+'’')};
}
// What is beside the end of the jet is part of the name, so no two of these files are called
// the same and none of them the original that is not.
export function fireFile(name,kind,seed,form){
  const {edition,beside,base}=effects[name],others=beside?.map(o=>o.edition).join('-with-'),end='-seed'+seed+'.guided.json';
  if(kind==='pair')return edition+(others?'-with-'+others:'')+'-'+form+'-six-layers'+end;
  if(!base||kind!=='whole')return review.file(name,kind,seed,form);
  return (form==='original'?'original-with-'+others:edition+'-with-'+others+'-candidate')+'-whole'+end;
}
export const saveFire=(...which)=>saveDocument(fireDocument(...which),fireFile(...which));
