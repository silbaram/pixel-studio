// The work files of the comparison page. The lists offer the new drawings of the cracks. The others
// are in none, and opening one of these files in the editor is the way to try one. There is none of
// the picture without the layer: where the page shows the complete effect without the cells of it
// no file can hold that, and beside the confirmed dust hiding the layer in the editor does the
// same.
import {saveDocument} from '../review-file.js';
import {smokeReview} from '../impact-smoke/review.js';
import {earthCue,effects,layersDocument} from './drawings.js';

const reviews=Object.fromEntries(Object.entries(effects).map(([name,{noun}])=>[name,smokeReview(effects,earthCue,layersDocument,noun)]));
export function earthDocument(name,kind,seed,form){
  const {together,base,name:effect}=effects[name],made=reviews[name].document(name,kind,seed,form);
  // Layer by layer the left side holds the dust that is confirmed, and says so.
  return together&&kind==='whole'&&form==='original'?{...made,name:effect+' 전체 · '+base}:made;
}
export function earthFile(name,kind,seed,form){
  const {layer,edition,together}=effects[name],file=reviews[name].file(name,kind,seed,form);
  if(!together)return file;
  if(kind==='smoke')return 'beside-'+together+'-'+file;
  // Both sides have the confirmed dust, so neither of them is called the original.
  return (form==='original'?'original-'+layer+'-with-'+together:edition+'-with-'+together+'-candidate')+'-'+kind+'-seed'+seed+'.guided.json';
}
export const saveEarth=(...which)=>saveDocument(earthDocument(...which),earthFile(...which));
