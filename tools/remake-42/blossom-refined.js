// The second telling of blossom.js: the same petals, whole blossoms, floor and colours, seed for seed; only the wind is new.
// Kept: every cut and its ink, the slots and their helices, how fast they come down, the floor, the light, three hundred
// frames that join.
// New: the two ribbons that ran along one drawn path are gone. A gust is now a wide body of air that comes in from the left
// and passes over the whole view, reaching each place at its own time. Whatever is falling there is pushed by it and has to be
// brought up to speed: a petal soon, a broad one later, a whole blossom late and little. So they are lifted off their way one
// by one, spread, and sink again where the air lets go of them. The way of each is worked out once per seed, frame by frame.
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

// ---- the air: a light breeze that never turns back, and two gusts in a loop
const blow=t=>.5*t+11*sin(TAU*t/LOOP-.9);
const lie=(q,s)=>[s*q.in(-.2,.2),(q()<.72?1:-1)*q.in(1,1.25)+(q()<.35?PI:0),q()*TAU];
const gust=(q,b)=>({at:(b?172:36)+q.in(-4,4),pace:q.in(12.5,15),push:b?q.in(5.8,6.5):q.in(6.2,7),lift:q.in(4.7,5.3),tilt:q.in(.05,.1),a:q()*TAU,b:q()*TAU,
  // slow wide unevenness, so that neighbours are not moved alike; it is always weaker than the push, so nothing is turned back
  waves:[[330,.6],[210,.52],[120,.46]].map(([l,k])=>{const w=q.in(.35,1.1)*(q()<.5?-1:1);return {x:cos(w),y:sin(w),k:TAU/(l*q.in(.85,1.15)),v:k,f:q.in(2,4),p:q()*TAU};})});
// what the gusts do at one place and time: along, and up or down
const AIR=[0,0],wind=(gusts,x,y,t,far)=>{
  let u=0,v=0;const h=342-y;
  for(const g of gusts){
    const s=wrap(t-g.at-(x+60)/(g.pace*(far?.84:1))-(far?5:0)-g.tilt*(y-150)-7*sin(y*.017+x*.008+g.a)-5*sin(x*.021-y*.011+g.b)+100,LOOP)-100;if(s<=0||s>=80)continue;
    const e=smooth(0,30,s)*smooth(80,30,s),low=smooth(0,90,h);u+=g.push*e*(.45+.55*smooth(0,150,h));v-=g.lift*smooth(0,26,s)*smooth(62,20,s)*low*(.55+.45*smooth(-50,90,y));
    for(const w of g.waves){const c=cos(w.k*(w.x*x+w.y*y-w.f*s)+w.p)*w.v*e*g.push*.5;u-=w.y*c;v+=w.x*c*low;}
  }
  AIR[0]=u;AIR[1]=v;return AIR;
};

// ---- the way of one petal: five numbers a frame, x y bank pitch yaw
const drop=(gusts,g,plane)=>{
  const way=[],far=plane===2,vy=(g.lie+16)/g.air,sign=g.flip<0?-1:1;let x=g.x,y=-16,ux=0,uy=0,pitch=g.pitch,turn=g.flip,yaw=g.yaw,aim=null,land=-1,vx=0;
  for(let a=0;a<900;a++){
    const near=land<0?smooth(34,0,(g.lie-y)/vy):1,e=g.w*a+g.at,stir=min(1,hypot(ux,uy)/5),r=g.r*(1-near)*smooth(0,20,a),sway=stir*(1-near)*g.sway*sin(g.beat*a+g.yaw),rest=land<0?0:a-land;
    way.push(x+r*cos(e)+sway*.4,y+r*.55*sin(e)+sway+13*smooth(.4,1,rest/g.hold),(g.bank+.5*cos(e))*(1-near*.8)+.05*ux,pitch,yaw);
    if(land>=0&&rest>=g.hold||x>W+50)break;
    const [wu,wv]=wind(gusts,x,y,g.born+a,far),grip=(.7+.6*sin(pitch)**2)/g.slow;
    // near the floor it stops tumbling and is brought round to lie on one of its faces
    if(near<.05)aim=null;else if(aim===null&&near>.12){const to=pitch+turn*9,h=round(to/PI);aim=[h*PI-1.12,h*PI+1.12].reduce((p,q)=>abs(q-to)<abs(p-to)?q:p);}
    const k=aim===null?0:near;turn+=(1-k)*.12*(g.flip+sign*.06*stir-turn)+k*(.05*((aim??0)-pitch)-.42*turn);pitch+=turn;
    if(land<0){
      ux+=(wu*g.sail*g.wind-ux)*grip;uy+=(wv*g.loft*g.wind-uy)*grip;vx=g.drift+(blow(g.born+a+1)-blow(g.born+a))*g.wind+ux;yaw+=g.spin*(1+stir);
      x+=vx;y+=vy+uy;if(y>=g.lie){y=g.lie;land=a+1;}
    }else{vx=vx*.84+.03*wu;x+=vx;}
  }
  return {plane,g,born:g.born,land:land<0?1e4:land,life:way.length/5,way:Float32Array.from(way)};
};
// ---- and of a whole blossom: x y bank lean spin; it is slow to follow, and is hardly lifted
const tumble=(gusts,g)=>{
  const way=[];let x=g.x,y=-22,ux=0,uy=0,spin=g.yaw,land=-1,slid=0,held=null;
  for(let a=0;a<900;a++){
    const rest=land<0?0:a-land;let X=x,Y=y,lean=g.lean+.2*sin(g.nod*a+g.at)+.05*uy,bank=.42*cos(g.nod*a+g.at)+.16*ux,turn=spin;
    if(land>=0){
      const q=rest/12,w=1-exp(-rest/5);held??=[lean,bank];if(q<1)Y-=28*q*(1-q)*(1-q*.4);X+=(7+6*slid)*(1-exp(-rest/6));
      turn+=g.spin*10*w;lean=mix(held[0],1.12,w);bank=mix(held[1],.12,w)+.2*exp(-rest/7)*sin(rest*.6);Y+=24*smooth(.4,1,rest/g.hold);
    }
    way.push(X,Y,bank,g.over?PI-lean:lean,turn);if(land>=0&&rest>=g.hold||x>W+50)break;
    if(land<0){
      const [wu,wv]=wind(gusts,x,y,g.born+a,false),p=min(1,a/g.air);ux+=(wu*g.sail-ux)/g.slow;uy+=(wv*g.loft-uy)/g.slow;
      x+=(blow(g.born+a+1)-blow(g.born+a))*.34+ux;y+=(g.lie+22)*(.62+.76*p)/g.air+uy;spin+=g.spin*(1+.6*p);if(y>=g.lie){y=g.lie;land=a+1;slid=ux;}
    }
  }
  return {g,born:g.born,land:land<0?1e4:land,life:way.length/5,way:Float32Array.from(way)};
};

// how it takes the wind: how long it needs to follow (a broad petal longer), how much of it, and how well it is lifted; one
// that comes down fast is turned flat by the gust and so is stopped as well
const weigh=(g,z)=>{g.slow=z.in(.7,1.5)*(2.5+g.L*.75);g.sail=z.in(.62,1.22);g.loft=z.in(.4,1.2)+.14*(g.lie+16)/g.air;g.sway=z.in(3,7);g.beat=z.in(.15,.25);return g;};

const plan=keep(seed=>{
  const gusts=[0,1].map(b=>gust(dice(seed*7,700+b),b)),falls=[];
  for(const [plane,n] of [[1,40],[2,78]])for(let i=0;i<n;i++){
    const s=dice(seed*7+plane,i+1),many=1+(s()<.62?1:0)+(plane===1&&s()<.3?1:0),t0=s(),near=plane===1;
    for(let j=0;j<many;j++){
      const q=dice(seed*7+plane,1000+i*7+j),span=LOOP/many,air=span*q.in(.8,.87),z=dice(seed*7+plane,5000+i*7+j);
      const g={L:near?q.in(6.4,8.8):q.in(4.4,6),cup:q.in(.3,.62),twist:q.in(-.3,.3),air,hold:span-air,x:-180+(((i+j*.37+t0*.7)*.618)%1)*820,drift:q.in(.05,.3),wind:near?1:.7,
        // its helix: how wide, how fast, and which way round
        r:near?q.in(8,19):q.in(5,12),w:q.in(.075,.15)*(q()<.5?-1:1),at:q()*TAU,pitch:q()*TAU,flip:q.in(.09,.24)*(q()<.5?-1:1),yaw:q()*TAU,spin:q.in(-.06,.06),bank:q.in(-.5,.5),lie:q.in(-2,2)+(near?341:333),born:round(wrap((j-t0)*span,LOOP))};
      falls.push(drop(gusts,weigh(g,z),plane));
    }
  }
  // the petals of the old ribbons now fall like all others, fewer of them, since what is lifted stays longer. Most start upwind
  // of the view and come in with the air; each has a few starts to choose from and takes the way that leads where it is
  // emptiest, so the gusts leave few holes and no herds
  const CX=9,CY=5,full=new Uint8Array(LOOP/10*CX*CY),walk=(s,put)=>{for(let a=wrap(-s.born,10);a<min(s.life,s.land);a+=10){const x=floor(s.way[a*5]/72),y=floor(s.way[a*5+1]/68);if(x>=0&&x<CX&&y>=0&&y<CY)put((wrap(s.born+a,LOOP)/10*CY+y)*CX+x);}};
  for(const s of falls)walk(s,o=>full[o]++);
  for(let b=0;b<2;b++){const q=dice(seed*7,400+b);for(let i=0;i<18;i++){
    const g={L:q.in(4.8,8),cup:q.in(.3,.6),twist:q.in(-.3,.3),w:q.in(.075,.15)*(q()<.5?-1:1),at:q()*TAU,pitch:q()*TAU,flip:q.in(.1,.24)*(q()<.5?-1:1),yaw:q()*TAU,spin:q.in(-.06,.06)},plane=g.L>5.9?1:2;let best=null,least=1e9;
    for(let k=0;k<5;k++){
      const z=dice(seed*7,6000+(b*18+i)*7+k),span=LOOP/(z()<.6?1:2),air=span*z.in(.8,.87),way=drop(gusts,weigh({...g,air,hold:span-air,x:z.in(-520,260),drift:z.in(.05,.3),r:z.in(7,16),bank:z.in(-.5,.5),born:floor(z()*LOOP),wind:plane===1?1:.7,lie:z.in(-2,2)+(plane===1?341:333)},z),plane);
      let sum=0;walk(way,o=>sum-=1/(1+full[o])**2);if(sum<least){least=sum;best=way;}
    }
    walk(best,o=>full[o]++);falls.push(best);
  }}
  const flowers=Array.from({length:10},(_,i)=>{const q=dice(seed*31,i+1),span=LOOP/2,t0=(i*3%10+q.in(-.3,.3)+.5)/10;return [0,1].map(j=>{const p=dice(seed*31,50+i*3+j),g={L:p.in(11.5,15),cup:p.in(.1,.5),odd:Array.from({length:5},()=>p.in(-.13,.13)),air:span*p.in(.66,.74),
    x:-60+(((i+j*.5+.2)*.618)%1)*690,lean:p.in(.5,.95),spin:p.in(.09,.16)*(p()<.5?-1:1),nod:p.in(.05,.075),at:p()*TAU,yaw:p()*TAU,over:p()<.32,lie:p.in(334,341),born:round(wrap((j-t0)*span,LOOP))};
    g.hold=span-g.air;g.slow=1.6*g.L;g.sail=p.in(.42,.56);g.loft=p.in(.3,.45);return tumble(gusts,g);});}).flat();
  const rows=[334,341,350].map((y,r)=>{
    const f={w:W,h:40,color:new Uint32Array(W*40)},q=dice(seed*7,300+r),n=[96,104,100][r];
    for(let i=0;i<n;i++){const x=(i+q.in(-.4,1.4))/n*(W+20)-10,heap=2.2*sin(x*.026+r*1.7+seed)+1.6*sin(x*.061+seed*2);petal(f,x,y-320-heap+q.in(-2.4,2.6),{L:q.in(4.6,7.6),cup:q.in(.2,.5),twist:q.in(-.2,.2)},...lie(q,1),r?1:2);}
    for(let i=0;i<2;i++)if(r)blossom(f,q.in(30,W-30),y-321,{L:q.in(9.5,12),cup:q.in(.1,.4),odd:[0,.08,-.06,.1,-.1]},q.in(-.2,.2),1.05,q()*TAU,1);
    return f.color;
  });
  return {falls,flowers,rows};
});

export function render(n,seed=12){
  const f={w:W,h:H,color:new Uint32Array(W*H),light:new Uint32Array(W*H)},t=wrap(floor(n),LOOP),P=plan(seed);
  const shine=(x,y,r,power)=>{
    for(let j=max(0,floor(y-r));j<=min(H-1,ceil(y+r));j++)for(let i=max(0,floor(x-r));i<=min(W-1,ceil(x+r));i++){const q=(i+.5-x)**2+(j+.5-y)**2;if(q<r*r){const k=(1-sqrt(q)/r)**2*power,o=j*W+i,l=f.light[o];f.light[o]=max(l&255,round(46*k))|max(l>>8&255,round(12*k))<<8|max(l>>16,round(20*k))<<16;}}
  };
  // some are in the air for longer than a loop, so one of them can be seen at two ages
  const each=(s,put)=>{for(let a=wrap(t-s.born,LOOP);a<s.life;a+=LOOP)put(s.g,s.way.subarray(a*5,a*5+5),a>=s.land,s.plane);};
  const fall=(g,[x,y,bank,pitch,yaw],down,plane)=>{const lit=petal(f,x,y,g,bank,pitch,yaw,plane,down?g.lie+4:H);if(lit>.4&&!down)shine(x,y,plane===1?13:9,.55*lit);};
  const flower=(g,[x,y,bank,lean,spin],down)=>blossom(f,x,y,g,bank,lean,spin,down?1:0,down?g.lie+7:H);
  const bed=r=>{const row=P.rows[r],from=320*W;for(let o=0;o<row.length;o++){const c=row[o];if(c)c>>>24===255?f.color[from+o]=c:over(f.color,from+o,(c|0xff000000)>>>0,(c>>>24)/255);}};
  for(const s of P.falls)if(s.plane===2)each(s,fall);
  bed(0);
  for(const s of P.falls)if(s.plane===1)each(s,fall);
  bed(1);
  for(const s of P.flowers)each(s,flower);
  bed(2);
  return f;
}
