// The second version of remake-38/confused.js (status/confused): the same spiral, the same eyes, the same three marks at
// the same times; the upper mark no longer lies on the spiral.
// Kept from it: the ribbon and its two turns, the eyes to the cell, the marks at the left and the right, how they spring
// up and go, the size, the colours; seventy-two frames.
// New: the upper mark is a fifth smaller and rides on the spiral with clear ground under its dot, two cells or more. As
// the ribbon winds outward below it the mark is lifted; when the bright end has passed it sinks back. The violet strokes
// that used to fly up under it now leave a moment later, to the left.
import {clamp,dice,keep,mix,smooth} from '../remake-1/relief-forge.js';
import {ramp} from '../remake-2/quiet-ink.js';

const W=120,H=156,LOOP=72,CX=60,CY=50,LIFE=57,TURNS=1.8,CLEAR=7.6,{sin,cos,floor,ceil,round,min,max,abs,hypot,exp,atan2,sqrt,PI}=Math,TAU=PI*2;
const GOLD=ramp('#2a1405 #432207 #5c3008 #7b450b #9a5a0e #b77413 #d48e18 #e5a422 #f5b92c #facc45 #ffde5e #ffe98d #fff4bc #fffade #ffffff'),gold=v=>GOLD[clamp(round(v),0,14)];
const VIOLET=ramp('#1e0f2e #341749 #4b2070 #6a2c90 #8a3ab0 #a852ca #c66ae0 #dc89f0 #f0a8ff #f6caff #fce8ff #ffffff'),violet=v=>VIOLET[clamp(round(v),0,11)];

// the mark on a field 14 wide and 21 high, in two parts
const parse=way=>{const p=way.split(' ').map(Number);return p.flatMap((_,i)=>i%2?[]:[[p[i]-7,p[i+1]-10.5,p[(i+2)%p.length]-7,p[(i+3)%p.length]-10.5]]);};
const HOOK=parse('4 0 10 0 14 4 14 8.5 9.6 11.6 9.6 13.4 4.6 13.4 4.6 9.4 9 6.6 9 5.2 8 4.2 6 4.2 5 5.2 5 7 0 7 0 4'),SPOT=parse('4.4 16.2 9.8 16.2 9.8 21 4.4 21');
// where each stands, when it comes, how big it is, how far it climbs
const MARKS=[{x:33,y:54,t0:0,big:1.06,up:7},{x:88,y:49,t0:24,big:.96,up:7},{x:62,y:0,t0:48,big:.82,up:0}];

const plan=keep(seed=>{
  const q=dice(seed,52);
  return {turn:q.in(-.25,.25),chips:Array.from({length:6},(_,i)=>({t0:i*12+(i%3?0:6)+q.in(-2,2),life:q.in(10,15),far:q.in(7,12),long:q.in(7,11),off:q.in(-.3,.3)})),rays:MARKS.map(()=>Array.from({length:7},(_,i)=>({a:(i+q.in(-.25,.25))/7*TAU+.3,far:q.in(5,8),long:q.in(5,8.5)})))};
});

export function render(n,seed=6){
  const f={w:W,h:H,color:new Uint32Array(W*H),light:new Uint32Array(W*H)},t=((floor(n)%LOOP)+LOOP)%LOOP,P=plan(seed),glow=new Float32Array(W*H),hue=new Uint8Array(W*H);
  const put=(x,y,c)=>{x=floor(x);y=floor(y);if(x>1&&y>1&&x<W-2&&y<H-2)f.color[y*W+x]=c;};
  const shine=(x,y,r,power,kind)=>{
    for(let j=max(1,floor(y-r));j<=min(H-2,ceil(y+r));j++)for(let i=max(1,floor(x-r));i<=min(W-2,ceil(x+r));i++){const d=(i+.5-x)**2+(j+.5-y)**2;if(d<r*r){const k=1-sqrt(d)/r,v=k*k*power,o=j*W+i;if(v>glow[o]){glow[o]=v;hue[o]=kind;}}}
  };
  const needle=(x,y,a,L,w,c)=>{const p=cos(a),q=sin(a);for(let i=0;i<=L;i+=.5){const k=i/L,r=w*(k>.65?(1-k)/.35:.25+.75*k/.65);for(let z=-r;z<=r+.01;z+=.5)put(x+p*i-q*z,y+q*i+p*z,c(k,z));}};

  // the eyes, as the original paints them over the face: white above, dark below
  for(const x of [62,66])for(let j=0;j<4;j++)for(let i=0;i<2;i++)put(x+i,70+j,j<2?0xffffffff:0xff17121f);

  // the spiral, cell by cell: which winding of the ribbon a cell lies on, how far from its middle, how far along
  const rot=2*TAU*t/LOOP+P.turn,breathe=1+.05*sin(4*TAU*t/LOOP),span=TURNS*TAU,radius=u=>(1.4+13.4*u)*breathe,wide=u=>.8+1.75*smooth(0,.55,u)*(u>1?0:1),tipA=span-rot,tip=[CX+cos(tipA)*radius(1),CY+sin(tipA)*radius(1)*.94];
  // how high the ribbon stands under the upper mark. It creeps up as the winding goes round and drops once the end is by;
  // the mark follows it up at once, and down over eight frames
  const crest=t=>{let h=0;const turn=2*TAU*t/LOOP+P.turn,b=1+.05*sin(4*TAU*t/LOOP);for(let a=-1.95;a<-1;a+=.08){const w=(((a+turn)%TAU+TAU)%TAU)/TAU,u=(w+(w+1<=TURNS?1:0))/TURNS;h=max(h,-.94*sin(a)*((1.4+13.4*u)*b+wide(u)+1.35));}return h;};
  let lift=crest(t);for(let j=1;j<8;j++)lift=max(lift,mix(crest(t-j),crest(t),smooth(0,8,j)));
  for(const s of P.chips){
    const age=(((t-s.t0)%LOOP)+LOOP)%LOOP,k=age/s.life;if(k>=1)continue;
    // thrown off along the way the end was going when it left
    const a=span-(2*TAU*(t-age)/LOOP+P.turn)+s.off,d=radius(1)+3+s.far*(1-(1-k)**2),b=a-.55*(1-(1-k)**2),L=s.long*(1-k*.75);
    needle(CX+cos(b)*d,CY+sin(b)*d*.94,b-.9,L,1.2*(1-k*.5),q=>violet(9.4-3.4*k-2*(1-q)));
  }
  for(let j=-21;j<21;j++)for(let i=-21;i<21;i++){
    const x=i+.5,y=(j+.5)/.94,d=hypot(x,y),a=atan2(y,x);let best=9,at=0,side=0;
    for(let k=-1;k<4;k++){
      const w=(((a+rot)%TAU+TAU)%TAU+TAU*k)/span,u=clamp(w,0,1),e=w===u?d-radius(u):hypot(x-cos(u*span-rot)*radius(u),y-sin(u*span-rot)*radius(u)),m=abs(e)-wide(u);
      if(m<best){best=m;at=u;side=clamp(e/wide(u),-1,1);}
    }
    if(best>1.35){if(d<6.5)put(CX+i,CY+j,VIOLET[0]);continue;}
    if(best>0){put(CX+i,CY+j,VIOLET[at>.35?0:1]);continue;}
    const l=side*(-.55*cos(a)-.83*sin(a));put(CX+i,CY+j,violet(3.2+5.2*smooth(0,.85,at)+2*l+2.4*smooth(.86,1,at)));
  }
  shine(CX,CY,34,.62,0);shine(tip[0],tip[1],15,.7,0);

  // the marks, the oldest first
  MARKS.map((m,i)=>({...m,i,age:((t-m.t0)%LOOP+LOOP)%LOOP})).filter(m=>m.age<LIFE).sort((a,b)=>b.age-a.age).forEach(m=>{
    const {age}=m,left=LIFE-age,grow=[.5,1.3,1.13,.92,1.04,1][age]??1,fold=left<=5?[0,.34,.66,.95,1.12][left-1]:1,sway=.13*sin(age*.11+m.i*1.9)*(age<50?1:.4);
    const x=m.x+1.6*sin(age*.11+m.i),s=m.big*grow,y=m.i===2?CY-lift-CLEAR-10.5*s:m.y-m.up*age/LIFE+2.6*sin(age*TAU/29+m.i*2.1)*smooth(3,10,age)+(age===0?4:0),hop=left<=5?[8,8,6,3,0][left-1]:0;
    if(age<6)for(const r of P.rays[m.i]){
      // none is thrown down onto the spiral
      if(m.i===2&&sin(r.a)>.2)continue;
      const k=(age+.4)/6.4,d=(11+r.far*(1-(1-k)**2))*(m.i===2?.8:1);needle(x+cos(r.a)*d,y+sin(r.a)*d,r.a,r.long*(m.i===2?.68:1)*(1-k)**.7,1.5*(1-k*.5),q=>gold(13-5*k-2*(1-q)));
    }
    // draw it as a map of cells: 1 face, 2 the side below, 3 the dark line round both
    const N=48,M=N/2,kind=new Uint8Array(N*N),tone=new Float32Array(N*N),x0=round(x)-M,y0=round(y)-M,c=cos(sway),e=sin(sway);
    const fill=(edges,sx,sy,oy,flat)=>{
      const path=edges.map(([a,b,p,q])=>{const g=(u,v)=>[(u*c-v*e)*sx+M,(u*e+v*c)*sy+M+oy];return [...g(a,b),...g(p,q)];});
      for(let j=3;j<N-6;j++){const v=j+.5,cut=[];for(const [a,b,p,q] of path)if(b<=v!==q<=v)cut.push(a+(p-a)*(v-b)/(q-b));cut.sort((a,b)=>a-b);for(let k=0;k<cut.length;k+=2)for(let i=ceil(cut[k]-.5);i<cut[k+1]-.5;i++){kind[j*N+i]=1;tone[j*N+i]=flat??clamp((j-M-oy)/(21*sy)+.5,0,1);}}
    };
    if(fold)fill(HOOK,s*fold,s*fold,left<=5?4*s*(1-fold):0);
    fill(SPOT,s*min(1,left/3+.2),s*min(1,left/3+.2),-hop);
    for(let o=N*N-1;o>=0;o--)if(kind[o]===1)for(let k=1;k<=2;k++)if(!kind[o+k*N])kind[o+k*N]=2;
    for(let j=2;j<N-2;j++)for(let i=2;i<N-2;i++){const o=j*N+i;if(kind[o]===1||kind[o]===2)for(let b=-2;b<=2;b++)for(let a=-2;a<=2;a++)if(a*a+b*b<=4&&!kind[o+b*N+a])kind[o+b*N+a]=3;}
    for(let o=0;o<N*N;o++){
      const k=kind[o];if(!k)continue;
      let v=k===3?0:3.2;if(k===1)v=11.8-4*tone[o]+(kind[o-N]!==1?1.8:kind[o+N]!==1?-2:0)+(kind[o-1]!==1?1.2:kind[o+1]!==1?-1.6:0)+([2.4,1.8,.8][age]??0);
      put(x0+o%N,y0+floor(o/N),GOLD[clamp(round(v),0,14)]);
    }
    shine(x,y,24,.42+([.5,.36,.2][age]??0),1);
  });

  const TINT=[[38,10,84],[54,18,1]];
  for(let j=1;j<H-1;j++)for(let i=1;i<W-1;i++){
    const o=j*W+i;if(!glow[o]||f.color[o])continue;
    const v=min(1,glow[o])*smooth(0,12,min(i,W-1-i,j,H-1-j)),c=TINT[hue[o]];if(v>.012)f.light[o]=round(c[0]*v)|round(c[1]*v)<<8|round(c[2]*v)<<16;
  }
  return f;
}
