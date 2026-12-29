// What a blade leaves behind: the cut itself with its white edge, the afterimages that come late, and the slivers and sparks that fly off it. The confirmed drawings of the crescent
// slash, the crossed slash and the flurry of daggers each had them inside themselves.
// As with the other files here the sum is written once. An effect keeps its colours, the way its blade goes, its widths and its moments, and gives them from outside; recompose.mjs puts
// the pieces back and compares every cell.
//
//   arc        the way of a blade: a circle seen at a slant                crescent slash, crossed slash
//   cut        a thin white edge that runs away to the point, and behind   crescent slash, both cuts of the crossed slash
//              it a smear of streaks that opens from the inside
//   razor      the edge alone                                             those, flurry of daggers
//   torn       the oldest end lets go, each streak at a time of its own    those, flurry of daggers
//   echo       an afterimage: late to come, slow to go                     crescent slash, crossed slash
//   sliver     a shaving of light that turns out of sight                  those, spin slash, claw swipe, thrust
//   spit       a spark as long as it is quick                              those and the uppercut
//
// What makes a cut that of one effect stays there: the gap that the second cut opens in the first and the shade between the two, the ring of the spin with its near and far side, the
// cloth of the scythe, the slits of the claw, and the order in which the six daggers fall.
import {clamp,dice,grain,keep,mix,smooth} from '../remake-1/relief-forge.js';
import {ramp} from '../remake-2/quiet-ink.js';
import {rim,sheet} from './lights.js';

const {sin,cos,floor,ceil,round,min,max,abs,hypot,atan2,sqrt,exp,PI}=Math,TAU=PI*2;

// ---- the way of a blade
/** A circle of the radius R round (x,y), pressed flat to `sy`, its inner side raised by `k` and turned by `rot`. The blade goes `span` of it from the angle `a0` on, clockwise with `dir` 1.
 *  at(r,u) is the place at the radius r after the way u. on(i,j) has for a place the radius, the way, and how many steps inward make one cell there. */
export const arc=({x,y,R,sy=1,k=0,rot=0,a0,dir=1,span,back=PI})=>{
  const c=cos(rot),n=sin(rot),A=sy*sy-k*k,turned=a=>((dir*(a-a0)+back)%TAU+TAU)%TAU-back;
  return {x,y,R,span,dir,
    at:(r,u)=>{const a=a0+dir*u,p=cos(a)*r,q=k?sin(a)*r*sy-k*(R-r):sin(a)*r*sy;return [x+p*c-q*n,y+p*n+q*c];},
    on:(i,j)=>{
      const dx=i-x,dy=j-y,p=dx*c+dy*n;
      if(!k){const q=(dy*c-dx*n)/sy,r=hypot(p,q);return [r,turned(atan2(q,p)),hypot(p,q/sy)/(r||1)];}
      const m=dy*c-dx*n+k*R,B=m*k,r=(-B+sqrt(B*B+A*(p*p*sy*sy+m*m)))/A,q=(m-k*r)/sy,a=atan2(q,p);return [r,turned(a),hypot(sin(a),cos(a)*sy)/(sy+k*sin(a))];
    }};
};
/** The numbers of an arc that goes through (x,y) in the direction `way`, `at` of its length behind it by then, and bends to the side `turn`. */
export const through=(x,y,way,turn,R,span,at)=>{const a=way-turn*PI/2;return {x:x-cos(a)*R,y:y-sin(a)*R,R,a0:a-turn*span*at,dir:turn,span};};
/** Every cell of a picture from `out` cells outside of an arc to `inn` inside of it: draw(i,j,r,u,g). */
export const along=(s,w,h,out,inn,draw,[x0,y0,x1,y1]=[2,2,w-3,h-3])=>{for(let j=y0;j<=y1;j++)for(let i=x0;i<=x1;i++){const [r,u,g]=s.on(i+.5,j+.5);if(r<s.R+out&&r>s.R-inn)draw(i,j,r,u,g);}};
/** How thick a cut is at `v` of its way: it swells slowly up to `top` and is sharp from there on. */
export const swell=(v,[top,tip,from=.1,pow=1.35,root=.05])=>v<=0||v>=1?0:v<top?smooth(-from,top,v)**pow*min(1,v/root):((1-v)/(1-top))**tip;

// ---- the cut. Tones count from 0, dark, to 12, white.
/** The edge at the depth of so many cells, `wide` cells thick there: its tone, or NaN beside it. Where it began it has cooled by `root`. */
export const razor=(depth,v,wide,top,{out=.4,least=.75,dull=2,root=3.4}={})=>depth>=-out&&depth<max(least,wide)?top-(depth>wide*.66?dull:0)-(v<.35?(1-v/.35)*root:0):NaN;
/** Where a streak begins that lets go from its oldest end on. `thread` is its grain: no two let go at one time. */
export const torn=(span,gone,thread,[over,fray,mid])=>span*(gone*over-fray*(thread-mid)*smooth(0,.3,gone));
const SMEAR=[1.3,.46,.25],LATE=[1.24,.4,.3];
/** Whether the smear is open there: first between the streaks inside of it, and where the blade passed longest ago. */
export const open=(d,v,thread,age,gone)=>thread<(age<1?.4*d:mix(.26,.86,smooth(1,7,age))*d**.55*(1.25-.45*v)+.34*gone);
/** The tone of the smear at `d` of its width. */
export const streak=(d,thread,{top,deep,rough,cool})=>top-deep*d**.8+(thread-.5)*rough-cool;
/** One cell of a cut as it is now: lay(tone,density,edge) is called if there is something. The cut has come to `head` of its way, its edge is left from `edge` on, and `gone` of the smear is.
 *  thin: how many cells its edge is thick at most, 0 without one; thins: how that swells; wide(v,tail,q): the width of the smear where its grain is q; thread(r,u): that grain; through(d): what
 *  is seen where it is open, NaN for nothing. */
export const cut=({R,span,head,edge,gone,age,thin,thins,wide,thread,white,lean,shade,more=0,through,...tone},r,u,g,lay)=>{
  if(u<0||u>head)return;
  const depth=(R-r)/g;
  if(thin&&u>edge){const v=(u-edge)/(head-edge),c=razor(depth,v,thin*swell(v,thins),white);if(c===c)return lay(c,1,true);}
  const q=thread(r,u),tail=torn(span,gone,q,SMEAR);if(u<=tail||tail>=head)return;
  const v=(u-tail)/(head-tail),d=(R-r)/max(1,wide(v,tail,q));if(d<0||d>1)return;
  if(open(d,v,q-more,age,gone)){const c=through?.(d,q);if(c>=0)lay(c,1,false);return;}
  lay(streak(d,q,tone)+(v-lean)*2-(age<5&&depth<thin*swell(v,thins)+1.3?shade:0),d>.78&&age>1?.8:1,false);
};
/** How far an afterimage has come after so many frames of its own. */
export const late=(age,pace)=>1-exp(-pace*(age+.3));
/** One cell of an afterimage, as with a cut. worn(d,q,v): whether a streak has worn through there; fade: the density at `d`. */
export const echo=({R,span,head,gone,wide,thread,worn,fade,top,cool,rough,root},r,u,g,lay)=>{
  if(u<0||u>head)return;
  const q=thread(r,u),tail=torn(span,gone,q,LATE);if(u<=tail||tail>=head)return;
  const v=(u-tail)/(head-tail),d=(R-r)/wide(v,tail,q,g);if(d<0||d>1||worn(d,q,v))return;
  lay(top-cool-2.2*d+(q-.5)*rough-(1-v)*root,fade(d));
};

// ---- what flies off it, one cell wide and brightest in front: lay(x,y,tone)
/** A sliver goes straight on and turns: while its narrow side shows it is not seen. It begins `off` cells ahead of its place and rises a little. */
export const sliver=(lay,s,age,{x=s.x,y=s.y,off=0,rise=0,hot=11.6,cold=5.4,low=.6,fall=3.4}={})=>{
  if(age<0||age>=s.life)return;
  const k=age/s.life,d=off+s.far*(1-exp(-s.hold*age)),c=cos(s.a),e=sin(s.a),face=abs(cos(s.at+age*s.beat)),L=s.long*(1-k)**.7*(.4+.6*face);if(face<.24)return;
  for(let i=0;i<=L;i++)lay(x+c*(d-i),y+e*(d-i)-rise*age,mix(hot,cold,k)*(low+(1-low)*face)-i/L*fall,i);
};
/** A spark is all force at first, as long as it is quick, and spent in the air. It flattens out over a floor that is `low` cells below. Tones count to 8 here; `fat` ones have a second row. */
export const spit=(lay,s,age,{x=s.x,y=s.y,off=0,low=0,rise=3,hot=8.4,cool=5.4,fall=3.6,under=(_,k,m)=>6.4-5*k-3*m,flat=1,until=.5,upright}={})=>{
  if(age<=0||age>=s.life)return;
  const k=age/s.life,d=s.far*(1-exp(-s.hold*age)),d0=s.far*(1-exp(-s.hold*max(0,age-.9))),c=cos(s.a),e=sin(s.a),L=max(1.5,min(d,s.long*(1-k)**.8+(d-d0)*.4)),steep=upright??abs(e)>abs(c);
  for(let i=0;i<=L;i++){
    const m=i/L,g=e*(d-i+off)*flat,X=x+c*(d-i+off),Y=y+(low&&g>0?low*(1-exp(-g/low)):g)-k*rise,v=hot-cool*k-fall*m;
    lay(X,Y,v);if(s.fat&&k<until&&m>.1&&m<.6)lay(X+(steep?1:0),Y+(steep?0:1),under(v,k,m));
  }
};

// ---- colours: from the dark side to white, and the light they give. Blue is that of the crescent slash, rose of the crossed slash, violet of the flurry, teal of the spin slash, gold of
// the thrust, and the ember is that of all their sparks.
export const hue=(name,tones,lamp)=>{const T=ramp(tones),top=T.length-1;return Object.freeze({name,T,lamp,tone:(v,steps=12)=>T[clamp(round(v*top/steps),0,top)]});};
export const BLADES={
  blue:hue('푸른빛','#0e1740 #18245c #212f78 #274594 #2c5cb0 #3376c6 #3a8fdb #4eace9 #66c9f5 #93dbf9 #bfe8fb #e2f5ff #ffffff',[7,26,96]),
  rose:hue('장밋빛','#2a0a22 #440e2d #5e1238 #7f1943 #a01f4e #c02c5c #e0386a #f05f88 #ff86a6 #ffacc2 #ffd2dd #ffecf1 #ffffff',[112,9,38]),
  violet:hue('보랏빛','#1b1630 #282049 #372b66 #493788 #5d47a6 #7359c4 #8d72de #a78eee #c4b2f8 #dbcffc #efe9ff #f8f5ff #ffffff',[38,10,84]),
  teal:hue('청록빛','#081f30 #0b3048 #104860 #14637e #1a809b #279eb8 #3bbcd4 #5bd4e6 #88e6f0 #b4f2f6 #d8faf9 #eefdfc #ffffff',[3,30,60]),
  gold:hue('금빛','#2a1608 #452508 #6b3c10 #8f5413 #b8701a #d89022 #f0b42e #f8ca4e #ffe27a #ffeda4 #fff6cf #fffbe8 #ffffff',[56,18,1]),
  ember:hue('불티빛','#4a1408 #8a2a0c #c8440f #f2561d #ff8a2a #ffb43c #ffe26b #fff3a6 #fffbe0',[84,32,4])
};

// ---- the ways a layer can cut, each round the place it hangs by. Those that wind go round whoever swings, the strokes go through what is hit.
// `fan`: the streaks run together at both ends. hair, broad: the afterimages, each on a circle that is not quite that of the cut.
const strokes=(cut,broad,hair)=>({fan:true,run:24,fine:80,arc:through(...cut),broad:{...broad,arc:through(...broad.arc)},hair:{...hair,arc:through(...hair.arc)}});
const upside=({x,y,rot,a0,dir=1,...rest})=>({...rest,x,y:-y,rot:-rot,a0:-a0,dir:-dir});
const OVER={wide:24,run:8,fine:5.6,arc:{x:0,y:0,R:84,sy:.6,rot:-.38,a0:-2.55,span:1+2.55,back:PI*.35},
  broad:{arc:{x:-3,y:2,R:69,sy:.63,rot:-.43,a0:-2.2,span:.78+2.2,back:PI*.35},wide:17,born:.6,go:4.6,end:14,lag:7},
  hair:{arc:{x:3,y:3,R:55,sy:.57,rot:-.3,a0:-2.32,span:.62+2.32,back:PI*.35},wide:4.6,born:1.4,go:6.5,end:17,lag:31}};
const PATHS={
  over:OVER,
  under:{...OVER,arc:upside(OVER.arc),broad:{...OVER.broad,arc:upside(OVER.broad.arc)},hair:{...OVER.hair,arc:upside(OVER.hair.arc)}},
  down:{wide:16,...strokes([0,0,.72,1,124,.88,.55],{arc:[-13,9,.8,1,112,.7,.5],wide:11,born:.8,go:4,end:12,lag:40},{arc:[-9,15,.66,1,140,.38,.6],wide:4,born:1.5,go:6,end:15,lag:90})},
  up:{wide:18,...strokes([0,0,-.66,-1,124,.9,.55],{arc:[-12,-9,-.72,-1,112,.72,.52],wide:11,born:1.8,go:5,end:13,lag:140},{arc:[-9,-18,-.57,-1,150,.5,.5],wide:4,born:2.6,go:7,end:16.5,lag:190})},
  flat:{wide:34,run:17,fine:2.7,cloth:true,arc:{x:0,y:0,R:61,sy:.36,k:.24,rot:.12,a0:3.02,dir:-1,span:2.8,back:.5},
    broad:{arc:{x:0,y:-5,R:50,sy:.36,k:.24,rot:.07,a0:2.86,dir:-1,span:2.42,back:.5},wide:20,born:1.2,go:5.2,end:13.5,lag:7},
    hair:{arc:{x:3,y:-13,R:45,sy:.36,k:.24,rot:.16,a0:2.72,dir:-1,span:2.05,back:.5},wide:7,born:2.1,go:7,end:16.5,lag:31}}
};
const LIVES=17,QUIT=11,FULL=2; // the last picture of the afterimages and of the cut, and the one in which the blade is through
const placed=(a,X,Y,{spread=1,turn=0}={})=>{const c=cos(turn),s=sin(turn);return arc({...a,x:X+(a.x*c-a.y*s)*spread,y:Y+(a.x*s+a.y*c)*spread,R:a.R*spread,rot:(a.rot??0)+turn});};
// the time of what stays: a longer life makes all of it slower that comes after the blade is through
const lasting=(t,life)=>t<=FULL?t:FULL+(t-FULL)/life;
const read=(list,t)=>{const i=min(floor(t),list.length-1);return mix(list[i],list[min(i+1,list.length-1)],t-floor(t));};
const thrown=keep(seed=>{
  const q=dice(seed,3);
  return {u:q()*256,v:q()*256,
    sparks:Array.from({length:13},(_,i)=>({way:q.in(-.62,.5)+(i%4?0:.35),far:q.in(20,66),hold:q.in(.34,.55),t0:q.in(1.2,2.4),life:q.in(4.5,9.5),long:q.in(6,15),fat:q()<.5})),
    chips:Array.from({length:11},(_,i)=>({u:i<4?q.in(.34,.6):q.in(.62,.98),way:-q.in(.12,.75),far:q.in(14,52),hold:q.in(.16,.34),t0:q.in(1.2,3.4),life:q.in(6,17),long:q.in(4,13),beat:q.in(.45,.95),at:q()*6.28}))};
});
const boxed=(s,out,inn,W,H)=>{const [l,t,r,b]=around(s,out,inn);return [max(2,floor(l)-2),max(2,floor(t)-2),min(W-3,ceil(r)+2),min(H-3,ceil(b)+2)];};
// how far an arc reaches from `out` cells outside of its circle to `inn` inside of it
const around=(s,out,inn,from=0)=>{let l=1e9,t=1e9,r=-1e9,b=-1e9;for(let i=0;i<=48;i++)for(const R of [s.R+out,max(0,s.R-inn)]){const [x,y]=s.at(R,s.span*(from+(1-from)*i/48));l=min(l,x);t=min(t,y);r=max(r,x);b=max(b,y);}return [l,t,r,b];};

/** The cut of a layer: in its first picture not half way, in its second all but through. The edge runs away to the point, the smear frays behind it. */
export const slash=x=>{
  const {t,path:w,form,ink,W,H,k:{size,amount,life}}=x,T=lasting(t,life);if(T>=QUIT)return;
  const s=placed(w.arc,x.X,x.F,x),P=thrown(x.seed),head=s.span*([.42,.965][t]??1),edge=s.span*smooth(2.6,8.4,T)*.99,gone=smooth(3,QUIT,T),wide=min(w.wide*size,s.R*.94),bulge=[.74,.62,.12,1.5],white=[];
  const mine={R:s.R,span:s.span,head,edge,gone,age:T,thin:T<9&&form!=='smear'?read([3.4,3.9,3.6,3,2.5,2,1.6,1.3,1],T)*size**.7*(w.cloth?1.25:1):0,thins:[.8,.7,.12,1.5],white:12.7-.95*max(0,T-3),
    // a broad one that is seen from the front: it comes to its width on the way, its inner ends are tattered, and the dark side shows between its streaks
    ...(w.cloth?{through:(d,q)=>d<.8-gone&&q>.42*gone?3.4-2*d:NaN}:{}),
    wide:w.cloth?(v,_,q)=>wide*min(1,head/2.4)**1.3*swell(v,[.63,.6,.12,1.2])*min(1,.5+.75*q)*(1-.3*gone):w.fan?(v,tail)=>wide*min(1,(head-tail)/s.span*1.15)**.8*swell(v,bulge)*(1-.45*gone):v=>wide*swell(v,bulge)*(1-.45*gone),
    thread:w.fan?(r,u)=>grain((s.R-r)/max(2.5,wide*swell(u/head,bulge))*w.fine+P.u,u*w.run+P.v):(r,u)=>grain((s.R-r)*w.fine/size+P.u,u*w.run+P.v),more:.45*(1-amount),
    top:10.4,deep:6.6,rough:4.2,cool:.6*max(0,T-2),lean:.7,shade:2.2};
  along(s,W,H,1,form==='edge'?6*size:wide+3,(i,j,r,u,g)=>cut(mine,r,u,g,(v,k,edge)=>{if(form==='edge'&&!edge)return;x.put(x.front,i,j,ink.tone(v),k);if(edge)white.push(j*W+i);}),boxed(s,1,wide+3,W,H));
  // the white edge has a dark line of its own beside it, where nothing else lies, so that it stands on a pale ground as well
  const {color}=x.front,line=((T<5?190:140)<<24|ink.tone(3)&0xffffff)>>>0,beside=[];rim(white,W,H,p=>!color[p],p=>beside.push(p));for(const p of beside)color[p]=line;
  const power=read([.75,1,.95,.8,.62,.48,.36,.26,.18,.12,.07,.03,0],T)*(form==='full'?1:.6),wider=size**.5;if(power<.02)return;
  for(let n=ceil((head-edge*.8)*s.R/7),i=0;i<=n;i++){const u=mix(edge*.8,head,i/n);x.shine(...s.at(s.R-6,u),30*wider,.62*power*(.25+.75*(u/s.span)**1.5));}
  x.shine(...s.at(s.R-5,head),46*wider,.7*power*(T<6?1:.6));
};
/** Its afterimages: a broad one and a hair. They arrive late, drift on when the blade has stopped and are the last to let go. */
export const linger=x=>{
  const {t,path:w,form,ink,W,H,k:{size,amount,life}}=x,T=lasting(t,life),P=thrown(x.seed);
  for(const kind of ['hair','broad'])if(form==='both'||form===kind){
    const e=w[kind],age=T-e.born,hair=kind==='hair';if(age<0||T>=e.end)continue;
    const s=placed(e.arc,x.X,x.F,x),wide=min(e.wide*size,s.R*.9),gone=smooth(e.go,e.end,T),R=s.R+(hair?1.5:.8)*max(0,T-3)**.8,head=s.span*late(age,1.4),bulge=[hair?.55:.62,.9,.12,1.5];
    // beside the broad one a hair may be too thin to be seen, as in the drawings it is from; by itself there has to be one, whatever the seed is
    const least=form==='hair'?.34:0,grown=draw=>least?(r,u)=>least+(1-least)*draw(r,u):draw;
    const mine={R,span:s.span,head,gone,thread:grown(w.fan?(r,u)=>grain((R-r)/max(2,wide*swell(u/head,bulge))*e.wide*(hair?3:5.5)+P.u+e.lag,u*22+P.v+e.lag):(r,u)=>grain((R-r)*(hair?3:6.5)*w.fine/5.6/size+P.u+e.lag*9,u*(hair?13:7)+P.v+e.lag)),
      wide:(v,_,q,g)=>max(.95*g,wide*swell(v,bulge)*(1-.5*gone)*(hair?.45+q:1)),
      worn:(d,q,v)=>q-(hair?.16:.27)*(1-amount)<(hair?.2+.4*gone+.35*smooth(.35,0,abs(((v*2.6+P.u)%1+1)%1-.5)-.16)*(v<.8?1:0):.04+.36*d+.42*gone),fade:d=>hair?.8:d>.6?.55:.8,
      top:hair?6.6:5.8,cool:2.4*clamp(age/(e.end-e.born)),rough:3.4,root:1.6};
    along({...s,R},W,H,1,wide+5,(i,j,r,u,g)=>echo(mine,r,u,g,(v,k)=>x.put(x.front,i,j,ink.tone(v),k)),boxed({...s,R},1,wide+5,W,H));
  }
};
// One that is flung off a place in a direction. A larger one is longer and has a second row.
const fling=(x,s,age)=>{
  const {ink,form,k:{size,spread,life}}=x,one={...s,far:s.far*spread,long:s.long*size,life:s.life*life},spark=form==='spark',steep=abs(sin(s.a))>abs(cos(s.a)),lay=(X,Y,v)=>x.put(x.front,X,Y,ink.tone(v,spark?8:12));
  if(spark)return spit(lay,{...one,fat:s.fat||size>1.4},age);
  sliver((X,Y,v)=>{lay(X,Y,v);if(size>1.4)lay(X+(steep?1:0),Y+(steep?0:1),v-1.6);},one,age,{rise:.12});
};
/** They leave the way of the blade at a slant, most of them near its end. */
export const peel=x=>{
  const s=placed(x.path.arc,x.X,x.F,x),P=thrown(x.seed);
  (x.form==='spark'?P.sparks:P.chips).forEach((one,i)=>{
    if(!x.keep(i))return;const c=P.chips[i%P.chips.length],u=s.span*c.u,[X,Y]=s.at(s.R+1,u),[P2,Q2]=s.at(s.R+1,u+.03);fling(x,{...one,x:X,y:Y,a:atan2(Q2-Y,P2-X)+s.dir*c.way},x.t-one.t0+(x.form==='spark'?.6:0));
  });
};
/** They shoot on from the end of the cut, the way the blade went. */
export const spray=x=>{
  const s=placed(x.path.arc,x.X,x.F,x),P=thrown(x.seed),[X,Y]=s.at(s.R-3,s.span),[P2,Q2]=s.at(s.R-3,s.span-.05),way=atan2(Y-Q2,X-P2);
  (x.form==='spark'?P.sparks:P.chips).forEach((one,i)=>{if(x.keep(i))fling(x,{...one,x:X,y:Y,a:way+s.dir*P.sparks[i%P.sparks.length].way},x.t-one.t0+(x.form==='spark'?.6:0));});
};

// in a sample the blade comes by twice in a round
const again=draw=>x=>draw({...x,t:x.t%30});
/** id → {name,from,note,begins,draw(x)}. `from` are the finished effects that have it in them: the lists can be searched by their names. */
export const BLADE_MATERIALS=[
  {id:'blade.cut',name:'검광',tint:'blue',from:['melee/sword-slash','melee/double-slash','melee/dagger-flurry'],
    note:'휘두른 날이 남기는 칼자국입니다. 흰 날이 먼저 끝으로 걷히고, 뒤따르던 결은 안쪽부터 벌어지며 풀립니다.',begins:'blade.slash',draw:again(slash)},
  {id:'blade.echo',name:'베기 잔상',tint:'blue',from:['melee/sword-slash','melee/double-slash'],
    note:'검광보다 늦게 와서 더 오래 남는 짙은 결입니다. 검광 아래에 같은 「베는 길」로 겹치면 한 번의 베기가 됩니다.',begins:'blade.linger',draw:again(linger)},
  {id:'blade.sliver',name:'칼빛 조각',tint:'blue',from:['melee/sword-slash','melee/double-slash','melee/spin-slash','melee/dagger-flurry','melee/claw-swipe','melee/thrust','melee/uppercut'],
    note:'날에서 떨어져 곧게 날아가는 가는 빛입니다. 돌면서 깜박이는 조각과, 빠를수록 길게 뻗는 불티가 있습니다.',begins:'blade.peel',draw:again(peel)}
].map(m=>({group:'blade',users:[],blade:true,hangs:true,...m}));
export const BLADE_FORMS={
  'blade.cut':{name:'자국 모양',values:{full:'날과 결',edge:'날만',smear:'결만'}},
  'blade.echo':{name:'잔상 모양',values:{both:'넓은 결과 실오라기',broad:'넓은 결',hair:'실오라기'}},
  'blade.sliver':{name:'조각 모양',values:{turn:'도는 조각',spark:'뻗는 불티'}}
};
/** The way the blade goes. All three have the same ones, so that they lie on each other. */
const WAYS={name:'베는 길',values:{over:'감아 내려 벰',under:'감아 올려 벰',down:'비스듬히 내려긋기',up:'비스듬히 올려긋기',flat:'앞을 가로로 벰'}};
export const BLADE_PATHS=Object.fromEntries(BLADE_MATERIALS.map(m=>[m.id,WAYS]));
export const BLADE_KNOBS={
  turn:{name:'방향',min:-180,max:180,step:5,value:0,unit:'°',hint:'베는 길 전체를 놓인 자리에서 돌립니다'},
  edge:{name:'어두운 테',min:0,max:1,step:.1,value:0,always:true,hint:'밝은 배경이나 겹친 빛 위에서 모양이 보이게 두르는 어두운 선'}
};
const KNOBS=['size','spread','amount','life','turn'],LATEST=3.4;
export const BLADE_MOTIONS=[
  {id:'blade.slash',name:'한 번 벰',note:'첫 장에 절반 가까이 지나고 셋째 장에 끝까지 벱니다. 열한 장에 걸쳐 안쪽부터 풀리며 사라집니다.',materials:['blade.cut'],knobs:KNOBS,shows:4,frames:life=>FULL+ceil((QUIT-FULL)*life),draw:slash},
  {id:'blade.linger',name:'늦게 따라와 남음',note:'날이 지나고 한두 장 뒤에 따라와, 검광이 사라진 뒤까지 열일곱 장 동안 남습니다. 검광과 같은 「베는 길」로 겹칩니다.',materials:['blade.echo'],knobs:KNOBS,shows:6,frames:life=>FULL+ceil((LIVES-FULL)*life),draw:linger},
  {id:'blade.peel',name:'베는 길에서 떨어짐',note:'날이 지나간 길을 따라 비스듬히 떨어져 나갑니다. 끝에 가까울수록 많습니다. 검광과 같은 「베는 길」로 겹칩니다.',materials:['blade.sliver'],knobs:KNOBS,shows:5,frames:life=>ceil(LATEST+17*life),draw:peel},
  {id:'blade.spray',name:'벤 끝에서 튐',note:'베기가 멈춘 끝에서 날이 가던 쪽으로 튀어 나갑니다. 검광과 같은 「베는 길」로 겹칩니다.',materials:['blade.sliver'],knobs:KNOBS,shows:5,frames:life=>ceil(LATEST+17*life),draw:spray}
].map(m=>({at:'middle',X:512,Y:512,W:1024,H:1024,blade:true,...m}));

/** How far a layer reaches from the place it hangs by, in cells, whatever its seed is: [left, top, right, bottom]. The Studio takes the size of its picture from it. */
export function bladeReach(material,motion,{size=1,spread=1,turn=0,path='over'}={}){
  const w=PATHS[path]??PATHS.over,how=motion==='loop'?{}:{spread,turn:turn*PI/180},all=[],add=([l,t,r,b],more)=>all.push([l-more,t-more,r+more,b+more]);if(motion==='loop')spread=1;
  if(material==='blade.cut'){
    const s=placed(w.arc,0,0,how),wide=min(w.wide*size,s.R*.94),more=size**.5;
    // the light along it, which is faint where the cut began, and the brighter one at its head
    add(around(s,1,wide),2);add(around(s,-6,6),24*more);add(around(s,-6,6,.4),29*more);for(const u of [.42,.965,1])add([...s.at(s.R-5,s.span*u),...s.at(s.R-5,s.span*u)],45*more);
  }else if(material==='blade.echo')for(const kind of ['hair','broad']){const e=w[kind],s=placed(e.arc,0,0,how);add(around(s,(kind==='hair'?1.5:.8)*(e.end-3)**.8+1,min(e.wide*size,s.R*.9)*(kind==='hair'?1.45:1)),3);}
  else{
    const s=placed(w.arc,0,0,how),from=motion==='blade.spray'?[1]:[.34,.42,.5,.58,.66,.74,.82,.9,.98],angles=motion==='blade.spray'?[-.62,-.3,0,.3,.6,.85]:[-.75,-.55,-.35,-.12];
    for(const u of from){const [x,y]=s.at(s.R-(motion==='blade.spray'?3:-1),s.span*u),[p,q]=s.at(s.R,s.span*u-.03),[P,Q]=s.at(s.R,s.span*u);for(const a of angles){
      // ahead as far as the quickest goes, and behind it the length of one that has just left
      const way=atan2(Q-q,P-p)+s.dir*a,c=cos(way),e=sin(way),ahead=66*spread,behind=-13*size;add([min(x+c*behind,x+c*ahead),min(y+e*behind,y+e*ahead),max(x+c*behind,x+c*ahead),max(y+e*behind,y+e*ahead)],4);
    }}
  }
  // the place it hangs by is always in the picture
  return [0,1,2,3].map(i=>all.reduce((v,b)=>(i<2?min:max)(v,b[i]),0));
}

// ---- one picture, on a board just large enough for its settings
const PAD=16,even=v=>2*ceil(v/2);
/** One picture of a movement or of a sample, and the cell (X,Y) of it that lies on the place it hangs by. `material` is one of BLADE_MATERIALS; an unknown `tint` is the colour it starts with. */
export function bladePicture({motion,draw,frame},material,{seed=1,tint,size=1,spread=1,amount=1,life=1,form,path,turn=0,edge=0}={}){
  const ink=BLADES[tint]??BLADES[BLADE_MATERIALS.find(m=>m.id===material).tint],[l,t,r,b]=bladeReach(material,motion,{size,spread,turn,path}),X=even(-l)+PAD,Y=even(-t)+PAD,W=X+even(r)+PAD,H=Y+even(b)+PAD,on=sheet(W,H,ink.lamp);
  if(motion==='loop'){spread=1;turn=0;}
  if(frame!==null)draw({...on,t:frame,seed,material,ink,W,H,X,F:Y,form:Object.hasOwn(BLADE_FORMS[material].values,form??'')?form:Object.keys(BLADE_FORMS[material].values)[0],path:PATHS[path]??PATHS.over,spread,turn:turn*PI/180,
    k:{size,spread,amount,life},keep:amount>=1?()=>true:i=>(i*.6180339887+.37)%1<amount});
  if(edge>0)on.outline(ink.T[0],edge);
  on.develop();
  return {back:on.back,front:on.front,X,Y};
}
