// The numbers of docs/design-system/ICE-BATCH-2.md: node tools/ice-batch-2/report.mjs [effect,effect] [seed,seed] [part/parts] [weak]
// For each layer alone: its cells, how much they cover, solid white ones and the largest group of
// them, what can be told from each background, and how many cells change from frame to frame. For
// the whole effect: what can be told from the picture without the layer, with the light and without.
import {counts,effects,forms,iceDrawing,around,moved,told} from './drawings.js';

const [names,seeds='5,17,53,3,1,11',share='0/1',weak]=process.argv.slice(2),[part,parts]=share.split('/').map(Number);
const wanted=names?names.split(','):Object.keys(effects).filter(name=>!effects[name].together);
const keys=['cells','mass','white','lump','dark','bright','moved','wholeDark','wholeBright','offDark','offBright'];
for(const name of wanted){
  const {spans,parts:spanned,kept}=effects[name],[first]=spans[0],last=spans.at(-1)[1],rows={};
  for(const form of forms.slice(0,kept?1:2))for(const seed of seeds.split(',').map(Number).filter((_,i)=>i%parts===part)){
    const alone=iceDrawing(name,'smoke',seed,form),whole=around(name,seed,form),copy=f=>({w:f.w,h:f.h,color:f.color.slice(),light:f.light.slice()});
    let before=null;
    for(let n=first;n<=last;n++){
      const f=copy(alone.read(n)),{dark,bright,darkOff,brightOff}=told(whole(n)),c=counts(f);
      (rows[form]??=[]).push({seed,n,...c,moved:before?moved(f,before):null,wholeDark:dark,wholeBright:bright,offDark:darkOff,offBright:brightOff});
      before=f;
    }
  }
  if(weak==='json'){console.log(JSON.stringify({name,rows}));continue;}
  for(const [form,list] of Object.entries(rows))for(const [label,[a,b]] of [['전체',[first,last]],...Object.entries(spanned)]){
    const own=list.filter(r=>r.n>=a&&r.n<=b&&r.cells),mean=key=>{const v=own.map(r=>r[key]).filter(x=>x!==null);return (v.reduce((s,x)=>s+x,0)/v.length).toFixed(0);};
    console.log([name,form,label,'빈 장 '+list.filter(r=>r.n>=a&&r.n<=b&&!r.cells).length,...keys.map(k=>k+' '+mean(k))].join(' | '));
  }
}
