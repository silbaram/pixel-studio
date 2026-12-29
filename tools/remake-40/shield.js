// A second drawing of holy/divine-shield, twice as fine, from its own code: nothing is scaled up from the old frames.
// Kept from the original: a bubble of gold light round a body (which is not drawn), eight meridians that turn an eighth of a
// round in a loop, the equator with a light wherever they cross it, the pole they all come from, a sheen that crosses once
// and then rests, the seal where the bubble meets the floor, a curl of shine, motes that rise inside; seventy-two frames.
// New: a real sphere. The meridians are ribbons laid on it, a little wound, broad where they face us, thin as they go over
// the edge, and dim and thin on the far side. The film is clear in the middle and thickens in steps to the rim, so whoever
// stands inside is seen. The sheen is a reflection on a curved face: a sickle at the lower left, wide in the middle, a
// sickle again at the upper right. When it has gone by, the crossings light up from left to right, and then the pole.
// `halves` gives what is behind the body and what is in front of it apart; `render` puts the one over the other.
import {clamp,dice,keep,mix,smooth} from '../remake-1/relief-forge.js';
import {over,ramp} from '../remake-2/quiet-ink.js';

const W=176,H=168,LOOP=72,CX=88,FEET=136,CY=FEET-44,TILT=.34,N=4,WIND=.3,CAP=1.24,FLAT=.26,{sin,cos,floor,ceil,round,min,max,abs,hypot,exp,atan2,asin,sqrt,PI}=Math,TAU=PI*2,STEP=PI/N;
const GOLD=ramp('#3b1d2a #5b2c2b #7a3a2c #9f4f2d #c4652e #da8337 #f0a040 #f8b94f #ffd25e #ffe17f #fff0a0 #fff6c0 #fffbe0 #ffffff'),gold=v=>GOLD[clamp(round(v),0,13)];
const wrap=(v,m)=>((v%m)+m)%m,sT=sin(TILT),cT=cos(TILT);

// the sphere under every cell, near side and far side: which meridian it lies on (as a turn, already wound), its latitude, and
// how fast both change from cell to cell, so that a ribbon can be given its width on the screen
const globe=keep(radius=>{
  const R=2*radius,B=ceil(R)+2,S=2*B,make=()=>({turn:new Float32Array(S*S),lat:new Float32Array(S*S),dt:new Float32Array(S*S),dl:new Float32Array(S*S)}),d=new Float32Array(S*S),psi=new Float32Array(S*S),deep=new Float32Array(S*S);
  const on=(x,y,side)=>{const z=side*sqrt(max(0,1-x*x-y*y)),Y=-y*cT+z*sT,Z=y*sT+z*cT,lat=asin(clamp(Y,-1,1));return [atan2(x,Z)-WIND*lat,lat];};
  const sides=[1,-1].map(side=>{
    const m=make();
    for(let j=0;j<S;j++)for(let i=0;i<S;i++){
      const x=(i+.5-B)/R,y=(j+.5-B)/R,o=j*S+i,h=.5/R;d[o]=hypot(x,y);if(d[o]>=1)continue;
      const [u,l]=on(x,y,side),k=1/max(1,(d[o]+h)/.9995),[a,la]=on((x+h)*k,y*k,side),[b,lb]=on(x*k,(y+h)*k,side),far=v=>abs(wrap(v+PI,TAU)-PI)*2;
      m.turn[o]=u;m.lat[o]=l;m.dt[o]=hypot(far(a-u),far(b-u))+1e-4;m.dl[o]=hypot(la-l,lb-l)*2+1e-4;
      if(side>0){deep[o]=sqrt(1-d[o]**2);psi[o]=atan2((x-y)*Math.SQRT1_2,deep[o]);}
    }
    return m;
  });
  return {R,B,S,d,psi,deep,near:sides[0],far:sides[1]};
});
const place=(R,lat,lon)=>{const X=cos(lat)*sin(lon),Y=sin(lat),Z=cos(lat)*cos(lon);return [CX+R*X,CY-R*(Y*cT-Z*sT),Y*sT+Z*cT];};

const plan=keep(seed=>{
  const q=dice(seed,62);
  return {start:q.in(-.1,.1),
    motes:Array.from({length:11},(_,i)=>({t0:(i+q.in(-.3,.3))/11*LOOP,life:q.in(38,62),x:(i*4%11+q.in(.1,.9))/11*1.4-.7,sway:q.in(1.6,4),at:q()*TAU,size:q()<.4?1.6:1})),
    sparks:Array.from({length:6},(_,i)=>({t0:i*12+q.in(0,8),life:q.in(10,17),lat:q.in(-.75,.95),lon:(i*2%6+q.in(.1,.9))/6*2.2-1.1,size:q.in(3,5.4)}))};
});

export function halves(n,seed=8,radius=29){
  const t=wrap(floor(n),LOOP),P=plan(seed),{R,B,S,d,psi,deep,near,far}=globe(radius),ph=TAU*t/LOOP,phi=STEP*t/LOOP+P.start;
  const make=()=>({w:W,h:H,color:new Uint32Array(W*H),light:new Uint32Array(W*H)}),back=make(),front=make(),glow=new Float32Array(W*H);
  const put=(f,x,y,c,a=1)=>{x=floor(x);y=floor(y);if(x>1&&y>1&&x<W-2&&y<H-2&&a>.02)over(f.color,y*W+x,c,min(1,a));};
  const shine=(x,y,r,power)=>{
    for(let j=max(1,floor(y-r));j<=min(H-2,ceil(y+r));j++)for(let i=max(1,floor(x-r));i<=min(W-2,ceil(x+r));i++){const q=(i+.5-x)**2+(j+.5-y)**2;if(q<r*r){const k=1-sqrt(q)/r,o=j*W+i;glow[o]=max(glow[o],k*k*power);}}
  };
  const cross=(x,y,L,top)=>{for(const [a,b,m] of [[1,0,.7],[-1,0,.7],[0,1,1],[0,-1,1]])for(let i=0;i<=L*m;i++)put(front,x+a*i,y+b*i,gold(top-6*i/L/m));if(L>4)for(const [a,b] of [[1,1],[-1,1],[1,-1],[-1,-1]])put(front,x+a,y+b,GOLD[9]);};

  // where the sheen stands on the curve, from edge to edge in the first forty-two frames
  const sweep=t<42?mix(-1.75,1.95,smooth(-6,48,t)*1.12-.06):9,sheen=o=>{const q=psi[o]-sweep;return abs(q)<.15?1:q>=.15&&q<.19?.9:abs(q)<.25?.5:q>-.43&&q<-.37?.6:0;};
  // the seal on the floor, its far half behind the body
  const rf=R*R>(FEET-CY)**2?sqrt(R*R-(FEET-CY)**2)*.94:0,seal=f=>{
    if(rf<4)return;const s=f===back?-1:1;
    for(let g=0;g<=PI;g+=.4/rf){const x=CX+cos(g)*rf,y=FEET+s*sin(g)*rf*FLAT,k=sin(g);
      if(s<0)put(f,x,y,GOLD[5],.12);else{put(f,x,y+1,GOLD[4],.9);put(f,x,y,gold(7+4*k**3));if(k>.5)put(f,x,y-1,gold(5+3*k),.5);}}
  };

  // the far side: the same ribbons seen through the bubble, dim and thin
  for(let j=0;j<S;j++)for(let i=0;i<S;i++){
    const o=j*S+i;if(d[o]>=.97)continue;
    const q=wrap(far.turn[o]-phi+STEP/2,STEP)-STEP/2,e=abs(q)/far.dt[o],z=deep[o],lat=far.lat[o],l=abs(lat)/far.dl[o];
    if(abs(lat)<CAP&&e<.35+.5*z)put(back,CX-B+i,CY-B+j,GOLD[4],.44);else if(l<.35+.35*z)put(back,CX-B+i,CY-B+j,GOLD[4],.34);
  }
  seal(back);

  // the near side: film, ribbons, rim
  for(let j=0;j<S;j++)for(let i=0;i<S;i++){
    const o=j*S+i,k=d[o],x=CX-B+i,y=CY-B+j,rim=(k-1)*R;if(rim>=.6)continue;
    const a=(i+.5-B)/R,b=(j+.5-B)/R,lit=-.6*a-.8*b,s=k<1?sheen(o):0;
    if(rim>-2.6){
      // the rim: a dark thread, a bright band, a soft inner edge; two lights slide along it, one after the other
      const g=atan2(b,a),run=[0,PI].reduce((m,h)=>{const u=wrap(ph+h+.8-g+.1,TAU);return max(m,u<.1?u/.1:exp(-(u-.1)/.3));},0);
      if(rim>-.5)put(front,x,y,GOLD[lit>.3?4:3],.92);
      else if(rim>-1.7)put(front,x,y,gold(7.6+3.4*lit+3.6*run+3*s));
      else put(front,x,y,gold(5.6+2*lit+3*run+3*s),.62+.3*run);
      continue;
    }
    // the film: nothing in the middle, thicker in steps towards the rim
    const veil=k>.955?.34:k>.9?.22:k>.82?.13:k>.7?.07:0;if(veil)put(front,x,y,GOLD[lit>.1?7:5],veil);
    if(s)put(front,x,y,GOLD[s===1?7:s===.9?11:6],s===1?.34:s===.9?.6:s*.42);
    const q=wrap(near.turn[o]-phi+STEP/2,STEP)-STEP/2,z=deep[o],lat=near.lat[o],e=q/near.dt[o],pole=smooth(CAP,.7,abs(lat)),hw=(.55+1.05*z)*(.55+.45*pole),el=lat/near.dl[o],hl=.5+.5*z,cap=abs(abs(lat)-CAP)/near.dl[o];
    if(abs(lat)<CAP&&abs(e)<hw+.9){
      if(abs(e)>hw){if(e>0||z<.5)put(front,x,y,GOLD[3],.5);}
      else put(front,x,y,gold(7.6+2.4*lit-1.7*e/hw*(.4+.6*z)+3.6*s-1.2*z),s?1:mix(1,.84,smooth(.6,.95,z)));
    }else if(cap<.75&&lat>0)put(front,x,y,gold(8.4+2*lit+3*s));
    else if(abs(el)<hl)put(front,x,y,gold(7+2*lit+4*s),.92);
    else if(el<0&&el>-hl-.9)put(front,x,y,GOLD[3],.42);
  }
  // a curl of shine up on the left and its faint echo low on the right
  for(let g=3.5;g<4.3;g+=.4/R){const w=1.5*sin(PI*(g-3.5)/.8)**.7;for(let r=-w;r<=w;r+=.6)put(front,CX+cos(g)*(R*.8+r),CY+sin(g)*(R*.8+r),GOLD[r<-.6?10:12]);}
  for(let r=0;r<2;r++)put(front,CX+cos(3.32)*R*.8+r,CY+sin(3.32)*R*.8,GOLD[12]);
  for(let g=.45;g<.86;g+=.4/R)put(front,CX+cos(g)*R*.83,CY+sin(g)*R*.83,GOLD[8],.7);

  // the crossings of the equator: small cut stones that light up from left to right when the sheen has gone
  for(let k=0;k<2*N;k++){
    const [x,y,z]=place(R,0,phi+k*STEP);if(z<.12)continue;
    const when=t-44-8*((x-CX)/R+1),fire=when>-2&&when<9?sin(PI*(when+2)/11):0,w=1.2+1.4*z;
    for(let b=-3;b<=3;b++)for(let a=-3;a<=3;a++){const m=abs(a)+abs(b);if(m<=w+1)put(front,floor(x)+a,floor(y)+b,m>w?GOLD[2]:gold((b<0||a<0&&b===0?11.4:8.4)+3*fire),m>w?.75:1);}
    if(fire>.1){cross(x,y,2+7*fire*z,13);shine(x,y,18,.8*fire);}
  }
  // the pole, last of all
  const [px,py]=place(R,PI/2,0),crown=t>58||t<4?sin(PI*wrap(t-58,LOOP)/18):0;
  for(let b=-3;b<=3;b++)for(let a=-3;a<=3;a++){const m=abs(a)*.8+abs(b)*1.2;if(m<=3.4)put(front,floor(px)+a,floor(py)+b,m>2.2?GOLD[3]:gold(b<0?12:9.4));}
  cross(px,py,3+5*crown,13);shine(px,py,20,.4+.5*crown);

  for(const s of P.sparks){
    const k=wrap(t-s.t0,LOOP)/s.life;if(k>=1)continue;const L=s.size*sin(PI*k),[x,y,z]=place(R,s.lat,s.lon+STEP*wrap(t-s.t0,LOOP)/LOOP);if(L<1||z<.2)continue;cross(x,y,L,12.4);
  }
  // motes that rise inside it and thin away under the top
  for(const s of P.motes){
    const u=wrap(t-s.t0,LOOP)/s.life;if(u>=1)continue;
    const x=CX+s.x*R+s.sway*sin(u*6+s.at),y=CY+R*.72-u*R*1.36,k=sin(PI*u)**.7;if(hypot(x-CX,y-CY)>R-6||k<.1)continue;
    for(const [a,b] of s.size>1?[[0,0],[1,0],[0,1],[1,1]]:[[0,0],[0,1]])put(front,x+a,y+b,gold((b?6.4:10)-2*u),.25+.7*k);
  }
  seal(front);

  // the light: it hugs the bubble, inside and out, and lies on the floor
  for(let j=max(1,floor(CY-R-16));j<=min(H-2,ceil(CY+R+16));j++)for(let i=max(1,floor(CX-R-16));i<=min(W-2,ceil(CX+R+16));i++){const e=hypot(i+.5-CX,j+.5-CY)-R,v=e>0?1-e/15:1+e/24;if(v>0){const o=j*W+i;glow[o]=max(glow[o],.62*v*v);}}
  if(rf)for(let i=-2;i<=2;i++)shine(CX+i*rf*.5,FEET,24,.34);
  for(let j=1;j<H-1;j++)for(let i=1;i<W-1;i++){
    const o=j*W+i,v=glow[o]&&(front.color[o]>>>24)<120&&min(.92,glow[o])*smooth(0,12,min(i,W-1-i,j,H-1-j));if(v>.012)front.light[o]=round(48*v)|round(19*v)<<8|round(v)<<16;
  }
  return {back,front};
}
export function render(n,seed=8,radius=29){
  const {back,front}=halves(n,seed,radius),color=back.color;
  for(let o=0;o<W*H;o++){const c=front.color[o];if(c)over(color,o,(c|0xff000000)>>>0,(c>>>24)/255);}
  return {w:W,h:H,color,light:front.light};
}
