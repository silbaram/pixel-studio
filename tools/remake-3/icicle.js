// Falling ice. Pixel coordinates at double density. The fracture lines
// belong to the ice itself. Each cut becomes a freely spinning fragment at impact.
import {dice,keep,clamp,smooth,mix,glow} from '../remake-1/relief-forge.js';
import {dot,ramp} from '../remake-2/quiet-ink.js';
const W=304,H=240,X=152,Y=200,ROOT=40,L=72,impact=29;
const {cos,sin,abs,round,min,max,floor,ceil,PI}=Math;
const C=ramp('#121839 #1c3266 #245099 #2873bd #239ee8 #54cffd #9ce8ff #ddfaff #ffffff');
const blue=[65,157,255], sky=[111,225,255];
const setup=keep(seed=>{
  const r=dice(seed,81), cuts=[], pieces=[],chips=[],flakes=[],bed=[],dust=[],teeth=[];
  // Paired edges share the same joins, so the shards open along real cracks.
  for(let j=0;j<=5;j++){
    const v=[0,14,29,44,57,72][j],a=j&&j<5?r.in(-4,4):0,half=(1-v/L)**.8*(13+(j===1?1:0));
    cuts.push([[-half,v+a],[r.in(-.29,.21)*half,v-a*.85],[half,v-a*.34]]);
  }
  for(let i=0;i<5;i++)for(let j=0;j<2;j++){
    const points=[cuts[i][j],cuts[i][j+1],cuts[i+1][j+1],cuts[i+1][j]];
    const x=points.reduce((s,[x])=>s+x,0)/4,y=points.reduce((s,[,y])=>s+y,0)/4;
    pieces.push({points:points.map(([u,v])=>[u-x,v-y]),x,y,depth:r.in(-6,6),rise:r.in(1,4.8)+i*.64,
      range:(j?1:-1)*r.in(21,107),spin:r.in(.21,.51)*(j?1:-1),end:r.in(26,39),phase:r.in(0,6.28)});
  }
  for(let i=0;i<54;i++)chips.push({delay:r.in(0,2),x:r.in(-5,5),y:r.in(0,20),vx:(i%2?-1:1)*r.in(1.5,8.8),vy:r.in(3,11),length:r.in(2,8),a:r()*6.28,spin:r.in(-.75,.75),end:r.in(10,24),depth:r.in(-4,5)});
  for(let i=0;i<43;i++)flakes.push({a:r()*6.28,v:r.in(.6,1.8),x:r.in(-22,22),y:r.in(1,8),time:r.in(8,23),h:r.in(17,67),delay:r.in(0,11),dist:r.in(-109,109),size:r.in(1,4)});
  for(let x=-37;x<=37;x++)bed.push({x,h:round((1-(x/43)**2)*(5+2*sin(x*.34)+r.in(0,4))),u:r(),v:r()});
  for(let i=0;i<17;i++)teeth.push({x:(i%2?-1:1)*r.in(15,36),len:r.in(4,18),w:r.in(2,5)});
  for(let i=0;i<17;i++)dust.push({dir:i%2?-1:1,r:r.in(6,19),d:r.in(32,102),a:r.in(0,6),start:r.in(1,8),end:r.in(18,32),h:r.in(5,24)});
  return {cuts,pieces,chips,bed,teeth,dust,flakes};
});
function ray(f,x,y,u,v,k,a=1){
  if(a<=0)return;
  const steps=max(1,ceil(max(abs(x-u),abs(y-v))));
  for(let i=0;i<=steps;i++)dot(f,mix(x,u,i/steps),mix(y,v,i/steps),C[k],a);
}
function gleam(f,x,y,r,a=1){
  if(r<.75||a<=0)return;
  for(let j=-ceil(r);j<=r;j++){
    const v=clamp(1-abs(j)/r);
    dot(f,x,y+j,C[abs(j)<2?8:6],v*a);dot(f,x+j*.74,y,C[abs(j)<2?8:6],v*a);
  }
  glow(f,x,y,r*2.2,sky,.45*a);
}
// Scan-convert convex planes without subpixel blur.
function face(f,points,c,a=1){
  if(a<=0)return;
  const ys=points.map(v=>v[1]);
  for(let y=max(0,floor(min(...ys)));y<=min(H-1,max(...ys));y++){
    let lo=W,hi=-1;
    for(let j=0;j<points.length;j++){
      const [x1,y1]=points[j],[x2,y2]=points[(j+1)%points.length];
      if((y1>y+.5)===(y2>y+.5))continue;
      const xx=x1+(x2-x1)*(y+.5-y1)/(y2-y1);
      lo=min(lo,xx);hi=max(hi,xx);
    }
    for(let x=max(0,ceil(lo-.5));x<min(W,hi-.5);x++)dot(f,x,y,c,a);
  }
}
function prism(f,p,shine,a){
  const [l,r,q,b]=p,m=[mix(l[0],q[0],.46),mix(l[1],q[1],.46)];
  face(f,p,C[2],a);
  face(f,[l,r,m],C[shine>.3?7:5],a);
  face(f,[r,q,m],C[shine>0?4:3],a);
  face(f,[b,m,q],C[shine>.68?6:4],a);
  face(f,[l,m,b],C[shine<-.4?4:6],a);
  ray(f,...l,...r,shine>0?8:6,a);
  ray(f,...l,...b,7,a*.85);ray(f,...q,...b,2,.82*a);
  ray(f,...m,...q,7,.57*a);
}
function hanging(f,S,n,x,top){
  // Tapered prism with a shifting reflection and thin blue inner fractures.
  const flash=n===18||n===28;
  for(let j=0;j<L;j++){
    const u=j/L,taper=(1-u)**.79;
    const half=(13+1.05*sin(j*.32)+.5*cos(j*1.25))*taper;
    const ix=sin(u*5)*1.15,peak=(n-1)*6.4;
    for(let i=-ceil(half);i<=ceil(half);i++){
      const v=(i-ix)/half;
      if(abs(v)>1.06)continue;
      const z=v+.12*sin(u*5);
      let k=z<-.86?2:z<-.64?5:z<-.58?8:z<-.31?6:z<-.16?4:z<.09?5:z<.47?3:z<.64?4:z<.8?6:2;
      if(j<9+cos(i*.6)*2)k-=1;
      if(abs(z+.44)<.09&&j<57||abs(z-.24)<.045&&j>24)k=7;
      if(abs(j-peak+i*.86)<3&&n<15)k+=3;
      if(flash)k+=k<4?1:2;
      if(j>60&&z<-.12)k+=1;
      dot(f,x+i,top+j,C[clamp(k,1,8)]);
    }
  }
  for(let j=1;j<S.cuts.length-1;j++){
    const [l,m,r]=S.cuts[j],a=n>=25?.85:.4;
    ray(f,x+l[0],top+l[1],x+m[0],top+m[1],7,a);
    ray(f,x+m[0],top+m[1],x+r[0],top+r[1],j%2?2:6,a);
    if(j%2)ray(f,x+m[0],top+m[1],x+r[0]*.38,top+r[1]+8,6,.52);
  }
  ray(f,x-1,top+L-8,x,top+L,8);
  if(n<13)gleam(f,x-9+n*.68,top+5+n*5,8*sin(n*PI/13));
  glow(f,x,top+32,30,blue,.19,.5);
}
function floorIce(f,d){
  if(d<0||d>43)return;
  const size=1-(1-clamp((d+1)/10))**3,fade=1-smooth(18,43,d);
  for(let i=-58;i<=58;i++){
    const m=1-abs(i)/59,h=(sin(i*131.57+sin(i*3.82)*5.1)*.5+.5),alpha=fade*clamp((size-1+m)*10);
    if(alpha<.01)continue;
    const top=round((h*5+2)*m);
    for(let j=-top;j<=(.45*m+.55)*8;j++)dot(f,X+i,Y+j,C[j===-top?7:j<=2?5:j<5?3:2],alpha*(j<4?.76:.46));
    if(h>.73)ray(f,X+i,Y,X+i*(1.04+.13*h),Y-(top+1)*(1.22+.9*sin(i)),6,alpha*(1-smooth(14,27,d)));
  }
  if(d<11){
    const k=d/11,r=10+69*(1-(1-k)**3);
    for(let j=0;j<860;j++){
      const a=2*PI*j/860;
      if(sin(a*11+.7)<k*2-1.22)continue;
      for(let y=0;y<1+4*(1-k);y++)dot(f,round(X+r*cos(a)),round(Y+r*.18*sin(a))+y,C[y?4:7],(1-k)*(y?.5:1));
    }
  }
}
function burst(f,S,d){
  floorIce(f,d);
  for(const p of S.dust){
    const t=(d-p.start)/(p.end-p.start);
    if(t<0||t>=1)continue;
    const x=X+p.dir*p.d*(1-(1-t)**3),y=Y-2-p.h*t,r=p.r*sin(PI*t)**.64;
    for(let j=-ceil(r*.74);j<r*.74;j++)for(let i=-ceil(r);i<=r;i++){
      const q=i/r,v=j/r*1.4,g=.10*sin(p.a+q*7+v*3-t*5)+.13*cos(v*9+t*6);
      const a=1-(q*q+v*v)+g;
      if(a>0&&y+j<=Y+2)dot(f,x+i,y+j,C[a<.32?6:v<-.1?5:3],(.16+.25*a)*sin(PI*t)**.6);
    }
  }
  if(d>=1&&d<=13){
    const q=(d-1)/12;
    glow(f,X,Y-12,65,blue,.29*sin(q*PI),.47);
  }
  const G=1.76;
  d+=.66*(1-smooth(0,3,d));
  for(const p of S.pieces){
    if(d>=p.end)continue;
    const start=L-p.y,land=(p.rise+Math.sqrt(p.rise*p.rise+2*G*(start-3)))/G;
    const dt=max(0,d-land),time=min(d,land);
    const bounce=max(0,dt*(G*land-p.rise)*.33-G*dt*dt/2);
    const fade=1-smooth(p.end-10,p.end,d),shrink=1-.82*smooth(p.end-16,p.end,d);
    const a=p.spin*(time+.52*min(dt,5)),c=cos(a),s=sin(a);
    const dx=(1-Math.exp(-d*.092))*p.range;
    const x=X+p.x+dx,y=Y+p.depth*smooth(0,8,d)-start-p.rise*time+G*time*time/2-bounce;
    const open=.4+.6*abs(cos(a*.8));
    const poly=p.points.map(([u,v])=>[x+(u*c*open-v*s)*shrink,y+(u*s*open+v*c)*shrink]);
    prism(f,poly,cos(p.phase+a),fade);
    if(abs(land-d)<.9)gleam(f,x,Y-1,5,fade);
  }
  for(const p of S.chips){
    const t=d-p.delay;if(t<0||t>=p.end)continue;
    const u=(p.vy+Math.sqrt(p.vy*p.vy+2*G*p.y))/G,after=max(t-u,0);
    const x=X+p.x+p.vx*(1-Math.exp(-.072*t))/.072;
    const y=Y+p.depth-(t<u?p.y+p.vy*t-G*t*t/2:max(0,(G*u-p.vy)*.35*after-G*after*after/2));
    const a=p.a+p.spin*min(t,u+3),b=p.length*(1-smooth(p.end*.5,p.end,t)),dx=cos(a)*b,dy=sin(a)*b;
    if(b<.5)continue;
    face(f,[[x-dx,y-dy],[x+dx,y+dy],[x-dy*.44,y+dx*.44]],C[5]);
    ray(f,x-dx,y-dy,x+dx,y+dy,7);
  }
  for(const p of S.flakes){
    const t=(d-p.delay)/p.time;
    if(t<0||t>1)continue;
    const x=X+p.dist*(1-(1-t)**2.4),y=Y-5-p.h*t*(2-t)+9*t*t;
    const size=p.size*sin(PI*t)**2;
    if(p.size>3.1)gleam(f,x,y,size*1.5);
    else dot(f,x,y,C[7],sin(t*PI));
  }
  if(d<11){
    const k=(1-d/11)**2;
    glow(f,X,Y-28,62,blue,.62*k,.9);
    glow(f,X,Y-5,53,sky,.64*k,.31);
    gleam(f,X,Y-4,18*k,.87);
  }
}
export function render(n,seed=4){
  const f={w:W,h:H,color:new Uint32Array(W*H),light:new Uint32Array(W*H)};
  if(n<0||n>=73)return f;
  const S=setup(seed),d=n-impact,ra=1-smooth(57,72,n);
  // Shadow at the target, then a drip falling just before the main fracture.
  if(n>=9&&d<2){
    const w=5+16*smooth(13,29,n);
    for(let x=-ceil(w);x<=w;x++)for(let j=-2;j<=2;j++)dot(f,X+x,Y+j,C[1],clamp(1-(x/w)**2-j*j/8)*.8);
  }
  if(n<19){
    const t=max(0,n/30-.16),y=ROOT+L+4+40*t+855*t*t;
    if(y<=Y){
      const r=1+smooth(1,5,n)*2;
      face(f,[[X,y-6],[X+r,y],[X,y+r],[X-r,y]],C[5],min(1,n/4));
      dot(f,X-1,y,C[8]);
    }
  }
  if(d<0){
    const top=ROOT+950*max(0,n/30-.64)**2;
    const shake=n>9&&n<18?(n%2?1:-1)*(n>14?2:1):0;
    if(n>20)for(const [i,b] of [[-8,4],[0,6],[8,3]])ray(f,X+i,top-min(54,(n-20)*b),X+i,top+4,5,.7);
    hanging(f,S,n,X+shake,round(top));
  }else burst(f,S,d);
  if(ra>0){
    for(const p of S.teeth){
      face(f,[[X+p.x-p.w,ROOT-3],[X+p.x+p.w,ROOT-3],[X+p.x,ROOT+p.len]],C[3],ra);
      ray(f,X+p.x-p.w+1,ROOT-2,X+p.x,ROOT+p.len,6,ra);
    }
    for(const p of S.bed){
      for(let j=0;j<p.h;j++)dot(f,X+p.x,ROOT-j,C[j===p.h-1?8:j>=p.h-3?6:j<2?2:p.u>.6?4:5],ra);
      if(p.u>.85)dot(f,X+p.x,ROOT-p.h-1,C[7],ra);
      if(n>=18&&abs(p.x)<14)for(let i=0;i<2+p.v*4;i++)dot(f,X+p.x,ROOT+i,C[i>p.v*3?6:4],ra);
    }
    glow(f,X,ROOT,36,blue,.26*ra,.55);
    if(n>=18&&n<23){gleam(f,X-4,ROOT+1,12*(23-n)/5);glow(f,X,ROOT,32,sky,.42*(23-n)/5);}
  }
  for(const p of S.flakes){
    const age=n-(p.delay+9);
    if(age<=0||age>p.time)continue;
    const k=age/p.time,x=X+p.x+p.v*age*.5*cos(p.a),y=ROOT+p.y+p.h*k*k*.85;
    dot(f,x,y,C[6],sin(PI*k));
    if(p.size>3.4)gleam(f,x,y,2.8*sin(PI*k));
  }
  return f;
}
