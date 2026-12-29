// The stars of a firework: each is thrown out, stopped by the air and drawn down by its weight, and hangs a tail behind it that cools. The round firework and the palm each had this inside
// themselves, with the same sums and other numbers.
// As with the other files here the sum is written once. An effect keeps where it breaks, how many stars there are and how fast they go, their colours and their moments, and gives them from
// outside; recompose-layers.mjs puts the piece back and compares every cell.
//
//   flown      one step of the way of a star: held back, then falling    firework burst, firework rocket
//   remember   the way behind it, no older than its tail is long         those
//   droop      the tail along that way, in steps that cool: one cell     those: the thin one of the burst, the thick one of the palm
//              wide, or with rows beside it that end sooner
//
// The streak of the lights (lights.js) is a straight line between two places, and the spark of a blow (blow.js) is as long as it was quick. Neither hangs in the air behind the thing that left it.
//
// What stays with each firework: the shell that climbs, the flash it breaks with, its haze, and how its glitter is dealt.
import {clamp,dice,keep,mix} from '../remake-1/relief-forge.js';
import {hue} from './blade.js';
import {sheet,solid} from './lights.js';

const {sin,cos,floor,ceil,round,min,max,abs,sqrt,exp,PI}=Math,TAU=PI*2,FPS=30;

/** One step of `dt` seconds of a star s {x,y,vx,vy}: the air takes `drag` of its speed, and `fall` draws it down. */
export const flown=(s,dt,drag,fall)=>{s.vx-=s.vx*drag*dt;s.vy-=s.vy*drag*dt-fall*dt;s.x+=s.vx*dt;s.y+=s.vy*dt;};
/** The way of a star as x, y and moment, one after the other. What is older than `span` seconds is left out. */
export const remember=(way,x,y,t,span)=>{way.push(x,y,t);while(way.length>3&&t-way[2]>span)way.splice(0,3);};
/** What hangs behind a star at the moment t. `way` is as above; it is there for `span` seconds, begins `full` dense and thins out by the power `pow`. line(x0,y0,x1,y1,step,density,age,row)
 *  lays a piece of it that is `age` seconds old. rows: {x,y} beside the way, there `until` this part of its age and `dense` as the first one, and `steps` [until,step] from hot to cold. */
export const droop=(line,way,t,{span,pow,full,rows})=>{
  for(let j=way.length/3-1;j>0;j--){
    const age=t-way[j*3+2],u=age/span;if(u>=1)break;const a=(1-u)**pow*full;
    rows.forEach(({x=0,y=0,until=1,dense=1,steps},row)=>{if(u<until)line(way[j*3]+x,way[j*3+1]+y,way[j*3-3]+x,way[j*3-2]+y,steps.find(([to])=>u<to)[1],a*dense,age,row);});
  }
};
/** The two tails, as the two fireworks have them. */
export const TAILS={
  thin:{pow:.8,rows:[{steps:[[.3,5],[.6,4],[1,3]]}]},
  thick:{pow:.6,rows:[{steps:[[.08,6],[.25,5],[.5,4],[.75,3],[1,2]]},{x:1,until:.7,dense:.85,steps:[[.25,5],[.5,3],[1,2]]},{y:1,until:.35,dense:.6,steps:[[1,3]]}]}
};

// ---- colours: seven tones, dark to white. Gold is that of the palm, pink that of the round one
export const FIREWORKS={
  gold:hue('금빛','#2a1406 #6a3a0c #b8701a #f0a830 #ffd860 #fff2b0 #ffffff',[74,48,10]),
  pink:hue('분홍빛','#3d0a33 #701560 #b0228f #f53cd1 #ff86e6 #ffd2f6 #ffffff',[86,18,66]),
  red:hue('붉은빛','#33060e #6e0f1a #b02020 #f2462a #ff8a5a #ffd0ac #ffffff',[88,28,12]),
  mint:hue('민트빛','#061e1b #0c4a40 #158066 #2ccf9c #84f0c8 #d2fff0 #ffffff',[16,80,60]),
  blue:hue('푸른빛','#0b1030 #17357a #2068c0 #34a8f0 #86dcff #d6f6ff #ffffff',[16,58,96]),
  violet:hue('보랏빛','#140a26 #38186e #6428b8 #9a4cf4 #c894ff #ecd8ff #ffffff',[52,18,92])
};

// ---- where a star is, so many seconds after the break, on the way that the steps above come to. far: how many cells it would go without its weight; `drop` cells a second is how fast it falls in the end
const place=(s,drag,drop,w,g)=>{const e=(1-exp(-drag*g))/drag;return [s.c*s.far*e*drag*w,(s.s*s.far*e*drag+drop*(g-e))*w];};
const KINDS={
  'firework.shell':{drag:2.6,drop:48,span:.34,tail:'thin',worn:[1.3,.6],long:1.9,wide:.6},
  'firework.palm':{drag:1.35,drop:80,span:1.15,tail:'thick',worn:[1.25,.45],long:2.15,wide:.6},
  loop:{drag:2,drop:30,span:.6,tail:'thick',worn:[1.25,.45],long:1.5,wide:.4}
};
// glitter that a star lets go on its way, and the two or three small lights it goes out with
const shed=(q,s,n)=>({...s,seed:q()*100,glitter:Array.from({length:n},(_,i)=>({at:(i+.3+q()*.6)/n*.86+.08,x:q.in(-7,7),y:q.in(4,16),life:q.in(.35,.8),big:q()<.15,beat:q()*TAU})),pops:Array.from({length:s.big?3:2},()=>({x:q.in(-6,6),y:q.in(-6,6),at:q.in(0,.18),life:q.in(.07,.13)}))});
// thrown over a ball that is seen from its side: what flies towards us or away seems to go slowly. The last of them are the inner shell
const shell=keep(seed=>{const q=dice(seed,2411);return Array.from({length:80},(_,i)=>{const inner=i%4===3,z=q.in(-1,1),a=q.in(0,TAU),r=sqrt(1-z*z)*(inner?.52:1);return shed(q,{c:cos(a)*r,s:sin(a)*r,far:128*q.in(.93,1.05),life:i===1?1.9:inner?q.in(1,1.4):q.in(1.35,1.9),big:q()<.2},7);});});
const palm=keep(seed=>{const q=dice(seed,2417);return Array.from({length:9},(_,i)=>{const a=-PI/2+(i-4)/4*1.4+q.in(-.1,.1);return shed(q,{c:cos(a),s:sin(a),far:q.in(140,164)*(1-.12*abs(i-4)/4),life:i===2?2.15:q.in(1.8,2.15),big:true},44);});});
const small=keep(seed=>{const q=dice(seed,2423);return [0,1].map(n=>Array.from({length:7},(_,i)=>{const a=-PI/2+(i-3)/3*1.5+q.in(-.12,.12)+n*.12;return shed(q,{c:cos(a),s:sin(a),far:q.in(42,56)*(1-.1*abs(i-3)/3),life:q.in(1.1,1.5),big:i%2===0},5);}));});

// The tails as a layer has them. Its cells are half as large as those of the two effects, so the thick one has more rows, a line that is made thicker one more, and one that is made thinner fewer
const SIDE=[{x:1,until:.55,dense:.8,steps:[[.3,4],[1,3]]}],OWN={thin:TAILS.thin.rows,thick:[TAILS.thick.rows[0],{x:1,until:.9,dense:.9,steps:[[.12,6],[.3,5],[.55,4],[1,2]]},{y:1,until:.62,dense:.85,steps:[[.2,5],[.4,4],[1,3]]},{x:1,y:1,until:.3,dense:.8,steps:[[.12,4],[1,3]]}]};
const LEAN={thin:[{dense:.6,steps:[[.3,5],[.6,4],[1,3]]}],thick:OWN.thick.slice(0,2)},WIDER={thin:[...OWN.thin,...SIDE],thick:[...OWN.thick,{x:-1,until:.5,dense:.8,steps:[[.2,4],[1,3]]},{y:-1,until:.3,dense:.8,steps:[[1,3]]}]};
// The picture of a list of stars `t` frames after they were thrown.
const thrown=(x,list,kind,t)=>{
  const {X,F,ink,front,k:{size,life,tail}}=x,{drag,drop,span:usual,tail:own,worn:[full,off],wide}=KINDS[kind],w=x.spread,sec=(t+.9)/FPS,heavy=size>1.4,lean=size<.75;
  const form=TAILS[x.form]?x.form:own,shape=TAILS[form],thin=form==='thin',span=(form===own?usual:thin?.45:1)*tail,tone=v=>ink.T[clamp(round(v),0,6)];
  const cell=(X,Y,c,a=1)=>x.put(front,X,Y,c,a);
  const rows=(heavy?WIDER:lean?LEAN:OWN)[form];
  list.forEach((s,n)=>{
    if(!x.keep(n))return;const all=s.life*life,k=sec/all,at=g=>{const [a,b]=place(s,drag,drop,w,g);return [X+a,F+b];};
    for(const g of s.glitter){
      const since=sec-g.at*all,u=since/min(g.life,all*(1-g.at)+.2);if(since<0||u>=1)continue;if(sin(g.beat+t*1.7)<u*1.4-.6)continue;
      const [a,b]=at(g.at*all),X=a+g.x*since,Y=b+g.y*since;cell(X,Y,tone(u<.3?6:u<.65?5:4),1-u*.5);if((g.big&&!lean||heavy)&&u<.6)for(const [i,j] of [[1,0],[-1,0],[0,1],[0,-1]])cell(X+i,Y+j,tone(4),.8);
    }
    if(sec<all){
      const way=[],from=max(0,ceil((sec-span)*FPS*2)),to=floor(sec*FPS*2);for(let i=from;i<=to;i++){const g=i/FPS/2;way.push(...at(g),g);}
      way.push(...at(sec),sec);
      // the pieces of a row meet in one cell, which is laid once. Where it has thinned out it is dotted, so that it does not end as a veil
      const last=[];
      droop((x0,y0,x1,y1,step,a,_,row)=>{
        const m=max(1,ceil(max(abs(x1-x0),abs(y1-y0)))),c=tone(step);
        for(let i=0;i<=m;i++){const X=floor(mix(x0,x1,i/m)),Y=floor(mix(y0,y1,i/m)),o=X+Y*4096;if(o===last[row])continue;last[row]=o;if(a<.62&&(X+Y)&1)continue;cell(X,Y,c,max(a,.5));}
      },way,sec,{span,pow:shape.pow,full:full-k*off,rows});
      const [px,py]=at(sec),lit=min(1,sec/.2)*(1-k*.6);x.shine(px,py,(s.big?17:12)*(.6+.4*size),(thin?.42:.55)*lit);
      // late on the head flickers before it goes out
      if(k>.74&&sin(t*2+s.seed)<-.2)return;
      const head=tone(k<.55?6:5),r=lean?0:(s.big&&k<wide&&sec>.05?1:0)+(heavy?1:0);
      if(thin){cell(px,py,head);if(r)for(const [i,j] of [[1,0],[-1,0],[0,1],[0,-1]])cell(px+i,py+j,r>1&&k<wide?head:tone(5));}
      else{for(const [i,j] of [[0,0],[1,0],[0,1],[1,1]])cell(px+i,py+j,head);if(r)for(const [i,j] of [[-1,0],[-1,1],[2,0],[2,1],[0,-1],[1,-1],[0,2],[1,2]])cell(px+i,py+j,tone(5));}
      return;
    }
    const [a,b]=at(all);
    for(const p of s.pops){const u=(sec-all-p.at)/p.life;if(u>0&&u<1){const n=max(1,round(3*sin(PI*u)*min(1.6,size)));solid((_,X,Y,c)=>cell(X,Y,c),0,a+p.x,b+p.y,n,{tip:tone(3),mid:tone(5),near:tone(5),heart:tone(6),corner:tone(4)});x.shine(a+p.x,b+p.y,11,.5*sin(PI*u));}}
  });
};
/** Thrown to all sides at once, on the skin of a ball that opens quickly, stops and hangs down. */
export const breaking=x=>thrown(x,shell(x.seed),'firework.shell',x.t);
/** Nine heavy ones thrown up and out, that bend over like the leaves of a palm. */
export const bending=x=>thrown(x,palm(x.seed),'firework.palm',x.t);
// the sample: two small ones in a round, each gone before it comes again
const twice=x=>small(x.seed).forEach((list,n)=>thrown(x,list,'loop',(x.t+n*30)%60));

/** id → {name,from,note,begins,draw(x)}. `from` are the finished effects that have it in them: the lists can be searched by their names. */
export const FIREWORK_MATERIALS=[
  {id:'firework.comet',name:'늘어지는 불꽃',tint:'gold',from:['explosions/firework-burst','explosions/firework-rocket'],
    note:'폭죽이 터질 때 날아가는 불꽃입니다. 공기에 막혀 멈춘 뒤 아래로 처지고, 지나온 길에 식어 가는 꼬리와 반짝이는 가루를 남깁니다.',begins:'firework.palm',draw:twice}
].map(m=>({group:'firework',users:[],firework:true,hangs:true,...m}));
export const FIREWORK_FORMS={'firework.comet':{name:'꼬리 모양',values:{auto:'움직임에 맞춤',thin:'가는 줄기',thick:'굵은 줄기'}}};
export const FIREWORK_KNOBS={
  tail:{name:'꼬리 길이',min:.5,max:3,step:.1,value:1,hint:'불꽃이 지나온 길을 얼마나 오래 남기는지'},
  edge:{name:'어두운 테',min:0,max:1,step:.1,value:0,always:true,hint:'밝은 배경이나 겹친 빛 위에서 모양이 보이게 두르는 어두운 선'}
};
const lasts=long=>life=>ceil((long*life+.31)*FPS);
export const FIREWORK_MOTIONS=[
  {id:'firework.shell',name:'둥글게 터져 늘어짐',note:'한 점에서 공 모양으로 터집니다. 빠르게 벌어졌다가 멈추고, 가는 줄기가 아래로 처지며 잔별로 꺼집니다.',shows:16,frames:lasts(1.9),draw:breaking},
  {id:'firework.palm',name:'야자수처럼 휘어 처짐',note:'아홉 줄기가 위와 옆으로 뻗었다가 무게에 휘어 천천히 떨어집니다. 굵은 꼬리가 오래 남습니다.',shows:24,frames:lasts(2.15),draw:bending}
].map(m=>({at:'middle',X:512,Y:512,W:1024,H:1024,firework:true,materials:['firework.comet'],knobs:['size','spread','amount','life','tail'],...m}));

/** How far a layer reaches from the place it hangs by, in cells, whatever its seed is: [left, top, right, bottom]. The Studio takes the size of its picture from it. */
export function fireworkReach(material,motion,{size=1,spread=1,life=1}={}){
  const loop=motion==='loop',{drag,drop,long}=KINDS[motion]??KINDS['firework.palm'],w=loop?1:spread,all=long*(loop?1:life),far=loop?56:motion==='firework.shell'?134.4:164,pad=5+2*ceil(size),shine=ceil(max(17,17*(.6+.4*size)));
  // up: the highest a star comes that is thrown straight up; down: where one is in the end that was thrown down, or for the palm one that was thrown to its side
  let up=0,down=0;for(let i=0;i<=40;i++){const g=all*i/40,e=(1-exp(-drag*g))/drag;up=min(up,drop*(g-e)-far*e*drag);down=max(down,drop*(g-e)+(motion==='firework.shell'?far*e*drag:0));}
  // beside it: the shine round a head or round one of the small lights it goes out with, and below it what glitters and sinks
  const side=far*w+max(shine,pad+6);return [-side,up*w-shine,side,down*w+max(shine,pad+14)];
}

// ---- one picture, on a board just large enough for its settings
const PAD=16,even=v=>2*ceil(v/2);
/** One picture of a movement or of a sample, and the cell (X,Y) of it that lies on the place it hangs by. `material` is one of FIREWORK_MATERIALS; an unknown `tint` is the colour it starts with. */
export function fireworkPicture({motion,draw,frame},material,{seed=1,tint,size=1,spread=1,amount=1,life=1,form,tail=1,edge=0}={}){
  if(motion==='loop'){spread=1;life=1;tail=1;}
  const ink=FIREWORKS[tint]??FIREWORKS[FIREWORK_MATERIALS.find(m=>m.id===material).tint],[l,t,r,b]=fireworkReach(material,motion,{size,spread,life}),X=even(-l)+PAD,Y=even(-t)+PAD,W=X+even(r)+PAD,H=Y+even(b)+PAD,on=sheet(W,H,ink.lamp);
  if(frame!==null)draw({...on,t:frame,seed,material,ink,form,W,H,X,F:Y,spread,k:{size,spread,amount,life,tail},keep:amount>=1?()=>true:i=>(i*.6180339887+.37)%1<amount});
  if(edge>0)on.outline(ink.T[0],edge);
  on.develop();
  return {back:on.back,front:on.front,X,Y};
}
