// The work files of the comparison page: both sides as they are drawn here. The confirmed
// ones are in the editor's list as well, and what is not can only be opened from here.
import {smokeReview} from '../impact-smoke/review.js';
import {effects,impactCue,layersDocument} from './drawings.js';

export const {document:impactDocument,file:impactFile,save:saveImpact}=smokeReview(effects,impactCue,layersDocument);
