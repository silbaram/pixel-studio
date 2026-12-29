// A second drawing of weather/snow, twice as fine, from its own code: nothing is scaled up from the old frames.
// Kept from the original: snow at three depths - far specks, drifting flakes, a few big near crystals - in a mild breeze; they
// settle on a sparkling drift and melt away; the cold blues, the slow pace; three hundred and sixty frames that join.
// New: a near crystal is a real six-armed plate, cut in four ways, that is turned in space. It swings as thin plates do: tilted,
// it slides off to that side and drops quicker; flat, it hangs; now and then it goes over, thins to a line and flashes. The
// breeze is a slow swell that comes through from the left; every flake meets it in its own place and yields to it by its
// weight. What lands lies down on the slope, raises the drift a little, melts from the tips of its arms and is gone in it.
import {clamp,dice,grain,keep,mix,smooth} from '../remake-1/relief-forge.js';
import {over,ramp} from '../remake-2/quiet-ink.js';

const W=640,H=360,LOOP=360,{sin,cos,floor,ceil,round,min,max,abs,sqrt,exp,PI}=Math,TAU=PI*2;
const wrap=(v,m)=>((v%m)+m)%m;
const SNOW=ramp('#24304f #3a4a72 #4c5f8b #5f74a3 #7990bd #93abd6 #b1c6e8 #cfe0fa #e7f0fd #ffffff');

// ---- the drift: its resting line, and a nearer fold of it in front
const bank=x=>332+3.4*sin(x*.0225+1.3)+2.3*sin(x*.06+.4)+1.1*sin(x*.155+2),fold=x=>347+3.6*sin(x*.0172+4)+1.7*sin(x*.047+1);

// ---- the breeze: a little always, and two slow swells in a loop, with wide soft eddies in it
const AIR=[0,0],breeze=(B,x,y,t,far)=>{
  let u=.32,v=0;
  for(const g of B.swells){
    const s=wrap(t-g.at-(x-320)/(g.pace*(far?.6:1))-.16*(y-170)-11*sin(y*.014+x*.006+g.a)-7*sin(x*.017-y*.01+g.b)+180,LOOP)-180;if(s<-75||s>105)continue;
    const e=smooth(-75,5,s)*smooth(105,8,s);u+=g.push*e;v-=g.lift*e*smooth(10,-60,s-20)*smooth(338,250,y);
  }
  for(const w of B.eddies){const c=cos(w.x*x+w.y*y+TAU*w.m*t/LOOP+w.p)*w.v;u+=w.y*w.n*c;v-=w.x*w.n*c;}
  AIR[0]=u;AIR[1]=v;return AIR;
};

// ---- the crystals: strokes in a circle of one. Each: from, to, how far out it ends, whether it is an arm or a twig
const cut=(twigs,plate,tip)=>{
  const out=[];
  for(let k=0;k<6;k++){
    const a=k*PI/3,at=(r,b,l)=>[r*cos(a)+l*cos(a+b),r*sin(a)+l*sin(a+b)];out.push([...at(plate*.8,0,0),...at(1,0,0),1,1,k]);
    for(const [r,l] of twigs)for(const b of [-PI/3,PI/3])out.push([...at(r,0,0),...at(r,b,l),r,0,k]);
    if(tip)for(const b of [-1.9,1.9])out.push([...at(1,0,0),...at(1,b,tip),1,0,k]);
  }
  return {strokes:out,plate};
};
const CUTS=[cut([[.34,.2],[.54,.32],[.76,.2]],.14,0),cut([[.7,.26]],.4,.16),cut([[.84,.2]],.62,0),cut([[.3,.26],[.48,.3],[.66,.26],[.84,.15]],.1,0)];
const turned=(bank,pitch,yaw)=>{const cb=cos(bank),sb=sin(bank),cp=cos(pitch),sp=sin(pitch),cs=cos(yaw),ss=sin(yaw);return [cb*cs-sb*cp*ss,-cb*ss-sb*cp*cs,sb*sp,sb*cs+cb*cp*ss,-sb*ss+cb*cp*cs,-cb*sp,sp*ss,sp*cs,cp];};

// ---- the way of a near crystal: x y bank pitch yaw, a frame each
const glide=(B,g)=>{
  const way=[];let x=g.x,y=-18,ux=.32,uy=0,pitch=g.pitch,turn=g.flip,yaw=g.yaw,bk=g.bank,land=-1,aim=0;
  for(let a=0;a<700;a++){
    way.push(x,y,bk,pitch,yaw);if(land>=0&&a-land>=g.rest||x>W+30)break;
    if(land>=0){x+=ux;ux*=.7;turn+=.09*(aim-pitch)-.5*turn;pitch+=turn;bk+=.2*(g.lean-bk);continue;}
    const [wu,wv]=breeze(B,x,y,g.born+a,false),floor_=bank(x)+g.deep-2,near=smooth(46,0,floor_-y),s=sin(pitch),c=cos(pitch);
    // the tilt decides where it slides and how fast it drops; the swing is slow at its turns and now and then goes over
    ux+=(wu*g.sail-ux)/g.slow;uy+=(wv*g.sail-uy)/g.slow;const vx=ux+g.slide*s*c*cos(bk)*(1-near*.6),vy=g.fall*(.72+.62*s*s)+uy;x+=vx;y+=vy;
    if(near<.02)aim=null;else if(aim===null)aim=round((pitch+turn*12)/PI)*PI+(g.flip<0?-1.15:1.15);
    const free=g.flip*(.45+.9*s*s)+.012*sin(g.beat*a+g.yaw)+(g.flip<0?-1:1)*.01*abs(wu-.32),k=aim===null?0:near;
    turn+=(1-k)*.1*(free-turn)+k*(.03*((aim??0)-pitch)-.32*turn);pitch+=turn;yaw+=g.spin*(1-near*.7);bk+=.05*(g.bank*sin(g.beat*.7*a)+.07*ux-bk);
    if(y>=floor_){y=floor_;land=a+1;g.lean=clamp((bank(x+6)-bank(x-6))/12,-.5,.5);ux=vx*.5;if(aim===null)aim=pitch;}
  }
  return {g,born:g.born,land:land<0?1e4:land,life:way.length/5,way:Float32Array.from(way)};
};
// ---- of a flake: x y, every second frame, or of a speck every fourth; it sways as it comes
const sink=(B,g,far)=>{
  const way=[],step=far?4:2;let x=g.x,y=-8,ux=.32,uy=0,land=-1;
  for(let a=0;a<700;a+=step){
    const on=land<0?smooth(0,24,a)*smooth(0,30,bank(x)+g.deep-y):0;way.push(x+g.sway*sin(g.beat*a+g.at)*(land<0?on:0),y);
    if(land>=0||x>W+24||far&&y>=g.end)break;
    const [wu,wv]=breeze(B,x,y,g.born+a,far),k=1-exp(-step/g.slow);ux+=(wu*g.sail-ux)*k;uy+=(wv*g.sail-uy)*k;x+=ux*step;y+=(g.fall+uy)*step;
    if(!far&&y>=bank(x)+g.deep-1){y=bank(x)+g.deep-1;land=a+step;}
  }
  const air=(way.length/2-1)*step;return {g,step,born:g.born,land:land<0?1e4:land,life:land<0?air:land+g.rest,way:Float32Array.from(way)};
};

const plan=keep(seed=>{
  const q=dice(seed*13,7),B={swells:[0,1].map(b=>({at:(b?262:88)+q.in(-9,9),pace:q.in(6.4,7.8),push:b?q.in(1.35,1.7):q.in(1.8,2.2),lift:q.in(.7,1),a:q()*TAU,b:q()*TAU})),
    eddies:[[340,.42,1],[230,.36,-2],[150,.3,2]].map(([l,v,m])=>{const w=q.in(.4,1.2)*(q()<.5?-1:1),k=TAU/(l*q.in(.85,1.15));return {x:cos(w)*k,y:sin(w)*k,n:1/k,v,m,p:q()*TAU};})};
  // starts are spread evenly over the time and over a width that reaches upwind, so the breeze always brings some in
  const spread=(n,salt,make)=>{const o=dice(seed*13+salt,1),t0=o(),x0=o();return Array.from({length:n},(_,i)=>{const z=dice(seed*13+salt,10+i);return make(z,floor((t0+i*.7548777)%1*LOOP),-330+(x0+i*.5698403)%1*980);});};
  const far=spread(560,1,(z,born,x)=>sink(B,{born,x,deep:0,fall:z.in(.95,1.7),end:z.in(150,326),sway:z.in(1,4),beat:z.in(.03,.06),at:z()*TAU,sail:z.in(.4,.62),slow:z.in(7,12),kind:z()},true));
  const mid=spread(760,2,(z,born,x)=>{const big=z()<.3;return sink(B,{born,x,deep:z()<.55?0:z.in(3,22),big,fall:big?z.in(2.5,3.4):z.in(1.9,3),sway:z.in(3,9),beat:z.in(.05,.11),at:z()*TAU,sail:big?z.in(.6,.9):z.in(.75,1.15),slow:big?z.in(13,20):z.in(8,14),kind:floor(z()*4),flip:z.in(.05,.14)*(z()<.5?-1:1),yaw:z()*TAU,rest:z.in(60,130)},false);});
  const near=spread(92,3,(z,born,x)=>{const L=z.in(7.5,13.5);return glide(B,{born,x,L,deep:z()<.5?0:z.in(4,20),fall:z.in(2.1,2.7)+L*.035,slide:z.in(1.2,2.4)*(z()<.5?-1:1),flip:z.in(.035,.085)*(z()<.5?-1:1),beat:z.in(.04,.07),pitch:z()*TAU,yaw:z()*TAU,spin:z.in(-.03,.03),bank:z.in(-.5,.5),sail:z.in(.62,.95),slow:9+L*z.in(.7,1.1),cut:CUTS[floor(z()*4)],rest:z.in(80,130)});});
  const glints=Array.from({length:30},()=>({x:q.in(4,W-4),d:q()<.6?q.in(0,3):q.in(8,22),c:1+floor(q()*3),p:q()*TAU}));
  return {far,mid,near,glints};
});

export function render(n,seed=6){
  const f={w:W,h:H,color:new Uint32Array(W*H),light:new Uint32Array(W*H)},t=wrap(floor(n),LOOP),P=plan(seed);
  const dot=(x,y,c,a=1)=>{if(x>=0&&y>=0&&x<W&&y<H&&a>.03)over(f.color,y*W+x,SNOW[c],a);};
  const shine=(x,y,r,power)=>{
    for(let j=max(0,floor(y-r));j<=min(H-1,ceil(y+r));j++)for(let i=max(0,floor(x-r));i<=min(W-1,ceil(x+r));i++){const q=(i+.5-x)**2+(j+.5-y)**2;if(q<r*r){const k=(1-sqrt(q)/r)**2*power,o=j*W+i,l=f.light[o];f.light[o]=max(l&255,round(18*k))|max(l>>8&255,round(23*k))<<8|max(l>>16,round(34*k))<<16;}}
  };
  const each=(list,put)=>{for(const s of list)for(let a=wrap(t-s.born,LOOP);a<s.life;a+=LOOP)put(s,a);};
  const where=(s,a)=>{const q=min(a/s.step,s.way.length/2-1),i=min(floor(q),s.way.length/2-2),k=q-i,o=i*2;return i<0?[s.way[0],s.way[1]]:[mix(s.way[o],s.way[o+2],k),mix(s.way[o+1],s.way[o+3],k)];};

  // ---- the drift as it lies now: every flake that came down lifts it a little and settles into it
  const top=new Float32Array(W);for(let x=0;x<W;x++)top[x]=bank(x);
  const heap=(x,rest,life,high,wide)=>{const k=high*smooth(0,9,rest)*smooth(life,life*.3,rest);for(let i=max(0,ceil(x-wide));i<=min(W-1,x+wide);i++)top[i]-=k*(1-((i-x)/wide)**2)**2;};
  each(P.mid,(s,a)=>{if(a>=s.land&&s.g.deep===0)heap(s.way.at(-2),a-s.land,s.g.rest,s.g.big?1.7:1.1,s.g.big?8:6);});
  each(P.near,(s,a)=>{if(a>=s.land&&s.g.deep===0)heap(s.way[a*5],a-s.land,s.g.rest,2.6,s.g.L*1.2);});

  each(P.far,(s,a)=>{const [x,y]=where(s,a),k=min(1,(s.life-a)/26),c=s.g.kind<.5?3:5;dot(floor(x),floor(y),c,k);if(s.g.kind>.3)dot(floor(x)+1,floor(y),c-1,k*.7);if(s.g.kind>.8)dot(floor(x),floor(y)+1,c-1,k*.6);});

  for(let x=0;x<W;x++){
    const h=top[x],slope=(top[min(W-1,x+3)]-top[max(0,x-3)])/6,h2=fold(x),s2=(fold(x+3)-fold(x-3))/6;
    for(let y=ceil(h);y<H;y++){
      // the light comes from the upper left: slopes that fall away to the right lie in a blue shade
      const front=y>=h2,d=front?y-h2:y-h,g=grain(x*.5+(front?90:0),y*1.7)-.5,s=front?s2:slope,q=(front?8.1:8.7)-3.2*max(0,s)+.9*min(0,s)*-1-d*(front?.3:.36)-(front||h2-y>3.4?0:1.1)+1.5*g;
      dot(x,y,clamp(round(d<1?(s>.16?8:9):q),3,8+(d<1?1:0)));
    }
  }
  for(const g of P.glints){const k=(sin(TAU*g.c*t/LOOP+g.p)-.6)/.4;if(k<=0)continue;const x=floor(g.x),y=ceil(top[x]+g.d);dot(x,y,9);if(k>.35)for(const [i,j] of [[1,0],[-1,0],[0,1],[0,-1]])dot(x+i,y+j,9,.75);if(k>.75)for(const [i,j] of [[2,0],[-2,0],[0,-2]])dot(x+i,y+j,8,.6);shine(x+.5,y+.5,8,.8*k);}

  // ---- a flake: a clot of a few cells, a small star or a grain, that turns over too; its lower right lies in shade
  each(P.mid,(s,a)=>{
    const g=s.g,rest=a-s.land;let [x,y]=where(s,a);x=floor(x);
    if(rest>=0){if(x<0||x>=W)return;const m=rest/g.rest,w=round((g.big?2.6:1.6)*(1-m)),Y=floor((g.deep?y:top[x])+m*1.6);for(let i=-w;i<=w;i++)dot(x+i,Y,abs(i)===w&&w?8:9,1-m*.4);if(g.deep)for(let i=-w;i<=w+1;i++)dot(x+i,Y+1,4,.5*(1-m));return;}
    y=floor(y);const open=cos(g.flip*a+g.yaw),flat=abs(open);
    if(!g.big){
      // a clot, cut by its kind; it is wider or narrower as it goes round
      const w=flat>.45?1:0;dot(x+1,y+1,2,.75);dot(x,y,9);dot(x+1,y,w?8:5);dot(x,y+1,w?6:5);if(g.kind>1){dot(x-1,y,w?8:6,w?1:.6);dot(x,y-1,8);dot(x-1,y+1,3,.7);if(g.kind>2&&w)dot(x+1,y-1,7);}else if(g.kind===1)dot(x-1,y+1,w?5:3,.8);
      return;
    }
    const r=g.kind>1?4:3,turn=g.yaw+a*g.flip*.35,lean=.5*sin(g.at+a*.03);
    for(let k=0;k<6;k++){const c=cos(turn+k*PI/3),w=sin(turn+k*PI/3)*open,X1=c*cos(lean)-w*sin(lean),Y1=c*sin(lean)+w*cos(lean);for(let e=1;e<=r;e++){const X=x+round(X1*e),Y=y+round(Y1*e);dot(X+1,Y+1,1,.32);dot(X,Y,e===r?9:Y1<0?8:6);}}
    dot(x,y,9);
  });

  // ---- a near crystal, stroke by stroke, over the shade of its own thickness
  const crystal=(x,y,g,bk,pitch,yaw,melt)=>{
    const L=g.L*(1-.8*smooth(.9,1,melt)),m=turned(bk,pitch,yaw),C=g.cut,X=round(x),Y=round(y),face=abs(m[2]*-.3+m[5]*-.46+m[8]*.836),flash=smooth(.955,.998,face)*(1-melt),out=1.05-melt*1.05,flip=m[8]<0?-1:1;
    const line=(u0,v0,u1,v1,put)=>{const x0=round(L*(m[0]*u0+m[1]*v0)),y0=round(L*(m[3]*u0+m[4]*v0)),x1=round(L*(m[0]*u1+m[1]*v1)),y1=round(L*(m[3]*u1+m[4]*v1)),c=max(abs(x1-x0),abs(y1-y0),1);for(let i=0;i<=c;i++)put(X+round(x0+(x1-x0)*i/c),Y+round(y0+(y1-y0)*i/c),i/c);};
    const strokes=C.strokes.filter(s=>s[5]||s[4]<=out).map(s=>{const k=s[5]?min(1,max(.12,out)):min(1,(out-s[4])*5+.2),u=mix(s[0]*(s[5]?min(1,out):1),s[2],s[5]?0:k),v=mix(s[1]*(s[5]?min(1,out):1),s[3],s[5]?0:k);return s[5]?[s[0]*min(1,out),s[1]*min(1,out),s[2]*k,s[3]*k,s]:[s[0],s[1],u,v,s];});
    for(const [a,b,c,d] of strokes)line(a,b,c,d,(i,j)=>dot(i+1,j+1,1,.42*(1-melt)));
    // the plate in the middle: six facets, each with a light of its own
    const p=C.plate*min(1,out*1.4)*L,det=m[0]*m[4]-m[1]*m[3];
    if(p>1.6&&abs(det)>.12){const R=ceil(p);for(let j=-R;j<=R;j++)for(let i=-R;i<=R;i++){const u=(m[4]*i-m[1]*j)/det,v=(m[0]*j-m[3]*i)/det,w=wrap(Math.atan2(v,u),TAU),k=floor(w/(PI/3)),r=sqrt(u*u+v*v)*cos(w-(k+.5)*PI/3)/.866;if(r>p)continue;const dx=cos((k+.5)*PI/3),dy=sin((k+.5)*PI/3),tilt=(m[0]*dx+m[1]*dy)*-.5+(m[3]*dx+m[4]*dy)*-.8;dot(X+i,Y+j,clamp(round((r>p-1.1?8:5.6+1.7*tilt)+flash*2),3,9),r>p-1.1?1:.82);}}
    for(const [a,b,c,d,s] of strokes){
      const dx=m[0]*(s[2]-s[0])+m[1]*(s[3]-s[1]),dy=m[3]*(s[2]-s[0])+m[4]*(s[3]-s[1]),dz=(m[6]*s[2]+m[7]*s[3]),l=sqrt(dx*dx+dy*dy)||1,lit=(s[5]?7.3:6)+.9*dz*flip-(dx*.35+dy*.7)/l*.9+flash*2-melt;
      line(a,b,c,d,(i,j,k)=>dot(i,j,clamp(round(lit+(s[5]&&k>.86?1:0)),3,9)));
    }
    dot(X,Y,9);if(flash>.05)shine(x,y,L*1.7+4,.9*flash);else shine(x,y,L*1.5+3,.42*(1-melt));
    if(flash>.55)for(let e=1;e<=L*.5+1;e++){dot(X+e,Y,9,1-e/(L*.5+2));dot(X-e,Y,9,1-e/(L*.5+2));dot(X,Y-e,9,1-e/(L*.5+2));dot(X,Y+e,9,1-e/(L*.5+2));}
  };
  each(P.near,(s,a)=>{
    const [x,y,bk,pitch,yaw]=s.way.subarray(a*5,a*5+5),rest=a-s.land;if(x<-20||x>W+20||y<-20)return;
    if(rest<0)return crystal(x,y,s.g,bk,pitch,yaw,0);
    const m=rest/s.g.rest,melt=smooth(.3,.96,m),i=clamp(round(x),0,W-1);crystal(x,(s.g.deep?y+2:top[i])-1.5+melt*2.5,s.g,bk,pitch,yaw,melt);
  });
  return f;
}
