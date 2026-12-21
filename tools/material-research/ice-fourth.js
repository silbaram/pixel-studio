// Fourth ice study. Keep the broad planes and two short fractures of the
// second round. Borrow only two things from the third: a short lit bevel on
// the upper rim, and a faint shimmer while the main reflection rests.
// Footprint, pivot, additive glow and the 36-frame clock stay those of 5-4.
import {iceOrbStudy,icePalette} from './ice-orb.js';
import {crystalStudy} from './ice-crystal.js';
import {facetStudy} from './ice-facet.js';
import {standalone,cycle} from './combinations/forms.js';
import {hash} from './study-paint.js';

export const fourthPeak=15;
const {abs,hypot,max,min,round,sin,atan2,PI}=Math;

// Faces are the flat regions of the second round's plane drawing. Each one
// gets its own small offset, so the reflection jogs where two faces meet.
function crystal(seed,second,pivot){
  const sample=second.read(0);
  const {w}=sample.planes;
  // The second round's ribbon is absent at frame 0: its band is the body.
  const planes=sample.planes.color,body=sample.band.color;
  const tones=Int8Array.from(body,c=>c?icePalette.indexOf(c):-1);
  const edge=i=>!planes[i-1]||!planes[i+1]||!planes[i-w]||!planes[i+w];
  const face=new Int16Array(planes.length).fill(-1),faces=[];
  const cells=[];
  for(let i=0;i<planes.length;i++){
    if(!planes[i])continue;
    const x=i%w-pivot.x,y=Math.floor(i/w)-pivot.y;
    cells.push({i,x,y,edge:edge(i)});
    if(edge(i)||face[i]>=0)continue;
    const id=faces.length,members=[],stack=[i];
    face[i]=id;
    while(stack.length){
      const j=stack.pop();
      members.push(j);
      for(const k of [j-1,j+1,j-w,j+w]){
        if(face[k]<0&&planes[k]===planes[j]&&!edge(k)){face[k]=id;stack.push(k)}
      }
    }
    faces.push({id,tone:icePalette.indexOf(planes[i]),members,offset:(hash(seed,500+id)-.5)*2.6});
  }
  // A fracture lip is wherever the body differs from the bare planes.
  const lips=cells.filter(c=>!c.edge&&body[c.i]!==planes[c.i]&&tones[c.i]>=5);
  // Inner rim, one pixel inside the outline, ordered around the orb.
  const rim=cells.filter(c=>!c.edge&&[c.i-1,c.i+1,c.i-w,c.i+w].some(k=>planes[k]&&edge(k)))
    .map(c=>({...c,light:-(c.x*.52+c.y*.85)/max(1,hypot(c.x,c.y)),angle:atan2(c.y,c.x)}));
  const arc=list=>list.sort((a,b)=>a.angle-b.angle).map(c=>c.i);
  const upper=arc(rim.filter(c=>c.light>.45));
  const lower=arc(rim.filter(c=>c.light< -.55)).reverse();
  // The lit bevel: only the brightest few pixels of the upper rim.
  const bevel=rim.filter(c=>c.light>.86).map(c=>c.i);
  for(const i of bevel)tones[i]=6;
  // The accent sits where the slash centre crosses a lit face at the peak.
  const anchor=cells.filter(c=>!c.edge&&faces[face[c.i]]?.tone>=4).map(c=>{
    const f=faces[face[c.i]];
    return {c,score:abs(c.x-.55*c.y+f.offset)+abs(c.y+.55*c.x+5)};
  }).sort((a,b)=>a.score-b.score)[0].c;
  return {w,cells,face,faces,tones,lips,upper,lower,bevel,anchor};
}

// One slash of light crosses the faces from left to upper right. Its tone
// depends on the face below it, and it is cut wherever two faces meet.
// White is held back until the slash nears the centre, so the brightest
// moment belongs to the accent alone. A boost widens the white core.
function reflection(n,g,moving=true,boost=0){
  const hits=new Map(),counts=new Map();
  const env=max(0,sin(PI*(n-3)/24));
  if(env<=0)return hits;
  const s=moving?(n-fourthPeak)*1.25:0;
  const half=7*(.45+.55*env),reach=.6+1.5*env+.5*boost;
  // White grows in from the core as the slash nears the centre.
  const white=boost>0?1:min(1,max(0,(env-.7)/.3));
  for(const {i,x,y,edge} of g.cells){
    const f=g.faces[g.face[i]];
    if(edge||!f)continue;
    const along=(y+.55*x+5)/half;
    if(abs(along)>=1)continue;
    const width=reach*(1-.6*along*along),d=abs(x-.55*y+f.offset-s);
    if(d>width)continue;
    const core=d<width*(.45+.3*boost),hot=d<width*.45*white+.3*boost*width;
    const lift=boost>.5?1:0;
    const value=f.tone>=4?(hot?7:6):f.tone===3?(core?6+lift:5):(core?5+lift:4);
    if(value>g.tones[i])hits.set(i,value);
    counts.set(f.id,(counts.get(f.id)??0)+1);
  }
  // A small face that holds the slash brightens by one step, so light seems
  // to step from face to face. Large faces stay put to avoid a broad flash.
  if(env>.5)for(const [id,count] of counts){
    const f=g.faces[id];
    if(count<3||f.members.length>50)continue;
    for(const i of f.members)if(!hits.has(i)&&g.tones[i]<5)hits.set(i,min(5,g.tones[i]+1));
  }
  // Fracture lips catch the light as the slash passes over them.
  if(env>.6)for(const {i,x,y} of g.lips)if(abs(x-.55*y-s)<reach*1.3)hits.set(i,white>.5?7:6);
  return hits;
}

// The single accent on frame 15: the slash widens to white and a short
// cross opens at its centre, then both decay over two frames.
function glint(n,g){
  const out=new Map(),step=n-fourthPeak;
  if(step<0||step>2)return out;
  const plain=reflection(n,g),lit=reflection(n,g,true,[1,.6,.25][step]);
  for(const [i,t] of lit)if(t>(plain.get(i)??g.tones[i]))out.set(i,t);
  const {i}=g.anchor,arm=[3,2,1][step];
  out.set(i,7);
  for(let k=1;k<=arm;k++)for(const j of [i-k,i+k,i-k*g.w,i+k*g.w]){
    if(g.tones[j]>=0)out.set(j,k<arm||step===0?7:6);
  }
  if(step===0)for(const j of [i-g.w-1,i-g.w+1,i+g.w-1,i+g.w+1])if(g.tones[j]>=0)out.set(j,max(out.get(j)??0,6));
  return out;
}

// While the slash rests, a faint glint runs along the lit rim and its
// refracted twin along the shaded rim, in opposite directions.
function shimmer(n,g){
  const out=new Map();
  const m=(n-24+cycle)%cycle;
  if(m>16)return out;
  const q=sin(PI*m/16);
  const run=(arc,value)=>{
    if(arc.length<3)return;
    const k=round(m/16*(arc.length-1));
    out.set(arc[k],q>.35?value:value-1);
    for(const j of [arc[k-1],arc[k+1]])if(j!==undefined)out.set(j,max(g.tones[j],value-1));
  };
  run(g.upper,7);
  run(g.lower,5);
  if(m>=7&&m<=9)for(const {i} of g.lips)out.set(i,6);
  return out;
}

export function fourthStudy(seed=53,first=iceOrbStudy(seed),second=crystalStudy(seed,first),third=facetStudy(seed,first,second)){
  const {pivot}=standalone('orb','ice',seed,0);
  const g=crystal(seed,second,pivot);
  const body=Uint32Array.from(g.tones,t=>t<0?0:icePalette[t]);
  const cache=new Map();
  function paint(base,...maps){
    const color=body.slice();
    for(const map of maps)for(const [i,t] of map)color[i]=icePalette[t];
    return {...base,color};
  }
  function read(n){
    if(!Number.isInteger(n)||n<0||n>=cycle)throw RangeError('Invalid fourth ice frame');
    if(cache.has(n))return cache.get(n);
    const {base,second:round2,third:round3}=third.read(n);
    const band=reflection(n,g),rest=shimmer(n,g),accent=glint(n,g);
    const sample={base,second:round2,third:round3,
      fourth:paint(base,rest,band,accent),
      band:paint(base,rest,band),
      still:paint(base,rest,reflection(n,g,false)),
      band4:band,accent4:accent,rest4:rest};
    cache.set(n,sample);
    return sample;
  }
  return {length:cycle,read,geometry:g};
}
