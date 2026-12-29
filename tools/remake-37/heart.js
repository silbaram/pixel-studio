// A second drawing of ui/heart-lost, twice as fine, from its own code: nothing is scaled up from the old frames.
// Kept from the original: a red heart that beats, is struck at the fifth frame, cracks from the notch down to the tip,
// parts in two at the fifteenth and tumbles away, and the empty socket that stays and fades; the place, the size, the
// times, the colours; 45 frames.
// New: the heart is a thick stone, the same one that sits in the health bar. The crack runs in three jumps and the heart
// begins to gape behind it, so it is seen to give way. Each half shows the broken face along its zigzag, and the halves do
// not weigh the same: the left is thrown high and spins, the right turns slowly and drops. They come apart in the air
// into cut splinters. The socket is a hollow, dark under its upper lip and lit along the lower. No ring, no white disc.
import {clamp,dice,keep,mix,smooth} from '../remake-1/relief-forge.js';
import {over,ramp} from '../remake-2/quiet-ink.js';

const W=192,H=176,LAST=45,CX=96,CY=68,HIT=5,CRACK=7,SPLIT=15,SHED=28,{sin,cos,floor,ceil,round,min,max,abs,hypot,exp,sqrt,PI}=Math,TAU=PI*2;
const RED=ramp('#1a0508 #320910 #4a0b12 #6b1019 #8c1420 #b01f27 #d42a2e #ea423c #ff5a4a #ff7a68 #ff9a86 #ffb9a9 #ffd8cc #ffece6 #ffffff'),red=v=>RED[clamp(round(v),0,14)];
const STEEL=ramp('#0d0a14 #141019 #1e1929 #2a2338 #3a3150 #4a4060 #665a84 #857aa6 #aea4c8 #d8d0e8');

// the heart, 38 cells wide and 32 high: how deep a point lies inside it, how high its face stands there, how it is lit
const depth=(u,v)=>{u=abs(u);return max(9.8-hypot(u-9.2,v+6.2),min(-.687*u-.727*(v-16),u<9.2?v+9.5-u*.36:(v+6.2-(u-9.2)*1.058)*.687));};
const swell=(u,v)=>{const k=1-clamp(depth(u,v),0,11)/11;return 10*sqrt(1-k*k);};
const glint=(u,v)=>((u+10.3)*.8-(v+10)*.6)**2/19+((u+10.3)*.6+(v+10)*.8)**2/5<1||hypot(u+15,v+4.6)<1.5;
const flesh=(u,v,p=1,q=0)=>{
  const a=(swell(u-.7,v)-swell(u+.7,v))/1.4,b=(swell(u,v-.7)-swell(u,v+.7))/1.4,x=a*p-b*q,y=a*q+b*p,l=(-.5*x-.62*y+.6)/hypot(a,b,1);
  return 2.8+8*max(0,l)+(l<.2&&x+y>.4?1.3:0);
};

const plan=keep(seed=>{
  const q=dice(seed,42),flip=q()<.5?-1:1,way=[[-10,.6],[-6,-3.4],[-2.4,2.6],[1.4,-2.8],[5.2,2.4],[9,-1.8],[12.4,1.2],[16,0]].map(([v,u],i)=>[v+(i%7?q.in(-.7,.7):0),u*flip]);
  return {way,
    blow:Array.from({length:8},(_,i)=>({a:-PI/2+(i-3.5+q.in(-.3,.3))*.38,far:i%2?q.in(12,18):q.in(6,10),long:i%2?q.in(13,18):q.in(7,10),life:q.in(4,6)})),
    burst:Array.from({length:10},(_,i)=>({s:i%2?1:-1,v:-11+i*2.7+q.in(-.8,.8),a:q.in(-.5,.5),far:q.in(16,34),long:q.in(9,18),life:q.in(4.5,7.5)})),
    chips:Array.from({length:5},(_,i)=>({v:-9+i*4.5+q.in(-1,1),vx:(i%2?1:-1)*q.in(1.2,3),up:q.in(3.6,6),g:q.in(.4,.5),size:q.in(4.5,7),turn:q()*TAU,spin:q.in(-.5,.5),life:q.in(8,11)})),
    // the left half is light and quick, the right heavy and slow
    half:[{s:-1,vx:-q.in(3,3.5),up:q.in(6,6.6),g:.86,spin:-q.in(.17,.2)},{s:1,vx:q.in(2.9,3.3),up:q.in(3.2,3.7),g:.99,spin:q.in(.055,.075)}],
    shed:Array.from({length:12},(_,i)=>({s:i%2,a:(floor(i/2)+q.in(-.3,.3))/6*TAU,far:q.in(8,16),size:q.in(5,9),turn:q()*TAU,spin:q.in(-.5,.5),life:q.in(5.5,9.5)}))};
});
const seam=(way,v)=>{for(let i=1;i<way.length;i++)if(v<=way[i][0]||i===way.length-1){const [a,b]=way[i-1],[c,d]=way[i];return mix(b,d,clamp((v-a)/(c-a),0,1));}};

export function render(n,seed=5){
  const f={w:W,h:H,color:new Uint32Array(W*H),light:new Uint32Array(W*H)},t=floor(n);
  if(t<0||t>=LAST)return f;
  const P=plan(seed),glow=new Float32Array(W*H),lit=[W,H,0,0],hue=new Uint8Array(W*H),calm=new Uint8Array(W*H),hit=t-HIT,part=t-SPLIT;
  const put=(x,y,c,a=1)=>{x=floor(x);y=floor(y);if(x>1&&y>1&&x<W-2&&y<H-2){over(f.color,y*W+x,c,a);calm[y*W+x]=1;}};
  const shine=(x,y,far,power,kind=0)=>{
    const x0=max(1,floor(x-far)),x1=min(W-2,ceil(x+far)),y0=max(1,floor(y-far)),y1=min(H-2,ceil(y+far));
    lit[0]=min(lit[0],x0);lit[1]=min(lit[1],y0);lit[2]=max(lit[2],x1);lit[3]=max(lit[3],y1);
    for(let j=y0;j<=y1;j++)for(let i=x0;i<=x1;i++){const d=(i+.5-x)**2+(j+.5-y)**2;if(d<far*far){const k=1-sqrt(d)/far,v=k*k*power,o=j*W+i;if(v>glow[o]){glow[o]=v;hue[o]=kind;}}}
  };
  const needle=(x,y,a,L,w,c)=>{const p=cos(a),q=sin(a);for(let i=0;i<=L;i+=.6){const k=i/L,r=w*(k>.65?(1-k)/.35:.25+.75*k/.65);for(let z=-r;z<=r+.01;z+=.6)put(x+p*i-q*z,y+q*i+p*z,c(k,z));}};
  // a cut splinter: a light face, a dark face, and a dark line round them
  const splinter=(x,y,a,L,w,v)=>{const p=cos(a),q=sin(a),m=L+1.6,n=w+1.4;for(const [l,k,rim] of [[m,n,1],[L,w,0]])for(let i=-l;i<=l;i+=.5)for(let z=-k;z<=k;z+=.5)if(abs(i)/l+abs(z)/k<=1)put(x+p*i-q*z,y+q*i+p*z,rim?RED[3]:red(z*p-i*q*.3<0?v:v-3.6));};

  // the socket: it lies exactly under the heart, and is all that stays
  const stay=t<34?1:[.86,.7,.54,.4,.28,.16,.08][t-34]??0;
  if(stay&&(hit>=0&&t<9||t>=SPLIT-3))for(let j=-19;j<19;j++)for(let i=-21;i<21;i++){
    const u=i+.5,v=j+.5,e=depth(u,v);if(e<0)continue;
    const under=depth(u,v-4),side=u*.5+v;
    put(CX+i,CY+j,e<1.5?STEEL[0]:e<3.2?STEEL[side>5?8:side>-5?6:5]:STEEL[under<3.6?0:under<6.4?1:2],stay);
  }

  // one piece of the heart, turned by `a` about its own middle: side -1 or 1 of the seam, or 0 for all of it
  const piece=(side,x,y,a,sx,sy,hot,front)=>{
    const p=cos(a),q=sin(a),mid=side*9,box=side?26:25;
    for(let j=-box;j<box;j++)for(let i=-box;i<box;i++){
      const u=(p*(i+.5)+q*(j+.5))/sx+mid,v=(-q*(i+.5)+p*(j+.5))/sy,e=depth(u,v);if(e<0)continue;
      const off=u-seam(P.way,v),into=side?side*off:9;if(into<0)continue;
      let c;
      if(e<1.7||into<1.1)c=RED[0];
      else if(into<4){                                       // the broken face, lit where its zigzag turns up
        const tilt=(seam(P.way,v+.8)-seam(P.way,v-.8))*side;c=red((tilt>0?12:9.4)+hot);
      }else c=red((glint(u,v)?13.4:flesh(u,v,p,q))+hot);
      if(!side&&front>v){
        // the crack, wider the longer it has been open, with one lit lip
        const gape=min(2.6,.8+(front-v)*.075);if(abs(off)<gape)c=RED[abs(off)<gape-.8?0:1];else if(off<0&&off>-gape-1.3)c=red(11.4);
      }
      put(round(x)+i,round(y)+j,c);
    }
  };

  if(part<0){
    // it beats; the blow comes down on the notch; then the crack runs in three jumps, and each jump jars it
    const beat=[1,1.03,1.07,1.05,1.01][t]??1,front=[-20,-20,-5,-4,-3,4.5,5.5,17,17][t-CRACK+1]??-20;
    const [sx,sy,dx,dy]=[[1.14,.84,0,5],[.94,1.08,1,-3],[1.04,.97,-1,2],[1,1,1,0],[1,1,0,0],[1.02,.98,-1,1],[1,1,0,0],[1.05,.97,1,1],[1.08,.96,0,1],[1.06,.98,0,0]][hit]??[beat,beat,0,0];
    for(const s of P.blow){
      const k=(hit+.4)/s.life;if(hit<0||k>=1)continue;
      const d=9+s.far*(1-(1-k)**2.4);needle(CX+cos(s.a)*(d+4),CY-10+sin(s.a)*d,s.a,s.long*(1-k)**.7,1.9*(1-k*.6),g=>red(13.6-4.6*k-3*(1-g)));
    }
    piece(0,CX+dx,CY+dy,0,sx,sy,[3.6,1.8,.6][hit]??0,front);
    shine(CX,CY,44,(.34+.12*(beat-1)/.07)+([.5,.34,.16][hit]??0));if(hit>=0&&hit<4)shine(CX,CY-10,34,.8*exp(-hit/1.6),1);
  }else{
    // the break: needles to both sides off the seam, then slivers, then the two halves on their own ways
    for(const s of P.burst){
      const k=(part+.3)/s.life;if(k>=1)continue;
      const a=(s.s>0?0:PI)+s.a*s.s,d=5+s.far*(1-(1-k)**2.2);needle(CX+seam(P.way,s.v)+cos(a)*d,CY+s.v+sin(a)*d,a,s.long*(1-k)**.7,1.8*(1-k*.6),g=>red(13.6-5*k-3*(1-g)));
    }
    for(const s of P.half){
      if(t>=SHED)break;
      const a=part+.35;piece(s.s,CX+s.s*(9+a*.4)+s.vx*a*(1-a*.012),CY-s.up*a+s.g*a*a/2,s.spin*a*(.6+a*.03),1,1,[2.4,1][part]??0,0);
    }
    for(const s of P.chips){
      const a=part-.8;if(a<0||a>=s.life*.85)continue;const k=a/s.life,L=s.size*(1-k*.75);
      splinter(CX+seam(P.way,s.v)+s.vx*a,CY+s.v-s.up*a+s.g*a*a/2,s.turn+s.spin*a,L,max(1,L*.42*abs(cos(s.turn+a*.45))),12.6-2*k);
    }
    for(const s of P.shed){
      const a=t-SHED;if(a<0||a>=s.life*.85)continue;
      const w=P.half[s.s],b=SHED-SPLIT+.35,k=a/s.life,x0=CX+w.s*(9+b*.4)+w.vx*b*(1-b*.012),y0=CY-w.up*b+w.g*b*b/2,go=6+s.far*(1-exp(-.4*(a+.6))),L=s.size*(1-k*.75);
      splinter(x0+cos(s.a)*go+w.vx*.3*a,y0+sin(s.a)*go*.8+(w.g*b-w.up)*.18*a,s.turn+s.spin*a,L,max(1,L*.46*abs(cos(s.turn+a*.45))),12-2.6*k);
    }
    if(part<9)shine(CX,CY,56,.8*exp(-part/2.6));if(part<4)shine(CX,CY,40,.75*exp(-part/1.5),1);
    if(t<SHED)for(const s of P.half){const a=part+.35;shine(CX+s.s*9+s.vx*a,CY-s.up*a+s.g*a*a/2,28,.26);}
  }

  const TINT=[[84,13,5],[56,18,1]];
  for(let j=lit[1];j<=lit[3];j++)for(let i=lit[0];i<=lit[2];i++){
    const o=j*W+i;if(!glow[o]||calm[o])continue;
    const v=min(1,glow[o])*smooth(0,12,min(i,W-1-i,j,H-1-j)),c=TINT[hue[o]];if(v>.012)f.light[o]=round(c[0]*v)|round(c[1]*v)<<8|round(c[2]*v)<<16;
  }
  return f;
}
