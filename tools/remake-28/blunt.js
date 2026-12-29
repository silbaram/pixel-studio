// A second drawing of impacts/blunt-hit, twice as fine, from its own code: nothing is scaled up from the old frames.
// Kept from the original: the lumpy white blob of the first frame that turns to cream in the second, the nine inked
// wedges at the angles, lengths and moments the seed gives them, that jab out and snap back, a ring of warm-lit dust
// that is wider than tall, five clods that drop and bounce once; cream, brown and grey; 27 frames, nothing outside.
// New: the blow has weight. What it strikes gives way: it is punched in and creased toward the middle, then springs
// back past its measure as a thick fold and tears. The dust is no ring of soft balls: every lump is a body of its own
// under one light, that rolls the way it is thrown, over and over, slows down, sinks and rolls on along the floor
// before it is eaten away from the rim. The clods are broken blocks that turn, land hard and stay down.
import {Relief,block,chain,clamp,dice,grain,keep,mix,smooth,turn} from '../remake-1/relief-forge.js';
import {over,ramp} from '../remake-2/quiet-ink.js';

const W=256,H=176,OX=128,OY=144,LAST=27,HIGH=44,{sin,cos,floor,ceil,round,min,max,abs,hypot,atan2,exp,sqrt,imul,PI}=Math,TAU=PI*2;
const PAD=ramp('#1d1620 #3a2b31 #5f4b4d #87716b #b09c90 #d6c3ae #efe0c6 #fbf2df #ffffff'),SUN=ramp('#ffc98a')[0],INK=PAD[0];
const warm=ramp('#4a3432 #7a5c50 #a98a72 #d2b290 #efd6ae #fff0d4');
const MATS=[null,
  {ramp:ramp('#2c232b #443840 #605256 #7f6f6e #9d8c87 #baaaa2 #d5c7b9 #ece1d0'),lamp:warm,base:.2,key:.66,shade:.8,rim:.12,take:.8},
  {ramp:ramp('#18111a #2b2028 #433339 #5f4b4d #7c6562 #9c847b #c0a899'),lamp:warm,base:.2,key:.66,shade:.5,rim:.16,take:.8}];
// the dice of the original, so that a seed keeps its wedges
const rolls=seed=>{let s=seed>>>0||1;return (a,b)=>{let t=s=s+0x6d2b79f5>>>0;t=imul(t^t>>>15,t|1);t^=t+imul(t^t>>>7,t|61);return a+(b-a)*((t^t>>>14)>>>0)/4294967296;};};

const plan=keep(seed=>{
  const R=rolls(seed),q=dice(seed,11),ph=R(0,TAU);
  const wedges=Array.from({length:9},(_,i)=>({a:i/9*TAU+R(-.2,.2),len:2*R(6,15),w:2*R(3.2,5),r0:2*R(13,16),t0:30*R(.015,.04),out:30*R(.04,.06),back:30*R(.09,.14)}));
  // lumps of dust. The big ones come out of the middle, slow, and slump; the small ones are thrown far to the sides;
  // a few come off the top and hang a little longer
  const dust=Array.from({length:22},(_,i)=>{
    const top=i>18,big=i%3===0,a=top?-PI/2+q.in(-.8,.8):(i*7%19+q.in(-.4,.4))/19*TAU,side=abs(cos(a));
    return {a,size:big?q.in(11.5,15):q.in(6.5,9.5),reach:(big?q.in(26,54):q.in(28,68))*(.42+.62*side)*(top?.8:1),hold:big?q.in(.12,.17):q.in(.16,.24),t0:q.in(.6,2)+(top?.8:0),from:big?q.in(6,14):q.in(14,24),
      life:big?q.in(21,25.5):q.in(13,22),sink:top?q.in(0,.02):(big?q.in(.08,.13):q.in(.05,.1))*(1+.4*sin(a)),u:q()*256,v:q()*256,at:q()*6.28,z:q.in(-14,14)-(top?16:0),tone:q.in(-.07,.07),bud:q.in(-.9,.9),long:q.in(1.02,1.3)};
  });
  const clods=Array.from({length:5},(_,i)=>{const s=[1,-1,-1,1,-1][i],size=[8.2,6.8,5.2,4.6,4.2][i];
    return {s,size,x:s*q.in(8,15),y:q.in(-6,6),vx:s*q.in(3,6.2)*(1.2-size*.045),vy:-q.in(1.8,4.8),z:q.in(10,22),shape:block(q,size,{long:q.in(1,1.25),thick:q.in(.8,1.1)}),axis:[q.in(-.4,.4),q.in(-.3,.3),1],at:q()*6.28,spin:q.in(.24,.42),life:q.in(20,25),u:q()*256,v:q()*256};});
  return {ph,wedges,dust,clods};
});
const FALL=1.05;
// Where a clod is: it flies, lands, bounces once and low, and lies. `land` is when it first touched the floor.
const drop=(c,t)=>{
  const low=OY-c.size*.62,y0=OY-HIGH+c.y,land=(-c.vy+sqrt(c.vy*c.vy+2*FALL*(low-y0)))/FALL,hop=(c.vy+FALL*land)*.27,air=2*hop/FALL,u=t-land,X=k=>OX+c.x+c.vx*k;
  if(u<0)return {x:X(t),y:y0+c.vy*t+.5*FALL*t*t,turn:c.spin*t,land};
  const slide=c.vx*.42*(1-exp(-max(0,u)/3.2))*3.2;
  return {x:X(land)+slide,y:u<air?low-hop*u+.5*FALL*u*u:low,turn:c.spin*land+c.spin*.55*min(u,air)*(1-.3*min(1,u/air)),land};
};

export function render(n,seed=9){
  const f={w:W,h:H,color:new Uint32Array(W*H),light:new Uint32Array(W*H)},t=floor(n);
  if(t<0||t>=LAST)return f;
  const {ph,wedges,dust,clods}=plan(seed),X=OX,Y=OY-HIGH;
  const put=(x,y,c,a=1)=>{if(x>1&&y>1&&x<W-2&&y<H-2&&a>.02)over(f.color,y*W+x,c,min(1,a));};

  // the warmth of the blow; painted, so that a pale ground turns warm, not white
  const heat=[.42,.36,.24,.15,.09,.05,.02][t]??0;
  if(heat)for(let j=2;j<H-2;j++)for(let i=2;i<W-2;i++){
    const d=hypot((i+.5-X)/84,(j+.5-Y-4)/66);if(d>=1)continue;const k=(1-d*d)**2*smooth(0,12,min(i,W-1-i,j,H-1-j))*heat;
    put(i,j,SUN,k*.8);f.light[j*W+i]=round(70*k)|round(34*k)<<8|round(10*k)<<16;
  }

  // dust and clods, all in one relief
  const r=new Relief(W,H,OX,OY,.28),lamps=heat?[{x:X,y:Y,z:26,reach:86,power:1.5*heat/.42}]:[];
  for(const p of dust){
    const now=t+.5-p.t0,dir=cos(p.a)<0?-1:1;if(now<=0||now>=p.life)continue;
    // the lump itself, and behind it, smaller and more torn, what it has lost on its way
    for(let lag=0;lag<3;lag++){
      const age=now-lag*1.7;if(age<=0)break;
      const k=now/p.life,go=1-exp(-p.hold*age),b=p.size*(.52+.62*(1-exp(-age/4.5)))*[1,.7,.45][lag],d=p.from+p.reach*go,low=OY-b*.5+p.z*.12;if(b<2.4)break;
      let x=X+cos(p.a)*d,y=Y+sin(p.a)*(p.from*.7+p.reach*.6*go)+p.sink*age*age;
      // on the floor it rolls on, a little flatter
      const lie=smooth(low-9,low+3,y);x+=dir*lie*min(18,age*.7);y=min(y,low)-lag*1.5;
      const roll=p.at+dir*(p.reach*go*1.3+lie*age*.8)/p.size+lag,torn=max(.7*(1-smooth(0,1.6,age)),smooth(.5,1,k+lag*.1)*1.34,lag*.16),tone=p.tone-.1*smooth(.2,1,k)-.05*lie-.05*lag;
      r.lump(x,y,p.z-lag*4,b*p.long*(1+.12*lie),b*(1-.14*lie),roll,{made:1,u:p.u+lag*50,v:p.v,scale:1.9,across:1.2,rough:.5,puff:.9,bump:1.9,fray:1,torn,tone,floor:OY+7});
      // heads on its back go round with it
      if(!lag)for(const [q,size] of [[p.bud,.6],[p.bud+2.3,.48],[p.bud-2,.4]]){const w=roll+q;if(b*size>2.5)r.lump(x+cos(w)*b*.74,min(low+2,y+sin(w)*b*.64),p.z+3,b*size*1.1,b*size,w,{made:1,u:p.v+q*20,v:p.u,scale:2.2,across:1.2,rough:.45,puff:.85,bump:1.6,fray:1.1,torn:torn*1.1,tone:tone+.04,floor:OY+7});}
    }
  }
  for(const c of clods){
    const age=t-1;if(age<0||age>c.life)continue;const at=drop(c,age),s=c.s;
    r.chunk(c.shape,[at.x-OX,(OY-at.y)/r.c,c.z],chain(turn(...c.axis,-s*(c.at+at.turn)),turn(1,.3,0,c.at)),{top:2,side:2,tone:.02,rot:smooth(c.life-7,c.life,age)*.95});
    // it lands hard: a little dust jumps out to both sides
    const u=age-at.land;if(u>0&&u<9)for(const g of [-1,1]){const b=c.size*(.45+.5*(1-exp(-u/2.5)));r.lump(at.x+g*(c.size*.7+c.size*1.5*(1-exp(-u/3.5))),OY-b*.4+c.z*.28,c.z+(g>0?6:-6),b*1.25,b*.8,g*u*.3+c.u,{made:1,u:c.u+g*40,v:c.v,scale:2.6,rough:.4,puff:.6,bump:1.5,torn:max(.12,smooth(.25,1,u/9)*1.34),tone:-.03,floor:OY+7});}
  }
  r.paint(f.color,MATS,lamps);

  // what is struck: a pad of lumps, given as a height. `dent` pushes its middle in, `fold` creases it, `torn` opens it
  const pad=(rx,ry,dent,fold,hot,torn,spin)=>{
    const R=ceil(max(rx,ry)*1.35)+2,S=2*R,h=new Float32Array(S*S).fill(-1),edge=new Float32Array(S*S);
    for(let j=0;j<S;j++)for(let i=0;i<S;i++){
      const x=i+.5-R,y=j+.5-R,a=atan2(y/ry,x/rx),rim=1+.13*sin(5*a+ph+spin)+.07*sin(9*a+ph*2.3+spin),q=hypot(x/rx,y/ry)/rim;if(q>1)continue;
      const wob=a+.22*(grain(x*2.2+ph*40,y*2.2+90)-.5),crease=(1-abs(sin(wob*4.5+ph*.5+spin)))**3,mid=mix(0,.66,dent),body=mix(sqrt(max(0,1-q*q)),q>mid?sqrt(max(0,1-((q-mid)/(1.02-mid))**2)):.12+.88*smooth(0,mid,q),dent);
      if(torn&&grain(x*1.8+31,y*1.8+ph*50)<torn*(1.35-body*.7))continue;
      h[j*S+i]=body*(1-fold*crease*smooth(.12,.6,q))+.12*fold*(grain(x*3+7,y*3+50)-.5);edge[j*S+i]=q;
    }
    const see=(i,j,own)=>{const v=i<0||j<0||i>=S||j>=S?-1:h[j*S+i];return v<0?own-.35:v;};
    for(let j=0;j<S;j++)for(let i=0;i<S;i++){
      const v=h[j*S+i],x=floor(X)-R+i,y=floor(Y)-R+j;
      if(v<0){if(see(i-1,j,0)>=0||see(i+1,j,0)>=0||see(i,j-1,0)>=0||see(i,j+1,0)>=0)put(x,y,PAD[1],.9);continue;}
      const gx=(see(i+1,j,v)-see(i-1,j,v))*rx*.42,gy=(see(i,j+1,v)-see(i,j-1,v))*ry*.42,l=hypot(gx,gy,1.15),lam=(gx*.5+gy*.68+.62)/l,q=edge[j*S+i];
      put(x,y,PAD[clamp(round(hot*(1-.55*q**3)+(9.4-hot)*.62*lam-(q>.93?1.6:0)),1,8)]);
    }
  };
  if(t===0)pad(27,22,0,.5,8.2,0,0);
  else if(t===1)pad(37,17,.7,1.05,4.8,0,.3);
  else if(t===2)pad(31,33,.85,.85,4.6,.3,.5);
  else if(t===3)pad(42,35,1,.9,2.6,.82,.6);

  // the wedges: heavy, blunt, inked all round; they jab out, stop dead, and are pulled back in
  for(const w of wedges){
    const u=t+.35-w.t0;if(u<0||u>w.out+w.back)continue;
    const out=u<w.out,s=out?1-(1-u/w.out)**3:1-((u-w.out)/w.back)**2,L=w.len*s*1.06;if(L<3)continue;
    const c=cos(w.a),d=sin(w.a),r0=w.r0+5*s-(out?0:7*(1-s)),hw=w.w*(.6+.4*s)/2,x0=X+c*r0,y0=Y+d*r0,notch=hw*.3;
    const inside=(x,y,g)=>{const p=(x-x0)*c+(y-y0)*d,q=(y-y0)*c-(x-x0)*d,half=hw*clamp((p+g)/L)+g*.8;return p>-g*1.6&&abs(q)<half&&p<L+g-notch*(1-abs(q)/(hw+g));};
    const P=ceil(L+hw+4);
    for(let j=floor(min(y0,y0+d*L)-hw-4);j<=max(y0,y0+d*L)+hw+4;j++)for(let i=floor(min(x0,x0+c*L)-hw-4);i<=max(x0,x0+c*L)+hw+4;i++){
      const x=i+.5,y=j+.5;if(!inside(x,y,1.3))continue;
      if(!inside(x,y,0)){put(i,j,INK);continue;}
      const p=((x-x0)*c+(y-y0)*d)/P,q=((y-y0)*c-(x-x0)*d)/hw,face=q*(c*.7-d*.6)<-.05;
      put(i,j,PAD[clamp((out||s>.93?8:6)-(face?0:out?1:2)-(p<.2?1:0),2,8)]);
    }
  }
  return f;
}
