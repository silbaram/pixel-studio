// A second drawing of water/drip, twice as fine, from its own code: nothing is scaled up from the old frames.
// Kept from the original: the wet dripstone, the bead that swells at its tip and lets go at frame 23, the fall under
// the same gravity on to a dark puddle at frame 36, the crown, the ring, the small rebound and its second ring, the
// blues and the measures; a loop of 48 frames.
// New: the bead hangs like water: it sags, its neck draws out to a thread, the thread breaks and springs back up, and
// what is left at the tip is where the next one begins. In the air the drop first quivers, then its speed draws it out
// to a fine tail. The puddle is a surface with slopes: every ring is lit on one side and dark on the other, runs to the
// edge and comes back, and is still dying away when the next bead has begun. The crown is a thin wall of water with
// points on its lip; it falls in, and the hollow throws up one column with a bead on it that sinks back.
import {clamp,grain,keep,mix,smooth} from '../remake-1/relief-forge.js';
import {over,ramp} from '../remake-2/quiet-ink.js';

// For an editor: how high the tip hangs above the puddle, in cells of the original (62 as it was), and whether the
// stone is drawn. The moment of the plink and the length of the fall follow from the height.
export const HEIGHT=62,SOURCE=true;

const W=144,H=176,OX=72,OY=156,T=48,{sin,cos,floor,round,min,max,abs,sqrt,hypot,atan2,exp,PI}=Math,TAU=PI*2;
const SEA=ramp('#0a1630 #0e2349 #123063 #17427c #1b5596 #236aad #2a7fc4 #3894d4 #45a9e3 #66beec #86d3f5 #a9e2fa #cdf1ff #e6f8ff #ffffff');
const ROCK=ramp('#141219 #1b1822 #221f2b #2b2735 #34303f #3f3a4c #4a4558 #575166 #655f74 #777289 #8a8498 #a3a3b8');
const wrap=(t,n=T)=>((t%n)+n)%n,sea=v=>SEA[clamp(round(v),0,14)],rock=v=>ROCK[clamp(round(v),0,11)];

// the bead lets go DROP below the tip at GO, and from there falls freely: PULL in dots a frame, every frame
const TIP=OY-HEIGHT*2,DROP=11.2,GO=23.66,PULL=1520/900,FALL=sqrt(2*(HEIGHT*2-DROP)/PULL),HIT=GO+FALL,FLAT=.28,POOL=40;
// Distance to a circle, and to a round rod that goes from one thickness to another; `melt` runs two shapes together.
const disc=(x,y,cy,r)=>hypot(x,y-cy)-r;
const rod=(x,y,y0,y1,r0,r1)=>{const k=clamp((y-y0)/max(.01,y1-y0));return hypot(x,y-mix(y0,y1,k))-mix(r0,r1,k);};
const melt=(a,b,k)=>{const h=clamp(.5+.5*(b-a)/k);return mix(b,a,h)-k*h*(1-h);};

// The stone: a broken lump of ceiling that runs down into a point. Its cells are the same in every frame.
const stone=keep(seed=>{
  const cells=[],low=x=>{
    const cone=TIP-abs(x)*1.24-1.5*sin(abs(x)*.55),under=TIP-15-abs(x+7)*.05+2.4*sin(x*.225)+1.3*sin(x*.65+1)-3*smooth(34,48,abs(x));
    return max(under,cone);
  },high=x=>TIP-27.6+.5*sin(x*.31+2)+.4*sin(x*.83)+8*smooth(40,50,abs(x))**1.5;
  // it ends where it first grows too thin, so that no crumb is left hanging beside it
  let from=-1,to=1;while(from>-47&&low(from-1)-high(from-1)>2)from--;while(to<47&&low(to+1)-high(to+1)>2)to++;
  const inside=(i,j)=>{const x=i+.5-OX,y=j+.5;return x>from&&x<to&&y<low(x)&&y>high(x);};
  for(let j=3;j<=TIP;j++)for(let i=OX-48;i<OX+48;i++){
    if(!inside(i,j))continue;
    const x=i+.5-OX,y=j+.5,a=low(x),b=high(x),edge=!inside(i-1,j)||!inside(i+1,j)||!inside(i,j-1)||!inside(i,j+1);
    // a rough height: lumps, layers, and the round of the point
    const lump=(p,q)=>(grain(p*3+seed*31,q*5+9)*2.2+grain(p*9,q*11+seed*17)*.9)+1.1*sin(q*.62+p*.09+grain(p*2,q*2)*2)+(q>TIP-17?-(((p+1.5)/(1.5+(TIP-q)*.72))**2)*2.4:0);
    const gx=lump(x-1,y)-lump(x+1,y),gy=lump(x,y-1)-lump(x,y+1),l=hypot(gx,gy,1.7),lam=(-gx*.62*-1+gy*.35*-1)/l;
    let c=4.7+3.8*lam-(x+6)*.028-2.6*smooth(a-5,a,y)*(abs(x)>9?1:.35)-1.5*(1-smooth(b+3,b+8,y+grain(i*5,j*3)*2));
    if(edge)c=y<b+2?2.2:.4;
    cells.push([i,j,clamp(c,0,9.5),edge]);
  }
  return cells;
});

export function render(n,seed=1){
  const f={w:W,h:H,color:new Uint32Array(W*H),light:new Uint32Array(W*H)},t=wrap(floor(n));
  const put=(x,y,c,a=1)=>{x=floor(x);y=floor(y);if(x>1&&y>1&&x<W-2&&y<H-2&&a>.02)over(f.color,y*W+x,c,min(1,a));};
  // cold light, mostly blue, and little of it on bare ground, so that a pale one is not burnt white
  const glow=(x,y,rx,ry,k,air=.4)=>{for(let j=max(2,floor(y-ry));j<=min(H-3,y+ry);j++)for(let i=max(2,floor(x-rx));i<=min(W-3,x+rx);i++){
    const d=hypot((i+.5-x)/rx,(j+.5-y)/ry);if(d>=1)continue;const o=j*W+i,l=f.light[o],q=(1-d*d)**2*k*mix(air,1,(f.color[o]>>>24)/255)*min(1,min(i,W-1-i,j,H-1-j)/8);
    f.light[o]=min(255,(l&255)+round(14*q))|min(255,(l>>>8&255)+round(88*q))<<8|min(255,(l>>>16&255)+round(150*q))<<16;
  }};
  // since the plink; it goes on into the next turn of the loop
  const u=wrap(t+.0001-HIT),fell=t-GO,UP=2.2,PUSH=6.9,back=UP+2*PUSH/PULL,since=u-back;

  // the puddle: how high the water stands at a distance from the middle, from the rings that run over it
  const packet=(r,age,speed,long,power)=>{
    if(age<0)return 0;const c=1.5+speed*age*(1-age*.006),wave=q=>cos((q)/long*TAU)*exp(-((q/(long*1.15))**2)),k=power*exp(-age/11)*smooth(0,1,age+.4);
    return k*(wave(r-c)+.5*wave(r-c+long*1.5)+.55*wave(2*POOL-r-c));
  };
  const level=r=>packet(r,u,2.35,7,1)+packet(r,since,2,5.2,.55)-(u<7?1.5*sin(min(1,u/7)*PI)*exp(-((r/6)**2)):0);
  const shore=a=>1+.018*sin(a*3+1)+.014*sin(a*5+2.4)+.008*sin(a*9);
  const far=[],near=[];
  for(let j=-14;j<=14;j++)for(let i=-POOL-4;i<POOL+4;i++){
    const x=i+.5,z=(j+.5)/FLAT,r=hypot(x,z),a=atan2(z,x),d=r/(POOL*shore(a));if(d>1.04)continue;if(d<1){far[i+POOL+4]??=j;near[i+POOL+4]=j;}
    const e=.7,slope=(level(r+e)-level(r-e))/(2*e),fade=smooth(1.02,.9,d),lean=-(x*.55+z*.75)/max(1,r)*slope*smooth(0,5,r);
    // dark clear water, a sheen that lies toward the far side, and the slopes of the rings on it
    let c=2.1+1.3*smooth(.2,-.9,z/POOL)+.35*sin(x*.13+z*.21+t/T*TAU)+15*lean+6.5*max(0,level(r)-.1)*smooth(1,6,r)*(1.1-.5*(z/POOL));
    put(OX+i,OY+j,sea(c),(.82+.18*min(1,abs(lean)*5))*fade);
  }
  // its far edge catches the light in one fine line, its near edge a little
  for(let i=-POOL-4;i<POOL+4;i++){
    const x=i+.5,k=smooth(1,.5,abs(x)/POOL),a=far[i+POOL+4],b=near[i+POOL+4];if(a===undefined)continue;
    put(OX+i,OY+a,sea(5+3.5*k+.8*sin(x*.4+1)),.35+.65*k);if(b>a)put(OX+i,OY+b,sea(3.6+2*k*smooth(30,0,abs(x+8))),.75);
  }

  // one body of water given by its distance function: dark at the rim, clear within, a spark to the light
  const water=(shape,x0,y0,x1,y1,sx,sy,r,air=1)=>{
    for(let j=floor(y0);j<=y1;j++)for(let i=floor(x0);i<=x1;i++){
      const x=i+.5,y=j+.5,d=shape(x,y);if(d>0)continue;
      const e=.6,gx=shape(x+e,y)-shape(x-e,y),gy=shape(x,y+e)-shape(x,y-e),l=hypot(gx,gy)||1,lam=(-gx*.62-gy*.6)/l,in_=-d;
      // light comes in at the upper left and gathers at the lower right
      let c=in_<1.05?(lam>.45?10.5:lam>-.3?7:4.6):in_<2.2&&r>3?(lam>.3?10:lam<-.45?11.5:8.4):r>3?9+2.6*smooth(-.2,-.9,lam):lam>.2?12:9;
      put(OX+i,j,sea(c),air);
    }
    if(r>1.6){put(OX+sx-r*.38-.5,sy-r*.42,sea(14));if(r>3){put(OX+sx-r*.38-.5,sy-r*.42+1,sea(13));put(OX+sx-r*.38+.5,sy-r*.42-1,sea(13));}}
  };

  if(SOURCE){
    for(const [i,j,c,edge] of stone(seed)){
      // a thin film of water creeps down the point: the stone is darker under it, and it shines where it is thick
      const x=i+.5-OX,y=j+.5,run=TIP-y,mid=x+run*.15+.9*sin(run*.33+1),wet=!edge&&run<23&&abs(mid)<1.6+run*.04,thick=sin(run*.42+t/T*TAU*2)+.5*sin(run*.19+t/T*TAU+2);
      put(i,j,rock(wet?c-1:c));
      if(wet&&abs(mid)<.55)put(i,j,sea(clamp(5.5+3.2*thick,3.5,11)),.45+.35*smooth(-.4,1.2,thick));else if(wet)put(i,j,sea(5),.3);
      if(!wet&&!edge&&run<13&&x>0&&x<run*.55&&grain(i*13,j*17)>.8)put(i,j,rock(c+2.2));
    }
  }
  // the bead: it swells and sags, draws out its neck, and lets go
  const grow=(s,k)=>{
    const r=1.5+4.1*k**1.7,sag=smooth(.55,1,k)*2+smooth(.84,1,k)**2*5.4,quake=.22*sin(s*.85)*k*(1-smooth(.8,.95,k)),cy=TIP-1+r*.86+sag,hang=mix(1.7,2.7,smooth(0,.6,k)),neck=mix(hang,.7,smooth(.78,1,k));
    return {r,cy,shape:(x,y)=>y<TIP-3?1:melt(disc(x*(1+quake*.12),y,cy,r-.25*smooth(.85,1,k)),rod(x,y,TIP-1.2,cy,hang*.8*(1-.2*smooth(.8,1,k)),neck),1.2+1.4*k)};
  };
  if(fell<0){
    const k=clamp(t/GO),b=grow(t,k);water(b.shape,-8,TIP-3,8,b.cy+b.r+2,0,b.cy,b.r);glow(OX,b.cy,8+b.r*2.4,8+b.r*2.4,.24+.24*k,.22);
  }else{
    // the broken thread springs back to the tip and settles into the seed of the next bead
    const long=1.5+7*exp(-fell*.75)*max(0,cos(fell*.9)),r=1.5+.5*exp(-fell*.35)*sin(fell*1.5);
    water((x,y)=>y<TIP-3?1:melt(disc(x,y,TIP-1+r*.86,r),rod(x,y,TIP-1.2,TIP-1+long,1.4,.6),1),-5,TIP-3,5,TIP+11,0,TIP-1+r*.86,r);glow(OX,TIP+1,10,10,.24,.3);
  }
  // the fall
  if(fell>=0&&t<HIT){
    const y=TIP+DROP+.5*PULL*fell*fell,v=PULL*fell,q=.2*exp(-fell*.3)*cos(fell*1.7),r=mix(5.6,4.9,smooth(0,3,fell)),tail=3+v*.62+4*exp(-fell),shape=(x,Y)=>melt(disc(x*(1+q),Y,y,r*(1-.012*v)),rod(x,Y,y-r-tail,y,.35,2.6),2.2);
    water(shape,-8,y-r-tail-1,8,y+r+2,0,y,r);glow(OX,y,15,15+v*.4,.34,.22);
    // a crumb of the thread follows it
    const w=fell-1.6;if(w>0){const Y=TIP+7+.5*PULL*w*w;put(OX,Y,sea(12));put(OX,Y-1,sea(8));if(w>4)put(OX,Y-2,sea(6));}
    // and its image comes up to meet it
    if(OY-y<34){const m=OY+(OY-y)*FLAT;for(let i=-3;i<3;i++)put(OX+i,m,sea(9),.6-abs(i+.5)*.12);}
  }

  // the plink: a thin wall of water stands up round the hollow, seven points on its lip, and falls outward
  const CROWN=8.4,crown=u<CROWN;
  const wall=half=>{
    const k=u/CROWN,R=3.6+8.4*(1-(1-k)**1.9),tall=9.5*sin(min(1,k*1.02+.1)*PI)**.8*(1-.2*k),cells=new Map();
    for(let s=0;s<360;s++){
      const a=s/360*TAU,z=sin(a);if((z<0)!==(half<0))continue;
      const point=max(0,cos(a*7+seed*1.7))**3,h=tall*(.45+.7*point),x0=cos(a)*R,y0=z*R*FLAT;
      for(let e=0;e<=h;e+=.5){
        const q=e/max(.1,h),out=1+q**1.6*.36,lip=e>h-1.1,side=abs(cos(a))>.94,o=floor(OY+y0*out-e)*W+floor(OX+x0*out);
        const c=lip?(half>0?11.5+2*point:9.5+2*point):half>0?mix(4.5,8.5,q)-1.2*cos(a):mix(3.5,6.5,q),al=lip?1:side?.8:half>0?.4+.2*q:.6,was=cells.get(o);
        if(!was||was[1]*20+was[0]<al*20+c)cells.set(o,[c,al]);
      }
      // the points let go of small beads
      if(point>.97&&cos((a*7+seed*1.7))>cos(a*7+seed*1.7+.13)&&cos(a*7+seed*1.7)>=cos(a*7+seed*1.7-.13)){
        const w=u-1.8,rise=tall*.5+4.6*w-.5*PULL*w*w;if(w>0&&rise>0){const X=OX+x0*1.36+cos(a)*w*.9,Y=OY+y0*1.36-rise;cells.set(floor(Y)*W+floor(X),[12.5,1]);cells.set(floor(Y+1)*W+floor(X),[7,.9]);}}
    }
    for(const [o,[c,al]] of cells)put(o%W,floor(o/W),sea(c),al*(1-smooth(.78,1,k)*.7));
  };
  if(crown){wall(-1);wall(1);glow(OX,OY-2,28,14,.5*(1-u/CROWN),.2);}
  // the rebound: one column out of the hollow with a bead on it; on the way down the stem sinks first and lets it go
  const w=u-UP,h=PUSH*w-.5*PULL*w*w;
  if(w>0&&h>0){
    const thin=smooth(2,6,w),top=OY-h,r=mix(2.1,3,smooth(0,3,w)),stem=OY-h*(1-.8*smooth(4.2,7,w)),foot=mix(3.6,2.6,thin);
    water((x,y)=>y>OY+1?1:melt(disc(x,y,top,r),rod(x,y,stem,OY+1.5,mix(1.9,.5,thin),foot),1.1),-6,top-r-1,6,OY+1,0,top,r);glow(OX,top,12,12,.3,.22);
  }
  // light in the water after the plink, and always a little of it
  glow(OX,OY,46,15,.2+.55*exp(-u/6),.3);
  return f;
}
