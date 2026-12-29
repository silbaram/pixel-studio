// A second drawing of lightning/plasma-ball, twice as fine, from its own code: nothing is scaled up from the old frames.
// Place, violet palette, the globe on its dark flared stand and the three second loop are the original's. The discharges
// are new: each lives for a while only. It strikes from the core to one place on the inside of the glass, is bent by the
// gas, forks, climbs with the warm gas while its foot feels its way over the glass, lets go, and strikes somewhere else.
// All of it is laid out in space, on a real sphere: a foot on the near glass is a star seen from the front, one at the
// side a flat smear, one behind is dim and is hidden by the core. The feet are the lamps for glass, collar and stand.
// 90 frames; every life begins and ends inside the loop, wherever the loop is cut.
import {clamp,dice,glow,grain,keep,mix,smooth} from '../remake-1/relief-forge.js';
import {dot,over,ramp} from '../remake-2/quiet-ink.js';

const W=224,H=208,OX=112,OY=192,T=90,TAU=Math.PI*2,{sin,cos,floor,ceil,min,max,abs,sqrt,hypot,atan2,exp,PI}=Math;
const GX=OX,GY=OY-110,R=48,IN=R-1.5,CORE=8.5,STEP=256/T;
const C=ramp('#1a0828 #3b0f5e #6a1d9c #a03ad6 #d46cf2 #f2a8ff #ffe2ff #ffffff'),B=ramp('#0d0b12 #17131f #231d2d #342b43 #4b3f60 #6b5c87 #8f7db0');
const LIT=ramp('#1c0f2c #33194f #552878 #8240ab #b565d8 #e59cf6'),VIOLET=[160,58,214],PINK=[212,108,242];
const unit=v=>{const l=hypot(...v)||1;return v.map(q=>q/l);},cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];

const LIVES=17;
const plan=keep(seed=>{
  const roll=dice(seed,611);
  // Directions are dealt out so that no side of the globe stays empty; the steps between them never repeat a spoke.
  const lives=Array.from({length:LIVES},(_,i)=>({
    at:(i+roll.in(-.35,.35))*T/LIVES,life:roll.in(34,50),a:i*2.399+roll.in(-.3,.3),z:(i%5<3?1:-1)*roll.in(.08,.72),wander:roll.in(.3,.6)*(roll()<.5?-1:1),
    u:roll()*256,v:roll()*256,bow:roll.in(8,15),power:roll.in(.78,1),
    forks:Array.from({length:2},(_,k)=>({from:roll.in(.34,.74),side:(k%2?-1:1)*roll.in(.3,.56),deep:roll.in(-.4,.4),on:roll.in(.02,.4),off:roll.in(.62,1),u:roll()*256})),
    rays:Array.from({length:7},(_,k)=>({a:(k+roll.in(-.35,.35))/7*TAU,l:roll.in(.11,.27),u:roll()*256})),
  }));
  return {lives,p:roll()*TAU,u:roll()*256};
});

// The stand is turned on a lathe and seen a little from above. It never moves, so it is cast once.
const stand=(()=>{
  const S=.17,K=sqrt(1-S*S),z=new Float32Array(W*H).fill(-1e6),nx=new Float32Array(W*H),ny=new Float32Array(W*H),nz=new Float32Array(W*H),up=new Float32Array(W*H),turn=new Float32Array(W*H);
  const at=[[0,32],[2.4,33],[4,32.4],[5.4,30.2],[7,28.6],[9,28],[22,24.6],[36,20.8],[46,18.4],[50,17.6],[52,17.8],[53,19.6],[55,20.4],[57,19.6],[58,17.4],[60,16.4],[62.4,16.6],[64,15.8],[64.4,14.4],[62.6,13]];
  for(let k=0;k<at.length-1;k++){
    const [y0,r0]=at[k],[y1,r1]=at[k+1],long=hypot(y1-y0,r1-r0),m=ceil(long*2.5),Ny=(r0-r1)/long,Nr=(y1-y0)/long;
    for(let j=0;j<=m;j++)for(let q=0;q<=260;q++){
      const Y=mix(y0,y1,j/m),r=mix(r0,r1,j/m),f=(q/260-.5)*PI*1.3,s=sin(f),c=cos(f),x=floor(OX+r*s),y=floor(OY-2-Y*K+r*c*S),i=y*W+x,d=r*c*K+Y*S;
      if(d<=z[i]||c<0)continue;
      z[i]=d;nx[i]=s*Nr;ny[i]=-(Ny*K-c*Nr*S);nz[i]=c*Nr*K+Ny*S;up[i]=Y;turn[i]=f;
    }
  }
  const cells=[];for(let i=0;i<W*H;i++)if(z[i]>-1e5)cells.push(i);
  return {z,nx,ny,nz,up,turn,cells};
})();

const NEAR=new Float32Array(W*H),FAR=new Float32Array(W*H);
// A spot of charge: strongest in its middle, `w` wide. The strongest that falls on a cell stays.
function spark(x,y,z,w,power){
  const buf=z>=-2?NEAR:FAR,x0=max(0,floor(x-w)),x1=min(W-1,floor(x+w)),y0=max(0,floor(y-w)),y1=min(H-1,floor(y+w));
  for(let j=y0;j<=y1;j++)for(let i=x0;i<=x1;i++){const v=power*(1-hypot(i+.5-x,j+.5-y)/w),k=j*W+i;if(v>buf[k])buf[k]=v;}
}
function thread(P,w,power){
  for(let j=0;j<P.length-1;j++){
    const a=P[j],b=P[j+1],m=max(1,ceil(hypot(b[0]-a[0],b[1]-a[1])*1.4));
    for(let q=0;q<m;q++){const k=q/m,u=(j+k)/(P.length-1);spark(mix(a[0],b[0],k),mix(a[1],b[1],k),mix(a[2],b[2],k),w(u),power(u));}
  }
}

export function render(n,seed=6){
  n=((floor(n)%T)+T)%T;
  const out={w:W,h:H,color:new Uint32Array(W*H),light:new Uint32Array(W*H)},S=plan(seed),ph=n/T*TAU,inks=out.color,pulse=.88+.07*sin(ph*6)+.05*sin(ph*11+S.p);
  NEAR.fill(0);FAR.fill(0);
  const feet=[];
  for(const b of S.lives){
    const age=((n-b.at)%T+T)%T;if(age>=b.life)continue;
    const k=age/b.life,strike=smooth(-.6,2.6,age),let_go=smooth(b.life-7,b.life,age),noise=(u,v)=>grain(b.u+u,b.v+v)*2-1;
    // Where its foot stands: it drifts, and the warm gas carries it up.
    const lift=((-PI/2-b.a+PI*3)%TAU+TAU)%TAU-PI,a=b.a+clamp(lift,-1,1)*.3*k+b.wander*(k-.4)+.2*noise(age*.8,40),z=clamp(b.z+.22*noise(90,age*.7),-.78,.78),flat=sqrt(1-z*z);
    const E=[cos(a)*flat,sin(a)*flat,z],T1=unit(cross(E,[.18,.1,1])),T2=cross(E,T1),flick=.86+.14*noise(age*9,120),power=b.power*flick*(z<0?.82:1);
    const reach=strike,M=30,P=[];
    // The way of a discharge at u from core to glass. Slow bends travel outward along it, small ones run faster.
    const way=(u,E,T1,T2,b,w)=>{
      const N=(u,v)=>grain(b.u+u,(b.v??0)+v)*2-1,r=mix(CORE-2,IN,u),free=sin(PI*u)**.75,fine=min(1,u*7,(1-u)*6+.15);
      const p=w*free*N(u*36-age*1.5,age*.7)+2.9*fine*N(u*100-age*2.6,60+age*1.1)+1.2*fine*N(u*210+30,150+age*4.2),q=w*.8*free*N(u*34+128-age*1.3,age*.8+128)+2*fine*N(u*96+70,200-age*1.3);
      return [GX+E[0]*r+T1[0]*p+T2[0]*q,GY+E[1]*r+T1[1]*p+T2[1]*q-4.5*free*(1-abs(E[1])),E[2]*r+T1[2]*p+T2[2]*q];
    };
    for(let j=0;j<=M;j++){const u=j/M;if(u>reach)break;P.push(way(u,E,T1,T2,b,b.bow));}
    // It lets go at the glass first, and what is left breaks up toward the core.
    const alive=u=>let_go>0?(u>1.1-let_go*.75||grain(b.u+u*150,b.v+77)<let_go*.95?0:1-let_go*.35):1;
    thread(P,u=>1.75+.9*(1-smooth(0,.2,u))+.75*smooth(.8,1,u),u=>alive(u)*power*(.74+.24*(1-smooth(0,.25,u))+.22*smooth(.7,1,u)+.16*noise(u*70-age*7,30)));
    const foot=(E,T1,T2,s,rays)=>{
      const F=[GX+E[0]*IN,GY+E[1]*IN,E[2]*IN];
      feet.push({E,s,F});
      // It spreads over the glass: rays that lie on the sphere and creep about.
      for(const y of rays){
        const long=y.l*(.55+.75*grain(y.u,age*3.1+y.u))*(.6+.4*s),m=ceil(long*R*1.3),Q=[];
        for(let j=0;j<=m;j++){
          const t=long*j/m,g=y.a+.5*(grain(y.u+age*1.2,9)-.5)+1.5*(grain(y.u+j*4.5,age*2.4+y.u)-.5)*j/m,c=cos(g)*sin(t),d=sin(g)*sin(t),e=cos(t);
          Q.push([0,1,2].map(q=>E[q]*e+T1[q]*c+T2[q]*d));
        }
        thread(Q.map(v=>[GX+v[0]*IN,GY+v[1]*IN,v[2]*IN]),()=>1.55,u=>s*(.92-.62*u));
      }
      for(let q=0;q<10;q++){const c=cos(q*.628)*.032,d=sin(q*.628)*.032;spark(GX+(E[0]+T1[0]*c+T2[0]*d)*IN,GY+(E[1]+T1[1]*c+T2[1]*d)*IN,E[2]*IN,2.3,s*1.12);}
    };
    if(reach>=1&&let_go<.3)foot(E,T1,T2,power*(age<5?1.12:1)*(1-let_go*2),b.rays);
    // Forks: they leave the stem at a slant, with a foot of their own if they get so far.
    for(const f of b.forks){
      if(k<f.on||k>f.off||let_go>.2||reach<1)continue;
      const grow=smooth(0,.09,k-f.on),fade=1-smooth(-.09,0,k-f.off),side=f.side*(1.5-f.from)*(1+.25*noise(f.u,age*.9)),V=unit([0,1,2].map(q=>E[q]+T1[q]*side+T2[q]*(f.deep+.12*noise(age,f.u)))),V1=unit(cross(V,[.18,.1,1])),V2=cross(V,V1);
      const A=way(f.from,E,T1,T2,b,b.bow),Q=[],m=16;
      for(let j=0;j<=m;j++){const u=j/m;if(u>grow)break;const p=way(f.from+(1-f.from)*u,V,V1,V2,{u:f.u,v:b.v},9),near=smooth(0,.8,u),bend=sin(PI*u)*(4.5*noise(f.u+u*46-age*1.4,age*.8)+2.4*noise(f.u+u*120-age*2,90));Q.push([0,1,2].map(q=>mix(A[q]+(IN*(1-f.from)*u)*E[q],p[q],near)+E[q]*bend*.5+T2[q]*bend*.7+T1[q]*bend*.5));}
      thread(Q,u=>1.5+.3*(1-u),u=>fade*power*(.72-.16*u+.14*noise(u*60-age*6,f.u)));
      if(grow>=1&&fade>.6)foot(V,V1,V2,power*.68*fade,b.rays.slice(0,4));
    }
    // Hairs that end in the gas.
    for(let q=0;q<4;q++){
      const u=.24+.17*q+.05*noise(q*40,age),on=grain(b.u+q*50,b.v+age*3.4);if(on<.5||u>reach||let_go>.1)continue;
      const A=way(u,E,T1,T2,b,b.bow),s=(q%2?1:-1)*(.7+.5*noise(q*31,age*1.5)),long=6+11*(on-.5),Q=[0,.33,.66,1].map(t=>{const w=1.6*noise(t*40+q*20,age*3);return [0,1,2].map(i=>A[i]+(E[i]*cos(s)+T1[i]*sin(s))*long*t+T1[i]*w*t);});
      thread(Q,()=>1.35,t=>power*(.52-.34*t));
    }
  }

  // 1. Glass and gas. The light that a foot throws on the glass about it is worked out on the sphere, front and back.
  const y0=GY-R-3,y1=GY+R+3,x0=GX-R-3,x1=GX+R+3,turn=n*STEP;
  for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){
    const dx=(x+.5-GX)/R,dy=(y+.5-GY)/R,q=hypot(dx,dy),i=y*W+x;if(q>=1)continue;
    const Z=sqrt(1-q*q),g=grain(x*1.5+S.u+6*sin(ph+y*.06),y*1.9+turn);let near=0,far=0;
    for(const f of feet){
      const c=f.E[0]*dx+f.E[1]*dy,m=c+f.E[2]*Z,b=c-f.E[2]*Z;
      if(m>.86)near+=f.s*((m-.86)/.14)**2;if(b>.86)far+=f.s*((b-.86)/.14)**2;
    }
    over(inks,i,C[q>.9?1:0],.2+.1*q+.38*q**6);
    const mist=.62*(1-q)+.5*(g-.5)+far*.42;
    if(mist>.66)over(inks,i,C[2],.2);else if(mist>.48)over(inks,i,C[2],.13);else if(mist>.3)over(inks,i,C[1],.16);
    if(near+(g-.5)*.25>.5)over(inks,i,C[3],.26);else if(near+(g-.5)*.25>.2)over(inks,i,C[2],.3);
  }
  // The far wall of the glass gives back a dim, bent picture of the core.
  for(let k=0;k<=40;k++){const a=.42+k/40*.95,r=R-9+1.2*sin(k*.5),g=grain(k*5+S.u,60);if(g>.32)dot(out,GX+cos(a)*r,GY+sin(a)*r,C[2],.7);}

  // 2. Discharges behind the core, the core, discharges before it.
  const ink=(buf,set)=>{for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){const i=y*W+x,v=buf[i];if(v<=.1)continue;for(const [t,c,a] of set)if(v>t){over(inks,i,c,a);break;}}};
  ink(FAR,[[.66,C[5],.9],[.46,C[4],.85],[.27,C[3],.8],[.1,C[2],.6]]);
  for(let y=-11;y<=11;y++)for(let x=-11;x<=11;x++){
    const d=hypot(x+.5,y+.5),r=CORE+.5*sin(ph*6);if(d>r+1.6)continue;
    const z=sqrt(max(0,1-(d/r)**2)),lit=(-x*.55-y*.72)/r*.5+z*.42,g=grain(x*5+S.u+turn*2,y*5+turn*3),v=lit+(g-.5)*.5,i=(GY+y)*W+GX+x;
    over(inks,i,d>r?C[2]:C[v>.74?7:v>.5?6:v>.2?5:v>-.08?4:3],d>r?.75:1);
  }
  ink(NEAR,[[.86,C[7],1],[.6,C[6],1],[.42,C[5],1],[.27,C[4],.95],[.16,C[3],.8],[.1,C[2],.5]]);

  // 3. The glass before it all: its edge is thick, dark outside, and bright only where something lights it.
  for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){
    const dx=x+.5-GX,dy=y+.5-GY,d=hypot(dx,dy),i=y*W+x;if(d>R+2||d<R-6)continue;
    const a=atan2(dy,dx);let s=0;for(const f of feet){const m=(f.E[0]*dx+f.E[1]*dy)/d;if(m>.8)s+=f.s*((m-.8)/.2)**2;}
    const sky=smooth(.35,1,cos(a+2.36)),low=smooth(.6,1,cos(a-.8)),v=.16+.42*sky+.34*low+.62*min(1.1,s)+(grain(a*40.74,S.u+turn)-.5)*.16;
    if(d>R+1)over(inks,i,C[1],.92);
    else if(d>R-.4)over(inks,i,C[v>.98?6:v>.7?5:v>.48?4:v>.24?3:2],1);
    else if(d>R-1.7)over(inks,i,C[v>.86?4:v>.5?3:1],v>.5?.8:.6);
    else if(d>R-5&&d<R-3.8&&v>.56)over(inks,i,C[v>.9?4:3],.55);
  }
  // A window stands on it, high on the left, bent by the ball, with a cross bar; its pale double lies low on the right.
  for(let y=-R;y<R;y++)for(let x=-R;x<R;x++){
    const X=(x+.5)/R,Y=(y+.5)/R,q=X*X+Y*Y;if(q>=.93)continue;
    const Z=sqrt(1-q),a=X*-.61+Y*-.66+Z*.44;
    if(a>.72){
      const u=(X*.735-Y*.678)/(a+.25),v=(X*.3+Y*.323+Z*.9)/(a+.25)-.02,i=(GY+y)*W+GX+x;
      if(abs(u)<.31&&v>.0&&v<.36&&abs(u+.05)>.022){const hot=v<.1+.05*u;over(inks,i,hot?C[7]:C[5],hot?.88:v<.2?.42:.2);}
    }
    const b=X*.62+Y*.68+Z*.39;
    if(b>.8){const u=(X*.739-Y*.674)/b,v=(X*.27+Y*.28-Z*.92)/b;if(abs(u)<.3&&v>-.33&&v<-.12&&abs(u)>.02)over(inks,(GY+y)*W+GX+x,C[4],v>-.2?.42:.2);}
  }
  dot(out,GX-R*.42,GY-R*.64,C[7]);dot(out,GX-R*.42+1,GY-R*.64,C[6],.8);

  // 4. The stand, over the foot of the globe. A still light from the left shows its form; the feet above light the rest.
  const {nx,ny,nz,z,up,turn:around,cells}=stand;
  for(const i of cells){
    const x=i%W,y=i/W|0,Y=up[i],f=around[i];let hot=0;
    for(const l of feet){const dx=l.F[0]-x,dy=l.F[1]-y,dz=l.F[2]*.8+6-z[i],d=hypot(dx,dy,dz),c=(nx[i]*dx+ny[i]*dy+nz[i]*dz)/d;if(d<92)hot+=l.s*(1-d/92)**2*max(0,c*.8+.2);}
    const cx=GX-x,cy=GY-y,d=hypot(cx,cy,z[i]);hot+=1.5*pulse*max(0,(nx[i]*cx+ny[i]*cy-nz[i]*z[i])/d*.8+.12)*(1-min(1,d/150))**2;
    let v=.12+.5*max(0,nx[i]*-.62+ny[i]*-.42+nz[i]*.42)+(grain(f*40+90,Y*1.3)-.5)*.05;
    // Polish: one streak follows the flare, a thin one answers it on the far side.
    const shine=exp(-(((f+.62)/.13)**2)),edge=exp(-(((f-1.18)/.07)**2));
    if(Y>8&&Y<51)v+=.36*shine*(.75+.25*Y/50)+.22*edge;else v+=.3*shine;
    if(abs(Y-9.4)<.8||abs(Y-51)<.9||abs(Y-58.6)<.7)v-=.2;
    const e=v+hot*.4;
    inks[i]=hot>.34&&e>.3?LIT[clamp(floor((v*.5+hot*.95-.22)*6),0,5)]:B[clamp(floor(e*7.4),0,6)];
  }
  // The small lamp on it.
  for(const [x,y,c] of [[0,0,7],[1,0,5],[0,1,5],[1,1,4],[-1,0,1],[-1,1,1],[0,-1,1],[1,-1,1],[2,0,2],[2,1,2],[0,2,3],[1,2,3]])dot(out,OX+17+x,OY-20+y,C[c]);
  glow(out,OX+18,OY-19,8,PINK,.4);

  // 5. Light: some in the gas, some at every foot, a little on the floor. The forms keep their colours.
  glow(out,GX,GY,78,VIOLET,.2*pulse);glow(out,GX,GY,30,PINK,.34*pulse);
  for(const f of feet)glow(out,f.F[0],f.F[1],f.E[2]<0?15:21,PINK,.3*f.s*(f.E[2]<0?.45:1));
  glow(out,OX,OY-2,84,VIOLET,.2*pulse,.2);
  return out;
}
