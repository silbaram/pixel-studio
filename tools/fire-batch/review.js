// The work files of the comparison page: both sides as they are drawn here. The confirmed
// ones are in the editor's list as well, and what is not can only be opened from here.
import {saveDocument} from '../review-file.js';
import {smokeReview} from '../impact-smoke/review.js';
import {effects,fireCue,layersDocument,pairDocument} from './drawings.js';

const review=smokeReview(effects,fireCue,layersDocument,'불');
export const fireDocument=(name,kind,seed,form)=>kind==='pair'?pairDocument(name,seed,form):review.document(name,kind,seed,form);
export const fireFile=(name,kind,seed,form)=>kind==='pair'?effects[name].whole.candidate+'-'+form+'-layers-seed'+seed+'.guided.json':review.file(name,kind,seed,form);
export const saveFire=(...which)=>saveDocument(fireDocument(...which),fireFile(...which));
