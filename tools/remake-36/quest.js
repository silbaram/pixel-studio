// A second drawing of ui/quest-complete, twice as fine, from its own code: nothing is scaled up from the old frames.
// Kept from the original: a red ribbon that unrolls from the middle to both sides, its two tails, the gold stitching,
// QUEST COMPLETE coming on letter by letter, the gold seal stamped on its right end at the twenty-ninth frame, the check
// drawn in two strokes, then the seal bursts and the ribbon rolls up again; the place, the size, the times; 78 frames.
// New: the ribbon is cloth. It comes off two real rolls that grow thin as they run out and thick again as they wind up,
// it has folds and a weave, its tails go on swaying, and the stamp sends a wave along it. The letters, cut by hand with
// strokes five cells wide, stay still on one line. The seal is struck metal and the check has a heavy and a light stroke.
import {clamp,dice,grain,keep,mix,smooth} from '../remake-1/relief-forge.js';
import {over,ramp} from '../remake-2/quiet-ink.js';

const W=408,H=184,LAST=78,CX=204,CY=92,HALF=132,TALL=19,OPEN=9.6,TYPE=6,STEP=1.08,STAMP=29,SX=332,SY=100,BURST=60,ROLL=62.4,SHUT=70.2,{sin,cos,floor,ceil,round,min,max,abs,hypot,exp,atan2,sqrt,PI}=Math,TAU=PI*2;
const GOLD=ramp('#2a1405 #432207 #5c3008 #7b450b #9a5a0e #b77413 #d48e18 #e5a422 #f5b92c #facc45 #ffde5e #ffe98d #fff4bc #fffade #ffffff'),gold=v=>GOLD[clamp(round(v),0,14)];
const RED=ramp('#1e0608 #320b11 #45101a #601520 #7a1a26 #94202c #ad2632 #c33539 #d8433f #e55f4f #f27a5e #f9997c #ffb79a'),red=v=>RED[clamp(round(v),0,12)];

// the letters on a field 20 high: their width, then their outline and its holes
const CUT={
  C:[14,'4 0 10 0 14 4 14 7 9 7 9 5 8 4 6 4 5 5 5 15 6 16 8 16 9 15 9 13 14 13 14 16 10 20 4 20 0 16 0 4'],
  E:[12,'0 0 12 0 12 4 5 4 5 8 11 8 11 12 5 12 5 16 12 16 12 20 0 20'],
  L:[12,'0 0 5 0 5 16 12 16 12 20 0 20'],
  M:[18,'0 0 5 0 9 7 13 0 18 0 18 20 13 20 13 9 10 14 8 14 5 9 5 20 0 20'],
  O:[14,'4 0 10 0 14 4 14 16 10 20 4 20 0 16 0 4/5 5 5 15 6 16 8 16 9 15 9 5 8 4 6 4'],
  P:[14,'0 0 10 0 14 4 14 9 10 13 5 13 5 20 0 20/5 4 5 9 8 9 9 8 9 5 8 4'],
  Q:[14,'4 0 10 0 14 4 14 15.5 12 17.5 15 22.5 9.5 22.5 8.5 20 4 20 0 16 0 4/5 5 5 15 6 16 8 16 9 15 9 5 8 4 6 4'],
  S:[14,'4 0 10 0 14 4 14 6.5 9 6.5 9 5 8 4 6 4 5 5 5 7 6 8 10 8 14 12 14 16 10 20 4 20 0 16 0 13.5 5 13.5 5 15 6 16 8 16 9 15 9 13 8 12 4 12 0 8'],
  T:[14,'0 0 14 0 14 4 9.5 4 9.5 20 4.5 20 4.5 4 0 4'],
  U:[14,'0 0 5 0 5 15 6 16 8 16 9 15 9 0 14 0 14 16 10 20 4 20 0 16'],
};
const TEXT=(at=>[...'QUEST COMPLETE'].flatMap(c=>{
  if(c===' '){at+=8;return [];}
  const [w,way]=CUT[c],x=at;at+=w+3;
  return {x,w,edges:way.split('/').flatMap(one=>{const p=one.split(' ').map(Number);return p.flatMap((_,i)=>i%2?[]:[[p[i],p[i+1],p[(i+2)%p.length],p[(i+3)%p.length]]]);})};
}))(0),TX=82,TY=82;
// one letter as a map of cells, swollen by `s` about its middle: 1 is face, 2 the side below it, 3 the dark line around both
const cast=(g,s)=>{
  const m=3,w=ceil(g.w*s)+m*2+1,h=ceil(23*s)+2+m*2,kind=new Uint8Array(w*h);
  for(let j=0;j<h;j++){const v=(j-m+.5)/s,cut=[];for(const [a,b,c,d] of g.edges)if(b<=v!==d<=v)cut.push((a+(c-a)*(v-b)/(d-b))*s);cut.sort((a,b)=>a-b);for(let q=0;q<cut.length;q+=2)for(let i=ceil(cut[q]-.5);i<cut[q+1]-.5;i++)kind[j*w+i+m]=1;}
  for(let o=w*h-1;o>=0;o--)if(kind[o]===1)for(let k=1;k<=2;k++)if(o+k*w<w*h&&!kind[o+k*w])kind[o+k*w]=2;
  for(let j=2;j<h-2;j++)for(let i=2;i<w-2;i++)if(kind[j*w+i]===1||kind[j*w+i]===2)for(let b=-2;b<=2;b++)for(let a=-2;a<=2;a++)if(a*a+b*b<=5&&!kind[(j+b)*w+i+a])kind[(j+b)*w+i+a]=3;
  return {w,h,m,s,kind};
};
const CAST=[1.34,1.12,1].map(s=>TEXT.map(g=>cast(g,s)));

const plan=keep(seed=>{
  const q=dice(seed,6);
  return {u:q()*256,
    needles:Array.from({length:15},(_,i)=>({a:(i+q.in(-.3,.3))/15*TAU,far:q.in(16,38),hold:q.in(.28,.42),life:q.in(4.5,9),long:q.in(7,15)})),
    burst:Array.from({length:13},(_,i)=>({a:(i+q.in(-.35,.35))/13*TAU,far:q.in(18,42),hold:q.in(.24,.36),life:q.in(5,9.5),size:q.in(4,8),at:q()*6.28,beat:q.in(.5,1)*(q()<.5?-1:1)})),
    glints:Array.from({length:5},(_,i)=>({x:[92,262,150,308,206][i]+q.in(-8,8),y:[62,56,126,130,60][i]+q.in(-3,3),t0:33+i*4.6+q.in(0,1.4),life:q.in(8,11),size:q.in(7,10)}))};
});

export function render(n,seed=8){
  const f={w:W,h:H,color:new Uint32Array(W*H),light:new Uint32Array(W*H)},t=floor(n);
  if(t<0||t>=LAST)return f;
  const P=plan(seed),glow=new Float32Array(W*H),lit=[W,H,0,0],calm=new Uint8Array(W*H),hit=t-STAMP;
  const put=(x,y,c,a=1)=>{x=floor(x);y=floor(y);if(x>1&&y>1&&x<W-2&&y<H-2)over(f.color,y*W+x,c,a);};
  const shine=(x,y,far,power,wide=1)=>{
    const x0=max(1,floor(x-far*wide)),x1=min(W-2,ceil(x+far*wide)),y0=max(1,floor(y-far)),y1=min(H-2,ceil(y+far));
    lit[0]=min(lit[0],x0);lit[1]=min(lit[1],y0);lit[2]=max(lit[2],x1);lit[3]=max(lit[3],y1);
    for(let j=y0;j<=y1;j++)for(let i=x0;i<=x1;i++){const d=((i+.5-x)/wide)**2+(j+.5-y)**2;if(d<far*far){const k=1-sqrt(d)/far,v=k*k*power,o=j*W+i;if(v>glow[o])glow[o]=v;}}
  };
  const sweep=t>35&&t<47?CX-HALF-20+(HALF*2+70)*smooth(35.4,46.6,t):null,gleam=(x,y)=>{if(sweep===null)return 0;const d=x+(y-CY)*.55-sweep;return abs(d)<5?1:abs(d)<7?.5:abs(d+13)<1.6?.6:0;};

  // how far it is unrolled; how the cloth stirs: at the ends after it has opened, and from the seal outward
  const half=HALF*(t<ROLL?1-(1-min(1,(t+.5)/OPEN))**3:1-min(1,(t-ROLL)/(SHUT-ROLL))**3),full=smooth(9,12.4,t)*(t<ROLL?1:0);
  const stir=x=>{const far=(x-CX)/HALF;return 3.4*exp(-max(0,t-9)/4)*(t<ROLL?1:0)*sin(far*7-t*.95)*far*far+(hit>=0?2.6*exp(-hit/2.6)*cos(hit*1.5-abs(x-SX)*.07)*exp(-abs(x-SX)/44):0);};

  if(t<SHUT){
    // the tails, behind and lower, each with a notch; they never hang quite still
    const k=clamp((t-9)/4,0,1),out=t<BURST-1?1+2.4*(k-1)**3+1.4*(k-1)**2:max(0,1-(t-BURST+1)/3);
    if(out>.02)for(const s of [-1,1]){
      const x0=HALF-20,x1=HALF+32*out,drop=12*min(1,out);
      for(let i=floor(x0);i<=x1;i++){
        const u=(i-x0)/(x1-x0),sway=u*u*(1.2+2.6*exp(-max(0,t-12)/5))*sin(t*.34-u*2.6+(s>0?1:0));
        for(let j=-TALL;j<=TALL;j++){
          const e=min(TALL-abs(j),(x1-i)-(TALL-abs(j))*.62);if(e<0)continue;
          const fold=sin(u*5.4+t*.34)*.9,line=abs(abs(j)-14)<1&&(i+400)%8<5&&e>3;
          put(CX+s*i,CY+drop+j+sway,e<1.8?RED[0]:line?gold(4.4):red((j<-16?6.4:4.8-1.6*(j+TALL)/38)+fold-2.4*smooth(.42,.14,u)));
        }
      }
      // where it is folded back under the band
      for(let i=0;i<=14;i++)for(let j=0;j<drop*(1-i/14);j++)put(CX+s*(x0+4+i),CY+TALL+j,RED[i<1?0:1]);
    }

    // the band: a hem, gold stitches fixed to the cloth, soft folds and a weave
    for(let i=ceil(-half);i<=half;i++){
      const x=CX+i,dy=round(stir(x)),end=half-abs(i),fold=sin(i*.055+1.2)*.7+sin(i*.023-t*.05)*.6-(stir(x+2)-stir(x-2))*1.1,shade=2.6*smooth(16,0,end)*(1-full);
      for(let j=-TALL;j<=TALL;j++){
        const e=min(TALL-abs(j),full?end:9),y=CY+j+dy,g=gleam(x,y);if(y<2||y>H-3)continue;
        const stitch=(i+400)%8<5&&end>5,up=j+14,low=j-14;let c;
        if(e<2)c=RED[0];
        else if(stitch&&(up===0||up===1||low===0||low===1))c=gold((up===0||low===0?9.4:6.4)+g*4);
        else{
          let v=j<-15?10.2:j>15?4.2:8.6-2.6*(j+TALL)/38+fold;
          v+=(x+j&3)===0?-.5:0;if(stitch&&(up===2||low===2))v-=1.6;
          c=red(v-shade+g*2.4);
        }
        f.color[y*W+x]=c;calm[y*W+x]=1;
      }
    }

    // the stamp throws needles of light over the cloth, but under the letters
    for(const s of P.needles){
      const age=hit;if(age<0||age>=s.life)continue;
      const k=age/s.life,d=25+s.far*(1-exp(-s.hold*(age+.7))),L=s.long*(1-k)**.7;for(let i=0;i<=L;i++){const x=SX+cos(s.a)*(d-i),y=SY+sin(s.a)*(d-i)*.9;put(x,y,gold(13.4-6*k-4*i/L));if(k<.3&&i<L*.6)put(x,y+1,gold(8-4*i/L));}
    }

    // the letters: each one drops in large and white, and is at rest two frames later
    TEXT.forEach((g,n)=>{
      const age=t-floor(TYPE+n*STEP);if(age<0)return;
      const S=CAST[min(2,age)][n],hot=[1,.5][age]??0,x0=TX+g.x-round(g.w*(S.s-1)/2)-S.m,y0=TY-round(10*(S.s-1))-S.m;
      for(let j=0;j<S.h;j++)for(let i=0;i<S.w;i++){
        const o=j*S.w+i,q=S.kind[o],x=x0+i,y=y0+j;if(!q||abs(x-CX)>half-1)continue;
        if(q===3){if(f.color[y*W+x]!==RED[1])put(x,y,RED[1]);continue;}
        const m=(j-S.m+.5)/(20*S.s),up=S.kind[o-S.w]!==1,low=S.kind[o+S.w]!==1;
        let v=q===2?3:12.6-3.6*m+(S.kind[o-1]!==1?.8:S.kind[o+1]!==1?-1.4:0)-(low?2.6:0)+(up?2:0)+gleam(x,y)*2.6;
        if(q===1&&hot)v=mix(v,low?11:14,hot);
        put(x,y,gold(v));calm[y*W+x]=1;
      }
    });
  }

  // the rolls: cylinders of wound cloth that ride on the ends, thick when much is wound on them
  const wound=t<ROLL?1-full:1;
  if(wound>.02&&t<SHUT+2){
    const last=t-SHUT,shut=last>0?[.62,.24][floor(last)]??0:1,R=(4+7.5*(1-half/HALF))*wound*shut,tall=(TALL+3)*(last>0?.5+.5*shut:1);
    if(R>1.6)for(const s of half<3?[1]:[-1,1]){
      const x0=CX+s*max(0,half-1);
      for(let i=-ceil(R);i<=R;i++)for(let j=-ceil(tall)-ceil(R*.4);j<=tall+R*.4;j++){
        const u=(i+.01)/R,bow=sqrt(max(0,1-u*u))*R*.4;if(abs(u)>1||j<-tall-bow||j>tall+bow)continue;
        const x=x0+i,y=CY+j,edge=R-abs(i)<1.3||j>tall+bow-1.6||j<-tall-bow+1.4;let c;
        if(edge)c=RED[0];
        else if(j<-tall+bow&&R>3){const d=hypot(u,(j+tall)/(R*.4+.6));c=RED[d>.74?10:d>.42?2:7];}
        else{const seam=abs(abs(j)-14)<1&&((i*2+t*s*5+900)%8+8)%8<5;c=seam?gold(8.6-5*abs(u+.3)):red(10-6.4*abs(u+.32)**1.2-(j>tall-3?1.4:0));}
        put(x,y,c);if(x>1&&x<W-2)calm[y*W+x]=1;
      }
    }
  }

  // the seal
  const fall=t<STAMP?1-clamp((t-24.6)/4,0,1)**2:0,gone=t-BURST;
  if(t>24&&gone<2){
    const [qx,qy]=hit>=0?[[1.2,.8],[.94,1.08],[1.03,.97]][hit]??[1,1]:[1,1],s=(1+.75*fall)*(gone>=0?[1.12,1.32][gone]:1),X=SX,Y=SY-28*fall,sx=s*qx,sy=s*qy,box=ceil(27*max(sx,sy)),flash=gone>=0?[.3,.62][gone]:[.66,.34,.1][hit]??0;
    // its shadow on the cloth, before it comes down
    if(hit<0)for(let j=-11;j<=11;j++)for(let i=-24;i<=24;i++)if((i/24)**2+(j/11)**2<1-.5*fall)put(SX+i,min(CY+TALL-2,SY+j),RED[1],.62*(1-fall*.7));
    for(let j=-box;j<=box;j++)for(let i=-box;i<=box;i++){
      const u=(i+.5)/sx,v=(j+.5)/sy,d=hypot(u,v),a=atan2(v,u),edge=22.4+1.9*cos(a*14),l=(-.6*u-.8*v)/(d+1e-6);if(d>edge)continue;
      let q;
      if(edge-d<1.7)q=0;
      else if(d>17.4)q=8.4+4*l+(cos(a*14)>.2?.9:-1.1);
      else if(d>15.8)q=3.4+2*max(0,-l);                       // the groove, its far side lit
      else if(d>14)q=9.6+3*l+((a*22/PI%1+1)%1<.5?1:-1);        // a beaded ring
      else q=7+1.6*l+(grain(a*10+P.u,d*3)-.5)*2.2;            // the field, struck in rays
      if(q)q=mix(q,14,flash);
      const x=round(X)+i,y=round(Y)+j;put(x,y,gold(q));if(x>1&&x<W-2&&y>1&&y<H-2)calm[y*W+x]=1;
    }
    // the check: a short heavy stroke down, a breath, a long light one up
    const one=clamp((t-30.2)/1.7,0,1),two=1-(1-clamp((t-32)/3.4,0,1))**2;
    if(one>0&&gone<0)for(const pass of [0,1]){
      const mark=(a,b,c,d,k,w0,w1)=>{for(let i=0;i<=k+.001;i+=.02){const w=mix(w0,w1,i)+(pass?0:2),x=mix(a,c,i),y=mix(b,d,i);for(let v=-w;v<=w;v+=.7)for(let u=-w;u<=w;u+=.7)if(abs(u)+abs(v)<=w*1.25){const e=u+v;put(SX+x+u,SY+y+v,pass?gold(e>w*.62?11:14):GOLD[e>0?0:1]);}}};
      mark(-10,-.5,-3,6.5,one,2.6,3);if(two>0)mark(-3,6.5,11.5,-9.5,two,3,1.7);
    }
    const nib=t>=31&&t<37?two>0?[mix(-3,11.5,two),mix(6.5,-9.5,two)]:[mix(-10,-3,one),mix(-.5,6.5,one)]:null;
    if(nib)for(const [a,b] of [[1,0],[-1,0],[0,1],[0,-1]])for(let i=0;i<6-(t-30)*.5;i++)put(SX+nib[0]+a*i,SY+nib[1]+b*i,gold(14-i*.7));
  }
  if(gone>=2)for(const s of P.burst){
    const age=gone-1.6;if(age>=s.life)continue;
    const k=age/s.life,d=14+s.far*(1-exp(-s.hold*age)),c=cos(s.at+age*s.beat*.4),e=sin(s.at+age*s.beat*.4),L=s.size*(1-k)**.6,w=max(.5,L*.3*abs(cos(s.at+age*s.beat)));
    for(let i=-L;i<=L;i+=.7)for(let z=-w;z<=w;z+=.7)if(abs(i)/L+abs(z)/w*.6<=1)put(SX+cos(s.a)*d+c*i-e*z,SY+sin(s.a)*d*.9+e*i+c*z,gold(12.8-6.4*k+(z<0?1:-1)));
  }

  // a few slender glints round the ribbon, one after another
  for(const g of P.glints){
    const k=(t-g.t0)/g.life;if(k<=0||k>=1)continue;const L=g.size*sin(PI*k)**.8;
    for(const [a,b,m] of [[1,0,.6],[-1,0,.6],[0,1,1],[0,-1,1]])for(let i=0;i<=L*m;i++)put(g.x+a*i,g.y+b*i,gold(13.6-7*i/L/m));
    if(L>4)for(const [a,b] of [[1,1],[-1,1],[1,-1],[-1,-1]])put(g.x+a,g.y+b,GOLD[9]);
  }

  // the light: a warm breath behind the ribbon, a flash at the seal
  const warm=smooth(5,14,t)*(1-smooth(ROLL,SHUT,t));if(warm>.02)shine(CX,CY,66,.42*warm,2.4);
  if(hit>=0&&hit<10)shine(SX,SY,60,.95*exp(-hit/2.4));else if(t>36&&gone<0)shine(SX,SY,42,.3);
  if(gone>=0&&gone<8)shine(SX,SY,50,.8*exp(-gone/2.2));
  for(let j=lit[1];j<=lit[3];j++)for(let i=lit[0];i<=lit[2];i++){
    const o=j*W+i,v=glow[o]&&!calm[o]&&min(1,glow[o])*smooth(0,12,min(i,W-1-i,j,H-1-j));if(v>.012)f.light[o]=round(54*v)|round(18*v)<<8|round(v)<<16;
  }
  return f;
}
