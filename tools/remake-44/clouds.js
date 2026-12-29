// A second drawing of weather/clouds, twice as fine, from its own code: nothing is scaled up from the old frames.
// Kept from the original: a bright full moon high on the right, clouds at three distances that drift to the right, form and
// thin away, silver tops, dark flat bellies, edges that flare by the moon; the night blues; three hundred and sixty frames that
// join.
// New: a cloud is a heap of swelling rounds with a depth, a thickness and a side that is turned to the moon. New heads push out
// of it and sink back, its upper part runs ahead of its foot, and it comes and goes as cloud does, thickening out of shreds and
// fraying into them. All its light is the moon's: what faces the moon is silver, thin places near it glow as light comes
// through them, thick ones put it out, and the halo in the air wanes while a cloud stands before the disc.
import {clamp,dice,grain,keep,mix,smooth} from '../remake-1/relief-forge.js';
import {over,ramp} from '../remake-2/quiet-ink.js';

const W=640,H=360,LOOP=360,MX=504,MY=104,MR=24,{sin,cos,floor,ceil,round,min,max,abs,sqrt,exp,PI}=Math,TAU=PI*2;
const wrap=(v,m)=>((v%m)+m)%m;
const INK=ramp('#0c0c18 #111221 #16172a #1d1e35 #232540 #2c304d #363a5a #454a6d #545a80 #6a7197 #8088ae #9ea6c8 #bcc4e2 #d7dcf1 #f2f4ff');

// ---- far to near: how many, how wide, how tall, where the foot is, cells a frame, how dense, darkest and lightest ink
const LAYERS=[
  {n:7,w:[86,150],h:[15,23],y:[58,138],v:[.24,.32],dense:.78,low:4.2,span:.68},
  {n:6,w:[130,210],h:[23,34],y:[136,222],v:[.5,.64],dense:1,low:2.6,span:.9},
  {n:5,w:[190,300],h:[34,50],y:[226,318],v:[.86,1.08],dense:1,low:1.5,span:1},
];
const plan=keep(seed=>LAYERS.map((L,j)=>{
  const o=dice(seed*19,j),t0=o(),x0=o();
  return Array.from({length:L.n+(j===1?1:0)},(_,i)=>{
    const q=dice(seed*19+j,10+i),cross=j===1&&i===L.n,w=cross?q.in(150,176):q.in(...L.w),h=cross?q.in(27,32):q.in(...L.h),v=cross?q.in(.78,.88):q.in(...L.v),life=q.in(312,350),rounds=[];
    // one of the middle ones always passes the moon: it forms on its left and is gone on its right
    const born=floor(cross?q()*LOOP:(t0+i/L.n+q.in(-.05,.05))*LOOP),y=cross?MY+q.in(12,22):mix(L.y[0],L.y[1],((i*.618+x0)%1+q.in(0,.15))%1),x=cross?MX-v*life*.5+q.in(-8,8):-90+((x0+i*.7549)%1)*620;
    // the foot, then the heads heaped on its middle, then buds that push out of either
    const m=max(4,round(w/(h*.72)));
    for(let k=0;k<m;k++){const f=(k+.5)/m+q.in(-.03,.03),s=sin(PI*clamp(f)),r=h*(.36+.36*s)*q.in(.82,1.2);rounds.push({x:w*(f-.5),y:-r*q.in(.25,.5),r,z:q.in(-.2,.2)*h,late:abs(f-.5)*110+q.in(0,26),soon:abs(f-.5)*90+q.in(0,40),p:q()*TAU});}
    for(let k=0;k<round(m*.75);k++){const f=q.in(.2,.8),s=sin(PI*f)**1.4,r=h*q.in(.4,.72)*(.55+.45*s);rounds.push({x:w*(f-.5),y:-h*(.35+.6*s)*q.in(.8,1.1),r,z:q.in(-.35,.35)*h,late:20+abs(f-.5)*80+q.in(0,50),soon:q.in(10,70),p:q()*TAU});}
    const hosts=rounds.length;
    for(let k=0;k<round(m*2.3);k++){const a=-PI*q.in(.08,.92);rounds.push({host:floor(q()*hosts),dx:cos(a),dy:sin(a),r:h*q.in(.17,.36),z:q.in(0,.45)*h,at:q(),turns:q()<.5?2:3,p:q()*TAU});}
    return {x,y,w,h,v,life,born,rounds,u:q()*256,s:q()*256};
  });
}));

// ---- the moon: a round of its own, seas and pits in it, once for all
const MOON=(()=>{
  const out=[];
  for(let j=-MR;j<MR;j++)for(let i=-MR;i<MR;i++){
    const x=i+.5,y=j+.5,d=sqrt(x*x+y*y)/MR;if(d>1)continue;let t=13.9-1.2*d**4-(d>.94?1:0)-.8*(grain(x*1.6+9,y*1.6+70)-.5);
    for(const [a,b,r,k] of [[-9,-4,7.5,3.2],[-2,-9,4.5,2.2],[7,8,6.4,3],[10,-9,4.2,2.4],[-6,8,4,1.6],[2,1,3.2,1.2]]){const e=sqrt((x-a)**2+(y-b)**2)+3.4*(grain(x*2.1+60,y*2.1+20)-.5);if(e<r)t-=k*(e>r-1.3?.55:1);}
    for(const [a,b,r] of [[-14,6,2.4],[3,15,2.6],[15,1,2],[1,-16,1.8],[-2,3,1.6]]){const e=sqrt((x-a)**2+(y-b)**2);if(e<r)t-=x-a+y-b<0?2.4:.4;else if(e<r+1&&x-a+y-b>0)t+=.8;}
    out.push([i,j,clamp(round(t),8,14)]);
  }
  return out;
})();

// ---- a tray to heap one cloud in: how near, which way it is turned, how thick
const TW=460,TH=170,deep=new Float32Array(TW*TH),nx=new Float32Array(TW*TH),ny=new Float32Array(TW*TH),thick=new Float32Array(TW*TH),bx=new Float32Array(TW*TH),by=new Float32Array(TW*TH),met=new Uint32Array(TW*TH);let turn=0;
// moonlight by the distance from the moon, and what is let through by a thickness, looked up
const NEAR=Float32Array.from({length:800},(_,d)=>exp(-d/64)),POWER=Float32Array.from({length:800},(_,d)=>.58+.66*exp(-d/170)),PASS=Float32Array.from({length:1025},(_,i)=>exp(-i/128)),pass=v=>v>=8?0:PASS[floor(v*128)];

export function render(n,seed=7){
  const f={w:W,h:H,color:new Uint32Array(W*H),light:new Uint32Array(W*H)},t=wrap(floor(n),LOOP),P=plan(seed),open=new Float32Array(4*MR*MR).fill(1);
  for(const [i,j,c] of MOON)f.color[(MY+j)*W+MX+i]=INK[c];

  const cloud=(L,g)=>{
    const age=wrap(t-g.born,LOOP);if(age>=g.life)return;
    const X=g.x+g.v*age,left=floor(X-g.w/2-g.h*.85),top=floor(g.y-g.h*2.15),wide=min(TW,ceil(g.w+g.h*1.9)),high=min(TH,ceil(g.y-top+5)),all=smooth(0,90,age)*smooth(g.life,g.life-95,age);if(all<=.01||left>=W||left+wide<=0)return;
    const soft=g.h*.42,x0=max(0,-left),x1=min(wide,W-left),y0=max(0,-top),y1=min(high,H-top);
    // the air in it is uneven: every place is looked up a little aside, and that wanders. Only places that are met are worked out
    turn++;const meet=(o,x,y)=>{met[o]=turn;deep[o]=-1e3;thick[o]=nx[o]=ny[o]=0;const u=(x*2.1+g.u*4)*.5,v=y*1.25+g.s,a=grain(u+age*.05,v),b=grain(x*5.3+g.s*3,y*5.9-age*.12);bx[o]=((a-.5)*.4+(b-.5)*.2)*g.h;by[o]=((grain(u+90,v-age*.07)-.5)*.34+(b-.5)*.24)*g.h;};
    const put=(cx,cy,r,z,k)=>{
      if(k<=.02||r<1)return;const px=cx-left,py=cy-top,e=r+g.h*.2,rr=r*r,back=z-g.h*1.1*smooth(.4,0,k);
      for(let y=max(y0,floor(py-e));y<min(y1,py+e);y++)for(let x=max(x0,floor(px-e));x<min(x1,px+e);x++){
        const o=y*TW+x;if(met[o]!==turn)meet(o,x,y);const dx=x+.5-px+bx[o],dy=y+.5-py+by[o],q=rr-dx*dx-dy*dy;if(!(q>0))continue;const s=sqrt(q);thick[o]+=s*k;
        // where two rounds meet they run into each other; one that is only forming or fraying stands back
        const w=clamp(.5+(s+back-deep[o])/soft);if(w<=0)continue;deep[o]=max(deep[o],s+back);nx[o]+=(dx/r-nx[o])*w;ny[o]+=(dy/r-ny[o])*w;
      }
    };
    const lean=(age/g.life-.45)*.55,at=[];
    for(const b of g.rounds){
      if(b.host===undefined){const k=smooth(b.late,b.late+80,age)*smooth(g.life-b.soon,g.life-b.soon-85,age),r=b.r*(.8+.2*k)*(1+.07*sin(age*.031+b.p));at.push([X+b.x-b.y*lean,g.y+b.y*(.8+.2*k),r,k]);put(X+b.x-b.y*lean,g.y+b.y*(.8+.2*k),r,b.z,k);continue;}
      // a bud grows out of its host, stands on it as a head for a while, and sinks back
      const c=(age/g.life*b.turns+b.at)%1,s=sin(PI*c),[hx,hy,hr,k]=at[b.host],e=hr*(.55+.5*smooth(0,.6,c));put(hx+b.dx*e,hy+b.dy*e,b.r*s**.7,b.z,k*min(1,s*1.6));
    }
    const K=2.7/g.h,foot=g.y-top;
    for(let y=y0;y<y1;y++)for(let x=x0;x<x1;x++){
      const o=y*TW+x;if(met[o]!==turn||thick[o]<=0)continue;
      const sx=left+x,sy=top+y,m=grain((x+g.u)*3.1,(y+g.s)*3.7+age*.05),belly=foot+1.5*sin((x+g.u)*.09)+2.4*(m-.5)-y;if(belly<-3)continue;
      const T=thick[o]*K*smooth(-3,2,belly),body=1-pass(T*2.1);let a=clamp((body-(.3+.45*(1-all))*m)*1.7);if(a<.1)continue;
      const dx=MX-sx,dy=MY-sy,d=sqrt(dx*dx+dy*dy)+1,near=NEAR[d|0],power=POWER[d|0],nz=sqrt(max(0,1-nx[o]**2-ny[o]**2)),face=max(0,(nx[o]*dx+ny[o]*dy)/d+.1*nz);
      // moonlight on what is turned to it; its own light in thin places close to the moon; the foot in the dark
      const bump=m-grain((x+g.u)*3.1+dx/d*5,(y+g.s)*3.7+age*.05+dy/d*5);
      let q=L.low+2.6*max(0,-ny[o])+.6*nz+10.5*power*face*(.62+.38*face)*(.3+.7*smooth(-2,g.h*.6,belly))+(11*near+1.6*power)*pass(T*1.7)+4.2*bump*(.4+face)-1.8*smooth(g.h*.42,0,belly);
      q=L.low+(q-L.low)*L.span;a=min(1,ceil(a*6)/6)*L.dense;
      over(f.color,sy*W+sx,INK[clamp(round(q),0,14)],a);
      const i=sx-MX+MR,j=sy-MY+MR;if(i>=0&&j>=0&&i<2*MR&&j<2*MR)open[j*2*MR+i]*=1-a;
    }
  };
  LAYERS.forEach((L,j)=>{for(const g of P[j])cloud(L,g);});

  // ---- the halo: as strong as the disc is free, and held back by the cloud it falls on
  let free=0;for(const [i,j] of MOON)free+=open[(j+MR)*2*MR+i+MR];free=.3+.7*free/MOON.length;
  for(let y=max(0,MY-150);y<min(H,MY+150);y++)for(let x=max(0,MX-150);x<min(W,MX+150);x++){
    const d=sqrt((x+.5-MX)**2+(y+.5-MY)**2);if(d>150)continue;const o=y*W+x,disc=d<MR,a=disc?1-open[(y-MY+MR)*2*MR+x-MX+MR]:(f.color[o]>>>24)/255;
    const k=(.42*(1-d/150)**2+.58*max(0,1-d/64)**1.6)*free*(1-.55*a)*(disc?.35+.65*a:1),q=round(k*14)/14;if(q>0)f.light[o]=round(20*q)|round(20*q)<<8|round(50*q)<<16;
  }
  return f;
}
