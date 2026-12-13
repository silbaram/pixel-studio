import {icePillarControls,icePillarSource} from './ice-pillar.js';
import { SCHEMA } from '../core/runtime.js';

const slash = `// Code-first: deterministic pixels, curves, particles and additive light.
// All coordinates are local to the pivot. No image assets are used.
const { hex, rand, clamp, lerp, bezier, TAU } = fx;
const C = ['#173c96','#2467db','#38a9ff','#78e4ff','#e9ffff'].map(hex);
const pulse = u => Math.sin(Math.PI * clamp(u));
const head = u => -24 + 64 * clamp((u-.08)/.68);
return { layers: [
 { id:'charge', name:'01 · Anticipation', draw(p,t,{duration}) {
   const u=t/duration, a=clamp((.23-u)/.23), r=4+18*(1-a);
   if(u>.23)return;
   p.glow(-24,0,22,C[1],a*.8); p.ring(-24,0,r,1,C[3],a);
   p.line(-36,0,-12,0,C[4],a); p.line(-24,-12,-24,12,C[4],a);
 }},
 { id:'ribbon', name:'02 · Flowing trail', draw(p,t,{duration,seed}) {
   const u=t/duration, q=clamp((u-.08)/.84), a=pulse(q)**.7, x=head(u);
   if(u<.08)return;
   for(let band=0;band<5;band++) {
     const points=[], offset=(band-2)*4;
     for(let i=0;i<=32;i++) { const s=i/32; points.push([x-70+70*s, Math.sin(s*5.2-u*8+band*.18)*7*(1-s)+offset*(1-s)]); }
     p.polyline(points,C[band<2?0:1],a*(.3+band*.11));
     if(band===3) for(let i=1;i<points.length;i++) p.glowLine(...points[i-1],...points[i],3,C[1],a*.07);
   }
   for(let i=0;i<27;i++) {
     const phase=(u*1.3+rand(seed,i,1))%1, xx=x-10-phase*70, yy=(rand(seed,i,2)-.5)*(8+phase*25);
     p.line(xx,yy,xx+3+rand(seed,i,3)*10,yy,C[i%3+1],a*(1-phase)*.7);
   }
 }},
 { id:'blade', name:'03 · Crescent blade', draw(p,t,{duration}) {
   const u=t/duration,q=clamp((u-.1)/.66),a=pulse(q),x=head(u),r=29+10*a;
   if(u<.1||u>.76)return;
   p.arc(x-19,0,r,s=>11*Math.sin(Math.PI*s)**.6,-1.3,1.3,(s,v)=>C[v>.78?4:v>.46?3:v>.18?2:1],a);
   p.arc(x-23,0,r+3,s=>2*Math.sin(Math.PI*s),-1.2,1.2,C[2],a*.55);
   for(let j=0;j<18;j++) {const ang=-1.22+j*2.44/17; p.glow(x-19+Math.cos(ang)*(r-2),Math.sin(ang)*(r-2),8,C[2],a*.13);}
   p.glow(x+15,0,28,C[1],a*.35);
 }},
 { id:'electric', name:'04 · Electric filaments', draw(p,t,{duration,seed}) {
   const u=t/duration,q=clamp((u-.12)/.76),a=pulse(q),x=head(u),tick=Math.floor(t*22);
   if(u<.12)return;
   for(let branch=0;branch<4;branch++) {
     const pts=[]; for(let j=0;j<10;j++) {const s=j/9;pts.push([x-60+76*s,Math.sin(s*3.7+branch*1.3)*(10+branch*3)+(rand(seed,branch,j,tick)-.5)*7]);}
     p.polyline(pts,C[branch%2?2:3],a*.8);
     for(let j=1;j<pts.length;j++)p.glowLine(...pts[j-1],...pts[j],3,C[1],a*.18);
     if(branch===1) p.polyline(pts.map(([x,y])=>[x,y-1]),C[4],a*.4);
   }
 }},
 { id:'embers', name:'05 · Dissolving sparks', draw(p,t,{duration,seed}) {
   const u=t/duration,age=clamp((u-.2)/.8),a=Math.sin(age*Math.PI),x=head(u);
   if(u<.2)return;
   for(let i=0;i<22;i++) {const theta=rand(seed,i,21)*TAU,r=(8+rand(seed,i,22)*28)*age;const xx=x-25+Math.cos(theta)*r, yy=Math.sin(theta)*r; p.dot(xx,yy,C[i%2+3],a*(1-age)); if(i%4===0)p.glow(xx,yy,5,C[2],a*.25);}
 }}
]};`;

const impact = `const {hex,rand,clamp,TAU} = fx;
const blue=['#1744a4','#238fe7','#66dfff','#ecffff'].map(hex);
const gold=['#c44b25','#fa9f34','#ffe9aa'].map(hex);
return { layers:[
 {id:'halo',name:'01 · Shockwave',draw(p,t,{duration}){
   const u=t/duration,a=(1-u)**2,r=7+42*(1-(1-u)**3);
   p.glow(0,0,35,blue[1],a*.8);p.ring(0,0,r,Math.max(1,4*(1-u)),blue[1],a*.7);p.glowRing(0,0,r,5,blue[1],a*.3);
 }},
 {id:'fracture',name:'02 · Electric fracture',draw(p,t,{duration,seed}){
   const u=t/duration,a=(1-u)**1.8;
   for(let i=0;i<9;i++){const th=TAU*i/9+rand(seed,i,2)*.4, pts=[];
     for(let j=0;j<6;j++){const r=j*(4+9*u),k=th+(rand(seed,i,j,Math.floor(u*8))-.5)*.35;pts.push([Math.cos(k)*r,Math.sin(k)*r]);}
     p.polyline(pts,blue[2],a);for(let j=1;j<6;j++)p.glowLine(...pts[j-1],...pts[j],3,blue[1],a*.2);
   }
 }},
 {id:'sparks',name:'03 · Hot metal sparks',draw(p,t,{duration,seed}){
   const u=t/duration;
   for(let i=0;i<44;i++){const th=rand(seed,i,8)*TAU,s=18+rand(seed,i,9)*40,life=.45+rand(seed,i,10)*.55,age=u/life;if(age>1)continue;
     const r=6+s*(1-(1-age)**2),x=Math.cos(th)*r,y=Math.sin(th)*r+12*age*age,len=2+7*(1-age);
     p.line(x,y,x-Math.cos(th)*len,y-Math.sin(th)*len,i%3?gold[1]:blue[2],1-age);
     p.dot(x,y,i%3?gold[2]:blue[3],1-age);if(i%5===0)p.glow(x,y,7,gold[0],(1-age)*.3);
   }
 }},
 {id:'flash',name:'04 · Impact core',draw(p,t,{duration}){
   const u=t/duration,a=clamp(1-u/.28);if(!a)return;
   p.circle(0,0,11*a,blue[3]);p.beam(-18*a,0,18*a,0,4*a,blue[3]);p.beam(0,-15*a,0,15*a,3*a,blue[3]);p.glow(0,0,24,blue[2],a);
 }}
]};`;

const flame = `const {hex,rand,clamp,TAU} = fx;
const C=['#4c2346','#8c2946','#d54730','#ff8e35','#ffcf70','#fff3bf'].map(hex);
return {layers:[
 {id:'smoke',name:'01 · Rising smoke',draw(p,t,{duration,seed}){
   const u=t/duration;for(let i=0;i<12;i++){const th=rand(seed,i,1)*TAU,r=(8+rand(seed,i,2)*20)*u,x=Math.cos(th)*r,y=Math.sin(th)*r-25*u; p.disc(x,y,7+15*u,C[0],(1-u)*.32);}
 }},
 {id:'fire',name:'02 · Flame lobes',draw(p,t,{duration,seed}){
   const u=t/duration,a=Math.sin(Math.PI*Math.min(1,u/.85));if(u>.85)return;
   for(let i=0;i<15;i++){const th=rand(seed,i,4)*TAU,r=(6+rand(seed,i,5)*21)*u,x=Math.cos(th)*r,y=Math.sin(th)*r-17*u; const size=(7+rand(seed,i,6)*8)*a;
     p.ellipse(x,y,size,size*1.35,(d)=>C[d>.8?2:d>.47?3:d>.2?4:5],1-u*.6);p.glow(x,y,size*2,C[2],a*.09);
   }
 }},
 {id:'embers',name:'03 · Ballistic embers',draw(p,t,{duration,seed}){
   const u=t/duration;for(let i=0;i<38;i++){const th=rand(seed,i,11)*TAU,s=14+rand(seed,i,12)*42,x=Math.cos(th)*s*u,y=Math.sin(th)*s*u+20*u*u; p.line(x,y,x-Math.cos(th)*4,y-Math.sin(th)*4,C[i%2?3:4],(1-u)**1.5);}
 }},
 {id:'flash',name:'04 · Ignition',draw(p,t,{duration}){const u=t/duration,a=clamp(1-u/.16);p.circle(0,0,12*a,C[5],a);p.glow(0,0,30,C[3],a);}}
]};`;

const portal = `const {hex,rand,clamp,TAU} = fx;
const C=['#352561','#7249bd','#ad78ee','#e2b7ff','#fff1ff'].map(hex);
return {layers:[
 {id:'aura',name:'01 · Violet aura',draw(p,t,{duration}){const u=t/duration,a=Math.sin(Math.PI*u)**.6;p.glow(0,0,51,C[1],a*.5);p.glowRing(0,0,32,12,C[1],a*.5);}},
 {id:'rings',name:'02 · Counter-rotating seals',draw(p,t,{duration}){
   const u=t/duration,a=Math.sin(Math.PI*u)**.6;
   for(let j=0;j<2;j++){const r=28+j*9,rot=u*(j?-1:1)*2;for(let i=0;i<8;i++){const k=i*TAU/8+rot;p.arc(0,0,r,1,k,k+.57,C[2+j],a);}}
   p.ring(0,0,24,1,C[1],a);p.ring(0,0,42,1,C[1],a*.6);
 }},
 {id:'runes',name:'03 · Geometric runes',draw(p,t,{duration}){
   const u=t/duration,a=Math.sin(Math.PI*u)**.7;
   for(let i=0;i<6;i++){const k=i*TAU/6+u*.45,x=Math.cos(k)*33,y=Math.sin(k)*33;p.polyline([[x-2,y-4],[x+3,y],[x-2,y+4],[x,y],[x-2,y-4]],C[3],a);}
   const pts=[];for(let i=0;i<7;i++){const k=i*TAU/3+u*.5;pts.push([Math.cos(k)*21,Math.sin(k)*21]);}p.polyline(pts,C[2],a*.7);
 }},
 {id:'particles',name:'04 · Orbiting motes',draw(p,t,{duration,seed}){
   const u=t/duration,a=Math.sin(Math.PI*u);for(let i=0;i<30;i++){const k=rand(seed,i,1)*TAU+u*(.3+rand(seed,i,2)),r=14+rand(seed,i,3)*32,x=Math.cos(k)*r,y=Math.sin(k)*r;p.dot(x,y,C[3],a);if(i%3===0){p.line(x-1,y,x+1,y,C[4],a);p.line(x,y-1,x,y+1,C[4],a);p.glow(x,y,5,C[2],a*.4);}}
 }}
]};`;

export const PRESETS = Object.freeze([
 {id:'azure-slash',name:'Azure Arc',category:'Slash / Electric',keywords:'베기 참격 전기 번개',descriptionKo:'푸른 초승달 모양의 검기를 따라 에너지 줄기와 번개가 뻗어 나갑니다.',description:'A crescent of blue steel, flowing energy ribbons and branching electric filaments.',source:slash,duration:1.2},
 {id:'electric-impact',name:'Voltaic Impact',category:'Impact / Electric',keywords:'전기 번개 충돌 스파크',descriptionKo:'명중 지점에 섬광이 번쩍이고 갈라진 번개 사이로 금속 불꽃이 튑니다.',description:'A sharp contact flash, fracturing arcs and warm metal sparks.',source:impact,duration:0.8,height:160},
 {id:'ember-bloom',name:'Ember Bloom',category:'Burst / Fire',keywords:'불꽃 화염 폭발',descriptionKo:'겹쳐진 화염 사이로 불씨가 튀고 부드러운 연기가 피어오릅니다.',description:'Layered flame lobes, ballistic embers and soft rising smoke.',source:flame,duration:1.1,height:160},
 {id:'arcane-seal',name:'Astral Seal',category:'Magic / Ritual',keywords:'마법진 마법 봉인',descriptionKo:'룬과 마법진이 서로 반대 방향으로 회전하고 작은 빛이 주위를 맴돕니다.',description:'Counter-rotating runes, precise geometric seals and orbiting motes.',source:portal,duration:1.8},
 {id:'ice-pillar-burst',name:'빙주 파열',category:'Burst / Ice',description:'땅에서 솟은 얼음 기둥이 갈라져 파편으로 흩어집니다.',source:icePillarSource,duration:2,width:224,height:224,fps:24,seed:663,effectControls:icePillarControls},
]);
export function createProject(id='azure-slash') {
  const preset=PRESETS.find(item=>item.id===id); if(!preset)throw new Error(`Unknown preset: ${id}`);
  const params={intensity:1,scale:1,angle:0};
  for(const control of preset.effectControls??[]) params[control.key]=control.default;
  const project={
    schema:SCHEMA,id:preset.id,name:preset.name,source:preset.source,
    width:preset.width??192,height:preset.height??128,fps:preset.fps??30,
    duration:preset.duration,seed:preset.seed??42,loop:false,layers:{},params
  };
  if(preset.effectControls) project.effectControls=structuredClone(preset.effectControls);
  return project;
}
