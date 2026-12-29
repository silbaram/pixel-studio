// The work files of the comparison page. The lists offer the new drawings of the strands and the
// orbits, and the complete effect with the new pulse. The others are in none, and opening one of
// these files in the editor is the way to try one. There is none of the picture without the layer:
// the page draws it from the complete effect with the calls of the layer passed over, and no file
// holds that.
import {saveDocument} from '../review-file.js';
import {smokeReview} from '../impact-smoke/review.js';
import {effects,magicCue} from './drawings.js';

const reviews=Object.fromEntries(Object.entries(effects).map(([name,{noun}])=>[name,smokeReview(effects,magicCue,()=>{throw Error('No file of layers');},noun)]));
export const magicDocument=(name,...rest)=>reviews[name].document(name,...rest);
export const magicFile=(name,...rest)=>reviews[name].file(name,...rest);
export const saveMagic=(...which)=>saveDocument(magicDocument(...which),magicFile(...which));
