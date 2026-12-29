// A second drawing of weather/aurora, twice as fine, from its own code: nothing is scaled up from the old frames.
// Kept from the original: three curtains over a starfield, the great one in the middle; green hems that burn where the curtain
// folds, rays that rise into violet, the slow breath of the sky; its greens and violets, its places, sizes and cycles; three
// hundred and sixty frames that join. There is no night painted behind it.
// New: each curtain is a real sheet that turns back on itself. Its hem runs forward and back in depth, so folds are seen as
// loops, the far side dimmer behind the near one. A ray is lit from its foot: the light climbs, so the violet comes later than
// the green under it and is still there when the green has gone, and a wide soft glow comes last and spreads.
import {clamp,dice,grain,keep,mix,smooth} from '../remake-1/relief-forge.js';
import {over,ramp} from '../remake-2/quiet-ink.js';

const W=640,H=360,LOOP=360,{sin,cos,floor,ceil,round,min,max,PI}=Math,TAU=PI*2;
const wrap=(v,m)=>((v%m)+m)%m;
const GREEN=ramp('#0d3a36 #13664e #1fa06a #3fd88e #9af7bf #e6fff0'),VIOLET=ramp('#26164f #41208a #6a34c0 #9c62e8 #d2b4ff #f6eeff');
const stir=(a,b,k)=>{let c=0xff000000;for(const s of [0,8,16])c|=round(mix(a>>>s&255,b>>>s&255,k))<<s;return c>>>0;};
// inks by how bright (sixteen steps) and by how high up the ray (ten steps, green to violet)
const LV=16,HU=10,INK=Array.from({length:LV*HU},(_,i)=>{const v=.9+(i/HU|0)/(LV-1)*4.1,j=min(4,floor(v)),h=smooth(.18,.72,i%HU/(HU-1));return stir(stir(GREEN[j],GREEN[j+1],v-j),stir(VIOLET[j],VIOLET[j+1],v-j),h);});

const AIR=Array.from({length:9},(_,i)=>stir(GREEN[2],VIOLET[2],i/8)&0xffffff);

// ---- the curtains, back to front: where the hem hangs, how it waves, folds and turns, how tall the rays, whole turns a loop
const CURTAINS=[
  {y:98,slope:-.08,amp:15,lam:420,fold:34,flam:292,small:12,deep:7,tall:92,k:.6,s0:-430,s1:430,c:[1,1,2],hue:.3,lag:26,far:1},
  {y:188,slope:.2,amp:25,lam:500,fold:58,flam:334,small:17,deep:15,tall:176,k:1.25,s0:-410,s1:392,c:[1,2,3],hue:0,lag:34,far:0},
  {y:286,slope:-.05,amp:10,lam:300,fold:26,flam:226,small:9,deep:5,tall:46,k:.72,s0:-430,s1:430,c:[2,1,3],hue:.02,lag:18,far:.5},
];
// light up a ray from its hem: a burning edge, a body that holds, then a long fading
const FALL=Float32Array.from({length:257},(_,i)=>{const v=i/256;return v<.03?2.3-22*v:v<.2?1.64-(v-.03)*5.2:.76*((1-v)/.8)**1.45;});
const plan=keep(seed=>{
  const q=dice(seed*31,2);
  return {u:q()*256,stars:Array.from({length:250},()=>{const r=q();return {x:floor(q()*W),y:floor(q()*(H-12)),r,go:1+floor(q()*4),p:q()*TAU,c:q()};})};
});

// ---- light is gathered in columns one cell wide and two high; the late glow in a tray of squares of four,
// wider than the view all round by as far as the glow spreads
const ROOM=18,RH=H/2+2,lit=new Float32Array(W*RH),high=new Float32Array(W*RH),GW=ceil(W/4)+2+2*ROOM,GH=ceil(H/4)+2+2*ROOM,glow=new Float32Array(GW*GH),haze=new Float32Array(GW*GH),spare=new Float32Array(GW*GH),act=new Float32Array(5),warm=new Float32Array(GW+1),cold=new Float32Array(GW+1);
function spread(a,rx,ry,again=true){
  for(let j=0;j<GH;j++){let v=0;for(let i=-rx;i<GW;i++){if(i+rx<GW)v+=a[j*GW+i+rx];if(i-rx>0)v-=a[j*GW+i-rx-1];if(i>=0)spare[j*GW+i]=v/(2*rx+1);}}
  for(let i=0;i<GW;i++){let v=0;for(let j=-ry;j<GH;j++){if(j+ry<GH)v+=spare[(j+ry)*GW+i];if(j-ry>0)v-=spare[(j-ry-1)*GW+i];if(j>=0)a[j*GW+i]=max(0,v)/(2*ry+1);}}
  if(again)spread(a,rx,ry,false);
}

export function render(n,seed=3){
  const f={w:W,h:H,color:new Uint32Array(W*H),light:new Uint32Array(W*H)},t=wrap(floor(n),LOOP),P=plan(seed),turn=TAU*t/LOOP;
  // ---- the stars
  const add=(o,r,g,b)=>{const l=f.light[o];f.light[o]=min(40,(l&255)+r)|min(70,(l>>8&255)+g)<<8|min(70,(l>>16)+b)<<16;};
  for(const s of P.stars){
    const o=s.y*W+s.x,tw=.5+.5*sin(s.go*turn+s.p);
    if(s.r<.62){over(f.color,o,VIOLET[3],.3+.45*tw);continue;}
    over(f.color,o,s.c<.7?VIOLET[4]:VIOLET[5],.75+.25*tw);if(s.r<.9||s.x<4||s.y<4||s.x>W-5||s.y>H-5)continue;
    const arm=s.r>.965?1+round(2.4*tw):1;for(let k=1;k<=arm;k++)for(const d of [k,-k,k*W,-k*W]){over(f.color,o+d,VIOLET[k===1?4:3],(1-k/(arm+1))*(.45+.4*tw));add(o+d,8,4,16);}
    if(s.r>.965)for(const d of [W+1,W-1,1-W,-1-W]){over(f.color,o+d,VIOLET[3],.3*tw);add(o+d,8,4,16);}
  }
  // ---- walk along each curtain and hang up its rays
  lit.fill(0);high.fill(0);glow.fill(0);haze.fill(0);
  CURTAINS.forEach((c,j)=>{
    let jit=0;const u0=P.u+j*77,sway=20*sin(turn+j*2.1),bob=20*cos(turn+j*2.1);
    // how bright the foot of the ray at s is at a time: patches that run along the curtain, rays that drift both ways in them
    const patch=(s,T)=>grain(s*.36-256*T/LOOP+u0,40+j*60+sway*.4),rays=(s,T,fine)=>{s+=jit;const a=grain(s*1.28+256*T/LOOP+u0,90+j*50+bob*.5),b=grain(s*3.7-512*T/LOOP+u0*2,20+j*70+sway*.6);return smooth(.34,.8,a)*(.82+1.6*fine*(smooth(.3,.74,b)-.5));};
    // the light of each step is shared out over all the way it has gone across the view, so no gap opens between two rays; the
    // steps are shorter where the curtain runs along the view
    for(let s=c.s0,step=.4,due=c.s0,x=NaN;s<c.s1;s+=step){
      jit=13*grain(s*.8+u0,j*37);      const wob=2.2*(grain(s*.3+u0,170+bob*.3)-.5),ph=TAU*s/c.flam+c.c[0]*turn+j*2+wob,was=x;x=W/2+s+c.fold*sin(ph)+c.small*sin(TAU*s/128+c.c[2]*turn+j+wob);if(was!==was)continue;
      const len=step,gone=x<was?was-x:x-was,run=(x-was)/len;step=.95/max(1,gone/len);
      // where the sheet turns, its light must not fall into one column in this frame and into two in the next
      const wide=max(gone,1.4),x0=(x+was-wide)/2,x1=x0+wide;if(x1<-4*ROOM||x0>=W+4*ROOM)continue;
      const back=smooth(.25,-.25,run),fine=min(1,step*step*1.9),hem=c.y+c.slope*s+c.amp*sin(TAU*s/c.lam+c.c[1]*turn+j*1.7+wob*.5)+c.deep*cos(ph+.5)+2.2*sin(TAU*s/46-3*turn+j);
      const env=smooth(c.s0,c.s0+120,s)*smooth(c.s1,c.s1-150,s);if(env<=0)continue;
      const grow=grain(s*1.1-256*t/LOOP+u0+50,130+j*31+sway*.4),tall=c.tall*(.42+.8*smooth(.2,.8,grow))*(1-.22*back);
      // the light climbs: what is seen at a height left the foot a while ago, and lingers the longer the higher it is
      let most=0;for(let k=0;k<5;k++){const T=t-c.lag*k/4,br=.74+.26*sin(TAU*T/LOOP-1.2-j*.4),pa=max(0,(k?max(patch(s,T),.88*patch(s,T-5*k)):patch(s,T))-.3);act[k]=c.k*env*br*(.24+mix(rays(s,T,fine),.42,k*.12))*(.42+2*pa)*(1-.4*back);most=max(most,act[k]);}
      if(s>=due){due=s+4;const T=t-c.lag-16,a=c.k*env*(.2+2.2*max(0,patch(s,T)-.34))*(.5+.7*rays(s,T,0)),gx=round(x/4)+ROOM;if(gx>=0&&gx<GW)for(let y=max(-ROOM,round((hem-tall*1.15)/4)),e=min(GH-ROOM-1,round(hem/4)+1);y<=e;y++){const v=(hem-y*4)/(tall*1.15);glow[(y+ROOM)*GW+gx]+=a*max(0,1-v*1.9);haze[(y+ROOM)*GW+gx]+=a*clamp(v*2.2+c.hue)*(1-max(0,v))*1.2;}}
      if(most<.012||x1<0||x0>=W)continue;
      const foot=hem/2,rows=tall/2,y0=max(0,ceil(foot-rows)),y1=min(RH-1,floor(foot+1.5)),i0=max(0,floor(x0)),i1=min(W-1,floor(x1));
      for(let i=i0;i<=i1;i++){
        const part=len*(min(x1,i+1)-max(x0,i))/wide;if(part<=0)continue;
        for(let y=y0,o=y0*W+i;y<=y1;y++,o+=W){
          const v=(foot-y)/rows;let a;
          if(v<0)a=act[0]*max(0,.9+v*rows*.8);else{const w=v*4,k=min(3,w|0);a=(act[k]+(act[k+1]-act[k])*(w-k))*FALL[v*256|0];}
          a*=part;lit[o]+=a;high[o]+=a*clamp(v*(1-.25*c.far)+c.hue);
        }
      }
    }
  });
  spread(glow,4,2);spread(haze,5,3);
  // ---- drawn cell by cell
  for(let y=0;y<H;y++){
    const r=y>>1,b=(y&1)*.5,gj=(y>>2)+ROOM,gb=(y&3)/4;for(let i=0;i<GW;i++){const g=gj*GW+i;warm[i]=glow[g]*(1-gb)+glow[g+GW]*gb;cold[i]=haze[g]*(1-gb)+haze[g+GW]*gb;}
    for(let x=0;x<W;x++){
      const o=r*W+x,p=y*W+x,e0=lit[o]*(1-b)+lit[o+W]*b,g=(x>>2)+ROOM,ga=(x&3)/4,G=warm[g]*(1-ga)+warm[g+1]*ga,V=cold[g]*(1-ga)+cold[g+1]*ga;
      if(e0+G+V<.02)continue;
      const e=e0*1.5/(1+e0*1.5);let R=0,g1=0,B=0;
      // what is left hanging in the air, behind the rays
      const s=floor(min(1,(G+V)*1.5)*18+.5)/18;
      if(s>0){const w=V/(G+V),a=s*.13*(1-e),c=AIR[round(w*8)];if(f.color[p])over(f.color,p,c,a);else f.color[p]=(round(a*255)<<24|c)>>>0;R=s*mix(3,15,w);g1=s*mix(24,6,w);B=s*mix(16,30,w);}
      if(e>.05){
        const h=(high[o]*(1-b)+high[o+W]*b)/e0,l=clamp(round(e*(LV+1.5)-1.2),0,LV-1),q=clamp(round(h*(HU-1)),0,HU-1);
        over(f.color,p,INK[l*HU+q],floor(20*min(.94,1.5*smooth(.04,.72,e)))/20);
        const k=e*e*.9,w=smooth(.25,.7,h);R+=k*mix(8,24,w);g1+=k*mix(46,6,w);B+=k*mix(26,44,w);
      }
      add(p,round(R),round(g1),round(B));
    }
  }
  return f;
}
