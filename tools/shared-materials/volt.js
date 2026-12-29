// Electricity in small pieces: what the confirmed drawings of the called lightning, the storm cloud, the storm, the one with current running
// through them, the plasma ball and the plasma shot each had inside themselves, and what the layered lightning effects have in their brushes.
// As with the lights and the water the sum is written once here, an effect keeps its colours, its ways and its moments and gives them from
// outside, and recompose.mjs puts the pieces back and compares every cell.
//
//   jagged   a broken line, halved again and again              called lightning, storm cloud, storm, electrified
//   stem     round spots on a way, dark sheath to white heart   called lightning, storm cloud, storm, electrified, plasma shot; and in the
//                                                               layers of the lightning strike, thunderclap, tesla coil and the others
//   near     the cells by a way, with how far each is from it   plasma ball; the cores and short arcs of the layered ones
//   heat     how hot it is that far from the middle             plasma ball
//   arch     what lets go of a surface and comes back to it     electrified, plasma shot
import {clamp,dice,grain,keep,mix,smooth} from '../remake-1/relief-forge.js';
import {ramp} from '../remake-2/quiet-ink.js';
import {BOARD} from '../assembly-kit/kit/materials.js';
import {soft} from '../remake-64/style-a.js';
import {sheet} from './lights.js';

const {sin,cos,floor,ceil,round,min,max,abs,hypot,sqrt,exp,atan2,PI}=Math,TAU=PI*2,wrap=(v,m)=>((v%m)+m)%m;

// ---- the brushes
/** A broken line: every piece of it is halved and its middle pushed aside, again and again. more(P,n) says whether there is another round, aside(swing,l)
 *  how far a middle goes to the side of a piece that is l long; `swing` is the most it may, and grows less from round to round. The ends stay. */
export const jagged=(P,{more,swing=0,less=.54,aside})=>{
  for(let n=0;more(P,n);n++,swing*=less){
    const next=[P[0]];
    for(let i=1;i<P.length;i++){const [ax,ay]=P[i-1],[bx,by]=P[i],l=hypot(bx-ax,by-ay)||1,v=aside(swing,l);next.push([(ax+bx)/2-(by-ay)/l*v,(ay+by)/2+(bx-ax)/l*v],P[i]);}
    P=next;
  }
  return P;
};
/** Every cell within `r` of the way from (ax,ay) to (bx,by), or of one place if both are the same. lay(i,j,d,k,u,v): d is how far its middle is
 *  from that way, k how far along it, (u,v) the way there. box: [left, top, right, bottom], the last ones included. With another `most` than r it takes, of
 *  the cells round the way that far, those that are nearer than that. */
export const near=(lay,ax,ay,bx,by,r,[x0,y0,x1,y1],most=r)=>{
  const dx=bx-ax,dy=by-ay,q=dx*dx+dy*dy||1;
  for(let j=max(y0,floor(min(ay,by)-r)),low=min(y1,ceil(max(ay,by)+r));j<=low;j++)for(let i=max(x0,floor(min(ax,bx)-r)),end=min(x1,ceil(max(ax,bx)+r));i<=end;i++){
    const x=i+.5-ax,y=j+.5-ay,k=clamp((x*dx+y*dy)/q),u=x-dx*k,v=y-dy*k,d=sqrt(u*u+v*v);if(d<=most)lay(i,j,d,k,u,v);
  }
};
/** How hot it is `d` cells from the middle of a current: `core` there, and nothing at `r`. */
export const heat=(core,r,d)=>core*(1-d/r);
/** A stem: round spots laid close on a way, layer over layer, the dark sheath first and the white heart last. layer.wide(u,far,i): half its width at the part
 *  u of the way, `far` cells along it, in its i-th piece; less than `least` is nothing. lay(x,y,layer,u) puts a cell. The drawings go along a piece in three
 *  ways, and keep their own: 'step' lays a spot every `pace` cells, 'count' `pace` spots to a cell, 'cells' one on each cell of the longer side. */
export const stem=(lay,P,layers,{by='step',pace=.7,slack=.2,least=0,from=0,to=1}={})=>{
  let len=0;const at=[0];for(let i=1;i<P.length;i++)at.push(len+=hypot(P[i][0]-P[i-1][0],P[i][1]-P[i-1][1]));
  for(const layer of layers)for(let i=1;i<P.length;i++){
    const [ax,ay]=P[i-1],[bx,by_]=P[i],l=at[i]-at[i-1],n=by==='step'?0:max(1,ceil(by==='cells'?max(abs(bx-ax),abs(by_-ay)):hypot(bx-ax,by_-ay)*pace));
    for(let s=0;n?s<=n:s<l;s+=n?1:pace){
      const k=n?s/n:s/l,far=at[i-1]+(n?k*l:s),u=min(1,far/len);if(u<from||u>to)continue;
      const r=layer.wide(u,far,i);if(r<least)continue;
      const x=ax+(by==='count'?(bx-ax)*s/n:(bx-ax)*k),y=ay+(by==='count'?(by_-ay)*s/n:(by_-ay)*k),R=ceil(r),E=by==='count'?r:R;
      for(let b=-R;b<=E;b++)for(let a=-R;a<=E;a++)if(a*a+b*b<=r*r+slack)lay(x+a,y+b,layer,u);
    }
  }
};
/** A current that lets go of a surface and comes back to it: m+1 places. place(v,up,i) gives one of them; `up` is how far it is from the surface at the
 *  part v of the way, `high` in the middle and nothing at its ends. */
export const arch=(m,high,place)=>Array.from({length:m+1},(_,i)=>place(i/m,high*sin(PI*i/m),i));

// ---- colours: eight tones from the dark sheath to the white heart, as the drawings have them
const charge=(name,tones,lamp)=>Object.freeze({name,T:ramp(tones),lamp});
export const VOLTS={
  volt:charge('푸른 번개','#120a33 #2a1b78 #4630c0 #5a62f0 #58a6ff #9ed8ff #e4f6ff #ffffff',[18,48,108]),
  plasma:charge('보라 플라스마','#1a0828 #3b0f5e #6a1d9c #a03ad6 #d46cf2 #f2a8ff #ffe2ff #ffffff',[78,26,104]),
  green:charge('초록 플라스마','#061a1c #0b3b34 #0f6a4a #18a05a #3fd46a #8cf57e #d6ffc4 #ffffff',[4,82,14]),
  red:charge('붉은 전류','#1a0208 #4a0612 #8a0c1c #c81828 #ff3040 #ff7a7a #ffc8c8 #ffffff',[98,14,16])
};

// ---- a picture in the making. Currents are gathered first, so that where two of them meet the brighter one stays, and inked once.
let TONE=[],HOT=[];
const gathering=x=>{
  const {W,H,T,put}=x,n=W*H,box=[2,2,W-3,H-3];let l=W,t=H,r=0,b=0;
  if(!TONE.length||TONE[0].length<n){TONE=[0,1].map(()=>new Uint8Array(n));HOT=[0,1].map(()=>new Float32Array(n));}
  const plane=f=>f===x.back?0:1,took=(i,j)=>{if(i<l)l=i;if(i>r)r=i;if(j<t)t=j;if(j>b)b=j;};
  /** One cell of the tone c. */
  const mark=(f,px,py,c)=>{const i=floor(px),j=floor(py);if(i<2||j<2||i>W-3||j>H-3)return;const o=j*W+i,A=TONE[plane(f)];if(c>A[o])A[o]=c;took(i,j);};
  /** A current on the way P, w cells wide. hot: 1 with a white heart, a tenth when only the blue way is left. It thins to `tip` of itself. One that comes out of nothing
   *  grows to its width on the first part `head` of its way. */
  const current=(f,P,w,hot,{tip=1,from=0,to=1,head=0}={})=>{
    if(P.length<2||to<=from)return;const thin=u=>(1-u*(1-tip))*(head?min(1,.15+u/head):1);
    if(x.form==='glow'){
      let len=0;const at=[0],A=HOT[plane(f)];for(let i=1;i<P.length;i++)at.push(len+=hypot(P[i][0]-P[i-1][0],P[i][1]-P[i-1][1]));
      for(let i=1;i<P.length;i++){
        const u0=at[i-1]/len,u1=at[i]/len;if(u1<=from||u0>=to)continue;const a=(max(from,u0)-u0)/(u1-u0||1),b=(min(to,u1)-u0)/(u1-u0||1),[ax,ay]=P[i-1],[bx,by]=P[i],u=mix(u0,u1,(a+b)/2);
        const e=max(.02,hot*(.35+.65*thin(u))),core=2.4+5*min(1.1,e),R=max(1.3,core/(2.3-1.05*min(1,e))*(w*thin(u)/7)**.6);
        near((i,j,d)=>{const v=heat(core,R,d),o=j*W+i;if(v>A[o]){A[o]=v;took(i,j);}},mix(ax,bx,a),mix(ay,by,a),mix(ax,bx,b),mix(ay,by,b),R,box);
      }
      return;
    }
    const lay=(px,py,{c,down=0})=>mark(f,px,py+down,c),wide=(half,c)=>({c,wide:(u,far)=>half*thin(u)*(1+.22*soft(far/13,w+7))});
    if(x.form==='wire'){const c=hot>.55?7:hot>.3?6:hot>.12?5:3,fat=w>3?.8:w>2?.5:0;return stem(lay,P,[{c:1,down:1,wide:()=>fat},{c,wide:u=>fat*thin(u)}],{by:'cells',slack:.75,from,to});}
    stem(lay,P,(hot>.55?[[w*.5+2.6,1],[w*.5+1.5,3],[w*.5+.4,4],[w*.3,6],[w*.2,7]]:hot>.12?[[w*.42+1.4,2],[w*.42+.3,3],[w*.24,5]]:[[w*.34+.9,1],[w*.34,2],[w*.12,3]]).map(([half,c])=>wide(half,c)),{least:.32,from,to});
  };
  const ink=()=>{
    for(const p of [0,1]){const A=TONE[p],B=HOT[p],f=p?x.front:x.back;for(let j=t;j<=b;j++)for(let i=l;i<=r;i++){
      const o=j*W+i,c=A[o],v=B[o];if(!c&&!v)continue;A[o]=B[o]=0;const h=v>.35?clamp(round(v),0,7):-1;
      if(h>=c)put(f,i,j,T[h],v>3?1:v>1.8?.8:.45);else if(c)put(f,i,j,T[c]);
    }}
  };
  return {mark,current,ink};
};

// ---- what a piece is on a board of its own. The ways are drawn up once and never change while a discharge lasts; what goes on is in how much of the
// white heart is there, how thick the stem is and how much of the way is still lit. `spread` makes the ways longer, not the stem thicker.
const ROUND=BOARD.frames,FLOOR=.32;
const kinked=(q,x,y,X,Y,amp,fine)=>{const l=hypot(X-x,Y-y);return jagged([[x,y],[X,Y]],{more:(P,n)=>l/2**n>fine,swing:l*amp,aside:o=>q.in(-o,o)});};
/** A way that was drawn up round nothing, laid at (X,Y), turned and as large as asked for. A long one gets bends between its bends. */
const laid=(P,X,Y,s=1,turn=0)=>{
  const c=cos(turn)*s,e=sin(turn)*s,L=P.map(([a,b])=>[X+a*c-b*e,Y+a*e+b*c]);
  return s>1.45?jagged(L,{more:(_,n)=>n<1,aside:(_,l)=>(grain(l*31,l*17)-.5)*min(4,l*.3)}):L;
};
const lights=(x,L,power,r=28,every=17)=>{if(power<=.02)return;let far=every;for(let i=0;i<L.length;i++){if(i)far+=hypot(L[i][0]-L[i-1][0],L[i][1]-L[i-1][1]);if(far>=every){far=0;x.shine(L[i][0],L[i][1],r,power);}}};
/** Where a current goes to ground: a small flat glare, or a round one on something that is no floor. */
const glare=(x,f,px,py,r,hot,key=0,round_=false)=>{
  r*=x.k.land??1;if(r<1)return;const wide=round_?1.15:2.4,high=round_?1.15:1.7;
  for(let j=-ceil(r);j<=(round_?r:r*.3);j++)for(let i=-ceil(r*wide);i<=r*wide;i++){
    const d=(round_?hypot(i,j)/1.05:abs(i)/wide+abs(j)*high)/r+.16*soft(i/5+key*9,j/2+key);if(d<1)x.mark(f,px+i,py+j,hot>.5?(d<.42?7:d<.62?6:d<.82?4:3):d<.5?4:3);
  }
};

/** Where a small current holds on: a few cells, and short hairs that fly off to the side it does not come from. */
const hold=(x,f,[px,py],[qx,qy],n,hot,key)=>{
  const r=[2.3,1.9,1.2][n]*x.k.size**.5*min(1.5,x.k.land??1);if(!(r>.4))return;glare(x,f,px,py,max(1,r),hot,key,true);if(n>1)return;
  const a=atan2(py-qy,px-qx);for(const [j,o] of [-1.15,.1,1.05].entries()){const b=a+o+(grain(key*7+j*31,n*19+5)-.5)*.8,l=(3+5*grain(key*5+j*17,n*23))*x.k.size**.5;x.current(f,[[px,py],[px+cos(b)*l,py+sin(b)*l]],1.3*x.k.size,.5,{tip:.4});}
};

/** One stroke from above. The leader feels its way down in three steps and touches on the fourth picture; the white heart drains away and leaves the way
 *  behind in blue; five pictures after the touch the same way lights up again; then it breaks from the top. */
export const TOUCH=3;
const HEART=[1,1,.7,.1,.1,.9,.6,.1,.08],STEM=[7.4,8.2,6.2,4.4,3.8,5.8,4.6,3.8,3.4],GROUND=[17,20,13,7,5,12,8,4,3];
const strokeOf=(seed,tall,salt)=>{
  const q=dice(seed,salt),side=q()<.5?-1:1,z=tall/300,line=kinked(q,side*q.in(16,34)*z,-tall,0,0,.15,13*z**.4),n=line.length,forks=[];
  const fork=([x,y],a,l,w,deep,u,i)=>{
    const P=kinked(q,x,y,x+cos(a)*l,min(-12,y+sin(a)*l),.17,10*z**.3);forks.push({P,w,u,deep,i});
    if(deep)fork(P[floor(P.length*q.in(.35,.7))],a+(q()<.5?-1:1)*q.in(.4,.85),l*q.in(.36,.55),w*.62,deep-1,u,i);
  };
  const many=z<.6?4:6;for(let i=0;i<many;i++){const k=floor(n*(.1+.74*(i+q.in(.2,.8))/many)),s=(i&1?1:-1)*side;fork(line[k],PI/2-s*q.in(.5,1),[58,90,102,68,78,52][i]*q.in(.85,1.15)*z,[2.2,3,3.4,2.4,2.6,2.2][i]*z**.4,many<6?i&1:[1,2,2,1,1,0][i],k/(n-1),i);}
  // what runs off along the floor, and two that leap over from the stem to the floor beside it
  const runs=[1,-1,1,-1].map((s,i)=>({P:kinked(q,s*5,0,s*[66,54,38,44][i]*q.in(.88,1.12)*z**.5,[-3,2,7,-8][i],.11,8),w:i<2?2.6:2,i}));
  const leaps=[1,-1].map((s,i)=>({P:kinked(q,...line[floor(n*[.86,.92][i])],s*q.in(24,42)*z**.5,q.in(-2,4),.2,8),w:2.2,i}));
  return {line,forks,runs,leaps};
};
const strokes=keep(seed=>strokeOf(seed,300,3301)),short=keep(seed=>strokeOf(seed,116,3303));
export const strike=(x,P=strokes(x.seed),t=x.t)=>{
  const {X,F,front:f,current,k:{size,spread:s,life=1,land=1}}=x,at=L=>laid(L,X,F,s),line=at(P.line),since=t-TOUCH,head=.07;if(t<0)return;
  if(since<0){
    const reach=[.34,.66,.93][floor(t)],prev=[0,.3,.62][floor(t)];
    if(prev)current(f,line,3*size,.04,{to:prev,head});current(f,line,2.7*size,.8,{from:prev,to:reach,head});
    for(const b of P.forks)if(b.deep&&b.u<reach&&x.keep(b.i))current(f,at(b.P),b.w*.8*size,b.u>prev?.3:.04,{tip:.4});
    const [px,py]=line[floor((line.length-1)*reach)];x.shine(px,py,34,.45);return;
  }
  if(since<9){
    const n=floor(since),hot=HEART[n],lit=hot>.5;
    for(const b of P.forks){if(!b.deep&&n>4||!x.keep(b.i))continue;current(f,at(b.P),b.w*(lit?1.25:.95)*size,lit&&n<7?hot*(n>4?.6:1):.04,{tip:.35,to:n>5?1-(n-5)*.2:1});}
    current(f,line,STEM[n]*size,hot,{head});
    if(land>0){
      for(const r of P.runs)current(r.i>1&&r.P[r.P.length-1][1]<0?x.back:f,laid(r.P,X,F-1,s**.5*land**.5),r.w*size,n<2||n===5?.9:.1,{tip:.35,to:n>4?1-(n-4)*.22:min(1,(n+1.4)/2.6)});
      if(n<7&&n!==3)for(const r of P.leaps)current(f,laid(r.P,X,F-1,s),r.w*size,n<2||n===5?.8:.1,{tip:.4,to:n>5?.6:1});
      glare(x,f,X,F-1,GROUND[n]*size**.5,hot,n);
    }
    const e=max(hot,.14);lights(x,line,.5*e,34);x.shine(X,F-3,70*(.6+.4*land),.7*e);return;
  }
  const a=(since-9)/life,gone=clamp(a/17)**.8,cut=[0,.13,.21,.38,.47,.6,.74,.82,1];
  for(let i=1;i<cut.length;i++){const u=cut[i-1],v=cut[i],open=clamp(a/11)*(v-u)*.62,to=v-(i&1?0:open);if(v-open>gone)current(f,line,(3-1.3*gone)*size,a<1?.13:.04,{from:max(gone,u+(i&1?open:0)),to,head});}
  if(a<9)lights(x,line,.08*(1-a/9),26);
};

/** Out of one place to all sides: the arms are as long as they get on the second picture, cool, light up once more and go back to where they came from. */
const ARMS=[1,1,.75,.3,.1,.85,.5,.12,.08],armsOf=keep(seed=>{
  const q=dice(seed,3307),n=7,own=q()*TAU;
  return Array.from({length:n},(_,i)=>{
    const a=own+(i+q.in(-.26,.26))/n*TAU,l=[74,108,60,96,84,56,112][i]*q.in(.92,1.08),P=kinked(q,0,0,cos(a)*l,sin(a)*l,.2,8);
    return {i,P,w:[5,6,4,5.6,5,3.8,6.2][i],forks:Array.from({length:i%3?2:1},(_,j)=>{const k=floor(P.length*(.3+.28*j+q.in(0,.14))),[x,y]=P[k],b=a+(j?-1:1)*(q()<.8?1:-1)*q.in(.45,.95),m=l*q.in(.26,.44);return {u:k/(P.length-1),w:2.6,P:kinked(q,x,y,x+cos(b)*m,y+sin(b)*m,.2,7)};})};
  });
});
export const burst=(x,list=armsOf(x.seed))=>{
  const {t,X,F,front:f,current,k:{size,spread:s,life}}=x,n=floor(t),late=max(0,(t-6)/(7*life)),hot=ARMS[min(ARMS.length-1,n)],to=n?1-late:.62;if(late>=1)return;
  for(const p of list){
    if(!x.keep(p.i))continue;const L=laid(p.P,X,F,s),w=p.w*size*[.9,1.15,1,.8,.7,.95,.8,.7,.6][min(8,n)];
    for(const b of p.forks)if(b.u<to&&n!==4&&t<8)current(f,laid(b.P,X,F,s),b.w*size,hot>.5?hot*.8:.1,{tip:.35,to:n<1?.6:n>5?.6:1});
    current(f,L,w,hot,{tip:.45,to});if(hot>.2)lights(x,L.slice(0,ceil(L.length*to)),.42*hot,26,20);
  }
  glare(x,f,X,F,[10,13,9,6,4,8,6,4,3][min(8,n)]*size**.5*(1-late),hot,n,true);x.shine(X,F,60*s**.5,.75*max(hot,.12)*(1-late));
};

/** A current that holds on to two places. It is struck anew every five to eight pictures on another way, and both its ends stay where they are. */
const REACHES=140,TURNS=[7,5,8,6,7,5,8,6,8],HELD=[1,1,.5,.12,.1,.8,.4,.1],HELD_W=[5.4,5.8,4.8,3.8,3.4,5,4.2,3.4];
const holding=keep(seed=>{
  const q=dice(seed,3313);let from=0;
  return TURNS.map((_,i)=>TURNS[(i+seed)%TURNS.length]).map((long,i)=>{
    const bow=(i&1?1:-1)*q.in(3,13),flat=kinked(q,0,0,REACHES,0,.12,8),P=flat.map(([x,y])=>[x,y+bow*sin(PI*clamp(x/REACHES))]),one={from,long,P,forks:[],ends:[]};from+=long;
    for(let j=0;j<3;j++){const k=floor(P.length*(.16+.27*j+q.in(0,.16))),[x,y]=P[k],a=(q()<.72?0:PI)+(q()<.5?-1:1)*q.in(.5,1),l=q.in(15,30);one.forks.push({i:j,P:kinked(q,x,y,x+cos(a)*l,y+sin(a)*l,.2,6)});}
    for(const e of [0,1])one.ends.push([0,1].map(()=>{const a=(e?PI:0)+q.in(1.1,2.4)*(q()<.5?-1:1),l=q.in(9,18);return kinked(q,e*REACHES,0,e*REACHES+cos(a)*l,sin(a)*l,.24,5);}));
    return one;
  });
});
export const link=x=>{
  const {t,X,F,front:f,current,turn=0,k:{size,spread:s,land=1}}=x,now=holding(x.seed).find(p=>t>=p.from&&t<p.from+p.long),n=floor(t-now.from),hot=HELD[n],at=P=>laid(P,X,F,s,turn),L=at(now.P);
  if(hot>.3)for(const b of now.forks)if(x.keep(b.i))current(f,at(b.P),2.4*size,hot*.75,{tip:.35});
  current(f,L,HELD_W[n]*size,hot);lights(x,L,.42*max(hot,.2),26,20);
  for(const e of [0,1]){
    const [px,py]=L[e?L.length-1:0],o=e*REACHES;if(land>0&&hot>.3)for(const P of now.ends[e])current(f,laid(P.map(([a,b])=>[a-o,b]),px,py,land**.5,turn),2*size,hot*.8,{tip:.4});
    glare(x,f,px,py,[4.6,5.2,4,2.8,2.6,4.2,3.4,2.6][n]*size**.5,hot,n+e*3,true);x.shine(px,py,30,.55*max(hot,.2));
  }
};

/** Currents that feel their way out of a middle: slow bends run outward along them, small ones run faster, and where they end they spread. Each lives for a while,
 *  strikes out within three pictures, wanders and lets go from its far end. */
const LONG=90,GLOBE=62,feeling=keep(seed=>{const q=dice(seed,3319),n=11;return Array.from({length:n},(_,i)=>({i,t0:(i+q.in(-.3,.3))*LONG/n,life:q.in(28,38),a:i*2.399+q.in(-.3,.3),wander:q.in(.2,.5)*(q()<.5?-1:1),u:q()*256,v:q()*256,bow:q.in(7,12),power:q.in(.72,.95),far:q.in(.86,1),fork:i%3?{from:q.in(.36,.66),side:(i&1?1:-1)*q.in(.6,1),u:q()*256}:null}));});
export const grope=(x,list=feeling(x.seed))=>{
  const {t,X,F,front:f,current,k:{size,spread:s,land=1}}=x,R=GLOBE*s,core=6*size**.5;
  for(const p of list){
    const age=wrap(t-p.t0,LONG);if(age>=p.life||!x.keep(p.i))continue;
    const k=age/p.life,out=smooth(-.8,2.6,age),off=smooth(p.life-6,p.life,age),a=p.a+p.wander*(k-.4),N=(u,v)=>grain(p.u+u,p.v+v)*2-1,flick=p.power*(.86+.14*N(age*9,120));
    const way=(u,b,key=0)=>{const free=sin(PI*u)**.75,fine=min(1,u*7,(1-u)*6+.15),r=mix(core*.6,R*p.far,u),o=(p.bow*free*N(key+u*36-age*1.5,age*.7)+2.9*fine*N(key+u*100-age*2.6,60+age*1.1)+1.3*fine*N(key+u*210+30,150+age*4.2))*s**.7;return [X+cos(b)*r-sin(b)*o,F+sin(b)*r+cos(b)*o];};
    const L=Array.from({length:27},(_,i)=>way(i/26,a)),to=out*(1-off*.8);current(f,L,4.4*size,flick,{tip:.55,to});lights(x,L.slice(0,ceil(27*to)),.3*flick,20,22);
    if(p.fork&&k>.16&&k<.78){const b=p.fork,[x0,y0]=way(b.from,a),l=R*p.far*(1-b.from)*.7,g=a+b.side,M=Array.from({length:12},(_,i)=>{const u=i/11,o=sin(PI*u)*(4.5*N(b.u+u*46-age*1.4,age*.8)+2.4*N(b.u+u*120-age*2,90))*s**.7;return [x0+cos(g)*l*u-sin(g)*o,y0+sin(g)*l*u+cos(g)*o];});current(f,M,2.6*size,flick*.62,{tip:.4});}
    // where it touches it spreads over what is there: rays that lie across its way and creep about
    if(out>=1&&off<=0&&land>0){
      const [ex,ey]=L[26];for(let j=0;j<4;j++){const g=a+PI/2+(j&1?PI:0)+(j>1?.55:-.35)*(j&1?1:-1)+(grain(p.u+age*1.2+j*40,9)-.5),l=(6+8*grain(p.u+j*31,age*3.1))*land,Q=Array.from({length:5},(_,i)=>{const d=l*i/4,w=2.4*N(j*40+i*9,age*2.4)*i/4;return [ex+cos(g)*d-sin(g)*w,ey+sin(g)*d+cos(g)*w];});current(f,Q,1.8*size,flick*.7,{tip:.3});}
      glare(x,f,ex,ey,2.5*size**.5,1,p.i,true);x.shine(ex,ey,20,.4*flick);
    }
  }
  const beat=.88+.07*sin(t/LONG*TAU*6)+.05*sin(t/LONG*TAU*11);glare(x,f,X,F,core*1.15,1,1,true);x.shine(X,F,34*s**.5,.55*beat);
};

/** What is left on a thing that was hit: an arc is there for a few pictures and then another one, more and more seldom. */
const leftover=keep(seed=>{
  const q=dice(seed,3323),side=q()<.5?-1:1;
  return [[0,1,78,40],[3,-1,46,30],[7,-1,82,46],[11,1,58,28],[16,1,88,36],[22,-1,64,32],[29,-1,80,24]].map(([at,s,y,far],i)=>{s*=side;y*=q.in(.9,1.1);return {i,at,P:i%2?kinked(q,s*7,-y,-s*far*.7,-y+q.in(22,36),.24,8):kinked(q,s*16,-y,s*far,0,.2,9)};});
});
const flicker=(x,f,L,b,w)=>{
  const {current}=x;if(b<0||b>=6)return;const n=floor(b),hot=[.95,.9,.35,.1,.1,.08][n];
  current(f,L,w*[1.2,1.3,1,.9,.8,.7][n],hot,{tip:.4,to:n>2?1-(n-2)*.22:1});if(n<3){lights(x,L,.4*hot,20,22);const m=L.length-1;hold(x,f,L[0],L[1],n,hot,floor(L[0][0]));hold(x,f,L[m],L[m-1],n,hot,floor(L[m][1]));}
};
export const linger=(x,list=leftover(x.seed))=>{const {t,X,F,k:{size,spread:s,life}}=x;for(const p of list)if(x.keep(p.i))flicker(x,x.front,laid(p.P,X,F-1,s),t-p.at*life,2.6*size);};

/** Along the floor from one place to all sides: it runs out within three pictures, lights up once more and then runs off outward. */
const running=keep(seed=>{
  const q=dice(seed,3329),n=7,own=q()*TAU;
  return Array.from({length:n},(_,i)=>{const b0=own+(i+q.in(-.22,.22))/n*TAU,a=atan2(sin(b0)/.5,cos(b0)),l=[98,72,112,84,92,68,104][i]*q.in(.92,1.08),X=cos(a)*l,Y=sin(a)*l*FLOOR,P=kinked(q,0,0,X,Y,.13,8).map(([x,y])=>[x,y*.8+Y*(hypot(x,y)/(l||1))*.2]),k=floor(P.length*q.in(.34,.6)),[x,y]=P[k],b=a+(q()<.5?-1:1)*q.in(.5,1),m=l*q.in(.28,.44);
    return {i,P,back:Y<0,w:[3.2,2.6,3.6,2.8,3,2.6,3.4][i],fork:kinked(q,x,y,x+cos(b)*m,y+sin(b)*m*FLOOR,.15,7)};});
});
export const run=(x,list=running(x.seed))=>{
  const {t,X,F,current,k:{size,spread:s,life}}=x,n=floor(t),hot=ARMS[min(8,n)],late=max(0,(t-6)/(8*life)),to=min(1,(t+1.2)/3);if(late>=1)return;
  for(const p of list){if(!x.keep(p.i))continue;const f=p.back?x.back:x.front,L=laid(p.P,X,F,s);if(t>1&&t<7&&n!==4)current(f,laid(p.fork,X,F,s),2*size,hot*.75,{tip:.35});current(f,L,p.w*size,hot,{tip:.5,from:late,to});if(hot>.2)lights(x,L.slice(0,ceil(L.length*to)),.36*hot,20,22);}
  glare(x,x.front,X,F,[11,14,9,6,4,8,5,3,0][min(8,n)]*size**.5,hot,n);x.shine(X,F,46*s**.5,.6*max(hot,.1)*(1-late));
};

/** Round a thing: an arc lets go of its outline, is carried along it and comes back to it. Every third one goes round in front of it and behind it. */
const circling=keep(seed=>{const q=dice(seed,3331),n=23;return Array.from({length:n},(_,i)=>{const side=i&1?1:-1,go=q.in(1.2,2.1),span=q.in(.7,1.25);return {i,t0:i*ROUND/n+q.in(-.6,.6),life:q.in(10,15),side,from:i*2.399+q.in(-.3,.3)-side*(go+span)/2,go,span,high:q.in(3,7.5),key:q()*256,lean:i%3===2?q.in(.35,.95)*(q()<.5?-1:1):null};});});
const wrapped=(x,R,list)=>{
  const {t,X,F,current,k:{size}}=x;
  for(const p of list){
    const age=wrap(t-p.t0,ROUND);if(age>=p.life||!x.keep(p.i))continue;const k=age/p.life,m=8,a0=p.from+p.side*p.go*k,hot=k<.32?1:k<.62?.5:.1,jolt=floor(t/2)*17,parts=[[],[]];
    const edge=a=>R+.7*sin(3*a+TAU*2*t/ROUND)+.5*sin(5*a-TAU*3*t/ROUND),P=arch(m,p.high*sin(PI*clamp(.15+k*.85))*(R/34)**.5,(v,up,j)=>{
      const a=a0+p.side*p.span*(p.lean===null?1:1.5)*v,r=edge(a)+.8+up+(j%m?(grain(p.key+j*29,jolt+j*7)-.5)*4.4:0);if(p.lean===null)return [X+cos(a)*r,F+sin(a)*r,1];
      const u=cos(a)*r,w=sin(a)*r*.46;return [X+u*cos(p.lean)-w*sin(p.lean),F+u*sin(p.lean)+w*cos(p.lean),sin(a)>-.12?1:0];});
    // one that goes round is cut where it passes from the front to the back
    let was=P[0][2],run_=[P[0]];for(let i=1;i<P.length;i++){run_.push(P[i]);if(P[i][2]!==was){parts[was].push(run_);run_=[P[i]];was=P[i][2];}}parts[was].push(run_);
    for(const z of [0,1])for(const L of parts[z])current(z?x.front:x.back,L,2.6*size,hot*(z?1:.6),{tip:.7});
    if(k<.6){const [px,py]=P[3+(p.i%2)],a=atan2(py-F,px-X)+p.side*.5,l=(4+5*grain(p.key,jolt))*(1-k*.5);current(x.front,[[px,py],[px+cos(a)*l,py+sin(a)*l]],1.7*size,hot*.6,{tip:.3});}
    if(k<.7){lights(x,P,.34*hot,18,20);glare(x,x.front,P[0][0],P[0][1],1.9*size**.5,hot,p.i,true);}
  }
};
export const circle=(x,list=circling(x.seed))=>{wrapped(x,34*x.k.spread,list);x.shine(x.X,x.F,58*x.k.spread,.12);};

// the outline of someone who stands, first and last cell of every second row from the head down: the one the current of `electrified` runs through
const BODY='lnkojpjpjqjqjphrgsgtgtgsfrfrfreqeqeqfrfrfsgshththtisititjtititisisisishuhviu',TALL=76,outline=(y,side)=>{const j=clamp(floor(y/2),0,37)*2+(side>0?1:0);return 2*(BODY.charCodeAt(j)-97)-24+(side>0?2:-1);};
/** Up the outline of someone who stands: short arcs that let go of it, climb and take hold again. */
const creeping=keep(seed=>{const q=dice(seed,3343),n=23;return Array.from({length:n},(_,i)=>({i,t0:(i+q.in(0,.7))/n*ROUND,life:floor(q.in(6,10)),side:i&1?1:-1,y:q.in(18,68),go:q.in(1.4,3.2),long:q.in(15,26),out:q.in(4,10),key:q()*256,back:i%3===0}));});
export const climb=(x,list=creeping(x.seed))=>{
  const {t,X,F,current,k:{size,spread:s}}=x;
  for(const p of list){
    const age=wrap(floor(t)-floor(p.t0),ROUND);if(age>=p.life||!x.keep(p.i))continue;const k=age/p.life,m=ceil(p.long/3),jolt=floor(t/2),y=p.y-p.go*age,hot=k<.3?1:k<.6?.5:.1;
    const P=arch(m,p.out*(.7+.3*k),(v,up,i)=>{const Y=clamp(y+p.long*(v-.5),2,TALL-3),ends=i%m?1:.3;return [X+(outline(Y,p.side)+p.side*up)*s+(grain(i*23+jolt*61,p.key)-.5)*5*ends,F+(Y-TALL)*s+(grain(i*29+jolt*43,p.key+90)-.5)*3.4*ends];});
    const f=p.back?x.back:x.front;current(f,P,2.6*size,hot,{tip:.75});if(k<.7){lights(x,P,.34*hot,16,18);for(const e of [P[0],P[m]])glare(x,f,...e,1.8*size**.5,hot,p.i,true);}
  }
};

// ---- the seamless samples
const twice=x=>{for(const i of [0,1])strike({...x,k:{size:x.k.size*.72,spread:1,life:1,land:.7}},short(x.seed+i*13),wrap(x.t+4-i*30,ROUND));};
const hopping=keep(seed=>{const q=dice(seed,3347),n=11;return Array.from({length:n},(_,i)=>{const c=i*4%n,x=(c/(n-1)-.5)*74,y=-q.in(6,58),a=q.in(-.5,.5)+(i&1?PI:0)+(i%3?0:PI/2),l=q.in(26,46);return {i,t0:i*ROUND/n,P:kinked(q,x,y,x+cos(a)*l,min(-1,y+sin(a)*l*.8),.24,7)};});});
const hop=x=>{for(const p of hopping(x.seed))flicker(x,x.front,laid(p.P,x.X,x.F),wrap(x.t-p.t0,ROUND),2.6*x.k.size);};
const orbit=x=>{wrapped(x,34,circling(x.seed));x.shine(x.X,x.F,54,.12);};

/** id → {name,from,note,begins,draw(x)}. `from` are the finished effects that have it in them: the lists can be searched by their names. */
export const VOLT_MATERIALS=[
  {id:'volt.bolt',name:'번개 줄기',from:['moves/lightning-call','lightning/storm-cloud','lightning/electrified','weather/storm','lightning/plasma-ball','lightning/lightning-strike','lightning/ball-lightning','lightning/chain-lightning','lightning/charge-up','lightning/spark-arc','lightning/tesla-coil','lightning/thunderclap','lightning/zap-hit','explosions/plasma-explosion','scifi/emp-blast'],
    note:'흰 심을 색이 감싸는 굵은 전류입니다. 꺾이며 뻗고 가지가 갈라지며, 심이 먼저 빠지고 길이 색으로 남습니다.',begins:'volt.strike',draw:twice},
  {id:'volt.arc',name:'잔전류',from:['moves/lightning-call','lightning/storm-cloud','lightning/electrified','lightning/lightning-strike','lightning/ball-lightning','lightning/chain-lightning','lightning/charge-up','lightning/tesla-coil','lightning/thunderclap','explosions/plasma-explosion','scifi/emp-blast'],
    note:'맞은 자리에 남아 튀는 짧고 가는 전류입니다. 몇 장 만에 식고 다른 자리에서 다시 튑니다.',begins:'volt.linger',draw:hop},
  {id:'volt.wrap',name:'감싸는 전류',from:['projectiles/plasma-shot','lightning/electrified'],
    note:'구슬이나 몸의 겉에서 떴다가 다시 달라붙는 전류입니다. 둘레를 따라 옮겨 갑니다.',begins:'volt.circle',hangs:true,draw:orbit}
].map(m=>({group:'volt',tint:'volt',users:[],volt:true,...m}));
const LOOKS={core:'흰 심이 또렷한 선',glow:'달아올라 번지는 빛',wire:'한 칸짜리 가는 줄'};
export const VOLT_FORMS={
  'volt.bolt':{name:'전류 모양',values:{core:LOOKS.core,glow:LOOKS.glow}},
  'volt.arc':{name:'전류 모양',values:LOOKS},
  'volt.wrap':{name:'전류 모양',values:{glow:LOOKS.glow,core:LOOKS.core,wire:LOOKS.wire}}
};
export const VOLT_KNOBS={
  land:{name:'닿은 자리',min:0,max:2,step:.1,value:1,hint:'전류가 닿은 자리의 빛과 그 둘레로 달아나는 전류. 0이면 남기지 않습니다'},
  turn:{name:'방향',min:-180,max:180,step:5,value:0,unit:'°',hint:'시작점에서 전류가 뻗는 쪽. 0이면 오른쪽입니다'},
  edge:{name:'어두운 테',min:0,max:1,step:.1,value:0,always:true,hint:'밝은 배경이나 겹친 빛 위에서 모양이 보이게 두르는 어두운 선'}
};
export const VOLT_MOTIONS=[
  {id:'volt.strike',name:'위에서 내리꽂힘',note:'가는 빛이 더듬어 내려와 네 번째 장에 닿습니다. 흰 심이 빠졌다가 한 번 더 켜지고, 위에서부터 끊어집니다.',materials:['volt.bolt'],knobs:['size','spread','amount','life','land'],at:'floor',W:520,H:660,X:260,Y:626,shows:TOUCH+1,frames:life=>TOUCH+9+ceil(15*life),draw:x=>strike(x)},
  {id:'volt.touch',name:'맞는 순간 내리꽂힘',note:'더듬어 내려오는 예고 없이 첫 장에 이미 닿아 있습니다. 타격과 같은 순간에 맞출 때 씁니다.',materials:['volt.bolt'],knobs:['size','spread','amount','life','land'],at:'floor',W:520,H:660,X:260,Y:626,shows:1,frames:life=>9+ceil(15*life),draw:x=>strike(x,undefined,x.t+TOUCH)},
  {id:'volt.burst',name:'사방으로 뻗음',note:'한 점에서 여러 갈래가 단번에 뻗고, 한 번 더 켜진 뒤 나온 자리로 오므라듭니다.',materials:['volt.bolt','volt.arc'],wide:{'volt.arc':.58},knobs:['size','spread','amount','life','land'],at:'middle',W:540,H:540,X:270,Y:270,shows:1,frames:life=>6+ceil(7*life),draw:x=>burst(x)},
  {id:'volt.link',name:'두 곳을 이음',note:'시작점과 끝점을 붙잡은 채 길만 바꾸어 다시 켜집니다. 퍼짐이 거리입니다. 2초마다 이음새 없이 되풀이됩니다.',materials:['volt.bolt','volt.arc'],wide:{'volt.arc':.58},knobs:['size','spread','amount','land','turn'],round:true,at:'middle',W:660,H:660,X:330,Y:330,frames:()=>ROUND,draw:x=>link(x)},
  {id:'volt.grope',name:'더듬으며 뻗음',note:'가운데에서 전류가 휘며 뻗어 닿을 곳을 더듬다가 놓습니다. 3초마다 이음새 없이 되풀이됩니다.',materials:['volt.bolt'],knobs:['size','spread','amount','land'],round:true,at:'middle',W:330,H:330,X:165,Y:165,frames:()=>LONG,draw:x=>grope(x)},
  {id:'volt.linger',name:'남아서 튐',note:'맞은 대상 위에서 짧은 전류가 튀다가 점점 뜸해집니다.',materials:['volt.arc'],knobs:['size','spread','amount','life','land'],at:'floor',W:260,H:250,X:130,Y:226,frames:life=>ceil(29*life)+6,draw:x=>linger(x)},
  {id:'volt.run',name:'바닥을 타고 뻗음',note:'닿은 자리에서 바닥을 따라 사방으로 달려 나가고, 한 번 더 켜진 뒤 바깥으로 빠져나갑니다.',materials:['volt.arc','volt.bolt'],wide:{'volt.bolt':1.5},knobs:['size','spread','amount','life','land'],at:'floor',W:540,H:200,X:270,Y:104,shows:2,frames:life=>6+ceil(8*life),draw:x=>run(x)},
  {id:'volt.circle',name:'둘레를 타고 돎',note:'둥근 것의 겉을 따라 전류가 떴다 붙으며 옮겨 갑니다. 2초마다 이음새 없이 되풀이됩니다.',materials:['volt.wrap'],knobs:['size','spread','amount'],round:true,at:'middle',W:240,H:240,X:120,Y:120,frames:()=>ROUND,draw:x=>circle(x)},
  {id:'volt.climb',name:'몸을 타고 오름',note:'서 있는 사람의 윤곽을 따라 짧은 전류가 기어오릅니다. 2초마다 이음새 없이 되풀이됩니다.',materials:['volt.wrap'],knobs:['size','spread','amount'],round:true,at:'floor',W:220,H:220,X:110,Y:194,frames:()=>ROUND,draw:x=>climb(x)}
].map(m=>({volt:true,...m}));

/** One picture of a movement or of a sample. `material` is one of VOLT_MATERIALS; an unknown `tint` is the blue of lightning. */
export function voltPicture({W,H,X,Y,draw,wide,frame},material,{seed=1,tint,size=1,spread=1,amount=1,life=1,form,land=1,turn=0,edge=0}={}){
  const {T,lamp}=VOLTS[tint]??VOLTS.volt,on=sheet(W,H,lamp);
  if(frame!==null){
    const x={...on,W,H,t:frame,seed,material,T,form:form??Object.keys(VOLT_FORMS[material].values)[0],turn:turn*PI/180,X,F:Y,k:{size:size*(wide?.[material]??1),spread,amount,life,land},keep:amount>=1?()=>true:i=>(i*.6180339887+.37)%1<amount},{mark,current,ink}=gathering(x);
    draw({...x,mark,current});ink();
  }
  if(edge>0)on.outline(T[0],edge);
  on.develop();
  return {back:on.back,front:on.front};
}
