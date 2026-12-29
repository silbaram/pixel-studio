// Drops of something thick and dark that jump out of a pool: what the grasping hands and the tendrils each had inside themselves. A drop of water.js is clear, with a spark on it; this one is a
// lump that no light goes through. It is cut into a relief and lit from the upper left, so one shoulder of it shines and the rest is as dark as the pool, and near the pool the glow of that falls on it.
// As with the other files here the sum is written once. An effect keeps when and where its drops jump, how many and how fast, and gives that from outside; recompose.mjs puts the piece back and
// compares every cell.
//
//   hurled   where a drop is that was thrown up: the air holds it back sideways, its weight brings it down     hands, tendrils
//   clot     the drop itself, drawn out to where it was                                                        hands: one stick that is blunt at both ends
//                                                                                                              tendrils: six balls that get smaller
//   spot     what is left where one falls beside the pool: it lies there for half a second and dries           tendrils
//
// What stays with each of the two: the pool, its rings and its glow, the arms and the tendrils, and which of them throws up how much.
import {Relief,clamp,dice,keep} from '../remake-1/relief-forge.js';
import {ramp} from '../remake-2/quiet-ink.js';
import {BOARD} from '../assembly-kit/kit/materials.js';
import {sheet} from './lights.js';
import {LIQUIDS} from './water.js';

const {sin,cos,floor,ceil,min,max,abs,hypot,sqrt,PI}=Math,wrap=(v,m)=>((v%m)+m)%m;

/** Where something is, t pictures after it was thrown from (p.x,p.y) with (p.vx,p.vy) cells a picture, and how fast it falls then: [x, y, down]. `g` is half of what it gains in a picture. */
export const hurled=(p,t,g)=>[p.x+p.vx*t*(1-.012*t),p.y+p.vy*t+g*t*t,p.vy+2*g*t];
/** The two drops. back(vx,vy): how far behind it its end lies; wide(r,s): how thick it is on the way there, but never less than `least`; balls: of how many pieces it is laid, or of one; `rim` is how much
 *  darker the cells are that are turned away. `tone` is what it has on top of its own colour, `g` how heavy it is, and `body` how it takes the light. */
export const SHAPES={
  blunt:{g:.36,back:(vx,vy)=>[vx*.6,clamp(vy,-5,5)*.8],wide:(r,s)=>r+(.5-r)*s,least:.72,rim:.05,tone:.12,body:{base:.13,key:.5,shade:.7,rim:.3,take:.62}},
  tailed:{g:.4,back:(vx,vy)=>{const v=hypot(vx,vy),k=min(7,v*.8)/(v||1);return [vx*k,vy*k];},wide:(r,s)=>r*(1-s*.7),least:.7,balls:6,rim:0,tone:.16,body:{base:.17,key:.44,shade:.75,rim:.3,take:.5}}
};
/** Cuts a drop into the relief `f`. (x,y,z) is its middle on the screen, (dx,dy) the way back to its end, r half its width. */
export const clot=(f,x,y,z,[dx,dy],r,{wide,least,balls,rim},tone,made=1)=>{
  if(balls){
    for(let s=0;s<=1;s+=1/(balls-1)){
      const w=max(least,wide(r,s)),X=x-dx*s,Y=y-dy*s;
      for(let j=max(0,floor(Y-w));j<=min(f.h-1,Y+w);j++)for(let i=max(0,floor(X-w));i<=min(f.w-1,X+w);i++){const a=(i+.5-X)/w,b=(j+.5-Y)/w,d=a*a+b*b;if(d<1)f.put(j*f.w+i,z+sqrt(1-d)*w,a,b,sqrt(1-d)+.08,made,tone);}
    }
    return;
  }
  const X=x-dx,Y=y-dy,ex=X-x,ey=Y-y,l2=ex*ex+ey*ey,most=max(r,.5)+1;
  for(let j=max(0,floor(min(y,Y)-most));j<=min(f.h-1,ceil(max(y,Y)+most));j++)for(let i=max(0,floor(min(x,X)-most));i<=min(f.w-1,ceil(max(x,X)+most));i++){
    const px=i+.5-x,py=j+.5-y,s=l2?clamp((px*ex+py*ey)/l2):0,a=px-ex*s,b=py-ey*s,w=max(least,wide(r,s)),d=(a*a+b*b)/(w*w);if(d>=1)continue;
    const up=sqrt(1-d);f.put(j*f.w+i,z+up*w,a/w,b/w,up+.08,made,tone-(up<.3?rim:0));
  }
};
/** What is left of one that fell at (x,y): `s` is how far it has dried, from 0 to 1. lay(x,y,tone,density), of eight tones. */
export const spot=(lay,x,y,r,s)=>{const w=1+r*1.5*(1-s*.6);for(let i=-ceil(w);i<=w;i++){lay(x+i,y+1,abs(i)<w*.5?0:1,1-s*.7);if(abs(i)<w*.45)lay(x+i,y,i<0?4:2,1-s);}};
/** When one that was thrown up with `vy` from the level of the pool is under it again, by a cell. */
export const sunk=(vy,g)=>(-vy+sqrt(vy*vy+4*g))/(2*g);

// ---- colours: eight tones from the black of its back to the glint on it. Violet is that of the hands; the others are those of the water, for poison or for blood that is as thick
export const TARS={shadow:Object.freeze({name:'그림자 보랏빛',T:ramp('#07040d #0d0718 #150a26 #1f0e3a #34165f #5b2a9c #9d5cec #d9b8ff')}),...LIQUIDS};

// ---- what a layer throws, in cells and in pictures of a thirtieth of a second, as the two effects throw it
const ROUND=BOARD.frames,DRY=15,DROP=72,UP=8.2,SIDE=4.2,LATE=1.6,GAP=1.5,MANY=10,LONG=16;
const broad=q=>q()<.3?2.3:q()<.6?1.6:1;
const leap=(q,at)=>({at,x:q.in(-6,6),y:0,vx:q.in(-SIDE,SIDE),vy:-q.in(3,UP),r:broad(q),z:12+q.in(-20,26)});
const leaping=keep(seed=>{const q=dice(seed,3001);return Array.from({length:18},()=>leap(q,q.in(0,LATE)));});
const welling=keep(seed=>{const q=dice(seed,3011);return Array.from({length:15},(_,i)=>leap(q,(i*7%15+q.in(-.3,.3))/15*ROUND));});
const wrung=keep(seed=>{const q=dice(seed,3019);return Array.from({length:MANY},(_,i)=>({at:i*GAP+q(),x:q.in(-7,7),drift:q.in(-.5,.5),y:q.in(0,4),r:q.in(1.1,1.9),z:40}));});
const turned=(p,a)=>a?{...p,vx:p.vx*cos(a)-p.vy*sin(a),vy:p.vy*cos(a)+p.vx*sin(a)}:p;
// The drops of one picture, cut into one relief that is no larger than they need and lit from the upper left and by the pool at (x,y).
const lit=(x,list,[lx,ly])=>{
  if(!list.length)return;
  const {T}=x.ink,shape=SHAPES[x.form],PAD=15;let l=1e9,t=1e9,r=-1e9,b=-1e9;
  for(const [px,py,[dx,dy],w] of list){l=min(l,px-w,px-dx-w);r=max(r,px+w,px-dx+w);t=min(t,py-w,py-dy-w);b=max(b,py+w,py-dy+w);}
  l=floor(l)-PAD;t=floor(t)-PAD;const W=ceil(r)+PAD-l,H=ceil(b)+PAD-t,f=new Relief(W,H,0,0,.16),cells=new Uint32Array(W*H);
  for(const [px,py,back,w,z,tone] of list)clot(f,px-l,py-t,z,back,w,shape,tone);
  f.paint(cells,[null,{ramp:T,lamp:T.slice(2),...shape.body}],[{x:lx-l,y:ly+6-t,z:44,reach:112*max(1,x.k.spread),power:.78}],[-.6,-.72,.36]);
  for(let o=0;o<cells.length;o++)if(cells[o])x.put(x.front,l+o%W,t+floor(o/W),cells[o]);
};
// How far behind it the end of a drop lies. `come` is how far it has come: one that has just left the pool is no longer than that, or its end would hang out below the pool.
const drawn=(x,vx,vy,come=1e9)=>{const {size,tail}=x.k,b=SHAPES[x.form].back(vx,vy).map(v=>v*size*tail),k=min(1,come/(hypot(...b)||1));return b.map(v=>v*k);};
const dried=(x,px,py,r,t)=>{const s=t/DRY;if(s>=0&&s<1&&x.k.land>0)spot((X,Y,c,k)=>x.put(x.front,X,Y,x.ink.T[c?c+1:0],k),px,py,r*x.k.size*x.k.land,s);};
const flying=(x,list,clock,span)=>{
  const {X,F,k:{size,spread:w}}=x,{g,tone}=SHAPES[x.form],seen=[];
  for(const [i,q] of list.entries()){
    if(!x.keep(i))continue;let t=clock-q.at;if(span)t=wrap(t,span);if(t<=0)continue;
    const p=turned(q,x.turn),land=sunk(p.vy,g);
    if(t<land){const [a,b,v]=hurled(p,t,g);seen.push([X+a*w,F+b*w,drawn(x,p.vx,v,(hypot(p.vx,p.vy)*t+g*t*t)*w),p.r*size,p.z,tone]);}
    else dried(x,X+hurled(p,land,g)[0]*w,F,p.r,t-land);
  }
  lit(x,seen,[X,F]);
};
/** All at once out of one place: the pool breaks open. It is a blow, so its first picture has drops in it already. */
export const leapt=x=>flying(x,leaping(x.seed),x.t+1);
/** One after another out of something that is wrung or that drips, down to a floor. (X,F) is where they come out. */
export const running=x=>{
  const {X,F,k:{size,spread:w}}=x,seen=[],down=F+DROP*w;
  for(const [i,p] of wrung(x.seed).entries()){
    const t=x.t+1-p.at;if(!x.keep(i)||t<=0)continue;const fall=t=>p.y+.3*t+.26*t*t,land=(sqrt(.09+1.04*(DROP-p.y))-.3)/.52;
    if(t<land)seen.push([X+(p.x+p.drift*t)*w,F+fall(t)*w,drawn(x,0,.3+.52*t),p.r*size,p.z,.2]);else dried(x,X+(p.x+p.drift*land)*w,down,p.r,t-land);
  }
  lit(x,seen,[X,down]);
};

/** id → {name,from,note,begins,draw(x)}. `from` are the finished effects that have it in them: the lists can be searched by their names. */
export const TAR_MATERIALS=[
  {id:'tar.drop',name:'그림자 방울',tint:'shadow',from:['shadow/grasping-hands','shadow/shadow-tendrils'],
    note:'빛이 통하지 않는 걸쭉한 방울입니다. 왼쪽 위 모서리만 빛나고 나머지는 어둡습니다. 떨어진 자리에는 납작한 자국이 남아 마릅니다.',begins:'tar.leap',draw:x=>flying(x,welling(x.seed),x.t,ROUND)}
].map(m=>({group:'tar',users:[],tar:true,...m}));
export const TAR_FORMS={'tar.drop':{name:'방울 모양',values:{blunt:'뭉툭한 방울',tailed:'꼬리가 가는 방울'}}};
export const TAR_KNOBS={
  tail:{name:'늘어짐',min:0,max:2,step:.1,value:1,hint:'빠른 방울이 지나온 쪽으로 늘어나는 정도'},
  land:{name:'떨어진 자리',min:0,max:2,step:.1,value:1,hint:'바닥에 닿은 자리에 남아 마르는 자국. 웅덩이 위에 놓을 때는 0으로 두면 남지 않습니다'},
  turn:{name:'방향',min:-90,max:90,step:5,value:0,unit:'°',hint:'방울이 튀어 오르는 쪽. 떨어지는 방향은 바뀌지 않습니다'}
};
export const TAR_MOTIONS=[
  {id:'tar.leap',name:'웅덩이에서 튀어 오름',note:'한 자리에서 크고 작은 방울이 한꺼번에 튀어 올랐다가 저마다 떨어집니다.',shows:9,frames:()=>ceil(LATE+sunk(-UP,.36)+DRY)-1,knobs:['size','spread','amount','tail','land','turn'],draw:leapt},
  {id:'tar.wring',name:'쥔 곳에서 흘러 떨어짐',note:'위에서 방울이 잇달아 흘러 떨어져 바닥에 자국을 남깁니다. 기준점은 방울이 나오는 곳입니다.',at:'middle',shows:17,frames:()=>ceil(MANY*GAP+LONG+DRY)-1,knobs:['size','spread','amount','tail','land'],draw:running}
].map(m=>({at:'floor',X:512,Y:512,W:1024,H:1024,tar:true,materials:['tar.drop'],...m}));

/** How far a layer reaches from the place it hangs by, in cells, whatever its seed is: [left, top, right, bottom]. The Studio takes the size of its picture from it. */
export function tarReach(material,motion,{size=1,spread=1,tail=1,land=1,turn=0,form}={}){
  const loop=motion==='loop',shape=SHAPES[form]??SHAPES.blunt;if(loop){spread=tail=land=1;turn=0;}
  const box=[0,0,0,0],w=2.3*size,more=2+7*.5*size*max(0,tail-1),mark=(1+2.3*1.5*size*land)+2,add=(x,y,pad)=>{box[0]=min(box[0],x-pad);box[1]=min(box[1],y-pad);box[2]=max(box[2],x+pad);box[3]=max(box[3],y+min(pad,w+2));};
  if(motion==='tar.wring'){for(const s of [-1,1]){add(s*7*spread,0,w+more);add(s*(7+.5*LONG)*spread,DROP*spread,max(w+more,land?mark:0));}}
  // the ends of what is thrown: straight up, to both sides, quick and slow. What lies between them stays between them
  else for(const vx of [-SIDE,0,SIDE])for(const vy of [-3,-UP]){
    const p=turned({x:0,y:0,vx,vy},turn*PI/180),all=sunk(p.vy,shape.g);
    for(let i=0;i<=24;i++){const t=all*i/24,[x,y]=hurled(p,t,shape.g),far=6*spread;for(const s of [-1,1])add(x*spread+s*far,y*spread,w+more);}
    if(land)for(const s of [-1,1])add((hurled(p,all,shape.g)[0]+s*6)*spread,0,mark);
  }
  return box.map((v,i)=>i<2?floor(v)-2:ceil(v)+2);
}

// ---- one picture, on a board just large enough for its settings
const ROOM=16,even=v=>2*ceil(v/2);
/** One picture of a movement or of a sample, and the cell (X,Y) of it that lies on the place it hangs by. An unknown `tint` is the colour it starts with. */
export function tarPicture({motion,draw,frame},material,{seed=1,tint,size=1,spread=1,amount=1,form,tail=1,land=1,turn=0}={}){
  form=Object.hasOwn(SHAPES,form)?form:'blunt';if(motion==='loop'){spread=tail=land=1;turn=0;}
  const ink=TARS[tint]??TARS.shadow,[l,t,r,b]=tarReach(material,motion,{size,spread,tail,land,turn,form}),X=even(-l)+ROOM,Y=even(-t)+ROOM,W=X+even(r)+ROOM,H=Y+even(b)+ROOM,on=sheet(W,H,[0,0,0]);
  if(frame!==null)draw({...on,t:frame,seed,material,ink,form,turn:turn*PI/180,W,H,X,F:Y,k:{size,spread,amount,tail,land},keep:amount>=1?()=>true:i=>(i*.6180339887+.37)%1<amount});
  return {back:on.back,front:on.front,X,Y};
}
