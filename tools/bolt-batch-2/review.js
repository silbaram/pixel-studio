// The work files of the comparison page. Of these drawings the lists offer that of the
// thunderclap alone. The others are under review, and opening one of these files in the editor
// is the way to try one.
import {saveDocument} from '../review-file.js';
import {smokeReview} from '../impact-smoke/review.js';
import {boltCue,effects,layersDocument,pairDocument} from './drawings.js';

const review=smokeReview(effects,boltCue,layersDocument,'전류'),alone=name=>name.split('-')[0];
export function boltDocument(name,kind,seed,form){
  if(kind==='pair')return pairDocument(name,seed,form);
  // The layer on its own is the same file whatever is beside it on the page.
  if(kind!=='whole')return review.document(alone(name),kind,seed,form);
  const {base='원본',name:label,title,confirmed}=effects[name];
  return {...review.document(name,kind,seed,form),name:label+' 전체 · '+(form==='original'?base:confirmed?title:'검토 중인 ‘'+title+'’')};
}
// What is beside the current is part of the name, so no two of these files are called the
// same and none of them the original that is not.
export function boltFile(name,kind,seed,form){
  const {edition,beside,layer}=effects[name],others=beside?.map(o=>o.edition).join('-with-'),end='-seed'+seed+'.guided.json';
  if(kind==='pair')return edition+'-with-'+others+'-'+form+'-layers'+end;
  if(!beside||kind!=='whole')return review.file(alone(name),kind,seed,form);
  return (form==='original'?'original-'+layer+'-with-'+others:edition+'-with-'+others+'-candidate')+'-whole'+end;
}
export const saveBolt=(...which)=>saveDocument(boltDocument(...which),boltFile(...which));
