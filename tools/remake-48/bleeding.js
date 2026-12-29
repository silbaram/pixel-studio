// A second drawing of status/bleeding, twice as fine, from its own code: nothing is scaled up from the old frames.
// Kept from the original: three wounds, on the hand, the thigh and the hip of someone (who is not drawn), that let go of
// three, two and two drops in seventy-two frames; two heartbeats, each with a red flash and a small spurt from the hand; a
// dark glossy pool that ripples; the reds, the places, the sizes.
// New: one drop is followed all the way. The heartbeat pushes a swelling out of the wound, it runs down in its own track,
// sticking and slipping, hangs at the lower edge, sags as it grows heavy, tears off and falls fast. It is thin and heavy: it
// opens the pool, throws up a crown, and its rings run out over the surface, cross each other, turn back at the rim and carry
// the shine of the pool with them.
// `halves` gives what is behind the body and what is in front of it apart; `render` puts the one over the other.
import {clamp,dice,grain,keep,mix,smooth} from '../remake-1/relief-forge.js';
import {over,ramp} from '../remake-2/quiet-ink.js';

const W=120,H=112,LOOP=72,BEAT=36,CX=60,FEET=92,TALL=76,TOP=16,PX=2,PY=94,RX=24,RY=7.4,{sin,cos,floor,ceil,round,min,max,abs,hypot,sqrt,exp,PI}=Math,TAU=PI*2;
const BLOOD=ramp('#350711 #5e0c1b #931327 #c71e33 #f2384a #ff8a7a'),blood=v=>BLOOD[clamp(round(v),0,5)];
// the light it gives, taken from its own ink; little green in it, so it does not bleach a pale ground
const LAMP=[(BLOOD[4]&255)*.3,(BLOOD[4]>>>8&255)*.28,(BLOOD[4]>>>16&255)*.2];
const wrap=(v,m)=>((v%m)+m)%m;
// the outline of the one who bleeds: first and last cell of every second row, from the head down
const BODY='lnkojpjpjqjqjphrgsgtgtgsfrfrfreqeqeqfrfrfsgshththtisititjtititisisisishuhviu',L=j=>2*(BODY.charCodeAt(j*2)-97)-24,E=j=>2*(BODY.charCodeAt(j*2+1)-97)-23;
const within=(x,y)=>{const j=y>>1;return y>=0&&j<38&&x>=L(j)&&x<=E(j);};
// a wound: where it is, the way its blood runs (down to where it hangs), which way it opens, and for each of its drops when it
// sets out after a heartbeat, how long it runs and how long it hangs; no two of them reach the pool together
const WOUNDS=[
  {x:-9,y:43,way:[[-9,43],[-10,48],[-8,53],[-9,58]],side:-1,go:[[1,12,10],[19,13,11],[37,14,12]]},
  {x:3,y:41,way:[[3,41],[4,47],[3,53],[4,58]],side:1,go:[[2,18,14],[38,19,13]]},
  {x:12,y:46,way:[[12,46],[13,51],[12,56],[13,61]],side:1,go:[[8,24,20],[44,24,20]]},
];
const G=1.25;

const plan=keep(seed=>{
  const q=dice(seed,131),drops=[];
  for(const w of WOUNDS)w.go.forEach(([go,run,wait],k)=>{
    const [ex,ey]=w.way[3],r=[2.7,2.05,2.5][k]+q.in(-.15,.2),at=go+q.in(-.8,.8),x=ex+q.in(-.4,.4),ground=PY-TOP+q.in(-2.4,2.6),fall=sqrt(2*(ground-ey-r*2.6)/G),slide=run*q.in(.95,1.05),hang=wait*q.in(.95,1.05);
    drops.push({w,at,r,x,ey,ground,slide,hang,fall,ph:q()*TAU,hit:at+slide+hang+fall,bits:Array.from({length:7},(_,i)=>{const s=(i&1?1:-1)*q.in(.35,1.5);return {vx:s,vy:q.in(1.6,3.2)*(1.25-abs(s)*.3),big:i<2};})});
  });
  return {
    u:q()*256,drops,
    spurts:[0,1].flatMap(k=>Array.from({length:8},(_,i)=>({at:k*BEAT+i*.42,vx:-q.in(.7,2.5),vy:-q.in(1.1,3.3),big:i%3===0,ground:PY-TOP+q.in(-3,5)}))),
  };
});

export function halves(n,seed=5){
  const t=wrap(floor(n),LOOP),P=plan(seed),a=t%BEAT,turn=t/LOOP*TAU,pulse=a<1?1:exp(-(a-1)*.42),second=.4*(a<7?0:exp(-(a-7)*.4));
  const make=()=>({w:W,h:H,color:new Uint32Array(W*H),light:new Uint32Array(W*H)}),back=make(),front=make(),glow=new Float32Array(W*H);
  const put=(f,x,y,c,k=1)=>{x=floor(x);y=floor(y);if(x>1&&y>1&&x<W-2&&y<H-2&&k>.03)over(f.color,y*W+x,c,min(1,k));};
  const shine=(x,y,r,power,wide=1)=>{
    for(let j=max(1,floor(y-r));j<=min(H-2,ceil(y+r));j++)for(let i=max(1,floor(x-r*wide));i<=min(W-2,ceil(x+r*wide));i++){const q=((i+.5-x)/wide)**2+(j+.5-y)**2;if(q<r*r){const k=1-sqrt(q)/r,o=j*W+i;glow[o]=max(glow[o],k*k*power);}}
  };
  // a drop: round below, drawn out to a point above by `neck`; a hard small shine, a dark lower edge, light coming through
  const drop=(f,x,y,r,neck)=>{
    if(r<1){put(f,x,y,BLOOD[4]);return;}
    const up=r*(1+neck);
    for(let j=floor(y-up-1);j<=y+r+1;j++)for(let i=floor(x-r-1);i<=x+r+1;i++){
      const dy=j+.5-y,h=dy>0?sqrt(max(0,1-(dy/r)**2)):neck>.15?max(0,1+dy/up)**(1+.55*neck)*(1+.35*neck*(dy>-r?1:0)):sqrt(max(0,1-(dy/up)**2)),v=(i+.5-x)/r;if(h<=0||abs(v)>min(1,h))continue;
      const e=min(1,h)-abs(v),lit=-.55*v-.6*dy/r;put(f,i,j,e<.75/r&&r>1.6?blood(lit>.3?3:v>0||dy>0?1:2):abs(v+.3)<.62/r&&abs(dy+.25*r)<.9?BLOOD[5]:blood(3.2+1.1*lit+(dy>r*.25&&v<.3?.9:0)));
    }
  };

  // ---- the pool. Its surface is a sum of rings: each runs out from where a drop fell in and comes back from the rim, weaker
  const waves=[];
  for(const d of P.drops){const s=wrap(t-d.hit,LOOP);if(s<34)waves.push([d.x-PX,(d.ground+TOP-PY)*RX/RY,s,d.r/2.6]);}
  const height=(x,y)=>{
    let h=0;
    for(const [wx,wy,s,k] of waves){
      const d=hypot(x-wx,(y-wy)*.9),wide=2.2+1.7*abs(y-wy)/(d+1);
      // two crests, the second lower and later; what comes back from the rim is lower still
      for(const [front,m] of [[s*1.7,1],[(s-6)*1.6,.62],[2*RX*.95-s*1.7,s*1.7>RX*.75?.26:0]]){const e=d-front;if(front>0&&m&&abs(e)<9)h+=m*k*exp(-s*.075)*(exp(-((e/wide)**2))-.7*exp(-(((e+2.1*wide)/wide)**2)));}
      if(d<6&&s<5)h-=k*(1-d/6)*(1-s/5)*1.2;
    }
    return h;
  };
  for(let y=floor(PY-RY-4);y<=PY+RY+4;y++)for(let x=floor(CX+PX-RX-5);x<=CX+PX+RX+5;x++){
    const dx=x+.5-CX-PX,dy=(y+.5-PY)*RX/RY,d=hypot(dx,dy),g=grain(60+P.u+22*dx/(d+1),60+22*dy/(d+1)),rim=RX*(.9+.24*(g-.5)+.015*sin(turn*2+dx*.15));if(d>rim)continue;
    const h=height(dx,dy),slope=.55*(height(dx-1.5,dy-2.4)-height(dx+1.5,dy+2.4)),e=rim-d;
    // the swell of the surface, a sky that lies on it in two long streaks, and the thick edge
    const sky=grain(x*1.6+40+slope*22,y*11+P.u+slope*20+5*sin(turn)),deep=smooth(1,13,e);
    let v=1.7-1.2*deep-1.3*slope+2.1*h;if(e<3)v=dy>0?(e<1.5?1:3+h):(e<1.5?1.6:2.4+h);else if(sky>.83)v+=1.6;
    put(back,x,y,blood(min(4,v)),.97);if(h>.36&&slope<-.17&&e>3)put(back,x,y,BLOOD[5]);
  }
  shine(CX+PX,PY,26,.2+.25*pulse,1.4);

  // ---- the heartbeat goes through the body: a red film, strongest round the wounds and gone at once; hardly on the face
  for(let y=0;y<TALL;y++)for(let x=L(y>>1);x<=E(y>>1);x++){
    let near=99;for(const w of WOUNDS)near=min(near,hypot(x-w.x,(y-w.y)*.8));const edge=!within(x-1,y)||!within(x+1,y)||!within(x,y-1),k=pulse+second;
    const wave=exp(-(((near-a*7)/8)**2))*(a<9?1-a/9:0);put(front,CX+x,TOP+y,BLOOD[edge?3:4],(k*(edge?.4:.2)+wave*.26+.07*smooth(22,4,near))*(y<15?.6:1));
  }

  // ---- the wounds, the wet tracks below them, and the drops on their way
  for(const w of WOUNDS){
    const track=y=>{let i=0;while(i<2&&y>w.way[i+1][1])i++;const [ax,ay]=w.way[i],[bx,by]=w.way[i+1];return mix(ax,bx,smooth(0,1,clamp((y-ay)/(by-ay))));},end=w.way[3][1];
    const mine=P.drops.filter(d=>d.w===w).map(d=>[d,wrap(t-d.at,LOOP)]);
    for(let y=w.y;y<end;y++){
      const x=CX+track(y),u=(y-w.y)/(end-w.y);let wet=0;for(const [d,s] of mine){const p=u*d.slide;if(s>p)wet=max(wet,exp(-(s-p)*.07));}
      const fat=1.25-.45*u+.75*wet*(1-u*.4);for(let i=floor(x-2);i<=x+2;i++){const e=fat-abs(i+.5-x);if(e>0)put(front,i,TOP+y,e<.55?BLOOD[i+.5>x?0:1]:blood(2+1.9*wet),e<.55?.8:.95);}
    }
    // the cut: dark inside, its lower lip wet, a little wider with each beat
    const o=pulse>.3?1:0;for(let i=-2-o;i<=2+o;i++){const y=TOP+w.y-1+round(i*w.side*-.3),x=CX+w.x+i;put(front,x,y-1,BLOOD[1],.7);put(front,x,y,BLOOD[0]);if(abs(i)<2+o)put(front,x,y+1,BLOOD[abs(i)<2?4:3]);if(o&&abs(i)<2)put(front,x,y,BLOOD[3]);}
    put(front,CX+w.x-1,TOP+w.y+(w.side<0?0:1),BLOOD[5]);
    for(const [d,s] of mine){
      if(s<d.slide){
        // it sticks, gathers, and slips on: three steps down the track
        const k=s/d.slide,step=(floor(k*3)+smooth(.35,1,k*3%1))/3,y=mix(w.y+1,end,mix(k,step,.7)),r=d.r*(.5+.35*k)*(k*3%1<.4?1.1:.95);drop(front,CX+track(y),TOP+y,r,.35);
      }else if(s<d.slide+d.hang){
        // it hangs: wider, then lower, then only by a neck
        const k=(s-d.slide)/d.hang,sag=k**2.6,r=d.r*(.8+.25*k),y=end+r*.5+sag*4.2+.35*sin(s*1.5+d.ph)*(1-k);
        for(let j=end-1;j<y;j++){const v=(j-end+1)/max(1,y-end+1),fat=mix(2,.6+.5*(1-k),sin(PI*min(1,v*1.1)*.5+.2)*k);for(let i=ceil(-fat);i<=fat;i++)put(front,CX+d.x+i,TOP+j,BLOOD[i>0?2:3]);}
        drop(front,CX+d.x,TOP+y,r,.3+.9*k);shine(CX+d.x,TOP+y,8,.3);
      }else if(s<d.slide+d.hang+d.fall){
        const b=s-d.slide-d.hang,v=G*b,y=end+d.r*.52+4.2+.5*G*b*b;
        // what the neck was falls after it as two beads
        for(const [late,r] of [[1.5,.9],[2.6,.6]])if(b>late)drop(front,CX+d.x+.4,TOP+end+4+.5*G*(b-late)**2,r,0);
        drop(front,CX+d.x,TOP+min(y,d.ground),d.r*1.05*(1-min(.16,v*.014)),min(1.5,.25+v*.13));
      }
    }
  }

  // ---- into the pool: a crown that stands up and falls back, then a small pillar in the middle with a bead on it
  for(const d of P.drops){
    const s=wrap(t-d.hit,LOOP),x=CX+d.x,y=TOP+d.ground,f=y>FEET-1?front:back;if(s>15)continue;
    if(s<5){const k=(s+.6)/5.6,w=d.r*(1+1.6*k),h=d.r*2.1*sin(PI*k);for(let i=0;i<48;i++){const g=(i/48-.5)*TAU,near=g>0,X=x+cos(g)*w,Y=y+sin(g)*w*.3,m=h*(near?.62:.85)*(.74+.26*sin(g*5+d.ph));for(let j=0;j<=m;j++)put(near?f:back,X+cos(g)*j*.22,Y-j,BLOOD[j>m-1?(cos(g)<-.3?5:4):near?(cos(g)>.4?2:3):1]);}}
    else if(s<13){const k=(s-5)/8,h=d.r*1.9*sin(PI*k)*(1-.2*k);for(let j=0;j<h;j++)for(let i=-1;i<=1;i++)if(abs(i)<1.4-.9*j/h)put(f,x+i,y-j,BLOOD[i<0?4:i?2:3]);if(h>1.5)drop(f,x,y-h-.6-(k>.5?(k-.5)*3:0),1.15,0);}
    for(const b of d.bits){const Y=y-b.vy*s+.5*.62*s*s,X=x+b.vx*(s+1);if(Y>y+1||s<.3)continue;put(front,X,Y,BLOOD[b.big?5:4]);if(b.big){put(front,X+1,Y,BLOOD[3]);put(front,X,Y+1,BLOOD[3]);put(front,X+1,Y+1,BLOOD[1]);}else put(front,X,Y-1,BLOOD[2],.7);}
    shine(x,y,11,.4*exp(-s*.3),1.4);
  }

  // ---- the heartbeat squeezes a little out of the hand: threads of drops that arch over and are soaked up where they fall
  const [hx,hy]=[CX+WOUNDS[0].x-2,TOP+WOUNDS[0].y];
  for(const p of P.spurts){
    const s=wrap(t-p.at,LOOP);if(s>30)continue;const at=s=>[hx+p.vx*(1-exp(-s*.045))/.045,hy+p.vy*s+.5*.62*s*s],down=(-p.vy+sqrt(p.vy**2+2*.62*(TOP+p.ground-hy)))/.62;
    if(s<down){const [x,y]=at(s);for(let i=3;i>0;i--){const [X,Y]=at(max(0,s-i*.4));put(front,X,Y,BLOOD[i>1?2:3],1-i*.18);}put(front,x,y,BLOOD[5]);if(p.big){put(front,x+1,y,BLOOD[4]);put(front,x,y+1,BLOOD[3]);put(front,x+1,y+1,BLOOD[2]);}}
    else{const b=s-down,[x,y]=at(down),k=b/13;if(k>1)continue;const w=(p.big?3.4:2.2)*(1-exp(-b*.7)),al=1-smooth(.45,1,k);for(let i=ceil(-w);i<=w;i++){put(back,x+i,y,BLOOD[abs(i)>w-1?1:k<.3?4:2],al);if(abs(i)<w-1)put(back,x+i,y+1,BLOOD[1],al);}if(b<3)for(const i of [-1,1])put(front,x+i*(1.5+b),y-2-b*(2-b)*.8,BLOOD[4]);}
  }
  shine(hx,hy,15,.75*pulse);for(const w of WOUNDS)shine(CX+w.x,TOP+w.y,10,.2+.5*pulse);

  for(let j=1;j<H-1;j++)for(let i=1;i<W-1;i++){
    const o=j*W+i,v=glow[o]&&min(1,glow[o])*smooth(0,9,min(i,W-1-i,j,H-1-j));if(v>.012)front.light[o]=round(LAMP[0]*v)|round(LAMP[1]*v)<<8|round(LAMP[2]*v)<<16;
  }
  return {back,front};
}
export function render(n,seed=5){
  const {back,front}=halves(n,seed);
  for(let o=0;o<W*H;o++){const v=front.color[o];if(v)over(back.color,o,(v|0xff000000)>>>0,(v>>>24)/255);}
  return {w:W,h:H,color:back.color,light:front.light};
}
