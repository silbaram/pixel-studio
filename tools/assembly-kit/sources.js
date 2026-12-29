// What a side of the page shows, as something that can be asked for one picture: the confirmed drawing, an assembly (or one module of
// it), or the sample of a material. All of them answer with the plane behind the figures and the plane before them, at the density the
// drawings have, which is twice that of the studio. The confirmed drawing is only ever used for the side that shows it.
import {prepare,halvesOf,wholeOf} from './kit/assemble.js';
import {CONFIRMED} from './kit/recipes.js';
import {BOARD,sampleOf} from './kit/materials.js';
import {STAGES} from './kit/stages.js';
import {SHEET,earlyText,overText} from './kit/length.js';
import {atlasFrame,atlasLayout,atlasMetadata,copyPixels} from '../../src/core/export.js';
import {frameToRGBA} from '../../src/core/runtime.js';
import {layoutReport,newSheet} from '../../src/core/sheet-size.js';

const empty=(w,h)=>({w,h,color:new Uint32Array(w*h),light:new Uint32Array(w*h)});
export {wholeOf};

/** job: {kind:'confirmed',stage,seed} | {kind:'assembly',document,only} | {kind:'material',material,seed,size,tint} */
export async function openSource(job){
  if(job.kind==='confirmed'){
    const {W,H,frames}=STAGES[job.stage],{halves}=await import(CONFIRMED[job.stage].file);
    return {W,H,frames,halves:n=>n<frames?halves(n,job.seed):{back:empty(W,H),front:empty(W,H)}};
  }
  if(job.kind==='material')return {W:BOARD.W,H:BOARD.H,frames:BOARD.frames,halves:n=>sampleOf(job.material,n,job)};
  const plan=prepare(job.document,{only:job.only??null}),{W,H}=plan.stage;
  return {W,H,frames:plan.frames,length:plan.length,halves:n=>halvesOf(plan,n)};
}

/** A picture at the density of the studio: four cells become one, in the way the registered versions are drawn there. */
export function halve(f){
  const w=f.w>>1,h=f.h>>1,o=empty(w,h);
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    let a=0,r=0,g=0,b=0,R=0,G=0,B=0;
    for(let j=0;j<2;j++)for(let i=0;i<2;i++){const k=(y*2+j)*f.w+x*2+i,c=f.color[k],l=f.light[k],v=c>>>24;a+=v;r+=v*(c&255);g+=v*(c>>>8&255);b+=v*(c>>>16&255);R+=l&255;G+=l>>>8&255;B+=l>>>16&255;}
    if(a)o.color[y*w+x]=(Math.round(a/4)<<24|Math.round(b/a)<<16|Math.round(g/a)<<8|Math.round(r/a))>>>0;
    if(R+G+B)o.light[y*w+x]=Math.round(R/4)|Math.round(G/4)<<8|Math.round(B/4)<<16;
  }
  return o;
}

/**
 * All frames on one transparent sheet at the density of the studio, with the frame list that the studio writes beside its sheets. It
 * holds every frame or is not made. What begins before F0 has no place on it: that is made only when it was `agreed` to, and written down.
 * `file` is the name under which the page gives out the assembly.
 */
export function sheetOf(source,{id,seed,pass='composite',assembly=null,file=null,agreed=false,step=()=>{}}){
  const early=source.length?.early??[],over=source.length?overText(source.length):'';
  if(over)throw Error(over+' 시트는 만들지 않았습니다.');
  if(early.length&&!agreed)throw Error(earlyText(source.length)+' 시트는 만들지 않았습니다.');
  const text=JSON.stringify(assembly??{id,seed});
  // What the packing and the frame list of the studio need to know of a work. The twice as large sheet is that of the combat moves.
  const work={id,width:source.W/2,height:source.H/2,fps:30,duration:source.frames/30,seed,source:text,params:{},sheet:newSheet(),provenance:{path:source.W>300?'src/fx/moves/trial.js':'trial'}};
  const count=source.frames,layout=atlasLayout(work,count,{pixels:SHEET.pixels,padding:SHEET.padding});if(layout.limitError)throw Error('시트가 한도를 넘어 만들지 않았습니다. '+layout.limitError);
  const {columns,padding,cellW,cellH,width,height}=layout,rgba=new Uint8ClampedArray(width*height*4),frames=[];
  for(let n=0;n<count;n++){
    const x=n%columns*cellW+padding,y=Math.floor(n/columns)*cellH+padding;
    copyPixels(frameToRGBA(halve(wholeOf(source.halves(n))),pass,null),work.width,work.height,rgba,width,x,y,padding);
    frames.push(atlasFrame(work,n,x,y,1000/30));step(n+1,count);
  }
  const metadata=atlasMetadata(work,frames,layout,pass);
  Object.assign(metadata.meta.vfx,{renderer:{name:'assembly-kit trial',license:'MIT'},sourceProject:assembly?file??id+'.assembly.json':null,assembly,...(early.length?{beforeFirstFrame:early.map(({id,from})=>({slot:id,frames:-from}))}:{})});
  return {width,height,rgba,metadata,report:layoutReport(layout,count)};
}
