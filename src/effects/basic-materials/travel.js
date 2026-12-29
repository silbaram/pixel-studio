// Sphere, trail and glow: what flies or stands and goes on for as long as it is asked to.
import {BRUSHES} from '../assembly/generated/kit.js';
import {TAU,clamp,grain,mix,smooth} from './bench.js';

const {soft}=BRUSHES,{abs,asin,atan2,ceil,cos,exp,floor,hypot,max,min,round,sin,sqrt,PI}=Math;
// a swelling that comes fast and leaves slowly, -1 to 1
const swell=u=>{const p=u-floor(u);return p<.26?smooth(0,.26,p)*2-1:1-2*smooth(.26,1,p);};

/** The skin of a ball of energy: heat that wells up under a rolling surface, white where it is deepest, dark round its lower side. */
export function skin(x,X,Y,R,{core=1,motion=1,top=8,rough=.05}={}){
  const M=ceil(R*1.2);
  for(let j=-M;j<=M;j++)for(let i=-M;i<=M;i++){
    const d=hypot(i+.5,j+.5),eu=(i+.5)/d,ev=(j+.5)/d,rim=1+rough*(x.gust(eu*22+60,ev*22+20,18*motion,9*motion)*2-1),D=d/(R*rim);
    if(D>1)continue;
    const z=sqrt(1-D*D),a=asin(clamp((i+.5)/R/rim,-1,1)),c=asin(clamp((j+.5)/R/rim,-1,1));
    const m=x.gust(a*15+80,c*15+40,-150*motion,34*motion),v=x.gust(a*27,c*27+9,-190*motion,-60*motion),low=max(0,.42*eu+.72*ev);
    let e=1.1+z*2.9+(m-.5)*6.6+(v-.5)*5.4-low*D**2*3;if(e>6.4)e=6.4+(e-6.4)*.35;
    if(core>0){const h=hypot(i+.5+R*.14,j+.5+R*.16)/(R*.46*core);e=max(e,8.6-h*h*2.8+(m-.5)*1.6);}
    if(D>.88)e=min(e,low>.2?1.2:4.4);
    x.put(X+i,Y+j,clamp(e,0,top));
  }
}
function satellites(x,B,front){
  const {o}=x,N=o.satellites;if(!N)return;
  const way=u=>[x.X+B*1.7*cos(u),x.Y+B*(.72*sin(u)-.32*cos(u))];
  for(let i=0;i<N;i++){
    const a=(x.turns(.48*o.motion,N)+i/N)*TAU;if(sin(a)>=0!==front)continue;
    const r=max(1.6,B*(front?.15:.1)),dim=front?0:1.8,P=Array.from({length:15},(_,k)=>way(a-(14-k)*.075));
    x.thread(P,u=>r*.72*u**1.6,u=>1+u*4.4-dim);
    const [X,Y]=way(a);x.blob(X,Y,r,3.6-dim);x.blob(X-r*.15,Y-r*.18,r*.72,6-dim);x.blob(X-r*.25,Y-r*.3,r*.34,8-dim);
    if(o.glow)x.halo(X,Y,r*5,.3*o.glow*(front?1:.6));
  }
}
export const bodies=[
  // a ball of energy with three crescents that run round it
  x=>{
    const {o,X,Y}=x,R=o.radius*2*(1+o.pulse*.14*swell(x.turns(2.2*o.pulseSpeed))),core=o.coreSize/100;
    satellites(x,R,false);
    const arcs=near=>{for(let k=0;k<3;k++){
      const long=1.75-k*.35,r=R*(1.2+k*.085)+1.5,from=(x.turns(.62*o.motion)+k/3)*TAU,flat=.93-k*.05;
      const P=[];for(let i=0;i<=26;i++){const a=from+long*i/26;P.push([X+cos(a+k)*r,Y+sin(a+k)*r*flat]);}
      if((k===2)!==near)continue;
      x.thread(P,u=>(R*.05+.7)*sin(PI*min(1,u*.98+.02)**1.9)**.8,(u,s)=>1.4+u*5.4-abs(s+.2)*1.3);
      const [a,b]=P[25];x.blob(a,b,max(.7,R*.045),8);
    }};
    arcs(false);skin(x,X,Y,R,{core,motion:max(.02,o.motion)});arcs(true);
    // sparks that come off the rim and are left behind
    for(let i=0;i<7;i++){const q=x.turns(.9*o.motion+.02,1)+i/7,u=q-floor(q),a=i*2.4+1,r=R*(1.02+u*.55);if(o.motion&&u<.8)x.blob(X+cos(a)*r-u*R*.35,Y+sin(a)*r-u*R*.2,u<.35?1:.6,6.4-u*6);}
    satellites(x,R,true);
    x.halo(X,Y,R*2.3,.62*o.glow);
  },
  // a crystal that rocks round its long axis, so that its faces take the light one after another
  x=>{
    const {o,X,Y,b,f}=x,R=o.radius*2*(1+o.pulse*.05*swell(x.turns(2.2*o.pulseSpeed))),core=o.coreSize/100,rock=.62*sin(x.turns(.8*max(.02,o.motion))*TAU);
    satellites(x,R,false);
    const uneven=[1,.84,1.08,.9,1.02,.8],rings=[[-1.4,.05],[-.98,.44],[-.36,.86],[.42,.55],[1.46,.02]];
    const V=rings.map(([p,r],k)=>uneven.map((g,i)=>{const a=rock+.35+(i+(k%2)*.18)*TAU/6;return [p*R,cos(a)*r*g*R,sin(a)*r*g*R];}));
    const seen=[];
    for(let k=0;k<4;k++)for(let i=0;i<6;i++){
      const P=[V[k][i],V[k+1][i],V[k+1][(i+1)%6],V[k][(i+1)%6]],p=P[2].map((v,n)=>v-P[0][n]),q=P[3].map((v,n)=>v-P[1][n]);
      let nx=p[1]*q[2]-p[2]*q[1],ny=p[2]*q[0]-p[0]*q[2],nz=p[0]*q[1]-p[1]*q[0];const my=(P[0][1]+P[2][1])/2,mz=(P[0][2]+P[2][2])/2;
      if(ny*my+nz*mz<0){nx=-nx;ny=-ny;nz=-nz;}const l=hypot(nx,ny,nz)||1;if(nz/l<.02)continue;
      seen.push({P,l:(-.36*nx-.74*ny+.5*nz)/l,k,i});
    }
    // the gleam runs from the root to the tip and then rests
    const g=x.turns(.8)%1,at=mix(-1.7,2.6,g)*R;
    for(const {P,l,k} of seen){const base=clamp(2.4+l*4.6+(k===3?.4:0),.4,6.1);
      b.poly(f,P.map(([a,c])=>[X+a,Y+c]),(i,j)=>{const s=i-X+(j-Y)*.5,lean=(s-at)/(R*.16),deep=grain(i*.9+7,j*2.2)*1.1-.5;return x.ink(base+deep+(abs(lean)<1?2.2*(1-abs(lean)):0));});}
    // the heart: a second, smaller crystal seen through the faces
    if(core>0){const k=min(1.25,core<=1?core:1+(core-1)*.53),c=cos(rock*1.3);
      b.poly(f,[[-.62*k,.02],[-.3*k,-.3*k*c],[.82*k,-.03],[-.24*k,.26*k]].map(([a,d])=>[X+a*R,Y+d*R]),(i,j)=>x.ink((j-Y)<-.02*R?7.6:6.4));}
    for(const {P,l} of seen)if(l>.02)x.thread([P[0],P[1]].map(([a,c])=>[X+a,Y+c]),()=>.4,u=>6.4+l*1.8);
    for(const {P,l,k} of seen)if(l<-.15&&k>0)x.thread([P[0],P[1]].map(([a,c])=>[X+a,Y+c]),()=>.4,()=>.6);
    if(g>.5&&g<.72)x.glint(X+1.44*R,Y,R*.36*sin(PI*(g-.5)/.22));
    // cold dust that comes off the root
    for(let i=0;i<9;i++){const q=x.turns(.85)+i*.381,u=q-floor(q),a=(i%2?1:-1)*(.12+.5*((i*.618)%1));if(sin(u*21+i)<-.3)continue;x.blob(X-R*(1.05+u*1.25),Y+R*a*(1+u*.7),u<.4&&i%3===0?1.1:.6,6.6-u*4.6);}
    satellites(x,R,true);
    x.halo(X+R*.1,Y,R*2,.55*o.glow,1.3);
  },
  // a star with bevelled arms that keeps its light while it turns
  x=>{
    const {o,X,Y,b,f}=x,R=o.radius*2*(1+o.pulse*.14*swell(x.turns(2.2*o.pulseSpeed))),core=o.coreSize/100,turn=x.turns(.32*o.motion,3)*TAU;
    satellites(x,R,false);
    for(let i=0;i<6;i++){const a=-x.turns(.2*o.motion,3)*TAU+(i+.5)*TAU/6,m=1.5+.3*sin(x.turns(1.1)*TAU+i*2.1);x.needle(X,Y,a,R*.5,R*m*1.12,R*.065+.5,{hot:6,cool:2.6});}
    const faces=[];
    for(let i=0;i<6;i++){
      const a=turn+i*TAU/6,long=i%2?1.18:1.46,tip=[cos(a)*long*R,sin(a)*long*R,0];
      for(const s of [-1,1]){const c=a+s*TAU/12,inner=[cos(c)*.52*R,sin(c)*.52*R,.1*R];
        let nx=tip[1]*(inner[2]-.62*R)+.62*R*inner[1],ny=-.62*R*inner[0]-tip[0]*(inner[2]-.62*R),nz=tip[0]*inner[1]-tip[1]*inner[0];if(nz<0){nx=-nx;ny=-ny;nz=-nz;}
        const l=hypot(nx,ny,nz);faces.push([[[0,0],tip,inner],(-.5*nx-.74*ny+.42*nz)/l,a]);}
    }
    for(const [P,l] of faces){const e=clamp(2.7+l*4.8,.3,6.4);b.poly(f,P.map(([p,q])=>[X+p,Y+q]),(i,j)=>{const d=hypot(i-X,j-Y)/R;return x.ink(e+1.2*max(0,.8-d)+(grain(i*1.3,j*1.3)-.5)*.9);});}
    for(let i=0;i<6;i++){const a=turn+i*TAU/6,long=i%2?1.18:1.46,up=-.5*cos(a)-.74*sin(a);x.thread([[X,Y],[X+cos(a)*long*R,Y+sin(a)*long*R]],u=>u<.55?.7:.4,u=>7.2-u*1.4+up*.8);}
    if(core>0){x.blob(X,Y,R*.42*core,6);x.blob(X,Y,R*.35*core,7);x.blob(X,Y,R*.26*core,8);}
    for(let i=0;i<5;i++){const q=x.turns(.85)+i*.4,u=q-floor(q),a=i*2.4+.7,r=R*(1.5+.35*((i*.618)%1));if(u<.5)x.glint(X+cos(a)*r,Y+sin(a)*r*.9,R*.2*sin(PI*u*2),8,5);}
    satellites(x,R,true);
    x.halo(X,Y,R*2.5,.62*o.glow);
  }
];

// ---- trails. They hang on what flies at (0,0) and lie to the left of it.
const bendOf=(x,B=x.o.bend,S=x.o.sway)=>{const p=x.turns(1.1*x.o.flow)*TAU;return u=>-2*(B*u*u+S*sin(u*9-p)*sin(u*PI));};
/** A stream of torn flame: strands that part, one longer than the other, hot where they start and dark red where they let go. */
export function stream(x,X,Y,L,w,{way=()=>0,flow=1,dense=1,top=8}={}){
  const M=ceil(w*1.9),bare=1.18-.2*min(1.7,dense);
  for(let s=-ceil(w*.75);s<=L;s++){
    const u=max(0,s/L),c=way(u),cap=s<0?sqrt(max(0,1-(s/(w*.75))**2)):1,head=1-smooth(0,.2,u);
    for(const side of [0,70]){
      // each side has tongues of its own that swell, lean out and run off
      const lick=x.gust(s*.8+side,side+9,-330*flow),W0=w*cap*(1.06-.52*u)*mix(.4+1.05*lick,.92,head*.8);
      for(let j=0;j<M;j++){
        const e=j+.5,q=e/max(.6,W0);if(q>1)break;
        const y=side?e:-e,strand=x.gust(s*.62+x.gust(s*.9,y*.9+90,-210*flow)*14,y*64/w+40,-300*flow),fine=x.gust(s*1.6,y*150/w+17,-620*flow),g=strand*.78+fine*.22;
        if(g<(1-head)*(.12+q*q*.26)+u*bare*(.62+.3*q)-.02)continue;
        const h=5.3-u*4.2-q*q*2.4+(strand-.5)*4.8+(fine-.5)*2+head*(2.5-3.6*q*q);
        x.put(X-s,Y+c+y,clamp(h,0,q>.72?5:top));
      }
    }
  }
}
export const trails=[
  x=>{
    const {o,X,Y}=x,L=o.length*2,w=o.width*1.02,way=bendOf(x),dense=o.density/100;
    stream(x,X,Y,L,w,{way,flow:max(.02,o.flow),dense});
    // sparks that are torn off keep some of the way they had and fall back
    const N=round(15*dense);
    for(let i=0;i<N;i++){
      const r=x.roll(i,3),rate=(.75+.8*r())*max(.02,o.flow),late=r(),side=r()<.5?-1:1,out=r.in(.55,1.5),p=x.turns(rate)+late,u=p-floor(p),long=r.in(3,10)*(1-u*.7),z=.12+u*.95;
      if(z>1.04)continue;const at=k=>[X-L*z+k*long,Y+way(min(1,z))+side*w*(out*(.75+u*.55))-u*u*w*.5];
      x.thread([at(0),at(1)],v=>v>.72&&r.in(0,1)<2&&u<.4&&i%3===0?.8:.4,v=>(v>.7?7:4.4)-u*4.2);
    }
    if(o.glow)for(let i=0;i<5;i++)x.halo(X-L*i*.17,Y+way(i*.17),w*(2.4-i*.24)+6,.44*o.glow*(1-i*.17),1.3);
  },
  x=>{
    // splinters of unlike size that are left behind: few large ones with a bright head, many that are only a spark
    const {o,X,Y}=x,L=o.length*2,w=o.width,way=bendOf(x),N=round(27*o.density/100);
    for(const i of Array.from({length:N},(_,i)=>i).sort((a,b)=>(a%6===0)-(b%6===0)||(a%6<3)-(b%6<3)||b-a)){
      const r=x.roll(i,1),rate=(.8+.75*r())*max(.02,o.flow),late=r(),lane=i%6===0?((i/6*.618+.2)%1)*2-1:r()*2-1,big=i%6===0?1:i%6<3?.36:.12,p=x.turns(rate)+late,u=p-floor(p),z=u**1.3;
      const y=lane*w*(.62+z*.75),long=(10+46*big)*(1-u*.5)*min(1,o.length/60),fat=(1.4+10.6*big)*(1-u**1.7)*(.55+w/33),head=X-L*z,tail=min(L*1.02,L*z+long),H=k=>Y+y+way(min(1,k));
      if(u>.94||head-X+L*1.02<1)continue;
      const n=max(2,ceil(tail-L*z));
      for(let s=0;s<=n;s++){
        const v=s/n,h=v<.2?fat*sqrt(v/.2)*.5:fat*.5*((1-v)/.8)**1.2,px=head-s,py=H((L*z+s)/L);
        if(h<.6){if(v<.5||(s+i)%3)x.put(px,py,6.6-v*4-u*3);continue;}
        for(let d=-h;d<=h;d+=.8){const k=d/h;x.put(px,py+d,k<-.45?6.2-v*2-u*2.6:k<.25?7.8-v*3.2-u*2.8:3.4-v*2-u*1.8);}
      }
      if(big===1&&u<.7&&sin(u*17+i)>.55)x.glint(head,H(z),fat*.9,8,5);
    }
    if(o.glow)for(let i=0;i<5;i++)x.halo(X-L*i*.18,Y+way(i*.18),w*2+8,.42*o.glow*(1-i*.17),1.4);
  },
  x=>{
    // ribbons wound round each other: broad where they turn to the viewer, narrow and dark where they pass behind
    const {o,X,Y,b,f}=x,L=o.length*2,w=o.width,way=bendOf(x),N=max(1,round(2*o.density/100)),turn=x.turns(1.6*max(.02,o.flow),N)*TAU;
    const place=(j,s)=>{const u=s/L,a=u*8.4-turn+j*TAU/N;return [w*sin(a)*(1-.45*u)*smooth(-.02,.13,u+.03)+way(u),cos(a),u];};
    for(const near of [false,true])for(let j=0;j<N;j++)for(let s=-2;s<=L;s++){
      const [y,z,u]=place(j,max(0,s));if(z>=0!==near)continue;
      const slope=(place(j,min(L,s+1))[0]-place(j,max(0,s-1))[0])/2,thin=s<0?.5:smooth(0,.05,u+.012),r=(1.1+w*.2*(1-u*.82))*(.52+.48*abs(z))*thin*sqrt(1+slope*slope);
      const g=x.gust(s*.5+j*50,j*31,-190*max(.02,o.flow));if(u>.55&&g<(u-.55)*1.7)continue;
      // a dark seam lets the near ribbon stand off from the one it crosses
      if(near&&u<.8)for(const d of [-r-1.1,r+1.1])if(f.color[floor(Y+y+d)*x.W+floor(X-s)])x.put(X-s,Y+y+d,0);
      for(let d=-r;d<=r;d+=.6){const k=d/r,e=(near?5.6:2.5)-k*(near?2.9:1.3)-u*2.2+(g-.5)*(near?2.6:1.2)+(near&&abs(k+.34)<.24?1.9:0);x.put(X-s,Y+y+d,clamp(e,0,8));}
    }
    for(let i=0;i<round(8*o.density/100);i++){const p=x.turns(.9*max(.02,o.flow))+i*.381,u=p-floor(p),z=.15+u*.85,y=place(i%N,L*z)[0];if(sin(u*15+i*2)>-.2)x.blob(X-L*z,Y+y+(i%2?1:-1)*w*(.3+u*.55),i%3||u>.5?.5:1.1,7-u*4.4);}
    if(o.glow)for(let i=0;i<5;i++)x.halo(X-L*i*.17,Y+way(i*.17),w*2+8,.42*o.glow*(1-i*.15),1.4);
  }
];

// ---- glow. A light that something gives, with a small body in it that still reads when the light is switched off.
function flare(x,r,g,turn){
  const {X,Y}=x,ux=cos(turn),uy=sin(turn),R=ceil(r*.42*g)+2,beat=1+.09*sin(x.turns(1.5*max(.02,x.o.shimmer))*TAU);
  for(let j=-R;j<=R;j++)for(let i=-R;i<=R;i++){
    const u=i+.5,v=j+.5,a=abs(u*ux+v*uy)/(r*g*beat),c=abs(v*ux-u*uy)/(r*g*.86*beat),d=hypot(a,c),k=a+c+5.4*min(a,c);
    const e=d<.062||k<.17?8:d<.09||k<.23?7:d<.118||k<.29?6:d<.15||k<.335?5:d<.175||k<.37?3.6:-1;if(e>0)x.put(X+i,Y+j,e);
  }
}
const energyOf=x=>{const {o}=x,p=x.turns(1.9*max(.02,o.shimmer))*TAU;return (.92+.08*(sin(p)*.7+sin(2*p+1)*.3))*(1-x.q*o.fade/100);};
function shimmer(x,r,dist){
  for(let i=0;i<9;i++){const p=x.turns(.62*max(.02,x.o.shimmer))+i*.381,u=p-floor(p);if(u>.46)continue;const a=i*2.4+.4,d=r*(dist??(.3+.13*(i%3)))*(1+u*.12);x.glint(x.X+cos(a)*d,x.Y+sin(a)*d,r*(.03+.026*(i%3))*sin(PI*u/.46),8,5);}
}
function rays(x,r,turn){for(let i=0;i<x.o.rays;i++){const a=(i+.5)*TAU/x.o.rays+turn;x.needle(x.X,x.Y,a,r*.12,r*(.66+.16*cos(x.turns(.8)*TAU+i*1.7)),r*.017+.5,{hot:7.6,cool:3.4});}}
// `streaks` draws the rim of the light out in broad soft beams, so that it is no disc
function shed(x,r,power,streaks=.12,hollow=0){
  const {f:{light},W,H,X,Y,tones}=x;if(power<=0)return;
  const inner=[0,8,16].map(s=>tones[4]>>>s&255),outer=[0,8,16].map(s=>mix(tones[3]>>>s&255,tones[2]>>>s&255,.55)),M=ceil(r*(1+streaks));
  for(let j=max(1-Y,-M);j<=min(H-2-Y,M);j++)for(let i=max(1-X,-M);i<=min(W-2-X,M);i++){
    const d=hypot(i+.5,j+.5),eu=(i+.5)/d,ev=(j+.5)/d,s=x.gust(eu*20+70,ev*20+130,9,5),k=d/(r*(1+streaks*(s*2-1)));if(k>=1)continue;
    const a=hollow?abs(k-hollow)*2.7:k;if(a>=1)continue;
    let v=power*(1-a)**2.1*(.86+.28*s);v=ceil(min(1,v)*22-.4)/22*smooth(0,14,min(i+X,W-1-i-X,j+Y,H-1-j-Y));if(v<=0)continue;
    const m=min(1,a*1.5),o=(j+Y)*W+i+X;light[o]=[0,1,2].reduce((n,c)=>n|round(min(255,mix(inner[c],outer[c],m)*v))<<8*c,0)>>>0;
  }
}
export const glows=[
  x=>{
    const {o}=x,e=energyOf(x);if(e<=0)return;
    const r=o.radius*2*(1-o.pulse/100*(.5-.5*cos(x.turns(.95)*TAU))),g=o.coreSize/100*sqrt(e),turn=o.raySpeed*x.T*PI/180;
    rays(x,r*sqrt(e),turn);shimmer(x,r);if(o.coreDisplay!=='숨김')flare(x,r*.9,g,turn);
    shed(x,r,.78*o.glow*e);
  },
  x=>{
    const {o,X,Y}=x,e=energyOf(x);if(e<=0)return;
    const r=o.radius*2*(1-o.pulse/100*(.5-.5*cos(x.turns(.95)*TAU))),g=o.coreSize/100*sqrt(e),turn=o.raySpeed*x.T*PI/180,p=x.turns(.8)*TAU;
    rays(x,r*sqrt(e),turn);
    // four long points and four short ones that take turns
    for(const long of [false,true])for(let i=0;i<4;i++){const a=(i+(long?0:.5))*TAU/4+turn,m=(long?.86+.12*cos(p+i*.6)-(i%2?.12:0):.42+.13*cos(p+PI+i))*sqrt(e);x.needle(X,Y,a,o.coreDisplay==='숨김'?r*.3*g:r*.04,r*m,long?r*.03+.7:r*.022+.5,{hot:8,cool:long?4:3.4,solid:.8});}
    shimmer(x,r);if(o.coreDisplay!=='숨김')flare(x,r,g,turn);
    shed(x,r,.6*o.glow*e,.2);
  },
  x=>{
    const {o,X,Y}=x,e=energyOf(x);if(e<=0)return;
    const r=o.radius*2*(1-o.pulse/100*(.5-.5*cos(x.turns(.95)*TAU))),g=o.coreSize/100*sqrt(e)*.8,turn=o.raySpeed*x.T*PI/180,ring=(.6+.045*sin(x.turns(1.2)*TAU))*r;
    rays(x,r*sqrt(e),turn);
    // a hoop that is heavy on one side; its weight and two gleams go round it
    const lead=x.turns(.62)*TAU,M=ceil(ring*1.2);
    for(let j=-M;j<=M;j++)for(let i=-M;i<=M;i++){
      const d=hypot(i+.5,j+.5),off=d-ring;if(abs(off)>r*.1+3)continue;
      const a=atan2(j+.5,i+.5),heavy=(.5+.5*cos(a-lead))**1.5,h=(r*.014+.7)+(r*.042)*heavy,n=x.gust(a*20/TAU*8+60,d*.8,12)-.5,k=(off+(heavy-.2)*r*.012)/h;
      const gleam=max(max(0,cos(a-lead*2-1))**26,max(0,cos(a+lead-2.2))**40);
      if(abs(k)<1)x.put(X+i,Y+j,(k>.45?6.2:k>-.25?5.2:2.6)+heavy*1.6+gleam*3+n*1.2);
      else if(off>h+r*.022&&off<h+r*.022+1.4&&cos(3*a-lead*3)>.25+(1-heavy)*.5)x.put(X+i,Y+j,3.4+gleam*4);
    }
    shimmer(x,r,ring/r);if(o.coreDisplay!=='숨김')flare(x,r*.8,g,turn);
    shed(x,r,.74*o.glow*e,.05,ring/r);
  }
];
