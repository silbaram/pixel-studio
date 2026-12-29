// A second drawing of nature/poison-cloud, twice as fine, from its own code: nothing is scaled up from the old frames.
// Its spread, its low height, its yellow-green lit from within and its violet rims are the original's. The ruled line on
// the floor and the flat stripes are gone. The gas is three thin sheets one behind the other, each a slow row of swells
// that are pushed outward; the floor under them is uneven, and holes drift through them. Eddies travel with the swells
// and wind the sheet about themselves, layers and all, so that its edge rolls over into a scroll and comes loose again.
// Out of the gaps climb thin twisted veils, and small bubbles that burst.
// 120 frames; every clock turns a whole number of times in them.
import {clamp,dice,glow,grain,keep,smooth} from '../remake-1/relief-forge.js';
import {dot,over,ramp} from '../remake-2/quiet-ink.js';

const W=512,H=200,OX=256,OY=172,T=120,TAU=Math.PI*2,{sin,cos,floor,ceil,min,max,abs,hypot,exp,sign,PI}=Math,WIDE=196;
const GAS=ramp('#2b1840 #40245a #56356a #624560 #6a5a48 #6a6a3a #7f8433 #96aa30 #aebf36 #cce040 #e2f060'),VIOLET=ramp('#1e1130 #2b1840 #3a2056 #4b2d68 #5f3f7a #785790 #9472a8');
const C=ramp('#0e0816 #24123a #3e2056 #5a3a62 #6a6a3a #96aa30 #cce040 #f4ffa0'),MOSS=[150,170,48],SICK=[204,224,64];
// Back to front: height, number of swells, eddies, how low the sheet reaches, how much of what is behind it hides.
const SHEETS=[{h:58,n:6,e:5,low:-7,a:.8,set:VIOLET},{h:38,n:7,e:6,low:-1,a:.78,set:GAS,dim:.3},{h:23,n:8,e:6,low:8,a:.9,set:GAS,dim:0}];

const plan=keep(seed=>{
  const roll=dice(seed,1207),a=()=>roll()*TAU;
  const sheets=SHEETS.map((s,k)=>({
    u:roll()*256,v:roll()*256,p:a(),
    swells:Array.from({length:s.n},(_,i)=>{const x=(i+.5+roll.in(-.3,.3))/s.n*2-1;return {x:x*150,go:x*30+sign(x)*16,w:roll.in(22,40),h:s.h*roll.in(.62,1.05)*(1-.5*x*x),at:((i*.618+k*.31)%1)*T};}),
    eddies:Array.from({length:s.e},(_,i)=>{const d=i%2?1:-1;return {d,x:d*roll.in(16,150),go:d*roll.in(24,44),y:roll.in(.55,.9),r:roll.in(.55,.85)*(13+s.h*.36),turn:roll.in(3.6,5.6),at:((i+roll.in(-.25,.25))/s.e)*T,life:roll.in(84,116)};}),
  }));
  const veils=Array.from({length:7},(_,i)=>({at:(i+roll())*T/7,x:((i*3%7+.5)/7*2-1)*122+roll.in(-10,10),life:roll.in(76,108),long:roll.in(34,52),p:a(),amp:roll.in(5,9),w:roll.in(2.4,4),u:roll()*256}));
  const bubbles=Array.from({length:14},(_,i)=>({at:(i+roll())*T/14,x:roll.in(-150,150),life:roll.in(46,76),r:roll.in(1.2,3.1),h:roll.in(24,50),p:a()}));
  const motes=Array.from({length:22},()=>({at:roll()*T,x:roll.in(-150,150),y:roll.in(4,34),life:roll.in(45,78),p:a(),v:roll.in(.1,.32)}));
  return {sheets,veils,bubbles,motes};
});
const pick=(set,v)=>set[clamp(floor(v*set.length),0,set.length-1)];

const THICK=new Float32Array(W*H),DEPTH=new Float32Array(W*H),GRIT=new Float32Array(W*H);
function sheet(out,s,q,n){
  const ph=n/T*TAU,rise=n*256/T,top=new Float32Array(W),bed=new Float32Array(W);
  for(let x=0;x<W;x++){
    const X=x-OX,end=1-smooth(.74,1.06,abs(X)/WIDE);let h=0;
    for(const b of q.swells){const k=(((n-b.at)%T+T)%T)/T,d=(X-b.x-b.go*(k-.3))/(b.w*(.8+.5*k));h=max(h,b.h*sin(PI*k**.8)**.8*exp(-d*d))+min(h,b.h*.3*exp(-d*d))*.25;}
    top[x]=(h*.86+s.h*.2)*end+(grain(x*1.4+q.u,30+rise)-.5)*s.h*.28*end-16*(1-end);
    bed[x]=s.low+(grain(x*.9+q.v,120+q.u)-.5)*11+2*sin(X*.05+ph+q.p);
  }
  const eddies=[];
  for(const e of q.eddies){
    const k=(((n-e.at)%T+T)%T)/e.life;if(k>=1)continue;
    const x=e.x+e.go*k,c=clamp(floor(OX+x),0,W-1),pow=sin(PI*k**.85)**1.2;
    eddies.push({x:OX+x,y:OY-max(7,top[c]*e.y),r:e.r*(.75+.4*k),a:-e.d*e.turn*pow});
  }
  const y0=max(2,floor(OY-s.h*1.35-10)),y1=min(H-4,OY+s.low+12),x0=OX-WIDE-14,x1=OX+WIDE+14;
  for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){
    // Where this cell was before the eddies wound the sheet up.
    let X=x+.5,Y=y+.5;
    for(const e of eddies){
      const dx=X-e.x,dy=(Y-e.y)*1.15,d=hypot(dx,dy);if(d>=e.r)continue;
      const f=1-d/e.r,a=e.a*f*f,c=cos(a),z=sin(a);X=e.x+dx*c-dy*z;Y=e.y+(dx*z+dy*c)/1.15;
    }
    const i=y*W+x,cx=clamp(floor(X),0,W-1),up=OY-Y,big=grain(X*1.1+up*.7+q.v+4*sin(up*.08+ph),up*1.8-X*.38-rise+q.u),fine=grain(X*2.3+q.u,up*6.2-rise*2+q.v),deep=top[cx]-up,under=up+bed[cx];
    const hole=grain(X*1.6+up*.9+q.u+50,up*2.3-X*.5+q.v+90-rise);
    let m=min(deep,under*1.5)+(big-.5)*(8+s.h*.16)+(fine-.5)*4.5;
    m-=max(0,hole-.62)*(34+s.h*.3);
    THICK[i]=m;DEPTH[i]=deep+(big-.5)*8;GRIT[i]=fine;
  }
  for(let y=y0+2;y<=y1-2;y++)for(let x=x0+2;x<=x1-2;x++){
    const i=y*W+x,m=THICK[i];if(m<=0)continue;
    // Which way the sheet is bent there; the light is high on the left, and more of it comes from low inside.
    const L=clamp((THICK[i+W+1]-THICK[i-W-1])*.05+(THICK[i+2*W]-THICK[i-2*W])*.03,-.24,.26),low=clamp(1-(OY-y)/(s.h*1.15)),d=clamp(DEPTH[i]/(s.h*.62)),a=m<1.6?.34:m<4.5?.58:m<9?.8:1;
    let c;
    if(s.set===VIOLET)c=pick(VIOLET,.3+L*1.5+.12*low+(GRIT[i]-.5)*.32+(m<3&&L>.02?.16:0));
    else c=pick(GAS,.08+.34*d+.36*low*min(1,m/7)+L*.95+(GRIT[i]-.5)*.36-s.dim*.62);
    over(out.color,i,c,a*s.a);
  }
}

export function render(n,seed=3){
  n=((floor(n)%T)+T)%T;
  const out={w:W,h:H,color:new Uint32Array(W*H),light:new Uint32Array(W*H)},S=plan(seed),ph=n/T*TAU,clock=p=>((n-p.at)%T+T)%T;
  // Veils: a strip that turns as it climbs, green on its face and violet on its back, and wears thin from its foot up.
  const veil=v=>{
    const age=clock(v),k=age/v.life;if(k>=1)return;
    const head=10+age*.56,tail=max(4,head-v.long*smooth(0,.35,k)),gone=smooth(.5,1,k);
    for(let h=tail;h<head;h+=.5){
      const u=(h-tail)/(head-tail),t=cos(h*.115+age*.07+v.p),w=.4+v.w*abs(t)*sin(PI*u**.75)*(1-.3*gone),x=OX+v.x+v.amp*sin(h*.13-age*.06+v.p)*(.25+.9*u)+v.amp*.8*sin(h*.05-ph+v.p);
      if(grain(v.u,h*4.4-age*2)<gone*1.05-.1)continue;
      for(let o=-w;o<=w;o++){const rim=abs(o)>w-1.1;if(grain(o*7+v.u+60,h*3.1-age*2)>.4+.5*(1-u*.7))continue;dot(out,x+o,OY-h,t>0?C[5]:VIOLET[rim?5:4],(rim?.36:.2)*(1-.45*gone));}
    }
  };
  sheet(out,SHEETS[0],S.sheets[0],n);
  S.veils.forEach((v,i)=>{if(i%2)veil(v);});
  sheet(out,SHEETS[1],S.sheets[1],n);
  S.veils.forEach((v,i)=>{if(!(i%2))veil(v);});
  sheet(out,SHEETS[2],S.sheets[2],n);
  // Bubbles push up through it, slow down and burst.
  for(const b of S.bubbles){
    const age=clock(b),k=age/b.life;if(k>=1.1)continue;
    const y=OY-1-b.h*k*(1.5-.5*k),x=OX+b.x+sin(age*.13+b.p)*2.6*k,s=b.r*(.45+.55*smooth(0,.4,k)),r=s<2?s:floor(s+.5)+.3;
    if(k>=1){const q=(k-1)/.1*3.4;for(let j=0;j<5;j++)dot(out,x+cos(j*1.26+b.p)*(b.r+q),y+sin(j*1.26+b.p)*(b.r+q)*.9,C[q<1.6?6:5]);continue;}
    if(r<1.2){dot(out,x,y,C[6]);dot(out,x,y+1,C[4],.8);continue;}
    if(r<2){dot(out,x-1,y,C[6]);dot(out,x,y-1,C[7]);dot(out,x+1,y,C[5]);dot(out,x,y+1,C[4]);continue;}
    const m=ceil(r);
    for(let j=-m;j<=m;j++)for(let i=-m;i<=m;i++){const d=hypot(i,j);if(d>r)continue;if(d>r-1)dot(out,x+i,y+j,C[i+j>r*.5?4:5],.95);else dot(out,x+i,y+j,C[4],.3);}
    dot(out,x-r*.5,y-r*.5,C[7]);
  }
  for(const m of S.motes){
    const age=clock(m),k=age/m.life;if(k>=1)continue;
    const tw=.5+.5*sin(age*.27+m.p);if(tw*sin(PI*k)<.3)continue;
    const x=OX+m.x*(1+.12*k),y=OY-m.y-age*m.v+sin(age*.08+m.p)*2;dot(out,x,y,C[tw>.75?7:6]);glow(out,x,y,7,SICK,.16*tw);
  }
  // Its own light: pockets that wander low inside it, never a line.
  for(let i=0;i<6;i++)glow(out,OX+(i-2.5)*56+20*sin(ph+i*2.1),OY-8-4*sin(ph*2+i),44+6*sin(ph+i),MOSS,.24+.06*sin(ph*(1+i%2)+i*1.7),.55);
  return out;
}
