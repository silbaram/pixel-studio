// Run from the project root with node qa/a-style/a-smoke-billow-metrics.mjs.
//   --bounds 1000      ground smoke against a foot-centred canvas, seeds 1..1000
//   --sheet <file.png> contact sheet, editor smoke above the approved ground smoke
// Descriptors of these drawings only. None of these numbers measures preference.
import {writeFileSync} from 'node:fs';
import {createGuidedCue} from '../../src/core/guided-authoring.js';
import {compileProject,renderProject} from '../../src/core/runtime.js';
import {materialProject} from '../../src/effects/stage-materials.js';
import {smokeStudy} from '../../tools/material-research/smoke-study.js';
import {cx,ground} from '../../tools/material-research/study-paint.js';
import {encodePNG} from '../../tools/png.mjs';

const seeds=[5,3,17,73,53,79],foot=[cx,ground.smoke];
const mean=a=>a.reduce((x,y)=>x+y,0)/a.length;
const round=(n,k=10)=>Math.round(n*k)/k;
const luminance=v=>.2126*(v&255)+.7152*(v>>>8&255)+.0722*(v>>>16&255);

function billow(seed){
  const project=materialProject(createGuidedCue('part-smoke'),seed),compiled=compileProject(project);
  return {length:Math.ceil(project.duration*project.fps),foot:[project.width/2,project.height/2],
    read:n=>renderProject(project,n/project.fps,{compiled}).frame};
}
function study(seed){
  const s=smokeStudy('ground',seed);
  return {length:s.length,foot,read:n=>s.read(n,'guide')[0]};
}

// Parts joined through any of the eight neighbours, at half opacity or more.
function parts(f){
  const seen=new Uint8Array(f.color.length),sizes=[];
  for(let i=0;i<seen.length;i++){
    if(seen[i]||(f.color[i]>>>24)<128)continue;
    const stack=[i];seen[i]=1;let size=0;
    while(stack.length){
      const k=stack.pop(),x=k%f.w,y=(k-x)/f.w;size++;
      for(let v=Math.max(0,y-1);v<=Math.min(f.h-1,y+1);v++)for(let u=Math.max(0,x-1);u<=Math.min(f.w-1,x+1);u++){
        const m=v*f.w+u;
        if(!seen[m]&&(f.color[m]>>>24)>=128){seen[m]=1;stack.push(m)}
      }
    }
    sizes.push(size);
  }
  return sizes;
}
function describe({read,foot:[x0,y0]},n){
  const f=read(n);
  let area=0,alpha=0,solid=0,bright=0,left=Infinity,right=-Infinity,top=Infinity,bottom=-Infinity;
  for(let i=0;i<f.color.length;i++){
    const a=f.color[i]>>>24;
    if(!a)continue;
    const x=i%f.w-x0,y=Math.floor(i/f.w)-y0;
    area++;alpha+=a/255;
    left=Math.min(left,x);right=Math.max(right,x);top=Math.min(top,y);bottom=Math.max(bottom,y);
    if(a>=128){solid++;if(luminance(f.color[i])>=180)bright++}
  }
  return {area,alpha:area?alpha/area:0,width:area?right-left+1:0,top:area?top:0,bottom:area?bottom:0,
    bright:solid?100*bright/solid:0,specks:parts(f).filter(k=>k<=12).length};
}
function table(){
  for(const [name,make] of [['editor billow',billow],['ground reference',study]]){
    const drawn=seeds.map(make);
    for(const n of [1,2,4,8,12,16,20,24,28,32,36,39]){
      const rows=drawn.filter(d=>n<d.length).map(d=>describe(d,n));
      console.log(name,String(n).padStart(2),Object.keys(rows[0]).map(k=>k+' '+round(mean(rows.map(r=>r[k])),k==='alpha'?100:10)).join('  '));
    }
  }
  const tones=new Map();
  for(const seed of seeds)for(const v of billow(seed).read(16).color)if(v>>>24===255)tones.set(v&0xffffff,(tones.get(v&0xffffff)??0)+1);
  const total=[...tones.values()].reduce((a,b)=>a+b,0);
  console.log('editor billow 16 tones',[...tones].sort((a,b)=>luminance(a[0])-luminance(b[0])).map(([v,n])=>
    '#'+[v,v>>>8,v>>>16].map(c=>(c&255).toString(16).padStart(2,'0')).join('')+' '+Math.round(100*n/total)+'%').join(' '));
}

// Every pixel counts, however faint. A cut edge is straight even at low alpha.
function bounds(count){
  const over=[];let left=0,right=0,top=0,bottom=0,frames=[Infinity,-Infinity];
  for(let seed=1;seed<=count;seed++){
    const s=study(seed);let high=0,visible=false;
    for(let n=0;n<s.length;n++){
      const f=s.read(n);
      for(let i=0;i<f.color.length;i++){
        const a=f.color[i]>>>24;
        if(!a)continue;
        const x=i%f.w-foot[0],y=Math.floor(i/f.w)-foot[1];
        left=Math.min(left,x);right=Math.max(right,x);top=Math.min(top,y);bottom=Math.max(bottom,y);
        if(y<-96){high=Math.max(high,-96-y);visible||=a>=64;frames=[Math.min(frames[0],n),Math.max(frames[1],n)]}
      }
    }
    if(high)over.push({seed,high,visible});
  }
  console.log('seeds 1..'+count,'around the foot x',left,right,'y',top,bottom);
  console.log('192 px high, foot centred: cut seeds',over.length,'worst',Math.max(0,...over.map(o=>o.high)),'px, frames',frames.join('-'),
    ', with alpha 64+',over.filter(o=>o.visible).length);
  console.log('256 px high, foot centred: room above',128+top,'px below',127-bottom,'px');
}

function sheet(file){
  const frames=[2,8,14,20,24,28,32,36],w=112,h=108,at=[50,102];
  const looks=[[16,23,34],[216,220,227]],drawn=[billow(5),study(5)];
  const width=w*frames.length,height=h*4,rgba=new Uint8ClampedArray(width*height*4);
  looks.forEach((back,row)=>drawn.forEach(({read,foot:[x0,y0]},k)=>frames.forEach((n,column)=>{
    const f=read(n);
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){
      const u=x-at[0]+x0,v=y-at[1]+y0;
      const c=u>=0&&v>=0&&u<f.w&&v<f.h?f.color[v*f.w+u]:0,a=(c>>>24)/255;
      const o=(((2*row+k)*h+y)*width+column*w+x)*4;
      for(let j=0;j<3;j++)rgba[o+j]=Math.round(back[j]*(1-a)+(c>>>8*j&255)*a);
      rgba[o+3]=255;
    }
  })));
  writeFileSync(file,encodePNG(width,height,rgba));
  console.log(file,width+'x'+height);
}

const args=process.argv.slice(2),value=name=>args[args.indexOf(name)+1];
if(args.includes('--bounds'))bounds(Number(value('--bounds')));
else if(args.includes('--sheet'))sheet(value('--sheet'));
else table();
