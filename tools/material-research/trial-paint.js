// Optional drawing passes for A-5 only. No new simulation steps or random draws.
// Blend the surface normals of neighbouring puffs. Weight the near side
// and taper the influence of dying puffs. This is a lighting field only:
// sample it inside the native rasterizer, never replace the puff silhouette.
export function cloudLight(on,radius,thin,top){
  const step=3,stride=89,rows=61;
  const slopeX=new Float32Array(stride*rows),slopeY=new Float32Array(stride*rows);
  const mass=new Float32Array(stride*rows);
  for(const b of on){
    const r=radius(b),width=r*1.45,cx=b.x+132,cy=-(b.h+r*.92)+b.d*2.5+159;
    const opacity=Math.min(1,b.age/.05)*Math.pow(1-thin(b),1.4);
    const weight=opacity*(1+b.d*.64);
    if(weight<=.004)continue;
    const x0=Math.max(0,Math.floor((cx-width)/step)),x1=Math.min(stride-1,(cx+width)/step);
    const y0=Math.max(0,Math.floor((cy-width)/step)),y1=Math.min(rows-1,(cy+width)/step);
    for(let j=y0;j<=y1;j++)for(let i=x0;i<=x1;i++){
      const dx=(i*step-cx)/width,dy=(j*step-cy)/width,d=1-dx*dx-dy*dy;
      if(d<=0)continue;
      const index=j*stride+i,k=weight*d*d;
      mass[index]+=k;
      slopeX[index]+=k*dx;
      slopeY[index]+=k*dy;
    }
  }
  for(let i=0;i<mass.length;i++){
    const weight=mass[i]+.035;
    const x=slopeX[i]*1.76/weight,y=slopeY[i]*1.76/weight;
    const facing=-.42*x-.78*y+.46*Math.sqrt(Math.max(0,1-x*x-y*y));
    const height=(159-Math.floor(i/stride)*step)/Math.max(20,-top);
    mass[i]=Math.max(-1,Math.min(1,.88*facing+.60*(height-.48)-.14));
  }
  return (x,y)=>{
    const u=(x+132)/step,v=(y+159)/step,index=Math.floor(v)*stride+Math.floor(u);
    const a=u%1,b=v%1;
    return (mass[index]*(1-a)+mass[index+1]*a)*(1-b)
      +(mass[index+stride]*(1-a)+mass[index+stride+1]*a)*b;
  };
}

// Change the back facets only. Leave tips, ridges, glitter, glints and
// silhouettes in the native pipeline. A fragment inherits its parent group.
export function sharedFacet(index,x,y,group,share){
  const u=(x-group.x)/group.width,v=-y/group.height;
  const target=Math.max(2,Math.min(5,2+3*v-.9*u));
  return Math.round(index+(target-index)*share);
}

// Contract the native puff or split it into three lobes INSIDE its bounds.
// Keep the original life, centre, orientation and alpha curve. The front of
// the split grows continuously; do not assign a new random angle per frame.
export function fadeMask(kind,progress,angle){
  if(!kind||progress<=0)return null;
  const k=progress*progress*(3-2*progress);
  if(kind==='shrink'){
    const limit=(1-.72*k)**2;
    return (x,y)=>x*x+y*y<=limit;
  }
  const centers=[0,1,2].map(i=>{
    const a=angle+i*Math.PI*2/3;
    return [Math.cos(a)*.51*k,Math.sin(a)*.51*k,(1-k*(.67+i*.055))**2];
  });
  return (x,y)=>{
    for(const [u,v,r2] of centers)if((x-u)**2+(y-v)**2<=r2)return true;
    return false;
  };
}

// Only intercept the original translucent vapour discs, leaving particle
// lifetime, centre trajectories, floor, sparks and additive haze unchanged.
export function vapourPainter(p,kind,color){
  if(!kind)return p;
  const view=Object.create(p);
  view.disc=(x,y,r,c,a)=>{
    if(c!==color||a>.45)return p.disc(x,y,r,c,a);
    const age=1-Math.pow(a/.45,1/1.3);
    if(kind==='shrink')return p.disc(x,y,r*(1-.84*age),c,a);
    const span=r*age*.55;
    p.disc(x-span,y+.3*span,r*(.68-.25*age),c,a);
    p.disc(x+.86*span,y-.74*span,r*(.56-.20*age),c,a);
    p.disc(x+.6*span,y+.84*span,r*(.36-.16*age),c,a);
  };
  return view;
}

// Smooth only alternating inner vertices. Pin ends, junctions and every
// second vertex. Never modify the source paths used for gameplay or light.
export function softenPaths(bolt,k){
  if(!k)return bolt;
  const junctions=new Set(bolt.paths.map(({pts})=>pts[0].join(',')));
  return {paths:bolt.paths.map(({pts,w})=>({w,pts:pts.map((point,i)=>{
    if(!(i%2)||i===pts.length-1||junctions.has(point.join(',')))return point;
    return point.map((v,j)=>v+k*((pts[i-1][j]+pts[i+1][j])/2-v));
  })}))};
}
