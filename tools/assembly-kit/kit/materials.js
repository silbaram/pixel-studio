// The materials of the kit: what a thing looks like, without a way of its own. Each has a small sample that shows it alone in a loop, on
// a bench of its own, drawn by the same brush that the modules draw it with. So a sample is not a piece cut from an effect, and an effect
// is not needed to look at it.
import {bench,layDown,sparePlane,TINTS} from './bench.js';
import {cards} from './cards.js';
import {MODULES,LOOK,LAMP,HAZE,CHAR,SLATE,STONE,hullOf,standing,lying,dent,stone,smallFire} from './modules.js';
import {clamp,dice,smooth} from '../../remake-1/relief-forge.js';
import {FIRE} from '../../remake-64/style-a.js';
const {sin,cos,floor,round,min,max,hypot,sqrt,PI}=Math,TAU=PI*2;

/** The board a sample is painted on: its size, its floor, its middle and how many frames one loop has. */
export const BOARD=Object.freeze({W:240,H:176,floor:140,X:120,frames:60});
export const GROUPS={fire:'불',glow:'빛과 불티',smoke:'연기',hard:'돌과 쇠',floor:'바닥'};
const all=[],add=m=>all.push(m);
// Lumps that rise one after another, so that the loop has no seam: [where in its life, its own number]
const rising=(x,n,life)=>Array.from({length:n},(_,i)=>{const s=(x.t+i*BOARD.frames/n)%BOARD.frames;return [s/life,i];}).filter(([u])=>u<1);
const lumps=x=>rising(x,15,54).map(([u,i])=>({u,x:x.X+sin(i*2.4+x.own)*15*(1-u*.3),y:x.F-14-u*92,r:(17-9*u)*x.k.size,i}));

add({id:'fire.ball',group:'fire',name:'끓는 불공',note:'겉면이 끓어오르며 구르고 뒤로 불길을 끄는 덩어리입니다.',draw:x=>{
  const {b,t,F,k}=x,X=x.X+34,Y=F-54;b.lit(X-8,Y,72,.5,1.35);b.ball(x.front,t+x.own,X,Y,14.5*k.size,74*k.size,-1,-.02,.16,(t+x.own)*26);x.shine('soft',LAMP.fireball,X-8,Y,72,.5,1.35);}});
add({id:'fire.grain',group:'fire',name:'알갱이 불',note:'여러 덩이를 한 표면으로 이어 결을 세운 불입니다. 가장자리부터 알알이 삭습니다.',draw:x=>{
  const {b,F}=x;b.lit(x.X,F-46,84,.4);
  b.grainFire(lumps(x).map(({u,x,y,r,i})=>[x,y,r,max(0,u*1.4-.4),i*17+u*40,i*29,round(255*clamp(1.08-u))]),(X,Y,l,q,p,r,fold)=>{const e=q/255+(l-.45)*.4,face=(.45*p+.72*r+.55*3)/sqrt(p*p+r*r+9);b.put(x.front,X,Y,b.tone(X,Y,min(7,q/255*6.9+(.6*face+.4*l-.45)*3.8-max(0,fold)*1.6)),e<.16?.7:1);},.6,3,.34);
  x.shine('soft',LAMP.fireball,x.X,F-46,84,.4);}});
add({id:'fire.torn',group:'fire',name:'찢긴 불',note:'넓은 면으로 칠하고 끝을 길게 찢은 불입니다. 노랑에서 진홍으로 층이 집니다.',draw:x=>{
  x.b.blaze(lumps(x).map(({u,x,y,r,i})=>({x,y,r:r*1.15,heat:1.05-u*.95,ux:.12,uy:-1,long:.74,key:i*3.7,hole:max(0,u*1.1-.35)})),{f:x.front,low:x.F+3,flow:x.t*2.4,cap:.8});x.shine('rings',LAMP.rocket,x.X,x.F-40,84,.4);}});
add({id:'fire.jet',group:'fire',name:'뿜는 불줄기',note:'노즐에서 곧게 뻗는 불줄기입니다. 뿌리가 희고 끝이 갈라집니다.',draw:x=>{
  const {b,t,F,k:{size}}=x,X=x.X+62,Y=F-54,J=104+12*sin(t*TAU/BOARD.frames*4);
  for(const [q,m,w,key] of [[0,1,9,1],[.09,.7,6.6,2],[-.1,.62,6.6,3]])b.lick(X,Y,PI+q,J*m*size,w*size,{heat:1.02,key:key*9+x.own,flow:t*2.1,rags:.32});
  b.pour(x.front,{cap:7});x.shine('rings',LAMP.rocket,X-26,Y,64,.42,1.4);}});
const tongues=(x,own)=>{for(const [i,[d,h,w]] of [[-34,30,6],[0,46,8.4],[33,24,5]].entries())smallFire(x,own,x.X+d,x.F-1,h*x.k.size*(1+.12*sin(x.t*.5+i*2)),w*x.k.size,x.own+i*3+x.t*.5);x.b.lit(x.X,x.F-20,62,.3);x.shine('rings',LAMP.rocket,x.X,x.F-16,62,.3,1.4);};
add({id:'flame.grain',group:'fire',name:'알갱이 불꽃',note:'바닥이나 몸에 붙어 타는 작은 불입니다. 끝이 알갱이로 흩어집니다.',draw:x=>tongues(x,'flame.grain')});
add({id:'flame.clean',group:'fire',name:'매끈한 불꽃',note:'같은 작은 불을 또렷한 겉선과 속불로 그립니다.',draw:x=>tongues({...x,material:'flame.clean'},'flame.clean')});

add({id:'light.gash',group:'glow',name:'찢어지는 빛',note:'부딪친 자리에서 길게 눕는 빛입니다. 한가운데가 희고 양 끝이 갈라집니다.',draw:x=>{
  const h=x.t%20,k=floor(h),{size}=x.k;if(k>7)return;const go=max(0,h-1.8),Y=x.F-50;
  x.b.gash(x.front,x.X,Y,-.12,{long:[60,94,92,82,68,50,32,16][k]*size,back:[52,80,76,66,54,38,24,12][k]*size,wide:[10,14,9,5.6,3.8,2.6,1.8,1.2][k]*size,key:x.own+3,flow:h*2,torn:clamp(go*.15),cool:max(0,h-1)*.6,tones:FIRE,low:x.F+9});
  x.shine('rings',LAMP.ground,x.X,Y,84,.5*(1-h/9));}});
add({id:'spark.streak',group:'glow',name:'튀는 불티',note:'지나온 자리를 짧은 선으로 남기는 불티입니다. 식을수록 가늘고 붉어집니다.',draw:x=>{
  const h=x.t%30,{b,F,k:{size}}=x;for(const [i,p] of x.cards.rocket.sparks.entries()){const s=h-p.late,at=s=>[x.X+p.vx*s*.42-10,min(F-1,F-46-p.vy*s*.42+.16*s*s)],u=s/(p.life*1.4);if(s<=0||u>=1)continue;const [X,Y]=at(s),[P,Q]=at(max(0,s-1.5));b.streak(x.front,X,Y,P,Q,v=>7-u*4.6-v*2.4,(u<.4?2:1)*size);}}});
add({id:'spark.ember',group:'glow',name:'떠오르는 불씨',note:'흔들리며 떠오르다 한 칸씩 깜박이는 불씨입니다.',draw:x=>{
  for(const [u,i] of rising(x,26,58)){if(sin(u*40+i*2.3)<-.4)continue;const X=x.X+sin(i*4.1+x.own)*58+sin(u*9+i)*6,Y=x.F-4-u*112;x.b.put(x.front,X,Y,FIRE[u<.35?6:u<.65?4:2]);if(u<.45)x.b.put(x.front,X+1,Y,FIRE[u<.25?4:3]);if(x.k.size>1.2)x.b.put(x.front,X,Y-1,FIRE[u<.35?4:2]);}}});

const board=x=>({F:x.F,X:x.X,T:0,t:-99,b:x.b,k:{...x.k,warm:0}});
add({id:'smoke.grain',group:'smoke',name:'알갱이 연기',note:'겹칠수록 짙어지는 부드러운 연기입니다. 가장자리가 알알이 옅어집니다.',draw:x=>{
  x.b.grainSmoke(rising(x,14,56).map(([u,i])=>[x.X+sin(i*2.4+x.own)*20+u*10,x.F-13-u*84,(11+13*sqrt(u))*x.k.size,max(0,u*1.2-.2),i*17+u*14,i*29,0]),[LOOK.haze.ink(board(x))(x.front,1)]);}});
add({id:'smoke.curl',group:'smoke',name:'말리는 연기',note:'덩이마다 안으로 말리는 골이 있는 단단한 연기입니다. 가운데부터 열려 사라집니다.',draw:x=>{
  x.b.puffs(rising(x,14,56).map(([u,i])=>({x:x.X+sin(i*2.4+x.own)*20+u*10,y:x.F-13-u*84,r:(10+12*sqrt(u))*x.k.size,flat:.92,spin:i%2?1:-1,turn:i*1.9+u*2.4,key:i*3.1,gone:smooth(.4,1,u),a:.95})).sort((a,b)=>a.y-b.y),{f:x.front,tones:SLATE,low:x.F+4});}});

const lumpsOf=(x,own)=>{for(const [i,[d,r]] of [[-52,13],[-8,8],[30,17],[62,5]].entries()){const s=(x.t+i*15)%60/60,up=abs_(sin(s*TAU))*(34-r);stone({...x,material:own},own,null,i*7+floor(x.own),x.X+d,x.F-r*x.k.size*.6-up,r*x.k.size,x.t/60*TAU*(i%2?1:-1)+i,own==='stone.facet'?SLATE:CHAR,{land:x.F+2});}};
const abs_=Math.abs;
add({id:'stone.facet',group:'hard',name:'각진 돌',note:'큰 면으로 깎아 밝은 면과 어두운 면이 뚜렷한 돌입니다.',draw:x=>lumpsOf(x,'stone.facet')});
add({id:'stone.chip',group:'hard',name:'부스러진 돌',note:'면마다 빛을 다르게 받는 작은 돌 부스러기입니다.',draw:x=>lumpsOf(x,'stone.chip')});
add({id:'stone.slab',group:'hard',name:'들리는 돌판',note:'아래에서 달아오른 채 일어서는 바닥 판입니다. 부러진 윗날이 빛을 받습니다.',draw:x=>{
  const h=x.t*.36,{size}=x.k,up=(8+58*Math.sin(PI*clamp(x.t/56))**.8)*size,base=x.F+1;if(x.t>=56)return;
  for(const [i,d] of [-46,0,44].entries()){const w=18*size,tall=up*[.7,1,.82][i],Q=[[x.X+d-w,base],...[[-1,.74],[-.55,.94],[-.1,.86],[.4,1],[1,.7]].map(([a,v])=>[x.X+d+w*a*.86+tall*.12*(i-1),base-tall*v]),[x.X+d+w,base]];standing(x.b,x.front,Q,{base,up:tall,h,heat:clamp(1.14-h/8.4),late:i*.6,lit:1-i,own:i*9+x.own});}
  const l=sin(PI*clamp((x.t-6)/46));if(l>0)for(const s of [-1,1])lying(x.b,x.front,x.X+s*82,base+2-9*l*size,cos(.5*l*s)*14*size,sin(.5*l*s)*14*size,l,h);}});
add({id:'steel.hull',group:'hard',name:'쇠 동체',note:'붉은 머리와 날개가 달린 로켓의 몸입니다. 위쪽 가장자리가 가장 밝습니다.',draw:x=>hullOf(x.b,x.front,x.X,x.F-52,.16*sin(x.t/60*TAU),1.5*x.k.size)});

add({id:'floor.scorch',group:'floor',name:'눌린 자국',note:'가운데부터 달아올랐다 식는 납작한 자국입니다.',draw:x=>{
  const h=clamp(1-x.t/40)**1.4;dent({...x,k:{size:1.9*x.k.size},F:x.F-22},h,1-smooth(48,60,x.t),x.own);x.shine('rings',LAMP.ground,x.X,x.F-24,84,.42*h,1.7);}});
add({id:'floor.crack',group:'floor',name:'달아오른 균열',note:'가운데에서 갈라져 나가고 끝에서부터 식는 틈입니다.',draw:x=>{
  const h=x.t*.7,fade=1-smooth(48,60,x.t);for(const c of x.cards.ground.cracks)x.b.seam(x.back,x.k.size===1?c:{long:c.long*x.k.size,L:c.L.map(l=>l.map((v,i)=>i<6?v*x.k.size:v))},x.X,x.F-24,.34,26,h,24,FIRE.slice(0,8),STONE[0],STONE[3],fade,(X,Y,e)=>x.shine('rings',LAMP.ground,X,Y,14,.26*e));}});

const users=id=>[...MODULES.values()].filter(m=>m.materials.includes(id)).map(m=>m.id);
/** id → {id,name,note,group,users:[modules it can be painted on], draw} */
export const MATERIALS=new Map(all.map(m=>[m.id,Object.freeze({...m,users:users(m.id)})]));

/** One frame of the sample of a material: its own bench, nothing else on it. */
export function sampleOf(id,n,{seed=1,size=1,tint='fire'}={}){
  const m=MATERIALS.get(id);if(!m)throw Error('모르는 재료입니다. '+id);
  const b=bench(BOARD.W,BOARD.H),t=((n%BOARD.frames)+BOARD.frames)%BOARD.frames,ink=TINTS[tint]?.ink,own=tint!=='fire';
  const back=own?sparePlane(BOARD.W,BOARD.H):b.back,front=own?sparePlane(BOARD.W,BOARD.H):b.front;
  m.draw({b,back,front,t,own:dice(seed,97)()*40,X:BOARD.X,F:BOARD.floor,k:{size},cards:{get rocket(){return cards.rocket(seed);},get ground(){return cards.ground(seed);}},shine:(kind,lamp,...a)=>b.shine(kind,ink??lamp,...a)});
  if(own){layDown(back,b.back,{tint});layDown(front,b.front,{tint});}
  b.develop();
  return {back:b.back,front:b.front};
}
