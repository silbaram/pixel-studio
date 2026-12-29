// The work files of the comparison page. No list offers these drawings, which are under
// review, so opening one of these files in the editor is the way to try one.
import {saveDocument} from '../review-file.js';
import {smokeReview} from '../impact-smoke/review.js';
import {effects,layersDocument,pairDocument,boltCue} from './drawings.js';

// For the table of the first drawing, and for that of the second one.
export function boltReview(effects,cue,layersDocument,pairDocument){
  const review=smokeReview(effects,cue,layersDocument,'전류');
  function document(name,kind,seed,form){
    if(kind==='pair')return pairDocument(name,seed,form);
    // The layer on its own is the same file whatever is beside it on the page.
    if(kind!=='whole')return review.document(name.split('-')[0],kind,seed,form);
    const {base='원본',name:label,title,confirmed}=effects[name];
    return {...review.document(name,kind,seed,form),name:label+' 전체 · '+(form==='original'?base:confirmed?title:'검토 중인 ‘'+title+'’')};
  }
  // What is beside the bolt is part of the name, so no two of these files are called the same
  // and none of them the original that is not.
  function file(name,kind,seed,form){
    const {edition,beside,base}=effects[name],others=beside?.map(o=>o.edition).join('-with-'),end='-seed'+seed+'.guided.json';
    if(kind==='pair')return edition+(others?'-with-'+others:'')+'-'+form+'-layers'+end;
    if(!base||kind!=='whole')return review.file(name.split('-')[0],kind,seed,form);
    return (form==='original'?'original-bolt-with-'+others:edition+'-with-'+others+'-candidate')+'-whole'+end;
  }
  return {document,file};
}
export const {document:boltDocument,file:boltFile}=boltReview(effects,boltCue,layersDocument,pairDocument);
export const saveBolt=(...which)=>saveDocument(boltDocument(...which),boltFile(...which));
