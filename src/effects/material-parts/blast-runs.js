// The fire two explosions throw out, the grenade and the barrel, run beside the original,
// which keeps its particles to itself. Every number is the original's and comes from its
// generator in the same order. The tests hold each run against the original.
// A fire is taken for what has made it, the blast, and not for its size or the time it is
// seen. What spits from the seam of the lid before, what falls off a burning brand and what
// burns on the floor is none of it. Once it is out a fire asks for no more numbers, so
// from the blast on nothing else has to be run.
import {fit,P,Particles,PF,Rng,smooth,TAU} from '../../../upstream/src/core/index.js';
import {resolveOptions} from '../../../upstream/src/core/fx.js';
import {cull,fireRamp} from '../../../upstream/src/fx/explosions/_lib.js';
import {meta as grenade} from '../../../upstream/src/fx/explosions/grenade.js';
import {meta as barrel} from '../../../upstream/src/fx/explosions/barrel-explosion.js';

const STEP=1/30/4;
// `before` is one step until the blast at the time `blow`, `blast` throws the fire out.
// The flash hides it for its first frames, and for so long the original stays.
function run(meta,settings,{blow,flash,start,before,blast}){
  const {seed,palette}=resolveOptions(meta,settings),ramp=fireRamp(fit(palette,8));
  const {size:[W,H],origin:[OX,OY]}=meta,frame=[3-OX,3-OY,W-OX-3,H-OY-3];
  let state;
  function begin(){
    const R=new Rng(seed);
    state={R,ps:new Particles({rng:R,ground:()=>0}),t:0,frame:0,blown:false,...start?.()};
  }
  function step(){
    const {R,ps}=state,t=state.t+=STEP;
    if(!state.blown){
      before(state,t,STEP);
      if(t>=blow){
        const from=ps.list.length;
        state.blown=true;
        blast(R,ps,state);
        ps.list=ps.list.slice(from).filter(q=>q.k===P.FIRE);
      }
    }
    ps.update(STEP);
    if(state.blown)ps.list=ps.list.filter(q=>q.k===P.FIRE);
    cull(ps,...frame);
  }
  return goal=>{
    const wanted=Math.round(goal*30);
    if(!state||wanted<state.frame)begin();
    for(;state.frame<wanted;state.frame++)for(let i=0;i<4;i++)step();
    const shown=state.blown&&state.t-blow>=flash;
    return {fires:shown?state.ps.list.filter(q=>q.delay<=0):[],ramp,at:state.g?.x??0};
  };
}

const RB=6.2,FUSED=1.62;
const grenadeRun=settings=>run(grenade,settings,{
  blow:FUSED,flash:.07,start:()=>({g:{x:-140,y:-70,vx:168,vy:-150,a:0,va:-9,rest:false}}),
  before({R,ps,g},t,dt){
    if(!g.rest){
      g.vy+=900*dt;g.x+=g.vx*dt;g.y+=g.vy*dt;
      if(g.y>=-RB&&g.vy>0){
        g.y=-RB;
        if(g.vy>90){
          for(let i=0;i<4;i++)ps.spawn(P.DUST,g.x+R.range(-2,2),-.5,R.sign()*R.range(10,40),-R.range(4,16),R.range(.3,.6),0,R.range(1.5,2.6));
          for(let i=0;i<3;i++)ps.spawn(P.SPARK,g.x,-1,R.range(-60,60),-R.range(40,120),R.range(.08,.16));
          g.vy=-g.vy*.36;g.vx*=.8;
        }else g.vy=0;
      }
      if(g.y>=-RB-.01&&g.vy===0){
        g.vx-=g.vx*2.4*dt;g.va=-g.vx/RB;
        if(Math.abs(g.vx)<3){g.rest=true;g.vx=0;}
      }
      g.a+=g.va*dt;
    }
    const x=g.x+Math.sin(g.a)*10.4,y=g.y-Math.cos(g.a)*10.4,hurry=smooth(FUSED-.5,FUSED,t);
    if(R.chance((24+50*hurry)*dt))ps.spawn(P.SPARK,x,y,R.range(-50,50),-R.range(30,110),R.range(.08,.2));
    if(R.chance(9*dt))ps.spawn(P.VAPOUR,x,y-1,R.range(-4,4),-R.range(10,20),R.range(.5,.9),0,R.range(1.2,2));
  },
  blast(R,ps,{g:{x}}){
    for(let i=0;i<38;i++){
      const a=R.range(-Math.PI+.04,-.04),sp=R.range(380,640);
      ps.spawn(P.MOTE,x,-5,Math.cos(a)*sp,Math.sin(a)*sp,R.range(.12,.26),R.pick([1,1,1]),R.range(.6,.9));
    }
    for(let i=0;i<60;i++){
      const a=R.range(0,TAU),sp=R.range(140,360);
      ps.spawn(P.SPARK,x,-5,Math.cos(a)*sp,Math.sin(a)*sp-60,R.range(.2,.55));
    }
    for(let i=0;i<4;i++)ps.spawn(P.FIRE,x+R.range(-2,2),-5+R.range(-2,2),R.range(-15,15),R.range(-30,-8),R.range(.16,.26),0,R.range(6,8));
    for(let i=0;i<16;i++){
      const a=R.range(-Math.PI-.2,.2),d=R.range(0,6),sp=R.range(40,150);
      ps.spawn(P.FIRE,x+Math.cos(a)*d,-5+Math.sin(a)*d,Math.cos(a)*sp,Math.sin(a)*sp*.8-30,R.range(.45,.9),0,R.range(3.5,7),0,R.chance(.5)?PF.SMOKES:0);
    }
  }
});

const BH=22,BLOW=.8;
const barrelRun=settings=>run(barrel,settings,{
  blow:BLOW,flash:.08,
  before({R,ps},t,dt){
    const k=t/BLOW;
    if(R.chance((6+30*k*k)*dt)){
      const s=R.sign();
      ps.spawn(P.FIRE,s*R.range(4,7),-BH+1,s*R.range(20,60),-R.range(20,60),R.range(.15,.3),0,R.range(1.5,3));
      ps.spawn(P.SPARK,s*6,-BH+1,s*R.range(40,140),-R.range(20,120),R.range(.1,.25));
    }
    if(R.chance(10*dt))ps.spawn(P.SMOKE,R.range(-5,5),-BH,R.range(-8,8),-R.range(15,35),R.range(.8,1.3),0,R.range(2.5,4));
  },
  blast(R,ps){
    const y=-BH*.5;
    for(let i=0;i<5;i++)ps.spawn(P.FIRE,R.range(-3,3),y+R.range(-3,3),R.range(-20,20),R.range(-40,-10),R.range(.18,.28),0,R.range(9,12));
    for(let i=0;i<30;i++){
      const a=R.range(-Math.PI-.15,.15),d=R.range(0,8),sp=R.range(50,190);
      ps.spawn(P.FIRE,Math.cos(a)*d,y+Math.sin(a)*d,Math.cos(a)*sp,Math.sin(a)*sp*.8-40,R.range(.55,1.05),0,R.range(5,10),0,R.chance(.5)?PF.SMOKES|PF.BIG:0);
    }
    for(let i=0;i<12;i++)ps.spawn(P.FIRE,R.range(-6,6),y-R.range(0,10),R.range(-14,14),-R.range(170,300),R.range(.7,1.15),0,R.range(6,10),R.range(0,.12),R.chance(.7)?PF.SMOKES|PF.BIG:0);
  }
});
export const blastRuns={'explosions/grenade':grenadeRun,'explosions/barrel-explosion':barrelRun};
// What the original draws of one of these fires in the pass of its solid shapes: the
// place and the size of up to four circles, or of the one disc that is left at the end.
export function ballsOf({x,y,life,max,size}){
  const age=1-life/max,r=size*(.55+.45*Math.min(1,age*7))*(1-age*.55);
  return [[x,y,r],[x-r*.16,y-r*.22,r*.78],[x,y-r*.9,r*.42],[x-r*.28,y-r*.34,r*.36]];
}
