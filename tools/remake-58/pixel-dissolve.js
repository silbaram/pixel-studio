// A second drawing of transitions/pixel-dissolve, twice as fine, from its own code: nothing is scaled up from the old frames.
// Kept from the original: blocks of three sizes come in in clumps, each with a white outline that cools through the neon pinks
// to black, with glints; all is black; then they go, clump by clump, and the last small ones sparkle away; the grid, the beats,
// the size; sixty-six frames, once.
// New: the clumps grow. The dark starts in a few spots and every block is pushed out from under those already there, in small
// pieces that hurry to their places, stop dead and lock: the outline flashes, the block jumps a little and goes black. When it
// goes, it goes the same way it is made: the pieces nearest the hole let go first, a draught takes them, slowly and then fast,
// and they get smaller by halves until they are single sparks.
// Hidden from frame 24 to frame 35. Outside the sixty-six frames there is nothing at all.
import {dice,grain,keep} from '../remake-1/relief-forge.js';
import {over,ramp} from '../remake-2/quiet-ink.js';

const W=640,H=360,LAST=66,CELL=40,{sin,cos,floor,ceil,round,min,max,hypot,sqrt,PI}=Math,TAU=PI*2;
const NEON=ramp('#1a0516 #3d0a33 #701560 #b0228f #f53cd1 #ff86e6 #ffd2f6 #ffffff'),COVER=ramp('#0b0a10');
const LAMP=[(NEON[4]&255)*.44,(NEON[4]>>>8&255)*.26,(NEON[4]>>>16&255)*.44];
const IN=[.6,18.8],GOING=[34.2,53.4],MAKE=5;

const plan=keep(seed=>{
  const q=dice(seed,419),u=q()*256,v=q()*256,blocks=[];
  const spots=n=>Array.from({length:n},(_,i)=>({x:(i+q.in(.1,.9))/n*W,y:q.in(.06,.94)*H,late:q.in(0,70)})),from=spots(7),holes=spots(6);
  const nearest=(L,x,y,salt)=>{let b=1e9,s=L[0];for(const p of L){const d=p.late+hypot(x-p.x,y-p.y)*(.55+.9*grain(x*.5+u+salt,y*.5+v));if(d<b){b=d;s=p;}}return [b,s];};
  for(let y=0;y<H;y+=CELL)for(let x=0;x<W;x+=CELL){
    const r=q(),n=r<.32?1:r<.74?2:4,s=CELL/n;
    for(let j=0;j<n;j++)for(let i=0;i<n;i++){
      const X=x+i*s,Y=y+j*s,cx=X+s/2,cy=Y+s/2,[a,A]=nearest(from,cx,cy,0),[b,B]=nearest(holes,cx,cy,90),away=(p)=>{const l=hypot(cx-p.x,cy-p.y)||1;return [(cx-p.x)/l,(cy-p.y)/l];};
      blocks.push({x:X,y:Y,s,a:a+(s===40?14:s===10?-12:0)+q.in(-9,9),b:b+(s===40?-14:s===10?12:0)+q.in(-9,9),push:away(A),pull:away(B),star:q()<(s>10?.3:.07),ph:q()*TAU,gx:X+(q()<.5?0:s),gy:Y+(q()<.5?0:s),late:Array.from({length:16},()=>q()),drift:Array.from({length:16},()=>[q.in(-1,1),q.in(-1,1)])});
    }
  }
  // so that the dark grows evenly: by their order, not by their distance
  for(const [k,[lo,hi]] of [['a',IN],['b',GOING]])blocks.slice().sort((p,r)=>p[k]-r[k]).forEach((p,i,l)=>p[k]=lo+(hi-lo)*i/(l.length-1));
  return {blocks};
});

export function render(n,seed=1){
  const t=floor(n),out={w:W,h:H,color:new Uint32Array(W*H),light:new Uint32Array(W*H)},ink=out.color;
  if(!(t>=0&&t<LAST))return out;
  const P=plan(seed),black=COVER[0],stars=[],loose=[];
  const put=(x,y,c,k=1)=>{x=floor(x);y=floor(y);if(x>=0&&y>=0&&x<W&&y<H&&k>.03)over(ink,y*W+x,c,min(1,k));};
  const glow=new Float32Array(W*H),shine=(x,y,r,power,wide=1)=>{
    for(let j=max(0,floor(y-r));j<=min(H-1,ceil(y+r));j++)for(let i=max(0,floor(x-r*wide));i<=min(W-1,ceil(x+r*wide));i++){const q=((i+.5-x)/wide)**2+(j+.5-y)**2;if(q<r*r){const v=power*(1-sqrt(q)/r)**1.7,o=j*W+i;if(v>glow[o])glow[o]=v;}}
  };
  // a turning star of light: four long rays that taper, four short ones
  const glint=(x,y,L,a,A,B,k=1)=>{
    if(L<1.5)return;
    for(let r=0;r<8;r++){const q=r&1,l=q?L*.4:L,c=cos(a+r*TAU/8),s=sin(a+r*TAU/8);for(let d=0;d<=l;d+=.7){const u=d/l,w=(q?.9:1.9)*(1-u)*min(1,L/12);for(let e=-w;e<=w;e+=.7)put(x+c*d-s*e,y+s*d+c*e,u<.45?A:B,k*(1-u*.4));}}
    shine(x,y,6+L*1.5,.8*k);
  };
  const box=(x,y,s,fill,rim,w=1)=>{x=round(x);y=round(y);s=max(1,round(s));for(let j=max(0,y);j<min(H,y+s);j++)for(let i=max(0,x);i<min(W,x+s);i++){const e=min(i-x,j-y,x+s-1-i,y+s-1-j);if(rim&&e<w)ink[j*W+i]=rim;else if(fill)ink[j*W+i]=fill;}};
  for(const b of P.blocks){
    const g=t-b.a,h=t-b.b;if(g<0)continue;
    if(h<0){
      const lock=g-MAKE;
      if(lock>7)box(b.x,b.y,b.s,black);
      else if(lock>=0){
        // locked: it jumps, its outline burns and cools, and its heart goes black
        const up=lock<2.4?(b.s>10?3:1.5)*sin((lock+.4)/2.8*PI):0,c=[7,7,6,5,4,3,2,1][floor(lock)];
        loose.push([0,b.x-up,b.y-up,b.s+2*up,lock<1.4?NEON[2]:lock<3?NEON[1]:lock<4.6?NEON[0]:black,NEON[c],b.s>10&&lock<4?2:1]);
        if(lock<5)shine(b.x+b.s/2,b.y+b.s/2,b.s*.8+14,.6*(1-lock/5));if(b.star&&lock<6)stars.push([b.gx,b.gy,(b.s>20?32:b.s>10?18:11)*sin((lock+.4)/6.4*PI)**.7,b.ph+lock*.08]);
        if(up)box(b.x,b.y,b.s,black);
      }else{
        // the pieces come out from under the clump, one after another, and stop dead
        const m=b.s===40?4:2,z=b.s/m;
        for(let i=0;i<m*m;i++){
          const at=b.late[i]*1.9,w=(g-at)/2.9;if(w<=0)continue;
          const k=min(1,w),e=(1-k)**2.2,d=(b.s*.7+24)*e,x=b.x+(i%m)*z-b.push[0]*d,y=b.y+(i/m|0)*z-b.push[1]*d,S=z*(.45+.55*k);
          loose.push([1,x+(z-S)/2,y+(z-S)/2,S,NEON[k<1?3:2],NEON[k<1?6:5],1]);
        }
        shine(b.x+b.s/2,b.y+b.s/2,b.s*.6+10,.32*g/MAKE);
      }
      continue;
    }
    // going: a rim lights up, then piece after piece lets go, those by the hole first
    const m=b.s===40?4:2,z=b.s/m,life=b.s===10?8.5:11.5;if(h>life+3.4)continue;
    for(let i=0;i<m*m;i++){
      const px=(i%m+.5)/m-.5,py=((i/m|0)+.5)/m-.5,at=1.1+1.5*(px*b.pull[0]+py*b.pull[1]+.6)+b.late[i]*.7,w=h-at,x=b.x+(i%m)*z,y=b.y+(i/m|0)*z;
      if(w<=0){box(x,y,z,h>.8?NEON[0]:black,h>.4?NEON[h>1.6?6:4]:0);continue;}
      const k=w/life;if(k>=1||t>=63)continue;
      const go=.5*w+.32*w*w,X=x+z/2+(b.pull[0]*.75+b.drift[i][0]*.5+.25)*go,Y=y+z/2+(b.pull[1]*.6+b.drift[i][1]*.4-.55)*go,S=k<.22?z:k<.45?z/2:k<.72?z/4:1.6;
      loose.push([2,X-S/2,Y-S/2,S,S>4?NEON[k<.12?1:k<.3?2:3]:NEON[k>.72&&(floor(w*1.5)+i&1)?7:k<.6?5:4],S>4?NEON[k<.3?7:6]:0,1]);
      if(k<.4&&i%3===0)shine(X,Y,z+8,.42*(1-k));
      if(k>.6&&k<.95&&(i*7+floor(b.ph*9))%17===0)stars.push([X,Y,11*sin((k-.6)/.35*PI),b.ph]);
    }
    if(b.star&&h<7)stars.push([b.gx,b.gy,(b.s>20?30:b.s>10?17:10)*sin((h+.3)/7.3*PI)**.7,b.ph-h*.08]);
  }
  for(const o of [0,1,2])for(const l of loose)if(l[0]===o)box(l[1],l[2],l[3],l[4],l[5],l[6]);
  for(const [x,y,l,a] of stars)if(t<63)glint(x,y,l,a,NEON[7],NEON[4]);
  for(let o=0;o<glow.length;o++){const v=min(1,glow[o]);if(v>.01)out.light[o]=round(LAMP[0]*v)|round(LAMP[1]*v)<<8|round(LAMP[2]*v)<<16;}
  return out;
}
