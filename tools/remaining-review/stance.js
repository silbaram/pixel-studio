// How the new figure of the comparisons stands, and how he gets there. Only for the preview figure (figure.js): the grey one and
// everything in upstream keep their own poses.
//
// Upstream's man at rest has both legs locked side by side and his hands lost against the hips; at the ready he sits on a chair that is
// not there, knees ahead of the hips, both hands pushed out at one height, and between a strike and that pose his feet are dragged over
// the floor. Here the hips and the chest stand over the back foot, the front foot is half a step ahead with a soft knee, the shoulders
// hang, and each hand shows on its own side of the body. Poses of the strikes are not touched, nor the place he stands on (x, y).
import {poseAt,lerpPose} from '../../upstream/src/core/act.js';

const {PI,round,abs,min,max,floor,sin}=Math,smooth=u=>u*u*(3-2*u),part=(u,a,b)=>smooth(min(1,max(0,(u-a)/(b-a))));
/** Standing easy, nothing asked of him. */
export const REST={crouch:.6,lean:.6,turn:.64,ffx:2.5,fbx:-4.5,fx:-6.5,fy:-16.5,bx:7.5,by:-17};
const FEET={ffx:4,fbx:-6},HANDS={
  none:{fx:-5.5,fy:-17.5,bx:9.5,by:-22.5,turn:.6},sword:{fx:9,fy:-18,bx:-7,by:-18,turn:.4,sa:-.75},'sword two':{fx:10,fy:-20.5,turn:.4,sa:-.9},
  bow:{fx:10,fy:-19.5,bx:-6,by:-17,turn:.4,sa:-.3},pistol:{fx:9.5,fy:-17,bx:7.5,by:-18.5,turn:.5,sa:.7}};
const home=p=>p.ffx===7&&p.fbx===-7,ready=p=>home(p)&&p.fy>=-21&&p.fy<=-15&&abs(p.lean??0)<=2,idle=p=>!('fx' in p||'ffx' in p);
/** At the ready, in the place of one of upstream's poses with the feet at 7 and -7. A sword held low stays low. */
export function atReady(p){
  const own=HANDS[p.weapon?p.weapon+(p.two?' two':''):'none']??{},low=p.sa>.2&&p.weapon==='sword';
  return {...p,...own,...low?{fy:-16,sa:p.sa}:{},...FEET,crouch:(p.crouch??0)-2,lean:1.2+(p.lean??0)};
}
/** One breath, in frames of 30 to the second: in, a longer way out, and a moment of nothing. */
export const BREATH={in:40,out:50,all:102};
const swell=s=>{
  s=(s%BREATH.all+BREATH.all)%BREATH.all;
  if(s<BREATH.in)return smooth(s/BREATH.in);
  const v=min(1,(s-BREATH.in)/BREATH.out);
  return (1-v)**1.8*(1+1.8*v);
};
// The ribs open first. What hangs on them follows, each part a little later than the one it hangs on.
// [frames late, steps from empty to full]: a step is a cell, and between two steps the drawing stands.
export const PARTS={chest:[0,3],shoulder:[6,2],cloth:[8,2],elbow:[7,1],head:[9,1],hand:[13,1]};
/** How full every part is `n` frames after the breath began, 0 to 1: the same for the same frame of any breath. `k` lets it go. */
export function breathAt(n,k=1){
  const b={};let any=0;
  for(const [part,[late,steps]] of Object.entries(PARTS)){b[part]=round(swell(n-late)*k*(steps-.6)+.3)/steps;any+=b[part];}
  return any?b:null;
}
// How far the chest is turned if a pose does not say: upstream's rule, which reads it off the hands.
const turnOf=p=>{
  if(p.turn!==undefined)return p.turn;
  const f=((p.fx??-3)+3)/24,b=p.two?0:((p.bx??5)-5)/22;
  return (36+(f>=0?-44*min(1,f):28*min(1,-f*1.8))+(b>0?34*min(1,b):0)+(p.twist??0)*4)*PI/180;
};
const eased=new WeakMap();
function ease(track){
  let keys=eased.get(track);
  if(!keys)eased.set(track,keys=track.map(([t,p,how],i)=>{
    const next=track[i+1]?.[1];
    if(idle(p))return {t,how,own:true,pose:{...p,...REST}};
    if(ready(p))return {t,how,own:true,pose:atReady(p)};
    // on the way back with the hands still up: the feet are home already
    if(home(p)&&next&&ready(next))return {t,how,own:true,pose:{...p,...FEET,crouch:(p.crouch??0)-1}};
    return {t,how,pose:p};
  }));
  return keys;
}
// Where he waits: from the key where the last blow lets go of him to the one where the next has him, or to the end of the act.
const waits=new WeakMap();
function waitsOf(track){
  let list=waits.get(track);
  if(!list){
    waits.set(track,list=[]);const keys=ease(track);
    for(let i=0;i<keys.length;i++){
      if(!keys[i].own)continue;
      let j=i;while(keys[j+1]?.own)j++;
      list.push({from:i?keys[i-1].t:null,here:keys[i].t,leave:keys[j].t,gone:keys[j+1]?.t??null});i=j;
    }
  }
  return list;
}
// He breathes out with the blow. The next breath begins as he turns back from it and goes on for as long as he stands. An act that
// starts from the ready takes up the breath its end left off at, and it is gone by the time his hands are up. `end` is when the act is
// over. A moment between two leaps is no time to breathe.
function breathOn(track,t,end){
  const list=waitsOf(track),w=list.find(w=>t>=(w.from??-1e9)&&(w.gone===null||t<w.gone));
  if(!w)return null;
  if(w.from!==null)return w.gone===null||w.leave-w.here>1?breathAt((t-w.from)*30,w.gone===null?1:1-part(t,w.leave,w.gone)):null;
  const last=list.at(-1);
  return end&&last!==w&&last.gone===null?breathAt((end-last.from+t)*30,1-part(t,w.leave,w.leave+(w.gone-w.leave)*.8)):null;
}
/** The pose of the new figure at time t. Upstream's own, unless he comes from the ready, goes to it or waits in it: there he breathes. */
export function poseOn(track,t,end){
  const p=stand(track,t),breath=breathOn(track,t,end);
  return breath?{...p,breath}:p;
}
function stand(track,t){
  const keys=ease(track),last=keys.length-1;
  let i=0;
  while(i<last&&t>=keys[i+1].t)i++;
  const a=keys[i],b=keys[min(last,i+1)];
  if(t<=keys[0].t||a===b||b.how==='snap')return a.own?a.pose:poseAt(track,t);
  if(!a.own&&!b.own)return poseAt(track,t);
  // the limbs move in held drawings of 1/12 s like the rest of the act, the place on the floor smoothly
  const base=poseAt(track,t),span=b.t-a.t,v=floor((t-a.t)*12+1e-6)/12/span,how={out:u=>1-(1-u)*(1-u),in:u=>u*u,line:u=>u}[b.how]??smooth;
  const A={...a.pose,turn:turnOf(a.pose)},B={...b.pose,turn:turnOf(b.pose)},out={...lerpPose(A,B,how(v)),x:base.x,y:base.y};
  // a hand that comes down from over the head, or goes up there, passes in front of the shoulder and not through it
  if(!a.pose.weapon&&abs((A.fy??-15)-(B.fy??-15))>12&&max(A.fx,B.fx)<8)out.fx+=6*sin(PI*how(v));
  // A foot that has to go somewhere is put there: one after the other, straight up off the floor, over, and straight down again. The
  // boot reaches lower than its ankle, so it goes on its way only when no cell of its sole is left on the floor.
  const X=p=>round(p.x??0),air=p=>(p.y??0)<-.5,up=(p,k)=>(p[k]??-4)<-4.5,go=(k,p)=>X(p)+(p[k]??{ffx:-2,fbx:3}[k]);
  if(air(A)||air(B))return out;
  const df=go('ffx',B)-go('ffx',A),db=go('fbx',B)-go('fbx',A),backFirst=df<0&&db<0&&df-db>-4,u=(t-a.t)/span;
  for(const [k,h,d,toe,first] of [['ffx','ffy',df,'toeF',!backFirst],['fbx','fby',db,'toeB',backFirst]]){
    if(up(A,h)||up(B,h))continue;
    const s=min(1,max(0,u*2-(first?0:1))),gone=s>.2;
    out[k]=go(k,A)+d*part(s,.2,.8)-round(base.x??0);out[h]=-4-(abs(d)>.3?2.6*smooth(min(1,min(s,1-s)/.24)):0);
    out[toe]=gone?B[toe]:A[toe];
  }
  return out;
}
