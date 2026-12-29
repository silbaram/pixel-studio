// A second drawing of water/ripples, twice as fine, from its own code: nothing is scaled up from the old frames.
// Kept from the original: a pool of still dark water seen at a low angle, four drops on one place in two seconds, rings that
// open quickly and slow down, light on the side of the swell that is turned to it, broken crests, winking glints; the blues,
// the place, the size; sixty frames, round and round.
// New: the water has a height. Each drop falls into sight, leaves a dent, throws up a thin jet, and the bead that comes off it
// falls back and makes a small ring of its own. A ring is a train of waves: long ones run ahead, short ones follow, crests are
// born at its back and are lost at its front, and it sinks as it widens. What lies behind a swell is hidden by it, and light
// is seen where the slope would throw it to the eye.
// `halves` gives the far half of the water behind and the near half in front, so that something can stand in it; `render`
// puts the one over the other.
import {clamp,dice,grain,keep,mix,smooth} from '../remake-1/relief-forge.js';
import {over,ramp} from '../remake-2/quiet-ink.js';

const W=272,H=104,LOOP=60,CX=136,CY=60,LOW=.26,REACH=128,EVERY=15,LIFE=60,{sin,cos,floor,ceil,round,min,max,abs,hypot,sqrt,exp,atan2,PI}=Math,TAU=PI*2;
const WATER=ramp('#0a1630 #123063 #1b5596 #2a7fc4 #45a9e3 #86d3f5 #cdf1ff #ffffff'),water=v=>WATER[clamp(round(v),0,7)];
// the light it gives, taken from its own ink; little red in it, so it does not bleach a pale ground
const LAMP=[(WATER[4]&255)*.26,(WATER[4]>>>8&255)*.34,(WATER[4]>>>16&255)*.34];
const wrap=(v,m)=>((v%m)+m)%m;
const FAR=new Float32Array(256*256);for(let z=0;z<256;z++)for(let x=0;x<256;x++)FAR[z*256+x]=hypot(x-127.5,z-127.5);

const plan=keep(seed=>{
  const q=dice(seed,353);
  return {
    u:q()*256,v:q()*256,
    drops:Array.from({length:4},()=>({heavy:q.in(.86,1.14),ph:q()*TAU,jet:q.in(.9,1.15)})),
    glints:Array.from({length:18},(_,i)=>({at:(i+q())/18*LOOP,life:q.in(7,14),a:q.in(.25,PI-.25)*(q()<.3?-1:1),ring:floor(q()*3),s:q.in(1.4,3.4)})),
  };
});
// how far out a ring has come, and the train of waves it is
const out=a=>4+116*(1-(1-a/LIFE)**3);

export function halves(n,seed=2){
  const t=wrap(floor(n),LOOP),make=()=>({w:W,h:H,color:new Uint32Array(W*H),light:new Uint32Array(W*H)}),back=make(),front=make();
  const put=(f,x,y,c,k=1)=>{x=floor(x);y=floor(y);const e=min(x,W-1-x,y,H-1-y);if(e<2)return;k=min(1,k)*(e<12?smooth(1,12,e):1);if(k>.03)over(f.color,y*W+x,c,k);};
  const glow=new Float32Array(W*H),shine=(x,y,r,power,wide=1)=>{
    for(let j=max(1,floor(y-r));j<=min(H-2,ceil(y+r));j++)for(let i=max(1,floor(x-r*wide));i<=min(W-2,ceil(x+r*wide));i++){const q=((i+.5-x)/wide)**2+(j+.5-y)**2;if(q<r*r){const v=power*(1-sqrt(q)/r)**1.7,o=j*W+i;if(v>glow[o])glow[o]=v;}}
  };
  const star=(f,x,y,s,k,a,b)=>{const r=round(s);for(let i=-r;i<=r;i++){const c=abs(i)*2<=r?a:b,q=k*(1-abs(i)/(r+1)*.55);put(f,x+i,y,c,q);if(i)put(f,x,y+i,c,q);}};
  const trail=(f,x,y,X,Y,k,ink)=>{const L=max(1,ceil(max(abs(X-x),abs(Y-y))));for(let i=0;i<=L;i++)put(f,mix(x,X,i/L),mix(y,Y,i/L),ink(i/L),k*(1-i/L*.6));};
  const P=plan(seed),SIZE=560,high=new Float32Array(SIZE+4),slope=new Float32Array(SIZE+4);
  // the height of the water at every quarter of a cell from the middle: all the trains that are under way, laid on each other
  for(let k=0;k<4;k++)for(const echo of [0,1]){
    const p=P.drops[k],a=wrap(t-k*EVERY-(echo?9.5:0),LOOP);if(echo&&a>26)continue;
    const R=echo?out(a)*.5:out(a),w=(echo?5:7)+a*.36,power=(echo?.8:3)*p.heavy*(1-a/(echo?26:LIFE))**1.35*min(1,(a+.4)/2.4);
    if(power<.02)continue;
    for(let i=0;i<SIZE;i++){const r=i/4,d=(r-R)/w;if(d>2.3||d<-2.6)continue;const c=r-R;high[i]+=power*exp(-d*d)*cos((.52-.0036*a)*c*(1-.06*d)-a*.42);}
  }
  // the dent and the jet of the newest drop
  const g=wrap(t,EVERY),k0=floor(t/EVERY),p0=P.drops[k0];
  for(let i=0;i<120;i++){const r=i/4;high[i]+=(g<4?-5.5*sin((g+.6)/4.6*PI)*exp(-((r/7)**2)):g<9?5.2*sin((g-4)/5*PI)*exp(-((r/3.6)**2)):0)*p0.heavy;}
  for(let i=1;i<SIZE;i++)slope[i]=(high[i+1]-high[i-1])*2;
  // the lines along which a swell is highest
  const top=new Uint8Array(SIZE+1);for(let i=4;i<SIZE-4;i++)if(high[i]>.35&&high[i]>=high[i-1]&&high[i]>high[i+1])for(let k=-2;k<=2;k++)top[i+k]=1;

  // the water, column by column from far to near: a swell hides what is behind it
  for(let x=0;x<256;x++){
    let last=1e3;
    for(let z=255;z>=0;z--){
      const Z=z-127.5,r0=FAR[z*256+x];if(r0>REACH)continue;
      const X=x-127.5,wob=(grain(x*.3+P.u,z*.3+P.v)-.5)*(1+r0*.03),r=max(0,r0+wob),i=min(SIZE,round(r*4)),hgt=high[i],s=slope[i],y=CY+Z*LOW-hgt,Y=floor(y);
      if(Y>=last)continue;
      const e=r0/REACH,edge=1-smooth(.62,1,e),nx=X/max(1,r0),nz=Z/max(1,r0),face=-s*nz*.8+abs(s*nx)*.3+s*nx*.16,f=Z<0?back:front;
      // still water is dark and lets the ground through; a slope turned to the light shows the sky, the other the deep
      const still=1.1+.5*(grain(x*.35+t*(256/LOOP),z*1.5+P.u)-.5);
      const shine_=face*1.35,c=shine_>.2?min(4.6,still+1+shine_*2.1)-(e>.55?.7:0):shine_<-.24?0:still,k=(shine_>.2?min(.96,.55+shine_*.9):shine_<-.24?min(.86,.5-shine_*.5):.55)*edge;
      const crest=top[i],need=.6-min(.6,hgt*.5),torn=grain(atan2(Z,X)*34+P.u,r0*.12+P.v);
      for(let v=Y;v<min(last,Y+4);v++)put(f,8+x,v,crest&&v===Y&&torn>need?water(min(7,4.3+hgt*.95+(Z>0?.5:0))):water(c),crest&&v===Y&&torn>need?min(1,.5+hgt*.6)*edge:k);
      if(crest&&torn>need&&!(x&3))shine(8+x,Y,6,.26*min(1,hgt*.6)*edge);
      last=Y;
    }
  }

  // the drop: it is seen to fall, it strikes, a crown stands up, a bead goes up on the jet and comes back
  const next=P.drops[(k0+1)%4],fall=EVERY-g;
  if(fall<=5){const y=CY-1-.95*fall*(fall+1.8),v=.95*(2*fall+1.8);trail(front,CX,y-2,CX,y-3-v*.5,.9,u=>water(6-u*3));for(let j=-3;j<=3;j++)for(let i=-3;i<=3;i++)if(hypot(i,j)<2.9*next.heavy)put(front,CX+i,y+j,i+j<-1?WATER[7]:i+j>1?WATER[3]:WATER[5]);}
  if(g<1){star(front,CX,CY,7,1,WATER[7],WATER[5]);shine(CX,CY,20,.6);}
  if(g<5)for(let i=0;i<9;i++){const a=i/9*TAU+p0.ph,b=g+.4,r=3+b*2.5*(.8+.2*sin(i*5)),y=CY+sin(a)*r*LOW-(2.9*b-.62*b*b)*(.8+.3*cos(i*3));if(y<CY+sin(a)*r*LOW+1)put(sin(a)<0?back:front,CX+cos(a)*r,y,water(6.6-g*.6),1);if(g<3)put(sin(a)<0?back:front,CX+cos(a)*r*.86,y+1.5,WATER[5],.8);}
  if(g>=4&&g<10){const b=g-3,top=(5.4*b-.78*b*b)*p0.jet,low=max(0,1-(b/5.2)**2)*8;for(let y=0;y<low;y++){const w2=y<2?2:y<5?1:0;for(let i=-w2;i<=w2;i++)put(front,CX+i,CY-y,i<0?WATER[6]:i>0?WATER[3]:WATER[5]);}if(top>0)for(let j=-2;j<=1;j++)for(let i=-2;i<=1;i++)if(hypot(i+.5,j+.5)<2.1)put(front,CX+i,CY-3-top+j,i+j<-1?WATER[7]:i+j>1?WATER[3]:WATER[5]);}

  // glints that ride the near crests and wink
  for(const p of P.glints){
    const a=wrap(t-p.at,LOOP);if(a>=p.life)continue;
    const age=wrap(p.at,EVERY)+p.ring*EVERY+a,k=sin(a/p.life*PI)*(1-age/LIFE)**.8;if(age>=LIFE||k<.15)continue;
    const r=out(age)-1,x=CX+cos(p.a)*r,y=CY+sin(p.a)*r*LOW-high[round(r*4)];star(sin(p.a)<0?back:front,x,y,p.s*k*1.4,min(1,k*1.8),WATER[7],WATER[5]);shine(x,y,9,.4*k);
  }
  shine(CX,CY,84,.17,1.2);shine(CX,CY,30,.14,1.3);
  for(let o=0;o<glow.length;o++){let v=glow[o];if(v<=.01)continue;const x=o%W,y=o/W|0;v=min(1,v)*smooth(0,14,min(x,W-1-x,y,H-1-y));if(v>.01)front.light[o]=round(LAMP[0]*v)|round(LAMP[1]*v)<<8|round(LAMP[2]*v)<<16;}
  return {back,front};
}

export function render(n,seed=2){
  const {back,front}=halves(n,seed),o=back.color;
  for(let i=0;i<o.length;i++){const v=front.color[i];if(v)over(o,i,(v|0xff000000)>>>0,(v>>>24)/255);}
  return {w:W,h:H,color:o,light:front.light};
}
