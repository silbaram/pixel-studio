// The work files of the page with three versions of the splinters of the ice spikes and of the
// snow of the blizzard. Those of the first drawing are the files its own page gives. No list
// offers that one, so opening one of these files in the editor is the way to try it.
import {saveDocument} from '../review-file.js';
import {iceDocument as earlierDocument,iceFile as earlierFile} from '../ice-batch-1/review.js';
import {smokeReview} from '../impact-smoke/review.js';
import {effects,iceCue,layersDocument} from './drawings.js';

const reviews=Object.fromEntries(Object.entries(effects).map(([name,{noun}])=>[name,smokeReview(effects,iceCue,layersDocument,noun)]));
export const iceDocument=(name,kind,seed,form)=>form==='first'?earlierDocument(name,kind,seed,'candidate'):reviews[name].document(name,kind,seed,form);
export const iceFile=(name,kind,seed,form)=>form==='first'?earlierFile(name,kind,seed,'candidate'):reviews[name].file(name,kind,seed,form);
export const saveIce=(...which)=>saveDocument(iceDocument(...which),iceFile(...which));
