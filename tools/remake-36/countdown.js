// A second drawing of ui/countdown, twice as fine, from its own code: nothing is scaled up from the old frames.
// Kept from the original: a blue ring that burns away like a fuse while the figure stands inside it, 3, 2, 1 changing
// every .62 second, the slam of each figure, then the green GO! that breaks the ring open; the place, the size, the
// times, and the third argument `from`, 3, 2 or 1, which brings GO! forward; 93 frames.
// New: the ring is a tube of light lying in a dark socket, so what is left of it reads at a glance, and the burning end is
// a fuse that spits needles back along the way it came. The slam no longer whitens the ring: the figure lands from large
// to small, the socket takes a dent and short tapered strokes leave it. GO! is a burst in two speeds: wedges and pieces of
// the ring go out in three frames, then nearly hang while they thin away. Figures and letters are cut by hand.
import {clamp,dice,grain,keep,mix,smooth} from '../remake-1/relief-forge.js';
import {over,ramp} from '../remake-2/quiet-ink.js';

const W=304,H=272,LAST=93,CX=152,CY=136,FPS=30,EACH=.62*FPS,RAD=60,HOLD=.78*FPS,{sin,cos,floor,ceil,round,min,max,abs,hypot,exp,atan2,sqrt,PI}=Math,TAU=PI*2;
const BLUE=ramp('#0a1030 #0f1d4b #142a66 #1a3d8a #1f4fae #276bca #2f86e6 #46a5f3 #5cc4ff #82d6ff #a8e8ff #c7f2ff #e6fbff #f3fdff #ffffff'),blue=v=>BLUE[clamp(round(v),0,14)];
const GREEN=ramp('#0b2410 #113a16 #16501c #1c6c23 #22882a #2fa532 #3cc23a #5dd543 #7ee84c #a1f46b #c4ff8a #daffb0 #f0ffd6 #f8ffeb #ffffff'),green=v=>GREEN[clamp(round(v),0,14)];
const GOLD=ramp('#2a1405 #432207 #5c3008 #7b450b #9a5a0e #b77413 #d48e18 #e5a422 #f5b92c #facc45 #ffde5e #ffe98d #fff4bc #fffade #ffffff'),gold=v=>GOLD[clamp(round(v),0,14)];

// figures and letters on a field 28 high: their width, then their outline and its holes
const CUT={
  1:[13,'5 0 11 0 11 28 4 28 4 8 0 8 0 4'],
  2:[20,'5 0 15 0 20 5 20 12 9 22 20 22 20 28 0 28 0 21 13 10 13 7 12 6 8 6 7 7 7 9 0 9 0 5'],
  3:[20,'5 0 15 0 20 5 20 11 17 14 20 17 20 23 15 28 5 28 0 23 0 19 7 19 7 21 8 22 12 22 13 21 13 18 12 17 7 17 7 11 12 11 13 10 13 7 12 6 8 6 7 7 7 9 0 9 0 5'],
  G:[20,'5 0 15 0 20 5 20 9 13 9 13 7 12 6 8 6 7 7 7 21 8 22 12 22 13 21 13 18 10 18 10 13 20 13 20 23 15 28 5 28 0 23 0 5'],
  O:[20,'5 0 15 0 20 5 20 23 15 28 5 28 0 23 0 5/7 7 7 21 8 22 12 22 13 21 13 7 12 6 8 6'],
  '!':[8,'0 0 8 0 6.5 18 1.5 18/.5 21 7.5 21 7.5 28 .5 28'],
};
const word=(text,gap)=>{let at=0;const edges=[];for(const c of text){const [w,way]=CUT[c];for(const one of way.split('/')){const p=one.split(' ').map(Number);for(let i=0;i<p.length;i+=2)edges.push([at+p[i],p[i+1],at+p[(i+2)%p.length],p[(i+3)%p.length]]);}at+=w+gap;}edges.wide=at-gap;return edges;};
const FIGURE=[,word('1',0),word('2',0),word('3',0)],GO=word('GO!',3);

const plan=keep(seed=>{
  const q=dice(seed,36);
  return {u:q()*256,
    slam:Array.from({length:3},()=>Array.from({length:11},(_,i)=>({a:(i+q.in(-.3,.3))/11*TAU,from:q.in(0,5),far:q.in(9,24),life:q.in(4,8),long:q.in(7,17),w:q.in(1,2.1)}))),
    rays:Array.from({length:14},(_,i)=>({a:(i+q.in(-.26,.26))/14*TAU,far:i%2?q.in(60,76):q.in(88,104),long:q.in(34,58),w:i%2?q.in(2.4,3.6):q.in(4,6),life:q.in(14,23),kind:i%4===1?1:0})),
    parts:Array.from({length:8},(_,i)=>({a:(i+.5+q.in(-.12,.12))/8*TAU,wide:q.in(.27,.36),cut:q.in(-.03,.03),far:q.in(26,46),spin:q.in(.35,1)*(q()<.5?-1:1),life:q.in(15,24)})),
    dust:Array.from({length:14},(_,i)=>({a:(i+q.in(-.45,.45))/14*TAU,far:q.in(30,64),life:q.in(12,26),long:q.in(6,15),kind:q()})),
    end:Array.from({length:30},(_,i)=>({x:-62+i*4.25+q.in(-2,2),y:q.in(-26,26),vx:q.in(-.4,.4),up:q.in(1,2.6),life:q.in(5,9.5),long:q.in(7,15)}))};
});

export function render(n,seed=5,from=3){
  const f={w:W,h:H,color:new Uint32Array(W*H),light:new Uint32Array(W*H)},t=floor(n);
  if(t<0||t>=LAST)return f;
  const count=clamp(round(from),1,3),P=plan(seed),glow=new Float32Array(W*H),lit=[W,H,0,0],hue=new Uint8Array(W*H),calm=new Uint8Array(W*H),go=t-count*EACH;
  const put=(x,y,c,a=1)=>{x=floor(x);y=floor(y);if(x>2&&y>2&&x<W-3&&y<H-3)over(f.color,y*W+x,c,a);};
  const shine=(x,y,far,power,kind=0,hole=0)=>{
    const x0=max(1,floor(x-far)),x1=min(W-2,ceil(x+far)),y0=max(1,floor(y-far)),y1=min(H-2,ceil(y+far));
    lit[0]=min(lit[0],x0);lit[1]=min(lit[1],y0);lit[2]=max(lit[2],x1);lit[3]=max(lit[3],y1);
    for(let j=y0;j<=y1;j++)for(let i=x0;i<=x1;i++){const d=hypot(i+.5-x,j+.5-y),k=1-(hole?abs(d-hole)/(far-hole):d/far);if(k>0){const v=k*k*power,o=j*W+i;if(v>glow[o]){glow[o]=v;hue[o]=kind;}}}
  };
  // a stroke that is thick in the middle and pointed at both ends, with a dark side
  const stroke=(x0,y0,x1,y1,w,c)=>{
    const L=hypot(x1-x0,y1-y0)||1,nx=-(y1-y0)/L,ny=(x1-x0)/L;
    for(let i=0;i<=L;i+=.6){const k=i/L,r=w*sqrt(max(0,sin(PI*min(1,k*.82+.12))));for(let e=-r;e<=r+.01;e+=.6)put(mix(x0,x1,k)+nx*e,mix(y0,y1,k)+ny*e,c(k,r?e/r:0));}
  };
  // set a word with its middle at (X,Y): `s` its size, `lean` cells of lean per row, `deep` the depth of its side
  const set=(edges,X,Y,s,lean,deep,rim,face,side,line)=>{
    const m=rim+3,push=abs(lean)*28*s,w=ceil(edges.wide*s+push)+m*2,h=ceil(28*s)+deep+m*2,kind=new Uint8Array(w*h),x0=round(X-w/2),y0=round(Y-14*s)-m;
    for(let j=0;j<ceil(28*s);j++){
      const v=(j+.5)/s,cut=[],off=m+push/2+round(-(v-14)*s*lean);if(v>=28)continue;
      for(const [a,b,c,d] of edges)if(b<=v!==d<=v)cut.push((a+(c-a)*(v-b)/(d-b))*s);
      cut.sort((a,b)=>a-b);for(let q=0;q<cut.length;q+=2)for(let i=ceil(cut[q]+off-.5);i<cut[q+1]+off-.5;i++)kind[(j+m)*w+i]=1;
    }
    for(let o=0;o<w*h;o++)if(kind[o]===1)for(let k=1;k<=deep;k++)if(!kind[o+k*w])kind[o+k*w]=2;
    for(let j=rim;j<h-rim;j++)for(let i=rim;i<w-rim;i++){
      const o=j*w+i,q=kind[o];if(q!==1&&q!==2||kind[o-1]&&kind[o+1]&&kind[o-w]&&kind[o+w]&&kind[o-1]<3&&kind[o+1]<3&&kind[o-w]<3&&kind[o+w]<3)continue;
      for(let b=-rim;b<=rim;b++)for(let a=-rim;a<=rim;a++)if(a*a+b*b<=rim*rim+1&&!kind[o+b*w+a])kind[o+b*w+a]=3;
    }
    for(let j=0;j<h;j++)for(let i=0;i<w;i++){
      const o=j*w+i,q=kind[o];if(!q)continue;
      const x=x0+i,y=y0+j;let c=line;
      if(q===2)c=side(kind[o+w]!==2);
      else if(q===1){const up=kind[o-w]!==1||kind[o-2*w]!==1,low=kind[o+w]!==1||kind[o+2*w]!==1,left=kind[o-1]!==1||kind[o-2]!==1,right=kind[o+1]!==1||kind[o+2]!==1;c=face((j-m+.5)/(28*s),up?1:low?-1:left?.5:right?-.6:0,x,y);}
      put(x,y,c);if(x>0&&y>0&&x<W-1&&y<H-1)calm[y*W+x]=1;
    }
  };

  if(go<0){
    const step=floor(t/EACH),age=t-ceil(step*EACH),k=(t-step*EACH)/EACH,left=1-clamp((k-.05)/.9,0,1),kick=[2.4,-1.4,.8][age]??0,R=RAD+kick,figure=count-step,Q=P.slam[step],soon=smooth(.86,1,k);
    // the socket: a dark round channel with a thin lit rim on both sides and twelve marks
    const head=TAU*(1-left),wake=[.8,.45,.2][age]??0;
    for(let j=-74;j<=74;j++)for(let i=-74;i<=74;i++){
      const x=i+.5,y=j+.5,d=hypot(x,y),r=d-R;if(abs(r)>9.5)continue;
      const l=(-.55*x-.83*y)/d,a=(atan2(x,-y)+TAU)%TAU;let c;
      if(abs(r)>8)c=BLUE[0];
      else if(abs(r)>6.6)c=blue(3.4+(r>0?2.4:-2.4)*l+wake*3);
      else{
        c=blue(1.3-(r>0?1:-1)*l*.8);
        const mark=abs((a/TAU*12+.5)%1-.5)*TAU*d/12;if(mark<1.1&&abs(r)<3.4)c=BLUE[4];
        if(a>=head&&left>0){
          // the tube of light: round in section, brighter toward the end that burns
          const e=abs(r),near=smooth(.75,0,a-head)*2.2,v=r*l;
          c=e>5.2?BLUE[4]:blue(8.7+v*.55+near-(e>3.6?1.8:0)+wake*2.6+(abs(r+l*2.4)<1.1?2.2:0)+(grain(a*24+P.u,t*.7)-.5)*.9);
        }
      }
      put(CX+i,CY+j,c);
    }
    // the burning end, and the needles it spits back along the empty channel
    if(left>0&&left<1){
      const hx=CX+sin(head)*R,hy=CY-cos(head)*R;
      for(let i=0;i<9;i++){
        const beat=(t*.29+grain(i*41+P.u,7)*4)%1,turn=(grain(i*67+P.u,floor(t*.29+grain(i*41+P.u,7)*4)*31)-.5)*1.9,a=head-PI/2+PI+turn,d=5+beat*19,L=(8-5*beat)*(.6+.6*grain(i*23,P.u));
        const cx=cos(a),cy=sin(a);stroke(hx+cx*d,hy+cy*d,hx+cx*(d+L),hy+cy*(d+L),.9*(1-beat),q=>gold(13-7*beat-3*q));
      }
      const r=5.6+(t%2?.8:0);
      for(let j=-9;j<=9;j++)for(let i=-9;i<=9;i++){const d=hypot(i,j)+(grain(i*9+t*31,j*9+P.u)-.5)*2.4;if(d<r+1.6)put(hx+i,hy+j,d<r-2.2?GOLD[14]:d<r-.4?GOLD[11]:GOLD[7]);}
      shine(hx,hy,34,.95,1);
    }
    shine(CX,CY,92,.42+.4*wake,0,RAD);

    // the slam: short tapered strokes thrown out of the socket
    for(const s of Q){
      const u=(age+.4)/s.life;if(u>=1)continue;
      const d=RAD+13+s.from+s.far*(1-(1-u)**2.4),L=s.long*(1-u)**.8;
      stroke(CX+cos(s.a)*d,CY+sin(s.a)*d,CX+cos(s.a)*(d+L),CY+sin(s.a)*(d+L),s.w*(1-u*.6),(q,e)=>blue(12-7*u-2*q+(e>.4?-3:0)));
    }

    // the figure: lands from large to small in three frames, and draws breath before it goes
    const S=2.5*([1.42,1.14,.93,1.03][age]??1)*(1-.08*soon),hot=[.6,.25][age]??0;
    set(FIGURE[figure],CX,CY-3,S,0,6,3,(m,e)=>blue(mix(13.4-5.6*m+(e>0?1.6*e:e*2.8),13.4,hot)),low=>BLUE[low?2:3],BLUE[0]);
  }else{
    const word0=HOLD,done=go-word0,open=1-exp(-go*.62),fast=1-exp(-(go+.55)*.85);
    // wedges: out in three frames, then they hang, thin and draw in from behind
    if(done<4)for(const s of P.rays){
      const u=(go+.2)/s.life;if(u>=1)continue;
      const c=cos(s.a),e=sin(s.a),tip=(22+s.far*fast+go*.5)*(1-.14*abs(e)),L=min(tip-16,s.long*(1-u)**1.2+7*(go<3?1:0)),w=s.w*(1-u)**.7*(go<2?1.3:1),ramped=s.kind?gold:green;
      const B=tip-L;
      for(let i=0;i<=L;i+=.6){const q=i/L,r=w*(q<.78?.35+.65*q/.78:(1-q)/.22);for(let z=-r;z<=r+.01;z+=.6)put(CX+c*(B+i)-e*z,CY+e*(B+i)+c*z,ramped(13.6-6.5*u-3.4*(1-q)-(z>r*.35?3:0)));}
    }
    // the ring cracks into eight lengths of tube that turn as they go, and thin away from their broken ends
    for(const s of P.parts){
      const u=(go+.1)/s.life;if(u>=1)continue;
      const d=s.far*open+go*.35,turn=s.spin*open*1.1,wide=s.wide*(1-u)**.75,w=6.6*(1-u)**.55,ox=CX+cos(s.a)*(RAD+d),oy=CY+sin(s.a)*(RAD+d),c=cos(s.a+turn),e=sin(s.a+turn);
      for(let a=-wide-.1;a<=wide+.1;a+=.008)for(let z=-w;z<=w;z+=.6){
        const end=(wide-abs(a+z*s.cut))*RAD;if(end<0)continue;
        const gx=cos(a)*(RAD+z)-RAD,gy=sin(a)*(RAD+z),v=z*(-.55*cos(s.a+turn+a)-.83*sin(s.a+turn+a))/w,rim=abs(z)>w-1.4||end<1.4;
        put(ox+gx*c-gy*e,oy+gx*e+gy*c,rim?BLUE[2]:blue(mix(11.6,6,min(1,u*1.4))+v*2.6+(abs(v-.45)<.16?1.6:0)));
      }
    }
    for(const s of P.dust){
      const u=(go-.6)/s.life;if(u<=0||u>=1)continue;
      const d=(48+s.far*(1-exp(-go*.36))+go*.7)*(1-.14*abs(sin(s.a))),L=s.long*(1-u)*(go<5?1.4:.9),ramped=s.kind<.4?gold:s.kind<.7?blue:green;
      stroke(CX+cos(s.a)*(d-L),CY+sin(s.a)*(d-L)+u*u*5,CX+cos(s.a)*d,CY+sin(s.a)*d+u*u*5,1*(1-u*.6),q=>ramped(9+4*q-5*u));
    }

    // the word: slams from large to small, holds, then swells and flies apart in upright needles
    if(done<2){
      const age=floor(go),S=2.42*([1.66,1.22,.92,1.04][age]??1)*(done<0?1:1.08+.1*done),hot=done>=0?.3+.18*done:[.55,.3,.1][age]??0,run=(go-9)*13-70;
      set(GO,CX-1,CY-2,S,.1,7,3,(m,e,x,y)=>{const g=go>9&&go<21?abs(x-CX+(y-CY)*.5-run)<5?3:0:0;return green(mix(12.6-6*m+(e>0?2*e:e*2.8)+g,13.2,hot));},low=>GREEN[low?2:3],GREEN[0]);
    }else for(const s of P.end){
      const a=done-1.6,u=a/s.life;if(u>=1)continue;
      const L=s.long*(1-u),x=CX+s.x*(1+.12*u)+s.vx*a,y=CY+s.y-s.up*a*(1.6-u*.6);
      stroke(x,y-L,x,y+L,1.5*(1-u*.7),q=>green(12.6-6*u-3*q));
    }
    // the light: green, let go in a few frames; never over the word
    shine(CX,CY,122,(.95*exp(-go/3.2)+.34)*(1-smooth(-2,5,done)),2,56);
  }
  const TINT=[[7,26,96],[56,18,1],[12,25,5]];
  for(let j=lit[1];j<=lit[3];j++)for(let i=lit[0];i<=lit[2];i++){
    const o=j*W+i;if(!glow[o]||calm[o])continue;
    const v=min(1,glow[o])*smooth(0,14,min(i,W-1-i,j,H-1-j)),c=TINT[hue[o]];if(v>.012)f.light[o]=round(c[0]*v)|round(c[1]*v)<<8|round(c[2]*v)<<16;
  }
  return f;
}
