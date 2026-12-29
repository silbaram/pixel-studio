// A second drawing of status/haste, twice as fine, from its own code: nothing is scaled up from the old frames.
// Kept from the original: someone (who is not drawn) runs to the right; striped after-images stream out behind, speed lines
// with a bright head and a dotted tail whip past, dust comes off the heels, the leading edge catches the wind; the violet to
// white of it, the grey of the dust, its place and size; thirty-six frames that join, a foot down on every sixth.
// New: three speeds tell the run. An after-image is shed with every step and left where it was, so it slides back, leans, and
// comes apart band by band into the streaks it ends as. Light goes by four times as fast. The dust alone is heavy: the heel
// throws it, it is braked at once, rolls, swells and hangs there, while grit flies low and skips.
// `halves` gives what is behind the body and what is in front of it apart; `render` puts the one over the other.
import {clamp,dice,grain,keep,mix,smooth} from '../remake-1/relief-forge.js';
import {over,ramp} from '../remake-2/quiet-ink.js';

const W=200,H=112,LOOP=36,CX=128,FEET=96,TALL=76,STEP=6,{sin,floor,ceil,round,min,max,abs,sqrt,exp,PI}=Math;
const BLUE=ramp('#4c25ab #773ae4 #5b6cff #5eb0ff #a3dcff #ccf6ff #ffffff'),blue=v=>BLUE[clamp(round(v),0,6)];
const DUST=ramp('#39323f #5d5463 #8a8090 #b3aab8 #dbd5de'),dust=v=>DUST[clamp(round(v),0,4)];
// the light it gives, taken from its own ink; little red in it, so it does not bleach a pale ground
const LAMP=[(BLUE[3]&255)*.128,(BLUE[3]>>>8&255)*.193,(BLUE[3]>>>16&255)*.251];
const wrap=(v,m)=>((v%m)+m)%m;
// the one who runs, every second row: how far in it begins, then how light it is, in three steps
const BODY='l111 k13331 j1333311 j1333111 j13331221 j13212221 j1111121 h11113331211 g1333213222121 g13332122222121 g13322212222121 g1332212222211 f1333212222111 f1332212211111 f1332111111111 e1112212221111 e1311211111111 e1121113331111 f1122133221111 f1222133221121 f12222122211221 g1222132212221 h1211122122211 h1132122122211 h1321322122211 i11132212221 i133322122221 i133322122221 j13322112221 i131111121111 i133222122221 i13322212221 i13322122221 i13222122221 i13222122221 h11321111211111 h131133331222221 i1111111111111'.split(' ').map(r=>({at:r.charCodeAt(0)-97,tone:[...r.slice(1)].map(Number)}));
// where it begins and ends on every row, with the steps between two rows drawn out
const side=k=>Float32Array.from({length:TALL},(_,y)=>{const v=clamp((y-.5)/2,0,37),j=min(36,floor(v)),at=j=>2*(BODY[j].at+(k?BODY[j].tone.length:0))-24-k;return mix(at(j),at(j+1),v-j);});
const LEFT=side(0),RIGHT=side(1),FAR=RIGHT.map((_,y)=>max(...RIGHT.subarray(max(0,y-5),y+6))),BOW=FAR.map((_,y)=>{let v=0,c=0;for(let i=-8;i<=8;i++)if(FAR[y+i]!==undefined){const k=9-abs(i);v+=FAR[y+i]*k;c+=k;}return v/c;});
// how light the body is at a point, between those steps
const cell=(j,i)=>{const r=BODY[clamp(j,0,37)];return r.tone[i-r.at]??1;};
const shade=(x,y)=>{const u=x/2-.25,v=y/2-.25,i=floor(u),j=floor(v),a=u-i,b=v-j;return mix(mix(cell(j,i),cell(j,i+1),a),mix(cell(j+1,i),cell(j+1,i+1),a),b);};

const rise=new Float32Array(W*H);
const plan=keep(seed=>{
  const q=dice(seed,83);
  return {
    // four after-images, each cut into bands that let go in their own time
    ghosts:Array.from({length:4},()=>Array.from({length:20},()=>({long:q.in(.3,1),slip:q.in(-.16,.16),eat:q.in(.8,1.2)}))),
    lines:Array.from({length:18},(_,i)=>{const near=i%4===3;return {near,t0:(i*7%18+q.in(0,.8))*2,v:q.in(11,15.5),y:near?FEET-q.in(9,46):FEET-3-(i*5%18+q.in(.1,.9))/18*82,x:CX+q.in(20,54),long:q.in(24,48)*(near?.8:1),fat:q()<.45};}),
    smear:Array.from({length:TALL>>1},()=>({cyc:[9,12,18][floor(q()*3)],at:q.in(0,18),long:q.in(5,15),v:q.in(3.4,5.4)})),
    puffs:Array.from({length:24},(_,i)=>({step:i>>2,x:q.in(-4,3),push:q.in(12,34)*(1-(i&3)*.12),v:q.in(.9,1.6),up:q.in(4,17),r:q.in(4.4,7.6)*(1-(i&3)*.09),late:(i&3)*.8,life:q.in(25,37),roll:q.in(.03,.07)*(q()<.5?-1:1),u:q()*256,w:q()*256})),
    grit:Array.from({length:18},(_,i)=>({step:i%6,x:q.in(-3,3),vx:q.in(2.6,6),vy:q.in(1.3,3.1),big:q()<.35,life:q.in(11,19),near:q()<.5})),
  };
});

export function halves(n,seed=4){
  const t=wrap(floor(n),LOOP),P=plan(seed);
  const make=()=>({w:W,h:H,color:new Uint32Array(W*H),light:new Uint32Array(W*H)}),back=make(),front=make(),glow=new Float32Array(W*H);
  const put=(f,x,y,c,a=1)=>{x=floor(x);y=floor(y);if(x<3||y<2||x>W-4||y>H-3)return;a=min(1,a)*smooth(2,20,min(x,W-1-x));if(a>.03)over(f.color,y*W+x,c,a);};
  const shine=(x,y,r,power,wide=1)=>{
    for(let j=max(1,floor(y-r));j<=min(H-2,ceil(y+r));j++)for(let i=max(1,floor(x-r*wide));i<=min(W-2,ceil(x+r*wide));i++){const q=((i+.5-x)/wide)**2+(j+.5-y)**2;if(q<r*r){const k=1-sqrt(q)/r,o=j*W+i;glow[o]=max(glow[o],k*k*power);}}
  };
  const foot=step=>CX+(step&1?6:-14),TOP=FEET-TALL;

  // the after-images, the oldest first: a body, then bands of it, then only streaks
  const alive=P.ghosts.map((bands,g)=>({bands,age:wrap(t-g*9,LOOP)})).filter(g=>g.age<28).sort((a,b)=>b.age-a.age);
  for(const {bands,age} of alive){
    const u=age/28,X=CX-3.5*age,open=smooth(0,.09,u),gone=1-smooth(.74,1,u),on=u<.4?3:u<.68?2:1;
    for(let y=0;y<TALL;y++){
      const b=y>>2,s=bands[b],row=y&3;if(row>=on)continue;
      const lean=(TALL*.6-y)*.13*u,l=LEFT[y],r=RIGHT[y],out=smooth(.3,1.05,u-s.slip),x0=X+l+lean-40*out*s.long,x1=X+r+lean+1-(r-l)*.95*min(1,smooth(.42,1,u-s.slip)*s.eat);
      if(x1-x0<2)continue;
      for(let x=ceil(x0);x<x1;x++){
        const v=(x-x0)/(x1-x0),i=x-X-lean,tail=i<l-1,lit=tail?2:shade(i+24,y);
        if((tail&&v<.5*out||u>.68&&v<.4)&&x+b&1)continue;
        put(back,x,TOP+y,blue(tail?4-3.6*u-1.6*(1-v):(lit-1.9)*(1.75-u)+4.6-4.1*u),open*gone*(tail?.75:.96-.2*u));
      }
    }
    if(u<.8)shine(X-8*u,TOP+34,34,.32*(1-u)*open);
  }

  // the edge it leaves behind frays into short strokes
  P.smear.forEach((s,k)=>{
    const a=wrap(t+s.at,s.cyc);if(a>7)return;const y=k*2,x=CX+LEFT[y]-1-s.v*a,L=s.long*smooth(-1,2,a);
    for(let i=0;i<L;i++){if(i>L*.5&&i&1)continue;put(back,x-i,TOP+y,blue(5.4-2.6*i/L-a*.2),(1-a/8)*(1-.6*i/L));}
  });

  // the light that goes by: a bright head to the left, a body, a dotted tail
  for(const s of P.lines){
    const a=wrap(t-s.t0,LOOP),x=s.x-s.v*a;if(x<-60||a>17)continue;
    const f=s.near?front:back,L=s.long*smooth(-1,4,a),k=smooth(-.6,2.4,a)*smooth(2,34,x+L*.4);if(k<.05)continue;
    for(let i=0;i<L;i++){
      const v=i/L;if(v>.5&&i%3===2||v>.75&&i&1)continue;
      put(f,x+i,s.y,blue(i<3?6:6-3.4*v),k*(1-v*.8)*(s.near?.8:1));if(s.fat&&v<.55)put(f,x+i+3,s.y+1,blue(3.8-2*v),k*(1-v)*.9);
    }
    shine(x+4,s.y,9,.42*k,1.8);
  }

  // the wind on the leading edge: a bow of it is pressed against the chest, parts, and slides off over the head and past the knees
  for(const a of [t%18,t%18+18]){
    const p=a/27;if(p>=1)continue;const far=4+46*p**1.15,near=max(0,far-13-14*p),k=smooth(0,.12,p)*(1-smooth(.7,1,p)),off=8*(1-p)**2.4;
    for(let y=0;y<TALL-4;y++){
      const d=abs(y-31)*(y<31?1.35:1);if(d>far||d<near)continue;
      const v=(far-d)/(far-near+.01),x=CX+BOW[y]+2+off-off*.8*(d/far)**2;
      put(front,x,TOP+y,blue(6-3*v),k*(1-.75*v));if(v<.7)put(front,x-1,TOP+y,blue(4.4-2*v),k*(.75-v));
    }
    shine(CX+20,TOP+31-far*.7,12,.34*k);shine(CX+20,TOP+31+far,12,.3*k);
  }

  // the dust: thrown, braked, rolling, swelling, then worn through by holes. All the puffs make one bank, lit from above
  rise.fill(0);
  for(const s of P.puffs)for(const a of [wrap(t-s.step*STEP-s.late,LOOP),wrap(t-s.step*STEP-s.late,LOOP)+LOOP]){
    if(a>=s.life)continue;
    const u=a/s.life,x=foot(s.step)+s.x-s.push*(1-exp(-a*.24))-s.v*a,y=FEET-1-s.up*(1-exp(-a*.13))+s.up*.3*u*u,r=s.r*(.45+.95*(1-exp(-a*.12))),c=Math.cos(s.roll*a),d=sin(s.roll*a),worn=1.05*smooth(.25,1,u);
    for(let j=max(2,floor(y-r));j<=min(FEET+1,ceil(y+r));j++)for(let i=max(2,floor(x-r*1.2));i<=ceil(x+r*1.2);i++){
      const p=(i+.5-x)/(r*1.2),q=(j+.5-y)/(r*.88),m=1-p*p-q*q;if(m<=0)continue;
      const g=grain(s.u+(p*c-q*d)*r*4.2,s.w+(p*d+q*c)*r*4.2),h=(sqrt(m)*1.05+(g-.62)*1.35-worn)*min(8,r),o=j*W+i;if(h>rise[o])rise[o]=h;
    }
  }
  for(let j=FEET-44;j<FEET+2;j++)for(let i=2;i<CX+16;i++){
    const o=j*W+i,h=rise[o];if(h<.7)continue;
    const e=(rise[o+W]-rise[o-W])*.24+(rise[o-1]-rise[o+1])*.1;put(back,i,j,dust(1.9+clamp(e,-1.1,1.5)+.07*h),h<1.7?.5:.88);
  }
  for(const s of P.grit){
    const a=wrap(t-s.step*STEP,LOOP);if(a>=s.life)continue;
    // up and over once, then a low skip
    const g=.34,T=2*s.vy/g,b=a<T?a:a-T,vy=a<T?s.vy:s.vy*.42;if(a>=T&&b>2*vy/g)continue;
    const x=foot(s.step)+s.x-s.vx*a*(a<T?1:.92),y=FEET-1-vy*b+.5*g*b*b,f=s.near?front:back;
    put(f,x,y,DUST[4]);if(s.big){put(f,x+1,y,DUST[2]);put(f,x,y+1,DUST[1]);}else put(f,x+1,y,DUST[1],.8);
  }
  shine(CX-14,FEET-38,40,.3,1.1);shine(CX+20,FEET-44,18,.26+.05*sin(PI*t/6));
  for(let j=1;j<H-1;j++)for(let i=1;i<W-1;i++){
    const o=j*W+i,v=glow[o]&&min(.9,glow[o])*smooth(0,12,min(i,W-1-i,j,H-1-j));if(v>.012)front.light[o]=round(LAMP[0]*v)|round(LAMP[1]*v)<<8|round(LAMP[2]*v)<<16;
  }
  return {back,front};
}
export function render(n,seed=4){
  const {back,front}=halves(n,seed),color=back.color;
  for(let o=0;o<W*H;o++){const c=front.color[o];if(c)over(color,o,(c|0xff000000)>>>0,(c>>>24)/255);}
  return {w:W,h:H,color,light:front.light};
}
