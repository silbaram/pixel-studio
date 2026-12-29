// The work files of the comparison page. The lists offer the new drawing of the guard and the
// complete effect with the new veil. The others are in none, and opening one of these files in the
// editor is the way to try one. There is none of the picture without the layer: the editor stacks
// layers one by one, and a file of the others would not show what the page shows.
import {saveDocument} from '../review-file.js';
import {smokeReview} from '../impact-smoke/review.js';
import {effects,energyCue} from './drawings.js';

const reviews=Object.fromEntries(Object.entries(effects).map(([name,{noun}])=>[name,smokeReview(effects,energyCue,()=>{throw Error('No file of layers');},noun)]));
export const energyDocument=(name,...rest)=>reviews[name].document(name,...rest);
export const energyFile=(name,...rest)=>reviews[name].file(name,...rest);
export const saveEnergy=(...which)=>saveDocument(energyDocument(...which),energyFile(...which));
