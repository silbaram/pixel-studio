// The drawing bench of tornado.js and slam.js. Shapes are cut into a relief: how near a cell is, which
// way it faces and what it is made of. Only then is it painted, all of it under one light, in steps of
// a few hand-picked colours: things throw shade on what lies behind them, edges that face the light
// catch it, and a flash or a glow from below tints only the sides that are turned to it.
// Coordinates of the world: X to the right, Y up, Z to the viewer. Y is 0 on the ground.

const N=256,MASK=N-1;
export const clamp=(v,a=0,b=1)=>v<a?a:v>b?b:v,mix=(a,b,k)=>a+(b-a)*k,smooth=(a,b,v)=>{const k=clamp((v-a)/(b-a));return k*k*(3-2*k);};
export const hex=s=>{const v=parseInt(s.slice(1),16);return (0xff000000|(v&255)<<16|v&0xff00|v>>16)>>>0;};
export function dice(seed,salt=0){
  let a=(seed*2654435761^Math.imul(salt+1,0x9e3779b1))>>>0;
  const next=()=>{a=a+0x6d2b79f5>>>0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296;};
  next();
  next.in=(a,b)=>a+(b-a)*next();
  return next;
}
// One sheet of cloudy grain that repeats on all sides, spread evenly from 0 to 1.
const sheet=(()=>{
  const out=new Float32Array(N*N),roll=dice(7311,5);
  for(const [cells,strength] of [[8,1],[16,.55],[32,.3],[64,.16]]){
    const lattice=Float32Array.from({length:cells*cells},()=>roll()),step=N/cells;
    for(let y=0;y<N;y++)for(let x=0;x<N;x++){
      const u=x/step,v=y/step,i=u|0,j=v|0,a=u-i,b=v-j,p=a*a*(3-2*a),q=b*b*(3-2*b),at=(i,j)=>lattice[(j%cells)*cells+i%cells];
      out[y*N+x]+=strength*mix(mix(at(i,j),at(i+1,j),p),mix(at(i,j+1),at(i+1,j+1),p),q);
    }
  }
  const order=Array.from(out.keys()).sort((a,b)=>out[a]-out[b]);
  order.forEach((k,i)=>out[k]=i/(order.length-1));
  return out;
})();
export function grain(u,v){
  const i=Math.floor(u),j=Math.floor(v),a=u-i,b=v-j,x=i&MASK,y=(j&MASK)<<8,X=i+1&MASK,Y=(j+1&MASK)<<8;
  const top=sheet[y|x]+(sheet[y|X]-sheet[y|x])*a,low=sheet[Y|x]+(sheet[Y|X]-sheet[Y|x])*a;
  return top+(low-top)*b;
}
const nearest=(u,v)=>sheet[(Math.floor(v)&MASK)<<8|Math.floor(u)&MASK];

export function turn(ax,ay,az,angle){
  const l=Math.hypot(ax,ay,az)||1,x=ax/l,y=ay/l,z=az/l,c=Math.cos(angle),s=Math.sin(angle),k=1-c;
  return [x*x*k+c,x*y*k-z*s,x*z*k+y*s,y*x*k+z*s,y*y*k+c,y*z*k-x*s,z*x*k-y*s,z*y*k+x*s,z*z*k+c];
}
export const chain=(a,b)=>[0,3,6].flatMap(r=>[0,1,2].map(c=>a[r]*b[c]+a[r+1]*b[c+3]+a[r+2]*b[c+6]));
// A broken block: an uneven polygon with a thickness, its lower side larger or smaller than its top.
export function block(roll,size,{sides=5+Math.floor(roll()*3),long=1,taper=roll.in(.6,1.05),thick=roll.in(.6,1)}={}){
  const start=roll()*6.28,points=Array.from({length:sides},(_,i)=>{const a=start+(i+roll.in(-.3,.3))/sides*6.283,r=size*roll.in(.72,1.12);return [Math.cos(a)*r*long,Math.sin(a)*r/Math.sqrt(long)];});
  return {points,thick:thick*size,taper,u:roll()*N,v:roll()*N};
}

export class Relief{
  // `tilt` is how much of the depth of the ground is seen from above.
  constructor(w,h,ox,oy,tilt){
    const n=w*h;
    Object.assign(this,{w,h,ox,oy,s:tilt,c:Math.sqrt(1-tilt*tilt),z:new Float32Array(n).fill(-1e6),nx:new Float32Array(n),ny:new Float32Array(n),nz:new Float32Array(n),tone:new Float32Array(n),made:new Uint8Array(n)});
  }
  view(X,Y,Z){return [this.ox+X,this.oy-Y*this.c+Z*this.s,Z*this.c+Y*this.s];}
  put(i,z,nx,ny,nz,made,tone){
    if(z<=this.z[i])return;
    const l=1/Math.sqrt(nx*nx+ny*ny+nz*nz);
    this.z[i]=z;this.nx[i]=nx*l;this.ny[i]=ny*l;this.nz[i]=nz*l;this.made[i]=made;this.tone[i]=tone;
  }
  // A lump of cloud, `a` long the way `way` points on the screen and `b` across. `rough` breaks its
  // outline, `torn` eats it up from the rim, so it never fades as a whole; at 4/3 nothing is left.
  lump(sx,sy,sz,a,b,way,{made,tone=0,rough=.3,torn=0,u=0,v=0,scale=1,across=1.25,floor=1e6,bump=2.4,deep=.85,puff=0,stretch=1,fray=1.6}){
    // `puff` folds the grain, so that round heads stand between narrow creases.
    const heads=(U,V)=>{const n=grain(U,V);return puff?n+(Math.abs(n*2-1)**.7-n)*puff:n;};
    const {w,h,z:Z}=this,c=Math.cos(way),s=Math.sin(way),most=1+rough,ex=Math.sqrt(a*a*c*c+b*b*s*s)*most+1,ey=Math.sqrt(a*a*s*s+b*b*c*c)*most+1,round=Math.min(a,b);
    if(round<.8)return;
    if(round<4){rough*=round/4;puff*=round/4;}
    const x0=Math.max(0,Math.floor(sx-ex)),x1=Math.min(w-1,Math.ceil(sx+ex)),y0=Math.max(0,Math.floor(sy-ey)),y1=Math.min(h-1,Math.ceil(sy+ey),floor);
    for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){
      const dx=x+.5-sx,dy=y+.5-sy,P=dx*c+dy*s,Q=dy*c-dx*s,p=P/a,q=Q/b,far=p*p+q*q;
      if(far>most*most)continue;
      const i=y*w+x;
      if(sz+round*deep+5<=Z[i])continue;
      const U=P*scale*stretch+u,V=Q*scale*across+v,n=heads(U,V),r=1+rough*(n*2-1),d=far/(r*r);
      if(d>=1)continue;
      const up=Math.sqrt(1-d);
      if(torn>0&&grain(U*fray+91,V*fray+37)<torn*(1.5-up*.75))continue;
      const z=sz+up*round*deep+(n-.5)*(7+puff*round*.35);
      if(z<=Z[i])continue;
      const gx=(heads(U+2,V)-n)*bump,gy=(heads(U,V+2)-n)*bump,l=p/r-gx,m=q/r-gy;
      this.put(i,z,l*c-m*s,l*s+m*c,up+.12,made,tone-(puff&&n<.2?.2*puff:0));
    }
  }
  // A block with flat sides. `spin` is its rotation, [X,Y,Z] where it is. What lies under the ground is not drawn.
  chunk({points,thick,taper,u,v},[X,Y,Z],spin,{top,side,under=side,tone=0,size=1,rot=0,ground=true}){
    const {w,h,s:S,c:K,ox,oy}=this,n=points.length,put=(p,y,q)=>this.view(X+spin[0]*p+spin[1]*y+spin[2]*q,Y+spin[3]*p+spin[4]*y+spin[5]*q,Z+spin[6]*p+spin[7]*y+spin[8]*q);
    const half=thick*size/2,A=points.map(([p,q])=>put(p*size,half,q*size)),B=points.map(([p,q])=>put(p*size*taper,-half,q*size*taper)),middle=put(0,0,0);
    const flat=points.map(([p,q])=>[p*size,q*size]),faces=[[A,flat,top],[B,flat,under]];
    for(let i=0;i<n;i++){
      const j=(i+1)%n,l=Math.hypot(points[i][0]-points[j][0],points[i][1]-points[j][1])*size;
      faces.push([[A[i],A[j],B[j],B[i]],[[0,0],[l,0],[l,half*2],[0,half*2]].map(([a,b])=>[a+i*37,b]),side]);
    }
    for(const [f,L,made] of faces){
      let [a,b,c]=f,nx=(b[1]-a[1])*(c[2]-a[2])-(b[2]-a[2])*(c[1]-a[1]),ny=(b[2]-a[2])*(c[0]-a[0])-(b[0]-a[0])*(c[2]-a[2]),nz=(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
      const mx=f.reduce((k,p)=>k+p[0],0)/f.length,my=f.reduce((k,p)=>k+p[1],0)/f.length,mz=f.reduce((k,p)=>k+p[2],0)/f.length;
      if(nx*(mx-middle[0])+ny*(my-middle[1])+nz*(mz-middle[2])<0){nx=-nx;ny=-ny;nz=-nz;}
      const l=Math.hypot(nx,ny,nz)||1;nx/=l;ny/=l;nz/=l;
      if(nz<.04)continue;
      const area=f.reduce((k,p,i)=>{const q=f[(i+1)%f.length];return k+p[0]*q[1]-q[0]*p[1];},0),sign=area<0?-1:1;
      const edges=f.map((p,i)=>{const q=f[(i+1)%f.length],ex=q[0]-p[0],ey=q[1]-p[1],e=(Math.hypot(ex,ey)||1)*sign;return [-ey/e,ex/e,p[0],p[1]];});
      const det=(b[0]-a[0])*(c[1]-a[1])-(c[0]-a[0])*(b[1]-a[1])||1e-6;
      const x0=Math.max(0,Math.floor(Math.min(...f.map(p=>p[0])))),x1=Math.min(w-1,Math.ceil(Math.max(...f.map(p=>p[0])))),y0=Math.max(0,Math.floor(Math.min(...f.map(p=>p[1])))),y1=Math.min(h-1,Math.ceil(Math.max(...f.map(p=>p[1]))));
      for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){
        let near=1e9,which=0;
        for(let k=0;k<edges.length;k++){const [ex,ey,px,py]=edges[k],d=(x+.5-px)*ex+(y+.5-py)*ey;if(d<near){near=d;which=k;if(d<0)break;}}
        if(near<0)continue;
        const g=((x+.5-a[0])*(c[1]-a[1])-(c[0]-a[0])*(y+.5-a[1]))/det,k=((b[0]-a[0])*(y+.5-a[1])-(x+.5-a[0])*(b[1]-a[1]))/det;
        const U=u+L[0][0]+g*(L[1][0]-L[0][0])+k*(L[2][0]-L[0][0]),V=v+L[0][1]+g*(L[1][1]-L[0][1])+k*(L[2][1]-L[0][1]);
        const z=a[2]-((x+.5-a[0])*nx+(y+.5-a[1])*ny)/nz,i=y*w+x;
        if(z<=this.z[i]||ground&&(oy-y-.5)*K+z*S<-1.5)continue;
        const rock=nearest(U*1.1,V*1.1),pit=grain(U*2.3+90,V*2.3+17);
        if(rot&&grain(U*2+31,V*2+77)<rot)continue;
        // Uneven faces, a few cracks, and chipped edges that catch the light where they are turned to it.
        const [ex,ey]=edges[which],lit=ex*.5+ey*.8;
        this.put(i,z,nx,ny,nz,made,tone+(rock-.5)*.3+(grain(U*.8+9,V*.8+50)-.5)*.2+(Math.abs(pit-.5)<.028?-.2:0)+(near<1.5+rock*1.2?lit>.15?.24:lit<-.3?-.12:0:0));
      }
    }
  }
  // A long roll of cloud: `at(k)` says where it is ([X,Y,Z]) and how thick at k from 0 to 1. The lumps it
  // is made of lie so close, and share one grain along the way, that they are one body with puffs on it.
  roll(steps,at,{u=0,length=300,torn=()=>0,tone=()=>0,flat=1,...more}){
    const way=Array.from({length:steps+1},(_,i)=>{const [X,Y,Z,size]=at(i/steps);return [...this.view(X,Y,Z),size];});
    for(let i=0;i<=steps;i++){
      const a=way[Math.max(0,i-1)],b=way[Math.min(steps,i+1)],c=way[i],d=way[Math.min(steps,i+1)],dx=b[0]-a[0],dy=b[1]-a[1],seen=Math.hypot(dx,dy),l=seen/(Math.hypot(dx,dy,b[2]-a[2])||1);
      // Where it is thin the lumps lie closer.
      const n=Math.min(8,Math.ceil(Math.hypot(d[0]-c[0],d[1]-c[1])/Math.max(.8,c[3]*.32))||1);
      for(let j=0;j<n;j++){
        const q=j/n,[x,y,z,size]=c.map((v,m)=>v+(d[m]-v)*q),k=Math.min(1,(i+q)/steps);
        if(size<1)continue;
        this.lump(x,y,z,size*(1+.45*l),size*flat,Math.atan2(dy,dx),{u:u+k*length,stretch:Math.min(2.4,1/Math.max(.1,l)),...more,torn:torn(k),tone:tone(k)});
      }
    }
  }
  // Paints it. `mats[made]` has a ramp from dark to light, how much light it takes, and the ramp it has
  // where one of `lamps` ({x,y,z on the screen, reach, power}) falls on it.
  paint(color,mats,lamps=[],light=[-.5,-.68,.54]){
    const {w,h,z:Z,nx,ny,nz,tone,made}=this,step=new Uint16Array(w*h),table=[0],from=mats.map(m=>{if(!m)return null;const at=table.length;table.push(...m.ramp);const lamp=table.length;table.push(...(m.lamp??m.ramp));return {...m,at,lampAt:lamp,n:m.ramp.length,ln:(m.lamp??m.ramp).length};});
    const see=(x,y)=>x<0||y<0||x>=w||y>=h?-1e6:Z[y*w+x];
    for(let y=0,i=0;y<h;y++)for(let x=0;x<w;x++,i++){
      if(!made[i])continue;
      const m=from[made[i]],z=Z[i],L=nx[i]*light[0]+ny[i]*light[1]+nz[i]*light[2];
      let v=m.base+m.key*(L>0?L:L*.45)+tone[i];
      for(const [dx,dy,k] of [[2,3,.09],[5,7,.09],[9,13,.07]]){const o=see(x-dx,y-dy)-z;if(o>3+dy*.8&&o<120)v-=k*m.shade;}
      const a=see(x-1,y-1)-z,b=see(x+1,y+1)-z;
      if(a<-9)v+=m.rim;else if(a>9)v-=m.rim*.7;
      if(b<-9)v-=m.rim*.55;
      let hot=0;
      for(const l of lamps){
        const dx=l.x-x,dy=l.y-y,dz=l.z-z,d=Math.sqrt(dx*dx+dy*dy*(l.flat??1)+dz*dz);
        if(d>=l.reach)continue;
        const k=1-d/l.reach;
        hot+=l.power*k*k*Math.max(.12,(nx[i]*dx+ny[i]*dy+nz[i]*dz)/(d+1)*.85+.25);
      }
      const take=hot*(m.take??1);
      if(take>.2)step[i]=m.lampAt+Math.min(m.ln-1,Math.max(0,Math.floor((v*.55+take)*m.ln)));
      else step[i]=m.at+Math.min(m.n-1,Math.max(0,Math.floor((v+take*.5)*m.n)));
    }
    // No cell stands alone: one that shares its colour with none beside it takes that of its neighbours.
    for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){
      const i=y*w+x,s=step[i];
      if(!s)continue;
      const l=step[i-1],r=step[i+1],t=step[i-w],b=step[i+w];
      if(s!==l&&s!==r&&s!==t&&s!==b){const to=l&&(l===r||l===t||l===b)?l:t&&(t===r||t===b)?t:r&&r===b?r:0;if(to)step[i]=to;}
    }
    for(let i=0;i<step.length;i++)if(step[i])color[i]=table[step[i]];
  }
}
// Light that is added: a soft round spot, flatter by `flat`.
export function glow(frame,x,y,reach,[r,g,b],power,flat=1){
  const {w,h,light}=frame,ry=reach*flat,x0=Math.max(0,Math.floor(x-reach)),x1=Math.min(w-1,Math.ceil(x+reach)),y0=Math.max(0,Math.floor(y-ry)),y1=Math.min(h-1,Math.ceil(y+ry));
  if(power<=0)return;
  for(let j=y0;j<=y1;j++)for(let i=x0;i<=x1;i++){
    const d=Math.hypot((i+.5-x)/reach,(j+.5-y)/ry);
    if(d>=1)continue;
    const k=(1-d)*(1-d)*power,at=j*w+i,v=light[at];
    light[at]=Math.min(255,(v&255)+r*k)|Math.min(255,(v>>>8&255)+g*k)<<8|Math.min(255,(v>>>16&255)+b*k)<<16;
  }
}
// What a seed decides is kept for the last few seeds only.
export function keep(make,most=4){
  const kept=new Map();
  return seed=>{
    let v=kept.get(seed);
    if(v)kept.delete(seed);else v=make(seed);
    kept.set(seed,v);
    if(kept.size>most)kept.delete(kept.keys().next().value);
    return v;
  };
}
