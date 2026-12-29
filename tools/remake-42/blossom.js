// A second drawing of weather/cherry-blossoms, twice as fine, from its own code: nothing is scaled up from the old frames.
// Kept from the original: pink petals that wind down on a spring breeze, turn over fast and flash as they face the light, a
// few whole blossoms among them, petals lying along the floor; the pinks, the numbers, the pace; three hundred frames that
// join.
// New: a petal is a small bowl with a notch, laid down point by point after it has been turned in space, so its inside, its
// outside and its rim are all seen. The petals ride in the air: most wind down on helices of their own, and twice in a loop a
// ribbon of them comes with the breeze, bends, runs once round itself and is gone on the other side. A whole blossom has
// five bowls, a crown of stamens and a green cup behind; it is heavier, so it drops straight, spinning on its stalk and
// nodding like a top, lands with a small hop and tips over. Nothing fades: what lies is taken in by the drift.
import {clamp,dice,hex,keep,mix,smooth} from '../remake-1/relief-forge.js';
import {over,ramp} from '../remake-2/quiet-ink.js';

const W=640,H=360,LOOP=300,{sin,cos,floor,ceil,round,min,max,abs,hypot,sqrt,exp,PI}=Math,TAU=PI*2;
const wrap=(v,m)=>((v%m)+m)%m;

// ---- colours, from the shaded foot of a petal to its lit rim; farther planes are duller
const blend=(a,b,k)=>(0xff000000|[0,8,16].reduce((s,h)=>s|round(mix(a>>>h&255,b>>>h&255,k))<<h,0))>>>0;
const PINK=ramp('#8e3460 #b04c78 #d26a94 #e286ab #f2a2c0 #f8bad1 #ffd2e2 #ffe0eb #ffeaf1 #fff4f8'),HEART=ramp('#6a3a1c #a8602a #d99a3c #f4c65c #ffe08a #fff0b8'),CUP=ramp('#4a1832 #6e2a48 #7c4a3c #8c6a44 #a08850 #b8a468'),DUSK=hex('#4a1832');
const inks=[0,.1,.26].map(d=>[PINK,HEART,CUP].map(r=>Uint32Array.from(r,v=>blend(v,DUSK,d))));

// ---- the cuts: points of one petal (u from foot to tip, v across), and of a whole blossom
const width=u=>.6*sin(PI*clamp(.06+.94*(u+1)/2)**1.35)**.72;
const strew=step=>{
  const out=[];
  for(let u=-1;u<=1;u+=step)for(let v=-.62;v<=.62;v+=step){
    const w=width(u),notch=u>.7&&abs(v)<(u-.7)*.5;if(abs(v)>w||notch)continue;
    const rim=min(1,(w-abs(v))/.14,(1-u)/.12,u>.55?(abs(v)-(u-.7)*.5)/.1:1),vein=u>-.7&&u<.7&&[0,.22,.44].some(k=>abs(abs(v)-k*(u+1)*.6)<step*.4);
    out.push(u,v,rim,vein?1:0);
  }
  return Float32Array.from(out);
};
const PETAL=[.108,.074].map(strew);

// ---- set down in a small tray with its depth, then inked
const TRAY=56,deep=new Float32Array(TRAY*TRAY),tone=new Uint8Array(TRAY*TRAY);
let i0,i1,j0,j1,ox,oy;
const open=(x,y)=>{ox=floor(x)-(TRAY>>1);oy=floor(y)-(TRAY>>1);i0=j0=TRAY;i1=j1=0;};
const dab=(x,y,z,v)=>{
  const a=floor(x)-ox,b=floor(y)-oy;if(a<1||b<1||a>TRAY-2||b>TRAY-2)return;const o=b*TRAY+a;if(z+20<=deep[o])return;
  if(a<i0)i0=a;if(a>i1)i1=a;if(b<j0)j0=b;if(b>j1)j1=b;deep[o]=z+20;tone[o]=v;
};
const shut=(f,plane,cut,edge)=>{
  if(i1<i0)return;const C=inks[plane],cell=(a,b,c,k)=>{const X=ox+a,Y=oy+b;if(X>=0&&Y>=0&&X<f.w&&Y<f.h&&Y<=cut)over(f.color,Y*f.w+X,c,k);};
  for(let b=j0;b<=j1+1;b++)for(let a=i0-1;a<=i1+1;a++){
    const o=b*TRAY+a,q=tone[o];
    if(q)cell(a,b,C[floor((q-1)/20)][(q-1)%20],1);
    else if(tone[o-TRAY]||tone[o-1]&&b>j0)cell(a,b,C[0][0],edge);   // a soft dark line under it and to its right
  }
  for(let b=j0;b<=j1;b++){tone.fill(0,b*TRAY+i0,b*TRAY+i1+1);deep.fill(0,b*TRAY+i0,b*TRAY+i1+1);}
};
const turned=(bank,pitch,yaw)=>{const cb=cos(bank),sb=sin(bank),cp=cos(pitch),sp=sin(pitch),cs=cos(yaw),ss=sin(yaw);return [cb*cs-sb*cp*ss,-cb*ss-sb*cp*cs,sb*sp,sb*cs+cb*cp*ss,-sb*ss+cb*cp*cs,-cb*sp,sp*ss,sp*cs,cp];};
const light=(m,x,y,z)=>{const k=1/sqrt(x*x+y*y+z*z);return [(-.42*(m[0]*x+m[1]*y+m[2]*z)-.74*(m[3]*x+m[4]*y+m[5]*z)+.52*(m[6]*x+m[7]*y+m[8]*z))*k,m[6]*x+m[7]*y+m[8]*z<0];};
const petal=(f,x,y,g,bank,pitch,yaw,plane,cut=H)=>{
  const L=g.L;if(x<-L*2||x>f.w+L*2||y<-L*2||y>f.h+L*2)return 0;
  const m=turned(bank,pitch,yaw),P=PETAL[L>6?1:0];let shone=0,seen=0;open(x,y);
  for(let i=0;i<P.length;i+=4){
    const u=P[i],v=P[i+1],h=g.cup*(u*u*.55+v*v*1.3)+g.twist*u*v,[l,back]=light(m,-2*g.cup*.55*u-g.twist*v,-2*g.cup*1.3*v-g.twist*u,1),d=back?-l:l;
    // deep at the foot, pale at the rim; the outside is a step deeper; light comes through it from behind
    let t=(back?1.6:2.8)+1.5*u+(d>0?3.4*d:1.6*-d)+(P[i+2]<.5?1.1:0)-(P[i+3]?.9:0);
    seen++;if(!back&&d>.86)shone++;dab(x+L*(m[0]*u+m[1]*v+m[2]*h),y+L*(m[3]*u+m[4]*v+m[5]*h),L*(m[6]*u+m[7]*v+m[8]*h),1+clamp(round(t),0,back?7:9));
  }
  shut(f,plane,cut,plane===2?.45:.6);return seen?shone/seen:0;
};
const blossom=(f,x,y,g,bank,pitch,yaw,plane,cut=H)=>{
  const L=g.L;if(x<-L*2||x>f.w+L*2||y<-L*2||y>f.h+L*2)return;
  const m=turned(bank,pitch,yaw),P=PETAL[0],set=(a,b,h,v)=>dab(x+L*(m[0]*a+m[1]*b+m[2]*h),y+L*(m[3]*a+m[4]*b+m[5]*h),L*(m[6]*a+m[7]*b+m[8]*h),v);open(x,y);
  for(let k=0;k<5;k++){
    const w=k*TAU/5+g.odd[k],c=cos(w),s=sin(w),rise=g.cup+g.odd[k]*.6;
    for(let i=0;i<P.length;i+=4){
      const u=P[i],v=P[i+1],r=.16+(u+1)*.42,q=v*.66,h=rise*r*r+.36*q*q*2+(k%2?.03:0),dr=2*rise*r,dq=1.44*q,[l,back]=light(m,-dr*c+dq*s,-dr*s-dq*c,1),d=back?-l:l;
      const t=(back?1.4:3)+1.7*u+(d>0?3*d:1.2*-d)+(P[i+2]<.5?.9:0)-(P[i+3]?.8:0)-(P[i+2]<.34&&u<.5?1.6:0);
      set(r*c-q*s,r*s+q*c,h,1+clamp(round(t),0,back?6:9));
    }
  }
  // the crown: threads that stand up and out of the heart, each with a gold head; behind, the cup and a bit of stalk
  for(let k=0;k<11;k++){const w=k*TAU/11+g.odd[k%5],e=.2+.16*(k%3)/2;for(let i=0;i<=5;i++){const j=i/5;set(cos(w)*e*j,sin(w)*e*j,.1+.42*j,i===5?25:i>2?8:3);}set(cos(w)*e+.05,sin(w)*e,.54,24);}
  for(let a=-.16;a<=.16;a+=.06)for(let b=-.16;b<=.16;b+=.06)if(a*a+b*b<.028){set(a,b,.1,22+(a+b>0?0:1));set(a,b,-.1,43);}
  for(let i=0;i<9;i++)set(.05*sin(i*.5),0,-.12-i*.075,i<4?44:45);
  shut(f,plane,cut,.65);
};

// ---- the breeze: it never stops, and swells twice in a loop
const blow=t=>9*sin(TAU*t/LOOP-.6)+(150/LOOP)*t+34*sin(TAU*t/LOOP+.4)+13*sin(TAU*2*t/LOOP-1),lull=t=>.5+.5*sin(TAU*t/LOOP*2-1.4);
const lie=(q,s)=>[s*q.in(-.2,.2),(q()<.72?1:-1)*q.in(1,1.25)+(q()<.35?PI:0),q()*TAU];

const plan=keep(seed=>{
  const sort=[[1,40],[2,78]],falls=sort.flatMap(([plane,n])=>Array.from({length:n},(_,i)=>{
    const s=dice(seed*7+plane,i+1),many=1+(s()<.62?1:0)+(plane===1&&s()<.3?1:0),t0=s();
    return {plane,many,t0,trips:Array.from({length:many},(_,j)=>{
      const q=dice(seed*7+plane,1000+i*7+j),span=LOOP/many,air=span*q.in(.8,.87),near=plane===1;
      return {L:near?q.in(6.4,8.8):q.in(4.4,6),cup:q.in(.3,.62),twist:q.in(-.3,.3),span,air,x:-180+(((i+j*.37+t0*.7)*.618)%1)*820,drift:q.in(.05,.3),wind:near?1:.62,
        // its helix: how wide, how fast, and which way round
        r:near?q.in(8,19):q.in(5,12),w:q.in(.075,.15)*(q()<.5?-1:1),at:q()*TAU,pitch:q()*TAU,flip:q.in(.09,.24)*(q()<.5?-1:1),yaw:q()*TAU,spin:q.in(-.06,.06),bank:q.in(-.5,.5),lie:q.in(-2,2)+(near?341:333)};
    })};
  }));
  // a ribbon: petals strung along one path, each a little to the side of it
  const ribbons=[0,1].map(b=>{const q=dice(seed*7,400+b);return {t0:b*150+q.in(8,26),y:b?q.in(150,190):q.in(84,124),fall:q.in(24,52),turn:q.in(250,370),r:q.in(26,38),
    list:Array.from({length:30},(_,i)=>({lag:i*1.45+q.in(-1.4,1.4)+(i>21?(i-21)*1.6:0),off:q.in(-1,1),L:q.in(4.8,8),cup:q.in(.3,.6),twist:q.in(-.3,.3),w:q.in(.1,.2),at:q()*TAU,pitch:q()*TAU,flip:q.in(.12,.26)*(q()<.5?-1:1),yaw:q()*TAU,spin:q.in(-.08,.08)}))};});
  const flowers=Array.from({length:10},(_,i)=>{const q=dice(seed*31,i+1),span=LOOP/2;return {t0:(i*3%10+q.in(-.3,.3)+.5)/10,trips:[0,1].map(j=>{const p=dice(seed*31,50+i*3+j);return {L:p.in(11.5,15),cup:p.in(.1,.5),odd:Array.from({length:5},()=>p.in(-.13,.13)),span,air:span*p.in(.66,.74),
    x:-60+(((i+j*.5+.2)*.618)%1)*690,lean:p.in(.5,.95),spin:p.in(.09,.16)*(p()<.5?-1:1),nod:p.in(.05,.075),at:p()*TAU,yaw:p()*TAU,over:p()<.32,lie:p.in(334,341)};})};});
  const rows=[334,341,350].map((y,r)=>{
    const f={w:W,h:40,color:new Uint32Array(W*40)},q=dice(seed*7,300+r),n=[96,104,100][r];
    for(let i=0;i<n;i++){const x=(i+q.in(-.4,1.4))/n*(W+20)-10,heap=2.2*sin(x*.026+r*1.7+seed)+1.6*sin(x*.061+seed*2);petal(f,x,y-320-heap+q.in(-2.4,2.6),{L:q.in(4.6,7.6),cup:q.in(.2,.5),twist:q.in(-.2,.2)},...lie(q,1),r?1:2);}
    for(let i=0;i<2;i++)if(r)blossom(f,q.in(30,W-30),y-321,{L:q.in(9.5,12),cup:q.in(.1,.4),odd:[0,.08,-.06,.1,-.1]},q.in(-.2,.2),1.05,q()*TAU,1);
    return f.color;
  });
  return {falls,ribbons,flowers,rows};
});

export function render(n,seed=12){
  const f={w:W,h:H,color:new Uint32Array(W*H),light:new Uint32Array(W*H)},t=wrap(floor(n),LOOP),P=plan(seed);
  const shine=(x,y,r,power)=>{
    for(let j=max(0,floor(y-r));j<=min(H-1,ceil(y+r));j++)for(let i=max(0,floor(x-r));i<=min(W-1,ceil(x+r));i++){const q=(i+.5-x)**2+(j+.5-y)**2;if(q<r*r){const k=(1-sqrt(q)/r)**2*power,o=j*W+i,l=f.light[o];f.light[o]=max(l&255,round(46*k))|max(l>>8&255,round(12*k))<<8|max(l>>16,round(20*k))<<16;}}
  };
  const flat=(p,k)=>{const h=round(p/PI),d=h*PI+(p>h*PI?1.12:-1.12);return mix(p,d,k);};

  const fall=s=>{
    const u=t/LOOP*s.many+s.t0,k=floor(u),g=s.trips[wrap(k,s.many)],age=(u-k)*g.span,a=min(age,g.air),rest=age-g.air,born=t-age,near=smooth(34,0,g.air-a),e=g.w*a+g.at,r=g.r*(1-near)*smooth(0,20,a);
    // it is carried by the breeze, winds round its own way down, and hangs a little while the air swells
    let x=g.x+g.drift*a+(blow(t-rest*(rest>0))-blow(born))*g.wind+r*cos(e),y=-16+(g.lie+16)*(a/g.air)+r*.55*sin(e)-10*g.wind*(lull(born+a)-lull(born))*smooth(0,20,a)*smooth(0,40,g.air-a);
    let pitch=g.pitch+g.flip*a,bank=g.bank+.5*cos(e),yaw=g.yaw+g.spin*a;pitch=flat(pitch,near**2);bank*=1-near*.8;
    if(rest>0){const q=exp(-rest/6);x+=5*(1-q);y+=13*smooth(.4,1,rest/(g.span-g.air));}
    const lit=petal(f,x,y,g,bank,pitch,yaw,s.plane,rest>0?g.lie+4:H);if(lit>.4&&rest<=0)shine(x,y,s.plane===1?13:9,.55*lit);
  };
  const ribbon=b=>{
    // one run lasts 118 frames; the path sinks a little, waves, and in the middle goes once round
    const path=a=>{const p=a/118,w=a/118*760-60,z=smooth(b.turn-90,b.turn+90,w)*TAU;return [w-b.r*sin(z)*1.25,b.y+b.fall*p+17*sin(w*.0125+b.y)-b.r*(1-cos(z))];};
    for(const g of b.list){
      const a=wrap(t-b.t0-g.lag,LOOP);if(a>=118)continue;const [x0,y0]=path(a),[x1,y1]=path(a+1),d=hypot(x1-x0,y1-y0)||1,e=g.w*a+g.at,o=g.off*13+4*sin(e),x=x0-(y1-y0)/d*o,y=y0+(x1-x0)/d*o+3*cos(e);
      const lit=petal(f,x,y,g,.6*(y1-y0)/d,g.pitch+g.flip*a,g.yaw+g.spin*a,1);if(lit>.4)shine(x,y,12,.5*lit);
    }
  };
  const flower=s=>{
    const u=t/LOOP*2+s.t0,k=floor(u),g=s.trips[wrap(k,2)],age=(u-k)*g.span,a=min(age,g.air),rest=age-g.air,born=t-age,p=a/g.air;
    // quicker the longer it falls; the spin winds up with it, and the axis goes round slowly
    let y=-22+(g.lie+22)*(.62*p+.38*p*p),x=g.x+(blow(born+a)-blow(born))*.34,spin=g.yaw+g.spin*(a+.3*a*a/g.air),lean=g.lean+.2*sin(g.nod*a+g.at),bank=.42*cos(g.nod*a+g.at);
    if(rest>0){const T=12,q=rest/T;if(q<1){y-=7*4*q*(1-q)*(1-q*.4);}x+=7*(1-exp(-rest/6));const w=1-exp(-rest/5);spin+=g.spin*10*w;lean=mix(lean,1.12,w);bank=mix(bank,.12,w)+.2*exp(-rest/7)*sin(rest*.6);y+=24*smooth(.4,1,rest/(g.span-g.air));}
    blossom(f,x,y,g,bank,g.over?PI-lean:lean,spin,rest>0?1:0,rest>0?g.lie+7:H);
  };
  const bed=r=>{const row=P.rows[r],from=320*W;for(let o=0;o<row.length;o++){const c=row[o];if(c)c>>>24===255?f.color[from+o]=c:over(f.color,from+o,(c|0xff000000)>>>0,(c>>>24)/255);}};
  for(const s of P.falls)if(s.plane===2)fall(s);
  bed(0);ribbon(P.ribbons[0]);
  for(const s of P.falls)if(s.plane===1)fall(s);
  bed(1);
  for(const s of P.flowers)flower(s);
  ribbon(P.ribbons[1]);bed(2);
  return f;
}
