// A second drawing of impacts/hit-spark, twice as fine, from its own code: nothing is scaled up from the old frames.
// Kept from the original: the lopsided cross round a white core with one long ray along the blow, its five rays at the
// lengths and the tilt the seed gives them, white, yellow, orange and red, the hit in the first frame, the cross at its
// widest in the second, the sparks gone by the fourteenth; 15 frames, and nothing outside of them.
// New: the ray is a blade. It leaves the core, flies on along the blow and breaks up, so that the blow still has a
// direction when the flash is over. The sparks are thin and fast: they keep to that direction, are drawn as long as
// they are quick, are braked by the air instead of raining down, and some burst into a twig of steel before they go
// out. The few that meet the floor skim along it. A dark red edge holds the shape on a pale ground.
import {clamp,dice,keep,mix,smooth} from '../remake-1/relief-forge.js';
import {over,ramp} from '../remake-2/quiet-ink.js';

const W=272,H=160,OX=88,OY=128,LAST=15,HIGH=40,AIM=.1,{sin,cos,floor,ceil,round,min,max,abs,hypot,exp,imul,atan2,PI}=Math;
const FIRE=ramp('#2c0d10 #4a1712 #8a1d18 #c9281f #e23c1d #f2561d #ff8a2a #ffb545 #ffe26b #fff3a6 #ffffff'),fire=v=>FIRE[clamp(round(v),0,10)];
// the dice of the original, so that a seed keeps its cross
const rolls=seed=>{let s=seed>>>0||1;return (a,b)=>{let t=s=s+0x6d2b79f5>>>0;t=imul(t^t>>>15,t|1);t^=t+imul(t^t>>>7,t|61);return a+(b-a)*((t^t>>>14)>>>0)/4294967296;};};

const plan=keep(seed=>{
  const R=rolls(seed),q=dice(seed,3),tilt=R(-.08,.08),ray=(a,l,h,w)=>({a:a+tilt,L:2*R(l,h),w});
  const rays=[ray(AIM,33,37,6.4),ray(AIM+PI,8,10,5.6),ray(AIM-PI/2,15,18,6),ray(AIM+PI/2,10,12,5.2),ray(AIM-PI/4,5,7,2.6)],way=rays[0].a;
  // Six run far ahead close to the blow; the rest open round it, the wider the shorter; two are kicked back.
  const sparks=Array.from({length:24},(_,i)=>{
    const lead=i<6,back=i>21,off=lead?(i-2.5)*.062+q.in(-.03,.03):(i%2?1:-1)*(.12+.5*((i-6)/15)**1.2)*q.in(.8,1.15)-.06;
    return {a:way+(back?PI+q.in(-.5,.5):off),far:back?q.in(26,40):lead?q.in(112,152):mix(136,66,min(1,abs(off)/.62))*q.in(.66,1.08),
      hold:lead?q.in(.17,.24):q.in(.2,.31),from:q.in(4,12),t0:lead?q.in(0,.5):q.in(.2,1.6),life:back?q.in(4,6):lead?q.in(9.5,13.8):q.in(5.5,12.5),sag:q.in(.02,.05),
      twig:!back&&i%5===3,bend:q.in(-.3,.3),fat:lead?i%2===0:q()<.15};
  });
  sparks[1].life=14.5-sparks[1].t0; // the last one goes out in the fourteenth frame, as it did
  return {rays,way,sparks,cuts:Array.from({length:5},()=>[q.in(-.035,.035),q.in(.45,1),q.in(0,.4)])};
});

export function render(n,seed=4){
  const f={w:W,h:H,color:new Uint32Array(W*H),light:new Uint32Array(W*H)},t=floor(n);
  if(t<0||t>=LAST)return f;
  const {rays,way,sparks,cuts}=plan(seed),X=OX,Y=OY-HIGH,heat=new Float32Array(W*H);
  const put=(x,y,c,a=1)=>{x=floor(x);y=floor(y);if(x>1&&y>1&&x<W-2&&y<H-2&&a>.02)over(f.color,y*W+x,c,min(1,a));};

  // the warmth of the flash lies along the blow; it is painted, not added, so that a pale ground turns orange, not white
  const warm=[.34,.25,.13,.06,.025][t]??0,gx=X+cos(way)*(14+t*13),gy=Y+sin(way)*(14+t*13),rx=62+t*9,ry=44-t*4;
  if(warm)for(let j=2;j<H-2;j++)for(let i=2;i<W-2;i++){
    const x=i+.5-gx,y=j+.5-gy,d=hypot((x*cos(way)+y*sin(way))/rx,(y*cos(way)-x*sin(way))/ry);if(d>=1)continue;
    const k=(1-d*d)**2*smooth(0,14,min(i,W-1-i,j,H-1-j));put(i,j,FIRE[6],warm*k);
    f.light[j*W+i]=round(52*k*warm*2.4)|round(17*k*warm*2.4)<<8;
  }

  // a ray: a blade that is widest near the core and runs out to a hair; from..to is the stretch of it that is left
  const blade=(a,L,w,from,hot,cool)=>{
    const c=cos(a),s=sin(a),x0=X+c*from,y0=Y+s*from,x1=X+c*L,y1=Y+s*L,p=w+2;
    for(let j=max(2,floor(min(y0,y1)-p));j<=min(H-3,max(y0,y1)+p);j++)for(let i=max(2,floor(min(x0,x1)-p));i<=min(W-3,max(x0,x1)+p);i++){
      const dx=i+.5-X,dy=j+.5-Y,u=dx*c+dy*s;if(u<from||u>L)continue;
      const k=u/L,half=max(.5,w*(1-k)**1.5*smooth(from-1,from+w*3*(from>0?1:0)+.1,u)),q=abs(dy*c-dx*s)/half;if(q>1)continue;
      const v=hot-cool*k**1.4-3.4*smooth(.86,1,k)-(from>0?3*smooth(from+w*4,from,u):0)-(half>1?2.6*q*q:0),o=j*W+i;if(v>heat[o])heat[o]=v;
    }
  };
  // the core: a diamond with hollow sides, turned to the blow
  const core=(r,hot)=>{for(let j=-r;j<=r;j++)for(let i=-r;i<=r;i++){
    const x=i*cos(way)+j*sin(way),y=j*cos(way)-i*sin(way),d=(abs(x)/r)**.8+(abs(y)/r)**.8;if(d>1)continue;const o=(floor(Y)+j)*W+floor(X)+i;heat[o]=max(heat[o],hot-1.6*d*d);
  }};
  const [main,...arms]=rays;
  if(t===0){blade(main.a,main.L,main.w,0,10.4,3.4);for(const r of arms)blade(r.a,r.L,r.w,0,10.4,3.2);core(13,10.6);}
  else if(t===1){blade(main.a,main.L*1.42,main.w*.8,0,10.4,4);for(const r of arms)blade(r.a,r.L*1.24,r.w*.56,2,10,3.8);core(9,10.6);}
  else if(t===2){
    // it has left the core; of the arms only the tips fly on
    blade(main.a,main.L*1.68,main.w*.62,main.L*.36,9.8,4.4);for(const r of arms)blade(r.a,r.L*1.5,2.1,r.L*.95,9,3);core(5,9.4);
  }else if(t<6){
    // the blade burns through and goes in pieces, each a little out of the line
    const p=t-3,go=[1.86,2,2.08][p],end=[.7,1.05,1.4][p];
    cuts.forEach(([off,size,slip],i)=>{const step=(go-end)/5,a=end+step*(i+slip*.5),b=a+step*size*[1.25,.95,.6][p];blade(main.a+off*(p+1)*.4,main.L*b,[3,2,1.4][p],main.L*a,[9.4,8,6][p]-i*.35,1);});
  }

  // sparks: where one is after so many frames; the air brakes it, the floor turns it into a skim
  const at=(s,k)=>{
    const d=s.from+s.far*(1-exp(-s.hold*max(0,k))),x=X+cos(s.a)*d,y=Y+sin(s.a)*d+s.sag*k*k;
    return [x,y>OY-3?OY-3-(y-OY+3)*.22:y];
  };
  for(const s of sparks){
    const age=t+.6-s.t0;if(age<=0||age>=s.life)continue;
    const k=age/s.life,long=mix(1.7,1.5,k),steps=44,hot=10.4-6.6*k**1.25;let px=-9,py=-9;
    for(let i=0;i<=steps;i++){
      const u=i/steps,[x,y]=at(s,age-long*(1-u)*(1-.35*smooth(.7,1,k))),ix=floor(x),iy=floor(y);if(ix===px&&iy===py)continue;px=ix;py=iy;
      const v=hot-4.4*(1-u)**1.2,dim=k>.85&&u<.4;if(dim)continue;
      put(ix,iy+1,FIRE[v>7?3:1],k>.75?.3:.5);if(s.fat&&k<.45&&u>.5)put(ix,iy+1,fire(v-2.4));put(ix,iy,fire(v),v<3?.8:1);
    }
    // steel that burns up bursts at the end into three short prongs
    const b=(k-.6)/.34;
    if(s.twig&&b>0&&b<1){const [x,y]=at(s,age),[x2,y2]=at(s,age-1),w=atan2(y-y2,x-x2);
      for(let i=-1;i<=1;i++){const a=w+i*.55+s.bend*.5,long=(i?5:7)*smooth(0,.4,b);for(let d=b>.6?(b-.6)*12:0;d<=long;d++)put(x+cos(a)*d,y+sin(a)*d,fire(10-4.5*b-d*.35));}}
  }

  // the hot shapes go over them, with a dark red edge
  for(let j=2;j<H-2;j++)for(let i=2;i<W-2;i++){
    const o=j*W+i,v=heat[o];
    if(v>0){put(i,j,fire(max(2,v)));continue;}
    const near=max(heat[o-1],heat[o+1],heat[o-W],heat[o+W]);if(near>4)put(i,j,FIRE[near>8.6?4:near>6?3:2],t<2?.95:.75);
  }
  return f;
}
