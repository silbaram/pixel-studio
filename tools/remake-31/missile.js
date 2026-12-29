// projectiles/magic-missile drawn anew at twice its size: 57 frames, once.
// Kept from the original: the canvas, the hand at 48,156 and the target at 272,156, the weaving path and its
// timing (six frames of gathering, the hit in frame 25), the violets, the pace of the twist and of the shell.
// New: an orb with a cloud that turns inside it and three motes on a tilted orbit; a ribbon with a lit front, a
// dark back and a seam, which frays into threads at its end; a shell of light that opens in torn pieces, and
// starlight that shoots out, is slowed by the air and lingers, each star with its own time.
// All haze is in the light.
import {clamp,dice,grain,keep,mix,smooth} from '../remake-1/relief-forge.js';
import {dot,line,ramp} from '../remake-2/quiet-ink.js';

const W=416,H=224,LAST=57,HX=48,HY=156,TX=272,HIT=25,GATHER=6,CHARGE=.2,FLY=.62,TAU=Math.PI*2;
const VIOLET=ramp('#140a26 #2b1252 #481c88 #6b2cc0 #9a48ec #c684ff #ecc8ff #ffffff');
const path=t=>{const u=clamp((t-CHARGE)/FLY),s=Math.sin(Math.PI*u);return [HX+224*(.5-.5*Math.cos(Math.PI*u))+12*s,HY+18*Math.sin(3*Math.PI*u)*s];};

const seeded=keep(seed=>{
  const q=dice(seed,36),r=q.in,many=(n,make)=>Array.from({length:n},(_,i)=>make(i));
  return {
    u:q()*256,v:q()*256,
    come:many(11,i=>({at:r(-2.5,1.6),a:i/11*TAU+r(-.25,.25),far:r(22,37),hot:r(5,7.4)})),
    dust:many(20,i=>({t:CHARGE+FLY*(i+q())/20,side:r(-1,1),x:r(-.5,.25),y:r(-.28,.4),life:r(9,17),big:i%3===0?r(1.6,3.2):0,beat:q()*TAU})),
    shell:many(9,i=>({a:i/9*TAU+r(-.2,.2),wide:r(.38,.62),pace:r(.88,1.12),turn:r(-.03,.05),life:r(8,13),u:q()*256})),
    needles:many(20,i=>{const a=i/20*TAU+r(-.14,.14);return {a,pace:r(9,17)*(1-.35*Math.max(0,Math.sin(a))),life:r(4,9)};}),
    curls:many(6,i=>({a:i/6*TAU+r(-.4,.4),out:r(20,40),turn:r(1.3,2.3),life:r(15,24),at:r(0,3)})),
    stars:many(22,i=>{const a=i*2.4+r(-.3,.3),at=i<8?0:r(1,8);return {a,at,far:r(12,58)*(1-.2*Math.max(0,Math.sin(a))),life:i%3?r(13,21):(31-at)*r(.82,1),big:i%4===0?r(4.5,6.5):r(1.5,3.8),rise:r(-.12,.3),beat:q()*TAU,tone:q()};})
  };
});

export function render(n,seed=6){
  n=Math.floor(n);
  const color=new Uint32Array(W*H),light=new Uint32Array(W*H),f={w:W,h:H,color,light};
  if(n<0||n>=LAST)return f;
  const S=seeded(seed),now=n/30,b=n-HIT,flying=n>=GATHER&&n<HIT;
  const ink=(x,y,c)=>dot(f,x,y,VIOLET[clamp(Math.round(c),1,7)]);
  // a star of four points: white in the middle, violet towards the tips
  const star=(x,y,r,c=7)=>{
    if(r<.6){ink(x,y,c-1);return;}
    for(let i=-Math.ceil(r);i<=r;i++){const k=Math.abs(i)/(r+.5),t=k<.34?c:k<.67?c-1.4:c-2.8;ink(x+i,y,t);ink(x,y+i,t);}
    if(r>3.4)for(const [i,j] of [[-1,-1],[1,-1],[-1,1],[1,1]])ink(x+i,y+j,c-2);
  };

  // ---- light runs together in the hand, on curved ways
  if(n<GATHER)for(const s of S.come){
    const k=(n+1-s.at)/4.6;
    if(k<=0||k>=1)continue;
    const at=k=>{const d=s.far*Math.pow(1-clamp(k),1.25),a=s.a+1.5*k;return [HX+Math.cos(a)*d,HY+Math.sin(a)*d*.9];};
    for(let i=0;i<=16;i++){const [x,y]=at(k-.34*i/16);ink(x,y,s.hot-i*.2);}
  }

  // ---- the ribbon hangs where the orb has been; it goes on turning a little, and comes apart at its end
  const END=.37;
  const from=Math.max(CHARGE,now-END),to=Math.min(now,CHARGE+FLY);
  for(let t=from;t<to;t+=.0007){
    const old=now-t,k=1-old/END-Math.max(0,b)*.085,[x,y]=path(t),[X,Y]=path(t+.004),l=Math.hypot(X-x,Y-y)||1,nx=-(Y-y)/l,ny=(X-x)/l;
    if(k<=0)continue;
    const turn=t*26-old*5,c=Math.cos(turn+Math.PI/2),wide=6.6*Math.pow(k,.75)*smooth(0,.035,old),half=Math.max(.6,wide*Math.abs(c)),off=wide*.62*c+(1-k)*3*Math.sin(t*15+S.u);
    for(let s=-half;s<=half;s+=.45){
      const e=s/half,rip=k<.62&&grain(t*420+S.u,e*9*Math.sign(c)+S.v)<(.62-k)*1.3;
      if(rip)continue;
      const edge=half-Math.abs(s)<1.05,seam=half>3.4&&Math.abs(Math.abs(e)-.5)<.8/half;
      const tone=c>0?(edge?6.2:4.2+1.5*c-(seam?1.3:0)+(e<0?.5:-.3)):(edge?4:1.7+1.1*-c+(e<0?.4:0));
      ink(x+nx*(s+off),y+ny*(s+off),tone-(1-k)*(c>0?1.5:.7));
    }
  }
  // Dust off its edges keeps glimmering behind it and sinks slowly.
  for(const s of S.dust){
    const age=(now-s.t)*30;
    if(age<0||age>s.life)continue;
    const k=age/s.life,[x,y]=path(s.t),gone=7*(1-Math.exp(-.14*age)),X=x+s.x*gone*2,Y=y+s.side*7+s.side*gone*1.2+s.y*age*.5,on=.5+.5*Math.sin(age*.9+s.beat);
    if(s.big)star(X,Y,s.big*(1-k*.7)*(.45+.55*on),6.8-k*2.6);
    else if(on>.2){ink(X,Y,6.4-k*3.2);if(k<.5)ink(X-1,Y,4.6-k*2);}
  }

  // ---- the orb: glass with a cloud turning in it round a white heart
  if(n<HIT){
    const g=Math.min(1,(n+.6)/GATHER)-1,grown=1+2.7*g**3+1.7*g*g,[x,y]=n<GATHER?[HX,HY]:path(now),r=3.4+7.4*grown;
    const motes=front=>{for(let i=0;i<3;i++)for(let j=13;j>=0;j--){
      const a=now*14+i*TAU/3-j*.1,z=Math.sin(a),px=Math.cos(a)*(r+5.5),py=z*(r+5.5)*.36;
      if(z>0!==front)continue;
      const u=x+px*.93+py*.37,v=y+py*.93-px*.37;
      ink(u,v,j?(front?6.6:4.4)-j*.24:front?7:5.4);
      if(!j)ink(u+1,v,front?7:5);
    }};
    if(n>1)motes(false);
    for(let j=Math.floor(y-r-1);j<=y+r+1;j++)for(let i=Math.floor(x-r-1);i<=x+r+1;i++){
      const X=(i+.5-x)/r,Y=(j+.5-y)/r,q=X*X+Y*Y;
      if(q>=1)continue;
      const z=Math.sqrt(1-q),lon=Math.atan2(X*.94+Y*.34,z),lat=Math.asin(clamp(Y*.94-X*.34,-1,1)),swirl=grain((lon-now*7)*20+lat*14+S.u,lat*17+S.v),band=clamp(1-Math.abs(swirl*2-1)*2.6);
      const heart=Math.exp(-((i+.5-x+.8)**2+(j+.5-y+.8)**2)/(r*r*.17)),rim=1-z;
      let t=2.7+(swirl-.5)*2.4+band*1.3+heart*4.6;
      if(rim>.42)t=mix(t,X+Y<-.1?5.8:X+Y>.5?1.8:3.2,smooth(.42,.7,rim));
      ink(i,j,t);
    }
    if(r>8){ink(x-r*.48,y-r*.52,7);ink(x-r*.48+1,y-r*.52,7);ink(x-r*.48,y-r*.52+1,6);}
    if(n>1)motes(true);
  }

  // ---- the hit
  if(b>=0){
    const e=b/15,open=8+40*(1-(1-Math.min(1,e))**3);
    for(const s of S.curls){ // what turned in the orb unwinds, slowly
      const age=b-s.at,k=age/s.life;
      if(age<1||k>=1)continue;
      const reach=1-Math.exp(-.16*age);
      for(let i=0;i<46;i++){
        const u=i/45,d=9+s.out*reach*u,a=s.a+s.turn*u*reach+age*.035;
        if(u<k*.75||grain(u*70+s.a*40,age*.35+S.u)<k*.75)continue;
        ink(TX+Math.cos(a)*d,HY+Math.sin(a)*d*.92,5.2-k*3.2-Math.abs(u-.6)*1.2);
      }
    }
    for(const s of S.shell){ // the shell of light, torn into bows that thin out
      const k=b/s.life;
      if(b<1||k>=1)continue;
      const r=open*s.pace,wide=s.wide*(1-k*.55),fat=5.2*Math.pow(1-k,1.2)+.5,steps=Math.ceil(r*wide*2.4);
      for(let i=0;i<=steps;i++){
        const u=i/steps*2-1,a=s.a+s.turn*b+u*wide,thin=fat*Math.pow(1-u*u,.7);
        if(grain(u*26+s.u,b*.8)<k*.62)continue;
        for(let v=0;v<=thin;v+=.6)ink(TX+Math.cos(a)*(r-v),HY+Math.sin(a)*(r-v),(v<1.1?6.6:5.3)-k*3-v*.25);
      }
    }
    for(const s of S.needles){
      const k=b/s.life;
      if(k>=1)continue;
      const go=b=>10+s.pace*(1-Math.exp(-.24*b))/.24,d=go(b+.4),back=Math.max(9,go(b-.9)),c=Math.cos(s.a),z=Math.sin(s.a);
      line(f,TX+c*back,HY+z*back,TX+c*d,HY+z*d,u=>[VIOLET[clamp(Math.round(3.6+u*3-k*2.4),2,7)],1]);
    }
    for(const s of S.stars){
      const age=b-s.at;
      if(age<0||age>=s.life)continue;
      const k=age/s.life,d=s.far*(1-Math.exp(-.3*(age+1))),on=.55+.45*Math.sin(age*.8+s.beat),born=smooth(-1,2,age);
      star(TX+Math.cos(s.a)*d,HY+Math.sin(s.a)*d*.9-s.rise*age,s.big*on*born*(1-k**3),(s.tone>.35?7:6.2)-k*1.6);
    }
    if(b<8){ // the flash: blades of light, long to the sides, then only their lines
      const k=1-b/8,long=52*Math.pow(k,1.1)+3,blade=(a,l,fat)=>{
        const c=Math.cos(a),z=Math.sin(a);
        for(let d=0;d<l;d+=.5){const u=d/l,w=fat*(1-u)**1.4;for(let v=-w;v<=w;v+=.5){const m=Math.abs(v)/(w+.4);ink(TX+c*d-z*v,HY+z*d+c*v,7.3-u*2.8-m*1.7);}}
      };
      for(let i=0;i<4;i++){blade(i*Math.PI/2,i%2?long*.66:long,4.2*k*k);if(b<5)blade(i*Math.PI/2+Math.PI/4+.12,long*.36,2.6*k*k);}
      if(b<4){const r=[13,11,7,3.5][b];for(let j=-14;j<14;j++)for(let i=-14;i<14;i++){const X=i+.5,Y=j+.5,l=Math.hypot(X,Y)+(grain(Math.atan2(Y,X)*18+S.u,b*40)-.5)*4;if(l<r)ink(TX+X,HY+Y,l<r*.62?7:l<r*.84?6:5);}}
    }
  }

  // ---- light
  const shine=(x,y,r,far,power)=>{
    for(let j=Math.max(0,Math.floor(y-r-far));j<Math.min(H,y+r+far);j++)for(let i=Math.max(0,Math.floor(x-r-far));i<Math.min(W,x+r+far);i++){
      const off=Math.max(0,Math.hypot(i+.5-x,j+.5-y)-r);
      if(off>=far)continue;
      const k=(1-off/far)**2*power,at=j*W+i,v=light[at];
      light[at]=Math.min(120,(v&255)+Math.round(56*k))|Math.min(14,(v>>>8&255)+Math.round(7*k))<<8|Math.min(170,(v>>>16&255)+Math.round(92*k))<<16;
    }
  };
  if(n<HIT){const [x,y]=n<GATHER?[HX,HY]:path(now),k=Math.min(1,(n+1)/GATHER);shine(x,y,9*k,20,.85*k);}
  if(flying)for(const back of [.05,.1,.15]){const t=now-back;if(t>CHARGE){const [x,y]=path(t);shine(x,y,3,10,.4*(1-back*4));}}
  if(b>=0&&b<14)shine(TX,HY,Math.min(20,8+b*3),34,1.15*Math.pow(1-b/14,1.6));
  return f;
}
