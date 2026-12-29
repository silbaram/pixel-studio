// The work files of the comparison page. The lists offer the new drawings of the leaf storm and of
// the blizzard. The others are in none, and opening one of these files in the editor is the way to
// try one. There is none of the picture without the layer: the page shows the complete effect
// without the cells of it, and no file can hold that.
import {saveDocument} from '../review-file.js';
import {smokeReview} from '../impact-smoke/review.js';
import {effects,layersDocument,windCue} from './drawings.js';

const reviews=Object.fromEntries(Object.entries(effects).map(([name,{noun}])=>[name,smokeReview(effects,windCue,layersDocument,noun)]));
export const windDocument=(name,kind,seed,form)=>reviews[name].document(name,kind,seed,form);
// The layer of a page with two versions is the one of the page before it. It is called by its name there as well, and says where it is from.
export const windFile=(name,kind,seed,form)=>(effects[name].together&&kind==='smoke'?'beside-'+effects[name].together+'-':'')+reviews[name].file(name,kind,seed,form);
export const saveWind=(name,kind,seed,form)=>saveDocument(windDocument(name,kind,seed,form),windFile(name,kind,seed,form));
