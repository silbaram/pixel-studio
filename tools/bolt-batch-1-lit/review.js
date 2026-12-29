// The work files of the page with three versions. Those of the first drawing are the files
// its own page gives.
import {saveDocument} from '../review-file.js';
import {boltDocument as earlierDocument,boltFile as earlierFile,boltReview} from '../bolt-batch-1/review.js';
import {boltCue,effects,layersDocument,pairDocument} from './drawings.js';

const own=boltReview(effects,boltCue,layersDocument,pairDocument);
export function boltDocument(name,kind,seed,form){
  if(form==='first')return earlierDocument(name,kind,seed,'candidate');
  return own.document(name,kind,seed,form);
}
export const boltFile=(name,kind,seed,form)=>form==='first'?earlierFile(name,kind,seed,'candidate'):own.file(name,kind,seed,form);
export const saveBolt=(...which)=>saveDocument(boltDocument(...which),boltFile(...which));
