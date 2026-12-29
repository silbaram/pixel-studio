// Draws an assembly. For one picture every module that is on puts its smoke into the common clouds first; then all of them draw on one
// bench, from the lowest depth to the highest, and a cloud is laid down where the first of its puffs belongs. Nothing is drawn that is
// not in the assembly, and with `only` nothing but that one module is drawn at all.
import {bench,layDown,sparePlane,TINTS} from './bench.js';
import {cards} from './cards.js';
import {MODULES} from './modules.js';
import {STAGES} from './stages.js';
import {KNOBS,COMMON,validateAssembly} from './document.js';
import {lengthOf} from './length.js';
import {over} from '../../remake-2/quiet-ink.js';

const {max}=Math,TAU=Math.PI*2,BASE=Object.fromEntries(Object.entries({...KNOBS,...COMMON}).map(([k,v])=>[k,v.value]));
// The pair of planes for what is drawn in another colour or thinner. It is handed from picture to picture; one that was given up in the
// middle of a picture is not used again.
let kept=null;
const takeSpare=(W,H)=>{const s=kept;kept=null;return s&&s.back.w===W&&s.back.h===H?s:{back:sparePlane(W,H),front:sparePlane(W,H)};};
// A puff of one sort as one of the other. They keep place, size and age; what the other sort needs more is taken from their own numbers.
const toCurl=([x,y,r,thin,u,v])=>({x,y,r:r*.86,flat:.92,spin:u<128?-1:1,turn:v/256*TAU,key:u*.35,gone:max(0,thin),a:.95});
const toGrain=({x,y,r,gone,key=0,turn=0,a=1},tag)=>[x,y,r*1.06,max(0,gone*1.02+(1-a)*.4-.06),((key*2.84)%256+256)%256,((turn*40.7)%256+256)%256,tag];

/** Everything about an assembly that does not change from frame to frame. */
export function prepare(document,{only=null}={}){
  const d=validateAssembly(document),stage=STAGES[d.stage];
  const parts=d.slots.filter(s=>only?s.id===only:!s.off).map(s=>{
    const m=MODULES.get(s.module),k={...BASE,...s.knobs},own=s.tint||k.opacity<1,event=stage.events[s.on];
    // how much later than in the drawing it comes from its event happens here
    const shift=(m.on==='path'?0:event.frame-m.home)+k.delay;
    return {s,m,k,own,shift,seed:s.seed??d.seed,X:event?.x??0,ratio:m.on==='path'&&m.home?stage.path.long/m.home:1,ink:TINTS[s.tint]?.ink};
  });
  const steps=[];
  for(const p of parts)for(const [depth,draw] of p.m.draw??[])steps.push({depth,draw,p});
  // The picture lasts as long as the stage, or until the last module has gone; it is never cut short.
  const length=lengthOf(d,{only});
  return {d,stage,parts,steps:steps.sort((a,b)=>a.depth-b.depth),frames:length.frames,length};
}

/** One picture: what lies behind the figures and what lies before them, like `halves` of the confirmed drawings. */
export function halvesOf(plan,n){
  const {stage,parts,steps}=plan,{W,H}=stage,T=Math.floor(n),b=bench(W,H);
  if(!(T>=0&&T<plan.frames))return {back:b.back,front:b.front};
  const clouds=new Map(),views=new Map();let spare=null;
  for(const p of parts){
    const {m,k,s,own,seed}=p,t=T-p.shift,F=stage.floor-k.dy;
    // The spare planes, if it is drawn in another colour or thinner; else it draws where all draw. One pair does for all of them, for what is
    // drawn there is laid down and wiped before anything else is drawn.
    if(own)spare??=takeSpare(W,H);
    const {back,front}=own?spare:b;
    const x={t,T:T-k.delay,b,back,front,stage,seed,k,F,X:p.X+k.dx,ratio:p.ratio,material:s.material,P:cards[m.from](seed),
      keep:k.amount>=1?()=>true:i=>(i*.6180339887+.37)%1<k.amount,
      shine:(kind,ink,x,y,r,power,wide)=>b.shine(kind,p.ink??ink,x,y,r,power*k.opacity,wide)};
    if(m.on==='path'){
      const {dx,dy}=k,way=stage.path,{a,h}=way.clock(T-k.delay);
      x.a=a;x.h=h;x.path=dx||dy?{...way,mid:b=>way.mid(b)+dx,nose:b=>way.nose(b)+dx,behind:(b,o)=>way.behind(b,o)+dx,y:b=>way.y(b)-dy,lane:b=>way.lane(b)-dy}:way;
    }
    x.smoke=(look,L,plane='back',thick=1)=>{
      if(!L.length)return;
      const kind=(s.material??'').startsWith('smoke.')?s.material.slice(6):look.kind,f=plane==='front'?front:back;
      const name=[kind,kind==='grain'?'':look.id,plane,own?s.id:''].join('/');
      let c=clouds.get(name);if(!c)clouds.set(name,c={kind,f,p,depth:look.depth+(plane==='front'?.5:0),L:[],inks:[],curl:look.curl(x)});
      if(kind==='grain'){
        // `ink` in two steps: what the look knows of this moment, and the plane it lies on
        const tag=c.inks.push(look.ink(x)(f,thick))-1;
        for(const q of L){if(look.kind==='grain'){q[6]=tag;c.L.push(q);}else c.L.push(toGrain(q,tag));}
      }else for(const q of L)c.L.push(look.kind==='curl'?q:toCurl(q));
    };
    views.set(p,x);
    m.gather?.(x);
  }
  const pours=[...clouds.values()].map(c=>({depth:c.depth,p:c.p,draw:()=>{
    if(c.kind==='grain')b.grainSmoke(c.L,c.inks);
    else{const {asLaid,...how}=c.curl;b.puffs(asLaid?c.L:c.L.sort((p,q)=>p.y-q.y),{f:c.f,...how});}
  }}));
  let wet=null;const lay=()=>{if(wet)for(const plane of ['back','front'])layDown(spare[plane],b[plane],{tint:wet.s.tint,opacity:wet.k.opacity});wet=null;};
  // Clouds first where both have the same depth: what is thrown lies before the smoke it is thrown out of.
  for(const {draw,p} of pours.length?[...pours,...steps].sort((a,b)=>a.depth-b.depth):steps){
    // neighbours of one colour are laid down together; thin ones each by itself, so that both can be seen where they cross
    if(wet&&(!p.own||wet.s.tint!==p.s.tint||wet.k.opacity<1||p.k.opacity<1))lay();
    draw(views.get(p));if(p.own)wet=p;
  }
  lay();if(spare)kept=spare;
  b.develop();
  return {back:b.back,front:b.front};
}
/** The front over the back, as one picture. */
export function wholeOf({back,front}){
  const o=back.color;for(let i=0;i<o.length;i++){const v=front.color[i];if(v)over(o,i,(v|0xff000000)>>>0,(v>>>24)/255);}
  return {w:back.w,h:back.h,color:o,light:front.light};
}
