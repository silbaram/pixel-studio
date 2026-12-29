// A second drawing of holy/heal, twice as fine, from its own code: nothing is scaled up from the old frames.
// Kept from the original: eight petals of light that open one after another round the feet of a body (which is not drawn), a
// hoop that climbs from the floor to over the head and closes there, specks it leaves on its way, sixteen motes that wind
// upward, half of them ending in a heart; the place, the size, the times, the peach and cream; fifty-seven frames.
// New: the petals are petals. They come up as a bud, lean out past their place and swing back, with a vein, a cupped inner
// side and a lit rim, and at the end they come apart into light from the tips down. The hoop is a band with a front and a
// back that draws a thin veil up after it. Each mote pulls a tapering thread along its winding way, and where the thread ends
// a heart swells, beats once, and floats off. `halves` gives what is behind the body and what is in front of it apart;
// `render` puts the one over the other.
import {clamp,dice,grain,keep,mix,smooth} from '../remake-1/relief-forge.js';
import {over,ramp} from '../remake-2/quiet-ink.js';

const W=160,H=208,LAST=57,CX=80,FEET=184,SY=.3,LIFT=4.8,TOP=22.2,HEAD=86,N=8,TURN=.4/30,{sin,cos,floor,ceil,round,min,max,abs,hypot,exp,sqrt,PI}=Math,TAU=PI*2;
const WARM=ramp('#3d2027 #5c2f2d #7d3f35 #a45c3f #c97a4a #de9859 #f2b46a #f9c77f #ffd994 #ffe5b1 #fff0cf #fff6e2 #fffaf2 #ffffff'),warm=v=>WARM[clamp(round(v),0,13)];
const seg=(v,a,b)=>clamp((v-a)/(b-a)),spring=(k,s=1.9)=>k>=1?1:1+(s+1)*(k-1)**3+s*(k-1)**2;

// a heart: how deep a point lies inside it; it is 38 wide and 32 high
const depth=(u,v)=>{u=abs(u);return max(9.8-hypot(u-9.2,v+6.2),min(-.687*u-.727*(v-16),u<9.2?v+9.5-u*.36:(v+6.2-(u-9.2)*1.058)*.687));};
const way=(m,a)=>{const g=m.g+m.spin*a,r=m.r*(1-m.pull*a/m.life);return [CX+cos(g)*r,m.y-m.up*a+sin(g)*r*.1,sin(g)];};

// a heart floats up from where its thread ends, and has at most thirteen frames
const stay=m=>min(13,LAST-.6-m.t0-m.life),float=(m,a)=>{const [x,y]=way(m,m.life);return [x+1.6*(sin(a*.42+m.g)-sin(m.g)),y-13*(1-(1-a/stay(m))**1.7)];};
// how near two of them come while both are there, less the room they need
const room=(m,o)=>{let gap=99;for(let t=ceil(max(m.t0+m.life,o.t0+o.life));t<min(m.t0+m.life+stay(m),o.t0+o.life+stay(o));t++){const a=float(m,t-m.t0-m.life),b=float(o,t-o.t0-o.life);gap=min(gap,hypot(a[0]-b[0],a[1]-b[1])-m.size-o.size);}return gap;};

const plan=keep(seed=>{
  const q=dice(seed,72),petals=Array.from({length:N},(_,k)=>({g:k/N*TAU+.2,t0:.6+k*3%N*1.05,wide:q.in(8.6,10.4),tall:(k%2?15:19)+q.in(-.8,.8),shut:37.5+k*.6,u:q()*256}));
  // a winding way is drawn again as long as what opens at its end would run into a heart, or a heart would open before the face
  const motes=[],add=make=>{
    let best=null,most=-99;
    for(let go=0;go<240&&most<1.5;go++){const m=make(),free=motes.reduce((k,o)=>m.heart||o.heart?min(k,room(m,o)):k,m.heart?FEET-HEAD-m.size-way(m,m.life)[1]:99);if(!best||free>most){best=m;most=free;}}
    motes.push(best);
  };
  petals.forEach((p,k)=>add(()=>({t0:6+k*1.5,g:p.g,r:29,pull:q.in(-.15,.55),y:FEET-4,spin:(k%2?1:-1)*q.in(.115,.16),up:q.in(2.7,3.9),life:q.in(22.5,28),heart:k%2===1,size:q.in(6.2,7.2)})));
  for(let k=0;k<8;k++)add(()=>({t0:TOP+q.in(0,1.8),g:k/8*TAU,r:q.in(24,38),pull:q.in(-.3,.5),y:FEET-HEAD+q.in(-6,10),spin:(k%2?1:-1)*q.in(.07,.14),up:q.in(.9,2.3),life:q.in(10.5,18),heart:k%2===0,size:q.in(4.7,5.6)}));
  return {petals,motes,
    veil:Array.from({length:30},(_,i)=>({g:(i+q.in(-.3,.3))/30*TAU,long:q.in(5,17)})),
    left:Array.from({length:18},(_,i)=>{const s=i&1?1:-1;return {y:(i+q.in(.1,.9))/18*78,x:s*(i%3?q.in(13,25):q.in(3,12)),far:i%3===0,life:q.in(9,17),up:q.in(.25,.8),size:q.in(1.4,3.6)};}),
    loose:Array.from({length:18},(_,i)=>({k:i%N,t0:q.in(1,7),x:q.in(-3,3),up:q.in(.5,1.5),life:q.in(8,14)}))};
});

export function halves(n,seed=2){
  const t=floor(n),make=()=>({w:W,h:H,color:new Uint32Array(W*H),light:new Uint32Array(W*H)}),back=make(),front=make();
  if(!(t>=0&&t<LAST))return {back,front};
  const P=plan(seed),glow=new Float32Array(W*H),tone=new Float32Array(W*H);
  const put=(f,x,y,c,a=1)=>{x=floor(x);y=floor(y);if(x>1&&y>1&&x<W-2&&y<H-2&&a>.02)over(f.color,y*W+x,c,min(1,a));};
  const shine=(x,y,r,power,wide=1)=>{
    for(let j=max(1,floor(y-r));j<=min(H-2,ceil(y+r));j++)for(let i=max(1,floor(x-r*wide));i<=min(W-2,ceil(x+r*wide));i++){const q=((i+.5-x)/wide)**2+(j+.5-y)**2;if(q<r*r){const k=1-sqrt(q)/r,o=j*W+i;glow[o]=max(glow[o],k*k*power);}}
  };
  const cross=(f,x,y,L,top,arm=.7)=>{
    if(L>2.6)for(const [a,b,m] of [[1,0,arm],[-1,0,arm],[0,1,1],[0,-1,1]])for(let i=0;i<=L*m-1;i++)put(f,x+a*i+1,y+b*i+1,WARM[3],.6);
    for(const [a,b,m] of [[1,0,arm],[-1,0,arm],[0,1,1],[0,-1,1]])for(let i=0;i<=L*m;i++)put(f,x+a*i,y+b*i,warm(top-7*i/max(1,L*m)));
    if(L>4.4)for(const [a,b] of [[1,1],[-1,1],[1,-1],[-1,-1]])put(f,x+a,y+b,WARM[8]);
  };

  // ---- the flower: a petal is a bent leaf, laid down cell by cell along its rib, then given a thin dark line
  const petal=(p,f)=>{
    const grow=seg(t+.5,p.t0,p.t0+9);if(grow<=0)return;
    const end=seg(t,p.shut,p.shut+10.5),g=p.g+TURN*t,ca=cos(g),sa=sin(g),b=spring(grow),lean=(b*.98+.02*sin(t*.3+p.g*3))*(1-.5*end),size=min(1.06,.25+.8*b)*(1-.3*end*end),r0=12,r1=r0+18*lean*size,h=p.tall*size*(1.34-.34*lean);
    if(end>=.8)return;
    const x0=CX+ca*r0,y0=FEET+sa*r0*SY,x2=CX+ca*r1,y2=FEET+sa*r1*SY-h,x1=CX+ca*(r0+(r1-r0)*.82),y1=FEET+sa*(r0+(r1-r0)*.7)*SY-h*.24,L=hypot(x1-x0,y1-y0)+hypot(x2-x1,y2-y1),wide=p.wide*size*(.42+.58*abs(sa)),far=sa<0;
    let a0=W,a1=0,b0=H,b1=0;
    for(let u=0;u<=1;u+=.45/L){
      const v=1-u,x=v*v*x0+2*v*u*x1+u*u*x2,y=v*v*y0+2*v*u*y1+u*u*y2,dx=v*(x1-x0)+u*(x2-x1),dy=v*(y1-y0)+u*(y2-y1),d=hypot(dx,dy)||1,hw=wide*(1-.3*end)*sin(PI*min(1,.1+.9*u)**.82)**.85*(1-.3*u**3);
      for(let s=-hw;s<=hw;s+=.45){
        const X=floor(x-dy/d*s),Y=floor(y+dx/d*s),e=s/hw,side=(-dy/d*s)*.7+(dx/d*s)*.9<0?1:-1;if(X<3||Y<3||X>W-4||Y>H-4)continue;
        const cut=1.1-1.1*end+.1*(grain(X*2.2+p.u,Y*2.2)-.5);if(end&&u>cut)continue;
        // the inner side is a cup, deep along the rib; the outer side is a back, and its far flank lies in shade
        let q=far?4.4+7*u**.9+2.2*abs(e)**1.6:4+7.4*u**.85+1.3*side*abs(e)-.6*abs(e);
        if(abs(e)>.72)q+=1.5;else if(abs(s)<.6&&u>.1&&u<.86)q+=far?-1.4:1.7;else if(abs(abs(e)-.44)<.07&&u>.2&&u<.8)q-=.9;
        if(u>.9||end>.06&&u>cut-.05&&u>.3)q=12.6;tone[Y*W+X]=max(1,q);a0=min(a0,X);a1=max(a1,X);b0=min(b0,Y);b1=max(b1,Y);
      }
    }
    for(let j=b0-1;j<=b1+1;j++)for(let i=a0-1;i<=a1+1;i++){
      const o=j*W+i;if(tone[o]){put(f,i,j,warm(tone[o]));continue;}
      if(tone[o-1]||tone[o+1]||tone[o-W]||tone[o+W])put(f,i,j,WARM[j>FEET-2?3:2],.9*(1-end*.7));
    }
    for(let j=b0;j<=b1;j++)tone.fill(0,j*W+a0,j*W+a1+1);
    shine(x2,y2,15,.55*min(1,b)*(1-end));
  };
  const flower=f=>{for(const p of [...P.petals].sort((a,b)=>sin(a.g+TURN*t)-sin(b.g+TURN*t)))if((sin(p.g+TURN*t)<0)===(f===back))petal(p,f);};
  // what is left of a petal goes up as light
  for(const s of P.loose){
    const p=P.petals[s.k],a=t-p.shut-s.t0;if(a<0||a>=s.life)continue;const k=a/s.life,g=p.g+TURN*t,f=sin(g)<0?back:front,x=CX+cos(g)*(25-a*.3)+s.x,y=FEET+sin(g)*8-13-s.up*a;
    put(f,x,y,warm(11.5-5*k),1-k*.5);put(f,x,y+1,WARM[5],(1-k)*.8);
  }

  // ---- the hoop: a band, its near side broad, its far side thin, with a veil drawn up under it
  const climb=v=>{const k=seg(v,LIFT,TOP);return HEAD*(.5-.5*cos(PI*k));},shut=t>TOP?1-(t-TOP)/3.8:1;
  const hoop=f=>{
    if(t<LIFT||shut<.58)return;const Y=FEET-climb(t),R=mix(32,24,seg(t,LIFT,TOP))*shut,s=f===back?-1:1,speed=climb(t+.5)-climb(t-.5);
    for(const c of P.veil){
      if((sin(c.g)<0)!==(s<0)||shut<1)continue;const x=CX+cos(c.g)*R,y=Y+sin(c.g)*R*SY,L=min(c.long*speed/5.6,FEET-Y);
      for(let i=2;i<L;i++)put(f,x,y+i,warm(9.6-5*i/L),(s<0?.5:.62)*(1-i/L));
    }
    // two thinner hoops follow, broken into strokes
    if(shut===1)for(const [d,a] of [[2,.6],[4.2,.36]]){const y1=FEET-climb(t-d),r=mix(32,24,seg(t-d,LIFT,TOP));if(t-d<LIFT||y1-Y<4)continue;for(let g=0;g<=PI;g+=.45/r)if(sin(g*9+d*3+t*.5)>-.25)put(f,CX+cos(g)*r,y1+s*sin(g)*r*SY,WARM[s<0?5:6],a);}
    for(let g=0;g<=PI;g+=.4/R){
      const k=sin(g),x=CX+cos(g)*R,y=Y+s*k*R*SY,run=exp(-(((g*s-t*.42)%TAU+TAU)%TAU)/.5);
      if(s<0){put(f,x,y-1,WARM[3],.7);put(f,x,y,warm(9.4+3*run-1.4*k));put(f,x,y+1,WARM[5],.8);continue;}
      const w=1.4+1.5*k;put(f,x,y-1,WARM[3],.75);for(let i=0;i<=w;i++)put(f,x,y+i,warm(12.8-2.4*i+2*run));put(f,x,y+floor(w)+1,WARM[3],.85);
    }
    if(s>0){shine(CX,Y,R+15,.62,1.05);for(let i=-2;i<=2;i++)shine(CX+i*R*.46,Y+3,15,.6);}
  };

  // ---- the specks it leaves beside the body
  for(const s of P.left){
    let born=LIFT;while(climb(born)<s.y)born+=.25;const a=t-born;if(a<0||a>=s.life)continue;
    const k=a/s.life,L=s.size*sin(PI*min(1,k*.9+.1))**.7,x=CX+s.x,y=FEET-s.y-s.up*a,f=s.far?back:front;if(L>1.4)cross(f,x,y,L,12.8-3*k);else put(f,x,y,warm(10-4*k),1-k*.5);
  }

  // ---- the motes: a thread along the winding way; it is drawn on the side of the body where it lies
  const motes=f=>{
    for(const m of P.motes){
      const a=t-m.t0;if(a<0||a>=m.life+5)continue;
      const tail=m.y>FEET-20?22:13;
      for(let j=tail;j>=0;j--){
        const b=a-j*.32;if(b<0||b>=m.life)continue;const [x,y,z]=way(m,b);if((z<0)!==(f===back))continue;
        const k=1-j/(tail+1),w=k>.55?1:0;for(let i=0;i<=w;i++)put(f,x+i,y,warm((f===back?2.6:3.4)+(f===back?6.4:9)*k-i*2.4),.3+.7*k);
      }
      if(a<m.life){const [x,y,z]=way(m,a);if((z<0)===(f===back)){if(z>=0)cross(f,x+.5,y+.5,3.4,13,1);shine(x,y,11,z<0?.3:.6);}}
    }
  };
  // where it ends a heart swells, beats, and floats off; every other one is only a glint
  const ends=()=>{
    for(const m of P.motes){
      const a=t-m.t0-m.life,life=stay(m);if(a<0||a>=life)continue;
      const k=a/life,[x,y]=float(m,a);
      if(!m.heart){const L=(3+4*sin(PI*min(1,k+.25)))*(1-k*.75);cross(front,x,y,L,13,.75);shine(x,y,12,.55*(1-k));continue;}
      const s=m.size*spring(min(1,(a+1)/4.5),2.6)*(1+.14*exp(-(((a-6.4)/1.1)**2)))*(1-.72*smooth(.7,1,k)),q=s/19,B=ceil(s)+1,X=round(x),Y=round(y);
      for(let j=-B;j<=B;j++)for(let i=-B;i<=B;i++){
        const u=(i+.5)/q,v=(j+.5)/q,e=depth(u,v)*q;if(e<-.9)continue;
        put(front,X+i,Y+j,e<.35?WARM[2]:warm((u<0&&v<2&&e>.9&&hypot(u+8,v+7)<7?13:9.4-u*.1-v*.17-(e<1.4&&u+v>0?1.6:0))),e<.35?.92:1);
      }
      shine(x,y,17,.72*(1-k*.8));
    }
  };

  // ---- the warm pool, then everything from far to near
  const pool=smooth(0,6,t)*(1-smooth(39,52.5,t));shine(CX,FEET-4,48,.62*pool,1.15);
  flower(back);hoop(back);motes(back);
  hoop(front);flower(front);motes(front);
  // the hoop closes over the head: a small flower of rays
  const c=t-TOP;if(c>=1.6&&c<8.4){
    const k=(c-1.6)/6.8,Y=FEET-HEAD-1;for(let i=0;i<8;i++){const g=(i+.5)/8*TAU,d=4+15*(1-(1-k)**2.2),L=9*(1-k)**.8;for(let j=0;j<=L;j++){const e=j/L,x=CX+cos(g)*(d+j),y=Y+sin(g)*(d+j)*.82;put(front,x,y,warm(12.6-4*e-4*k));if(e<.6)put(front,x,y+1,WARM[4],.8);}}
    cross(front,CX,Y,15*(1-k)**1.4+1,13,.8);
  }
  if(c>=0&&c<10)shine(CX,FEET-HEAD,46,.86*exp(-c/3.4));
  ends();
  for(let j=1;j<H-1;j++)for(let i=1;i<W-1;i++){
    const o=j*W+i,v=glow[o]&&(front.color[o]>>>24)<120&&min(.92,glow[o])*smooth(0,12,min(i,W-1-i,j,H-1-j));if(v>.012)front.light[o]=round(50*v)|round(20*v)<<8|round(3*v)<<16;
  }
  return {back,front};
}
export function render(n,seed=2){
  const {back,front}=halves(n,seed),color=back.color;
  for(let o=0;o<W*H;o++){const c=front.color[o];if(c)over(color,o,(c|0xff000000)>>>0,(c>>>24)/255);}
  return {w:W,h:H,color,light:front.light};
}
