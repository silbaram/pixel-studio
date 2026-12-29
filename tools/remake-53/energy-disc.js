// A second drawing of projectiles/energy-disc, twice as fine, from its own code: nothing is scaled up from the old frames.
// Kept from the original: a saw of blue energy flying to the right, eight hooked teeth white on their leading edges, a white hub
// in a dark collar, arms that churn, threads of lightning, sparks flung off the teeth, lines peeling off the rim; the blues, the
// place, the size; fifteen frames, round and round.
// New: it can be seen to turn. It goes on by less than half a tooth from frame to frame, and each tooth drags a smear of itself
// behind it, so the eye reads the way it spins. It is a heavy thing with an axle: it nods a little as it flies. The side that
// runs with the flight and the side that runs against it leave the air differently, a short curl above, a long one below.
// `halves` gives the wake behind and the disc in front; `render` puts the one over the other.
import {clamp,dice,grain,keep,mix,smooth} from '../remake-1/relief-forge.js';
import {over,ramp} from '../remake-2/quiet-ink.js';

const W=240,H=104,LOOP=15,CX=184,CY=52,R=18,TEETH=8,{sin,cos,floor,ceil,round,min,max,abs,hypot,sqrt,exp,atan2,PI}=Math,TAU=PI*2;
const VOLT=ramp('#0a0f2e #172a78 #2550d0 #3f8cff #7cc8ff #c8f0ff #ffffff'),volt=v=>VOLT[clamp(round(v),0,6)];
// the light it gives, taken from its own ink; little red in it, so it does not bleach a pale ground
const LAMP=[(VOLT[3]&255)*.26,(VOLT[3]>>>8&255)*.5,(VOLT[3]>>>16&255)*.5];
const wrap=(v,m)=>((v%m)+m)%m;

const plan=keep(seed=>{
  const q=dice(seed,317);
  return {
    lines:Array.from({length:9},(_,i)=>({at:(i+q())/9*LOOP,life:q.in(3.6,6.6),v:q.in(12,17),long:q.in(16,34),side:i&1?1:-1,off:q.in(1,7)})),
    sparks:Array.from({length:24},(_,i)=>({at:(i+q())/24*LOOP,life:q.in(3.6,9.4),a:floor(q()*TEETH)/TEETH*TAU,v:q.in(8,15),fat:q()<.35})),
    arcs:Array.from({length:LOOP},()=>[0,1,2].map(()=>({a:q()*TAU,j:[0,0,0,0,0].map(()=>q.in(-.34,.34))}))),
    u:q()*256,
  };
});

export function halves(n,seed=5){
  const t=wrap(floor(n),LOOP),make=()=>({w:W,h:H,color:new Uint32Array(W*H),light:new Uint32Array(W*H)}),back=make(),front=make();
  const put=(f,x,y,c,k=1)=>{x=floor(x);y=floor(y);const e=min(x,W-1-x,y,H-1-y);if(e<2)return;k=min(1,k)*(e<12?smooth(1,12,e):1);if(k>.03)over(f.color,y*W+x,c,k);};
  const glow=new Float32Array(W*H),shine=(x,y,r,power,wide=1)=>{
    for(let j=max(1,floor(y-r));j<=min(H-2,ceil(y+r));j++)for(let i=max(1,floor(x-r*wide));i<=min(W-2,ceil(x+r*wide));i++){const q=((i+.5-x)/wide)**2+(j+.5-y)**2;if(q<r*r){const v=power*(1-sqrt(q)/r)**1.7,o=j*W+i;if(v>glow[o])glow[o]=v;}}
  };
  const trail=(f,x,y,X,Y,k,ink)=>{const L=max(1,ceil(max(abs(X-x),abs(Y-y))));for(let i=0;i<=L;i++)put(f,mix(x,X,i/L),mix(y,Y,i/L),ink(i/L),k*(1-i/L*.6));};
  const P=plan(seed),turn=t/LOOP*TAU*.75,seg=TAU/TEETH,nod=sin(t/LOOP*TAU),sx=1-.05*nod,sy=1+.03*nod,lean=.1*cos(t/LOOP*TAU),cy=CY+round(.9*nod);

  // the air it cuts: two curls that peel off the rim and are left behind, and the lines between them
  for(const s of [-1,1]){
    const L=s<0?92:158;
    for(let i=0;i<L;i++){
      const u=i/L,x=CX-4-i,y=cy+s*(R+4-7*exp(-i/9)+i*.035)+s*(.3+2.2*u)*sin(i*(s<0?.17:.11)-t/LOOP*TAU*(s<0?2:3)),run=wrap(i-t*(s<0?12:16),s<0?60:80),gap=run>(s<0?18:34)&&run<(s<0?33:46)||run>(s<0?52:58);
      if(gap&&u>.12)continue;
      const w=u<.3?2:u<.65?1:0;for(let j=-w;j<=w;j++)put(back,x,y+j*.8,volt((s<0?4.4:5)-u*3-abs(j)*.8),(1-u)*.95*(abs(j)>1?.6:1));
    }
  }
  for(let i=0;i<58;i++)for(let j=-9;j<=9;j++){const u=i/58,w=8.5*(1-u)**.6,d=abs(j)/w;if(d<1&&grain(i*2+t*(256/LOOP)*2,j*14+P.u)>.3+u*.5)put(back,CX-R-i+6,cy+j,volt(3.4-u*1.6-d),.5*(1-u)*(1-d*.6));}
  for(const p of P.lines){
    const g=wrap(t-p.at,LOOP);if(g>=p.life)continue;
    const u=g/p.life,x=CX-4-g*p.v,y=cy+p.side*(R+p.off),L=p.long*(.5+u);
    for(let i=0;i<L;i++)put(back,x-i,y,volt((u<.35?5:u<.7?4:3)-i/L*1.6),(1-u*.5)*(1-(i/L)**2));
  }
  // sparks off the tips: thrown the way the rim runs, then left standing in the air while the disc goes on
  for(const p of P.sparks){
    const g=wrap(t-p.at,LOOP);if(g>=p.life)continue;
    const a=p.a+(p.at/LOOP)*TAU*.75-.06,at=v=>{const s=(1-exp(-v*.13))/.13;return [CX+cos(a)*(R+8)-sin(a)*p.v*s-9.6*(v-s*.5),cy+sin(a)*(R+8)+cos(a)*p.v*s+.05*v*v];},[x,y]=at(g),[X,Y]=at(max(0,g-.7)),u=g/p.life;
    trail(front,x,y,X,Y,min(1,(1-u)*2),v=>volt(6.4-u*2.6-v*2.4));if(p.fat&&u<.6)put(front,x,y+1,volt(5-u*2));
    if(u<.5)shine(x,y,6,.3*(1-u));
  }

  // the disc
  const reach=R+12;
  for(let j=-reach;j<=reach;j++)for(let i=-reach;i<=reach;i++){
    const X=i/sx-j*lean*.4,Y=j/sy,r=hypot(X,Y),th=atan2(Y,X),x=CX+i,y=cy+j;
    if(r>R+10)continue;
    if(r>R){
      const ph=wrap((th-turn)/seg,1),h=8.8*ph**1.45,out=r-R,back_=1-ph,smear=8.8*(1-.62*back_);
      if(out<h){const edge=h-out;put(front,x,y,ph>.86?VOLT[6]:edge<1.1?VOLT[5]:ph>.62?VOLT[4]:out<1.4?VOLT[2]:VOLT[3]);}
      else if(ph>.93&&out<9.6)put(front,x,y,VOLT[1],.8);
      else if(out<smear)put(front,x,y,volt(3.6-back_*2.4),.66*(1-back_*.8));
      else if(out<h+1.2&&out<2.6)put(front,x,y,VOLT[1],.85);
      continue;
    }
    // the plate: rim, groove, four arms that bend back from the turn, collar, hub with its light on one side
    const arm=wrap((th-turn+r*.11)/(TAU/4),1),lit=(-X*.5-Y*.85)/R;let c;
    if(r>R-1.4)c=6;else if(r>R-2.8)c=4.6+lit;else if(r>R-4)c=1;
    else if(r<3)c=6;else if(r<4.4)c=5;else if(r<6.2)c=wrap((th-turn)/(TAU/4)+.5,1)<.24?4:.9;
    else{const e=.62-(r-6)*.012;c=arm<.1?5.6:arm<.34?4.4+lit*.8:arm<e?3.2+lit*.7:arm<e+.1?1:2+lit*.5;}
    put(front,x,y,volt(c));
  }
  // threads of lightning from hub to rim, one of them new in every frame
  for(let k=0;k<3;k++){
    const p=P.arcs[wrap(t-k,LOOP)][0],q2=P.arcs[t][k];let X,Y;
    for(let i=0;i<=4;i++){const r=5+(R-5)*i/4,a=p.a+turn*(k?.2:0)+i*.3+p.j[i]+q2.j[i]*.4,x=CX+cos(a)*r,y=cy+sin(a)*r;if(i)trail(front,x,y,X,Y,1-k*.28,()=>k?VOLT[5]:VOLT[6]);X=x;Y=y;}
    if(!k)shine(X,Y,9,.5);
  }
  shine(CX,cy,58,.42);shine(CX,cy,16,.5);shine(CX+cos(turn)*R,cy+sin(turn)*R,11,.45);
  for(let o=0;o<glow.length;o++){let v=glow[o];if(v<=.01)continue;const x=o%W,y=o/W|0;v=min(1,v)*smooth(0,14,min(x,W-1-x,y,H-1-y));if(v>.01)front.light[o]=round(LAMP[0]*v)|round(LAMP[1]*v)<<8|round(LAMP[2]*v)<<16;}
  return {back,front};
}

export function render(n,seed=5){
  const {back,front}=halves(n,seed),o=back.color;
  for(let i=0;i<o.length;i++){const v=front.color[i];if(v)over(o,i,(v|0xff000000)>>>0,(v>>>24)/255);}
  return {w:W,h:H,color:o,light:front.light};
}
