// What flies off a blow, and what it leaves round the place it hits: thin sparks that are quick at first, held back by the air and bent on their way, and warmth. The confirmed drawings of
// the hit spark, the ricochet, the bullet on a wall and the critical hit each had them inside themselves.
// As with the other files here the sum is written once. An effect keeps the place that is hit, the way in and the way out, how heavy a thing is, how long it lasts, its colours and its
// moments, and gives them from outside; recompose.mjs puts the piece back and compares every cell.
//
//   braked     how far a thing has come that the air holds back           hit spark, ricochet, bullet impact, critical hit
//   spark      one is drawn from where it was a moment ago to where it    those
//              is, along its own way: it bends where that bends, skips
//              where that skips, and has a dark line under it
//   warmth     the shine a blow throws on what is round it, painted      hit spark, ricochet, bullet impact
//              over it and not added to it: a pale ground turns orange,
//              where light alone would leave it white
//
// The spark that is flung off a blade (blade.js) goes straight on and is as long as it is quick. The one of the assembly kit is a straight line between two places. Neither can bend.
//
// What makes a blow that of one effect stays there: the core of the flash, the twig in which steel burns up, the gouge of the round, the pock mark in the wall, the star that is torn in
// three, and the embers that hang in the air.
import {dice,keep,mix,smooth} from '../remake-1/relief-forge.js';
import {BLADES,hue} from './blade.js';
import {mote,sheet} from './lights.js';

const {sin,cos,floor,ceil,round,min,max,abs,hypot,exp,PI}=Math;

/** How far one has come, so many frames after it left: quick at first, and never farther than `far`. */
export const braked=(far,hold,age)=>far*(1-exp(-hold*max(0,age)));
/** A spark, one cell wide. at(u) is its place from where it was a moment ago, 0, to where it is, 1, and `steps` how closely that way is walked; every cell on it is met once. put(x,y,colour,density)
 *  puts a cell and tone(v) is the colour of a heat: `hot` in front, less by `fall` at the end, and the higher `bow` is the longer it stays hot.
 *  dark(v): the line under it, `deep` dense and `low` cells down. more(x,y,v,u): what else lies there, under the spark and over that line. thin(v): its density. passed(y,u): not there, and the
 *  way goes on; unseen(u): there, but spent. */
export const spark=(put,at,steps,{hot,fall=4.6,bow=1,tone,dark,deep=.5,low=1,more,thin,passed,unseen})=>{
  let px=NaN,py=NaN;
  for(let i=0;i<=steps;i++){
    const u=i/steps,[x,y]=at(u),X=floor(x),Y=floor(y);if(X===px&&Y===py||passed?.(y,u))continue;px=X;py=Y;if(unseen?.(u))continue;
    const v=hot-fall*(1-u)**bow;put(X,Y+low,dark(v),deep);more?.(X,Y,v,u);put(X,Y,tone(v),thin?.(v)??1);
  }
};

/** The warmth round (x,y): it reaches rx along its way and ry to both sides, that way is `turn`ed, and it is gone at the rim without an edge. lay(i,j,q) gets every cell of it that lies in
 *  `box` [left, top, right, bottom], and how strong it is there: 1 in the middle, 0 at the rim. */
export const warmth=(lay,x,y,rx,ry,[l,t,r,b],turn=0)=>{
  const c=cos(turn),s=sin(turn),w=turn?hypot(rx*c,ry*s):rx,h=turn?hypot(rx*s,ry*c):ry;
  for(let j=max(t,floor(y-h));j<=min(b,y+h);j++)for(let i=max(l,floor(x-w));i<=min(r,x+w);i++){
    const u=i+.5-x,v=j+.5-y,d=hypot((u*c+v*s)/rx,(v*c-u*s)/ry);if(d<1)lay(i,j,(1-d*d)**2);
  }
};

// ---- colours: from the dark side to white, and the light they give. The ember is that of the hit spark, the ricochet and the wall, crimson of the critical hit, gold of two blades that
// meet, and blue and violet are those of the cuts.
export const BLOWS={
  ember:hue('불티빛','#2c0d10 #4a1712 #8a1d18 #c9281f #e23c1d #f2561d #ff8a2a #ffb545 #ffe26b #fff3a6 #ffffff',[84,32,4]),
  crimson:hue('진홍빛','#2a0510 #5c0a1c #8a0f24 #b81a2c #e0302c #f2562a #ff7a2a #ffa032 #ffc23d #ffdd6e #fff09a #fffbe0 #ffffff',[92,38,6]),
  gold:hue('금빛','#2a1a08 #4a2f0c #6a4410 #8d5f15 #b07a1a #cc9524 #e8b030 #f5c848 #ffe066 #ffeb94 #fff6c4 #fffbe4 #ffffff',[74,48,8]),
  blue:BLADES.blue,violet:BLADES.violet
};

// ---- the sparks of a blow, dealt as in the drawing each movement is from. `a` counts from the way of the blow. One of each list lasts as long as any can, so that no movement ends in bare pictures.
const lasting=(list,i,t0,life)=>{Object.assign(list[i],{t0,life});return list;};
const FAN=off=>mix(136,66,min(1,abs(off)/.62)),SPLAY=off=>mix(172,74,min(1,abs(off)));
const aheads=keep(seed=>{
  const q=dice(seed,2203);
  // six run far ahead close to the blow, the rest open round it, the wider the shorter, and two are kicked back
  return lasting(Array.from({length:24},(_,i)=>{
    const lead=i<6,back=i>21,off=lead?(i-2.5)*.062+q.in(-.03,.03):(i%2?1:-1)*(.12+.5*((i-6)/15)**1.2)*q.in(.8,1.15)-.06;
    return {a:back?PI+q.in(-.5,.5):off,far:back?q.in(26,40):lead?q.in(112,152):FAN(off)*q.in(.66,1.08),hold:lead?q.in(.17,.24):q.in(.2,.31),from:q.in(4,12),
      t0:lead?q.in(0,.5):q.in(.2,1.6),life:back?q.in(4,6):lead?q.in(9.5,13.8):q.in(5.5,12.5),sag:q.in(.02,.05),fat:lead?i%2===0:q()<.15};
  }),1,.5,13.8);
});
const backs=keep(seed=>{const q=dice(seed,2207);return lasting(Array.from({length:13},(_,i)=>({a:PI-.08+(q()+q()-1)*.95,far:q.in(48,128),hold:q.in(.26,.4),from:q.in(4,12),t0:q.in(-.2,.9),life:q.in(3.5,8.5),sag:.05,fat:i%4===0})),2,.9,8.5);});
// thirteen skim the floor in one or two flat skips, seven go up at a slant
const skims=keep(seed=>{const q=dice(seed,2213);return lasting(Array.from({length:20},(_,i)=>{const flat=i<13;return {flat,a:flat?0:-.21+q.in(-.34,.1),far:flat?q.in(70,214):q.in(70,170),hold:q.in(.2,.32),x:q.in(4,22),
  t0:q.in(0,.8),life:flat?q.in(6,13):q.in(4.5,9),hop:q.in(6,17),skip:q.in(42,86),sag:.05,fat:i%4===0};}),3,.8,13);});
// very fast and soon stopped; what is left of them hangs there and drifts up
const strewn=keep(seed=>{const q=dice(seed,2221);return lasting(Array.from({length:34},(_,i)=>{const back=i%5===4,off=back?q.in(-.65,.65):(q()+q()-1)*1.15-.06;
  return {a:(back?PI:0)+off,far:back?q.in(40,84):SPLAY(off)*q.in(.6,1.08),hold:q.in(.3,.44),from:q.in(8,20),t0:q.in(.4,2),life:q()<.55?q.in(11,21):q.in(5,9),rise:q.in(.35,1),sway:q()*6.28,fat:i%5===0};}),6,2,21);});

// One spark on its way at(age). A larger one has more rows and is brightest in its upper one. `steps` is how many tones the drawing counts.
const fling=(x,s,age,at,{back=1.5,cool,pow,hot,fall,bow,steps=10,floor:low=Infinity,unseen,shorter})=>{
  const {ink,k:{size,life,tail}}=x,k=age/(s.life*life);if(age<=0||k>=1)return;
  const rows=max(1,round(size+(s.fat?.5:0))),long=min(age,back*tail*(1-(shorter?.35*smooth(.7,1,k):0))),way=u=>at(age-long*(1-u)),tone=v=>ink.tone(v,steps);
  // close enough for where it was quickest, so that its line has no gaps
  let n=0;for(let i=0,p=way(0);i<12;i++){const q=way((i+1)/12);n=max(n,abs(q[0]-p[0]),abs(q[1]-p[1]));p=q;}
  spark((X,Y,c,a)=>x.put(x.front,X,Y,c,a),way,ceil(n*14)+1,{hot:hot-cool*k**pow,fall,bow,tone,dark:v=>tone(v>7?3:1),deep:k>.75?.3:.5,low:rows,
    more:(X,Y,v,u)=>{for(let j=rows-1;j>0;j--)if(u>.3*j&&k<(j>1?.5:.8))x.put(x.front,X,Y+j,tone(max(1,v-2.2*j)));},thin:v=>v<3?.8:1,passed:y=>y>low-rows,unseen:unseen&&(u=>unseen(k,u))});
};
const straight=(x,s,o)=>g=>{const d=(s.from+braked(s.far,s.hold,g))*x.spread;return [x.X+cos(s.a+x.turn)*d,x.F+sin(s.a+x.turn)*d+s.sag*max(0,g)**2];};

/** On from the place that is hit, the way the blow goes. */
export const ahead=(x,list=aheads(x.seed))=>list.forEach((s,i)=>{if(x.keep(i))fling(x,s,x.t+.6-s.t0,straight(x,s),{back:1.6,hot:10.4,cool:6.6,pow:1.25,fall:4.4,bow:1.2,unseen:(k,u)=>k>.85&&u<.4,shorter:true});});
/** Thrown back off a thing that does not give way. They are few, thin and the first to go. */
export const rebound=(x,list=backs(x.seed))=>list.forEach((s,i)=>{if(x.keep(i))fling(x,s,x.t+.6-s.t0,straight(x,s),{back:1.4,hot:10.8,cool:6.6,pow:1.2});});
/** Low along the floor in flat skips, each half as high as the one before, and a few that go up at a slant. The floor leaves two ways: `turn` tells the right from the left. */
export const skim=(x,list=skims(x.seed))=>{
  const side=cos(x.turn)<-1e-9?-1:1,w=x.spread,lift=max(1,round(x.k.size+.5))-1;
  list.forEach((s,i)=>{if(!x.keep(i))return;fling(x,s,x.t+.9-s.t0,g=>{
    const d=braked(s.far,s.hold,g)*w;if(!s.flat)return [x.X+side*(s.x*w+cos(s.a)*d),x.F-2-lift+sin(s.a)*d+s.sag*max(0,g)**2];
    return [x.X+side*(s.x*w+d),x.F-3-lift-s.hop*w*abs(sin(d/(s.skip*w)*PI))*.5**floor(d/(s.skip*w))];
  },{hot:10.6,cool:6.8,pow:1.2,floor:x.F,unseen:(k,u)=>k>.8&&u<.4});});
};
/** To the front and to the back at once. The air stops them, and what is left hangs there as an ember that drifts up and flickers before it goes out. */
export const scatter=(x,list=strewn(x.seed))=>list.forEach((s,i)=>{
  if(!x.keep(i))return;const {t,ink,k:{size,life}}=x,age=t+1-s.t0,k=age/(s.life*life);if(age<=0||k>=1)return;
  const at=g=>{const d=(s.from+braked(s.far,s.hold,g))*x.spread,late=max(0,g-5);return [x.X+cos(s.a+x.turn)*d+sin(s.sway+late*.45)*late*.22,x.F+sin(s.a+x.turn)*d-s.rise*late*.62];},[X,Y]=at(age),[P,Q]=at(age-1.35);
  if(hypot(X-P,Y-Q)>2.4)return fling(x,s,age,at,{back:1.35,hot:12.4,cool:7.6,pow:.8,fall:5,steps:12});
  if(k>=.9&&(t+floor(s.sway*9))%2)return;
  const heat=12.4-7.6*k**.8,blink=sin(s.sway*7+t*1.9)>.2?1.4:0,side=cos(s.a+x.turn)<0?1:-1,big=size>1.4;
  mote(x.put,x.front,X,Y,k,{mote:v=>ink.tone(v,12)},1,{cells:[[0,big?2:1,2,0,.55],...big?[[0,1,heat-1.6,0,1],[side,1,heat-3.4,0,1,.6]]:[],[0,0,heat+blink,0,1],[side,0,heat-2.4,0,1,.6]]});
});

// ---- warmth. How strong it is in the pictures after a blow, as those drawings have it, and what is left of it: how far it reaches along its way and to the sides, in the air, on a floor, on a wall
const FLARE=[.46,.34,.21,.12,.06,.03],LYING={air:{flare:[66,46],rest:[34,24]},floor:{flare:[84,20],rest:[46,12]},wall:{flare:[34,58],rest:[22,28]}};
const placed=x=>LYING[x.form]??LYING.air;
// Where there is hardly any of it, every second cell has twice as much: so it ends in dots and has no rim.
const glowing=(x,cx,cy,[rx,ry],k)=>{
  const {ink,front,W,H,spread}=x;if(k<.02)return;
  warmth((i,j,q)=>{const v=q*k;x.lit(i,j,v);if(v>.07)x.put(front,i,j,ink.T[6],v);else if((i+j)&1&&v>.012)x.put(front,i,j,ink.T[6],max(.032,v*1.6));},cx,cy,rx*spread,ry*spread,[2,2,W-3,H-3],x.turn);
};
/** There at once, it goes on with the blow and opens while it fades: six pictures. */
export const flare=x=>{
  const t=x.t/x.k.life,i=floor(t),k=mix(FLARE[i]??0,FLARE[i+1]??0,t-i),[rx,ry]=placed(x).flare,on=(x.form==='wall'||x.motion==='loop'?0:8+t*7)*x.spread;
  glowing(x,x.X+cos(x.turn)*on,x.F+sin(x.turn)*on,[rx*(1+t*.06),ry*(1-t*.03)],k);
};
/** What stays where it was hit, and cools slowly. */
export const linger=x=>{const k=1-x.t/(25*x.k.life);if(k>0)glowing(x,x.X,x.F,placed(x).rest,.34*k**1.7);};
// the sample: three blows in a round. Each flares up, and what is left of it goes on under the next
const beaten=x=>{const small={...x,spread:.62*x.k.size};for(let i=0;i<3;i++){const t=(x.t+i*20)%60;linger({...small,t:t*.62});if(t<6)flare({...small,t});}};

// a sample has three blows in a round, no two of them alike
const again=x=>ahead({...x,t:x.t%20,seed:x.seed+floor(x.t%60/20)*1009});
/** id → {name,from,note,begins,draw(x)}. `from` are the finished effects that have it in them: the lists can be searched by their names. `fades`: it has no rim, so its card shows it to the last of it. */
export const BLOW_MATERIALS=[
  {id:'blow.spark',name:'타격 불티',tint:'ember',from:['impacts/hit-spark','impacts/ricochet','impacts/bullet-impact','impacts/crit-hit'],
    note:'맞은 자리에서 뻗는 가는 불티입니다. 처음에 가장 빠르고 공기에 막혀 멈추며, 지나온 길을 따라 휘어진 줄기를 남깁니다.',begins:'blow.ahead',draw:again},
  {id:'blow.warmth',name:'번지는 온기',tint:'ember',from:['impacts/hit-spark','impacts/ricochet','impacts/bullet-impact'],
    note:'맞은 자리 둘레를 물들이는 빛입니다. 빛만 더하지 않고 색을 옅게 칠하므로, 밝은 바닥에서도 하얗게 날아가지 않고 주황으로 보입니다.',begins:'blow.flare',fades:true,draw:beaten}
].map(m=>({group:'blow',users:[],blow:true,hangs:true,...m}));
/** Where the warmth lies. */
export const BLOW_FORMS={'blow.warmth':{name:'번지는 곳',values:{air:'허공에 번짐',floor:'바닥에 깔림',wall:'벽에 번짐'}}};
export const BLOW_KNOBS={
  tail:{name:'꼬리 길이',min:.5,max:3,step:.1,value:1,hint:'불티가 지나온 길을 얼마나 길게 남기는지'},
  turn:{name:'방향',min:-180,max:180,step:5,value:0,unit:'°',hint:'타격이 가는 쪽. 0이면 오른쪽입니다. 바닥을 스치는 것은 왼쪽과 오른쪽만 가립니다'},
  edge:{name:'어두운 테',min:0,max:1,step:.1,value:0,always:true,hint:'밝은 배경이나 겹친 빛 위에서 모양이 보이게 두르는 어두운 선'}
};
const KNOBS=['size','spread','amount','life','tail','turn'],WARM=['spread','life','turn'];
export const BLOW_MOTIONS=[
  {id:'blow.ahead',name:'앞으로 뻗어 튐',note:'타격이 가던 쪽으로 뻗습니다. 여섯 줄기가 멀리 앞서고, 두 줄기는 뒤로 되튑니다.',shows:4,frames:life=>ceil(max(13.8*life-.1,12.5*life+1)),draw:ahead},
  {id:'blow.rebound',name:'벽에서 되튐',note:'단단한 면에 막혀 날아온 쪽으로 되돌아 튑니다. 가늘고 적으며 가장 먼저 사라집니다.',shows:3,frames:life=>ceil(8.5*life+.3),draw:rebound},
  {id:'blow.skim',name:'바닥을 스치며 튐',note:'바닥을 낮게 튀며 한쪽으로 미끄러집니다. 튈수록 낮아지고, 몇 줄기는 비스듬히 솟습니다. 방향으로 왼쪽과 오른쪽을 고릅니다.',at:'floor',shows:4,frames:life=>ceil(13*life-.1),draw:skim},
  {id:'blow.scatter',name:'흩어져 잔불로 남음',note:'앞뒤로 빠르게 흩어졌다가 공기에 막혀 멈춥니다. 멈춘 자리에서 깜박이는 잔불로 떠오르다 꺼집니다.',shows:4,frames:life=>ceil(21*life+1),draw:scatter},
  {id:'blow.flare',name:'번쩍 비추고 번짐',note:'맞는 순간 둘레를 한꺼번에 물들이고, 타격이 가던 쪽으로 조금 번지며 여섯 장 만에 옅어집니다.',shows:1,materials:['blow.warmth'],knobs:WARM,frames:life=>ceil(6*life),draw:flare},
  {id:'blow.linger',name:'식으며 남음',note:'맞은 자리에 작게 남아 천천히 식습니다. 그을린 자국이나 불티 아래에 겹칩니다.',shows:2,materials:['blow.warmth'],knobs:WARM,frames:life=>ceil(25*life*.82),draw:linger}
].map(m=>({at:'middle',X:512,Y:512,W:1024,H:1024,blow:true,materials:['blow.spark'],knobs:KNOBS,...m}));

/** How far a layer reaches from the place it hangs by, in cells, whatever its seed is: [left, top, right, bottom]. The Studio takes the size of its picture from it. */
export function blowReach(material,motion,{size=1,spread=1,turn=0,life=1,form}={}){
  if(motion==='loop'){spread=1;turn=0;life=1;}
  if(material==='blow.warmth'){
    const own=placed({form}),loop=motion==='loop',w=loop?.62*size:spread,a=turn*PI/180,[rx,ry]=motion==='blow.linger'?own.rest:[own.flare[0]*1.36,own.flare[1]],on=loop||motion==='blow.linger'||form==='wall'?0:50*w;
    const across=hypot(rx*cos(a),ry*sin(a))*w,down=hypot(rx*sin(a),ry*cos(a))*w,X=cos(a)*on,Y=sin(a)*on;return [min(0,X)-across,min(0,Y)-down,max(0,X)+across,max(0,Y)+down];
  }
  turn*=PI/180;const all=[[0,0,0,0]],rows=max(1,round(size+.5)),add=(x,y,l=1,t=1,r=1,b=1)=>all.push([x-l,y-t,x+r,y+b]),fan=(a,b,far,sag=0)=>{for(let i=0;i<=24;i++){const off=mix(a,b,i/24),d=far(off)*spread;for(const y of [0,sag])add(cos(off+turn)*d,sin(off+turn)*d+y,2,2,2,2+rows);}};
  if(motion==='blow.rebound')fan(PI-1.03,PI+.87,()=>140,.05*(8.5*life)**2);
  else if(motion==='blow.skim'){
    const side=cos(turn)<-1e-9?-1:1,lift=rows-1;
    // what goes up at a slant, and the first and highest skip of what goes low
    for(let i=0;i<=8;i++){const a=mix(-.55,-.11,i/8);add(side*(22+cos(a)*170)*spread,-2-lift+sin(a)*170*spread,2,2,2,2);}
    add(side*236*spread,-3-lift-17*spread,2,2,2,2);add(0,0,2,2,2,2);
  }else if(motion==='blow.scatter'){
    // an ember sways a little and drifts up for as long as it is there
    const late=max(0,21*life-5),drift=late*.22+2,up=late*.62+2;
    for(const [a,b,far] of [[-1.21,1.09,off=>20+SPLAY(off)*1.08],[PI-.65,PI+.65,()=>104]])for(let i=0;i<=24;i++){const off=mix(a,b,i/24),d=far(off)*spread;add(cos(off+turn)*d,sin(off+turn)*d,drift,up,drift,2+rows);}
  }else{const sag=.05*(13.8*life)**2;fan(-.215,.215,()=>164,sag);fan(-.773,.653,off=>12+FAN(off)*1.08,sag);fan(PI-.5,PI+.5,()=>52,.05*(6*life)**2);}
  return [0,1,2,3].map(i=>all.reduce((v,b)=>(i<2?min:max)(v,b[i]),0));
}

// ---- one picture, on a board just large enough for its settings
const PAD=16,even=v=>2*ceil(v/2);
/** One picture of a movement or of a sample, and the cell (X,Y) of it that lies on the place it hangs by. `material` is one of BLOW_MATERIALS; an unknown `tint` is the colour it starts with. */
export function blowPicture({motion,draw,frame},material,{seed=1,tint,size=1,spread=1,amount=1,life=1,tail=1,turn=0,edge=0,form}={}){
  const ink=BLOWS[tint]??BLOWS[BLOW_MATERIALS.find(m=>m.id===material).tint],[l,t,r,b]=blowReach(material,motion,{size,spread,turn,life,form}),X=even(-l)+PAD,Y=even(-t)+PAD,W=X+even(r)+PAD,H=Y+even(b)+PAD,on=sheet(W,H,ink.lamp);
  if(motion==='loop'){spread=1;turn=0;life=1;tail=1;}
  if(frame!==null)draw({...on,t:frame,seed,material,motion,ink,form,W,H,X,F:Y,spread,turn:turn*PI/180,k:{size,spread,amount,life,tail},keep:amount>=1?()=>true:i=>(i*.6180339887+.37)%1<amount});
  if(edge>0)on.outline(ink.T[0],edge);
  on.develop();
  return {back:on.back,front:on.front,X,Y};
}
