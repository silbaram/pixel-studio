// Two smokes that are no layer of their own: the exhaust of the jetpack and the violet
// smoke of the shadow flames are drawn as discs among the other solid shapes of their
// effect. Both are under review. They use the drawing of the smoke that keeps coming in
// steady-smoke.js, with what is said there about it, and belong to that family and not
// to the fires.
// The functions up to the runs are also exported with a complete effect as text, so they
// only use their arguments.
import {cycle,fit,mix,P,PF,Rng} from '../../../upstream/src/core/index.js';
import {resolveOptions} from '../../../upstream/src/core/fx.js';
import {Ghosts} from '../../../upstream/src/fx/scifi/_lib.js';
import {meta as jetpack} from '../../../upstream/src/fx/scifi/jetpack.js';
import {meta as shadow} from '../../../upstream/src/fx/shadow/shadow-flames.js';

// `edge` and `groups` as there, and `low` how far below the place where the effect stands
// anything may get. One `round` goes into the length of the loop without a rest, so the
// smoke of the last frame leads into the first.
const plume={as:'plume',near:13,close:.7,full:1,mild:.62,tail:[2,.09,.4],long:1.25,strands:1,wind:[0,1,.15],round:1,roll:0,glow:[0,.3],fade:1,tear:.6,loose:0,few:0,drag:[0,0]};
export const builtInLooks={
  // Driven down by two jets, each a stream of its own, until it slows and opens to the sides.
  'scifi/jetpack':{low:83,edge:[45,28,45],groups:[
    {...plume,big:0,near:7,close:.8,full:.6,mild:.5,tail:[4,.08,.5],long:1.9,wind:[1.6,2,.4],round:2,glow:[.8,.4],fade:.95},
    {...plume,near:9,close:.55,full:.85,mild:.5,tail:[5,.1,.5],long:1.75,strands:2,wind:[3,1,.5],round:1,glow:[.6,.35],fade:.85,tear:.75}]},
  // Off the tips of the flames, in strands that wind round each other as they climb.
  'shadow/shadow-flames':{low:-6,edge:[50,99,50],groups:[
    {...plume,near:9,close:.8,full:0.85,mild:0.55,tail:[5,.12,.45],long:1.7,strands:2,wind:[4.5,1,.8],round:2.4,glow:[.5,.45],fade:0.75,tear:0.55}]}
};

// Held back softly before the lower end of the frame as well.
export function createBuiltInSmoke(createSteadySmoke,drawMasses,tools,look){
  const {max,exp,hypot,cos,sin}=Math,hold=over=>over>-10?over+10-10*(1-exp(-(over+10)/10)):0;
  return createSteadySmoke(null,(p,masses,how)=>drawMasses(p,masses.map(m=>
    ({...m,y:m.y-hold(m.y+max(1,hypot(m.ry*cos(m.tilt),m.rx*sin(m.tilt))*1.15)-look.low)})),how),tools,look);
}
// A puff of the shadow flames `age` seconds after it has left their tips. `r` hands out the
// numbers of the original in its order.
export function shadowPuff(age,life,r){
  const x=r.range(-6,6),turn=r.range(0,6),up=r.range(36,52),mark=(x+6)*3.1+turn*7.7+up;
  const at=s=>{const u=(age-s)/life;return [x+Math.sin(u*4+turn)*5*u,-30-u*up];};
  return {x:at(0)[0],y:at(0)[1],age,life,size:4.1,col:0,big:0,mark,back:at};
}
// The colours of that smoke: the violet of the original, darker the older it is, and the
// light the flames throw on its underside.
export const shadowTones=(C,mix)=>({ramp:[mix(C[3],C[2],.35),mix(C[3],C[2],.75),mix(C[2],C[1],.45),C[1]],ember:C[5],WHITE:C[4]});

// The runs beside the originals, as in steady-runs.js.
function jetRun(settings){
  const {palette,seed,length:L}=resolveOptions(jetpack,settings),F=fit(palette,8),D=jetpack.duration,R=new Rng(seed);
  const g=new Ghosts(D,{box:[-46,-28,46,84]});
  for(const s of [-1,1]){
    for(let i=0;i<26;i++)g.add(R.range(0,D),P.FIRE,s*8+R.range(-1.5,1.5),L*R.range(.55,.85),R.range(-10,10),R.range(70,130),R.range(.22,.4),0,R.range(2.2,3.4),PF.SMOKES|(R.chance(.5)?PF.BIG:0));
    for(let i=0;i<10;i++)g.add(R.range(0,D),P.SMOKE,s*8+R.range(-3,3),L+R.range(2,8),s*R.range(0,14),R.range(40,80),R.range(1.1,1.6),0,R.range(3,5),PF.BIG);
    for(let i=0;i<10;i++)g.add(R.range(0,D),P.SPARK,s*8+R.range(-1,1),L*R.range(.3,.7),s*R.range(-40,60),R.range(80,200),R.range(.2,.45));
    for(let i=0;i<5;i++)g.add(R.range(0,D),P.EMBER,s*8+R.range(-2,2),L*R.range(.6,1),s*R.range(10,40),R.range(20,60),R.range(.6,1.1),F[4],R.range(.8,1.6));
  }
  return t=>g.at(t).list.filter(q=>q.k===P.SMOKE);
}
function shadowRun(settings){
  const {seed}=resolveOptions(shadow,settings);
  return t=>{
    const puffs=[];
    cycle(t,shadow.duration,14,seed+1,r=>r.range(1.2,1.9),(age,life,r)=>puffs.push(shadowPuff(age,life,r)));
    return puffs;
  };
}
export const builtInRuns={'scifi/jetpack':jetRun,'shadow/shadow-flames':shadowRun};
export const shadowColours=settings=>shadowTones(fit(resolveOptions(shadow,settings).palette,8),mix);
// The discs the original draws of one puff of the exhaust.
export function discsOf({x,y,life,max,size,flag}){
  const age=1-life/max,r=size*(.65+Math.min(1,age*2.5)*.45+age*(flag&PF.BIG?.5:.4));
  return [[x,y,r],[x+r*.05,y+r*.06,r*.74],[x-r*.22,y-r*.3,r*.5]];
}
