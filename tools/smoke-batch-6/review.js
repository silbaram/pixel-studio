// The work files of the comparison page: both sides as they are drawn here. The confirmed
// ones are in the editor's list as well, and what is not can only be opened from here.
import {saveDocument} from '../review-file.js';
import {smokeReview} from '../impact-smoke/review.js';
import {effects,impactCue,layersDocument,pairDocument} from './drawings.js';

// A file is named after what it holds: cold air, haze or dust.
const review=name=>smokeReview(effects,impactCue,layersDocument,effects[name].noun);
export const impactDocument=(name,kind,seed,form)=>kind==='pair'?pairDocument(name,seed,form):review(name).document(name,kind,seed,form);
export const impactFile=(name,kind,seed,form)=>kind==='pair'?effects[name].whole.candidate+'-'+form+'-layers-seed'+seed+'.guided.json':review(name).file(name,kind,seed,form);
export const saveImpact=(...which)=>saveDocument(impactDocument(...which),impactFile(...which));
