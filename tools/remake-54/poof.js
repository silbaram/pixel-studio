// A second drawing of spawn/poof, twice as fine, from its own code: nothing is scaled up from the old frames.
// Kept from the original: a white pop, a ring and speed lines, a cloud of round balls lit from above that bursts out, stops,
// lifts, and goes out ball by ball; seven gold stars spun off it, small twinkles, dust along the floor; the lilac greys and
// the gold, the places, the sizes; forty-eight frames, once.
// New: the balls are solid. Each has its own roundness and folds that roll outwards as it is thrown, they push into one
// another and lie in each other's shade, and a dark edge holds the cloud together on a pale ground. None of them fades: air
// eats each one from below, a crescent is left, it is carried up, and it closes. The stars have five points, turn as they
// fly, and fall.
// `halves` gives the dust and the shade on the floor behind, and the rest in front; `render` puts the one over the other.
// Outside the forty-eight frames there is nothing at all.
import {clamp,dice,grain,keep,smooth} from '../remake-1/relief-forge.js';
import {over,ramp} from '../remake-2/quiet-ink.js';

const W=224,H=184,LAST=48,CX=112,CY=126,FLOOR=160,{sin,cos,floor,ceil,round,min,max,abs,hypot,sqrt,exp,atan2,PI}=Math,TAU=PI*2;
const PUFF=ramp('#2a2440 #5e5878 #9a94b4 #cdc8e0 #f2f0fa #ffffff');
const GOLD=ramp('#ffd84a #fff3a6 #ffffff');
// the light it gives: little of it, so that it does not bleach a pale ground
const LAMP=[(PUFF[2]&255)*.13,(PUFF[2]>>>8&255)*.11,(PUFF[2]>>>16&255)*.42];

const plan=keep(seed=>{
  const q=dice(seed,349),ball=(a,v,vy,r,life,late,kind)=>({x:cos(a)*6,y:sin(a)*6,vx:cos(a)*v,vy:sin(a)*v*.8+vy,r,life,late,kind,u:q()*256,v:q()*256,bite:q.in(-.5,1.1),roll:q.in(.6,1.5)});
  return {
    balls:[
      ...Array.from({length:9},(_,i)=>ball(i/9*TAU+q.in(-.2,.2),q.in(4.8,8.6),-.8,q.in(10.5,14.5),q.in(21,32),q.in(0,.9),0)),
      ...Array.from({length:6},(_,i)=>ball((i+q())/6*TAU,q.in(1.6,4.2),-1.07,q.in(13.5,17.5),q.in(26,37),q.in(.6,1.8),1)),
      ...Array.from({length:8},()=>ball(q()*TAU,q.in(11.3,16),-.67,q.in(4.4,7.4),q.in(10,16),q.in(.3,1.2),2)),
    ],
    lines:Array.from({length:12},(_,i)=>{const a=i/12*TAU+q.in(-.12,.12)+.13,s=sin(a);return {a,far:min(q.in(50,70),s>.1?(FLOOR-4-CY)/s:199),at:q.in(0,1.2)};}),
    stars:Array.from({length:7},(_,i)=>{const a=-PI+(i+q.in(.1,.9))/7*(PI+.3),v=q.in(4.8,8.4);return {vx:cos(a)*v,vy:sin(a)*v-1.6,at:q.in(.6,3),life:q.in(18,30),s:q.in(4.4,7.4),turn:(q()<.5?-1:1)*q.in(.16,.42),ph:q()*TAU,ink:q()<.4?1:0};}),
    pips:Array.from({length:12},()=>{const a=q()*TAU,v=q.in(2.7,7.4);return {vx:cos(a)*v,vy:sin(a)*v-1.3,at:q.in(0,2.4),life:q.in(9,18),ph:q()*TAU};}),
    dust:Array.from({length:12},(_,i)=>({s:i&1?1:-1,x:q.in(2,12),v:q.in(1.7,5),up:q.in(.05,.3),r:q.in(4,8),at:q.in(.4,2.4),life:q.in(13,22),u:q()*256})),
  };
});

export function halves(n,seed=21){
  const t=floor(n),make=()=>({w:W,h:H,color:new Uint32Array(W*H),light:new Uint32Array(W*H)}),back=make(),front=make();
  if(!(t>=0&&t<LAST))return {back,front};
  const P=plan(seed);
  const put=(f,x,y,c,k=1)=>{x=floor(x);y=floor(y);const e=min(x,W-1-x,y,H-1-y);if(e<2)return;k=min(1,k)*(e<12?smooth(1,12,e):1);if(k>.03)over(f.color,y*W+x,c,k);};
  const glow=new Float32Array(W*H),shine=(x,y,r,power,wide=1)=>{
    for(let j=max(1,floor(y-r));j<=min(H-2,ceil(y+r));j++)for(let i=max(1,floor(x-r*wide));i<=min(W-2,ceil(x+r*wide));i++){const q=((i+.5-x)/wide)**2+(j+.5-y)**2;if(q<r*r){const v=power*(1-sqrt(q)/r)**1.7,o=j*W+i;if(v>glow[o])glow[o]=v;}}
  };
  const star=(f,x,y,s,k,a,b)=>{const r=round(s);for(let i=-r;i<=r;i++){const c=abs(i)*2<=r?a:b,q=k*(1-abs(i)/(r+1)*.55);put(f,x+i,y,c,q);if(i)put(f,x,y+i,c,q);}};

  // along the floor: the shade they stood in, and dust that skids away
  const shade=1-smooth(3,27,t);
  if(shade>0)for(let j=-5;j<=4;j++)for(let i=-46;i<=46;i++){const e=(i/46)**2+(j/5)**2;if(e<1)put(back,CX+i,FLOOR-3+j,PUFF[0],.34*shade*(1-e));}
  for(const p of P.dust){
    const g=t-p.at;if(g<0||g>=p.life)continue;
    const u=g/p.life,x=CX+p.s*(p.x+p.v*(1-exp(-g*.13))/.13),r=p.r*(.6+.6*u),y=FLOOR-2-r*.45-p.up*g;
    for(let j=-ceil(r);j<=r;j++)for(let i=-ceil(r*1.5);i<=r*1.5;i++){const d=(i/1.5)**2/r/r+(j*1.5)**2/r/r,f=grain(p.u+i*2.2-p.s*g*2,p.u+j*3);if(d<1&&f>d*.4+u*.62&&y+j<FLOOR)put(back,x+i,y+j,PUFF[j<-1?3:2],.8);}
  }

  // the balls: which of them is nearest at every cell, and which way it faces there
  const near=new Float32Array(W*H).fill(-1e3),tone=new Float32Array(W*H),who=new Int16Array(W*H).fill(-1);
  P.balls.forEach((b,n2)=>{
    const g=t-b.late;if(g<0||g>=b.life)return;
    const u=g/b.life,s=(1-exp(-.233*g))/.233,c1=1.9,e=clamp(g/6.6)-1,r=b.r*(.5+.5*(1+(c1+1)*e**3+c1*e*e))*(1+.05*sin(g*.47+b.r))*(u>.8?1-((u-.8)/.2)**2*.55:1);
    const eaten=smooth(.46,1,u),x=CX+b.x+b.vx*s,y=min(CY+b.y+b.vy*s-.286*(g-s)-eaten*4,FLOOR-1-r*.72),z0=b.kind===1?6:b.kind?-2:0;
    // the hollow that eats it comes from below, a little to one side
    const bx=b.bite*r*.55,by=r*(1.75-1.5*eaten),br=r*(.5+.78*eaten);
    for(let j=-ceil(r);j<=r;j++)for(let i=-ceil(r);i<=r;i++){
      const X=floor(x)+i,Y=floor(y)+j;if(X<2||Y<2||X>=W-2||Y>=H-2)continue;
      const px=X+.5-x,py=Y+.5-y,q=hypot(px,py)/r,fold=grain(b.u+px*1.5-b.vx*s*b.roll*.35,b.v+py*1.5-b.vy*s*b.roll*.35),d=q*(1+(fold-.5)*.16);
      if(d>=1||eaten>0&&hypot(px-bx,py-by)<br+(fold-.5)*r*.75)continue;
      const up=sqrt(1-d*d),z=z0+up*r,o=Y*W+X;if(z<=near[o])continue;
      near[o]=z;who[o]=n2;
      const low=clamp((y+py-CY+10)/40),l=(-px*.5-py*.86)/r+up*.32+(fold-.5)*.42-low*.55,hot=exp(-g/2.6)*2.6;
      tone[o]=2.75+l*1.75+hot;
    }
  });
  for(let y=2;y<H-2;y++)for(let x=2;x<W-2;x++){
    const o=y*W+x;
    if(who[o]<0){const on=who[o-1]>=0||who[o+1]>=0||who[o-W]>=0||who[o+W]>=0;if(on)put(front,x,y,PUFF[who[o-W]>=0?1:2],who[o-W]>=0?.95:.8);continue;}
    // where one ball stands before another, the other lies in its shade
    let v=tone[o];const a=near[o-W-1]-near[o],b=near[o-2*W]-near[o];if(who[o-W-1]!==who[o]&&who[o-W-1]>=0&&a>1||who[o-2*W]!==who[o]&&who[o-2*W]>=0&&b>1)v-=1;
    put(front,x,y,PUFF[clamp(round(v),1,5)]);
  }

  // the pop: a white ball, eight rays, a ring, lines flicked out between the balls
  if(t<3){const r=[16,21,14][t];for(let j=-24;j<=24;j++)for(let i=-24;i<=24;i++){const d=hypot(i,j)*(1+.05*sin(atan2(j,i)*8+t));if(d<r+2.5)put(front,CX+i,CY+j,d<r?PUFF[5]:PUFF[d<r+1.3?3:2],t===2?.8:1);}
    for(let k=0;k<8;k++){const a=k/8*TAU,L=(k&1?26:44)*[1,.86,.6][t];for(let i=r;i<L;i++){const w=(1-i/L)*3;for(let d=-w;d<=w;d++)put(front,CX+cos(a)*i-sin(a)*d,CY+sin(a)*i+cos(a)*d,PUFF[abs(d)>w-1?4:5]);}}}
  if(t>=1&&t<8){const u=(t-.9)/7,r=16+38*(1-(1-u)**3),k=max(1,5*(1-u));for(let j=-ceil(r+4);j<=r+4;j++)for(let i=-ceil(r+4);i<=r+4;i++){const e=abs(hypot(i,j)-r);if(e>k/2+1||CY+j>FLOOR)continue;if(u>.4&&grain(atan2(j,i)*24+70,u*11)<(u-.35)*1.5)continue;put(front,CX+i,CY+j,PUFF[e>k/2?2:u<.4?5:4],1.15-u);}}
  for(const p of P.lines){
    const u=(t-p.at)/6.4;if(u<=0||u>=1)continue;
    const head=16+(p.far-16)*(1-2**(-9*min(1,u/.6))),tail=16+(p.far-16)*u**3,c=cos(p.a),s=sin(p.a);
    for(let i=tail;i<head;i++){const v=(i-tail)/(head-tail),h=v>.35?1:0;for(let d=-h;d<=h;d++)put(front,CX+c*i-s*d,CY+s*i+c*d,PUFF[v>.55?5:4]);put(front,CX+c*i-s*(h+1),CY+s*i+c*(h+1),PUFF[2],.7);}
  }

  // the stars it spins off, and small lights
  for(const p of P.stars){
    const g=t-p.at;if(g<0||g>=p.life)continue;
    const u=g/p.life,s=(1-exp(-g*.075))/.075,x=CX+p.vx*(s+1),y=CY+p.vy*(s+1)+.075*g*g,r=p.s*min(1,.5+g/3)*(u>.7?1-((u-.7)/.3)**2:1),ph=p.ph+p.turn*g,flat=.55+.45*abs(cos(g*.31+p.ph)),R=ceil(r+2);if(y>FLOOR-2)continue;
    for(let j=-R;j<=R;j++)for(let i=-R;i<=R;i++){const X=i/flat,d=hypot(X,j),k=abs(((atan2(j,X)-ph)/TAU*5%1+1.5)%1-.5)*2,e=r*(.44+.6*k**1.25);if(d<=e+1.5/flat)put(front,x+i,y+j,d>e?PUFF[1]:d<e*.42?GOLD[2]:GOLD[p.ink||(j<0?1:0)],d>e?.85:1);}
    shine(x,y,r*2.4,.4*(1-u));
  }
  for(const p of P.pips){const g=t-p.at;if(g<0||g>=p.life)continue;const u=g/p.life,s=(1-exp(-g*.12))/.12,tw=.5+.5*sin(g*1.2+p.ph);star(front,CX+p.vx*(s+1),CY+p.vy*(s+1),(2.6*(1-u))*tw+.4,min(1,(1-u)*2),GOLD[2],GOLD[u<.5?1:0]);}
  shine(CX,CY,96,.95*exp(-t/2.8));
  for(let o=0;o<glow.length;o++){let v=glow[o];if(v<=.01)continue;const x=o%W,y=o/W|0;v=min(1,v)*smooth(0,14,min(x,W-1-x,y,H-1-y));if(v>.01)front.light[o]=round(LAMP[0]*v)|round(LAMP[1]*v)<<8|round(LAMP[2]*v)<<16;}
  return {back,front};
}

export function render(n,seed=21){
  const {back,front}=halves(n,seed),o=back.color;
  for(let i=0;i<o.length;i++){const v=front.color[i];if(v)over(o,i,(v|0xff000000)>>>0,(v>>>24)/255);}
  return {w:W,h:H,color:o,light:front.light};
}
