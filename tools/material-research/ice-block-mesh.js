// The visible seams are the intersections of the same planes that split
// the solid. All cuts are made once, in unrotated block coordinates.
import {rng} from '../../upstream/src/core/math.js';

const {abs,atan2,cos,sin,max,min}=Math;
const dot=(p,n)=>p[0]*n[0]+p[1]*n[1]+p[2]*n[2];
const minus=(p,q)=>p.map((x,i)=>x-q[i]);
const mean=pts=>[0,1,2].map(i=>pts.reduce((a,p)=>a+p[i],0)/pts.length);
const unique=pts=>[...new Set(pts)];
const axis=[0,1,2];
const yaw=.32,c=cos(yaw),s=sin(yaw);
export const world=([x,y,z])=>[c*x-s*z,y,s*x+c*z];
export const hit=[-15,-15,12];
const corners=Array.from({length:8},(_,i)=>[i&1?15:-15,i&2?0:-30,i&4?12:-12]);
const face=(kind,...ids)=>({kind,points:ids.map(i=>corners[i])});
export const shell=[
  face('front',4,5,7,6),face('side',5,1,3,7),face('top',0,1,5,4),
  face('back',0,1,3,2),face('left',0,4,6,2),face('base',2,3,7,6)
];

// Split every face along a plane. The cap belongs to both solids. Reuse
// intersections on shared edges so cuts meet at identical vertices.
function split(faces,center,normal,seams,depth){
  const halves=[[],[]],rim=[];
  const distance=p=>dot(minus(p,center),normal);
  for(const {kind,points} of faces){
    const pair=[[],[]],ends=[];
    for(let i=0;i<points.length;i++){
      const a=points[i],b=points[(i+1)%points.length],da=distance(a),db=distance(b);
      pair[Number(da>0)].push(a);
      if((da>0)===(db>0))continue;
      const t=da/(da-db),p=a.map((x,j)=>x+(b[j]-x)*t);
      let v=rim.find(q=>minus(p,q).every(d=>abs(d)<1e-7));
      if(!v){v=p;rim.push(v)}
      ends.push(v);
      for(const poly of pair)poly.push(v);
    }
    pair.forEach((points,i)=>{
      if(points.length>=3)halves[i].push({kind,points});
    });
    if(kind!=='cut'&&ends.length===2)seams.push({kind,ends,depth});
  }
  // Sort around the cut in its largest projection.
  const skip=axis.reduce((a,b)=>abs(normal[a])>abs(normal[b])?a:b);
  const [i,j]=axis.filter(k=>k!==skip),m=mean(rim);
  const angle=p=>atan2(p[j]-m[j],p[i]-m[i]);
  rim.sort((a,b)=>angle(a)-angle(b));
  for(const h of halves)h.push({kind:'cut',points:rim});
  return halves;
}

function solid(faces){
  const points=unique(faces.flatMap(f=>f.points));
  const origin=world(mean(points));
  const [x,y,z]=origin;
  // Keep the original material coordinates alongside the local position.
  // Even an overturned fragment carries its own section of the front.
  const vertices=[],polys=[];
  for(const face of faces)polys.push(face.points.map(p=>{
    vertices.push([...minus(world(p),origin),...p,face.kind]);
    return vertices.length-1;
  }));
  return {x,y,z,mesh:{vertices,faces:polys}};
}

export function fractureBlock(seed){
  const r=rng(seed,421),seams=[],pieces=[];
  function chop(faces,depth){
    const pts=unique(faces.flatMap(f=>f.points));
    const span=axis.map(i=>max(...pts.map(p=>p[i]))-min(...pts.map(p=>p[i])));
    if(depth===5||depth===4&&r.chance(.48)){
      pieces.push(solid(faces));
      return;
    }
    // Stay strictly inside the parent even for a very thin oblique shard.
    const m=mean(pts),corner=r.pick(pts),shift=r.range(.05,.21);
    const center=m.map((v,i)=>v+(corner[i]-v)*shift);
    const major=span.indexOf(max(...span));
    const normal=axis.map(i=>i===major?1:r.range(-.84,.84));
    // The main break runs from the strike across the front and into the top.
    if(!depth){
      center.splice(0,3,...hit);
      normal.splice(0,3,r.range(.28,.46),1,r.range(-.43,-.24));
    }
    for(const half of split(faces,center,normal,seams,depth))chop(half,depth+1);
  }
  chop(shell,0);
  return {whole:{...solid(shell),a:0,f:0,life:1},pieces,seams};
}
