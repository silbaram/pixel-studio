// The work files of the page with three versions of five layers. Those of the first drawing are the
// files its own page gives, and so are the ones of the dirt explosion with the originals beside its
// confirmed dust. No list offers a first or a new one, so opening one of these files in the editor is
// the way to try it.
import {saveDocument} from '../review-file.js';
import {earthDocument,earthFile} from '../earth-batch-1/review.js';
import {magicDocument,magicFile} from '../magic-batch-1/review.js';
import {windDocument,windFile} from '../wind-batch-1/review.js';
import {smokeReview} from '../impact-smoke/review.js';
import {effects,layersDocument,secondCue} from './drawings.js';

const before={wind:[windDocument,windFile],earth:[earthDocument,earthFile],magic:[magicDocument,magicFile]};
const reviews=Object.fromEntries(Object.entries(effects).map(([name,{noun}])=>[name,smokeReview(effects,secondCue,layersDocument,noun)]));
const same=(name,form)=>form==='first'?'candidate':name==='blast'&&form==='original'?form:null;
export function secondDocument(name,kind,seed,form){
  const was=same(name,form);
  return was?before[effects[name].batch][0](name,kind,seed,was):reviews[name].document(name,kind,seed,form);
}
export function secondFile(name,kind,seed,form){
  const {batch,edition,together}=effects[name],was=same(name,form);
  if(was)return before[batch][1](name,kind,seed,was);
  const file=reviews[name].file(name,kind,seed,form);
  if(!together)return file;
  // The layer of a page with more versions is the one of the page before it, and says where it is from.
  return kind==='smoke'?'beside-'+together+'-'+file:effects[name].whole?file:edition+'-with-'+together+'-'+form+'-'+kind+'-seed'+seed+'.guided.json';
}
export const saveSecond=(...which)=>saveDocument(secondDocument(...which),secondFile(...which));
