// A second drawing of ui/achievement, twice as fine, from its own code: nothing is scaled up from the old frames.
// Kept from the original: a dark plate with a gold edge that slides in from the right and settles, ACHIEVEMENT in gold over
// UNLOCKED in silver, a gold medal with a star on a blue ribbon that drops onto it on the eighth frame, the shine that
// crosses it all, the short pull back and the way out to the right; the place, the size, the times; 72 frames, nothing outside.
// New: everything has a weight of its own. The plate stops first, the words slide on a little and come back, the medal
// falls to the end of its ribbon and swings, and on the way out it is dragged behind. The star is cut in ten facets, the
// letters by hand with strokes five cells wide, and the shine takes each stuff differently: gold flares, the plate only gleams.
import {clamp,dice,grain,keep,mix,smooth} from '../remake-1/relief-forge.js';
import {ramp} from '../remake-2/quiet-ink.js';

const W=440,H=144,LAST=72,LEFT=90,TOP=38,PW=260,PH=68,PIVOT=124,STOP=6,DROP=8,OUT=57.6,{sin,cos,floor,ceil,round,min,max,abs,hypot,exp,atan2,sqrt,PI}=Math,TAU=PI*2;
const GOLD=ramp('#2a1405 #432207 #5c3008 #7b450b #9a5a0e #b77413 #d48e18 #e5a422 #f5b92c #facc45 #ffde5e #ffe98d #fff4bc #fffade #ffffff'),gold=v=>GOLD[clamp(round(v),0,14)];
const BLUE=ramp('#0c1430 #162755 #1f3a7a #27509f #2f66c4 #4583da #5aa0f0 #80bafa #a6d4ff'),blue=v=>BLUE[clamp(round(v),0,8)];
const DARK=ramp('#0d0a14 #15111c #1b1624 #211b2d #2a2338 #352c47 #463c5c #5a4f74 #8078a0'),dark=v=>DARK[clamp(round(v),0,8)];
const STEEL=ramp('#0d0a14 #262233 #403b54 #5a5470 #6e6886 #85809b #9a94b0 #b9b4cb #d8d4e6 #ebe8f3 #ffffff'),steel=v=>STEEL[clamp(round(v),0,10)];

// the letters on a field 20 high: their width, then their outline and its holes
const CUT={
  A:[14,'4 0 10 0 14 4 14 20 9 20 9 14 5 14 5 20 0 20 0 4/5 5 5 10 9 10 9 5 8 4 6 4'],
  C:[14,'4 0 10 0 14 4 14 7 9 7 9 5 8 4 6 4 5 5 5 15 6 16 8 16 9 15 9 13 14 13 14 16 10 20 4 20 0 16 0 4'],
  D:[14,'0 0 10 0 14 4 14 16 10 20 0 20/5 4 5 16 8 16 9 15 9 5 8 4'],
  E:[12,'0 0 12 0 12 4 5 4 5 8 11 8 11 12 5 12 5 16 12 16 12 20 0 20'],
  H:[14,'0 0 5 0 5 8 9 8 9 0 14 0 14 20 9 20 9 12 5 12 5 20 0 20'],
  I:[5,'0 0 5 0 5 20 0 20'],
  K:[14,'0 0 5 0 5 7 9 0 14 0 9.5 9.5 14 20 9 20 6 13 5 14.5 5 20 0 20'],
  L:[12,'0 0 5 0 5 16 12 16 12 20 0 20'],
  M:[18,'0 0 5 0 9 7 13 0 18 0 18 20 13 20 13 9 10 14 8 14 5 9 5 20 0 20'],
  N:[14,'0 0 5 0 9 8 9 0 14 0 14 20 9 20 5 12 5 20 0 20'],
  O:[14,'4 0 10 0 14 4 14 16 10 20 4 20 0 16 0 4/5 5 5 15 6 16 8 16 9 15 9 5 8 4 6 4'],
  T:[14,'0 0 14 0 14 4 9.5 4 9.5 20 4.5 20 4.5 4 0 4'],
  U:[14,'0 0 5 0 5 15 6 16 8 16 9 15 9 0 14 0 14 16 10 20 4 20 0 16'],
  V:[14,'0 0 5 0 7 11 9 0 14 0 10 20 4 20'],
};
// a word as a map of cells: 1 is face, 2 the side below it, 3 the dark line around both. It never changes, so it is set once
const word=(text,gap,deep,rim)=>{
  let at=0;const edges=[];
  for(const c of text){const [w,way]=CUT[c];for(const one of way.split('/')){const p=one.split(' ').map(Number);for(let i=0;i<p.length;i+=2)edges.push([at+p[i],p[i+1],at+p[(i+2)%p.length],p[(i+3)%p.length]]);}at+=w+gap;}
  const m=rim+1,w=at-gap+m*2,h=20+deep+m*2,kind=new Uint8Array(w*h);
  for(let j=0;j<20;j++){const v=j+.5,cut=[];for(const [a,b,c,d] of edges)if(b<=v!==d<=v)cut.push(a+(c-a)*(v-b)/(d-b));cut.sort((a,b)=>a-b);for(let q=0;q<cut.length;q+=2)for(let i=ceil(cut[q]-.5);i<cut[q+1]-.5;i++)kind[(j+m)*w+i+m]=1;}
  for(let o=w*h-1;o>=0;o--)if(kind[o]===1)for(let k=1;k<=deep;k++)if(!kind[o+k*w])kind[o+k*w]=2;
  for(let j=rim;j<h-rim;j++)for(let i=rim;i<w-rim;i++)if(kind[j*w+i]===1||kind[j*w+i]===2)for(let b=-rim;b<=rim;b++)for(let a=-rim;a<=rim;a++)if(a*a+b*b<=rim*rim+1&&!kind[(j+b)*w+i+a])kind[(j+b)*w+i+a]=3;
  return {w,h,m,kind};
};
const TITLE=word('ACHIEVEMENT',3,2,2),SUB=word('UNLOCKED',3,2,2);

// where the plate is, and how far the medal hangs out of the plumb
const slide=t=>t<0?60:t<STOP?60*(1-t/STOP)**3:t<OUT?-6*exp(-(t-STOP)*.4)*sin(t-STOP):t<OUT+1.8?-6*(t-OUT)/1.8:-6+72*min(1.1,(t-OUT-1.8)/5.4)**2;
const swing=t=>{const u=t-DROP;return -.4*exp(-.085*u)*sin(.52*u+.45)+(t<56?0:[0,.06,.1,-.12,-.34,-.5,-.56,-.52][min(7,floor(t)-56)]);};

const plan=keep(seed=>{
  const q=dice(seed,3);
  return {u:q()*256,
    needles:Array.from({length:13},(_,i)=>({a:(i+q.in(-.3,.3))/13*TAU,far:q.in(16,34),hold:q.in(.28,.42),life:q.in(4.5,9),long:q.in(6,13)})),
    glints:Array.from({length:3},(_,i)=>({t0:[17,44,52][i]+q.in(-1,1),x:[-9,8,-6][i]+q.in(-2,2),y:[-10,-6,8][i]+q.in(-2,2),life:q.in(6,8),size:q.in(6,8.5)}))};
});

export function render(n,seed=9){
  const f={w:W,h:H,color:new Uint32Array(W*H),light:new Uint32Array(W*H)},t=floor(n);
  if(t<0||t>=LAST)return f;
  const shown=t<1?.6:t<2?.88:t<61?1:[.86,.66,.42,.2][t-61]??0;if(!shown)return f;
  const P=plan(seed),px=slide(t),speed=px-slide(t-1),X0=LEFT+round(px),glow=new Float32Array(W*H),lit=[W,H,0,0],calm=new Uint8Array(W*H);
  const put=(x,y,c)=>{x=floor(x);y=floor(y);if(x>3&&y>1&&x<W-4&&y<H-2)f.color[y*W+x]=c;};
  const shine=(x,y,far,power)=>{
    const x0=max(1,floor(x-far)),x1=min(W-2,ceil(x+far)),y0=max(1,floor(y-far)),y1=min(H-2,ceil(y+far));
    lit[0]=min(lit[0],x0);lit[1]=min(lit[1],y0);lit[2]=max(lit[2],x1);lit[3]=max(lit[3],y1);
    for(let j=y0;j<=y1;j++)for(let i=x0;i<=x1;i++){const d=(i+.5-x)**2+(j+.5-y)**2;if(d<far*far){const k=1-sqrt(d)/far,v=k*k*power,o=j*W+i;if(v>glow[o])glow[o]=v;}}
  };
  // the shine: a broad band and a thin one after it, on a slant; 0 to 1 at a cell
  const sweep=t>28&&t<40?X0-34+(PW+84)*smooth(28.2,39.6,t):null,gleam=(x,y)=>{if(sweep===null)return 0;const d=x+(y-TOP)*.55-sweep;return abs(d)<6?1:abs(d)<8?.55:abs(d+14)<1.6?.6:0;};

  // streaks behind the plate while it is under way
  if(t<STOP-1||t>OUT+2.4)for(let i=0;i<9;i++){
    const way=speed>0?-1:1,from=way>0?X0+PW+3:X0-4,y=TOP+5+round(i*7.2+3*grain(i*37+P.u,t*11)),L=min(8+abs(speed)*2.6*(.3+grain(i*19+P.u,t*23)),(way>0?W-10-from:from-10)-6*grain(i*53,P.u));
    for(let k=0;k<L;k++){const m=k/L;put(from+way*k,y,gold(12-8*m));if(i%3===0&&m<.55)put(from+way*k,y+1,gold(8-7*m));}
  }

  // the plate: cut corners, a gold edge that is bright above and dull below, brushed dark metal within
  const lean=clamp(speed*.018,-.12,.12);
  for(let j=0;j<PH;j++){
    const push=round((PH/2-j)*-lean);
    for(let i=0;i<PW;i++){
      const a=min(i,PW-1-i),b=min(j,PH-1-j),e=min(a,b,(a+b-8)*.72);if(e<0)continue;
      const x=X0+i+push,y=TOP+j,g=gleam(x,y);let c;
      if(e<2)c=DARK[0];
      else if(e<4){const top=j<PH/2,side=a<b;c=gold((side?i<PW/2?8:5.4:top?10.4:3.8)+(e<3?.8:-.8)+(grain(x*.4,y*.7+P.u)-.5)*1.2+g*4);}
      else if(e<5.2)c=DARK[0];
      else{
        const m=j/PH,hair=grain(i*.16+P.u,j*3.3)-.5;
        c=dark(4.6-2.6*smooth(.1,.75,m)+hair*1.1+(e<6.2&&j<PH/2?1.3:0)-1.1*smooth(34,18,hypot(i-34,(j-38)*1.05))+g*2.4);
      }
      put(x,y,c);
    }
  }

  // the medal's needles of light lie on the plate, under the words
  const ang=swing(t),reach=34*([.98,1.12,1.05,.97][t-DROP]??1),MX=X0-LEFT+PIVOT+sin(ang)*reach,MY=TOP+4+cos(ang)*reach;
  for(const s of P.needles){
    const age=t-DROP-.6;if(age<0||age>=s.life)continue;
    const k=age/s.life,d=22+s.far*(1-exp(-s.hold*(age+.5))),L=s.long*(1-k)**.7;for(let i=0;i<=L;i++)put(MX+cos(s.a)*(d-i),min(H-6,MY+sin(s.a)*(d-i)*.86),gold(13-6*k-4*i/L));
  }

  // the words. They follow the plate a little late
  const print=(S,x0,y0,ink)=>{
    for(let j=0;j<S.h;j++)for(let i=0;i<S.w;i++){
      const o=j*S.w+i,k=S.kind[o];if(!k)continue;
      const x=x0+i-S.m,y=y0+j-S.m;let v;
      if(k===3)v=0;else if(k===2)v=2.4;
      else{
        const m=(j-S.m+.5)/20,up=S.kind[o-S.w]!==1,low=S.kind[o+S.w]!==1;
        v=ink(m)+(S.kind[o-1]!==1?1:S.kind[o+1]!==1?-1.2:0);if(low)v-=2.4;if(up)v+=2.6;v+=gleam(x,y)*2.6;
      }
      if(x>3&&x<W-4)calm[y*W+x]=1;put(x,y,S===TITLE?k===3?DARK[0]:gold(v):steel(v));
    }
  };
  const lag=g=>round(clamp(slide(t-g)-px,-9,9)*(t<OUT?.55:.4));
  print(TITLE,X0+68+lag(1),TOP+10,m=>11.4-3.8*m);
  print(SUB,X0+68+lag(2),TOP+37,m=>9.4-3*m);

  if(t>=DROP){
    // the ribbon: two bands from the edge of the plate down to the ring of the medal, bent by what they carry
    const s=[1.24,1.1,.96,1.02][t-DROP]??1,turn=[.64,.9,1.04][t-DROP]??1,before=swing(max(DROP,t-2)),bx=MX-sin(ang)*21*s,by=MY-cos(ang)*21*s;
    for(const d of [-1,1]){
      const ax=X0-LEFT+PIVOT+d*13,ay=TOP+3,qx=(ax+bx)/2+d*1.5+(before-ang)*16,qy=(ay+by)/2+1,n=60;
      for(let i=0;i<=n;i++){
        const k=i/n,p=1-k,x=ax*p*p+2*qx*p*k+(bx+d*3.4)*k*k,y=ay*p*p+2*qy*p*k+(by+1)*k*k,w=5.4-.8*k;
        for(let z=-w-1.4;z<=w+1.4;z+=.6){const m=abs(z)/w;put(x+z,y,m>1?BLUE[0]:blue((m>.62?7:d*z<0?3.4:4.6)-2.4*smooth(.3,0,k)+(z<0?.6:-.4)+gleam(x+z,y)*3));}
      }
    }
    // the ring that joins them
    for(let j=-3;j<=3;j++)for(let i=-6;i<=6;i++)if(abs(i)+abs(j)<8)put(bx+i,by+j,abs(i)>4||abs(j)>1.6?GOLD[0]:gold(j<0?11:7));
    // the medal: a milled rim, a sunk field and a star of ten facets that stands out of it
    const R=20*s,hot=[.5,.28,.1][t-DROP]??0,c=cos(-ang),e=sin(-ang),box=ceil(R+3),LX=-.6,LY=-.8,S36=sin(PI/5);
    const star=(a,d)=>{const k=round(a/(TAU/5)),q=a-k*TAU/5,A=abs(q);return d<13.4*5.6*S36/(5.6*sin(PI/5-A)+13.4*sin(A))?[k*TAU/5-PI/2+(q<0?-1:1)*1.02,q]:null;};
    for(let j=-box;j<=box;j++)for(let i=-box;i<=box;i++){
      const u=i/s/turn,v=j/s,x=u*c-v*e,y=u*e+v*c,d=hypot(x,y);if(d>21.6)continue;
      const px=round(MX)+i,py=round(MY)+j,l=(x*LX+y*LY)/(d+1e-6),a=atan2(x,-y);let q;
      if(d>19.6)q=0;
      else if(d>15.4){const h=(d-17.5)/2.1;q=8+4.2*l*(h>0?1:-.55)+(1-abs(h))*1.6+((a*18/PI%1+1)%1<.5?.7:-.5);}
      else if(d>14.3)q=3.2;
      else{
        const on=star(a,d);
        if(on)q=9+4.4*(cos(on[0])*LX+sin(on[0])*LY)+(abs(on[1])<.07&&d>2?1.4:0);
        else{const sx=x-1.5,sy=y-1.7;q=star(atan2(sx,-sy),hypot(sx,sy))?3.6:6.4+1.8*l+(grain(x*2+90,y*2+P.u)-.5)*1.4;}
      }
      if(d<19.6)q=mix(q+gleam(px,py)*3.6,13.4,hot);
      put(px,py,gold(q));if(px>3&&px<W-4)calm[py*W+px]=1;
    }
    for(const g of P.glints){
      const k=(t-g.t0)/g.life;if(k<=0||k>=1)continue;const L=g.size*sin(PI*k);
      for(const [a,b,m] of [[1,0,.7],[-1,0,.7],[0,1,1],[0,-1,1]])for(let i=0;i<=L*m;i++)put(MX+g.x+a*i,MY+g.y+b*i,gold(14-5*i/L/m));
    }
    shine(MX,MY,54,t<DROP+7?.32+.6*exp(-(t-DROP)/2.2):.32);
  }
  for(let j=lit[1];j<=lit[3];j++)for(let i=lit[0];i<=lit[2];i++){
    const o=j*W+i,v=glow[o]&&!calm[o]&&min(1,glow[o])*shown*smooth(0,12,min(i,W-1-i,j,H-1-j));if(v>.012)f.light[o]=round(54*v)|round(18*v)<<8|round(v)<<16;
  }
  if(shown<1){const x0=max(0,X0-40);for(let j=TOP-12;j<TOP+PH+30;j++)for(let i=x0;i<W;i++){const o=j*W+i,c=f.color[o];if(c)f.color[o]=(c&0xffffff|round((c>>>24)*shown)<<24)>>>0;}}
  return f;
}
