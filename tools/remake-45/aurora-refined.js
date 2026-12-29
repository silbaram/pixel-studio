// The aurora of aurora.js drawn again with softer folds and a low band that runs as one stream. aurora.js is left as it is.
// Kept from the original: three curtains over a starfield, the great one in the middle; green hems that burn where the curtain
// folds, rays that rise into violet, the slow breath of the sky; its greens and violets, its places, sizes and cycles; three
// hundred and sixty frames that join. There is no night painted behind it.
// Kept from the first remake: sheets that turn back on themselves, light that climbs so that the violet comes after the green.
// New: a sheet has a thickness and steps down in depth while it is seen from its edge, so a fold is a round bend and not a cut;
// the top of a fold follows its foot a little later, so its edge is a bow and not a plumb line; along the low band the rays
// stay where they are and swells of light of two speeds run through them, over a hem that never goes out.
import {clamp,dice,grain,keep,mix,smooth} from '../remake-1/relief-forge.js';
import {over,ramp} from '../remake-2/quiet-ink.js';

const W=640,H=360,LOOP=360,{sin,cos,floor,ceil,round,min,max,abs,sqrt,PI}=Math,TAU=PI*2;
const wrap=(v,m)=>((v%m)+m)%m;
const GREEN=ramp('#0d3a36 #13664e #1fa06a #3fd88e #9af7bf #e6fff0'),VIOLET=ramp('#26164f #41208a #6a34c0 #9c62e8 #d2b4ff #f6eeff');
const stir=(a,b,k)=>{let c=0xff000000;for(const s of [0,8,16])c|=round(mix(a>>>s&255,b>>>s&255,k))<<s;return c>>>0;};
// inks by how bright (sixteen steps) and by how high up the ray (ten steps, green to violet)
const LV=16,HU=10,INK=Array.from({length:LV*HU},(_,i)=>{const v=.9+(i/HU|0)/(LV-1)*4.1,j=min(4,floor(v)),h=smooth(.18,.72,i%HU/(HU-1));return stir(stir(GREEN[j],GREEN[j+1],v-j),stir(VIOLET[j],VIOLET[j+1],v-j),h);});
const AIR=Array.from({length:9},(_,i)=>stir(GREEN[2],VIOLET[2],i/8)&0xffffff);

// for every brightness: which ink, how dense, and the light it gives; for every haze: how dense, and its light. A light is three
// numbers of ten bits, in eighths
const pack=(r,g,b)=>round(r*8)|round(g*8)<<10|round(b*8)<<20;
const LEVEL=Uint8Array.from({length:256},(_,i)=>clamp(round((i+.5)/256*(LV+1.5)-1.2),0,LV-1)*HU),DENSE=Float32Array.from({length:256},(_,i)=>floor(20*min(.94,1.5*smooth(.04,.72,(i+.5)/256)))/20);
const SHINE=Int32Array.from({length:256*HU},(_,i)=>{const e=((i/HU|0)+.5)/256,k=e*e*.9,w=smooth(.25,.7,i%HU/(HU-1));return pack(k*mix(8,24,w),k*mix(46,6,w),k*mix(26,44,w));});
const THIN=Uint8Array.from({length:256},(_,i)=>floor((1-Math.exp(-1.5*(i+.5)/64))*18+.5)),DIM=Int32Array.from({length:19*9},(_,i)=>{const s=(i/9|0)/18,w=i%9/8;return pack(s*mix(3,15,w),s*mix(24,6,w),s*mix(16,30,w));});

// ---- the curtains, back to front: where the hem hangs, how it waves, folds and turns, how far it steps down at a bend, how
// thick the sheet is, how tall the rays, whole turns a loop, how bright the hem is at the least, and how many frames the light
// and the shape take to climb
const CURTAINS=[
  {y:98,slope:-.08,amp:15,lam:420,fold:34,flam:292,small:12,deep:4,step:-.3,thick:4,tall:92,k:.6,s0:-430,s1:430,c:[1,1,2],hue:.3,hem:.05,lag:26,lean:7,far:1,low:0},
  {y:188,slope:.2,amp:25,lam:500,fold:58,flam:334,small:17,deep:8,step:.5,thick:6,tall:176,k:1.25,s0:-410,s1:392,c:[1,2,3],hue:0,hem:.085,lag:34,lean:9,far:0,low:0},
  {y:286,slope:-.05,amp:10,lam:300,fold:18,flam:226,small:5,deep:3,step:-.2,thick:3,tall:46,k:.66,s0:-430,s1:430,c:[2,1,3],hue:.02,hem:.115,lag:18,lean:5,far:.5,low:1},
];
// light up a ray from its hem: a burning edge, a body that holds, then a long fading
const FALL=Float32Array.from({length:257},(_,i)=>{const v=i/256;return v<.03?2.3-22*v:v<.2?1.64-(v-.03)*5.2:.76*((1-v)/.8)**1.45;});
// how much of a round-shouldered stroke lies left of a point, from its one end to the other
const SHARE=Float32Array.from({length:258},(_,i)=>{const u=min(1,i/256);return u-sin(TAU*u)/TAU;});
const share=u=>u<=0?0:u>=1?1:SHARE[u*256+.5|0];
const plan=keep(seed=>{
  const q=dice(seed*31,2);
  return {u:q()*256,stars:Array.from({length:250},()=>{const r=q();return {x:floor(q()*W),y:floor(q()*(H-12)),r,go:1+floor(q()*4),p:q()*TAU,c:q()};})};
});

// ---- light is gathered cell by cell; the late glow in a tray of squares of four, wider than the view by as far as it spreads
const ROOM=18,lit=new Float32Array(W*H),high=new Float32Array(W*H),GW=ceil(W/4)+2+2*ROOM,GH=ceil(H/4)+2+2*ROOM,glow=new Float32Array(GW*GH),haze=new Float32Array(GW*GH),spare=new Float32Array(GW*GH),warm=new Float32Array(GW+1),cold=new Float32Array(GW+1);
function spread(a,rx,ry,again=true){
  for(let j=0;j<GH;j++){let v=0;for(let i=-rx;i<GW;i++){if(i+rx<GW)v+=a[j*GW+i+rx];if(i-rx>0)v-=a[j*GW+i-rx-1];if(i>=0)spare[j*GW+i]=v/(2*rx+1);}}
  for(let i=0;i<GW;i++){let v=0;for(let j=-ry;j<GH;j++){if(j+ry<GH)v+=spare[(j+ry)*GW+i];if(j-ry>0)v-=spare[(j-ry-1)*GW+i];if(j>=0)a[j*GW+i]=max(0,v)/(2*ry+1);}}
  if(again)spread(a,rx,ry,false);
}

// ---- the way of a curtain across the view, a point for every unit of its length: across now, half and a whole climb ago, and down
const MOST=880,KNOT=24,way=[0,1,2].map(()=>new Float32Array(MOST)),hems=new Float32Array(MOST),knots=new Float32Array(MOST/KNOT+6|0),act=new Float32Array(MOST*5),talls=new Float32Array(MOST);
function lay(c,j,t,u0){
  const M=c.s1-c.s0;
  for(let g=2;g>=0;g--){
    const turn=TAU*(t-c.lean*g/2)/LOOP,slow=TAU*(t-c.lean*g/6)/LOOP,breath=.5+.5*cos(turn+j*2.1),X=way[g];
    // the unevenness of the bends, as a smooth line through points far apart that sways between two shapes
    for(let k=0;k<knots.length;k++){const u=(c.s0+(k-1)*KNOT)*.3+u0;knots[k]=2.2*(mix(grain(u,165),grain(u,175),breath)-.5);}
    let sum=0,all=0;
    for(let i=0;i<=M;i++){
      const s=c.s0+i,f=i/KNOT,k=f|0,b=f-k,q=1-b,wob=(q*q*q*knots[k]+(4-6*b*b+3*b*b*b)*knots[k+1]+(4-6*q*q+3*q*q*q)*knots[k+2]+b*b*b*knots[k+3])/6;
      const ph=TAU*s/c.flam+c.c[0]*turn+j*2+wob;X[i]=W/2+s+c.fold*sin(ph)+c.small*sin(TAU*s/128+c.c[2]*slow+j+wob);
      if(g)continue;
      // while the sheet is seen from its edge it goes on in depth, so its hem steps down there and hangs level elsewhere
      const run=i?X[i]-X[i-1]:1,r=run/.7;sum+=c.step/(1+r*r)-c.step*.28;all+=sum;
      hems[i]=c.y+c.slope*s+c.amp*sin(TAU*s/c.lam+c.c[1]*turn+j*1.7+wob*.5)+c.deep*cos(ph+.5)+smooth(.1,.8,run)*(1.5*sin(TAU*s/46-3*turn+j)+1.3*sin(TAU*s/73-2*turn+j*3))+sum;
    }
    if(!g)for(let i=0;i<=M;i++)hems[i]-=all/(M+1);
  }
  return M;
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
    const u0=P.u+j*77,sway=20*sin(turn+j*2.1),bob=20*cos(turn+j*2.1),M=lay(c,j,t,u0),[X,X1,X2]=way;
    for(let i=0;i<=M;i++){
      const s=c.s0+i,run=i?X[i]-X[i-1]:1,back=smooth(.25,-.25,run),env=smooth(c.s0,c.s0+120,s)*smooth(c.s1,c.s1-150,s),jit=s+9*grain(s*.4+u0,j*37),fine=.55*grain(s*5.3+u0,60+j*40+bob*.4)+.45*grain(s*13.7+u0,100+j*40+bob*.4),own=.5*grain(s*2.9+u0,150+j*30+sway*.4)+.5*fine;
      const grow=grain(s*1.1-(c.low?0:256*t/LOOP)+u0+50,130+j*31+sway*.4);let top=0,late=0;
      // the light climbs: what is seen at a height left the foot a while ago, and lingers the longer the higher it is; the glow
      // in the air is later still
      for(let k=i%4?4:5;k>=0;k--){
        const T=t-(c.lag+18*(own-.5))*k/4-(k>4?8:0),br=.74+.26*sin(TAU*T/LOOP-1.2-j*.4);let a;
        if(c.low){
          // broad swells overtake narrow ones; both light the rays they pass, which stand where they are
          const swell=T=>.62*grain(s*.36-256*T/LOOP+u0,40+j*60+sway*.4)+.5*grain(s*.8-256*T/LOOP+u0*3,210+bob*.4),w=max(0,(k?max(swell(T),.9*swell(T-5*k)):swell(T))-.3),r=grain(jit*1.28+u0,90+j*50+bob*.5),b=grain(s*3.1+u0*2,20+j*70+sway*.6);
          a=(.5+1.9*w)*(.5+.75*mix(smooth(.2,.85,r)*(.7+.6*b),.42,k*.15));top=w;
        }else{
          // patches that run along the curtain, rays that drift both ways in them
          const patch=T=>grain(s*.36-256*T/LOOP+u0,40+j*60+sway*.4),p=max(0,(k?max(patch(T),.88*patch(T-5*k)):patch(T))-.3),r=grain(jit*1.28+256*T/LOOP+u0,90+j*50+bob*.5),b=grain(jit*3.1-256*T/LOOP+u0*2,20+j*70+sway*.6);
          a=(.28+mix(smooth(.28,.86,r)*(.86+1.5*(smooth(.3,.74,b)-.5)),.44,k*.15))*(.42+2*p);
        }
        a*=c.k*env*br;if(k>4)late=a;else act[i*5+k]=a*(1-.4*back)*mix(.2+1.6*fine,1,k*.12);
      }
      // where no ray is lit the hem still glows, also where it is stretched
      act[i*5]=max(act[i*5],c.hem*env*max(1,run));
      talls[i]=c.tall*(.42+.8*smooth(.2,.8,grow))*(1-.22*back)*(.5+own)*(c.low?.6+.9*top:1);
      if(i%4===0){const hem=hems[i],tall=talls[i]*1.15,a=late*1.1,gx=round(X[i]/4)+ROOM;if(gx>=0&&gx<GW)for(let y=max(-ROOM,round((hem-tall)/4)),e=min(GH-ROOM-1,round(hem/4)+1);y<=e;y++){const v=(hem-y*4)/tall;glow[(y+ROOM)*GW+gx]+=a*max(0,1-v*1.9);haze[(y+ROOM)*GW+gx]+=a*clamp(v*2.2+c.hue)*(1-max(0,v))*1.2;}}
    }
    // every piece between two points is a stroke with round shoulders, as wide as the piece and as the sheet is thick when it is
    // seen from its edge; neighbouring strokes add up to an even light
    for(let i=1;i<=M;i++){
      const o0=i*5-5,o1=i*5;let most=0;for(let k=0;k<5;k++)most=max(most,act[o0+k]+act[o1+k]);if(most<.02)continue;
      const foot=(hems[i-1]+hems[i])/2,tall=(talls[i-1]+talls[i])/2,y0=max(0,ceil(foot-tall)),y1=min(H-1,floor(foot+2));
      const m0=(X[i-1]+X[i])/2,m1=(X1[i-1]+X1[i])/2,m2=(X2[i-1]+X2[i])/2,d0=X[i]-X[i-1],d1=X1[i]-X1[i-1],d2=X2[i]-X2[i-1];
      for(let y=y0;y<=y1;y++){
        const up=max(0,foot-y),v=up/tall,w4=min(3.999,v*4),k=w4|0,w=w4-k;
        let a=((act[o0+k]+act[o1+k])*(1-w)+(act[o0+k+1]+act[o1+k+1])*w)*.5*FALL[min(256,v*256)|0];if(y>foot)a*=max(0,1-(y-foot)*.5);if(a<.004)continue;
        const h=up/c.tall,p=2*h*h,x=m0+h*(4*m1-3*m0-m2)+p*(m0-2*m1+m2),d=d0+h*(4*d1-3*d0-d2)+p*(d0-2*d1+d2);
        const g=abs(d),half=max(1,g)+c.thick*sqrt(max(0,1-g*g)),xa=x-half,z=.5/half,i0=max(0,floor(xa)),i1=min(W-1,floor(x+half)),hu=clamp(v*(1-.25*c.far)+c.hue);
        for(let q=i0,o=y*W+i0,was=share((i0-xa)*z);q<=i1;q++,o++){const now=share((q+1-xa)*z),b=a*(now-was);was=now;lit[o]+=b;high[o]+=b*hu;}
      }
    }
  });
  spread(glow,4,2);spread(haze,5,3);
  // ---- drawn cell by cell
  for(let y=0,p=0;y<H;y++){
    const gj=(y>>2)+ROOM,gb=(y&3)/4;for(let i=0;i<GW;i++){const g=gj*GW+i;warm[i]=glow[g]*(1-gb)+glow[g+GW]*gb;cold[i]=haze[g]*(1-gb)+haze[g+GW]*gb;}
    for(let x=0;x<W;x++,p++){
      const e0=lit[p],g=(x>>2)+ROOM,ga=(x&3)/4,G=warm[g]*(1-ga)+warm[g+1]*ga,V=cold[g]*(1-ga)+cold[g+1]*ga,air=G+V;
      if(e0+air<.02)continue;
      // what is left hanging in the air lies behind the rays
      const e=e0*1.5/(1+e0*1.5),E=e*256|0,s=THIN[min(255,air*64|0)],w=s?V/air*8+.5|0:0,q=e>.05?min(HU-1,high[p]/e0*(HU-1)+.5|0):-1;
      const a1=s/18*.13*(1-e),a2=q<0?0:DENSE[E],c1=AIR[w],c2=q<0?0:INK[LEVEL[E]+q];
      if(f.color[p]){over(f.color,p,c1,a1);if(a2)over(f.color,p,c2,a2);}
      else{const u=a1*(1-a2),A=a2+u;if(A>0){const k2=a2/A,k1=u/A;f.color[p]=(A*255+.5<<24|(c2>>16&255)*k2+(c1>>16&255)*k1+.5<<16|(c2>>8&255)*k2+(c1>>8&255)*k1+.5<<8|(c2&255)*k2+(c1&255)*k1+.5)>>>0;}}
      const l=DIM[s*9+w]+(q<0?0:SHINE[E*HU+q]),R=(l&1023)+4>>3,g1=(l>>10&1023)+4>>3,B=(l>>20)+4>>3;
      if(f.light[p])add(p,R,g1,B);else f.light[p]=R|g1<<8|B<<16;
    }
  }
  return f;
}
