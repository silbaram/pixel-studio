// The arcs of a plasma explosion three times beside each other: the original, the first
// drawing of the second bundle, and one more in which they do not run into each other. That
// one is confirmed and in the lists. The first drawing is not and stays for comparison.
import {boltBundle as earlierBundle,boltDrawing as earlierDrawing,effects as earlier} from '../bolt-batch-2/drawings.js';
import {smokeDrawings} from '../impact-smoke/drawings.js';
export {area,backs,edges,picture,packed,reach,round} from '../impact-smoke/drawings.js';
export {kept,lightOf,shine,strayed} from '../bolt-batch-2/drawings.js';

export const forms=['original','first','candidate'];
export const called={original:'원본',first:'첫 검토판',candidate:'선택판'};
const was=earlier.plasma;
// The scenes the review names come first. They are neither the best nor the worst of the new one.
export const effects={plasma:{...was,confirmed:true,edition:'parted-plasma',title:'서로 갈라져 뻗는 방전',seeds:[35,4,7,12,1322,99,17,53],first:4,shown:[0,1,2,3,4,6,8,10,14,18,20,22],earlier:{edition:was.edition,title:was.title}}};
const own=smokeDrawings(effects,()=>0);
export const {layerId,cue:boltCue,layersDocument}=own;
export const boltDrawing=(name,kind,seed,form='original')=>form==='first'?earlierDrawing(name,kind,seed,'candidate'):own.drawing(name,kind,seed,form);
export const boltBundle=(name,seed,form='original')=>form==='first'?earlierBundle(name,seed,'candidate'):own.bundle(name,seed,form);
// The name under which the checks of all these pages look for it.
export {boltDrawing as impactDrawing};

// How many cells each closed ring of a drawing holds inside of it. A gap of less than six is
// one between two cells of a line and no ring.
export function rings({w,h,color}){
  const seen=new Uint8Array(w*h),found=[];
  for(let i=0;i<w*h;i++){
    const stack=[];
    let cells=0,open=false;
    const visit=(x,y)=>{
      const k=y*w+x;
      if(x<0||y<0||x>=w||y>=h||seen[k]||color[k]>>>24>=40)return;
      seen[k]=1;
      stack.push(k);
    };
    visit(i%w,Math.floor(i/w));
    while(stack.length){
      const j=stack.pop(),x=j%w,y=(j-x)/w;
      cells++;
      open||=!x||!y||x===w-1||y===h-1;
      visit(x-1,y);visit(x+1,y);visit(x,y-1);visit(x,y+1);
    }
    if(!open&&cells>=6)found.push(cells);
  }
  return found.sort((a,b)=>b-a);
}
