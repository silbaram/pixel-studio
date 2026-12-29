// The work files of the page with four versions. Those of the two drawings before are the
// files their own page gives.
import {saveDocument} from '../review-file.js';
import {boltReview} from '../bolt-batch-1/review.js';
import {boltDocument as earlierDocument,boltFile as earlierFile} from '../bolt-batch-1-lit/review.js';
import {boltCue,effects,layersDocument,pairDocument} from './drawings.js';

const own=boltReview(effects,boltCue,layersDocument,pairDocument),before={first:'first',second:'candidate'};
export function boltDocument(name,kind,seed,form){
  if(before[form])return earlierDocument(name,kind,seed,before[form]);
  const made=own.document(name,kind,seed,form);
  return kind==='smoke'&&form==='candidate'?{...made,name:'전기 충전 전류 · 검토 중인 ‘'+effects[name].title+'’'}:made;
}
export const boltFile=(name,kind,seed,form)=>before[form]?earlierFile(name,kind,seed,before[form]):own.file(name,kind,seed,form);
export const saveBolt=(...which)=>saveDocument(boltDocument(...which),boltFile(...which));
