// A second drawing of melee/whip-crack, twice as fine, from its own code: nothing is scaled up from the old frames.
// Kept from the original: the whip lying folded in front of the hand, the loop that runs out along it faster and faster,
// the crack at the very end of its length on the eighth picture, the sparks flung forward, a last wisp of dust; the
// place of the hand and of the crack, the length of 76 (twice that here), brown leather and amber; 26 frames, nothing outside.
// New: a braided whip, thick as a thumb at the root and a hair at the tip, that keeps its length: what the loop gains above
// it loses below. The tip whips over and bursts in uneven splinters right where it ends, a kick runs back towards the hand,
// and only then does the leather sag, the tip last of all, and roll up.
import {clamp,dice,grain,keep,mix,smooth} from '../remake-1/relief-forge.js';
import {over,ramp} from '../remake-2/quiet-ink.js';

const W=384,H=160,LAST=26,CRACK=7,HX=82,HY=94,FLOOR=133,{sin,cos,floor,ceil,round,min,max,abs,exp,sqrt,PI}=Math;
const HIDE=ramp('#1c1009 #2a1a10 #412814 #5c3a1e #7c522a #9c6a34 #ba873f #d8a45a #ecbe74 #ffd890 #ffe9b4 #fff4d6 #ffffff'),hide=v=>HIDE[clamp(round(v),0,12)];
const FIRE=ramp('#3a1208 #6b2210 #a83a14 #f2561d #ff8a2a #ffb348 #ffe26b #fff3a6 #ffffff'),fire=v=>FIRE[clamp(round(v),0,8)];
const DUST=ramp('#2b2019 #3d2e24 #54402f #6e543c #8a6c4d #a98a66 #c7aa84'),dust=v=>DUST[clamp(round(v),0,6)];

// how far the loop has come, and how wide it still is
const reach=(t,L)=>L*(.34+.66*clamp((t/30-.02)/.19,0,1)**2),bend=(a,L)=>mix(13.5,4.8,(a/L-.34)/.66);
// the way the whip points, `c` cells from the hand
const heading=(t,L)=>{
  if(t<CRACK){
    const a=reach(t,L),r=bend(a,L);
    return c=>c<a?-.15*cos(PI*c/a)*(1.25-a/L):c<a+PI*r?(c-a)/r:PI+.17*sin((c-a-PI*r)*.075-t*.85)*min(1,(c-a-PI*r)/26);
  }
  const g=t-CRACK;
  return c=>{
    const s=c/L,late=g-5*s,kick=-1.35*exp(-g/2.3)*smooth(0,1,g)*sin(6.283*(s*1.25+g*.27-.27))*s**1.1;
    return -.04*cos(PI*s)-.02+kick+smooth(.5,6,late)*(-.34+1.5*s)+smooth(4.2,13.6,g-1.6*s)*(8.4*s**1.6+.7);
  };
};
// the whip as a row of points half a cell apart. After the crack it is drawn in,
// at last through the hand; it never goes below the floor
const lay=(t,L,from=0,to=1e9)=>{
  const way=heading(t,L),g=t-CRACK,gone=(L-13)*smooth(9.4,15.2,g),turn=gone&&way(13+gone)-way(13),left=g<0?1:1-.5*smooth(1.5,12,g),out=[];let x=HX,y=HY,low=0;
  for(let c=0;c<=L;c+=.5/left){if(c>13&&c<13+gone)continue;const a=way(c)-(c>13?turn:0);if(c>=from&&c<=to)out.push([x,y,a,c/L]);x+=cos(a)*.5;y+=sin(a)*.5;low=max(low,y);}
  if(low>FLOOR-3){const k=(FLOOR-3-HY)/(low-HY);for(const p of out)if(p[1]>HY)p[1]=HY+(p[1]-HY)*k;}
  return out;
};
const thick=s=>.55+3.75*(1-s)**1.35;

const plan=keep(seed=>{
  const q=dice(seed,6);
  return {u:q()*256,
    rays:[-.06,.5,-.62,1.12,-1.2,2.05,-2.1,2.8,-2.75].map((a,i)=>({a:a+q.in(-.17,.17),long:[50,35,38,24,27,20,24,17,15][i]*q.in(.7,1.2),fat:[3,2.2,2.4,1.6,1.8,1.3,1.6,1.2,1.2][i],go:q.in(.55,1)})),
    chips:Array.from({length:6},()=>({a:q.in(-1.5,1.4),far:q.in(16,46),hold:q.in(.3,.5),life:q.in(3,6),size:q.in(2.5,5),at:q()*6.28,beat:q.in(.6,1.2)})),
    sparks:Array.from({length:15},(_,i)=>({a:(i%5===4?q.in(-2.5,-1.2):q.in(-1.05,.72)),far:q.in(38,104),hold:q.in(.17,.3),t0:q.in(-.3,1),life:q.in(6,13),long:q.in(7,18),fat:q()<.4,sink:q.in(.02,.09)})),
    wisps:Array.from({length:6},(_,i)=>{const a=[-2.5,-1.5,-.95,-.42,.12,.75][i]+q.in(-.16,.16),b=q.in(3,15);return {x:cos(a)*b,y:sin(a)*b*.8,a,hand:a<-.1?1:-1,curl:q.in(0,.04),more:q.in(.001,.004),long:q.in(20,40),wide:q.in(.5,1.5),rise:q.in(.25,.6),push:q.in(4,15),t0:q.in(.8,2.6),life:q.in(8.5,13),g:q()*256};})};
});

export function render(n,seed=3,length=76){
  const f={w:W,h:H,color:new Uint32Array(W*H),light:new Uint32Array(W*H)},t=floor(n),L=length*2;
  if(t<0||t>=LAST)return f;
  const P=plan(seed),g=t-CRACK,CX=HX+L,CY=HY-2,glow=new Float32Array(W*H),lit=[W,H,0,0];
  const put=(x,y,c,a=1)=>{x=floor(x);y=floor(y);if(x>1&&y>1&&x<W-2&&y<H-2&&a>.02)over(f.color,y*W+x,c,min(1,a));};
  const shine=(x,y,far,power)=>{
    const x0=max(1,floor(x-far)),x1=min(W-2,ceil(x+far)),y0=max(1,floor(y-far)),y1=min(H-2,ceil(y+far));if(x1<x0||y1<y0)return;
    lit[0]=min(lit[0],x0);lit[1]=min(lit[1],y0);lit[2]=max(lit[2],x1);lit[3]=max(lit[3],y1);
    for(let j=y0;j<=y1;j++)for(let i=x0;i<=x1;i++){const d=(i+.5-x)**2+(j+.5-y)**2;if(d<far*far){const k=1-sqrt(d)/far,v=k*k*power,o=j*W+i;if(v>glow[o])glow[o]=v;}}
  };
  // white-hot cells get a dark line where nothing lies beside them
  const rim=[],mark=new Uint8Array(W*H),hot=(x,y,c)=>{x=floor(x);y=floor(y);if(x<2||y<2||x>W-3||y>H-3)return;const o=y*W+x;f.color[o]=c;if(!mark[o]){mark[o]=1;rim.push(o);}};
  const needle=(x,y,a,from,to,fat,v,fall)=>{const c=cos(a),e=sin(a),steep=abs(e)>abs(c);for(let i=from;i<=to;i+=.7){const k=(i-from)/(to-from||1),h=round(fat*(from>3?min(1,k*5):1)*(1-k)**1.3);for(let z=-h;z<=h;z++)hot(x+c*i+(steep?z:0),y+e*i+(steep?0:z),fire(v-fall*k-(abs(z)>h*.6&&z?1.3:0)));}};

  // dust: a few thin curls where the air was torn
  if(g>0)for(const s of P.wisps){
    const age=g-s.t0;if(age<0||age>=s.life)continue;
    const k=age/s.life,far=s.long*smooth(-4,7,age),go=s.push*(1-exp(-.4*age));let x=CX+s.x+cos(s.a)*go,y=CY+s.y+sin(s.a)*go-s.rise*age,a=s.a;
    for(let i=0;i<=far;i+=.75){
      const m=i/far,w=s.wide*sin(PI*min(1,.08+m*.92))**.7*(1-.4*k)+.3,c=cos(a),e=sin(a);
      for(let z=-w;z<=w;z+=.7){const v=z/w,q=grain(i*.5+s.g,v*11+s.g*3);if(q<.28+1.05*smooth(.05,1.05,k)*(.7+.6*m))continue;put(x-e*z,y+c*z,dust(4.4-2.6*k-1.3*c*v-1.8*m+2*(q-.5)));}
      x+=c*.75;y+=e*.75;a-=s.hand*(s.curl+s.more*i)*(.3+.9*smooth(0,9,age))*.75;
    }
  }

  // where the loop has just been
  if(t<CRACK)for(const b of [1.2,.8,.4]){
    const T=t-b;if(T<.6)continue;
    const a=reach(T,L),r=bend(a,L),v=reach(t,L)-a;if(v<3)continue;
    for(const [x,y,h,s] of lay(T,L,a-5,a+PI*r+4)){const k=(s*L-a)/(PI*r);if(k>-.1&&grain(s*L*.8+P.u,b*70)>.3+.24*b)put(x+sin(h)*.5,y,hide(6.6-2.6*b-2*abs(k-.45)));}
  }
  // streaks the free end leaves behind it, longer the faster it runs
  if(t>1&&t<CRACK){
    const a=reach(t,L),r=bend(a,L),v=a-reach(t-1,L);
    for(let i=0;i<4;i++){const h=.25+.5*i+.4*grain(i*41+P.u,t*37),y=HY+r*min(1.9,h)-1,x=HX+a+r*sin(PI*min(1,h/2))-4-11*grain(i*31+P.u,t*17),far=v*(.25+1.5*grain(i*23+P.u,t*29)**1.5);for(let z=0;z<far;z++)put(x-z,y,hide(7.6-5*z/far));}
  }

  // the whip itself, the tip first, so that the thicker part lies on top
  const fade=1-smooth(13.4,15.8,g);
  if(fade>.05){
    const row=lay(t,L),end=row.length-1,a0=reach(t,L),haste=t<CRACK?clamp((a0-reach(t-1,L))/26,0,1):exp(-g/1.6);
    for(let i=end;i>=0;i--){
      const [x,y,a,s]=row[i],c=cos(a),e=sin(a),h=thick(s)*(.35+.65*fade),cap=i<h*2?sqrt(max(0,1-(1-i/(h*2))**2)):1,w=max(.3,h*cap),along=s*L;
      if(s<.985)for(const z of [-w-.95,-w-.45,w+.45,w+.95])put(x-e*z,y+c*z,HIDE[0]);
      const near=t<CRACK?exp(-(((along-a0-4)/16)**2)):s**5,warm=near*haste*5.4+(s>.8?(s-.8)*9*(t<CRACK?1:exp(-g/5)):0);
      for(let z=-w;z<=w;z+=.55){
        const v=z/max(.6,h),up=-c*v,grip=along<13;
        const plait=h>1.5?(((along*.135-abs(v+.15)*.5)%1+1)%1<.3?-1.8:abs(v+.15)<.16?-.9:.6):((along*.16)%1<.3?-.9:.3);
        put(x-e*z,y+c*z,hide((grip?3.3:5.1)+2.5*up+(grip?((along%3.4)<1.2?-1.5:.5):plait)+(h<1.4?1.3:0)+warm));
      }
    }
    // a binding where the grip ends
    if(fade>.9){const [x,y,a]=row.find(p=>p[3]*L>=12.5)??row[end];for(let z=-4.2;z<=4.2;z+=.6)for(const d of [0,1])put(x-sin(a)*z+cos(a)*d,y+cos(a)*z,hide(6.4-z*.7));}
  }

  // the tip whips over: the sweep it makes in the one moment before it stands
  if(g===0)for(let a=0;a<2.5;a+=.018){const k=a/2.5,w=3.2*sin(PI*min(1,k*1.6+.12))**.8*(1-k)**.5+.3,R=27-5*k*k;if(k>.5&&grain(a*26+P.u,7)<(k-.4)*1.1)continue;for(let d=0;d<=w;d+=.6)put(CX-26+cos(a)*(R-d),CY+1+sin(a)*(R-d)*.92,hide(11.5-6.5*k-d*1.5));}

  // the crack
  if(g>=0&&g<3){
    const out=[0,.3,.62,.86][g],hold=[1,.86,.5,.26][g];
    for(const s of P.rays)if(!g||s.go>(g>1?.8:.68))needle(CX,CY,s.a,s.long*out*(g?s.go+.1:0),s.long*(g?1.06+.08*g:1),s.fat*hold+.2,8.4-1.2*g,g?3.4:3);
    if(g<2)for(let j=-6;j<=6;j++)for(let i=-6;i<=6;i++)if(abs(i)**1.2+abs(j)**1.2<(g?4:9)*(.7+.6*grain(i*5+P.u,j*5)))hot(CX+i,CY+j,fire(8));
  }
  // a bow of pushed air ahead, already in pieces
  if(g>=1&&g<5)for(const [a0,half,r0,flat] of [[.12,.66,1,1]]){
    const r=r0*(16+34*(1-exp(-.55*g)));
    for(let u=-1;u<=1;u+=.6/r/half){const a=a0+u*half,w=(3.6-.6*g)*(1-u*u)**.8;if(grain(u*34+P.u,g*3+a0*20)<.34+.07*g)continue;for(let d=0;d<=max(.4,w);d+=.6)put(CX+cos(a)*(r-d),min(FLOOR,CY+sin(a)*(r-d)*flat),hide(9.6-1.3*g-d*1.3-2*abs(u)));}
  }
  // splinters of light that turn as they go
  if(g>=0)for(const s of P.chips){
    const age=g+.5;if(age>=s.life)continue;const k=age/s.life,d=7+s.far*(1-exp(-s.hold*age)),c=cos(s.a),e=sin(s.a),face=cos(s.at+age*s.beat),h=s.size*(1-k)**.6;
    for(let i=-h;i<=h;i+=.6)for(let z=0;z<=abs(face)*1.7*(1-abs(i)/h);z+=.6)put(CX+c*(d+i)-e*z,CY+e*(d+i)+c*z,fire(8-3.4*k-abs(i)/h*1.8-z));
  }
  // sparks: needles that the air holds up
  if(g>=0)for(const s of P.sparks){
    const age=g+.6-s.t0;if(age<=0||age>=s.life)continue;
    const k=age/s.life,far=v=>s.far*(1-exp(-s.hold*v)),d=far(age),long=max(1.6,min(d,s.long*(1-k)**.8+(d-far(age-1))*.45)),c=cos(s.a),e=sin(s.a),steep=abs(e)>abs(c);
    for(let i=0;i<=long;i++){const m=i/long,x=CX+c*(d+5-i),y=min(FLOOR,CY+e*(d+5-i)+s.sink*age*age*(1-.5*m));put(x,y,fire(8.2-5.4*k-3.6*m));if(s.fat&&k<.5&&m>.08&&m<.6)put(x+(steep?1:0),y+(steep?0:1),fire(5.4-3*k-2.4*m));}
  }
  for(const o of rim)for(const p of [o-1,o+1,o-W,o+W])if(!f.color[p]&&p%W>1&&p%W<W-2&&p>=2*W&&p<(H-2)*W)f.color[p]=HIDE[1];

  // the light: amber round the loop, and all at once at the crack
  if(t<CRACK){const a=reach(t,L),r=bend(a,L),v=a-reach(t-1,L);shine(HX+a+r*.6,HY+r,22+v*.6,.3+.022*v);}
  else{const p=exp(-g/2.1);if(p>.03)shine(CX,CY,46+16*min(1,g*.7+.4),p);for(const s of P.sparks){const age=g+.6-s.t0;if(age>0&&age<s.life*.7){const d=s.far*(1-exp(-s.hold*age));shine(CX+cos(s.a)*d,CY+sin(s.a)*d,13,.4*(1-age/s.life/.7));}}}
  for(let j=lit[1];j<=lit[3];j++)for(let i=lit[0];i<=lit[2];i++){
    const o=j*W+i,v=glow[o]&&min(1,glow[o])*smooth(0,12,min(i,W-1-i,j,H-1-j));if(v>.012)f.light[o]=round(56*v)|round(18*v)<<8|round(v)<<16;
  }
  return f;
}
