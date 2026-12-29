// The work files of the page with three versions of the plasma's arcs. Those of the first
// drawing are the files its own page gives.
import {saveDocument} from '../review-file.js';
import {boltDocument as earlierDocument,boltFile as earlierFile} from '../bolt-batch-2/review.js';
import {smokeReview} from '../impact-smoke/review.js';
import {boltCue,effects,layersDocument} from './drawings.js';

const own=smokeReview(effects,boltCue,layersDocument,'방전');
export const boltDocument=(name,kind,seed,form)=>form==='first'?earlierDocument(name,kind,seed,'candidate'):own.document(name,kind,seed,form);
export const boltFile=(name,kind,seed,form)=>form==='first'?earlierFile(name,kind,seed,'candidate'):own.file(name,kind,seed,form);
export const saveBolt=(...which)=>saveDocument(boltDocument(...which),boltFile(...which));
