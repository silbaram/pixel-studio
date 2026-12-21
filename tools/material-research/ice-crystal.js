// Second study. Keep the 5-4 footprint and light, and the first experiment intact.
import {iceOrbStudy,icePalette} from './ice-orb.js';
import {standalone} from './combinations/forms.js';
import {hash} from './study-paint.js';

export const glintFrame=15;
const {abs,round,min}=Math;

// Seven broad planes. The cut angles and two short fractures are seeded
// once for the whole loop. Tones 6 and 7 belong exclusively to reflections.
function crystal(base,pivot,seed){
  const {w,color}=base;
  const skew=round(4*hash(seed,12))-2;
  const lift=round(2*hash(seed,21))-1;
  const edge=i=>!color[i-1]||!color[i+1]||!color[i-w]||!color[i+w];
  const planes=new Uint32Array(color.length),inner=[],cracks=new Map();
  // Adjacent planes share their vertices. Small refracted wedges inside
  // the lower facets keep the silhouette legible on a pale background.
  const a=[-6+skew,-9],b=[4+skew,-6+lift],c=[6+skew,1+lift];
  const d=[-2+skew,6],e=[-9+skew,2+lift];
  const faces=[
    [5,[-13,-8],[-5,-14],[7,-13],b,a],
    [4,[-13,-8],a,e,[-14,-1]],
    [3,[7,-13],[15,-3],c,b],
    [3,[-14,-1],e,[-10,10],[-15,5]],
    [2,e,d,[3,12],[-3,15],[-10,10]],
    [3,c,[15,-3],[11,8],[3,12],d],
    [4,a,b,c,d,e],
    [3,a,[-2+skew,-7],e],
    [5,[-3+skew,-1],b,c,[1+skew,1]],
    [3,[-3+skew,0],c,d],
    [5,[-12,-5],a,[-11,-3]],
    [4,[7,-13],[12,-7],[10,0]],
    [2,c,[14,1],[10,6]],
    [4,[-6,11],[1,8],[3,12],[-3,15]],
    [4,[2,6],[11,4],[6,11],[0,14]],
    [5,[1,10],[11,4],[4,10]],
    [3,e,d,[-6,10]],
    [4,e,d,[-5,7]],
    [4,[-14,0],e,[-10,7]]
  ].map(([level,...points])=>({level,points}));
  function inside(x,y,points){
    let hit=false;
    for(let j=points.length-1,k=0;k<points.length;j=k++){
      const [px,py]=points[k],[qx,qy]=points[j];
      if((py>y)!==(qy>y)&&x<px+(qx-px)*(y-py)/(qy-py))hit=!hit;
    }
    return hit;
  }
  for(let i=0;i<color.length;i++){
    if(!color[i])continue;
    const x=i%w-pivot.x,y=Math.floor(i/w)-pivot.y;
    let tone=y< -3?4:y<4?3:2;
    if(edge(i)){
      tone=y< -6?3:x< -10?2:y>9&&x>=-1?0:1;
    }else{
      inner.push({i,depth:Math.hypot(x+5.4,y+7)});
      for(const {level,points} of faces)if(inside(x+.5,y+.5,points))tone=level;
      if(y<=-11&&edge(i-w))tone=5;
      if(x< -11&&y<3&&edge(i-1))tone=4;
      // A fissure darkens its near lip and catches light on its far lip.
      const lower=x+round(.55*(y-2))+6-skew;
      const upper=x+round(.48*y)-4-skew;
      if(y>=1&&y<=5&&lower>=0&&lower<=1)cracks.set(i,lower===0?2:5);
      if(y>=-9&&y<=-5&&upper>=0&&upper<=1)cracks.set(i,upper===0?5:2);
    }
    planes[i]=icePalette[tone];
  }
  // Fold isolated raster specks into the adjacent face before laying cracks.
  const raw=planes.slice();
  for(const {i} of inner){
    const near=[raw[i-1],raw[i+1],raw[i-w],raw[i+w]];
    if(near.includes(raw[i]))continue;
    const adjacent=near.find((c,j)=>near.indexOf(c)<j);
    if(adjacent!==undefined)planes[i]=adjacent;
  }
  // Geometry control: same border and exact pigment counts, with both
  // cracks and reflections removed. Neither picture changes over time.
  inner.sort((a,b)=>b.depth-a.depth);
  const pigments=inner.map(({i})=>icePalette.indexOf(planes[i])).sort((a,b)=>a-b);
  const curved=planes.slice(),body=planes.slice();
  inner.forEach(({i},j)=>{curved[i]=icePalette[pigments[j]]});
  for(const [i,tone] of cracks)body[i]=icePalette[tone];
  return {planes,curved,body,edge};
}

// One diagonal ribbon traverses the face. Build a single stamp, then translate
// it for the stationary control so its area and colours always match.
function ribbon(n,base,pivot,geometry){
  const {w,color}=base,centre=pivot.y*w+pivot.x;
  const moving=new Map(),still=new Map(),accent=new Map();
  const dx=n-glintFrame;
  const displacement=dx+round(dx*.18)*w;
  const length=min(1,(n-2)/7,(28-n)/7);
  if(length<=0)return {moving,still,accent};
  const inside=i=>color[i]&&!geometry.edge(i);
  for(let t=-6;t<=6;t++){
    const y=t-4;
    if(abs(t)>6*length)continue;
    // Refract at the lower face on a flat stair so the white core stays joined.
    const spine=round(.55*y)+(t>=3?1:0);
    const width=length*(1-.65*abs(t)/6);
    const size=width>.64?4:width>.50?3:width>.3?2:1;
    for(let k=0;k<size;k++){
      const offset=k-Math.floor((size-1)/2);
      const i=centre+y*w+spine+offset;
      const target=i+displacement;
      if(!inside(i)||!inside(target))continue;
      const tone=(offset===0&&width>.4)||(offset===1&&width>.64)?7:6;
      still.set(i,tone);
      moving.set(target,tone);
      if(dx>=0&&dx<=2){
        if((dx===0&&abs(t)<=5&&abs(offset)<=1)||
           (dx===1&&abs(t)<=3&&offset===-1)||
           (dx===2&&abs(t)<=1&&offset===-1))accent.set(target,7);
      }
    }
  }
  if(dx===0){
    const point=centre-7*w-4;
    for(const offset of [-3,-2,-1,0,1,2,3,-w,w,-2*w,2*w,-3*w,3*w])accent.set(point+offset,7);
  }
  return {moving,still,accent};
}

export function crystalStudy(seed=53,first=iceOrbStudy(seed)){
  const {pivot}=standalone('orb','ice',seed,0);
  const geometry=crystal(first.read(0).base,pivot,seed);
  const cache=new Map();
  function read(n){
    if(cache.has(n))return cache.get(n);
    const {base,facets}=first.read(n);
    const {moving,still,accent}=ribbon(n,base,pivot,geometry);
    function layer(color,changes){
      if(!changes.size)return color;
      const out=color.slice();
      for(const [i,tone] of changes)out[i]=icePalette[tone];
      return out;
    }
    const frame=color=>({...base,color});
    const band=layer(geometry.body,moving);
    const sample={base,first:facets,second:frame(layer(band,accent)),
      curved:frame(geometry.curved),planes:frame(geometry.planes),
      still:frame(layer(geometry.body,still)),band:frame(band),
      moving,stationary:still,accent};
    cache.set(n,sample);
    return sample;
  }
  return {length:first.length,read};
}
