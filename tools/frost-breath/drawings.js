// The frost breath for the comparison page, the measurements and the tests: the
// complete effect, each layer the new version changes on its own, and the
// complete effect with only one of its two changes. The first two go through
// the editor's own cue, so what is compared here is what a saved document draws.
import {createCatalogCueProject,createGuidedCue} from '../../src/core/guided-authoring.js';
import {compileProject,renderProject} from '../../src/core/runtime.js';
import {clamp,tileFbm} from '../../upstream/src/core/index.js';
import {composite} from '../../upstream/src/core/fx.js';
import {createBundlePlayer,newBundle} from '../../src/effects/material-parts/bundle.js';
import {getMaterial} from '../../src/effects/material-parts/catalog.js';
import {createFrostStrands} from '../../src/effects/material-parts/frost-strands.js';
import {partRenderBounds} from '../../src/effects/material-parts/render-bounds.js';

export const source='ice/frost-breath',edition='clear-strands',length=36;
export const kinds={whole:'pixelfx-ice-frost-breath',strands:'extracted-frost-breath-pixels',glow:'extracted-frost-breath-glow',beam:'extracted-frost-breath-rays'};
export const layers={strands:'pixels',glow:'glow',beam:'rays'},parts=['pixels','glow','puff','rays','line','solid'];
// The seed and the frames of the diagnosis first.
export const seeds=[11,3,5,9,17,53,79,1234],shown=[0,4,9,15,22,27,32,35];

export function breathCue(kind,seed,version){
  const cue=createGuidedCue(kinds[kind]);
  cue.duration=length/30;
  cue.options.seed=seed;
  if(kind!=='whole')cue.options.timing='original';
  if(version)cue.options.edition=version;
  return cue;
}
// `x` and `y` are the mouth of the breath in this drawing.
export function breathDrawing(kind,seed,version){
  const project=createCatalogCueProject(breathCue(kind,seed,version),1),compiled=compileProject(project);
  const [x,y]=kind==='whole'?[project.width/2,project.height/2]:partRenderBounds(getMaterial(source+'#'+layers[kind])).origin;
  return {project,x,y,read:n=>renderProject(project,n/project.fps,{compiled,planesOnly:true}).frame};
}
// The original, only its light changed, only its colour changed, and both.
export const causes={none:[],light:['glow','rays'],colour:['pixels'],both:['pixels','glow','rays']};
export function breathCause(cause,seed){
  const player=createBundlePlayer({...newBundle(),timing:'original',options:{seed},
    layers:parts.map(key=>({id:source+'#'+key,delay:0,hidden:false,...(causes[cause].includes(key)?{edition}:{})}))});
  const {ox,oy}=player.render(0);
  return {x:-ox,y:-oy,read:player.render};
}

export const backs={dark:'#101721',bright:'#dde2eb'};
const rgb=text=>[1,3,5].map(i=>parseInt(text.slice(i,i+2),16));
export const packed=text=>{const [r,g,b]=rgb(text);return (0xff000000|b<<16|g<<8|r)>>>0;};
// The picture on a background as the page shows it.
export function picture(f,back,light=1){
  const out=new Uint8ClampedArray(f.w*f.h*4);
  composite(f,out,packed(backs[back]),light);
  return out;
}

const {density}=createFrostStrands(tileFbm,clamp);
// Where the gust has a strand next to a gap, read from the original's density of
// the air and so the same places for every version. In each column a strand is
// two cells or more above .3 and a gap two or more below .08.
export function strands(seed,n,spread=.21){
  const found=[];
  for(let x=14;x<150;x++){
    const runs=[];
    for(let y=-46;y<46;y++){
      const d=density(x+.5,y+.5,n/30,{seed,spread}),kind=d>.3?2:d<.08?0:1,last=runs.at(-1);
      if(last?.kind===kind)last.to=y+1;
      else runs.push({kind,from:y,to:y+1});
    }
    runs.forEach(({kind,from,to},i)=>{
      if(kind!==2||to-from<2)return;
      for(const step of [-1,1]){
        let k=i+step;
        while(runs[k]?.kind===1)k+=step;
        const gap=runs[k];
        if(!gap||gap.kind||gap.to-gap.from<2)continue;
        // The four cells on each side of that edge.
        found.push(step<0?{x,strand:[from,Math.min(to,from+4)],gap:[Math.max(gap.from,gap.to-4),gap.to]}:
          {x,strand:[Math.max(from,to-4),to],gap:[gap.from,Math.min(gap.to,gap.from+4)]});
      }
    });
  }
  return found;
}
// How far strand and gap are apart on a background, 0–255 in the channel that
// differs most, the share of places below 24, and the share of the strands'
// cells that are nearly white.
export function clarity({x:ox,y:oy},f,back,light,places){
  const picked=picture(f,back,light),mean=(x,[from,to])=>{
    const sum=[0,0,0];
    for(let y=from;y<to;y++)for(let s=0;s<3;s++)sum[s]+=picked[((y+oy)*f.w+x+ox)*4+s]/(to-from);
    return sum;
  };
  let sum=0,lost=0,white=0,cells=0;
  for(const {x,strand,gap} of places){
    const a=mean(x,strand),b=mean(x,gap),apart=Math.max(...a.map((v,s)=>Math.abs(v-b[s])));
    sum+=apart;
    lost+=apart<24;
    for(let y=strand[0];y<strand[1];y++){
      const i=((y+oy)*f.w+x+ox)*4;
      white+=Math.min(picked[i],picked[i+1],picked[i+2])>=245;
      cells++;
    }
  }
  const count=places.length||1;
  return {apart:sum/count,lost:lost/count*100,white:white/(cells||1)*100};
}
// All light of the effect on the dark background: how much brighter than the
// empty background the picture is, summed up in thousands.
export function shine(f){
  const picked=picture(f,'dark'),[r,g,b]=rgb(backs.dark),ground=.299*r+.587*g+.114*b;
  let sum=0;
  for(let i=0;i<picked.length;i+=4)sum+=.299*picked[i]+.587*picked[i+1]+.114*picked[i+2]-ground;
  return sum/1000;
}
