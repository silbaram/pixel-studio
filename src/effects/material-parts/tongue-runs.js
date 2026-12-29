// What the fires of the third bundle hold at a time, run beside the original as in
// fire-runs.js: these originals keep their flames to themselves. Every number is the
// original's and comes from its generator in the same order. The tests hold each run
// against the original.
import {B,Bits,clamp,ease,fit,hex,mix,noise,P,Particles,PF,rgb,Rng,scale,smooth,TAU,WHITE} from '../../../upstream/src/core/index.js';
import {resolveOptions} from '../../../upstream/src/core/fx.js';
import {hotFirst} from '../../../upstream/src/fx/fire/_lib.js';
import {meta as ring} from '../../../upstream/src/fx/fire/fire-ring.js';
import {meta as pillar} from '../../../upstream/src/fx/fire/flame-pillar.js';

// The flames of the ring that burn at the time `t`, the far ones first, and how far each has
// come up.
export function ringRun(settings){
  const o=resolveOptions(ring,settings),H=hotFirst(fit(o.palette,9)),REACH=o.reach,R=new Rng(o.seed),SY=.2,CHARGE=.32,SPREAD=.75;
  const reachedAt=d=>CHARGE+SPREAD*(1-Math.cbrt(1-Math.min(1,d/REACH))),sites=[];
  for(let r=10;r<=REACH;r+=9){
    const per=TAU*Math.sqrt((r*r+(r*SY)**2)/2),n=Math.max(5,Math.round(per/8.5));
    for(let k=0;k<n;k++){
      const a=((k+R.range(.15,.85))/n)*TAU,rr=r+R.range(-3,3),q=Math.min(1,rr/REACH);
      sites.push({x:Math.cos(a)*rr,y:Math.sin(a)*rr*SY,back:Math.sin(a)<0,t0:reachedAt(rr)+R.range(0,.04),life:(.3+1*q*q)*R.range(.85,1.2),h:R.range(9,15)*(.6+.55*q),w:R.range(1.8,2.7)*(.75+.3*q),n:R.int(0,1e5)});
    }
  }
  sites.sort((a,b)=>a.y-b.y);
  return (t,back)=>{
    const list=[];
    for(const s of sites){
      const age=t-s.t0;
      if(s.back!==back||age<0||age>s.life)continue;
      const u=age/s.life,rise=ease.outBack(clamp(age/.08),2),fade=1-Math.pow(Math.max(0,(u-.1)/.9),1.3);
      const now=s.h*rise*fade*(.85+.15*noise(t*3.3,s.n))*(1+.5*Math.max(0,noise(t*2.6,s.n+70)-.55));
      if(now>=1)list.push({...s,age,rise});
    }
    return {list,H,reach:REACH,flat:SY};
  };
}

// All that flies up with the pillar. The fire is one of the kinds in its list, and the
// chances of all the others come from the same generator.
export function pillarRun(settings){
  const o=resolveOptions(pillar,settings),H=hotFirst(fit(o.palette,9)),HMAX=o.height,c=hex(o.stone),floor=()=>0,S=o.seed*13;
  const st={light:mix(scale(c,1.35),WHITE,.08),body:c,shade:scale(c,.64),dust:mix(scale(c,1.2),rgb(150,140,150),.3)};
  const ERUPT=.55,RISE=.12,FALL=1.95,GONE=2.45;
  const height=t=>t<ERUPT?0:t<ERUPT+RISE?HMAX*ease.outCubic((t-ERUPT)/RISE):t<FALL?HMAX*(1+.05*noise(t*3,S)):HMAX*(1-ease.inQuad(clamp((t-FALL)/(GONE-FALL))));
  const width=t=>t<ERUPT?0:t<FALL?12*(1+.45*Math.exp(-(t-ERUPT)*7))*(.94+.06*noise(t*9,S+1)):12*(1-smooth(FALL,GONE,t))+1.5*(1-smooth(GONE-.1,GONE,t));
  let state;
  function start(){
    const R=new Rng(o.seed),cracks=[],run={R,t:0,frame:0,erupted:false,cracks,ps:new Particles({rng:R,ground:floor}),bits:new Bits({ground:floor})};
    const crack=(x,y,a,len,t0)=>{
      const pts=[[x,y]];
      for(let d=0;d<len;d+=2){a+=R.range(-.55,.55);x+=Math.cos(a)*2;y+=Math.sin(a)*.76;pts.push([x,y]);}
      cracks.push({pts,t0,grow:R.range(.22,.36)});
      return pts;
    };
    for(let i=0;i<9;i++){
      const a=(i/9)*TAU+R.range(-.25,.25),pts=crack(R.range(-1,1),R.range(-.3,.3),a,R.range(20,40),R.range(0,.16));
      const j=3+R.int(0,pts.length-6);
      if(pts.length>8)crack(pts[j][0],pts[j][1],a+R.sign()*R.range(.5,1),R.range(6,14),.18+R.range(0,.15));
    }
    state=run;
  }
  function step(dt){
    const {R,ps,bits,cracks}=state,t=state.t+=dt;
    if(t<ERUPT&&R.chance(.6*dt*60*smooth(.15,ERUPT,t)))ps.spawn(P.FIRE,R.range(-5,5),-1,R.range(-6,6),-R.range(20,45),R.range(.15,.3),0,R.range(1,2.2));
    if(t<ERUPT&&R.chance(.5*dt*60*smooth(0,ERUPT,t))){
      const c=R.pick(cracks),i=R.int(0,Math.floor(c.pts.length*clamp((t-c.t0)/c.grow))-1);
      if(i>=0){
        const [x,y]=c.pts[i];
        if(R.chance(.5))ps.spawn(P.FIRE,x,y-1,R.range(-5,5),-R.range(15,35),R.range(.15,.3),0,R.range(.8,1.6));
        else ps.spawn(P.EMBER,x,y-1,R.range(-15,15),-R.range(30,70),R.range(.5,1),H[3],1);
      }
    }
    if(!state.erupted&&t>=ERUPT){
      state.erupted=true;
      for(let i=0;i<70;i++){
        const a=-Math.PI/2+R.range(-1.1,1.1),sp=R.range(100,260);
        ps.spawn(P.SPARK,R.range(-4,4),-2,Math.cos(a)*sp,Math.sin(a)*sp,R.range(.25,.7));
      }
      for(let i=0;i<18;i++)bits.add({kind:B.CHUNK,x:R.range(-6,6),y:-2,vx:R.range(-110,110),vy:-R.range(150,330),g:1,drag:.4,bounce:.3,life:R.range(1.6,2.4),a:R.range(0,TAU),va:R.range(-16,16),s:R.int(1,3),ramp:[0]});
      for(let i=0;i<60;i++){
        const a=-Math.PI/2+R.range(-.9,.9),sp=R.range(80,260);
        ps.spawn(P.GRIT,R.range(-5,5),-1,Math.cos(a)*sp,Math.sin(a)*sp,R.range(1,1.8),R.pick([st.light,st.body,st.body,st.shade]),R.chance(.4)?2:1);
      }
      for(let i=0;i<14;i++){
        const s=R.sign();
        ps.spawn(P.SMOKE,s*R.range(2,10),-R.range(1,4),s*R.range(40,110),-R.range(2,10),R.range(1,1.8),st.dust,R.range(4,7),R.range(0,.06),PF.BIG);
      }
    }
    const h=height(t),w=width(t);
    if(t>ERUPT&&t<GONE&&h>4){
      if(R.chance(.9*dt*60)){
        const s=R.sign(),y=-R.range(4,h*.9);
        ps.spawn(P.FIRE,s*w*R.range(.7,1.1),y,s*R.range(15,40),-R.range(30,70),R.range(.25,.5),0,R.range(1.6,3.2),0,R.chance(.35)?PF.SMOKES:0);
      }
      if(R.chance(.7*dt*60))ps.spawn(P.FIRE,R.range(-w,w),-h+R.range(0,6),R.range(-20,20),-R.range(30,80),R.range(.35,.7),0,R.range(3,5.5),0,R.chance(.6)?PF.SMOKES|(t<FALL-.3?PF.BIG:0):0);
      if(t<FALL&&R.chance(.5*dt*60))ps.spawn(P.EMBER,R.range(-w,w)*.6,-h+4,R.range(-60,60),-R.range(50,110),R.range(.7,1.3),H[3],R.chance(.2)?2:1);
    }
    if(t>=FALL&&t<GONE-.1&&R.chance(1.6*dt*60))ps.spawn(P.FIRE,R.range(-w-2,w+2),-h-R.range(0,8),R.range(-30,30),-R.range(10,50),R.range(.4,.75),0,R.range(3.5,6.5),0,PF.SMOKES);
    bits.update(dt);
    for(const b of bits.list)if(b.rest&&!b.dusted){
      b.dusted=true;
      for(let i=0;i<3;i++)ps.spawn(P.DUST,b.x+R.range(-1.5,1.5),-.5,R.sign()*R.range(8,35),-R.range(2,18),R.range(.3,.6),st.dust,R.range(1.3,2.6));
    }
    ps.update(dt);
  }
  return goal=>{
    const frame=Math.round(goal*30);
    if(!state||frame<state.frame)start();
    for(;state.frame<frame;state.frame++)for(let i=0;i<4;i++)step(1/30/4);
    return {list:state.ps.list,H,t:state.t};
  };
}
