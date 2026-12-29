// The second version of remake-28/blunt.js (impacts/blunt-hit): the same blow, with dust in place of rock.
// Kept from it: the punched pad that is pressed in, folds and springs back, the nine inked wedges, the five blocks that
// turn, land hard and stay down, all by the same dice and at the same moments; the greys and browns; 27 frames.
// New: the dust. It is powder knocked out of a wall. Uneven jets leave the point of the blow, each at its own angle, speed
// and strength, so it is never a ring round a hole; fast fine ones run far out and thin away, slow heavy ones swell, sag
// and lie down to both sides. It is seen through: a veil over the middle for a few frames, bodies that are dense at heart
// and clear at the rim, so whoever stands there is not hidden. The warmth of the blow is light only: nothing of it is
// painted, and with the light off nothing hangs in the air.
import {Relief,block,chain,clamp,dice,grain,keep,mix,smooth,turn} from '../remake-1/relief-forge.js';
import {over,ramp} from '../remake-2/quiet-ink.js';

const W=256,H=176,OX=128,OY=144,LAST=27,HIGH=44,{sin,cos,floor,ceil,round,min,max,abs,hypot,atan2,exp,sqrt,imul,PI}=Math,TAU=PI*2;
const PAD=ramp('#1d1620 #3a2b31 #5f4b4d #87716b #b09c90 #d6c3ae #efe0c6 #fbf2df #ffffff'),INK=PAD[0];
const warm=ramp('#4a3432 #7a5c50 #a98a72 #d2b290 #efd6ae #fff0d4');
const DUST=ramp('#443840 #605256 #7f6f6e #9d8c87 #baaaa2 #d5c7b9 #ece1d0'),HEAT=ramp('#7a5c50 #a98a72 #d2b290 #efd6ae #fff0d4');
const MATS=[null,null,
  {ramp:ramp('#18111a #2b2028 #433339 #5f4b4d #7c6562 #9c847b #c0a899'),lamp:warm,base:.2,key:.66,shade:.5,rim:.16,take:.8}];
// the dice of the original, so that a seed keeps its wedges
const rolls=seed=>{let s=seed>>>0||1;return (a,b)=>{let t=s=s+0x6d2b79f5>>>0;t=imul(t^t>>>15,t|1);t^=t+imul(t^t>>>7,t|61);return a+(b-a)*((t^t>>>14)>>>0)/4294967296;};};

const plan=keep(seed=>{
  const R=rolls(seed),q=dice(seed,12),old=dice(seed,11),ph=R(0,TAU);
  const wedges=Array.from({length:9},(_,i)=>({a:i/9*TAU+R(-.2,.2),len:2*R(6,15),w:2*R(3.2,5),r0:2*R(13,16),t0:30*R(.015,.04),out:30*R(.04,.06),back:30*R(.09,.14)}));
  // Powder, in six uneven sprays: where each points, how wide it opens, how far it reaches, how many bodies fly in it and
  // how much they carry. Most goes to the two sides, little and thin upward. Within a spray the fast ones are small, thin
  // and soon gone, the slow ones big, dense and heavy
  const dust=[[-.02,.56,88,16,1],[2.8,.52,80,14,.95],[2.12,.5,50,6,.6],[.86,.5,48,6,.6],[4.05,.34,52,6,.4],[5.42,.36,62,6,.44]].flatMap(([way,wide,far,count,carry],g)=>{
    const lean=way+q.in(-.16,.16),reach=far*q.in(.86,1.12);
    return Array.from({length:count},(_,i)=>{
      const m=(i+q.in(.15,.85))/count,up=g>3,a=lean+wide*(q()+q()-1)*(1.15-.5*m);
      return {a,up,far:reach*(.2+.9*m),hold:q.in(.11,.15)+.11*m,size:mix(up?10:15.5,3.6,m**.8)*q.in(.82,1.2),dense:carry*mix(.74,.42,m)*q.in(.75,1.2),t0:q.in(.3,1.2)+.5*(1-m),life:mix(up?17:25.5,11,m)*q.in(.88,1.02),
        fall:up?q.in(-.012,.012):q.in(.05,.125)*(1.3-m),u:q()*256,v:q()*256,wind:q.in(-1,1),beat:q()*6.28};
    });
  });
  // the blocks of the first version: its dice, past the rolls that its dust took
  for(let i=0;i<330;i++)old();
  const clods=Array.from({length:5},(_,i)=>{const s=[1,-1,-1,1,-1][i],size=[8.2,6.8,5.2,4.6,4.2][i];
    return {s,size,x:s*old.in(8,15),y:old.in(-6,6),vx:s*old.in(3,6.2)*(1.2-size*.045),vy:-old.in(1.8,4.8),z:old.in(10,22),shape:block(old,size,{long:old.in(1,1.25),thick:old.in(.8,1.1)}),axis:[old.in(-.4,.4),old.in(-.3,.3),1],at:old()*6.28,spin:old.in(.24,.42),life:old.in(20,25),u:old()*256,v:old()*256};});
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

  // the warmth of the blow: light, and only light
  const heat=[.95,.8,.52,.32,.18,.09,.04][t]??0;
  if(heat)for(let j=2;j<H-2;j++)for(let i=2;i<W-2;i++){
    const d=hypot((i+.5-X)/84,(j+.5-Y-4)/66);if(d>=1)continue;const k=(1-d*d)**2*smooth(0,12,min(i,W-1-i,j,H-1-j))*heat;if(k>.012)f.light[j*W+i]=round(56*k)|round(18*k)<<8|round(2*k)<<16;
  }

  // The powder is gathered as an amount in every cell; only then is it cut into a few steps of thickness and lit.
  // `puff` is one soft body, `a` long the way `way` points: grain eats into it from the rim, more as it ages (`torn`)
  const amount=new Float32Array(W*H),hot=new Float32Array(W*H),area=[W,H,0,0];
  const puff=(x,y,a,b,way,dense,u,v,torn,stretch,warmth=0)=>{
    const R=max(a,b)*1.35+1,c=cos(way),s=sin(way),x0=max(2,floor(x-R)),x1=min(W-3,ceil(x+R)),y0=max(2,floor(y-R)),y1=min(OY+7,ceil(y+R));if(x1<x0||y1<y0)return;
    area[0]=min(area[0],x0);area[1]=min(area[1],y0);area[2]=max(area[2],x1);area[3]=max(area[3],y1);
    for(let j=y0;j<=y1;j++)for(let i=x0;i<=x1;i++){
      const dx=i+.5-x,dy=j+.5-y,p=dx*c+dy*s,q=dy*c-dx*s,d=hypot(p/a,q/b);if(d>1.35)continue;
      const g=grain(p*2.1/stretch+u,q*2.1+v),h=grain(p*5/stretch+v,q*5+u),k=1-d+(g-.5)*1.25+(h-.5)*.35-torn*(.3+g);if(k<=0)continue;
      const m=dense*min(1,k*1.25)**1.5,o=j*W+i;amount[o]+=m;hot[o]+=m*warmth;
    }
  };
  // a veil over the point of the blow: thin from the start, it opens from the middle and joins the sprays, then clears
  if(t>1&&t<13){const k=(t-1)/12;for(let i=0;i<4;i++)puff(X+[-13,14,3,-4][i]*(1+k*1.5),Y+[3,-2,11,-9][i]*(1+.5*k)+k*8,20+18*k,14+11*k,i*.7+.2,.36*(1-k)**1.2*min(1,(t-1)/2),ph*40+i*70,i*50,k*.45,1,heat);}
  for(const s of dust){
    const age=t+.5-s.t0;if(age<=0||age>=s.life)continue;
    // thrown along its way, braked by the air; after that it only drifts, swells, sinks and comes apart
    const k=age/s.life,go=1-exp(-s.hold*age),fast=exp(-age/2.4),size=s.size*(.5+.85*(1-exp(-age/6))+(s.up?.35*k:0)),far=4+s.far*go+age*.55,side=cos(s.a)<0?-1:1;
    let x=X+cos(s.a)*far+s.wind*3*sin(age*.16+s.beat),y=Y+sin(s.a)*far*.78+s.fall*age*age+s.wind*2*sin(age*.21+s.beat*2);
    // on the floor it lies down and creeps outward
    const low=OY+3-size*.4,lie=s.up?0:smooth(low-13,low+2,y);y=min(y,low);x+=side*lie*min(17,age*.6);
    const roll=(1-fast)*side*(.6*go+age*.03);
    puff(x,y,size*(1+1.5*fast+.5*lie+.35*k),size*(1-.42*fast-.24*lie-.12*k),mix(s.a+roll,side<0?PI:0,lie),s.dense*(1-smooth(.46+.2*lie,1,k))*(.5+.5*smooth(0,1.5,age))*(1+.5*fast),s.u,s.v,smooth(.22+.16*lie,1,k)*.8,1+2*fast,heat);
  }
  // the blocks, cut into a relief
  const r=new Relief(W,H,OX,OY,.28),lamps=heat?[{x:X,y:Y,z:26,reach:86,power:3.4*heat}]:[];
  for(const c of clods){
    const age=t-1;if(age<0||age>c.life)continue;const at=drop(c,age),s=c.s;
    r.chunk(c.shape,[at.x-OX,(OY-at.y)/r.c,c.z],chain(turn(...c.axis,-s*(c.at+at.turn)),turn(1,.3,0,c.at)),{top:2,side:2,tone:.02,rot:smooth(c.life-7,c.life,age)*.95});
    // it lands hard: a little powder jumps out to both sides
    const u=age-at.land;if(u>0&&u<10)for(const g of [-1,1]){const b=c.size*(.55+.7*(1-exp(-u/2.5)));puff(at.x+g*(c.size*.6+c.size*1.9*(1-exp(-u/3))),OY+1-b*.4,b*1.5,b*.8,0,.95*(1-u/10),c.u+g*40,c.v,smooth(.2,1,u/10)*.8,1.4);}
  }

  // the powder on the ground: in steps of thickness; lit where it turns to the light at the upper left, dark in its own shade
  const thick=(i,j)=>{const o=j*W+i;return i<0||j<0||i>=W||j>=H?0:1-exp(-1.25*amount[o]);};
  for(let j=area[1];j<=area[3];j++)for(let i=area[0];i<=area[2];i++){
    const o=j*W+i,a=thick(i,j);if(a<.1)continue;
    const n=(grain(i*2.4+ph*30,j*2.4)-.5)*.07,step=[0,.16,.32,.5,.66,.8][clamp(floor((a+n)*6.6),0,5)];if(!step)continue;
    const turned=(thick(i+2,j+3)-thick(i-2,j-3))*1.5+(thick(i+5,j+7)-thick(i-5,j-7))*.9,v=1.9+2.5*turned+1.6*a+4*n,w=hot[o]/(amount[o]+1e-6);
    f.color[o]=0;over(f.color,o,w>.24?HEAT[clamp(round(v-.6),0,4)]:DUST[clamp(round(v),0,6)],step);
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
