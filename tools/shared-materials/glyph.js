// What is written on a floor or in the air: the letters, the stars and the rings that the confirmed drawings of the magic circle, the rune circle, the hex sigil, the summoning and
// the called lightning each had inside themselves.
// As with the lights, the water, the electricity, the ice, what drifts and what is picked up the sum is written once here, an effect keeps its letters, its colours, its ways and its moments
// and gives them from outside, and recompose.mjs puts the pieces back and compares every cell.
//
//   write      a letter, stroke by stroke, on any ground                  magic circle, rune circle, hex sigil, summoning
//   upright    the ground of a letter that stands, lying the one of a     magic circle, rune circle; hex sigil, summoning
//              letter that lies on its ring
//   chord      the strokes of a star with so many points                  magic circle, rune circle, hex sigil
//   nearest    how far round a ring a place is from its foremost point,   magic circle, summoning, called lightning
//              by which a ring is drawn to both sides at once
//   pair       two lights that run after each other on a ring             magic circle, rune circle
import {clamp,dice,keep,mix,smooth} from '../remake-1/relief-forge.js';
import {ramp} from '../remake-2/quiet-ink.js';
import {BOARD} from '../assembly-kit/kit/materials.js';
import {inkOf,sheet,star as glint} from './lights.js';

const {sin,cos,floor,ceil,round,min,max,abs,hypot,atan2,PI}=Math,TAU=PI*2,wrap=(v,m)=>((v%m)+m)%m;

// ---- the letters, each a list of strokes from a place to a place, right and down. A drawing lays them on a ground of its own.
const strokes=lines=>lines.flatMap(line=>line.slice(1).map((to,i)=>[...line[i],...to]));
/** `mid` is the middle of a letter, `high` how high it is, and `lies` says that it lies flat on its ring. */
export const LETTERS={
  // the eight of the magic circle, in six by nine cells
  cut:{mid:[3,4.5],high:9,letters:[
    [[0,9,0,0],[0,0,6,4],[6,4,0,6]],
    [[3,0,3,9],[0,2,3,5],[6,2,3,5]],
    [[0,0,5,3],[5,3,1,6],[1,6,6,9],[0,0,0,9]],
    [[3,0,6,4],[6,4,3,8],[3,8,0,4],[0,4,3,0],[3,8,3,10]],
    [[0,9,0,1],[0,1,6,6],[6,6,6,0],[1,6,4,9]],
    [[0,3,3,0],[3,0,6,3],[3,0,3,9],[0,6,3,9]],
    [[0,0,0,8],[0,4,5,0],[0,4,5,8],[5,0,5,3]],
    [[0,9,6,0],[0,0,6,9],[0,0,6,0]]]},
  // the three seals of the rune circle
  seal:{mid:[0,0],high:13,letters:[
    [[-4,0,0,-6],[0,-6,4,0],[4,0,0,5],[0,5,-4,0],[0,-3,0,8]],
    [[-4,-6,-4,-1],[-4,-1,0,2],[0,2,4,-1],[4,-1,4,-6],[0,-7,0,7],[-2,5,2,5]],
    [[-4,-2,0,-7],[0,-7,4,-2],[0,-6,0,6],[-4,1,4,1],[-3,7,0,4],[0,4,3,7]]]},
  // the seven of the hex, their heads outward
  sign:{mid:[0,0],high:8,lies:-1,letters:[
    [[[-3,-4],[0,0],[3,-4],[0,0],[0,4]]],
    [[[-3,3],[0,-4],[3,0],[-2,0],[1,4]]],
    [[[-3,-3],[2,-3],[-1,0],[2,3],[-3,3]]],
    [[[0,4],[0,-4],[-3,0],[3,0],[1,-3]]],
    [[[-3,3],[-3,-3],[3,3],[3,-3]]],
    [[[3,-3],[-2,-3],[2,2],[0,4],[-3,0]]],
    [[[-3,-1],[0,-4],[3,-1],[0,2],[0,4]]]].map(strokes)},
  // the six that the summoning burns into the floor
  brand:{mid:[0,0],high:4,lies:1,letters:[
    [[[0,-2],[0,2]],[[-1.5,-1],[1.5,1]]],
    [[[-1.5,2],[0,-2],[1.5,2]],[[-.8,.4],[.8,.4]]],
    [[[-1.5,-2],[-1.5,2],[1.5,2]],[[0,-2],[1.5,-.5]]],
    [[[0,-2],[0,2]],[[0,-2],[1.6,-.6],[0,.6]]],
    [[[-1.5,-2],[1.5,2]],[[1.5,-2],[-1.5,2]],[[-1.5,0],[1.5,0]]],
    [[[-1.4,-2],[1.4,-2],[-1.4,2],[1.4,2]]]].map(strokes)}
};

// ---- the brushes
/** One letter: at(u,v) is the ground it is written on, and lay(x,y,X,Y) draws a stroke of it there. */
export const write=(letter,at,lay)=>{for(const [u,v,U,V] of letter)lay(...at(u,v),...at(U,V));};
/** The ground of a letter that stands upright: its corner or its middle lies at (x,y), and it is `big` times as large. */
export const upright=(x,y,big=1)=>(u,v)=>[x+u*big,y+v*big];
/** The ground of a letter that lies on a ring, at the angle a and r from its middle (x,y): `wide` along the ring, down is inward with -1 and outward with 1, and the floor is seen `flat`. */
export const lying=(a,r,{x=0,y=0,wide=1,down=1,flat=1}={})=>{const c=cos(a),s=sin(a);return (u,v)=>[x+c*r-s*u*wide+c*v*down,y+(s*r+c*u*wide+s*v*down)*flat];};
/** The i-th stroke of a star with n points, each joined to the `skip`-th one after it: the angles it goes from and to. A star of several figures, as the one of two triangles,
 *  comes figure by figure, and each is turned by `aside` from the one before. */
export const chord=(i,n,skip,from=-PI/2,aside=TAU/n)=>{const more=floor(i/figure(n,skip))*aside;return [from+i*skip*TAU/n+more,from+(i+1)*skip*TAU/n+more];};
/** How many strokes one figure of such a star has. */
export const figure=(n,skip)=>{let a=n,b=skip;while(b)[a,b]=[b,a%b];return n/a;};
/** How far round a ring the angle a lies from the place that is nearest to us: 0 there, half a turn at the back. What is up to so far is drawn, to both sides at once. */
export const nearest=a=>abs(((a-PI/2+PI*3)%TAU)-PI);
/** Two lights that are half a ring apart, and the tail of each: lay(angle, i) for the head, 0, and `long` places behind it. */
export const pair=(a,long,step,lay,from=0)=>{for(const other of [0,PI])for(let i=from;i<from+long;i++)lay(a+other-i*step,i);};

// ---- colours: eight tones from the dark line to white, and the light they give. The violet is that of the magic circle, the ember of the summoning, the storm of the called lightning,
// the gold and the green those of the lights.
const hue=(name,tones,lamp)=>{const T=ramp(tones);return Object.freeze({name,T,lamp,ink:inkOf(T,{star:[7,.8],lamp,own:true})});};
export const GLYPHS={
  violet:hue('보랏빛','#160b32 #291349 #492181 #7136ba #9f52e1 #c288ff #e3baff #ffffff',[60,18,92]),
  ember:hue('불씨빛','#1a0608 #3d0c0c #7a1a10 #c0381a #f06a1e #ffae3a #ffe08a #ffffff',[92,40,8]),
  storm:hue('번개빛','#120a33 #2a1b78 #4630c0 #5a62f0 #58a6ff #9ed8ff #e4f6ff #ffffff',[24,52,96]),
  gold:hue('금빛','#3b1d2a #5b2c2b #9f4f2d #da8337 #f8b94f #ffe17f #fff6c0 #ffffff',[84,56,12]),
  mint:hue('풀빛','#061e1b #0c3e36 #136a5a #1f9c80 #45d1a8 #8df0ca #d4fdee #ffffff',[14,76,56])
};

// ---- what stands on the ring of a layer. All three have one middle and one floor, so that they fit into each other as in the magic circle: the star inside, the letters round it,
// the ring outside. `flat` is how much of a circle on the floor is seen.
const STAR=49,WORDS=65,RIM=[88,80,51],ONCE=120,IN=18,STAY=42,OUT=18,FLARE=22;
const on=(x,a,r,up=0)=>[x.X+cos(a)*r,x.F+sin(a)*r*x.flat-up];
const LINE=(put,f,x,y,X,Y,w,c,k)=>{
  const dx=X-x,dy=Y-y,n=max(1,ceil(max(abs(dx),abs(dy)))),tall=abs(dy)>abs(dx),half=(w-1)>>1;
  for(let i=0;i<=n;i++){const px=round(x+dx*i/n),py=round(y+dy*i/n);for(let j=-half;j<w-half;j++)put(f,px+(tall?j:0),py+(tall?0:j),c,k);}
};
const wide=x=>max(1,round(.8*x.k.size));
/** Strokes with a dark bed under them, all of the bed first, so that no stroke cuts another one. all(lay) gives them. */
const inlaid=(x,all,tone,k=1,w=wide(x),side=1)=>{
  const {T}=x,c=T[clamp(round(tone),1,7)],f=x.front;
  all((...at)=>LINE(x.put,f,at[0],at[1]+1,at[2],at[3]+1,w+side+1,T[0],.88*k));
  all((...at)=>LINE(x.put,f,...at,w+side,T[clamp(round(tone)-2,2,4)],k));
  all((...at)=>LINE(x.put,f,...at,w,c,k));
};
const letters=keep(seed=>{const q=dice(seed,2803),order=n=>{const a=Array.from({length:n},(_,i)=>i);for(let i=n-1;i>0;i--){const j=floor(q()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;};return {cut:order(8),seal:order(3),sign:order(7),brand:order(6),from:q(),way:q()<.5?-1:1,ph:q()*TAU};});
/** One letter at the angle a: it stands on the ring, or lies there. hot: 0 as it is, 1 white. */
const letter=(x,i,a,{r=WORDS*x.k.spread,tone=5,k=1,up=0,hot=0}={})=>{
  const kind=LETTERS[x.form],order=letters(x.seed)[x.form],shape=kind.letters[order[i%order.length]],big=x.k.size*(kind.high<6?2.1:kind.high>10?.65:1),[mx,my]=kind.mid,[px,py]=on(x,a,r);if(k<=.02)return;
  const at=kind.lies?lying(a,r,{x:x.X,y:x.F-up,down:kind.lies,flat:x.flat}):upright(px,py-up-kind.high*big*.5-2),ground=(u,v)=>at((u-mx)*big,(v-my)*big);
  // what stands has its foot on the floor
  if(!kind.lies&&k>.4)LINE(x.put,x.front,px-2,py,px+2,py,1,x.T[hot>.35?7:4],.8*k);
  inlaid(x,lay=>write(shape,ground,lay),mix(tone,7,min(1,hot*1.6)),k);
  x.shine(px,py-(kind.lies?0:up+kind.high*big*.5),(9+10*hot)*x.k.size**.5+4,(.28+.6*hot)*k);
};
const ringOf=(x,n,each)=>Array.from({length:n},(_,i)=>i).map(i=>[each(i),i]).sort((a,b)=>sin(a[0])-sin(b[0]));
const FORMS={six:[6,2,PI],square:[4,1,0],seven:[7,3,0]};
/** The star with its first point at the angle `from`. part(i): from where to where of the i-th stroke there is something, 0 to 1. */
const starred=(x,from,{r=STAR*x.k.spread,tone=5,k=1,w=wide(x),part=()=>[0,1],tips=0}={})=>{
  const [n,skip,aside]=FORMS[x.form],lines=[];
  for(let i=0;i<n;i++){
    const [a,b]=chord(i,n,skip,from,aside),p=on(x,a,r),q=on(x,b,r),[u,v]=part(i);if(v<=u)continue;
    const go=t=>[mix(p[0],q[0],t),mix(p[1],q[1],t)],end=go(v);lines.push([...go(u),...end]);
    if(v<1&&u<=0)glint(x.put,x.front,...end,4*x.k.size**.5,x.ink,1),x.shine(...end,16,.7);
    if(tips&&u<=0)glint(x.put,x.front,...p,tips*x.k.size**.5,x.ink,.9*k);
  }
  inlaid(x,lay=>{for(const l of lines)lay(...l);},tone,k,w,2);
  for(const [a,b,c,d] of lines)for(const t of [.15,.5,.85])x.shine(mix(a,c,t),mix(b,d,t),13,.26*k);
};
/** The rings: every cell near one of them is asked how far it is from the line and where on it. shown, gone: how much is drawn and how much has left again, from the front to both sides. */
const circles=(x,spin,{tone=5,k=1,shown=1,gone=0,w=wide(x),grow=1,hot}={})=>{
  if(shown<=gone||k<=.02)return;
  const {put,front:f,T,X,F,flat}=x,s=x.k.spread*grow,broken=x.form==='broken',rings=x.form==='ticks'?[RIM[0],RIM[2]]:RIM,h=w/2;
  for(const [n,R0] of rings.entries()){
    const R=R0*s,pad=h+3,x1=ceil(R+pad),y1=ceil(R*flat+pad),inner=n===rings.length-1,low=clamp(round(tone)-(n?1:0),1,7);
    for(let j=-y1;j<=y1;j++)for(let i=-x1;i<=x1;i++){
      const v=j/flat,r=hypot(i,v);if(!r)continue;const d=(r-R)/hypot(i/r,v/(flat*r)),e=abs(d);if(e>h+2.4)continue;
      const a=atan2(v,i),u=nearest(a)/PI;if(u>shown||u<gone)continue;
      if(broken&&wrap((a-(inner?-2*spin:spin))/TAU*(inner?5:8),1)>.8)continue;
      if(e<=h){const z=hot?hot(a):0;put(f,X+i,F+j,T[clamp(round(low+z),1,7)],k);}
      else if(e<=h+.9)put(f,X+i,F+j,T[clamp(low-2,2,4)],k);
      else if(d>0?j>0:j<0)put(f,X+i,F+j,T[0],.8*k);
    }
  }
  if(x.form==='ticks')for(let i=0;i<64;i++){
    const a=spin+(i+.5)/64*TAU,u=nearest(a)/PI;if(u>shown||u<gone)continue;const large=i%8===3,R=RIM[0]*s;
    LINE(put,f,...on(x,a,R-(large?12:8)*x.k.size**.5),...on(x,a,R-3),large?w:1,T[clamp(round(tone)+(large?1:-1),1,7)],k*(i%2?.9:.5));
    if(large){const [px,py]=on(x,a,R+4+w);glint(put,f,px,py,2*x.k.size**.5,x.ink,.8*k);}
  }
  for(let i=0;i<20;i++){const a=(i+.5)/20*TAU,u=nearest(a)/PI;if(u<=shown&&u>=gone)x.shine(...on(x,a,RIM[0]*s),20,.24*k);}
};
const running=(x,a,k=1,grow=1)=>{
  const R=RIM[0]*x.k.spread*grow,w=wide(x);
  pair(a,ceil(32*x.k.spread**.5),.9/R,(b,i)=>{const [px,py]=on(x,b,R),u=i/(34*x.k.spread**.5);for(let j=0;j<=w;j++)x.put(x.front,px,py+(w>>1)-j,x.T[u>.75?4:u>.5?5:u>.25?6:7],k*(1-u*.7));},1);
  pair(a,1,0,b=>{const p=on(x,b,R);glint(x.put,x.front,...p,(3.6+sin(b))*x.k.size**.5,x.ink,k);x.shine(...p,20,.8*k);});
};
const isRune=x=>x.material==='glyph.rune',isStar=x=>x.material==='glyph.star';
// how many letters there are, of how many kinds: one after the other they come round four times, so that a quarter of a turn has no seam
const kinds=x=>clamp(round((x.form==='seal'?3:2)*x.k.amount),1,LETTERS[x.form].letters.length);

// ---- the movements
/** Round and round, a quarter of a turn in four seconds, as the letters of the rune circle go; the star goes the other way by one of its points. Two lights run round four times as fast as that is long. */
export const turning=x=>{
  const u=x.t/ONCE,own=letters(x.seed),chase=u*2*TAU+own.ph;
  if(isRune(x)){const m=kinds(x),n=m*4;for(const [a,i] of ringOf(x,n,i=>u*TAU/4+(i+.5)*TAU/n)){const hot=abs(cos(a-chase))**35;letter(x,i%m,a,{tone:sin(a)>0?6:5,up:1.5+1.5*sin(u*TAU*2+4*a)+4*hot,hot});}return;}
  if(isStar(x))return starred(x,-PI/2-u*TAU/FORMS[x.form][0],{tone:5+.7*sin(u*TAU*4+own.ph),tips:2.4});
  circles(x,u*TAU/4,{tone:5,hot:a=>abs(cos(a-chase))>.985?2:0});running(x,chase);
};
/** It is written, stays and goes: the letters one after the other, the star stroke by stroke, the ring from the front to both sides. It goes the same way it came. */
export const drawing=x=>{
  const {t}=x,own=letters(x.seed),off=t-IN-STAY*x.k.life;
  if(isRune(x)){
    const order=LETTERS[x.form].letters.length,n=max(2,round((x.form==='seal'?12:8)*x.k.amount)),each=IN/n;
    for(const [a,i] of ringOf(x,n,i=>i*TAU/n-PI/2)){
      const since=t-i*each,left=off-i*each*.55;if(since<0||left>=8)continue;
      const lift=1-(1-clamp(since/5))**3,hot=smooth(0,1,since+.5)*(1-smooth(2,6.5,since));
      letter(x,i%order,a,{tone:5+.6*sin(t*.3+i),k:smooth(-.6,1.6,since)*(1-smooth(0,8,left)),up:(LETTERS[x.form].lies?0:5*lift+1.2*sin(i+t*.17)*lift)+max(0,left)*.5,hot});
      if(hot>.2){const [px,py]=on(x,a,WORDS*x.k.spread,LETTERS[x.form].lies?0:9);glint(x.put,x.front,px,py,5*hot*x.k.size**.5,x.ink,1);}
    }
    return;
  }
  if(isStar(x)){
    const [n,skip]=FORMS[x.form],per=figure(n,skip),each=(IN-2)/per,start=-PI/2;
    return starred(x,start,{tone:5+.7*sin(t*.3+own.ph)+2*(1-smooth(0,6,abs(t-IN))),tips:2.4,part:i=>[clamp((off-(i%per)*each*.8)/(each*.8)),clamp((t+1-(i%per)*each)/each)]});
  }
  const shown=clamp((t+1)/12.6),gone=off>0?smooth(0,OUT-2,off):0,a=PI*shown;
  circles(x,t*.012,{tone:5+.5*sin(t*.3+own.ph)+2*(1-smooth(0,6,abs(t-14))),shown,gone});
  if(shown<1)for(const s of [-1,1]){const p=on(x,PI/2+s*a,RIM[0]*x.k.spread);glint(x.put,x.front,...p,5*x.k.size**.5,x.ink,1);x.shine(...p,24,.8);}
};
/** The moment it takes effect: white and thick at once, then thinner, darker and gone. */
export const flaring=x=>{
  const u=x.t/(FLARE*x.k.life);if(u>=1)return;const e=1-(1-u)**3,k=1-smooth(.5,1,u),tone=7-3.6*u,grow=1+.1*e,w=wide(x)+(u<.12?2:u<.3?1:0),own=letters(x.seed);
  if(isRune(x)){const m=LETTERS[x.form].letters.length,n=max(2,round((x.form==='seal'?12:8)*x.k.amount));
    for(const [a,i] of ringOf(x,n,i=>i*TAU/n-PI/2))letter(x,i%m,a,{r:WORDS*x.k.spread*grow,tone,k,up:LETTERS[x.form].lies?0:4+14*e,hot:max(0,1-u*2.6)});return;}
  if(isStar(x))starred(x,-PI/2,{r:STAR*x.k.spread*grow,tone,k,w,tips:7*(1-u)});
  else{circles(x,own.ph,{tone,k,w,grow});if(u<.5)running(x,own.ph+e*3,1-u*2,grow);}
  x.shine(x.X,x.F,(isStar(x)?64:104)*x.k.spread,.8*(1-u)**2);
};
// ---- the seamless sample, a little steeper than on a floor
const sample=x=>{
  const u=x.t/BOARD.frames,own=letters(x.seed);
  if(isRune(x)){const y={...x,flat:.42,F:x.F+10,k:{...x.k,spread:1.12}},n=LETTERS[x.form].letters.length<6?6:LETTERS[x.form].letters.length;
    for(const [a,i] of ringOf(y,n,i=>i*TAU/n-PI/2)){const d=wrap(u-i/n,1),hot=max(0,1-min(d,1-d)*6);letter(y,i,a,{tone:sin(a)>0?6:5,up:2+4*hot,hot});}return;}
  if(isStar(x))return starred({...x,flat:.8,k:{...x.k,spread:1.4}},-PI/2,{tone:5+.6*sin(u*TAU+own.ph),tips:3+sin(u*TAU*2+own.ph)});
  const y={...x,flat:.5,k:{...x.k,spread:1.04}},a=u*PI+own.ph;circles(y,0,{tone:5,hot:b=>abs(cos(b-a))>.985?2:0});running(y,a);
};

/** id → {name,from,note,begins,draw(x)}. `from` are the finished effects that have it in them: the lists can be searched by their names. */
export const GLYPH_MATERIALS=[
  {id:'glyph.rune',name:'룬 글자',tint:'violet',from:['arcane/magic-circle-cast','arcane/rune-circle','shadow/hex-sigil','spawn/summon-rise'],
    note:'획으로 쓴 마법 글자들이 원을 따라 놓입니다. 새긴 룬과 인장은 바닥 위에 서고, 저주 부호와 낙인은 원에 누워 있습니다.',begins:'glyph.draw',draw:sample},
  {id:'glyph.star',name:'별꼴 문양',tint:'violet',from:['arcane/magic-circle-cast','arcane/rune-circle','shadow/hex-sigil'],
    note:'원 안에 곧은 획으로 긋는 별입니다. 삼각형 둘을 겹친 육각별(육망성), 사각형, 한 번에 이어 그은 칠각별이 있습니다.',begins:'glyph.draw',draw:sample},
  {id:'glyph.ring',name:'문양 고리',tint:'violet',from:['arcane/magic-circle-cast','spawn/summon-rise','moves/lightning-call','holy/holy-pillar'],
    note:'문양을 두르는 가는 고리입니다. 앞에서 양쪽으로 갈라져 그려지고, 빛 두 개가 마주 보며 돕니다. 바닥을 치고 퍼지는 고리는 「고리」에 있습니다.',begins:'glyph.draw',draw:sample}
].map(m=>({group:'glyph',users:[],glyph:true,hangs:true,...m}));
export const GLYPH_FORMS={
  'glyph.rune':{name:'글자 모양',values:{cut:'새긴 룬',seal:'인장',sign:'저주 부호',brand:'낙인'}},
  'glyph.star':{name:'별 모양',values:{six:'육각별',square:'사각 문양',seven:'칠각별'}},
  'glyph.ring':{name:'고리 모양',values:{double:'겹고리',ticks:'눈금 고리',broken:'끊어진 고리'}}
};
export const GLYPH_KNOBS={
  tilt:{name:'세우기',min:0,max:1,step:.05,value:0,hint:'0이면 바닥에 눕고, 1이면 정면을 보는 원이 됩니다. 허공에 뜨는 문양에는 1을 씁니다'},
  edge:{name:'어두운 테',min:0,max:1,step:.1,value:0,always:true,hint:'밝은 배경이나 겹친 빛 위에서 모양이 보이게 두르는 어두운 선'}
};
const ALL=['glyph.rune','glyph.star','glyph.ring'],BASE={at:'floor',W:480,H:480,X:240,Y:246};
const motion=({knobs,...m})=>({...BASE,...m,materials:ALL,knobs,own:{'glyph.rune':{knobs:['size','spread','amount',...knobs.slice(2)]}}});
export const GLYPH_MOTIONS=[
  motion({id:'glyph.draw',name:'그려졌다 사라짐',note:'글자는 한 자씩, 별은 한 획씩, 고리는 앞에서 양쪽으로 그려집니다. 머물다가 같은 차례로 사라집니다.',knobs:['size','spread','life','tilt'],shows:24,frames:life=>ceil(IN+STAY*life+OUT),draw:drawing}),
  motion({id:'glyph.turn',name:'천천히 돎',note:'제자리에서 천천히 돕니다. 별은 반대로 돌고, 빛 두 개가 앞질러 갑니다. 4초마다 이음새 없이 되풀이됩니다.',knobs:['size','spread','tilt'],round:true,frames:()=>ONCE,draw:turning}),
  motion({id:'glyph.flare',name:'발동하며 번쩍임',note:'첫 장에서 가장 밝고 굵습니다. 조금 커지면서 식고 사라집니다. 발동이나 타격 순간에 맞춥니다.',knobs:['size','spread','life','tilt'],shows:2,frames:life=>ceil(FLARE*life),draw:flaring})
].map(m=>({glyph:true,...m}));

/** One picture of a movement or of a sample. `material` is one of GLYPH_MATERIALS; an unknown `tint` is the colour the material starts with. */
export function glyphPicture({W,H,X,Y,draw,frame},material,{seed=1,tint,size=1,spread=1,amount=1,life=1,form,tilt=0,edge=0}={}){
  const {T,lamp,ink}=GLYPHS[tint]??GLYPHS[GLYPH_MATERIALS.find(m=>m.id===material).tint],plane=sheet(W,H,lamp);
  if(frame!==null)draw({...plane,t:frame,seed,material,T,ink,form:form??Object.keys(GLYPH_FORMS[material].values)[0],flat:.3+.7*tilt,X,F:Y,k:{size,spread,amount,life}});
  if(edge>0)plane.outline(T[0],edge);
  plane.develop();
  return {back:plane.back,front:plane.front};
}
