// Dust that a blow drives over the floor: lumps of unlike size that roll, hang together and let go from the outside. The confirmed drawings of the hammer, the falling boulder, the quake and
// eight more each carried the same sums as text of their own.
// As with the other files here the sum is written once. An effect keeps the place that is hit, the way its dust is driven, how heavy it is, when it sets out, how long it stays and its
// colours, and gives them from outside; recompose-layers.mjs puts the piece back into the complete effects and compares every cell.
//
//   lumps      the brush: a list of lumps, back to front, painted as one body   all eleven
//   swollen    how large one has grown                                          those whose original does not say it otherwise
//   back       how far one is held back before the edge of a picture            those
//   roll       dust on the floor: a loaf that rolls, a smaller one on its back,  the ten beside the dirt explosion
//              and a thin tail to where it came from
//   stand      dust that rises, with loose earth under it down to the place     nine of them; around the roots nothing rises
//   settle     dust that is knocked loose, sags and is left as a smear          thorns, dirt explosion
//
// The grain smoke of the assembly kit adds its puffs up and thins at the rim, its curled smoke opens from the middle. A lump of this one is torn from its outside inwards and covers what is
// behind it, and none of the two can be set to do that.
//
// What makes a dust that of one effect stays there: where every puff set out, read back from the particles of its original; the three jolts of the quake, the row of the thorns, the ring round
// the feet, and the way the dirt explosion throws its column, its arms and its skirt.
import {dice,keep} from '../remake-1/relief-forge.js';
import {sheet} from './lights.js';

const {sin,cos,sqrt,floor,ceil,round,min,max,abs,hypot,sign,exp,PI,imul}=Math,TAU=PI*2,part=x=>x-floor(x);
// as the effects have it: the step from 0 at `a` to 1 at `b`
const smooth=(a,b,x)=>{const t=min(1,max(0,(x-a)/(b-a)));return t*t*(3-2*t);};

// ---- the brush
const N=128,REACH=1.3,STEPS=1024,STEP=TAU/STEPS;
const lattice=Float64Array.from({length:N*N},(_,i)=>{let v=imul(i+137,668265263)^imul(i+71,374761393);v=imul(v^(v>>>13),1274126177);return Math.fround(((v^(v>>>16))>>>0)/2147483648-1);});
const wheel=Float64Array.from({length:STEPS*2},(_,i)=>(i&1?sin:cos)((i>>1)*STEP));
const noise=(out,X,Y,n)=>{
  for(let k=0;k<n;k++){
    const x=X[k],y=Y[k],i=floor(x),j=floor(y),a=x-i,b=y-j,u=a*a*(3-2*a),v=b*b*(3-2*b),l=i&127,r=(i+1)&127,t=(j&127)*N,d=((j+1)&127)*N;
    out[k]=(lattice[l+t]*(1-u)+lattice[r+t]*u)*(1-v)+(lattice[l+d]*(1-u)+lattice[r+d]*u)*v;
  }
};
// cosine and sine from 1024 directions and the rest of the angle; the next term of either series is below what a number can hold
const directions=(C,S,X,n)=>{
  for(let k=0;k<n;k++){
    const q=floor(X[k]/STEP+.5),r=X[k]-q*STEP,rr=r*r,at=(q&1023)*2,c=wheel[at],s=wheel[at+1],dc=1-rr*(.5-rr/24),ds=r*(1-rr*(1/6-rr/120));
    C[k]=c*dc-s*ds;S[k]=s*dc+c*ds;
  }
};
let red=new Float32Array(0),green,blue,cover,cell=new Int32Array(0),row;
/**
 * Paints lumps, back to front, as one body. Each is {x,y,rx,ry,tilt,spin,turn,key,a,release,tones,shade,swirl,rough}: its middle and two radii, the side it rolls to and how far it has, its
 * density, how much of its surface has come off, and its tones from light to dark. `veil` keeps many thin ones from adding up to a solid one, `bias` is how dark the body is on the whole.
 * What comes back is where it lies and lay(x,y,put): put(colour,density) for a cell that has something. It is there until the next body is painted.
 */
export const lumps=(list,{veil=.6,bias=.6}={})=>{
  let x0=Infinity,y0=Infinity,x1=-Infinity,y1=-Infinity;
  for(const {x,y,rx,ry,tilt=0} of list){const w=(tilt?max(rx,ry):rx)*REACH,h=(tilt?max(rx,ry):ry)*REACH;x0=min(x0,floor(x-w));y0=min(y0,floor(y-h));x1=max(x1,ceil(x+w));y1=max(y1,ceil(y+h));}
  if(!list.length)return null;
  const W=x1-x0+1,H=y1-y0+1;
  if(red.length<W*H)[red,green,blue,cover]=Array.from({length:4},()=>new Float32Array(W*H));else cover.fill(0,0,W*H);
  if(cell.length<W){cell=new Int32Array(W);row=Array.from({length:13},()=>new Float64Array(W));}
  const [GX,U,V,D,ROLL,RELIEF,X,Y,C,S,WAVE,BILLOW,FINE]=row;
  // nearest first: a cell that is covered needs no more shading
  for(let m=list.length-1;m>=0;m--){
    const {x,y,rx,ry,tilt=0,spin,turn,key,a,release,tones,shade=0,swirl,rough=1}=list[m];
    const wide=tilt?max(rx,ry):rx,tall=tilt?max(rx,ry):ry,tc=cos(tilt),ts=sin(tilt),last=tones.length-1,detail=min(1,min(rx,ry)/15),peel=min(1,release*1.8);
    // no bump of the outline reaches further out than this; the part of a row inside of that ellipse has one cell to spare at both ends
    const top=1+detail*.42,limit=min(REACH*REACH,1+rough*.42*top/(1+.7*top)+1e-9),xx=(tc/rx)**2+(ts/ry)**2,xy=tc*ts*(1/rx**2-1/ry**2),yy=(ts/rx)**2+(tc/ry)**2;
    for(let cy=floor(y-tall*REACH),end=ceil(y+tall*REACH);cy<=end;cy++){
      const gy=cy+.5-y,mid=-xy*gy/xx,half=mid*mid-(yy*gy*gy-limit-1e-6)/xx;if(half<0)continue;
      const from=max(x0,floor(x+mid-sqrt(half)-.5)),to=min(x1,ceil(x+mid+sqrt(half)-.5)),start=(cy-y0)*W-x0;let n=0;
      for(let cx=from;cx<=to;cx++){
        if(cover[start+cx]>.985)continue;
        const gx=cx+.5-x,u=(gx*tc+gy*ts)/rx,v=(gy*tc-gx*ts)/ry,d=u*u+v*v;if(d>limit)continue;
        cell[n]=start+cx;GX[n]=gx;U[n]=u;V[n]=v;D[n++]=d;
      }
      if(!n)continue;
      // the outline turns with the lump and follows its roll once it comes off
      for(let k=0;k<n;k++){const f=max(0,1-D[k]*.75);ROLL[k]=spin*f*f*swirl;X[k]=turn*.5+ROLL[k]*peel;}
      directions(C,S,X,n);
      for(let k=0;k<n;k++){const ou=U[k]*C[k]+V[k]*S[k],ov=V[k]*C[k]-U[k]*S[k];C[k]=ou;S[k]=ov;X[k]=2.2*ou+key*1.9;Y[k]=2.2*ov-key;}
      noise(WAVE,X,Y,n);
      for(let k=0;k<n;k++){X[k]=3.4*C[k]-2.7*S[k]-key;Y[k]=3.4*S[k]+2.7*C[k]+key*.6;}
      noise(FINE,X,Y,n);
      let kept=0;
      for(let k=0;k<n;k++){
        const bump=WAVE[k]+detail*.42*FINE[k],relief=1-D[k]+rough*.42*(bump>0?bump/(1+.7*bump):bump);
        cell[kept]=cell[k];GX[kept]=GX[k];U[kept]=U[k];V[kept]=V[k];ROLL[kept]=ROLL[k];RELIEF[kept]=relief;if(relief>0)kept++;
      }
      if(!kept)continue;
      // the surface is twisted the more the nearer to the middle, so its folds roll up
      for(let k=0;k<kept;k++)X[k]=turn*.5+ROLL[k];
      directions(C,S,X,kept);
      for(let k=0;k<kept;k++){const su=U[k]*C[k]+V[k]*S[k],sv=V[k]*C[k]-U[k]*S[k];C[k]=su;S[k]=sv;X[k]=1.7*su+key;Y[k]=1.7*sv+key*.37;}
      noise(WAVE,X,Y,kept);
      for(let k=0;k<kept;k++){X[k]=3.1*C[k]+key*.7+WAVE[k]*.6;Y[k]=3.1*S[k]+key;}
      noise(BILLOW,X,Y,kept);
      for(let k=0;k<kept;k++){X[k]=6*C[k]+key*1.3+WAVE[k];Y[k]=7*S[k]+BILLOW[k]*.5;}
      noise(FINE,X,Y,kept);
      for(let k=0;k<kept;k++)X[k]=3.4*U[k]+turn;
      directions(C,S,X,kept);
      for(let k=0;k<kept;k++){
        const relief=RELIEF[k],wave=WAVE[k],billow=BILLOW[k],fine=FINE[k],fold=abs(V[k]+.2-.32*S[k]-.4*wave);
        // it comes off from the outside first, then along its folds
        const outside=relief-release*(1.17-.45*wave+detail*(.27*billow+.18*fine)),inside=release?1.35*(1-release*.8)-.6-.26*wave-.2*billow-.1*fine+.26*fold:1,skin=min(outside,inside);
        if(skin<=0)continue;
        // the light stays above on the left, whichever way a lump rolls
        const z=sqrt(relief),light=-.42*GX[k]/wide-.78*gy/tall+.34*z+.4*wave+detail*(.2*billow-.3*max(0,1-fold*4)*z+.06*fine),tone=tones[max(0,min(last,floor((bias-light*.56)*(last+1)+shade)))];
        const edge=min(1,skin/.16),own=a*(.6+.4*edge*edge*(3-2*edge)),i=cell[k],before=cover[i],add=own*(1-before)*(before?1-veil*(1-own):1);
        if(!before)red[i]=green[i]=blue[i]=0;
        red[i]+=(tone&255)*add;green[i]+=(tone>>>8&255)*add;blue[i]+=(tone>>>16&255)*add;cover[i]+=add;
      }
    }
  }
  return {x0,y0,x1,y1,lay(x,y,put){
    const cx=x-x0,cy=y-y0;if(cx<0||cy<0||cx>=W||cy>=H)return;
    const i=cy*W+cx,q=cover[i];if(q>.01)put((0xff000000|round(red[i]/q)|round(green[i]/q)<<8|round(blue[i]/q)<<16)>>>0,min(1,q));
  }};
};

// ---- what becomes of one puff. `age` counts in seconds, `o` is how much of its life is gone and `k` what is left, and e, e2 and e3 are its three dice, each the same for all of its life.
/** The radius of one that swells quickly at first and then by `more`. */
export const swollen=(size,o,more)=>size*(.65+min(1,o*2.5)*.45+o*more);
/** How far one that ran `run` cells is held back, so that it stops softly within `soft` cells of the edge. `half` is how far it reaches itself. */
export const back=(run,half,edge,soft)=>{const over=max(0,abs(run)+half-edge+soft);return sign(run)*(over-soft*(1-exp(-over/soft)));};
/**
 * Dust on the floor. `low` are its puffs {dx,up,age,k,o,e,e2,e3,own,out,key,weight,tones}: how far one is from `at`, how high its original hangs over its own radius, its radius, the side it runs
 * to and how heavy it counts. `way` is how much more goes on to the right, `gather` how near puffs still hang together, `large` how much larger the largest are, `reach` how far any gets,
 * `flat` and `tall` their shape, `tail` and `drag` the length and the density of the thin dust behind. Comes back as the thin dust and, in front of it, the loaves.
 */
export const roll=(low,{at,way,gather,large,reach,flat,tall,tail,drag})=>{
  const thinned=[],loaves=[];
  // the side that got the heavier ones grows and runs further, so that the two are not each other's mirror image
  let right=0,both=0;for(const m of low){m.weight*=.08+m.e**3;both+=m.weight;right+=m.out*m.weight;}
  const lead=both?right/both:0;
  for(const {dx,up,age,k,o,e,e2,e3,own,out,key,tones} of low){
    // the few heavy ones draw the light ones to them: the row breaks up into banks with gaps between
    let mid=0,sum=0;for(const n of low)if(n.out===out){const w=n.weight*exp(-(((n.dx-dx)/gather)**2));mid+=w*n.dx;sum+=w;}
    const ahead=out*way,more=out*lead,near=1-smooth(35,75,abs(dx)),pull=sum?(mid/sum-dx)*.65*smooth(.05,.45,age)*(1-e):0;
    const size=(.42+large*e**1.7)*(1+.3*more),come=min(1,age*(14-8*e2)),thin=k**.6*(1-smooth(.68+.22*e2,1,o)),gone=smooth(.25+.3*e2,1,o);
    const rx=own*size*flat*(1+.3*e2+.2*ahead),ry=min(rx*.8,own*size*tall*(1-.22*e)*(.72+.6*e3-.13*ahead)*(1+.2*smooth(0,.6,o)*e));
    // it slopes down to the side it runs to and rests on the floor; a large one lifts a little of what its original rises
    const tilt=out*(.3*e2-.08)*(1-o*.6),half=hypot(rx*sin(tilt),ry*cos(tilt)),lift=max(0,up)*(.06+.34*e*e3)*smooth(.2,1,o);
    const run=(dx+pull)*(1+(.22*ahead+.2*more)*near*smooth(0,.7,age)),x=at+run-back(run,rx*1.2,reach,24);
    const y=-half*.88-lift,body={x,y,rx,ry,tilt,spin:-out,turn:e3*6+out*age*(1.2+e2),key,swirl:1.6-.8*gone,rough:1.15+.4*o,a:.84*come*thin,release:.05+(.42+.2*e)*gone,tones,shade:.55-.5*e+.35*o};
    loaves.push(body);
    // over the back of a large one rolls a smaller one, or it would lie there as a plain loaf
    const bump=smooth(.4,.7,e),u=1.3*e2-.55;
    if(bump>0)loaves.push({...body,x:x+out*rx*u,y:y-ry*(.35+.3*e3)*cos(u*1.4),rx:rx*(.36+.14*e3)*(.7+.3*bump),ry:ry*(.52+.2*e2)*(.7+.3*bump),tilt:0,turn:e2*6+out*age*(1.8+e3),key:key+7,a:body.a*bump,shade:body.shade-.25});
    const long=own*(tail+.8*e2),h=own*(.3+.2*e3)*(1+.3*o);
    thinned.push({x:x-out*(rx*.5+long*.55),y:-h*.8,rx:long,ry:h,tilt:0,spin:-out,turn:e*6+out*age*.6,key:key+17,swirl:.9,rough:1.6,a:drag*come*thin*smooth(.04,.3,age),release:.08+.45*gone,tones,shade:.9-.3*e});
  }
  return [thinned,loaves];
};
/** Dust that rises at (x,y), and `foot` lumps of loose earth between it and the place `at` on the floor, wide where they lie. `lean` tips it to the right with `way`, `sink` holds it down. */
export const stand=({x:x0,y:y0,age,k,o,e,e2,e3,own,key,tones},{at,way,lean,sink,foot})=>{
  const side=e3<.5?-1:1,since=smooth(.1,.9,age),come=min(1,age*12),r=own*(.6+.75*e**1.5),thin=k**.6*(1-smooth(.68,1,o)),gone=smooth(.3+.25*e2,1,o);
  const x=x0-way*y0*lean*since+side*2*e2,y=y0*(1-(sink+.2*e2)*since),loose=[];
  const top={x,y,rx:r*(1.05+.2*e2),ry:r*(1.03-.12*e2),tilt:way*.3*since*e3,spin:side,turn:e3*6+side*age*(1+e2),key,swirl:1.7-.9*smooth(.3,.8,o),rough:1.05+.5*o,a:.8*come*thin,release:.44*gone,tones,shade:.15+.5*o-.3*e};
  for(let i=0;i<foot;i++){
    const u=(i+.35+.5*e2)/foot,w=own*(1.2-.4*u)*(.7+.5*part(e*7+i*.37));
    loose.unshift({x:at+(x-at)*u**1.3+(part(e3*5+i*.61)-.5)*own*(3.2-2.6*u),y:min(y*u,-w*.8),rx:w*(1.45-.45*u),ry:w*(.85+.2*u),tilt:(part(e*3+i*.4)-.5)*.8,spin:side,turn:e*6-side*age*1.3,key:key+31+i*13,
      swirl:1.3,rough:1.35,a:.64*come*thin*smooth(.03,.2,age-.05*i),release:.05+.44*gone,tones,shade:.5-.35*u+.4*o});
  }
  return [loose,top];
};
/**
 * Dust that is knocked loose and never rises: `list` are its puffs {x,age,o,e,e2,e3,own,out,key,weight,tones}. Each is pushed to its side, sags by `settle` and is left as a smear that reaches back
 * by `tail`; for a moment a heap of the height `kick` stands over the place. `mild` is how dense it is. Comes back as the smears, the heaps and the loaves, back to front.
 */
export const settle=(list,{gather,large,flat,tall,tail,settle:low,kick,mild})=>{
  const smears=[],heaps=[],loaves=[];
  for(const {x:x0,age,o,e,e2,e3,own,out,key,tones} of list){
    // the light ones close up to the heavy one next to them: places with gaps between, and no row
    let mid=0,sum=0;for(const n of list){const w=n.weight*exp(-(((n.x-x0)/gather)**2));mid+=w*n.x;sum+=w;}
    const k=1-o,close=.6*smooth(.02,.25,age)*(1-e),x=x0+(mid/sum-x0)*close,size=.5+large*e**1.6,come=min(1,.4+age*18)*min(1,max(0,k-.012)*14),sag=1-low*smooth(.1,.85,o),gone=smooth(.25+.3*e2,1,o);
    const rx=own*size*flat*(1+.35*smooth(0,.8,o)),ry=max(.9,own*size*tall*(.8+.4*e3)*sag),a=mild*come*min(1,k*(1.5+.6*e))**1.1;
    const body={spin:-out,turn:e3*6+out*age*(1.5+e2),key,swirl:1.5-.6*o,rough:1.1+.5*o,tones},behind=own*(tail+.6*e2)*smooth(0,.3,o),h=max(.8,own*(.3+.15*e3)*sag);
    smears.push({...body,x:x-out*(rx*.4+behind*.5),y:-h*.7,rx:own*.6+behind,ry:h,tilt:0,key:key+17,rough:1.5,a:a*.62,release:.08+.45*gone,shade:.75});
    if(e>.35&&kick)heaps.push({...body,x:x-out*own*.5,y:-ry*(.9+kick*(1-smooth(0,.4,o))),rx:own*size*.7,ry:own*size*.62*(1-.5*smooth(.1,.6,o)),tilt:0,key:key+7,a:a*(1-smooth(.35,.75,o)),release:.1+.5*smooth(.1,.7,o),shade:-.05});
    loaves.push({...body,x,y:-ry*.86,rx,ry,tilt:out*.1*(1-o),a,release:.05+.5*gone,shade:.45-.45*e+.3*o});
  }
  return [smears,heaps,loaves];
};

// ---- colours. A dust has five tones that are made of one: those of the quake, the hammer, the boulder, the dirt explosion and the roots.
const mixed=(c,d,k)=>c.map((v,i)=>v+(d[i]-v)*k),packed=c=>(0xff000000|round(c[2])<<16|round(c[1])<<8|round(c[0]))>>>0;
const SHADES=[[.2,1],[.06,1],[0,.92],[0,.74],[0,.56]],toned=(c,o)=>{const pale=mixed(c,[255,255,255],.1*o),dull=pale.map(v=>v*.88),soft=.55*smooth(.4,.9,o);return SHADES.map(([w,s])=>packed(mixed(mixed(pale,[255,255,255],w).map(v=>v*s),dull,soft)));};
const dusty=(name,hex)=>{const c=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16));return Object.freeze({name,c,T:toned(c,0).reverse()});};
export const DUSTS={soil:dusty('흙빛','#a68f7d'),stone:dusty('돌빛','#6b5f85'),ash:dusty('잿빛','#9e9294'),loam:dusty('짙은 흙빛','#7a6850'),sand:dusty('마른 흙빛','#a8824e')};

// ---- the ways a layer can lie on its floor, counted in the pixels and the seconds of the effects they are from; two cells of a layer are one of those pixels.
// low, high and loose: the puffs that run over the floor, those that rise and those that sag. `fades` belongs to how long it lasts. Of each: how many, from which place [x,height], how fast [x,up], how large, how long, how late.
// The heavy ones are dealt: every side has one that carries the rest, and the seventh of each lasts as long as any can, so that no movement ends in bare pictures.
const PIXEL=2,DECK=[.97,.3,.62,.1,.8,.22,.45,.04,.7,.16,.54,.36];
const WAYS={
  press:{fades:.907,look:{way:0,gather:15,large:1,reach:104,flat:1.3,tall:.95,tail:1.45,drag:.58,lean:0,sink:.15,foot:2},
    low:{n:18,x:[2,10],h:[1,6],v:[42,126],up:[2,14],size:[6,8.8],life:[.95,1.45],t0:[0,.06]},high:{n:5,x:[0,6],h:[3,8],v:[-16,16],up:[28,70],size:[5,7],life:[1,1.4],t0:[.02,.1]}},
  drive:{fades:.898,look:{way:.9,gather:13,large:.85,reach:112,flat:1.32,tall:.86,tail:1.55,drag:.6,lean:.4,sink:.2,foot:3},
    low:{n:19,ahead:13,x:[1,9],h:[1,6],v:[48,148],slow:[30,78],up:[2,13],size:[5.6,8.4],life:[1,1.5],t0:[0,.06]},high:{n:5,x:[-3,6],h:[3,9],v:[-10,24],up:[36,84],size:[5,7],life:[1,1.45],t0:[.02,.1]}},
  trail:{fades:.898,look:{way:.6,gather:14,large:1,reach:140,flat:1.3,tall:.9,tail:1.5,drag:.55},
    low:{n:26,along:[-66,58],x:[-2,2],h:[0,3],v:[30,88],up:[4,15],size:[4,6.2],life:[.75,1.2],t0:[0,.03],over:.2}},
  heave:{fades:.9,look:{way:0,gather:14,large:.95,reach:96,flat:1.28,tall:.92,tail:1.4,drag:.55,lean:0,sink:.08,foot:3},apart:.45,
    low:{n:12,x:[2,9],h:[1,5],v:[34,104],up:[2,14],size:[5.4,8],life:[.95,1.4],t0:[0,.07]},high:{n:10,x:[0,8],h:[3,12],v:[-26,26],up:[52,138],size:[6,8.8],life:[1.15,1.75],t0:[0,.12]}},
  ring:{fades:.862,look:{way:0,gather:10,large:1.1,reach:88,flat:1.2,tall:1,tail:1.2,drag:.42},hollow:.6,
    low:{n:26,round:true,x:[3,5],h:[1,1.7],v:[84,186],up:[2,10],size:[3.8,5.8],life:[.62,.98],t0:[.01,.13]}},
  sink:{fades:.896,look:{gather:8,large:1.1,flat:1.35,tall:1.02,tail:1.4,settle:.56,kick:.95,mild:.74},places:[-36,6,42],reach:74,
    loose:{n:18,x:[0,3],h:[.5,2],v:[14,58],size:[3.6,6],life:[.62,1.05],t0:[0,.04],over:.16}}
};
const span=([a,b],q)=>a+(b-a)*q;
// the puffs of a movement: dealt from a seed
const dealt=keep(key=>{
  const [name,seed]=key.split(' '),w=WAYS[name],q=dice(+seed,2300+Object.keys(WAYS).indexOf(name)*7),out={};
  for(const part of ['low','high','loose']){
    const s=w[part];if(!s)continue;const from=floor(q()*DECK.length);
    out[part]=Array.from({length:s.n},(_,i)=>{
      const two=part==='high'?q()<.5?-1:1:i%2?-1:1,side=s.ahead?i<s.ahead?1:-1:two,last=i===6,e=min(1,max(0,DECK[(from+(i>>1)*5+(i&1)*7)%DECK.length]+(q()-.5)*.06)),u=s.along||w.places?i/(s.n-1):0;
      const g=s.round?(i+q()*.7)/s.n*TAU:0,v=span(side<0&&s.slow?s.slow:s.v,s.round?i%2*.55+q()*.45:q()),place=w.places?i%w.places.length:0;
      return {side,g,e,e2:last?.6:q(),e3:q(),key:q()*90,x:span(s.x,q()),at:s.along?span(s.along,u):w.places?w.places[place]:0,h:span(s.h,q()),v,up:s.up?span(s.up,q()):0,size:span(s.size,q()),
        life:last?s.life[1]:span(s.life,q()),t0:last?s.t0[1]+(s.over??0):span(s.t0,q())+(s.over??0)*(w.places?place/(w.places.length-1):u)};
    });
  }
  return out;
},12);
// Where one is after `age` seconds. The air stops what a blow drives over the floor sooner than what a wave of it lifts, and dust is a little lighter than the air it is in.
export const run=(v,drag,age)=>v*(1-exp(-drag*age))/drag,risen=(p,age)=>p.h+(p.up-19.17)*(1-exp(-1.2*age))/1.2+19.17*age;
const state=(p,age,x,more)=>{const o=age/(p.life*x.k.life),own=(more===undefined?p.size*(.6+o*.9):swollen(p.size,o,more))*x.k.size;return {age,o,k:1-o,e:p.e,e2:p.e2,e3:p.e3,own,key:p.key,tones:toned(x.ink.c,o),weight:own*own*min(1,age*8)*min(1,(1-o)*2.5)};};
/** The lumps of one picture of a movement, back to front: [those behind whoever stands there, those before]. */
export const laid=(name,x,list=dealt(name+' '+x.seed))=>{
  const w=WAYS[name],{look}=w,dir=x.path==='left'?-1:1,wide=x.spread,far=[],near=[],now=x.age,edge=(look.reach??w.reach)*max(1,wide)+18*max(0,x.k.size-1);
  const there=(part,use)=>list[part]?.forEach((p,i)=>{const age=now-p.t0;if(x.keep(i)&&age>0&&age<p.life*x.k.life)use(p,age);});
  const aim={...look,way:(look.way??0)*dir,reach:edge},low=[];
  there('high',(p,age)=>{
    const s=state(p,age,x,.5),y=-risen(p,age)*wide*(1-(w.apart??0)*p.e2*min(1,s.o*3)),px=dir*(p.side*p.x+run(p.v,1.6,age))*wide,[loose,top]=stand({...s,x:px,y},{at:0,...aim});
    // the earth under all of them lies behind what stands
    far.unshift(...loose);far.push(top);
  });
  there('low',(p,age)=>{
    const s=state(p,age,x,.5);
    if(w.hollow){
      // round the feet: each runs out alone, what is behind the middle lies higher, and the middle itself stays free
      const out=cos(p.g)<0?-1:1,go=run(p.v,4,age)*wide,at=cos(p.g)*p.x*wide,down=max(-7,min(7,sin(p.g)*go*.16)),halves=roll([{...s,dx:cos(p.g)*go,up:-1,out}],{at,...aim});
      for(const m of halves.flat())(sin(p.g)<0?far:near).push({...m,y:m.y+down,a:m.a*(1-w.hollow*smooth(.05,.3,age)*(1-smooth(4,26,abs(m.x)/max(1,wide))))});
      return;
    }
    low.push({...s,dx:dir*(p.side*(p.x+run(p.v,1.6,age)))*wide,up:risen(p,age)-s.own,out:dir*p.side,at:dir*p.at*wide,p});
  });
  if(low.length){
    if(!list.low[0].at){const [thin,loaves]=roll(low,{at:0,...aim});far.push(...thin,...loaves);}
    else{
      // along the way of something: every puff belongs to the place it was stirred up at, and all of it goes on in that direction
      const thin=[],loaves=[];for(const m of low){const go=dir*(m.p.x+run(m.p.v,1.6,m.age))*wide,[t,l]=roll([{...m,dx:go,out:dir}],{...aim,at:m.at,reach:999}),kept=q=>({...q,x:q.x-back(q.x,q.rx*1.2,edge,16),a:q.a*.86});thin.push(...t.map(kept));loaves.push(...l.map(kept));}
      far.push(...thin,...loaves);
    }
  }
  const fallen=[];there('loose',(p,age)=>{const s=state(p,age,x);fallen.push({...s,x:dir*(p.at*wide+p.side*(p.x+run(p.v,4,age)*wide)),out:dir*p.side,weight:s.own*s.own*(.1+p.e)*min(1,age*10)*min(1,s.k*3)+1e-9});});
  if(fallen.length)far.push(...settle(fallen,look).flat().map(m=>({...m,x:m.x-back(m.x,m.rx*1.15,edge,12)})));
  return [far,near];
};
const painted=(x,plane,list)=>{
  const body=lumps(list.map(m=>({...m,x:x.X+m.x*PIXEL,y:x.F+m.y*PIXEL,rx:m.rx*PIXEL,ry:m.ry*PIXEL})));
  if(body)for(let j=max(0,body.y0);j<=min(x.H-1,body.y1);j++)for(let i=max(0,body.x0);i<=min(x.W-1,body.x1);i++)body.lay(i,j,(c,a)=>x.put(plane,i,j,c,a));
};
const SINCE=2.2,way=name=>x=>{const [far,near]=laid(name,{...x,age:(x.t+SINCE)/30});painted(x,x.back,far);painted(x,x.front,near);};
// a sample has two blows in a round, each while the dust of the other still lies there
const again=x=>{const far=[0,1].flatMap(i=>{const t=(x.t+30*i)%60;return laid('press',{...x,seed:x.seed+i*1009,spread:.72,age:(t+SINCE)/30})[0].map(m=>({...m,z:t}));});painted(x,x.back,far.sort((a,b)=>b.z-a.z));};

/** id → {name,from,note,begins,draw(x)}. `from` are the finished effects that have it in them: the lists can be searched by their names. */
export const DUST_MATERIALS=[
  {id:'dust.roll',name:'구르는 먼지',tint:'soil',from:['melee/hammer-smash','nature/boulder','melee/heavy-cleave','melee/spear-sweep','impacts/heavy-landing','nature/quake','nature/earth-spike','nature/thorns','nature/root-snare','holy/smite','explosions/dirt-explosion'],
    note:'충격에 밀려 바닥을 구르는 흙먼지입니다. 무거운 덩이가 작은 덩이를 끌고 가며 엉기고, 낮은 꼬리를 남긴 뒤 겉에서부터 찢겨 사라집니다.',begins:'dust.press',draw:again}
].map(m=>({group:'dust',users:[],dust:true,...m}));
// What goes round somebody can be had in two halves, for a layer behind them and one before them; what goes one way goes to either side. The other movements ask for neither.
export const DUST_SIDES={'dust.roll':{name:'보이는 쪽',values:{both:'앞뒤 모두',near:'앞쪽만',far:'뒤쪽만'}}},DUST_PATHS={'dust.roll':{name:'향하는 쪽',values:{right:'오른쪽',left:'왼쪽'}}};
const KNOBS=['size','spread','amount','life'],ASKS={drive:['path'],trail:['path'],ring:['side']};
// the last picture is the last one with something on it: `fades` is the share of its life after which nothing is seen of the one that stays longest, and what stands is gone a little sooner
const lasts=name=>life=>1+floor(30*max(...['low','high','loose'].filter(p=>WAYS[name][p]).map(p=>{const s=WAYS[name][p];return s.t0[1]+(s.over??0)+s.life[1]*life*(p==='high'?.85:WAYS[name].fades);}))-SINCE);
export const DUST_MOTIONS=[
  {id:'dust.press',name:'양쪽으로 밀려 퍼짐',note:'바로 아래로 떨어진 충격입니다. 바닥을 타고 두 쪽으로 밀려나고, 맞은 자리 위에는 낮은 더미가 남습니다.',shows:12,way:'press'},
  {id:'dust.drive',name:'한쪽으로 밀려 나감',note:'비스듬히 내리찍거나 굴러온 충격입니다. 가던 쪽으로 길고 납작하게 밀려나고, 뒤쪽에는 조금만 남습니다.',shows:13,way:'drive'},
  {id:'dust.trail',name:'지나간 길을 따라 이어짐',note:'바닥을 쓸고 지나간 자리에서 차례로 일어나 같은 쪽으로 흘러갑니다.',shows:11,way:'trail'},
  {id:'dust.heave',name:'솟았다가 흩어짐',note:'바닥이 갈라지거나 무언가 뚫고 나온 자리입니다. 위로 솟은 먼지가 바닥의 흙과 이어진 채 서 있다가 풀립니다.',shows:15,way:'heave'},
  {id:'dust.ring',name:'발밑을 둘러 퍼짐',note:'무거운 것이 내려앉은 자리입니다. 뒤쪽 먼지는 대상의 뒤에, 앞쪽 먼지는 앞에 놓이고 가운데는 비어 갑니다.',shows:8,way:'ring'},
  {id:'dust.sink',name:'떨어진 자리에 가라앉음',note:'돌이나 흙덩이가 떨어진 자리마다 낮게 밀려났다가, 솟지 않고 가라앉아 얇게 남습니다.',shows:10,way:'sink'}
].map(({way:name,...m})=>({at:'floor',X:512,Y:512,W:1024,H:1024,dust:true,materials:['dust.roll'],knobs:[...KNOBS,...ASKS[name]??[]],frames:lasts(name),draw:way(name),...m}));

// ---- how much room it takes
const reaches=new Map(),THREE=[0,.5,1];
/** How far a layer reaches from the place it hangs by, in cells, whatever its seed is: [left, top, right, bottom]. The Studio takes the size of its picture from it.
 *  Every puff only comes nearer to the others, so the furthest are those that are alone: the ones with the largest and the smallest numbers a movement can deal, at every time of their life. */
export function dustReach(material,motion,{size=1,spread=1,life=1,path='right'}={}){
  const loop=motion==='loop',name=loop?'press':motion.slice(5);if(loop){spread=.72;life=1;}if(!ASKS[name]?.includes('path'))path='right';
  const id=[name,size,spread,life,path].join(' ');let box=reaches.get(id);if(box)return box;
  const w=WAYS[name],all=[1e9,1e9,-1e9,-1e9],x={seed:1,path,spread,k:{size,life},ink:DUSTS.soil,keep:()=>true};
  const add=m=>{const h=1.3*hypot(m.rx*cos(m.tilt),m.ry*sin(m.tilt)),v=1.3*hypot(m.rx*sin(m.tilt),m.ry*cos(m.tilt));all[0]=min(all[0],m.x-h);all[1]=min(all[1],m.y-v);all[2]=max(all[2],m.x+h);all[3]=max(all[3],m.y+v);};
  for(const part of ['low','high','loose']){
    const s=w[part];if(!s)continue;
    for(const to of [-1,1])for(const far of [0,1])for(const at of s.along??w.places??[0])for(const e of THREE)for(const e2 of THREE)for(const e3 of THREE){
      const p={side:to,g:0,e,e2,e3,key:0,x:s.x[far],at,h:s.h[1],v:(to<0&&s.slow?s.slow:s.v)[far],up:s.up?.[1]??0,size:s.size[1],life:s.life[1],t0:0};
      for(const g of s.round?[0,PI*.25,PI*.5,PI*.75,PI,-PI*.25,-PI*.5,-PI*.75]:[0])for(let i=1;i<=8;i++)for(const l of laid(name,{...x,age:i/8.2*p.life*life},{[part]:[{...p,g}]}))for(const m of l)add(m);
    }
  }
  box=all.map((v,i)=>(i<2?floor:ceil)(v*PIXEL)+(i<2?-3:3));if(reaches.size>64)reaches.clear();reaches.set(id,box);return box;
}

// ---- one picture, on a board just large enough for its settings
const PAD=16,even=v=>2*ceil(v/2);
/** One picture of a movement or of a sample, and the cell (X,Y) of it that lies on the place it hangs by. `material` is one of DUST_MATERIALS; an unknown `tint` is the colour it starts with. */
export function dustPicture({motion,draw,frame},material,{seed=1,tint,size=1,spread=1,amount=1,life=1,side='both',path='right'}={}){
  const ink=DUSTS[tint]??DUSTS[DUST_MATERIALS.find(m=>m.id===material).tint],[l,t,r,b]=dustReach(material,motion,{size,spread,life,path}),X=even(-l)+PAD,Y=even(-t)+PAD,W=X+even(r)+PAD,H=Y+even(b)+PAD,on=sheet(W,H,[0,0,0]);
  const asks=ASKS[motion.slice(5)]??[];if(motion==='loop'){spread=1;life=1;}if(!asks.includes('path'))path='right';if(!asks.includes('side'))side='both';
  if(frame!==null)draw({...on,t:frame,seed,material,ink,W,H,X,F:Y,spread,path,k:{size,spread,amount,life},keep:amount>=1?()=>true:i=>(i*.6180339887+.37)%1<amount});
  const none=side==='near'?on.back:side==='far'?on.front:null;if(none){none.color.fill(0);none.light.fill(0);}
  return {back:on.back,front:on.front,X,Y};
}
