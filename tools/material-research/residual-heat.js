// A-5 alternative for the handoff from open flame to glowing ash.
// All paths use the original frame clock, so seeking doesn't change cooling.
import {firePass,fireInk,limitWhite,hash,noise,ease,cx,ground,width} from './study-paint.js';

const {min,max,hypot,sin,cos,round,floor}=Math;
const cy=ground.fire;
const palette=fireInk.map(c=>c&0xffffff);
const levels=new Map(palette.map((c,i)=>[c,i]));

// The longest branches cool first. Pick broad, separated plumes on two
// of them and leave one large, later roll near the centre of the blast.
export function stagger(rolls,seed){
  const rim=rolls.filter(b=>b.outer).sort((a,b)=>b.d-a.d);
  const core=rolls.filter(b=>!b.outer).sort((a,b)=>b.d-a.d);
  const broad=[rim[0],rim.find(b=>cos(b.angle-rim[0].angle)<-.32),core[0]];
  for(const [group,items] of [rim,core].entries()){
    for(const [i,b] of items.entries()){
      const rand=k=>hash(seed,3000+group*256+i*8+k);
      const rank=(i+rand(0))/items.length;
      b.born=group?12+6*rank:8+4*rank;
      b.radius=broad.includes(b)?19+3*rand(1):i%3===1?7+3*rand(1):12+3*rand(1);
      b.spinRate=.057+.062*rand(2);
    }
  }
}

// Sample isolated, hot points that actually existed in the flame. Remaining
// embers stay close to the rising smoke and never emit a second flash.
function centres(seed){
  const points=[],chosen=[];
  firePass(12,seed,'fire').color.forEach((c,i)=>{
    if(!(c>>>24))return;
    const x=i%width-cx,y=floor(i/width)-cy;
    const level=levels.get(c&0xffffff);
    points.push({x,y,score:level-.09*hypot(x,y+5)+hash(seed,i)});
  });
  points.sort((a,b)=>b.score-a.score);
  for(const p of points){
    if(chosen.every(q=>hypot(q.x-p.x,q.y-p.y)>7))chosen.push(p);
    if(chosen.length===6)break;
  }
  return chosen;
}

// Keep the chosen flame's ember locations fixed across all comparisons.
// Seeking must rebuild the earlier heat levels from the same variant.
export function residualHeat(seed,{sample=n=>firePass(n,seed,'fire'),embers=true,keepMask=false}={}){
  const sources=centres(seed);
  // Keep one palette index per occupied pixel. Build missing steps on
  // demand so scrubbing straight to an ember has the same result as playback.
  const steps=[];
  // Delete cool fragments in small groups rather than dimming the entire
  // flame with a single brown, translucent veil.
  function stepDown(pixels,n){
    const previous=steps[n-1],indices=new Uint8Array(pixels.length);
    // Colour changes must not move the frame on which a fragment disappears.
    const original=keepMask?firePass(n,seed,'fire').color:null;
    for(let i=0;i<pixels.length;i++){
      const c=pixels[i];
      if(!(c>>>24))continue;
      const x=i%width-cx,y=floor(i/width)-cy;
      const r=hypot(x,y);
      const grain=noise(x*.38+seed,y*.38);
      const loss=ease(14-.22*r,20-.12*r,n);
      const level=levels.get(c&0xffffff);
      const step=floor(loss*(1.5+level*.62)+.5+.44*grain);
      const lifetime=original?levels.get(original[i]&0xffffff):level;
      const gone=n>16.8-.102*r+grain*1.9+.24*lifetime;
      if(gone)continue;
      let k=max(0,level-step);
      // After expansion the moving texture must not reignite spent fuel.
      // One surviving cell can lose at most one palette step per frame.
      if(n>10&&previous[i]){
        const old=previous[i]-1;
        k=max(old-1,min(k,old));
      }
      indices[i]=1+min(k,max(0,20-n));
    }
    steps[n]=indices;
  }
  return (frame,n)=>{
    if(n>8&&n<=20){
      for(let j=max(9,steps.length);j<=n;j++)
        stepDown(j===n?frame.color:sample(j).color,j);
      const indices=steps[n];
      for(let i=0;i<indices.length;i++)frame.color[i]=indices[i]?fireInk[indices[i]-1]:0;
    }
    const age=max(0,n-14);
    const x=sources[0].x*.42+.26*age,y=sources[0].y*.55-.56*age;
    if(embers&&n>=14&&n<34)for(const [j,p] of sources.entries()){
      const life=j===0?19:9+8*hash(seed,600+j);
      if(age>=life)continue;
      const u=round(cx+p.x+.23*age+sin(.24*age+j));
      const v=round(cy+p.y-.59*age+.5*cos(.37*age+j));
      const level=j===0?max(0,6-min(age,3)-floor(age/6)):max(0,3-floor(age/3)-j%2);
      const r=(j===0?2.6:1.7)*((life-age)/life)**1.4;
      for(let a=-3;a<=3;a++)for(let b=-3;b<=3;b++){
        if(hypot(a+.35*b,b*.83)>r)continue;
        const i=(v+b)*width+u+a;
        const previous=frame.color[i];
        const k=max(0,level-floor(hypot(a,b)));
        if(!(previous>>>24)||levels.get(previous&0xffffff)<k)frame.color[i]=fireInk[k];
      }
    }
    // The heat source decays with a 3.5-frame half-life. The visible patch
    // both contracts and loses intensity as the smoke rolls over it.
    const heat=2**(-max(0,n-17)/3.5);
    return {x,y,power:heat,reach:32*heat**.26,tint:heat**.34};
  };
}

// Find only the rim exposed by cutting off the jets, not every edge or
// internal hole. Follow the original rim's brightness through the flash.
const neighbours=[-width,-1,1,width];
function coolCutEdge(original,pixels){
  const rim=[],seen=new Set();
  let band=[];
  for(let i=0;i<original.length;i++){
    if(!(original[i]>>>24))continue;
    if(neighbours.some(d=>!(original[i+d]>>>24)))rim.push(levels.get(original[i]&0xffffff));
    if((pixels[i]>>>24)&&neighbours.some(d=>(original[i+d]>>>24)&&!(pixels[i+d]>>>24))){
      band.push(i);seen.add(i);
    }
  }
  if(!band.length)return;
  rim.sort((a,b)=>a-b);
  const ceiling=rim[floor(rim.length*.95)];
  // Relax the cap by two palette levels per inward pixel, up to three bands.
  for(let depth=0;depth<3;depth++){
    const cap=ceiling+2*depth,next=[];
    if(cap>=palette.length-1)break;
    for(const i of band){
      const c=pixels[i];
      if(levels.get(c&0xffffff)>cap)pixels[i]=(c&0xff000000)|palette[cap];
      for(const d of neighbours){
        const j=i+d;
        if((pixels[j]>>>24)&&!seen.has(j)){seen.add(j);next.push(j)}
      }
    }
    band=next;
  }
}

export function reducedFlame(seed,axis){
  const shade=axis==='flame-shade',embers=axis!=='flame-detail';
  const rim=axis==='flame-rim',keepMask=axis==='flame-flow';
  const cut=rim?'flame-shape':shade||!embers?'':axis;
  const sample=n=>firePass(n,seed,'fire',cut);
  const retained=residualHeat(seed,{sample,embers,keepMask});
  return (n,chosen)=>{
    const frame=sample(n);
    if(n>=8)retained(frame,n);
    if(shade)limitWhite(frame);
    if(rim&&n<14)coolCutEdge(chosen.color,frame.color);
    if(keepMask){
      // Keep the colour of the moving outline and the edge of every gap.
      const a=chosen.color;
      for(let i=0;i<a.length;i++){
        if((a[i]>>>24)&&neighbours.some(d=>!(a[i+d]>>>24)))frame.color[i]=a[i];
      }
    }
    frame.light.fill(0);
    return frame;
  };
}
