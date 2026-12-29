// The second version of remake-37/alert.js (ui/exclamation): the same gold !, the same hops and the same times.
// Kept from it: the place over the head, the spring of the foot, the squash and the stretch, the cut gold and its gleam,
// the two sets of surprise lines, the size, the colours; 42 frames.
// New: the stroke and the dot never touch. Two clear cells or more lie between their dark lines in every frame, on the
// hardest landing too, where the stroke is held up by as much as it is pressed. The burst ends by itself: the pieces go
// out one after another, each thinner and darker until its last sliver is gone, and the last frame is empty, light and all.
import {clamp,dice,keep,smooth} from '../remake-1/relief-forge.js';
import {ramp} from '../remake-2/quiet-ink.js';

const W=168,H=208,LAST=42,CX=84,CY=184,MY=68,FIRST=1.2,SECOND=14.4,FLICK=7.2,POP=33,BREAK=35,{sin,cos,floor,ceil,round,min,max,abs,hypot,exp,sqrt,PI}=Math,TAU=PI*2;
const GOLD=ramp('#2a1405 #432207 #5c3008 #7b450b #9a5a0e #b77413 #d48e18 #e5a422 #f5b92c #facc45 #ffde5e #ffe98d #fff4bc #fffade #ffffff'),gold=v=>GOLD[clamp(round(v),0,14)];

// where the foot of the mark is on every frame: the spring of the original, step by step
const FOOT=(()=>{const list=[-40];let y=-40,v=-420;for(let i=1;i<LAST;i++){if(i<33){v+=(-(y+45)*900-v*14)/30;y+=v/30;}list.push(y);}return list.map(y=>CY+2*y);})();
// how wide and how tall it is, and how far the stroke has drawn away from the dot
const FORM=[[1.24,.3,-4],[.7,1.3,7],[.84,1.16,6],[.98,1.04,1],[1.34,.68,-3],[1.2,.82,-2],[1.02,1,1],[.9,1.12,3],[.95,1.06,2],[1.04,.97,0],[1.02,.98,0]];
const HOP=[[1.12,.88,-1,0],[.9,1.1,3,4],[.95,1.05,2,3],[1.05,.96,-1,0],[1.02,.99,0,0]];
const POPS=[[1.18,.84,-1],[1.3,1.24,2]];
const half=v=>4.8+(-v-20)*.095,DOT=7,DR=6.5,FOOTLINE=-23.4,CLEAR=2.9;

const plan=keep(seed=>{
  const q=dice(seed,43),tick=(long,wide)=>[-1,1].flatMap(s=>[.5,.97,1.42].map((a,i)=>({a:-PI/2+s*(a+q.in(-.05,.05)),long:long*(i===1?1:q.in(.68,.8)),wide:wide*(i===1?1:.86)})));
  return {ticks:[tick(33,2.7),tick(21,2.1)],
    bits:[[-46,-1],[-42,1],[-36,-1],[-30,1],[-25,-1],[-9,1],[-6,-1]].map(([v,s],i)=>({x:s*q.in(1.5,3.5),y:v,far:q.in(17,30),size:q.in(6,9.5),turn:q()*TAU,spin:q.in(-.5,.5),life:[6.3,5,5.7,4.4,6,4.7,5.4][i]+q.in(-.25,.15)}))};
});

export function render(n,seed=3){
  const f={w:W,h:H,color:new Uint32Array(W*H),light:new Uint32Array(W*H)},t=floor(n);
  if(t<0||t>=LAST)return f;
  const P=plan(seed),glow=new Float32Array(W*H),lit=[W,H,0,0],calm=new Uint8Array(W*H);
  const put=(x,y,c)=>{x=floor(x);y=floor(y);if(x>1&&y>1&&x<W-2&&y<H-2){f.color[y*W+x]=c;calm[y*W+x]=1;}};
  const shine=(x,y,far,power)=>{
    const x0=max(1,floor(x-far)),x1=min(W-2,ceil(x+far)),y0=max(1,floor(y-far)),y1=min(H-2,ceil(y+far));
    lit[0]=min(lit[0],x0);lit[1]=min(lit[1],y0);lit[2]=max(lit[2],x1);lit[3]=max(lit[3],y1);
    for(let j=y0;j<=y1;j++)for(let i=x0;i<=x1;i++){const d=(i+.5-x)**2+(j+.5-y)**2;if(d<far*far){const k=1-sqrt(d)/far,v=k*k*power,o=j*W+i;if(v>glow[o])glow[o]=v;}}
  };

  // the surprise lines: out fast, then the inner end catches up with the outer one
  [FIRST,SECOND].forEach((t0,turn)=>{
    const k=(t-t0+.4)/FLICK;if(k<=0||k>=1)return;
    for(const s of P.ticks[turn]){
      const p=cos(s.a),q=sin(s.a),r0=turn?29:27,tip=r0+s.long*(1-(1-k)**3),tail=r0+s.long*k**2.7*.97,L=tip-tail,w=s.wide*(1-k*.45);
      for(const rim of [1.5,0])for(let i=-rim;i<=L+rim;i+=.5){
        const m=clamp(i/L,0,1),r=w*(m>.72?(1-m)/.28:.22+.78*m/.72)+rim;for(let z=-r;z<=r+.01;z+=.5)put(CX+p*(tail+i)-q*z,MY+q*(tail+i)+p*z,rim?GOLD[2]:gold((z*(p<0?-1:1)*(abs(p)>.3?1:-1)>r*.2?8.4:12.8)-3.4*k));
      }
    }
  });

  if(t<BREAK){
    // the mark as a map of cells: 1 the stroke, 2 the dot, 3 the side under both, 4 the dark line round all
    const hop=HOP[t-14],[sx,sy,wish]=FORM[t]??hop??POPS[t-POP]??[1,1,0],gap=max(wish,CLEAR+7+(FOOTLINE+DOT+DR)*sy),Y=FOOT[t]-(hop?.[3]??0),tilt=.28*exp(-t/7.5)*sin(t*26/30)*(t?1:0),p=cos(tilt),q=sin(tilt),hot=[3,2.4,.8][t]??[1.4,2.8][t-POP]??0;
    const w=68,h=104,x0=CX-w/2,y0=round(Y)-94,kind=new Uint8Array(w*h),U=new Float32Array(w*h),V=new Float32Array(w*h);
    for(let j=4;j<h-8;j++)for(let i=8;i<w-8;i++){
      const a=x0+i+.5-CX,b=y0+j+.5-Y,u=(a*p+b*q)/sx,v=(-a*q+b*p)/sy,o=j*w+i,m=v+gap/sy;
      if(hypot(u,v+DOT)<DR){kind[o]=2;U[o]=u;V[o]=v+DOT;}
      else if(m>-49&&m<FOOTLINE&&abs(u)<half(m)-max(0,-46.6-m)*.9-max(0,m-FOOTLINE+1.5)*.9){kind[o]=1;U[o]=u/half(m);V[o]=(m+49)/(FOOTLINE+49);}
    }
    for(let o=w*h-1;o>=0;o--)if(kind[o]===1||kind[o]===2)for(let k=1;k<=3;k++)if(!kind[o+k*w])kind[o+k*w]=3;
    for(let j=2;j<h-2;j++)for(let i=2;i<w-2;i++){const o=j*w+i;if(!kind[o]||kind[o]>3)continue;for(let b=-2;b<=2;b++)for(let a=-2;a<=2;a++)if(a*a+b*b<5&&!kind[o+b*w+a])kind[o+b*w+a]=4;}
    // a gleam slides down the stroke and over the dot between the two beats and the end
    const slide=t>=22&&t<30?Y-60+(t-22)*9:null;
    for(let j=0;j<h;j++)for(let i=0;i<w;i++){
      const o=j*w+i,k=kind[o];if(!k)continue;
      const y=y0+j;let v;
      if(k===4)v=0;
      else if(k===3)v=kind[o+w]===3?4:3;
      else{
        const u=U[o],m=V[o];
        if(k===1)v=(u<-.42?12.6-1.6*m:u>.46?7.2-1.6*m:10.4-1.8*m)+(m<.1?1.8:m>.93?-1.6:0)+(abs(u+.42)<.13?.9:0);
        else{const l=(-.55*u-.75*m)/DR;v=9+3.4*l+(hypot(u+2.2,m+2.6)<1.7?4:0)-(hypot(u,m)>DR-1.4&&l<0?1:0);}
        if(slide!==null&&abs(y-slide+(i-w/2)*.6)<3)v+=2.6;
        v+=hot;
      }
      put(x0+i,y,gold(v));
    }
    shine(CX,Y-30*sy,46,.34+.13*hot);
    if(t<5)shine(CX,CY-84,34,.6*exp(-t/2));
  }else for(const s of P.bits){
    // it bursts: the pieces of the stroke and the dot go out fast, then slow, turning; each wanes to a dark sliver, then to nothing
    const a=t-BREAK+.5,k=a/s.life;if(k>=1)continue;
    const Y=FOOT[t],dx=s.x*2.4,dy=s.y+30,r=hypot(dx,dy)||1,go=s.far*(1-(1-k)**2.2),x=CX+s.x*1.3+dx/r*go,y=Y+s.y*1.1+dy/r*go*.8,e=s.turn+s.spin*a,L=s.size*(1-k)**.62,z0=max(.4,L*.44*abs(cos(s.turn+a*.6))),c=cos(e),d=sin(e),edge=1.5*(1-k)**.5,m=L+edge;
    for(const [l,w,rim] of [[m,z0+edge,1],[L,z0,0]])for(let i=-l;i<=l;i+=.5)for(let z=-w;z<=w;z+=.5)if(abs(i)/l+abs(z)/w<=1)put(x+c*i-d*z,y+d*i+c*z,rim?GOLD[2]:gold((z*c-i*d*.3<0?13:8.6)-6*k*k));
  }
  if(t>=POP+1&&t<LAST-1)shine(CX,MY,48,.7*exp(-(t-POP-1)/2.2)*(1-(t-POP-1)/(LAST-POP-2)));

  for(let j=lit[1];j<=lit[3];j++)for(let i=lit[0];i<=lit[2];i++){
    const o=j*W+i,v=glow[o]&&!calm[o]&&min(1,glow[o])*smooth(0,12,min(i,W-1-i,j,H-1-j));if(v>.012)f.light[o]=round(56*v)|round(18*v)<<8|round(v)<<16;
  }
  return f;
}
