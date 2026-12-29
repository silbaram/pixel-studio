// Four pale souls feed a faceted amethyst. Time wraps in frames, space is in 2x pixels.
import {clamp,dice,glow,keep,mix,smooth} from '../remake-1/relief-forge.js';
import {dot,ramp} from '../remake-2/quiet-ink.js';
import {rand} from '../../upstream/src/core/math.js';

const W=416,H=240,T=96,X=80,Y=120,FLIGHT=43.5;
const {sin,cos,abs,max,min,floor,ceil,round,PI,hypot,exp}=Math,TAU=PI*2;
const V=ramp('#06040b #150c26 #2a1150 #461a84 #6f2cc0 #9d5cec #cfa6ff #f6eaff');
const S=ramp('#182046 #2c3f66 #5066a3 #7d9fd0 #a0c6f5 #cfe6ff #eafaff #ffffff');
const lilac=[145,64,250],ice=[104,177,255],pearl=[223,199,255];
const wrap=n=>n-T*floor(n/T),frac=x=>x-floor(x);
const envelope=(t,a,b,c,d)=>smooth(a,b,t)*(1-smooth(c,d,t));
const bob=t=>3*sin(TAU*t/T);

// Match the original release points and arrival times, including a transit across F95.
const souls=Array.from({length:4},(_,i)=>{
  const k=floor(rand(i,8)*11);
  return {start:(i+.15+rand(i,7)*.5)*24,sx:192+128*rand(k,1),sy:-76+144*rand(k,2),
    bend:100*(rand(k,3)-.5),hook:44+28*rand(k,4),phase:i*2.4,curl:[-1,1,1,-1][i]};
});
const plan=keep(seed=>{
  const r=dice(seed,1417),u=r.in;
  const threads=Array.from({length:13},(_,i)=>({p:(i+r()*.52)*TAU/13,length:u(218,299),
    lift:u(.75,1.04),q:r(),deep:i%3===0}));
  const motes=Array.from({length:112},(_,i)=>({t:r(),p:r()*TAU,r:u(.25,1),fast:i%4===0,big:i%9===0}));
  const splinters=Array.from({length:15},(_,i)=>({a:i*.42+r()*.33,k:u(.66,1.1),life:u(6,14),s:u(1,3)}));
  return {threads,motes,splinters};
});
function stroke(f,x,y,x1,y1,c,a=1){
  const count=max(1,ceil(max(abs(x1-x),abs(y1-y))));
  for(let i=0;i<=count;i++)dot(f,mix(x,x1,i/count),mix(y,y1,i/count),c,a);
}
function glint(f,x,y,k,c=V[7]){
  if(k<.18)return;
  for(let j=-floor(k);j<=floor(k);j++){
    const a=1-abs(j)/(k+.4);
    dot(f,x+j,y,c,a);dot(f,x,y+j,c,a);
  }
}
function arc(f,x,y,r,slope,turn,start,len,col,a){
  const n=ceil(len*r*1.3),c=cos(turn),s=sin(turn);
  for(let i=0;i<=n;i++){
    const p=start+len*i/n,u=r*cos(p),v=r*slope*sin(p);
    dot(f,x+c*u-s*v,y+s*u+c*v,col,a*min(1,5*i/n,5*(n-i)/n));
  }
}

// A loose funnel. The fibres wind around its axis and the small lights slide inwards.
function funnel(f,t,P){
  const z=t*TAU/T;
  for(const b of P.threads){
    const count=ceil(b.length);
    for(let j=0;j<count;j++){
      const u=j/count,angle=b.p+u*2.15+.44*sin(z+b.p+u*2.5);
      const x=X+u*b.length,y=Y+bob(t)*(1-u)+b.lift*sin(angle)*(8+74*u)+u*7*sin(7*u+z+b.p);
      const wave=.5+.5*sin(TAU*(u*2.5+b.q)+3*z);
      const k=envelope(u,.04,.16,.63,1)*(.22+.57*wave)*(b.deep?.52:1);
      if(k<.09)continue;
      dot(f,x,y,V[2],k*.65);
      dot(f,x,y-1,V[wave>.9?5:4],k);
      if(!b.deep&&wave>.67){
        dot(f,x,y-2,V[5],k*.46);
        if(j%7===0)glow(f,x,y,14,lilac,.21*k);
      }
    }
  }
  for(const p of P.motes){
    const u=frac(p.t+t/T*(p.fast?4:2)),q=1-u**1.85,phase=p.p+q*2.9+z;
    const x=X+q*(240+p.r*62),y=Y+bob(t)*u+p.r*(7+82*q)*sin(phase);
    const k=envelope(u,0,.25,.93,1);
    if(p.fast){
      const tail=k*(3+u*17);
      stroke(f,x,y,x+tail,y+tail*p.r*(.27*sin(phase)+q*.63*cos(phase)),V[5],k*.72);
      dot(f,x,y,V[7],k);
    }else dot(f,x,y,V[p.big?6:5],k*(.6+.35*cos(3*z+p.p)));
    if(p.big)glint(f,x,y,k*(1.45+cos(p.p+z*3)));
    if(p.big||p.fast)glow(f,x,y,9,lilac,k*.33);
  }
}
function path(s,age,t){
  const w=clamp(age/FLIGHT),u=w**1.8,v=1-u,a=v*v*v,b=3*v*v*u,c=3*v*u*u;
  const x=X+s.sx*(a+.55*b)+c*s.hook;
  const y=Y+a*s.sy+b*(s.sy+s.bend)+c*s.sy*.25+u**3*bob(t)
    +s.curl*(sin(w*PI)*15+sin(w*TAU*1.6)*4)*v;
  return [x,y];
}

// Draw the wake along the path the head actually travelled. The loose ends curl
// for a few more frames, then follow it into the heart.
function soul(f,s,t){
  const age=wrap(t-s.start);
  if(age>FLIGHT+10)return;
  const u=age/FLIGHT,k=smooth(0,3,age),fade=1-smooth(.84,1,u),n=s.phase+age*.33;
  const [x,y]=path(s,age,t);
  if(age<7){
    const q=age/7;
    for(const sign of [-1,1])arc(f,X+s.sx,Y+s.sy,5+15*q,.78,sign*.35,n*.35+sign*1.57,2.25,S[4],1-q);
  }
  const reach=clamp((age-FLIGHT)/10);
  const l=path(s,age-1,t),tilt=Math.atan2(l[1]-y,max(.6,l[0]-x))*.8,dx=cos(tilt),dy=sin(tilt);
  // Azure sheet with separately curling, torn edges and a few detached sparks.
  for(let j=0;j<3;j++){
    let last=-1;
    const side=j===0?0:j===1?1:-1;
    const d=side?8:10;
    for(let i=128;i>=0;i--){
      const p=i/128,b=age-p*d;
      if(b<0||b>FLIGHT)continue;
      const [ax,ay]=path(s,b,t);
      const slack=1-smooth(.38,.92,u),drift=p*min(25,400-X-s.sx)*slack;
      const xx=ax+drift;
      const yy=ay+(sin(n-7*p+j*.95)*(2+p*4.5)+side*(10+3*cos(4*p-n)))*sin(p*PI*.82)*(1-reach);
      if(!side&&i%16===0&&p>.2)glow(f,xx,yy,13,ice,.17*(1-p));
      if(floor(xx)===last)continue;
      last=floor(xx);
      const r=(side?2.5:8.4)*(1-p)**.71*(.87+.19*cos(n+p*9))*(1-.62*smooth(.8,1,b/FLIGHT));
      const a=envelope(b,0,3,FLIGHT-3,FLIGHT)*(1-p**3);
      for(let h=-floor(r);h<=floor(r);h++){
        const tone=h/(r+.35),rim=tone<-.61||tone>.78;
        const idx=clamp(round((side?4.5:5.2)+(rim?.5:.2)-p*2-abs(tone+.15)*2+.55*cos(p*11+n)),1,6);
        dot(f,xx,yy+h,p>.76?V[5]:S[idx],a*(side?.68:.77));
      }

    }
  }
  if(!fade)return;
  const scale=(.5+.5*k)*(.55+.45*fade),rx=10.6*scale*(1+.26*u*u),ry=10.8*scale*(1-.22*u*u);
  const a=k*fade;
  glow(f,x,y,29,ice,.43*a);
  // Hollow eyes and a jaw opening in the direction of travel.
  for(let j=-17;j<=17;j++)for(let i=-17;i<=17;i++){
    const h=(dx*i+dy*j)/rx,v=(dx*j-dy*i)/ry;
    const d=h*h*(h>0?.46:1)+v*v*(1+.26*max(0,v)+.37*max(0,h));
    if(h>.28&&abs(v)<.21&&d>.74)continue;
    if(d>1.22)continue;
    const light=1-.55*d-.27*v-.14*h;
    let color=d>1.04?S[h<.45?1:3]:d>.86?S[h<-.18?6:3]:S[clamp(round(2.9+3*light-1.1*max(0,h)),2,7)];
    const eye=((abs(h+.2)-.34)/.176)**2+((v+.15+h*.14)/.258)**2;
    const mouth=((h+.23)/.19)**2+((v-.36)/(.26+.045*sin(n)))**2;
    if(min(eye,mouth)<1.6)color=min(eye,mouth)<.85?V[1]:S[2];
    dot(f,x+i,y+j,color,a*(1-smooth(.6,1.58,h)));
  }
  // A few drifting tears break free of the head.
  for(let j=0;j<5;j++){
    const b=frac(.2*j+.048*age),v=s.curl*(j%2?1:-1)*(8+b*7);
    const xx=x+dx*b*min(28,397-x)-dy*v,yy=y+dy*b*28+dx*v;
    dot(f,xx,yy,S[6],a*(1-b));
    if(j===1)glint(f,xx,yy,2.4*(1-b)*a,S[5]);
  }
}

function orbit(f,z,y,front){
  for(const side of [-1,1]){
    const turn=side*.45+.17*sin(z),r=37+2*cos(2*z+side);
    for(let j=0;j<3;j++){
      const a=j*TAU/3+side*2*z;
      const u=cos(a)*r,v=sin(a)*.34*r;
      if((v>0)!==front)continue;
      const x=X+u*cos(turn)-v*sin(turn),yy=y+v*cos(turn)+u*sin(turn);
      arc(f,X,y,r,.34,turn,side>0?a-1.35:a,1.35,V[front?5:4],front?.91:.55);
      glint(f,x,yy,front?2.1:1.4,V[front?7:5]);
      glow(f,x,yy,9,lilac,front?.52:.37);
    }
  }
}

function crystal(f,t,P){
  const z=TAU*t/T,y=Y+bob(t);
  let energy=0;
  for(const s of souls){
    const age=wrap(t-s.start-FLIGHT);
    if(age>15)continue;
    const k=age/15,boost=exp(-age*.21),r=15+40*(1-(1-k)**2);
    energy+=boost;
    for(let i=0;i<6;i++){
      const angle=s.phase+TAU*i/6+k*.44;
      arc(f,X,y,r,.98,0,angle,1-.43*k,V[k<.3?7:5],1-k);
      if(k<.58)arc(f,X,y,r-2,.98,0,angle,.7,V[6],1-1.7*k);
    }
    for(const m of P.splinters){
      const u=age/m.life;if(u>1)continue;
      const a=m.a+s.phase,d=(21+38*(2*u-u*u))*m.k;
      const x=X+cos(a)*d,yy=y+sin(a)*d+7*u*u;
      stroke(f,x,yy,x-m.s*cos(a),yy-m.s*sin(a),V[boost>.33?7:6],1-u);
    }
  }
  glow(f,X,y,70,lilac,.39+.58*energy);
  orbit(f,z,y,false);
  glow(f,X+30,y,61,lilac,.26,.46);
  // Two pyramids sharing a rotating equator, with a dark core below the bright ridge.
  const w=20+energy*2,peak=32+2*energy;
  for(let j=-36;j<=36;j++)for(let i=-24;i<=24;i++){
    const h=i/w,cut=j-(h*3-2.3*cos(z)),v=cut/(cut<0?peak:peak*.89),half=1-abs(v);
    if(half<=0||abs(h)>half+.04)continue;
    const a=h/half,axis=.35*sin(z)-.23,edge=half-abs(h);
    const ridge=abs(h-axis*half);
    let tone=v<0?(a<axis?4:2):(a<axis?2:1);
    if(a<-.7||a>.73)tone+=1;
    if(ridge<.044||edge<.062)tone+=2;
    if(abs(v)<.047)tone+=2;
    if(abs(h-.12*v)+abs(v+.035)<.33)tone=abs(h-.12*v)+abs(v+.035)<.18?7:5;
    const sweep=abs(v+.5*h-.95*sin(z*2));
    if(sweep<.08&&a<axis)tone+=1;
    dot(f,X+i,y+j,edge<0?V[1]:V[min(7,tone+round(energy*2))]);
  }
  orbit(f,z,y,true);
  glow(f,X,y,23,lilac,.66+energy*.34);
  glow(f,X,y,12,pearl,.36+.38*energy);
  glint(f,X,y,5+energy*12);
  glint(f,X+.5,y-peak-1,2.1+sin(z*3));
}
export function render(n,seed=8){
  const t=wrap(floor(n)),P=plan(seed);
  const f={w:W,h:H,color:new Uint32Array(W*H),light:new Uint32Array(W*H)};
  funnel(f,t,P);
  for(const s of souls)soul(f,s,t);
  crystal(f,t,P);
  return f;
}
