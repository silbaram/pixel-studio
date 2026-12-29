// A second drawing of moves/dash-strike, twice as fine, from its own code: nothing is scaled up from the old frames.
// Kept from the original: he is across the floor in four frames and already cutting; a blue crescent, a critical hit in
// white, gold and red at the target, a ring that breaks up, sparks and shards, and a quiet hop back; sixty-nine frames, once.
// New: the dash itself is drawn. The low blade rules a line of light along the floor, air tears off behind him in long
// threads, and dust stands up one patch after another where he has passed, drawn after him. The crescent is the face that
// the real blade sweeps from behind his head to the floor. The blow has a direction: a slit opens along the cut, the burst
// leans away from him, heavy shards fall and bounce while light sparks run on.
// `halves` gives what lies behind him and what lies before him; `render` puts the one over the other.
// Outside the sixty-nine frames there is nothing at all.
import {clamp,dice,grain,keep,mix,smooth} from '../remake-1/relief-forge.js';
import {over,ramp} from '../remake-2/quiet-ink.js';

const W=744,H=312,LAST=69,OX=132,OY=272,{sin,cos,floor,ceil,round,min,max,abs,hypot,sqrt,exp,pow,PI}=Math,TAU=PI*2;
const STEEL=ramp('#212f6b #2c58aa #3a8bd8 #62c8f4 #b8c9e8 #e8f1ff #ffffff');
const CRIT=ramp('#2a0510 #5c0a1c #a3142a #e0302c #ff7a2a #ffc23d #fff09a #ffffff');
const DUST=ramp('#5a5468 #8f8693 #c9bfb8 #efe7dc');
const LAMP=[255,122,4],COOL=[8,84,190];
// frames: the dash ends, the cut, the blow, and the way back
const RUN=4.2,CUT=4.8,HIT=6.6,LEAP=39.6,HOME=52.2,HX=OX+332,HY=OY-56,WAY=.5;
const runs=g=>OX+2*mix(8,110,clamp(g/RUN));
// fist and angle of the sword, behind the head, over it, and down
const SWING=[[105,-35,-2.65],[132,-37,-1.45],[138,-21,.62]];
const blade=u=>{
  const a=u<.42?0:1,k=a?(u-.42)/.58:u/.42,p=SWING[a],q=SWING[a+1],x=OX+2*mix(p[0],q[0],k),y=OY+2*mix(p[1],q[1],k),w=mix(p[2],q[2],k),l=mix(38,58,smooth(0,.6,u));
  return [x+cos(w)*20,y+sin(w)*20,x+cos(w)*l,y+sin(w)*l];
};

const plan=keep(seed=>{
  const q=dice(seed,591);
  return {
    air:Array.from({length:15},(_,i)=>({y:q.in(-70,-6),from:q.in(-30,46),lag:q.in(6,34),long:q.in(54,150),life:q.in(4.5,10),fat:q()<.3?2:1,sag:q.in(-3,4),far:q()<.6,ink:q()})),
    wake:Array.from({length:40},(_,i)=>{const x=mix(-8,214,(i+q())/40);return {x,at:(x-16)/204*RUN+q.in(.4,1.6),v:q.in(1.2,5)*(1-.3*i/40),up:q.in(.1,.62),r:q.in(7,15),life:q.in(9,21),u:q()*256,v2:q()*256};}),
    kick:Array.from({length:18},(_,i)=>({v:.6+i*.44,up:(.25+i*.13)*q.in(.5,1),r:q.in(8,14)+i*.25,life:q.in(13,25),u:q()*256,v2:q()*256,at:q.in(0,.8)})),
    brake:Array.from({length:13},()=>({v:q.in(.6,6.4),up:q.in(.1,1.3),r:q.in(8,14),life:q.in(11,22),u:q()*256,v2:q()*256,at:q.in(0,1)})),
    home:Array.from({length:16},(_,i)=>({s:i%3?-1:1,v:q.in(.7,5.2),up:q.in(.08,.6),r:q.in(7,12),life:q.in(8,14.5),u:q()*256,v2:q()*256,at:q.in(0,.8)})),
    rays:Array.from({length:15},(_,i)=>{const a=WAY+(i+q.in(-.3,.3))/15*TAU,f=cos(a-WAY);return {a,l:q.in(20,30)*(f>0?1+.85*f:1+.35*f)*(i&1?.62:1),w:q.in(3.4,5.2)};}),
    arcs:Array.from({length:8},(_,i)=>{const a=WAY+i/8*TAU+q.in(-.12,.12),f=max(0,cos(a-WAY));return {a,half:q.in(.2,.34),v:q.in(.7,1.15)+.55*f,turn:q.in(-.03,.03),fat:2.6+2.4*f,life:q.in(8,13)};}),
    sparks:Array.from({length:44},()=>{const b=q()<.2,a=(b?WAY+PI:WAY-.22)+q.in(-1,1)*(b?.7:.85),v=q.in(8,27)*(b?.55:1);return {vx:cos(a)*v,vy:-sin(a)*v+1.5,life:q.in(6,17),at:q.in(0,1.4),ink:q()};}),
    shards:Array.from({length:14},()=>{const a=WAY-.75+q.in(-1,1)*.95,v=q.in(6,13.5);return {vx:cos(a)*v,vy:-sin(a)*v+1.5,r:q.in(3,7.5),turn:q.in(-.7,.7),ph:q()*TAU,life:q.in(17,30),s:floor(q()*99),hot:q()};}),
    motes:Array.from({length:16},()=>({a:q()*TAU,v:q.in(.6,3.4),life:q.in(11,24),at:q.in(0,5),u:q()*9})),
  };
});

export function halves(n,seed=1){
  const t=floor(n),make=()=>({w:W,h:H,color:new Uint32Array(W*H),light:new Uint32Array(W*H)}),back=make(),front=make();
  if(!(t>=0&&t<LAST))return {back,front};
  const P=plan(seed),g=t+.35;
  const put=(f,x,y,c,k=1)=>{x=floor(x);y=floor(y);const e=min(x,W-1-x,y,H-1-y);if(e<2)return;k=min(1,k)*(e<12?smooth(1,12,e):1);if(k>.03)over(f.color,y*W+x,c,k);};
  const glow=new Float32Array(W*H),shine=(x,y,r,power,wide=1)=>{
    for(let j=max(1,floor(y-r));j<=min(H-2,ceil(y+r));j++)for(let i=max(1,floor(x-r*wide));i<=min(W-2,ceil(x+r*wide));i++){const q=((i+.5-x)/wide)**2+(j+.5-y)**2;if(q<r*r){const v=power*(1-sqrt(q)/r)**1.7,o=j*W+i;if(v>glow[o])glow[o]=v;}}
  };
  const trail=(f,x,y,X,Y,k,ink,fat=1)=>{const L=max(1,ceil(max(abs(X-x),abs(Y-y)))),up=abs(X-x)>abs(Y-y);for(let i=0;i<=L;i++){const u=i/L,c=ink(u),q=k*(1-u*.6),w=round(fat*(1-u*.7));for(let d=0;d<max(1,w);d++)put(f,mix(x,X,u)+(up?0:d),mix(y,Y,u)+(up?d:0),c,q);}};
  // fills a shape row by row; `pick` gives the colour of a cell, or 0
  const poly=(f,P,pick,k=1)=>{
    let a=1e9,b=-1e9;for(const p of P){a=min(a,p[1]);b=max(b,p[1]);}
    for(let y=max(1,ceil(a-.5));y<=min(H-2,floor(b-.5));y++){
      const X=[];for(let i=0,j=P.length-1;i<P.length;j=i++){const p=P[i],q=P[j];if(p[1]>y+.5!==q[1]>y+.5)X.push(p[0]+(y+.5-p[1])*(q[0]-p[0])/(q[1]-p[1]));}
      X.sort((p,q)=>p-q);for(let i=0;i+1<X.length;i+=2)for(let x=max(1,ceil(X[i]-.5));x<=min(W-2,ceil(X[i+1]-.5)-1);x++){const c=pick(x,y);if(c)put(f,x,y,c,k);}
    }
  };
  // a cloud: puffs [x,y,radius,how far gone,two numbers for its grain,tag] add up, so that it is thick where many meet and thins at the rim
  const smoke=(L,ink)=>{
    let a=W,b=0,c=H,d=0;for(const p of L)if(p[2]>=.8&&p[3]<1){a=min(a,p[0]-p[2]);b=max(b,p[0]+p[2]);c=min(c,p[1]-p[2]);d=max(d,p[1]+p[2]);}
    a=max(1,floor(a)-2);b=min(W-2,ceil(b)+2);c=max(1,floor(c)-2);d=min(H-2,ceil(d)+2);if(b<=a||d<=c)return;
    const w=b-a+1,Z=new Float32Array(w*(d-c+1)),D=new Float32Array(Z.length),Q=new Uint8Array(Z.length);
    for(const [x,y,r,thin,u,v,tag] of L){
      if(r<.8||thin>=1)continue;
      const s=max(.9,20/r);
      for(let j=max(c+1,floor(y-r));j<=min(d-1,y+r);j++)for(let i=max(a+1,floor(x-r));i<=min(b-1,x+r);i++){
        const X=i+.5-x,Y=j+.5-y,q=(X*X+Y*Y)/r/r;if(q>=1)continue;
        const g=grain(X*s+u,Y*s+v),m=(1-q)*(.35+1.2*g)-thin*1.05;if(m<=0)continue;
        const o=(j-c)*w+i-a,z=(1-q)*r*(.55+.7*g);D[o]+=m;if(z>Z[o]){Z[o]=z;Q[o]=tag;}
      }
    }
    for(let j=c+1;j<d;j++)for(let i=a+1;i<b;i++){
      const o=(j-c)*w+i-a,m=D[o];if(m<.09)continue;
      const p=Z[o+1]-Z[o-1],q=Z[o+w]-Z[o-w];ink(i,j,(.45*p+.72*q+1.9)/sqrt(p*p+q*q+12),m<.2?.2:m<.36?.4:m<.6?.62:.82,Q[o]);
    }
  };
  // thrown up at `vy` from `h` above the floor: how far along it is after `g` frames and how high; it bounces with what is left
  const toss=(vx,vy,h,G,b,g)=>{
    let x=0;for(let i=0;i<4;i++){const v=sqrt(vy*vy+2*G*h),T=(vy+v)/G;if(g<T)return [x+vx*g,h+vy*g-G*g*g/2,i];x+=vx*T;g-=T;vy=v*b;h=0;vx*=.55;if(vy<.35)break;}
    return [x,0,9];
  };
  // the face that a blade cuts through the air: `at(u)` gives its two ends; every cell learns when it was cut and how far along the blade
  const sweep=(at,a,b,ink)=>{
    let L=0,p=at(a);for(let i=1;i<=24;i++){const q=at(mix(a,b,i/24));L+=max(hypot(q[2]-p[2],q[3]-p[3]),hypot(q[0]-p[0],q[1]-p[1]));p=q;}
    const U=new Float32Array(W*H),V=new Float32Array(W*H),N=max(1,ceil(L/.6));let x0=W,x1=0,y0=H,y1=0;
    for(let i=0;i<=N;i++){const u=mix(a,b,i/N),[x,y,X,Y]=at(u),l=hypot(X-x,Y-y);for(let d=0;d<=l;d+=.6){const e=d/l,c=floor(mix(x,X,e)),r=floor(mix(y,Y,e));if(c<2||r<2||c>W-3||r>H-3)continue;const o=r*W+c;U[o]=u+2;V[o]=e;x0=min(x0,c);x1=max(x1,c);y0=min(y0,r);y1=max(y1,r);}}
    for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){const o=y*W+x;if(U[o])ink(x,y,U[o]-2,V[o]);}
  };

  // ---- the dash. Threads of air hang behind him and are pulled along; they thin from the tail
  const head=runs(g),stop=max(0,g-RUN);
  for(const p of P.air){
    const u=clamp((g-1)/p.life);if(u>=1||g<.6)continue;
    const X=head-p.lag+stop*5*(1-u),x=max(OX+p.from+(X-OX-p.from)*smooth(.25,1,u),X-p.long*(1+.4*u));if(X-x<6)continue;
    const f=p.far?back:front;for(let i=0;i<=X-x;i++){const v=i/(X-x),c=v>.8&&p.ink>.4?6:v>.5?3+(p.ink>.6):v>.22?2:1,k=smooth(0,.35,v)*(1-u*.8);for(let d=0;d<(v>.4?p.fat:1);d++)put(f,x+i,OY+p.y+p.sag*(1-v)**2+d,STEEL[c],k);}
  }
  // the line that the low blade rules along the floor: it goes on burning, and goes out from where it began
  if(g<17){
    const u=clamp((g-RUN)/12),x0=mix(OX-46,OX+176,smooth(0,1,u)),x1=min(head-62,OX+158)+stop*2,y=OY-29;
    for(let x=x0;x<x1;x++){const v=(x-x0)/max(40,x1-x0),h=(1-u)**1.4*3.4*min(1,v*2.2)*(1-smooth(.93,1,v)*.7)*(.4+.6*smooth(u*.9-.05,u*.9+.3,grain(x*.7,g*3+20))),r=grain(x*.7,g*3+20);if(r<u*.9-.05)continue;
      for(let d=-floor(h);d<=h;d++)put(back,x,y+d-3*(1-v)**2,STEEL[clamp(round((abs(d)<h*.4?6:4)-u*4-(1-v)*2.4),1,6)],min(1,.35+v));}
    if(g<HIT)for(let x=x0+20;x<x1;x+=16)shine(x,y,30,.32*(1-u)*(x-x0)/max(40,x1-x0));
  }
  // dust: thrown back by the foot that pushes, standing up where he passed and following him, ploughed up where he stops
  const puffs=[],puff=(x,y,r,p,a,tag)=>{const u=a/p.life;if(a>=0&&u<1)puffs.push([x,min(OY-r*.22,y),r*(.62+.8*sqrt(u)),max(0,u*1.1-.1),p.u+a*.6,p.v2,tag]);},slow=(a,k)=>(1-exp(-a*k))/k;
  for(const p of P.kick){const a=g-p.at;puff(OX-6-p.v*slow(a,.17),OY-4-p.up*slow(a,.12),p.r,p,a,0);}
  for(const p of P.wake){const a=g-p.at;puff(OX+p.x+p.v*slow(a,.15),OY-3-p.up*a,p.r,p,a,0);}
  for(const p of P.brake){const a=g-RUN-p.at;puff(OX+240+p.v*slow(a,.16),OY-4-p.up*slow(a,.12),p.r,p,a,0);}
  for(const p of P.home){const a=g-HOME-p.at;puff(OX+(p.s>0?14:-10)+p.s*p.v*slow(a,.18),OY-3-p.up*a,p.r,p,a,0);}
  for(const p of P.brake.slice(0,5)){const a=g-LEAP-p.at;puff(OX+230+p.v*.6*slow(a,.2),OY-3-p.up*.5*a,p.r*.7,{...p,life:12},a,0);}
  if(puffs.length)smoke(puffs,(x,y,l,m)=>y<=OY+1&&put(back,x,y,DUST[l>.74?3:l>.48?2:l>.16?1:0],m));

  // ---- the cut: the blade is flung over in three frames; what it swept cools from the tail and splits along its grain
  const c=t-5;
  if(c>=0&&c<13){
    const u1=[.5,.86,1][c]??1,tail=c<3?0:smooth(2,12,c)*.97,cold=max(0,c-1);
    sweep(blade,max(0,tail-.02),u1,(x,y,u,v)=>{
      const w=(u-tail)/max(.05,u1-tail),inner=1-.95*pow(sin(PI*min(1,.06+w*.9)),.7)*(1-smooth(2,12,c)*.55),hair=grain(v*150,u*20+3),edge=(v-inner)/(1-inner);
      if(edge<0||hair<(1-w)*.8-.12+c*.035)return;
      const tone=edge>.84?6.4:2.1+edge*2.6+(hair-.5)*2.2,q=clamp(round(tone-cold*.36-(1-w)*2.1),0,6);
      put(front,x,y,STEEL[q],min(1,.35+w*1.4));
    });
    if(c<6){const [,,X,Y]=blade(u1);if(c<3)for(let i=0;i<5;i++){const [,,x,y]=blade(max(0,u1-i*.12));shine(x,y,46-i*5,.62-i*.1);}else shine(X,Y,40,.3*(1-c/6));}
  }

  // ---- the blow
  const h=g-HIT;
  if(h>0){
    const cx=cos(WAY),sy=sin(WAY);
    // the slit that the cut leaves in the air, straight through the target: open at once, and it closes on itself
    if(h<6.5){
      const L=h<1?76:mix(88,96,h/6.5),w=h<1?8:8*(1-h/6.5)**1.1,off=h*1.6+4;
      for(let d=-L;d<=L*1.2;d+=.6){const v=d<0?-d/L:d/L/1.2,e=w*(1-v)**1.15,x=HX+cx*(d+off),y=HY+sy*(d+off);if(e<.3||y>OY-1)continue;for(let q=-e-1;q<=e+1;q+=.7){const m=abs(q)/e;put(front,x-sy*q,y+cx*q,m<.45&&h<5?CRIT[7]:m<.8?CRIT[h<3?6:5]:CRIT[h<3?4:3],m>1?.85:1);}}
    }
    // the burst: spikes with a red rim, thrown out far, then gone from the root
    if(h<6){
      const k=[.86,1.3,1.42,1.5,1.56,1.6][floor(h)],root=[0,0,.26,.5,.7,.86][floor(h)],thin=[1,1,.8,.46,.28,.18][floor(h)];
      for(const [grow,shrink,c0,c1] of [[1.5,1,3,2],[.4,.86,5,3],[-.6,.62,7,5]])for(const p of P.rays){
        const l=p.l*k*shrink*1.35,a=root*l,w=p.w*thin*2+grow,X=cos(p.a),Y=sin(p.a),b=a>l*.22?(a+l)/2:l*.22;if(w<.5)continue;
        poly(front,[[HX+X*a,HY+Y*a],[HX+X*b-Y*w,HY+Y*b+X*w],[HX+X*l,HY+Y*l],[HX+X*b+Y*w,HY+Y*b-X*w]],()=>CRIT[h<3?c0:c1]);
      }
      if(h<2)for(let j=-15;j<=15;j++)for(let i=-15;i<=15;i++){const d=hypot(i,j);if(d<(h<1?14:11))put(front,HX+i,HY+j,CRIT[d<(h<1?11:7)?7:6]);}
    }
    // the ring comes off it whole and breaks: each piece flies its own way, the ones ahead are the heaviest
    for(const p of P.arcs){
      const u=(h-.6)/p.life;if(u<=0||u>=1)continue;
      const r=20+58*p.v*(1-(1-u)**2.6),half=mix(.44,p.half*.5,smooth(.05,.6,u)),w=p.fat*(1-u)**.8,a0=p.a+p.turn*h*2;
      for(let a=-half;a<=half;a+=.55/r){const e=w*(1-(a/half)**2*smooth(0,.3,u));if(HY+sin(a0+a)*r<OY-1)for(let d=0;d<=e;d+=.7)put(front,HX+cos(a0+a)*(r-d),HY+sin(a0+a)*(r-d),CRIT[clamp(round(7-u*6.2-d/max(1,e)*1.3),2,7)]);}
    }
    // shards: heavy ones drop, strike the floor and turn over once more
    for(const p of P.shards){
      if(h>=p.life)continue;
      const [dx,up,b]=toss(p.vx,p.vy,-HY+OY,.9,.34,h),u=h/p.life,x=HX+dx,y=OY-up-1,a=p.ph+p.turn*(b>1?min(h,16):h),r=p.r*(u>.75?(1-u)*4:1),q=5.6-u*4+p.hot;
      if(r<.8)continue;const X=cos(a)*r,Y=sin(a)*r;poly(front,[[x+X*1.5,y+Y*1.5],[x-Y*.62,y+X*.62],[x-X,y-Y],[x+Y*.62,y-X*.62]],(i,j)=>CRIT[clamp(round(q+((i-x)*Y-(j-y)*X>0?.9:-.9)),1,7)]);
    }
    for(const p of P.sparks){
      const a=h-p.at;if(a<=0||a>=p.life)continue;
      const S=(1-exp(-a*.11))/.11,B=(1-exp(-max(0,a-1.5)*.11))/.11,at=s=>[HX+p.vx*s,min(OY-1,HY-p.vy*s+.16*s*s)],[x,y]=at(S),[X,Y]=at(B),u=a/p.life;
      trail(front,x,y,X,Y,1,v=>CRIT[clamp(round(7-u*3.6-v*2.4-p.ink),2,7)],u<.4?2:1);
    }
    for(const p of P.motes){const a=h-p.at;if(a<=0||a>=p.life)continue;const u=a/p.life,s=(1-exp(-a*.14))/.14,x=HX+cos(p.a)*p.v*s*1.6,y=HY+sin(p.a)*p.v*s-a*.5,q=sin(a*1.1+p.u)>-.2;if(q){put(front,x,y,CRIT[u<.5?6:5]);if(u<.6){put(front,x+1,y,CRIT[5]);put(front,x,y+1,CRIT[4]);}}}
    shine(HX+8,HY,96,h<1?.62:.6*exp(-h/4.2));shine(HX+10,OY-4,70,.36*exp(-h/5),1.6);
  }
  // the light is blue while he runs and cuts, and turns to gold where he strikes
  const LAMPS=h>0?LAMP:COOL;
  for(let o=0;o<glow.length;o++){let v=glow[o];if(v<=.01)continue;const x=o%W,y=o/W|0;v=min(1,v)*smooth(0,14,min(x,W-1-x,y,H-1-y));if(v>.01)front.light[o]=round(LAMPS[0]*v)|round(LAMPS[1]*v)<<8|round(LAMPS[2]*v)<<16;}
  return {back,front};
}

export function render(n,seed=1){
  const {back,front}=halves(n,seed),o=back.color;
  for(let i=0;i<o.length;i++){const v=front.color[i];if(v)over(o,i,(v|0xff000000)>>>0,(v>>>24)/255);}
  return {w:W,h:H,color:o,light:front.light};
}
