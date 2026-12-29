// The smoke of five shots and flights, run beside the original. The original keeps
// its smoke to itself and a layer only gets the finished cloud, so the drawings under
// review take the puffs, with their age and their speed, from here. Every number is
// the original's and comes from its generator in the same order: what the sparks, the
// fire and the rocks draw in between is passed over. The tests hold each run against
// the original, puff by puff.
import {clamp,ease,fit,mix,rng,Rng,smooth,TAU,wrap} from '../../../upstream/src/core/index.js';
import {resolveOptions} from '../../../upstream/src/core/fx.js';
import {Smoke} from '../../../upstream/src/fx/projectiles/_lib.js';
import {meta as pistol} from '../../../upstream/src/fx/projectiles/muzzle-pistol.js';
import {meta as shotgun} from '../../../upstream/src/fx/projectiles/muzzle-shotgun.js';
import {meta as smg} from '../../../upstream/src/fx/projectiles/muzzle-smg.js';
import {meta as missile} from '../../../upstream/src/fx/projectiles/homing-missile.js';
import {meta as flare} from '../../../upstream/src/fx/projectiles/flare.js';

const pass=(R,n)=>{while(n--)R.next();};
// A spark or an ember draws its way, its speed, its life and its seed.
const SPARK=4;
// Starts over on a step back and otherwise goes on, four steps a frame.
function steady(start){
  let state,frame;
  return goal=>{
    if(!state||goal<frame){state=start();frame=0;}
    for(;frame<goal;frame++)for(let i=0;i<4;i++)state.update(1/30/4);
    return state;
  };
}
// The smoke of a gun is all there from the start. `heat` is what the flash still gives it.
const gun=(start,heat)=>o=>{
  const F=fit(o.palette,9),SM=fit(o.smoke,7),WR=[SM[0],mix(F[1],SM[1],.5),mix(F[2],SM[2],.4),F[3],F[4],F[5],F[7]];
  const at=steady(()=>{
    const R=new Rng(o.seed),state={smoke:new Smoke(R),t:0};
    start(R,state.smoke,-o.height);
    state.update=dt=>{state.t+=dt;state.smoke.update(dt);};
    return state;
  });
  return goal=>{
    const {smoke,t}=at(Math.round(goal*30)),shades=smoke.puffs(),w=heat(t+.008);
    for(const q of shades)q.w*=w;
    return {puffs:smoke.list,shades,SM,WR,t,at:[2,-o.height]};
  };
};

const pistolSmoke=gun((R,smoke,MY)=>{
  pass(R,2+(6+5)*SPARK);
  for(let i=0;i<3;i++)smoke.add({x:3,y:MY,vx:R.range(70,120),vy:R.range(-12,6),r0:1.6,r1:R.range(4.5,6),life:R.range(.8,1.05),a:.55,drag:3.5,rise:10,warm:.9,delay:i*.012});
  for(let i=0;i<14;i++){
    const k=i/13;
    smoke.add({x:2,y:MY,vx:115-75*k+R.range(-12,12),vy:-6-10*k+R.range(-5,5),r0:1.4,r1:(3.6+k*2.6)*R.range(.75,1.25),life:1.15+k*.3,a:.62,
      b:R.range(.85,1),drag:2.2,rise:6,curl:-4.4+k*1.8+R.range(-.5,.5),grow:1.6,warm:.7,delay:.02+i*.022});
  }
  smoke.add({x:-7,y:MY-2,vx:-6,vy:-18,r0:1.2,r1:4,life:1.05,a:.4,rise:8,delay:.03});
},t=>.4+Math.exp(-t/.035));

const shotgunSmoke=gun((R,smoke,MY)=>{
  // The shape of the flash and ten pellets before the sparks.
  pass(R,32+10*3+(16+7)*SPARK);
  for(let i=0;i<26;i++){
    const a=R.range(-.45,.35),sp=R.range(60,230)*(i<8?1.15:.8);
    smoke.add({x:4+R.range(0,4),y:MY+R.range(-1.5,1.5),vx:Math.cos(a)*sp,vy:Math.sin(a)*sp,r0:R.range(2.5,3.5),r1:R.range(7,12.5),life:R.range(2.1,2.9),
      a:R.range(.55,.72),b:R.range(.9,1),drag:R.range(2.6,3.6),rise:R.range(9,15),grow:R.range(1.8,2.8),warm:1,delay:R.range(0,.04)});
  }
  for(let i=0;i<6;i++)smoke.add({x:2,y:MY,vx:R.range(15,50),vy:-R.range(10,25),r0:1.5,r1:R.range(4,6),life:R.range(1.8,2.4),a:.5,b:1,drag:2,rise:10,
    curl:-R.range(1.5,3),warm:.6,delay:.08+i*.05});
},t=>.25+Math.exp(-t/.05)*1.2);

const FLY=1.15,PATH=[[-130,-22],[-114,-110],[-30,-120],[0,0]];
const flown=t=>Math.pow(clamp(t/FLY),1.45);
const along=u=>{
  const v=1-u,a=v*v*v,b=3*v*v*u,c=3*v*u*u,d=u*u*u;
  return [a*PATH[0][0]+b*PATH[1][0]+c*PATH[2][0]+d*PATH[3][0],a*PATH[0][1]+b*PATH[1][1]+c*PATH[2][1]+d*PATH[3][1]];
};
const heading=u=>{
  const v=1-u,d=i=>3*v*v*(PATH[1][i]-PATH[0][i])+6*v*u*(PATH[2][i]-PATH[1][i])+3*u*u*(PATH[3][i]-PATH[2][i]);
  return Math.atan2(d(1),d(0));
};
function missileSmoke(o){
  const F=fit(o.palette,9),SM=fit(o.smoke,7),WR=[SM[0],mix(F[1],SM[1],.5),mix(F[2],SM[2],.4),F[3],F[4],F[6],F[7]];
  const at=steady(()=>{
    const R=new Rng(o.seed),smoke=new Smoke(R),state={smoke,t:0};
    let emit=0,hit=false;
    for(let i=0;i<6;i++)smoke.add({x:PATH[0][0]+2,y:PATH[0][1]+2,vx:R.range(-30,20),vy:R.range(-10,15),r0:2,r1:R.range(5,7.5),life:R.range(1.2,1.8),a:.6,warm:1,rise:8});
    const blast=()=>{
      // The fire, its tongues, the sparks and embers, the rocks and the grit.
      pass(R,26*6+5*7+(70+22)*SPARK+16*7+60*6);
      for(let i=0;i<18;i++){
        const a=R.range(Math.PI*1.15,Math.PI*1.85),sp=R.range(20,90);
        smoke.add({x:Math.cos(a)*4,y:-6+Math.sin(a)*4,vx:Math.cos(a)*sp*.7,vy:Math.sin(a)*sp-45*(i/18),r0:3,r1:R.range(8,14),life:R.range(1.7,2.2),a:.62,b:.88,warm:1,
          rise:30+i*2,drag:1.8,delay:R.range(.05,.35)});
      }
      for(let i=0;i<12;i++){
        const s=R.sign();
        smoke.add({x:s*R.range(0,6),y:-3,vx:s*R.range(60,150),vy:-R.range(3,12),r0:2.5,r1:R.range(6,9),life:R.range(1.1,1.7),a:.5,b:.75,warm:.3,rise:6,drag:3});
      }
    };
    state.update=dt=>{
      const t=state.t+=dt;
      if(t<FLY){
        const u=flown(t),[x,y]=along(u),h=heading(u),cx=Math.cos(h),cy=Math.sin(h),[px,py]=along(flown(Math.max(0,t-dt)));
        for(emit+=Math.hypot(x-px,y-py)/1.5;emit>1;emit--){
          const f=(emit-1)/Math.max(1e-6,Math.hypot(x-px,y-py)/1.5),ex=x+(px-x)*f,ey=y+(py-y)*f;
          smoke.add({x:ex-cx*7+R.range(-.6,.6),y:ey-cy*7+R.range(-.6,.6),vx:-cx*R.range(10,30)+R.range(-6,6),vy:-cy*R.range(10,30)+R.range(-6,6),
            r0:1.4,r1:R.range(3.5,6),life:R.range(1.5,2.3),a:.5,b:.9,warm:.8,rise:4,drag:3,grow:1.2});
        }
        if(R.chance(.35))pass(R,SPARK);
      }else if(!hit){hit=true;blast();}
      smoke.update(dt);
    };
    return state;
  });
  return goal=>{
    const {smoke,t}=at(Math.round(goal*30));
    return {puffs:smoke.list,shades:smoke.puffs(),SM,WR,t,at:[0,-6]};
  };
}

const RISE=.85,BURN=3.1;
function flareSmoke(o){
  const C=fit(o.palette,8),SM=fit(o.smoke,7),WR=[C[0],C[1],mix(C[2],SM[2],.45),mix(C[3],SM[3],.35),C[4],C[5],C[6]],H=o.height;
  const rise=t=>[Math.sin(t*3)*2*(t/RISE),-H*ease.outCubic(clamp(t/RISE))];
  const star=t=>{
    const u=t-RISE;
    return [Math.sin(u*1.6)*3+rise(RISE)[0],-H+u*9+Math.sin(u*2.3)*1.5];
  };
  const at=steady(()=>{
    const R=new Rng(o.seed),smoke=new Smoke(R),state={smoke,t:0};
    let burst=false,emit=0,drip=0;
    for(let i=0;i<5;i++)smoke.add({x:R.range(-3,3),y:-2,vx:R.range(-25,25),vy:-R.range(5,20),r0:2,r1:R.range(4,6),life:R.range(1,1.6),a:.5,warm:.8,rise:6});
    state.update=dt=>{
      const t=state.t+=dt;
      if(t<RISE){
        const [x,y]=rise(t),[px,py]=rise(Math.max(0,t-dt));
        for(emit+=Math.hypot(x-px,y-py)/1.5;emit>1;emit--)
          smoke.add({x:x+R.range(-.6,.6),y:y+4,vx:R.range(-6,6),vy:R.range(0,8),r0:1.3,r1:R.range(3,4.8),life:R.range(1.4,2.1),a:.5,b:.95,warm:.9,rise:3,drag:2,grow:1.4});
        if(R.chance(.5))pass(R,SPARK);
      }else if(!burst){
        burst=true;
        const [x,y]=star(t);
        pass(R,30*SPARK);
        for(let i=0;i<10;i++)smoke.add({x:x+R.range(-3,3),y:y+R.range(-3,3),vx:R.range(-40,40),vy:R.range(-40,10),r0:2.5,r1:R.range(6,9),life:R.range(1.6,2.4),a:.55,warm:1,rise:10,drag:2.5});
      }else if(t<RISE+BURN){
        const [x,y]=star(t),k=(t-RISE)/BURN,power=1-smooth(.75,1,k);
        // What drips off the star also draws where it lets go.
        for(drip+=dt*26*power;drip>1;drip--)pass(R,1+SPARK);
        if(R.chance(dt*18*power))smoke.add({x:x+R.range(-1.5,1.5),y:y-2,vx:R.range(-8,8),vy:-R.range(15,30),r0:2,r1:R.range(6,10),life:R.range(1.6,2.4)*(1-.4*k),
          a:.5,b:.85,warm:1,rise:14,drag:1.6,grow:1.2});
      }
      smoke.update(dt);
    };
    return state;
  });
  return goal=>{
    const {smoke,t}=at(Math.round(goal*30)),shades=smoke.puffs(),lit=t>RISE&&t<RISE+BURN?1-smooth(.75,1,(t-RISE)/BURN):0;
    if(lit>0){
      const [x,y]=star(t);
      for(const q of shades)q.w=Math.max(q.w,lit*Math.exp(-Math.hypot(q.x-x,q.y-y)/26));
    }
    return {puffs:smoke.list,shades,SM,WR,t,at:star(RISE)};
  };
}

// The burst has no simulation: every puff of every shot is computed from the time.
// It repeats, so a puff is told apart by its shot and its place in it.
const SHOTS=12;
function smgSmoke(o){
  const F=fit(o.palette,9),SM=fit(o.smoke,7),WR=[SM[0],mix(F[1],SM[1],.5),mix(F[2],SM[2],.4),F[3],F[4],F[5],F[7]];
  const D=smg.duration,MY=-o.height,top=1-smg.origin[1];
  const shots=(t,life,fn)=>{
    for(let s=0;s<SHOTS;s++)for(let age=wrap(t-s*D/SHOTS+1e-7,D);age<life;age+=D)fn(s,age);
  };
  return t=>{
    let pop=0;
    const puffs=[];
    shots(t,.2,(s,age)=>(pop=Math.max(pop,Math.exp(-(age+.008)/.035))));
    shots(t,2.2,(s,age)=>{
      for(let j=0;j<3;j++){
        const r=rng(o.seed,s,j,3),life=r.range(1.5,2.2),dl=j*.03;
        if(age<dl||age-dl>=life)continue;
        const a=age-dl,k=a/life,port=j===2;
        const vx=port?r.range(-12,6):r.range(45,100)*(1-j*.4),vy=port?-r.range(14,26):-r.range(4,16);
        const x=(port?-7:3)+vx*(1-Math.exp(-3.2*a))/3.2-r.range(3,7)*a*a+Math.sin(a*2.1+r.range(0,TAU))*a*2.5;
        const y=(port?MY-2:MY)+vy*(1-Math.exp(-2.4*a))/2.4-.5*r.range(9,16)*a*a;
        const rad=(port?1:1.2)+r.range(2,4.5)*(1-Math.exp(-1.4*a));
        if(y-rad<top+1)continue;
        const edge=Math.min(1,(y-rad-top)/12);
        puffs.push({x,y,r:rad,a:Math.min(1,a*10)*Math.pow(1-k,1.6)*(port?.24:.34)*edge,b:clamp(.92-k*.6),w:pop*Math.exp(-Math.hypot(x,y-MY)/9),
          age:a,life,seed:s*8+j,warm:port?0:1});
      }
    });
    return {puffs,shades:puffs,SM,WR,t,at:[2,MY]};
  };
}

const runs={
  'projectiles/muzzle-pistol':[pistol,pistolSmoke],
  'projectiles/muzzle-shotgun':[shotgun,shotgunSmoke],
  'projectiles/homing-missile':[missile,missileSmoke],
  'projectiles/flare':[flare,flareSmoke],
  'projectiles/muzzle-smg':[smg,smgSmoke]
};
export const shotRun=(source,settings)=>{
  const [meta,run]=runs[source];
  return run(resolveOptions(meta,settings));
};
