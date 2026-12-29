// The work files of the comparison page: a complete effect or its smoke, with the
// version chosen or as the original. The editor offers the same versions in its list.
import {smokeReview} from '../impact-smoke/review.js';
import {effects,impactCue,layersDocument} from './drawings.js';

export const {document:impactDocument,file:impactFile,save:saveImpact}=smokeReview(effects,impactCue,layersDocument);
