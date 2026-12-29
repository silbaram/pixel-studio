// What drifts, in small pieces: what the confirmed drawings of the blossom rain, the falling leaves, the snowfall, the blizzard, the feather burst, the
// rebirth, the healing bloom, the heal, the tornado and the leaf storm each had inside themselves.
// As with the lights, the water, the electricity and the ice the sum is written once here, an effect keeps its colours, its ways and its moments and gives
// them from outside, and recompose.mjs puts the pieces back and compares every cell.
//
//   posed    a thing turned in space, and `lit`, the one light on it     blossom rain, falling leaves, snowfall
//   tray     where a turned thing is set down with its depth             blossom rain, falling leaves
//   bent     a thin sheet, cupped and twisted, point by point            blossom rain, falling leaves
//   leaf     a flat leaf that turns over as it flies                     tornado, leaf storm
//   bulge    how wide it is between its foot and its tip                 petals, leaves and feathers alike
//   ribbed   a petal laid down along its rib, across from rim to rim     healing bloom, heal
//   barbs    a feather, barb by barb, on both sides of its shaft         feather burst, rebirth
//   spent, held, rocked   a throw that is soon spent, the air that then holds it, and its rocking way down      feather burst, rebirth
//   clot     a few cells of snow with a shaded side                      snowfall, blizzard, blizzard vortex
import {clamp,dice,grain,hex,keep,mix,smooth} from '../remake-1/relief-forge.js';
import {ramp} from '../remake-2/quiet-ink.js';
import {BOARD} from '../assembly-kit/kit/materials.js';
import {sixfold} from './ice.js';
import {sheet,trail} from './lights.js';

const {sin,cos,floor,ceil,round,min,max,abs,hypot,sqrt,exp,atan2,PI}=Math,TAU=PI*2,wrap=(v,m)=>((v%m)+m)%m;

// ---- the brushes
/** How a thing lies in space: turned round its own axis by `yaw`, tipped by `pitch`, and leaning in the picture by `bank`. Nine numbers, a row for right, down and near. */
export const posed=(bank,pitch,yaw)=>{const cb=cos(bank),sb=sin(bank),cp=cos(pitch),sp=sin(pitch),cs=cos(yaw),ss=sin(yaw);return [cb*cs-sb*cp*ss,-cb*ss-sb*cp*cs,sb*sp,sb*cs+cb*cp*ss,-sb*ss+cb*cp*cs,-cb*sp,sp*ss,sp*cs,cp];};
/** How much of the light from the upper left a face takes whose way out is (x,y,z) in the thing `m`, -1 to 1, and whether we look at its back. */
export const lit=(m,x,y,z)=>{const k=1/sqrt(x*x+y*y+z*z);return [(-.42*(m[0]*x+m[1]*y+m[2]*z)-.74*(m[3]*x+m[4]*y+m[5]*z)+.52*(m[6]*x+m[7]*y+m[8]*z))*k,m[6]*x+m[7]*y+m[8]*z<0];};
/** A small tray, `size` cells wide, that a turned thing is set down in point by point: of two on one cell the nearer stays. `lift` is more than anything in it is deep.
 *  shut(lay) hands out what lies there, lay(x,y,tone,open), with 0 for a cell of the dark line: all round it, or only `under` it and to its right. A tone of `bare` and more has no line.
 *  open: 1 for a cell with nothing under it, 2 to its right, 4 above or to its left. */
export const tray=(size,lift)=>{
  const deep=new Float32Array(size*size),tone=new Uint8Array(size*size);let i0=size,i1=0,j0=size,j1=0,ox=0,oy=0,at=0;
  const free=(x,y,z)=>{
    const a=floor(x)-ox,b=floor(y)-oy;if(a<1||b<1||a>size-2||b>size-2)return false;const o=b*size+a;if(z+lift<=deep[o])return false;
    if(a<i0)i0=a;if(a>i1)i1=a;if(b<j0)j0=b;if(b>j1)j1=b;deep[o]=z+lift;at=o;return true;
  };
  return {
    open(x,y){ox=floor(x)-(size>>1);oy=floor(y)-(size>>1);i0=j0=size;i1=j1=0;},
    free,put(v){tone[at]=v;},dab(x,y,z,v){if(free(x,y,z))tone[at]=v;},
    shut(lay,{under=false,bare=256}={}){
      if(i1<i0)return;const n=o=>tone[o]&&tone[o]<bare;
      for(let b=under?j0:j0-1;b<=j1+1;b++)for(let a=i0-1;a<=i1+1;a++){
        const o=b*size+a,v=tone[o];
        if(v)lay(ox+a,oy+b,v,(tone[o+size]?0:1)|(tone[o+1]?0:2)|(tone[o-size]&&tone[o-1]?0:4));else if(under?n(o-size)||n(o-1)&&b>j0:n(o-1)||n(o+1)||n(o-size)||n(o+size))lay(ox+a,oy+b,0);
      }
      for(let b=j0;b<=j1;b++){tone.fill(0,b*size+i0,b*size+i1+1);deep.fill(0,b*size+i0,b*size+i1+1);}
    }
  };
};
/** A thin sheet of the size L that lies as `m` says: P holds its points, four numbers each, the first two where it is on the sheet, -1 to 1. It is bent `along` its length and `across` it, and
 *  twisted. tone(light, back, i, seen) gives the tone of the point i, and is asked for those that lie hidden too if `all` of them count; `proud` lifts one a little, so a vein stays on top. */
export const bent=(T,P,m,x,y,L,{along=0,across=0,twist=0,rest=0},tone,{all=false,unit=L,proud}={})=>{
  for(let i=0;i<P.length;i+=4){
    const u=P[i],v=P[i+1],h=across*v*v+along*(u*u-rest)+twist*u*v,seen=T.free(x+L*(m[0]*u+m[1]*v+m[2]*h),y+L*(m[3]*u+m[4]*v+m[5]*h),unit*(m[6]*u+m[7]*v+m[8]*h)+(proud?proud(i):0));
    if(!seen&&!all)continue;
    const [l,back]=lit(m,-2*along*u-twist*v,-2*across*v-twist*u,1),t=tone(back?-l:l,back,i,seen);if(seen)T.put(t);
  }
};
/** How wide a petal, a leaf or a vane is at the part u of its length, 0 to 1: `a` moves the broadest place, 1 the middle and more toward the tip, `b` makes it full or slender. */
export const bulge=(u,a,b)=>max(0,sin(PI*u**a))**b;
/** A flat leaf, `long` cells from its foot to its tip, that turns over as it flies: `roll` shows one side or the other or its edge, never narrower than `least`. full(u): its outline.
 *  lay(i,j,k,side): k is 1 above the rib, 2 below it, 3 the rib itself, and, with `ring`, 0 for a cell just outside. side(i,j) says the same of any other cell. */
export const leaf=(lay,long,wide,way,roll,{at=0,least=.75,full,bend=0,rib:[thin,from,to,broad],ring=false})=>{
  const c=cos(way),s=sin(way),w=max(least,abs(cos(roll))*wide),R=ceil(long/2+3);
  const side=(i,j)=>{const a=i+at,b=j+at,u=(a*c+b*s)/long+.5;if(u<0||u>1)return 0;const v=b*c-a*s-bend*4*u*(1-u);return abs(v)>w*full(u)?0:abs(v)<thin&&u>from&&u<to&&w>broad?3:v<0?1:2;};
  for(let j=-R;j<=R;j++)for(let i=-R;i<=R;i++){const k=side(i,j);if(k||ring&&(side(i-1,j)||side(i+1,j)||side(i,j-1)||side(i,j+1)))lay(i,j,k,side);}
};
/** A petal along its rib: at each place u of it, 0 to 1, from rim to rim. half(u) is how wide it is there; lay(u,s,half) one place, s cells beside the rib. */
export const ribbed=(lay,step,half,pace)=>{for(let u=0;u<=1;u+=step){const h=half(u);for(let s=-h;s<=h;s+=pace)lay(u,s,h);}};
/** A feather of the length L, in cells or in steps of its shaft, barb by barb. barb(u,side,n,i) is the n-th one on that side, -1 or 1, at the part u of the shaft: [how far it reaches from the shaft, how it leans, how much it bows
 *  toward the tip], or nothing where it is torn out. lay(along,across,r,w,u,side,n,i) one place of it, counted from its foot on the shaft: r cells out on the barb, w of its length. */
export const barbs=(lay,L,{from=0,to=L,pace=.4,every=1.3,least=0,start=0},barb)=>{
  for(let i=0,p=from;p<to;p=from+ ++i*pace){
    const u=p/L,n=floor(p/every);
    for(const side of [-1,1]){
      const b=barb(u,side,n,i);if(!b)continue;const [half,lean,bow]=b,long=half/max(least,sin(lean));
      for(let r=start;r<=long;r+=.5){const w=r/long,a=lean-bow*w;lay(cos(a)*r,side*sin(a)*r,r,w,u,side,n,i);}
    }
  }
};
/** How much of a throw is spent at the age t: it is quick at first and soon over. */
export const spent=(t,k)=>1-exp(-k*t);
/** How long the air has held it by then: nothing up to the third picture, and all of the time from the picture `full` on. */
export const held=(t,full)=>t<3?0:t<full?(t-3)**2/(2*(full-3)):t-(3+full)/2;
/** The rocking way down of what the air holds: it slides from side to side, drops while it slides through the middle of a swing and hangs at either end of it. p is where it is in its swing, `much` how
 *  far it has come to rock, `down` how long it has been sinking, `dip` how much the swing takes from it and gives back. */
export const rocked=(p,{A,ph,w,sink},much,down,dip)=>[A*(sin(p)-sin(ph))*much,sink*(down+dip*sin(2*p)/(2*w)*much)];
/** A clot of snow: a white cell with others beside, above and under it, and a shade at its lower corners. Each is [tone, density] or nothing. */
export const clot=(lay,x,y,{head,right,left,top,under,shade,low,high})=>{
  const one=(i,j,c)=>{if(c)lay(x+i,y+j,...c);};
  one(1,1,shade);one(0,0,head);one(1,0,right);one(0,1,under);one(-1,0,left);one(0,-1,top);one(-1,1,low);one(1,-1,high);
};

// ---- the shapes. A leaf is half an outline from its tip (u=1) to its foot, then its veins; u runs along it, v across. A petal is known by its width.
const arc=h=>Array.from({length:33},(_,i)=>{const u=1-i/16;return [u,max(0,h(u))];});
export const LEAF_CUTS=[
  {half:[[1,0],[.74,.09],[.7,.25],[.52,.17],[.3,.2],[.44,.42],[.68,.5],[.62,.66],[.58,.92],[.38,.76],[.2,.8],[.12,.6],[0,.38],[-.08,.56],[-.1,.76],[-.32,.94],[-.4,.68],[-.62,.6],[-.54,.36],[-.62,.16],[-.5,0]],
    main:[[-.5,0,1,0],[-.5,0,.56,.88],[-.5,0,-.3,.9]],side:[[.2,0,.66,.22],[-.05,0,.3,.16],[-.02,.4,.62,.52],[.16,.54,.22,.76],[-.4,.45,-.12,.7],[-.42,.38,-.58,.56]],foot:-.5},
  {half:arc(u=>(.3+.17*u)*sqrt(max(0,1-u*u))**.8*(1+.34*cos(u*10.4))),main:[[-1,0,.96,0]],side:[-.72,-.12,.48].map(u=>[u-.12,0,u+.16,.52]).concat([[-.42,0,-.3,.2],[.2,0,.34,.24]]),foot:-1},
  {half:arc(u=>.52*(1-abs(u)**2.3)**.78*(1.08-.24*u)*(1+.035*sin(u*52))),main:[[-1,0,1,0]],side:[-.8,-.58,-.36,-.14,.08,.3,.52].map(u=>[u,0,u+.34,.5]),foot:-1},
  {half:arc(u=>.2*(1-abs(u)**1.9)**.9*(1.1-.2*u)),main:[[-1,0,1,0]],side:[-.6,-.2,.2,.6].map(u=>[u,0,u+.3,.17]),foot:-1}
];
const away=(x,y,[a,b,c,d])=>{const p=c-a,q=d-b,k=clamp(((x-a)*p+(y-b)*q)/(p*p+q*q));return hypot(x-a-p*k,y-b-q*k);};
/** The points of a leaf, `step` apart, for `bent`: where, how far in from the rim, and 1 or 2 on a vein, 3 on the stalk. */
export const leafPoints=(cut,step)=>{
  const way=[...cut.half,...cut.half.slice(1,-1).reverse().map(([u,v])=>[u,-v])],edges=way.map((p,i)=>[...p,...way[(i+1)%way.length]]),out=[];
  for(let u=-1;u<=1;u+=step)for(let v=-1;v<=1;v+=step){
    let odd=false,d=9;for(const e of edges){if(e[0]<=u!==e[2]<=u&&v<e[1]+(e[3]-e[1])*(u-e[0])/(e[2]-e[0]))odd=!odd;d=min(d,away(u,v,e));}
    if(!odd)continue;const V=abs(v),m=min(...cut.main.map(s=>away(u,V,s))),s=min(...cut.side.map(s=>away(u,V,s)));
    out.push(u,v,min(1,d/.16),m<step*.6?1:s<step*.52?2:0);
  }
  // the stalk, a little bent
  for(let i=0;i<=.62;i+=step*.8)out.push(cut.foot-i,i*i*.34,1,3);
  return Float32Array.from(out);
};
/** The same of a petal of the cherry, with the notch in its tip: where, how far in from the rim, and whether on a vein. */
export const petalPoints=step=>{
  const out=[];
  for(let u=-1;u<=1;u+=step)for(let v=-.62;v<=.62;v+=step){
    const w=.6*bulge(clamp(.06+.94*(u+1)/2),1.35,.72),notch=u>.7&&abs(v)<(u-.7)*.5;if(abs(v)>w||notch)continue;
    const rim=min(1,(w-abs(v))/.14,(1-u)/.12,u>.55?(abs(v)-(u-.7)*.5)/.1:1),vein=u>-.7&&u<.7&&[0,.22,.44].some(k=>abs(abs(v)-k*(u+1)*.6)<step*.4);
    out.push(u,v,rim,vein?1:0);
  }
  return Float32Array.from(out);
};
/** How a leaf of that kind takes the light on its face and its back: the tone 1 to 9 of a point for `bent`, 21 to 29 on the back, 99 the stalk. */
export const leafTone=(P,i,d,back,u)=>{
  const vein=P[i+3];if(vein===3)return 99;
  let t=(d>0?3.6+4.7*d:3.4+1.5*-d)-1.7*(1-P[i+2])-(grain(P[i]*11+u,P[i+1]*11+u)>.8?1.6:0);if(vein)t+=back?(vein===1?2.2:1.2):vein===1?-2.6:-1.5;
  return 1+(back?20:0)+clamp(round(t),1,9);
};
/** And a petal: deep at the foot, pale at the rim, its outside a step deeper, and light comes through it from behind. 1 to 10. */
export const petalTone=(P,i,d,back)=>1+clamp(round((back?1.6:2.8)+1.5*P[i]+(d>0?3.4*d:1.6*-d)+(P[i+2]<.5?1.1:0)-(P[i+3]?.9:0)),0,back?7:9);

// ---- colours: ten tones from the shaded foot to the lit rim, as the drawings have them, and the same ten for the back of a leaf, which is paler
const PALE=['#6a5444','#8a705c','#a08874','#b49c86','#c8b49c','#d4c2aa','#e0d0b8','#e8dcc8','#efe6d6','#f4eee2'].map(hex);
const blend=(a,b,k)=>(0xff000000|[0,8,16].reduce((s,h)=>s|round(mix(a>>>h&255,b>>>h&255,k))<<h,0))>>>0;
const hue=(name,tones,lamp)=>{const T=ramp(tones);return Object.freeze({name,T,B:T.map((v,i)=>blend(v,PALE[i],i?.3:.1)),lamp});};
export const DRIFTS={
  blossom:hue('벚꽃 분홍','#8e3460 #b04c78 #d26a94 #e286ab #f2a2c0 #f8bad1 #ffd2e2 #ffe0eb #ffeaf1 #fff4f8',[46,12,20]),
  amber:hue('주황 단풍','#4a1d0c #6a2c10 #8a3a14 #a94e19 #c8621e #dc7d26 #f0982e #f8b450 #ffcf72 #ffe29a',[50,18,1]),
  red:hue('붉은 단풍','#40101a #5e161e #7c1c22 #9a2326 #b8302a #d04633 #e85a3c #f47b57 #ff9a72 #ffb899',[50,14,6]),
  gold:hue('노란 은행빛','#3e300c #5c4610 #7a5c14 #997618 #b8901e #d0aa2c #e8c23a #f4d96a #fff09a #fff5bc',[48,34,6]),
  green:hue('푸른 잎빛','#123818 #1c4c20 #2f7a2a #458e30 #58a234 #6cb83a #8ccc4a #aade5a #c8f070 #e4fba8',[22,44,10]),
  down:hue('흰 깃털빛','#3e3957 #565073 #716b8e #8d87aa #a8a2c1 #c1bcd6 #d7d3e6 #e9e6f3 #f7f5fc #ffffff',[40,38,46]),
  shine:hue('금빛 깃털빛','#7a3a2c #a24d2b #c4652e #dc832f #f0a040 #fab84c #ffd25e #ffe180 #fff0a0 #fffbe8',[96,66,20]),
  raven:hue('검은 깃털빛','#100e18 #1a1826 #262436 #343248 #45435e #595778 #716f94 #8e8cb0 #b2b0cc #dcdaea',[16,16,28]),
  snow:hue('눈빛','#24304f #3a4a72 #4c5f8b #5f74a3 #7990bd #93abd6 #b1c6e8 #cfe0fa #e7f0fd #ffffff',[18,23,34]),
  peach:hue('살구빛','#5c2f2d #7d3f35 #a45c3f #c97a4a #de9859 #f2b46a #f9c77f #ffd994 #ffe5b1 #fff6e2',[50,30,12])
};

// ---- a picture in the making: one thing at a time is turned, set down in the tray, lit and inked
const LAID=tray(150,120),steps={},pointsOf=(kind,L,make)=>{const n=L<6?0:L<11?1:L<18.5?2:L<28?3:4;return (steps[kind]??=[])[n]??=make([.108,.074,.046,.031,.02][n]);};
const petals=L=>pointsOf('petal',L,petalPoints),leaves=(kind,L)=>pointsOf(kind,L,s=>leafPoints(LEAF_CUTS[kind],s*.76));
const KINDS={maple:0,oak:1,round:2,slim:3},SUN=[-.46,-.7,.55];
const making=x=>{
  const {T,B,put,form,k:{size}}=x;
  // `cut` is the row below which nothing of it lies, `cold` what it loses in tone behind a body
  const lay=(f,ink,{k,cut,under=false,bare,line=.75})=>LAID.shut((X,Y,v)=>{if(Y<=cut)put(f,X,Y,v?ink(v):T[0],v?k:k*line);},{under,bare});
  const tone=(v,cold)=>clamp(v-cold,0,9);
  const petal=(f,p,px,py,m,{k=1,cut=1e9,cold=0,grow=1}={})=>{
    const L=p.L*size*grow;if(L<1.2||k<=0)return 0;LAID.open(px,py);let shone=0,seen=0;const light=(d,back)=>{seen++;if(!back&&d>.86)shone++;};
    if(form==='long'){
      // from its hinge to its lip along the rib, cupped across and bent back at the lip, with a seam in the middle and one on either side
      const long=L*2.9,W=L*.58,C=p.cup*.9/W,A=p.twist*1.1/long;
      ribbed((u,s,h)=>{
        const a=(u-.46)*long,z=C*s*s+A*a*a+long*.12*u**4,[l,back]=lit(m,-2*A*a-.48*u**3,-2*C*s,1),d=back?-l:l,e=abs(s)/(h+1e-4),edge=h-abs(s)<.9;
        let t=(back?1.4:2.6)+3.1*u+(d>0?2.7*d:1.4*-d)+.5*cos(s/h*9);if((e<.09||abs(e-.48)<.06)&&u>.2&&u<.78)t-=1.1;if(edge)t+=u>.45?1.3:-.9;if(u<.15)t=1.6;light(d,back);
        LAID.dab(px+m[0]*a+m[1]*s+m[2]*z,py+m[3]*a+m[4]*s+m[5]*z,m[6]*a+m[7]*s+m[8]*z,1+clamp(round(t),0,back?7:9));
      },.5/long,u=>W*bulge(u,1.34,.6),.45);
    }else{const P=petals(L);bent(LAID,P,m,px,py,L,{along:p.cup*.55,across:p.cup*1.3,twist:p.twist},(d,back,i)=>{light(d,back);return petalTone(P,i,d,back);},{all:true});}
    lay(f,v=>T[tone(v-1,cold)],{k,cut,under:true,line:.6});return seen?shone/seen:0;
  };
  const leaf_=(f,p,px,py,m,{k=1,cut=1e9,cold=0,grow=1,way=0,roll=0}={})=>{
    const L=p.L*size*grow;if(L<1.5||k<=0)return 0;
    if(form==='flat'){
      const long=L*1.42,wide=L*.4,back=cos(roll)<0,ink=[0,3,6,8].map(v=>(back&&v>3?B:T)[tone(v,cold)]),w=max(.75,abs(cos(roll))*wide),X=round(px),Y=round(py),c=cos(way),s=sin(way);
      leaf((i,j,k_,side)=>{if(Y+j>cut)return;const rim=!side(i,j+1)||!side(i+1,j),top=!side(i,j-1);put(f,X+i,Y+j,ink[k_===3?1:rim&&!top?0:(k_===1)!==back?(top?3:2):back?1:w<1.6?2:1],k);},long,wide,way,roll,{full:u=>bulge(u,.8,.8)*(1-.25*u),bend:sin(roll*.5)*long*.1,rib:[.55,.08,.8,1.6]});
      for(let e=1;e<=1+size*2;e++)put(f,X-c*(long/2+e-1),min(cut,Y-s*(long/2+e-1)+e*.3),ink[1],k);return abs(cos(roll))>.97?.5:0;
    }
    const P=leaves(KINDS[form]??p.kind,L);let shone=0,seen=0;LAID.open(px,py);
    bent(LAID,P,m,px,py,L,{along:p.bend,across:p.cup,twist:p.twist,rest:.3},(d,back,i)=>{seen++;if(d>.82)shone++;return leafTone(P,i,d,back,p.u);},{proud:i=>P[i+3]===1?.09*L:P[i+3]===2?.05*L:0});
    lay(f,v=>v===99?T[tone(2,cold)]:v>20?B[tone(v-21,cold)]:T[tone(v-1,cold)],{k,cut,bare:99,line:.9});return seen?shone/seen:0;
  };
  /** A feather with its middle at (px,py): A the way of its shaft, S its broad side, N its face. flex: how much it is bent, open: how far its barbs stand off, gone: how much of them is lost. */
  const feather=(f,p,px,py,[A,S,N],{k=1,cut=1e9,cold=0,flex=1,open=1,gone=0,grow=1}={})=>{
    const L=p.long*size*grow,quill=form==='quill',wide=p.wide*size*grow*open*(quill?.82:1),bend=p.bn*flex;if(L<4||k<=0)return 0;
    const at=(u,along,side,up)=>{const n=u-.46,g=L*n+along,h=side*p.hand+p.bs*L*4*n*n,v=up+bend*L*4*n*n;return [px+A[0]*g+S[0]*h+N[0]*v,py+A[1]*g+S[1]*h+N[1]*v,A[2]*g+S[2]*h+N[2]*v];};
    const set=([X,Y,Z],v,over=0)=>LAID.dab(X,Y,Z+over,1+clamp(round(v*100),0,200));
    const faces=[-1,1].map(side=>{const v=[0,1,2].map(i=>N[i]*.9-S[i]*side*p.hand*.42),flip=v[2]<0?-1:1;return {lit:max(0,(v[0]*SUN[0]+v[1]*SUN[1]+v[2]*SUN[2])*flip)/.995,back:flip<0};});
    LAID.open(px,py);let own=0,loose=false,torn=0,v=0;
    barbs((along,across,r,w,u,side,n)=>{
      const {lit,back}=faces[side<0?0:1];
      const t=.4+.56*lit-(back?.07:0)-(n%3===0?.075:0)+(own-.5)*.12-(r<1.6?.1:0)-(w>.8?.05:0)+(loose?.06:0)-(torn&&w>.55?.05:0)-(quill?.24*v**1.5-(side<0?.08:-.03-.08*w):0);
      set(at(u,along+(loose?sin(r*.9+own*9)*.8:0),across,-.1*r*w),t);
    },L,{from:L*.09,to:L*.985,every:1.25,least:.5,start:.5},(u,side,n)=>{
      own=grain(n*23+p.u,side*40+p.u);v=clamp((u-.15)/.85);loose=!quill&&u<.2;torn=0;
      if(gone>0&&grain(n*31+p.u,side*17+90)<gone*1.05)return;
      if(loose)return n%2?null:[wide*(.28+.34*own),1.1+.5*(own-.5),.25];
      if(quill){const lean=mix(.95,.5,v);return [wide*(side<0?.62:1.02)*min(1,v*5+.25)*(1-max(0,(v-.5)/.5)**2.1)**.7*(.93+.1*own),lean,lean*.2];}
      let lean=mix(.95,.42,v);
      for(const c of p.splits[side<0?0:1]){const d=(u-c.u)*L/1.8;if(d>=0&&d<2.6){lean-=c.k*exp(-d);torn=1;}else if(d<0&&d>-2.6){lean+=c.k*1.2*exp(d);torn=1;}}
      return [wide*(side<0?.72:1.22)*bulge(v,1.12,.52)*(.95+.07*own),lean,.25];
    });
    const bright=max(faces[0].lit,faces[1].lit);
    for(let e=-L*.05;e<L*.95;e+=.4){const u=e/L;set(at(u,0,0,0),(u<.1?.78:.86+.12*bright)-(N[2]<0?.1:0),.9);if(u>.12&&u<.72&&L>22)set(at(u,0,.95,0),.36+.25*bright,.5);}
    // the side turned from the light ends in shade
    LAID.shut((X,Y,t,open_)=>{if(t&&Y<=cut)put(f,X,Y,T[tone(floor(((t-1)/100-(open_&1?.23:open_&2?.15:open_&4?.1:0))*10),cold)],k);});return bright;
  };
  /** Snow of the size r: a speck, a clot of a few cells or a lump of several, or a small star. turn: how it lies, as it goes round. */
  const snow=(f,p,px,py,{k=1,cut=1e9,cold=0,turn=0,flat=0}={})=>{
    const r=p.r*size,X=floor(px),Y=floor(py),open=cos(turn),w=abs(open)>.45?1:0,c=(X,Y,v,a=1)=>{if(Y<=cut)put(f,X,Y,T[tone(v,cold)],k*a);};if(k<=0)return;
    if(flat>0){const W=floor(r*(1.1+flat*.3)*(1-flat*.8)+(p.kind>.5?.5:0));for(let i=-W;i<=W;i++)c(X+i,Y,abs(i)===W&&W?7:9);if(r>2.4&&flat<.6)for(let i=1-W;i<W;i++)c(X+i,Y-1,9);return;}
    if(r<.95){c(X,Y,9);if(r>.7)c(X,Y+1,5,.7);return;}
    if(form==='star'){
      if(r<2.1){clot(c,X,Y,{head:[9],right:[6],left:[6],top:[7],under:[5],shade:r>1.5&&[2,.6]});return;}
      const R=round(r*1.2),lean=.5*sin(p.at+turn*.3);
      sixfold((_,__,A)=>{const a=cos(A),b=sin(A)*(.35+.65*abs(open)),u=a*cos(lean)-b*sin(lean),v=a*sin(lean)+b*cos(lean);for(let e=1;e<=R;e++){const i=X+round(u*e),j=Y+round(v*e);c(i+1,j+1,1,.32);c(i,j,e===R?9:v<0?8:6);}},R,p.spin+turn*.35,[]);c(X,Y,9);return;
    }
    const one=(X,Y,w,kind)=>clot(c,X,Y,{shade:[2,.75],head:[9],right:[w?8:5],under:[w?6:5],...(kind>1?{left:[w?8:6,w?1:.6],top:[8],low:[3,.7],high:kind>2&&w&&[7]}:{low:kind===1&&[w?5:3,.8]})});
    if(r<2.5){one(X,Y,w,r<1.5?floor(p.kind*2):1+floor(p.kind*3));return;}
    // a lump: a soft body, white where the light falls on it, and small clots that stand out round its rim, the shaded ones first
    const R=r*.86,rim=round(r*2.1)+3;
    for(let j=-ceil(R);j<=R;j++)for(let i=-ceil(R);i<=R;i++){const q=(i*i+j*j*1.2)/R/R;if(q>1)continue;const v=(i*.55+j)/R+.35*(grain(i*3.1+p.at*9,j*3.1+p.at*5)-.5);c(X+i,Y+j,v>.62?5:v>.28?6:v>-.05?8:9);}
    const S=Array.from({length:rim},(_,i)=>{const a=i/rim*TAU+p.spin+turn*.4,e=R*(.92+.2*sin(i*2.4+p.at));return [round(cos(a)*e*(.82+.18*abs(open))),round(sin(a)*e*.9)];}).sort((a,b)=>b[0]*.55+b[1]-a[0]*.55-a[1]);
    for(const [i,j] of S){const low=i*.55+j>r*.3;clot(c,X+i,Y+j,low?{shade:[2,.6],head:[5],right:[4],under:[4]}:{head:[9],right:[8],under:[8]});}
  };
  return {petal,leaf_,feather,snow};
};

// ---- how each of them takes the air
const SINK=v=>{const k=floor((v+PI/2)/PI);return 2*k+1+sin(v-k*PI);};   // a swing is quick through its bottom and slow at its ends
const unit=v=>{const l=hypot(...v)||1;return v.map(e=>e/l);},cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],sign=q=>q()<.5?-1:1;
/** One of them, dealt from its seed: its size and shape, how it turns, how wide it swings (A), how often (w), and how fast it sinks (sink, cells in a picture). */
const DEALT={
  'drift.petal':(q,big)=>({L:big?q.in(6.4,8.8):q.in(4.4,6),cup:q.in(.3,.62),twist:q.in(-.3,.3),A:q.in(8,18),w:q.in(.075,.14)*sign(q),at:q()*TAU,bank:q.in(-.5,.5),pitch:q()*TAU,flip:q.in(.09,.22)*sign(q),yaw:q()*TAU,spin:q.in(-.06,.06),sink:q.in(1.5,2)}),
  'drift.leaf':(q,big)=>{const n=q(),kind=n<.32?0:n<.52?1:n<.84?2:3;return {kind,L:big?q.in(12,16.5):q.in(8,11),cup:q.in(.12,.6)*(q()<.8?1:-1),bend:q.in(-.42,.5),twist:q.in(-.4,.4),u:q()*200,A:q.in(18,34)*(kind===3?.6:1),w:q.in(.075,.11),at:q()*TAU,bank:0,
    pitch:q()*TAU,flip:kind===3||q()<.2?q.in(.12,.18)*sign(q):q.in(.01,.03)*sign(q),nod:q.in(.5,1.1),yaw:q()*TAU,spin:q.in(-.035,.035),sink:q.in(2.3,3)};},
  'drift.feather':(q,big)=>({long:big?q.in(28,38):q.in(16,22),wide:big?q.in(7.6,11):q.in(5,7),hand:sign(q),bs:q.in(-.05,.05),bn:q.in(.05,.13)*sign(q),splits:[0,1].map(()=>Array.from({length:floor(q.in(1,3.6))},()=>({u:q.in(.3,.9),k:q.in(.25,.6)}))),u:q()*200,
    A:q.in(12,20),w:q.in(.095,.13),at:q()*TAU,rest:q.in(-.3,.3)+(q()<.5?PI:0),rock:q.in(.3,.55),eps:q.in(-.3,.3),roll:q.in(.1,.55)*sign(q),turnover:q.in(-.2,.2),sink:q.in(.95,1.35)}),
  'drift.snow':(q,big)=>({r:big?q.in(2.6,3.8):q.in(.8,2.3),kind:q(),spin:q()*TAU,A:q.in(3,8),w:q.in(.06,.11),at:q()*TAU,flip:q.in(.05,.13)*sign(q),sink:big?q.in(2.4,3):q.in(1.8,2.6)})
};
/** Where the air has it `h` pictures after it was let go, counted from the way it was thrown: right, down, and how it lies there. much: how far it has come to swing, 0 to 1; down: for how long it has sunk;
 *  rest: how near it is to lying still on the floor, where it comes down after `land` pictures; roll: what a gust or a throw has turned it by besides. */
const FLIES={
  'drift.petal'(p,h,much,down,{rest=0,land=h,roll=0}){const e=p.w*h+p.at,free=1-rest,round_=h=>p.pitch+p.flip*h+roll,turn=lying(round_(h),rest,round_(land));return [p.A*(cos(e)-cos(p.at))*much*free,p.sink*down+p.A*.5*(sin(e)-sin(p.at))*much*free,posed((p.bank+.5*cos(e))*(1-rest*.85),turn,p.yaw+p.spin*h),p.yaw+p.spin*h,turn];},
  'drift.leaf'(p,h,much,down,{rest=0,land=h,roll=0}){const v=p.w*h+p.at,free=1-rest,round_=h=>p.pitch+p.flip*h+p.nod*sin(p.w*h+p.at+.9)*much+roll,turn=lying(round_(h),rest,round_(land)),bank=.72*cos(v)*(1-rest*.88)*much;
    return [p.A*(sin(v)-sin(p.at))*much*free,p.sink*(down+((SINK(v)-SINK(p.at))/p.w-h*2/PI)*much*free),posed(bank,turn,p.yaw+p.spin*h),bank+p.yaw*(1-rest)*.5,turn];},
  'drift.feather'(p,h,much,down,{rest=0,roll=0,thrown=p.rest}){
    const v=p.w*h+p.at,free=1-rest,slide=cos(v)*much*free,[rx,ry]=rocked(v,{A:p.A,ph:p.at,w:p.w,sink:p.sink},much*free,0,.8),way=mix(thrown,p.rest,much)-p.rock*sin(v)*much*free,eps=(p.eps+.32*slide)*free;
    const A=[cos(way)*cos(eps),sin(way)*cos(eps),sin(eps)],S0=unit(cross([0,0,1],A)),N0=cross(A,S0),r=mix(p.roll+p.turnover*h*(1-much)+.62*slide+.2*sin(v*2.3)*much+roll,1.05*(p.roll<0?-1:1),rest),c=cos(r),q=sin(r);
    return [rx,p.sink*down+ry,[A,S0.map((e,i)=>e*c+N0[i]*q),S0.map((e,i)=>N0[i]*c-e*q)],way,1+.45*slide];},
  'drift.snow'(p,h,much,down,{rest=0}){return [p.A*(sin(p.w*h+p.at)-sin(p.at))*much*(1-rest),p.sink*down,null,0,p.flip*h];}
};
// a sheet that comes down on the floor is brought round to lie on the side it is nearest to: `end` is how it would arrive there
const lying=(turn,rest,end)=>{if(rest<=0)return turn;const half=round(end/PI)*PI;return mix(turn,half+(end<half?-1.12:1.12),rest);};
const isSnow=x=>x.material==='drift.snow',isFeather=x=>x.material==='drift.feather';
/** Draws one of them at (px,py), as FLIES has given it. */
const show=(x,f,p,px,py,[,,pose,way,turn],o={})=>{
  if(o.k<=0)return;let light=0;
  if(isSnow(x))x.snow(f,p,px,py,{...o,turn});
  else if(isFeather(x))light=x.feather(f,p,px,py,pose,{...o,flex:turn})>.93?.4:0;
  else light=x[x.material==='drift.leaf'?'leaf_':'petal'](f,p,px,py,pose,{...o,way,roll:turn});
  if(light>.35&&!o.cold)x.shine(px,py,(p.L??9)*1.8*x.k.size,.5*light*(o.k??1));
};
/** So many of a material for a movement, [all, how many of them are large], each with six numbers of its own, `o`, for its way. */
const deal=(salt,counts)=>{
  const made=keep(key=>{const [material,seed]=key.split(' '),q=dice(+seed,salt+Object.keys(DEALT).indexOf(material)),[n,big]=counts[material];return Array.from({length:n},(_,i)=>({i,big:i*big%n<big,...DEALT[material](q,i*big%n<big),o:Array.from({length:6},()=>q())}));},8);
  return x=>made(x.material+' '+x.seed).filter(p=>x.keep(p.i));
};
const fly=(x,...a)=>FLIES[x.material](...a);

/** Down to the floor and still. It is h pictures old, starts at (px,py) and is `flown` cells aside and up by then; land: when it arrives, low: where. It lies `stay` pictures and is gone in twelve more. */
const comeDown=(x,f,p,h,{px,low,high,land,down,much=1,stay,k=1,roll=0,thrown,slide=0})=>{
  const none=x.k.land<=0,on=max(0,h-land),rest=none?0:smooth(land-15,land,h);
  const at=fly(x,p,min(h,land),much,down(min(h,land)),{rest,land,roll,thrown}),y=min(low,low-high(min(h,land))+at[1]),still=1-exp(-on/5);
  const gone=none?1-smooth(land-14,land,h):1-smooth(land+stay,land+stay+12,h);if(gone<=0||none&&h>land)return;
  const X=px+at[0]+slide*still*x.k.land,melt=isSnow(x)&&on>0?smooth(0,stay+12,on):0;
  show(x,f,p,X,isSnow(x)?y:y-(on>0?0:(1-rest)*2),at,{k:k*(isSnow(x)&&on>0?1:gone),cut:none?1e9:low+4,flat:on>0?max(.05,melt):0,gone:isFeather(x)?.5*(1-gone):0});
};

// ---- the movements
const ROUND=160,TOP=214;
const falling=deal(3511,{'drift.petal':[38,17],'drift.leaf':[20,8],'drift.feather':[12,7],'drift.snow':[96,17]});
/** They come down swaying, each in its own way, lie on the floor for a while and are gone. Without a seam. */
export const fall=x=>{
  const {X,F,k:{spread:s,land}}=x,L=falling(x);
  for(const p of L){
    const [a,b,c,d]=p.o,h=wrap(x.t-(p.i+a*.8)*ROUND/L.length,ROUND),high=min(TOP,p.sink*126),end=high/p.sink,left=ROUND-end-14,low=F+3+(c-.5)*12;
    comeDown(x,c<.4?x.back:x.front,p,h,{px:X+((p.i*.6180339887+b*.1)%1-.5)*320*s,low,high:()=>high,down:h=>h,land:end,stay:clamp(min(isSnow(x)?9:26,left*.55)*(.4+.6*land)*(.6+d),2,left),k:smooth(0,12,h)});
  }
};
const flung=deal(3517,{'drift.petal':[30,13],'drift.leaf':[17,8],'drift.feather':[13,7],'drift.snow':[62,14]});
const HEIGHTS={'drift.petal':[42,78],'drift.leaf':[56,84],'drift.feather':[46,42],'drift.snow':[30,100]};   // the lowest, and how much higher the highest goes
/** Thrown up from the floor by a blow, held by the air, and back down on it. */
export const throwUp=x=>{
  const {X,F,t,k:{spread:s,life}}=x,L=flung(x),n=L.length,[least,more]=HEIGHTS[x.material];
  for(const p of L){
    const [a,b,c,d,e]=p.o,h=t+.7-e*1.6;if(h<=0)continue;
    const side=((p.i+a*1.6-.3)/n-.5)*2,out=side*(34+92*b),up=min(p.sink*80,least+more*(.7*d+.3*b))*(1.06-.3*abs(side)),kd=isSnow(x)?.17:.12,low=F+3+(c-.5)*12;
    const high=h=>up*spent(h,kd),down=h=>held(h,15),much=smooth(4,20,h);
    // when it is back on the floor: from there on it lies
    let land=14;while(land<98&&high(land)-fly(x,p,land,smooth(4,20,land),down(land),{rest:.6})[1]>0)land+=.5;
    comeDown(x,c<.4?x.back:x.front,p,h,{px:X+side*14+out*s*spent(h,kd*.8),low,high,down,land,much,stay:max(0,min((10+24*e)*life,82+40*life-land)),k:1,roll:sign(()=>b)*2.4*spent(h,.12),thrown:-PI/2+side*.9,slide:side*9});
  }
  x.shine(X,F-20,86*s**.5,.34*exp(-t/5));
};
const strewn=deal(3523,{'drift.petal':[34,14],'drift.leaf':[18,8],'drift.feather':[17,9],'drift.snow':[70,16]});
/** From one point to all sides. The throw is spent at once; then the air holds them, and they sink as they do. */
export const burst=x=>{
  const {X,F:Y,t,k:{spread:s,life}}=x,L=strewn(x),n=L.length;
  for(const p of L){
    const [a,b,c,d,e]=p.o,h=t+.8-(p.big?0:e*1.2),end=(56+23*d)*life;if(h<=0||h>=end)continue;
    const u=h/end,w=(p.i+a*.7)/n*TAU*(n%2?2:3)+c*.4,far=(p.big?50+62*b:26+92*b)*(isSnow(x)?.95:1),go=spent(h,isFeather(x)||x.material==='drift.leaf'?.113:.15),much=smooth(3,19,h);
    const whirl=sign(()=>d)*(2+3*c)*spent(h,.13),at=fly(x,p,h,much,held(h,18)*min(1,1/life),{roll:isFeather(x)?whirl*.3:whirl,thrown:w+whirl*.4});
    show(x,c<.45?x.back:x.front,p,X+cos(w)*(3+far*go)*s+at[0],Y+sin(w)*(3+far*.82*go)*s-8*go+at[1],at,{k:1-smooth(.8,1,u),grow:(1-.45*exp(-h*.6))*(1-(isFeather(x)?0:.3)*smooth(.75,1,u)),open:1-.5*exp(-h*.28),gone:.55*smooth(.74,1,u)});
  }
  x.shine(X,Y,92*s**.5,t<1?.5:.4*exp(-t/6));
};
const taken=deal(3529,{'drift.petal':[34,15],'drift.leaf':[18,8],'drift.feather':[14,7],'drift.snow':[74,16]});
// what a gust does to each: how long it takes to be brought up to speed, how long it runs on afterwards, and how well it is lifted
const YIELDS={'drift.petal':[3,6,26],'drift.leaf':[6.5,9,20],'drift.feather':[4.5,5,24],'drift.snow':[2,11,10]};
/** A gust goes through a cloud of them and takes them along to one side; when it lets go they slow down and sink. However wide they are spread, the last stretch is slower and slower, so none
 *  of them leaves the board in any direction. */
const FAR=240;
export const gust=x=>{
  const {X,F:Y,t,turn,k:{spread:s,life}}=x,L=taken(x),n=L.length,[slow_,on,lift]=YIELDS[x.material],c=cos(turn),z=sin(turn),D=14,U=9.8;
  for(const p of L){
    const [a,b,d,e,g,o]=p.o,q=sqrt((p.i+a)/n),w=p.i*2.39996,along=cos(w)*q*42,across=sin(w)*q*52,h=t+3.4-(along+42)/13-g*1.4,end=(40+20*e)*life;if(h<=0||h>=end)continue;
    const y=slow_*(.8+.5*b)*(p.big?1.15:.9),v=1-exp(-min(h,D)/y),path=U*(min(h,D)-y*v+(h>D?v*on*(1-exp(-(h-D)/on)):0))*(.82+.36*d),u=h/end,much=smooth(8,26,h);
    const fan=across*.0042*path+sin(path*.028+o*TAU)*9*min(1,path/50),roll=sign(()=>o)*path*(isFeather(x)?.006:.034),at=fly(x,p,h,much,held(h,16)*min(1,1/life),{roll,thrown:turn+(o-.5)*.7});
    const A=along+path*s,B=across+fan*s,X_=c*A-z*B+at[0],Y_=z*A+c*B-lift*smooth(0,D+4,h)*(1-.55*smooth(D,40,h))*(.6+.8*b)+at[1],r=hypot(X_,Y_),near=r>FAR?(FAR+125*(1-exp((FAR-r)/125)))/r:1,px=X+X_*near,py=Y+Y_*near;
    if(isSnow(x)&&h<D+12){const l=U*v*(h>D?exp(-(h-D)/on):1)*1.5;trail((f,X,Y,c,k)=>x.put(f,X,Y,c,k),x.back,px,py,px-c*l,py-z*l,0,v=>x.T[v<.3?6:4],.6,{thin:.8});}
    show(x,d<.42?x.back:x.front,p,px,py,at,{k:smooth(-.6,1.4,h)*(1-smooth(.78,1,u)),grow:1-(isFeather(x)?0:.3)*smooth(.75,1,u),gone:.55*smooth(.74,1,u)});
  }
};
const CLIMB=72,wound=deal(3541,{'drift.petal':[30,12],'drift.leaf':[19,7],'drift.feather':[12,4],'drift.snow':[76,14]}),TURNS={'drift.petal':[1.7,2.4],'drift.leaf':[1.4,2],'drift.feather':[1,1.4],'drift.snow':[2,2.8]};
/** Up round a body on a widening coil, the far half of it behind the body, and flung out at the top. Without a seam. */
export const spiral=x=>{
  const {X,F,k:{spread:s}}=x,L=wound(x),n=L.length;
  for(const p of L){
    const [a,b,c,d,e]=p.o,span=(.68+.3*b)*CLIMB,h=wrap(x.t-(p.i+a*.8)*CLIMB/n,CLIMB);if(h>=span)continue;
    const u=h/span,[lo,hi]=TURNS[x.material],th=c*TAU+mix(lo,hi,d)*TAU*u,near=sin(th)>0,fling=smooth(.76,1,u),r=(30+20*u**.8)*(.86+.3*e)+fling*40,y=(4+126*u**.92)+8*(a-.5);
    const px=X+cos(th)*r*s,py=F-y+sin(th)*r*s*.3,at=fly(x,p,h,.35,0,{roll:sign(()=>e)*h*(isFeather(x)?.02:.13),thrown:(sin(th)>0?0:PI)+.5*cos(th)});
    const k=min(1,u*7)*(1-smooth(.84,1,u)),f=near?x.front:x.back;
    if(isSnow(x))for(let i=1;i<=7;i++){const q=th-i*.045;x.put(f,X+cos(q)*r*s,F-y+i*.5+sin(q)*r*s*.3,x.T[near?6-(i>>1):3],k*(1-i/9));}
    show(x,f,p,px,py+at[1]*.4,at,{k,cold:near?0:2,grow:.55+.45*smooth(0,.2,u)});
  }
};
const GALE=80,driven=deal(3547,{'drift.petal':[46,18],'drift.leaf':[24,10],'drift.snow':[230,34]});
/** Driven along by a gale, almost flat, over the floor and past it. Without a seam. The way it blows is only left or right. */
export const gale=x=>{
  const {X,F,turn,k:{spread:s}}=x,L=driven(x),n=L.length,way=cos(turn)<0?-1:1,fast=isSnow(x),reach=238*s;
  for(const p of L){
    const [a,b,c,d,e]=p.o,span=(fast?28+18*b:46+24*b)*(p.big?1.1:1),h=wrap(x.t-(p.i*.6180339887+a*.3)%1*GALE,GALE);if(h>=span)continue;
    // a gust in the middle of the way: quick there, slower before and after it
    const u=h/span,g=.055*sin(TAU*(u-.5))/(TAU*.055)*.62,A=(u*2-1+g*.62)*reach,speed=reach*2/span*(1+.62*.62*cos(TAU*(u-.5))),hight=6+150*((p.i*.7548777+c*.7)%1),sinks=(fast?26:16)*(u-.5)+(fast?0:10*sin(u*TAU*(1+d)+e*TAU));
    const px=X+way*A,py=min(F+2,F-hight+sinks),k=min(1,min(u,1-u)*9),at=fly(x,p,h,.4,0,{roll:h*.16*sign(()=>e)}),f=d<.4?x.back:x.front;
    if(fast)trail((f,X,Y,c,k)=>x.put(f,X,Y,c,k),f,px,py,px-way*speed*.85,py-speed*.03,0,v=>x.T[p.big?(v<.3?8:v<.6?6:4):v<.25?7:v<.6?5:3],k*(p.big?.95:.8),{thin:.72});
    show(x,f,p,px,py,at,{k,cut:F+3});
  }
};

// ---- the seamless samples: a few of them that sink through the board, one after the other
const few=deal(3559,{'drift.petal':[9,5],'drift.leaf':[5,2],'drift.feather':[4,2],'drift.snow':[26,6]});
const sinking=x=>{
  const R=BOARD.frames,L=few(x),n=L.length,tall=isFeather(x)?84:116;
  for(const p of L){const h=wrap(x.t+(p.i*.6180339887%1)*R,R),u=h/R,at=fly(x,{...p,sink:tall/R,A:p.A*.6},h,1,h,{});
    show(x,x.front,p,x.X+((p.i*2.6180339887+.5)%n/n-.5)*188,x.F-(isFeather(x)?104:124)+at[1],[at[0]*0+at[0],...at.slice(1)],{k:smooth(0,.12,u)*(1-smooth(.88,1,u))});}
};

/** id → {name,from,note,begins,draw(x)}. `from` are the finished effects that have it in them: the lists can be searched by their names. */
export const DRIFT_MATERIALS=[
  {id:'drift.petal',name:'꽃잎',tint:'blossom',from:['weather/cherry-blossoms','nature/healing-bloom','holy/heal'],
    note:'얇게 휘어진 꽃잎입니다. 가벼워서 작은 고리를 그리며 돌고, 바람이 불면 가장 먼저 실려 갑니다.',begins:'drift.burst',draw:sinking},
  {id:'drift.leaf',name:'나뭇잎',tint:'amber',from:['weather/falling-leaves','nature/tornado','nature/leaf-storm'],
    note:'잎맥과 대가 있는 잎입니다. 좌우로 크게 흔들리며 내려오고, 흔들림의 가운데에서 빨라집니다. 뒤집히면 옅은 뒷면이 보입니다.',begins:'drift.toss',draw:sinking},
  {id:'drift.feather',name:'깃털',tint:'down',from:['holy/feather-burst','holy/resurrection'],
    note:'깃가지를 한 올씩 그린 깃털입니다. 던진 힘이 곧 다하면 공기에 얹혀 천천히 기우뚱거리며 내려옵니다.',begins:'drift.burst',draw:sinking},
  {id:'drift.snow',name:'눈송이',tint:'snow',from:['weather/snow','weather/blizzard','ice/blizzard-vortex'],
    note:'몇 칸으로 뭉친 작은 눈입니다. 곧게 가라앉아 바닥에서 녹고, 바람이 세면 꼬리를 끌며 날아갑니다. 결정이 보이는 큰 눈은 「눈결정」에 있습니다.',begins:'drift.fall',draw:sinking}
].map(m=>({group:'drift',users:[],drift:true,...m}));
export const DRIFT_FORMS={
  'drift.petal':{name:'꽃잎 모양',values:{blossom:'끝이 갈라진 벚꽃잎',long:'길고 둥근 꽃잎'}},
  'drift.leaf':{name:'잎 모양',values:{mixed:'네 가지 섞기',maple:'단풍잎',oak:'물결진 참나무잎',round:'둥근 잎',slim:'가는 버들잎',flat:'작고 납작한 잎'}},
  'drift.feather':{name:'깃털 모양',values:{body:'폭이 넓은 깃',quill:'길게 뻗은 날개깃'}},
  'drift.snow':{name:'눈 모양',values:{clot:'뭉친 눈',star:'별 모양 눈'}}
};
export const DRIFT_KNOBS={
  land:{name:'바닥에 닿음',min:0,max:2,step:.1,value:1,hint:'내려앉아 미끄러지고 머무는 정도. 0이면 바닥에 닿기 전에 사라집니다'},
  turn:{name:'방향',min:-180,max:180,step:5,value:0,unit:'°',hint:'바람이 부는 쪽. 0이면 오른쪽입니다. 바닥을 따라 몰아치는 것은 왼쪽과 오른쪽만 가립니다'},
  edge:{name:'어두운 테',min:0,max:1,step:.1,value:0,always:true,hint:'밝은 배경이나 겹친 빛 위에서 모양이 보이게 두르는 어두운 선'}
};
const PIECES=['size','spread','amount','life'],ALL=['drift.petal','drift.leaf','drift.feather','drift.snow'];
export const DRIFT_MOTIONS=[
  {id:'drift.fall',name:'흔들리며 떨어짐',note:'위에서 흔들리며 내려와 바닥에 눕고, 잠시 뒤 사라집니다. 5초 남짓마다 이음새 없이 되풀이됩니다.',materials:ALL,knobs:['size','spread','amount','land'],round:true,at:'floor',W:760,H:290,X:380,Y:252,frames:()=>ROUND,draw:x=>fall(x)},
  {id:'drift.toss',name:'솟았다 내려앉음',note:'바닥을 친 충격에 한꺼번에 떠올랐다가 흔들리며 내려와 눕습니다. 내리찍기나 착지에 씁니다.',materials:ALL,knobs:[...PIECES,'land'],at:'floor',W:760,H:260,X:380,Y:222,shows:12,frames:life=>ceil(96+40*life),draw:x=>throwUp(x)},
  {id:'drift.burst',name:'사방으로 흩어짐',note:'한 점에서 사방으로 튀어 나가고, 곧 공기에 붙들려 저마다 흔들리며 가라앉습니다.',materials:ALL,knobs:PIECES,at:'middle',W:640,H:590,X:320,Y:240,shows:10,frames:life=>ceil(79*life)+1,draw:x=>burst(x)},
  {id:'drift.gust',name:'바람에 쓸려 감',note:'한 차례 센 바람이 지나가며 한쪽으로 휩쓸어 갑니다. 가벼운 것은 바로, 무거운 것은 늦게 따라갑니다. 방향으로 바람이 부는 쪽을 고릅니다.',materials:ALL,knobs:[...PIECES,'turn'],at:'middle',W:840,H:840,X:420,Y:420,shows:11,frames:life=>ceil(59*life)+3,draw:x=>gust(x)},
  {id:'drift.spiral',name:'감아 오름',note:'서 있는 대상을 빙 돌며 솟아오릅니다. 뒤쪽은 대상 뒤에, 앞쪽은 앞에 그립니다. 이음새 없이 되풀이됩니다.',materials:ALL,knobs:['size','spread','amount'],round:true,at:'floor',W:560,H:280,X:280,Y:226,frames:()=>CLIMB,draw:x=>spiral(x)},
  {id:'drift.gale',name:'세차게 몰아침',note:'거의 누운 채 한쪽으로 빠르게 지나갑니다. 눈은 꼬리를 끕니다. 방향으로 왼쪽과 오른쪽을 고르고, 이음새 없이 되풀이됩니다.',materials:ALL.filter(m=>m!=='drift.feather'),knobs:['size','spread','amount','turn'],round:true,at:'floor',W:1024,H:230,X:512,Y:200,frames:()=>GALE,draw:x=>gale(x)}
].map(m=>({drift:true,...m}));

/** One picture of a movement or of a sample. `material` is one of DRIFT_MATERIALS; an unknown `tint` is the colour the material starts with. */
export function driftPicture({W,H,X,Y,draw,frame},material,{seed=1,tint,size=1,spread=1,amount=1,life=1,form,land=1,turn=0,edge=0}={}){
  const {T,B,lamp}=DRIFTS[tint]??DRIFTS[DRIFT_MATERIALS.find(m=>m.id===material).tint],on=sheet(W,H,lamp);
  if(frame!==null){
    const x={...on,W,H,t:frame,seed,material,T,B,form:form??Object.keys(DRIFT_FORMS[material].values)[0],turn:turn*PI/180,X,F:Y,k:{size,spread,amount,life,land},keep:amount>=1?()=>true:i=>(i*.6180339887+.37)%1<amount};
    draw(Object.assign(x,making(x)));
  }
  if(edge>0)on.outline(T[0],edge);
  on.develop();
  return {back:on.back,front:on.front};
}
