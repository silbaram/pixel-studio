// The work files of the comparison page. The lists offer the new drawings of the wave and of the
// stream, and the complete effect of the wave with its foam. The others are in none, and opening one
// of these files in the editor is the way to try one. There is none of the picture without the
// layer: the page shows the complete effect without the cells of it, and no file can hold that.
import {saveDocument} from '../review-file.js';
import {smokeReview} from '../impact-smoke/review.js';
import {effects,layersDocument,waterCue} from './drawings.js';

const reviews=Object.fromEntries(Object.entries(effects).map(([name,{noun}])=>[name,smokeReview(effects,waterCue,layersDocument,noun)]));
export const waterDocument=(name,kind,seed,form)=>reviews[name].document(name,kind,seed,form);
// The layer of the page for both is that of the foam. It is called by its name there as well, and says where it is from.
export const waterFile=(name,kind,seed,form)=>(effects[name].together&&kind==='smoke'?'beside-'+effects[name].together+'-':'')+reviews[name].file(name,kind,seed,form);
export const saveWater=(name,kind,seed,form)=>saveDocument(waterDocument(name,kind,seed,form),waterFile(name,kind,seed,form));
