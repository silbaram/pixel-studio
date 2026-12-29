// What two fires hold at a time, run beside the original. The original meteor keeps its
// particles to itself, and the breath works its puffs out on the spot, so the drawings
// under review take them from here. Every number is the original's and comes from its
// generator in the same order. The tests hold each run against the original.
import {B,Bits,Blazes,clamp,ease,fit,hex,mix,P,Particles,PF,rgb,Rng,scale,TAU,WHITE} from '../../../upstream/src/core/index.js';
import {resolveOptions} from '../../../upstream/src/core/fx.js';
import {drift,hotFirst,looped,noiseFor} from '../../../upstream/src/fx/fire/_lib.js';
import {meta as meteor} from '../../../upstream/src/fx/fire/meteor.js';
import {meta as breath} from '../../../upstream/src/fx/fire/fire-breath.js';
import {meta as tornado} from '../../../upstream/src/fx/fire/fire-tornado.js';

const HIT=.62,FROM=[-112,-142];
export function meteorRun(settings){
  const o=resolveOptions(meteor,settings),H=hotFirst(fit(o.palette,9));
  const c=hex(o.stone),st={light:mix(scale(c,1.35),WHITE,.08),body:c,shade:scale(c,.64),dust:mix(scale(c,1.2),rgb(150,140,150),.3)};
  const len=Math.hypot(...FROM),ux=-FROM[0]/len,uy=-FROM[1]/len;
  const pos=t=>{
    const k=ease.inQuad(clamp(t/HIT))*.35+clamp(t/HIT)*.65;
    return [FROM[0]*(1-k),FROM[1]*(1-k)];
  };
  let state;
  function start(){
    const R=new Rng(o.seed),floor=()=>0,run={R,t:0,frame:0,hit:false,last:pos(0),bits:new Bits({ground:floor})};
    run.ps=new Particles({rng:R,ground:floor,onLand:(x,y)=>run.blazes.add(x,y-.25,R.range(.9,1.6),R.range(.5,.85))});
    run.blazes=new Blazes(run.ps);
    state=run;
  }
  function step(dt){
    const {R,ps,bits,blazes}=state,t=state.t+=dt;
    if(t<HIT){
      const [x,y]=pos(t),vx=(x-state.last[0])/dt,vy=(y-state.last[1])/dt;
      state.last=[x,y];
      for(let i=0;i<3;i++){
        if(!R.chance(.8*dt*60))continue;
        ps.spawn(P.FIRE,x-ux*R.range(2,8)+R.range(-3,3),y-uy*R.range(2,8)+R.range(-3,3),vx*.15+R.range(-20,20),vy*.15+R.range(-30,10),R.range(.3,.6),0,R.range(3,6),0,R.chance(.65)?PF.SMOKES|PF.BIG:0);
      }
      if(R.chance(.6*dt*60))ps.spawn(P.SPARK,x,y,vx*.35+R.range(-80,80),vy*.35+R.range(-80,40),R.range(.2,.5));
      if(R.chance(.3*dt*60))ps.spawn(P.EMBER,x,y,vx*.1+R.range(-30,30),vy*.1+R.range(-40,0),R.range(.8,1.6),H[3],R.chance(.2)?2:1);
    }else if(!state.hit){
      state.hit=true;
      for(let i=0;i<34;i++){
        const a=-Math.PI/2+R.range(-1.3,1.3)+.25,sp=R.range(50,210);
        ps.spawn(P.FIRE,R.range(-6,6),-R.range(2,10),Math.cos(a)*sp,Math.sin(a)*sp*.75-30,R.range(.5,1.1),0,R.range(5,9),0,R.chance(.5)?PF.SMOKES|PF.BIG:0);
      }
      for(let i=0;i<9;i++)ps.spawn(P.FIRE,R.range(-6,6),-6,R.range(-14,14),-R.range(130,220),R.range(.8,1.2),0,R.range(6,8.5),R.range(0,.12),PF.SMOKES|PF.BIG);
      for(let i=0;i<20;i++){
        const a=R.range(-Math.PI,0),d=R.range(4,18);
        ps.spawn(P.SMOKE,Math.cos(a)*d,-R.range(6,24),Math.cos(a)*R.range(10,40),-R.range(30,110),R.range(1.8,2.8),0,R.range(8,12),R.range(.15,.5),PF.BIG);
      }
      for(let i=0;i<16;i++){
        const s=R.sign();
        ps.spawn(P.SMOKE,s*R.range(4,18),-R.range(1,5),s*R.range(60,130)+10,-R.range(2,12),R.range(1.2,2),st.dust,R.range(5,8),R.range(0,.06),PF.BIG);
      }
      for(let i=0;i<90;i++){
        const a=-Math.PI/2+R.range(-1.3,1.3)+.15,sp=R.range(100,300);
        ps.spawn(P.SPARK,0,-4,Math.cos(a)*sp,Math.sin(a)*sp,R.range(.2,.7));
      }
      for(let i=0;i<36;i++){
        const a=R.range(0,TAU),sp=R.range(40,150);
        ps.spawn(P.EMBER,Math.cos(a)*8,-8+Math.sin(a)*6,Math.cos(a)*sp,Math.sin(a)*sp-70,R.range(1.2,2.6),H[3]);
      }
      for(let i=0;i<10;i++){
        const a=-Math.PI/2+R.range(-1,1.05),sp=R.range(130,240);
        ps.spawn(P.BRAND,0,-6,Math.cos(a)*sp,Math.sin(a)*sp,R.range(.7,1.3));
      }
      for(let i=0;i<28;i++)
        bits.add({kind:B.CHUNK,x:R.range(-8,8),y:-3,vx:R.range(-80,110),vy:-R.range(140,340),g:1,drag:.4,bounce:.3,life:R.range(1.8,2.8),a:R.range(0,TAU),va:R.range(-16,16),s:R.int(1,3),ramp:[0]});
      for(let i=0;i<80;i++){
        const u=R.range(-1,1),a=-Math.PI/2+u*.7+.15,sp=R.range(90,270)*(1-.4*Math.abs(u));
        ps.spawn(P.GRIT,u*6,-1,Math.cos(a)*sp,Math.sin(a)*sp,R.range(1.2,2.2),R.pick([st.light,st.body,st.body,st.shade]),R.chance(.45)?2:1);
      }
    }
    bits.update(dt);
    for(const b of bits.list)if(b.rest&&!b.dusted){
      b.dusted=true;
      for(let i=0;i<3;i++)ps.spawn(P.DUST,b.x+R.range(-1.5,1.5),-.5,R.sign()*R.range(8,35),-R.range(2,18),R.range(.3,.6),st.dust,R.range(1.3,2.6));
    }
    blazes.update(dt);
    ps.update(dt);
  }
  return goal=>{
    const frame=Math.round(goal*30);
    if(!state||frame<state.frame)start();
    for(;state.frame<frame;state.frame++)for(let i=0;i<4;i++)step(1/30/4);
    return {list:state.ps.list,H,t:state.t};
  };
}

// The puffs of the breath as [age, x, y, make], the oldest first.
export function breathRun(settings){
  // A layer's own `speed` is its playback speed, not the 320 px/s of the stream.
  const {palette,seed:S}=resolveOptions(breath,settings),{spread:A,speed:V}=breath.options,H=hotFirst(fit(palette,9)),D=breath.duration,NL=noiseFor(D);
  const roar=t=>.85+.15*NL(t,3,S+1),sway=t=>NL(t,1.3,S+2)*.05;
  return t=>{
    const fire=[];
    looped(t,D,260,S+100,r=>{
      const e=r.range(-1,1),fl=r.range(.42,.8)*(1-.3*Math.abs(e)),sm=r.chance(.2+.4*Math.abs(e));
      return {e,sp:r.range(.75,1.1),fl,sm,sl:r.range(.5,.85),s:r.range(3,5.2),f:r.next(),ox:r.range(4,10),life:fl};
    },(q,age)=>{
      const tb=t-age,a=q.e*A+sway(tb)-.04,v=V*q.sp*roar(tb),[x,y]=drift(q.ox,q.e*1.5,Math.cos(a)*v,Math.sin(a)*v,age,0,-100,2,2.4);
      fire.push([age,x,y,q]);
    });
    fire.sort((a,b)=>b[0]-a[0]);
    return {fire,H};
  };
}

// The funnel of the tornado: its spine, its width and how far its surface has turned.
export function tornadoRun(settings){
  const {palette,seed:S,height:HT}=resolveOptions(tornado,settings),H=hotFirst(fit(palette,9)),D=tornado.duration,NL=noiseFor(D);
  return t=>{
    const ph=t/D;
    return {H,S,HT,ph,fl:.85+.15*NL(t,7,S+1),cx:v=>3.2*Math.sin(v*4.2-ph*TAU*2)*v+2*Math.sin(ph*TAU)*v,
      rad:v=>3.5+15*Math.pow(v,1.35),spin:v=>ph*TAU*3+v*5.5};
  };
}
