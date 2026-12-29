// The cannon shot and the dirt explosion for the comparison pages, the
// measurements and the tests: a layer on its own and the complete effect. All go
// through the editor's own cue, so this is what a saved document draws.
import {createCatalogCueProject,createGuidedCue} from '../../src/core/guided-authoring.js';
import {compileProject,renderProject} from '../../src/core/runtime.js';
import {composite} from '../../upstream/src/core/fx.js';
import {getMaterial} from '../../src/effects/material-parts/catalog.js';
import {marginFor,setMargin} from '../../src/effects/material-parts/margin.js';
import {partRenderBounds} from '../../src/effects/material-parts/render-bounds.js';

// `margin` is the original drawing in a taller frame, so what the room gives
// back can be told apart from what the new drawing changes.
// `frame` is the edge of the original output of the smoke, from its origin.
// Seeds and frames of the diagnosis first.
export const effects={
  shot:{
    source:'projectiles/cannonball',edition:'rolling-gunsmoke',title:'말리는 포연',length:114,forms:['original','margin','candidate'],
    kinds:{cloud:'extracted-cannonball-cloud',ball:'extracted-cannonball-solid',whole:'pixelfx-projectiles-cannonball'},
    layers:{cloud:'cloud',ball:'solid'},frame:{left:-48,top:-102,right:160,bottom:14},
    seeds:[17,19,53,11,15,16,4,23,41],shown:[4,8,14,30,44,56,64,80,96]
  },
  dirt:{
    source:'explosions/dirt-explosion',edition:'rising-dirt',title:'솟는 흙먼지',length:108,forms:['original','candidate'],
    kinds:{dust:'extracted-dirt-explosion-sim-smoke',whole:'pixelfx-explosions-dirt-explosion'},
    layers:{dust:'sim-smoke'},
    seeds:[3,10,22,40,7,17,53],shown:[4,8,14,25,31,35,43,52,62,72]
  }
};
export const layerId=(name,kind)=>effects[name].source+'#'+effects[name].layers[kind];

export function shotCue(name,kind,seed,form='original'){
  const {kinds,length,edition}=effects[name],cue=createGuidedCue(kinds[kind]);
  cue.duration=length/30;
  cue.options.seed=seed;
  if(kind!=='whole')cue.options.timing='original';
  // A new layer comes with the room already, the original is what it was before.
  setMargin(cue.options,form!=='original'&&marginFor(kinds[kind])?'full':undefined);
  if(form==='candidate')cue.options.edition=edition;
  return cue;
}
// `x` and `y` are where the floor under the muzzle, or the crater, is.
export function shotDrawing(name,kind,seed,form){
  const cue=shotCue(name,kind,seed,form),project=createCatalogCueProject(cue,1),compiled=compileProject(project);
  const [x,y]=kind==='whole'?[project.width/2,project.height/2]:
    partRenderBounds(getMaterial(layerId(name,kind)),cue.options.margin).origin;
  return {project,x,y,read:n=>renderProject(project,n/project.fps,{compiled,planesOnly:true}).frame};
}

export const backs={dark:'#101721',bright:'#dde2eb'};
const rgb=text=>[1,3,5].map(i=>parseInt(text.slice(i,i+2),16));
export const packed=text=>{const [r,g,b]=rgb(text);return (0xff000000|b<<16|g<<8|r)>>>0;};
export function picture(f,back,light=1){
  const out=new Uint8ClampedArray(f.w*f.h*4);
  composite(f,out,packed(backs[back]),light);
  return out;
}

const on=(f,i)=>f.color[i]>>>24||f.light[i]&0xffffff;
// Two drawings of one frame with the same origin: cells of the second that lie
// outside the first one's frame, and cells inside it that are not the same.
export function room(a,p,b,q){
  const dx=b.x-a.x,dy=b.y-a.y;
  let outside=0,differ=0;
  for(let y=0;y<q.h;y++)for(let x=0;x<q.w;x++){
    const i=y*q.w+x,u=x-dx,v=y-dy;
    if(u<0||v<0||u>=p.w||v>=p.h){outside+=!!on(q,i);continue;}
    const j=v*p.w+u;
    differ+=p.color[j]!==q.color[i]||p.light[j]!==q.light[i];
  }
  return {outside,differ};
}
// The share of a drawing's outline that cannot be told from the background: the
// colour channel that differs most is less than `limit` of 255 apart.
export function buried(f,back,limit=20){
  const shown=picture(f,back,1),ground=rgb(backs[back]);
  let outline=0,lost=0;
  for(let y=0;y<f.h;y++)for(let x=0;x<f.w;x++){
    const i=y*f.w+x;
    if(!(f.color[i]>>>24))continue;
    if(x&&y&&x<f.w-1&&y<f.h-1&&[i-1,i+1,i-f.w,i+f.w].every(j=>f.color[j]>>>24))continue;
    outline++;
    lost+=Math.max(...ground.map((v,s)=>Math.abs(shown[i*4+s]-v)))<limit;
  }
  return 100*lost/(outline||1);
}
// How far the rock, the ball or whatever stands at a place is from the
// background there, averaged over the cells within `r` and 0–255 per channel.
export function stands(f,x,y,back,r=3.4){
  const shown=picture(f,back,1),ground=rgb(backs[back]);
  let sum=0,cells=0;
  for(let v=Math.floor(y-r);v<=y+r;v++)for(let u=Math.floor(x-r);u<=x+r;u++){
    if(u<0||v<0||u>=f.w||v>=f.h||(u+.5-x)**2+(v+.5-y)**2>r*r)continue;
    const i=(v*f.w+u)*4;
    sum+=ground.reduce((n,g,s)=>n+Math.abs(shown[i+s]-g),0)/3;
    cells++;
  }
  return cells?sum/cells:0;
}
// Rows between the floor and the lowest dust over the crater, and how many of
// the 48 columns over it have dust within six rows of the floor.
export function footing({x,y},f,limit=40){
  const dust=(u,v)=>v>=0&&v<f.h&&f.color[v*f.w+u]>>>24>=limit;
  let gap=0,columns=0;
  for(;gap<y;gap++){
    let cells=0;
    for(let u=x-24;u<x+24;u++)cells+=dust(u,y-2-gap);
    if(cells>=8)break;
  }
  for(let u=x-24;u<x+24;u++)columns+=[1,2,3,4,5,6].some(up=>dust(u,y-up));
  return {gap,columns};
}
// How round the outline is: the share of its cells on an arc of 90° or more of
// one circle with a radius of `from` to 26 cells, with at most one direction in
// ten missing. Discs drawn on top of each other give a high share, billows and torn
// edges a low one.
const dirs=Array.from({length:72},(_,i)=>[Math.cos(i/36*Math.PI),Math.sin(i/36*Math.PI)]);
export function round(f,limit=20,from=7){
  const {w,h}=f,solid=(x,y)=>x>=0&&y>=0&&x<w&&y<h&&f.color[y*w+x]>>>24>=limit,edge=new Uint8Array(w*h),cells=[];
  for(let y=0;y<h;y++)for(let x=0;x<w;x++)
    if(solid(x,y)&&!(solid(x-1,y)&&solid(x+1,y)&&solid(x,y-1)&&solid(x,y+1))){edge[y*w+x]=1;cells.push([x,y]);}
  if(cells.length<24)return 0;
  const pad=28,W=w+2*pad,H=h+2*pad,votes=new Uint16Array(W*H),on=new Uint8Array(w*h);
  for(let r=from;r<=26;r++){
    votes.fill(0);
    // Every outline cell votes for the centres it could belong to.
    for(const [x,y] of cells)for(const [c,s] of dirs)votes[(Math.round(y-s*r)+pad)*W+Math.round(x-c*r)+pad]++;
    for(let i=0;i<votes.length;i++){
      if(votes[i]<16)continue;
      const cx=i%W-pad,cy=Math.floor(i/W)-pad;
      const hits=dirs.map(([c,s])=>{const x=Math.round(cx+c*r),y=Math.round(cy+s*r);return x>=0&&y>=0&&x<w&&y<h&&edge[y*w+x]?y*w+x:-1;});
      for(let from=0;from<72;from++){
        if(hits[from]<0||hits[(from+17)%72]<0)continue;
        let missing=0;
        for(let k=0;k<18;k++)missing+=hits[(from+k)%72]<0;
        if(missing<=2)for(let k=0;k<18;k++)if(hits[(from+k)%72]>=0)on[hits[(from+k)%72]]=1;
      }
    }
  }
  return 100*on.reduce((n,v)=>n+v,0)/cells.length;
}
