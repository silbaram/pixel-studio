// A single, left-to-right blow. The camera only projects the simulation.
import {Bits,Particles,P,flare,rng,smooth,painterFor} from '../../upstream/src/core/index.js';
import {createFrame} from '../../upstream/src/core/fx.js';
import {endBy} from '../../upstream/src/fx/ice/_lib.js';
import {CrystalPanes,contactShade,settle} from './ice-crystal-mesh.js';
import {fractureBlock,hit,world} from './ice-block-mesh.js';
import {drawBlock,drawBlockPiece} from './ice-block-paint.js';
import {icePalette as ice} from './ice-orb.js';

export const blockStage={width:256,height:192,ground:108,x:84};
const {max,min,abs,PI}=Math;
const ground=()=>0,substeps=4,dt=1/(substeps*30);
const [hitX,hitY,hitZ]=world(hit);

// Keep the footprint and the skid marks on the ground plane. At 0°
// several cells share a row, so draw only the strongest at each pixel.
function frostPatch(seed){
  const r=rng(seed,422),cells=[];
  for(let x=-21;x<=21;x++)for(let z=-18;z<=18;z++){
    const d=Math.hypot(x/19,z/15);
    if(d>r.range(.92,1.32))continue;
    const [u,,v]=world([x,0,z]);
    cells.push([Math.round(u),v,d>.94?r.range(.17,.6):r.range(.12,.32)]);
  }
  return (p,view,n)=>{
    const k=1-smooth(22,53,n);
    if(!k)return;
    const rows=new Map();
    for(const [x,z,a] of cells){
      const y=Math.round(view.ground(z)),id=y*64+x;
      if((rows.get(id)?.a??0)<a)rows.set(id,{x,y,a});
    }
    for(const {x,y,a} of rows.values())p.blend(x,y,ice[a>.5?6:4],a*k);
  };
}

function simulation(seed,block){
  const r=rng(seed,423),chips=new Bits({ground}),traces=[];
  const dust=new Particles({rng:rng(seed,424),ground,sparks:ice.slice(4).reverse(),haze:ice[5]});
  let step=0;
  function particle(kind,x,y,z,vx,vy,vz,life,size){
    dust.spawn(kind,x,y,vx,vy,life,ice[6],size);
    Object.assign(dust.list.at(-1),{z,vz});
  }
  function chip(x,y,z,vx,vy,vz){
    chips.add({x,y,z,vx,vy,vz,a:r.range(-PI,PI),va:r.range(-17,17),s:r.range(1.4,3.5),
      g:.86,drag:1.2,bounce:.34,life:r.range(.45,.99),c:ice[r.int(4,7)]});
  }
  function contact(q){
    return panes.corners(q).reduce((a,b)=>a[1]>b[1]?a:b);
  }
  const panes=new CrystalPanes({
    ground,
    onLand(q,x,y,v){
      const [u,,z]=contact(q);
      traces.push({x:u,z,step});
      if(v<110)return;
      particle(P.VAPOUR,u,-1,z,q.vx*.25,-9,0,.43,2.2);
      for(let i=0;i<2;i++)chip(u,-1,z,r.range(-28,54),-r.range(48,88),r.range(-32,32));
      if(r.chance(.3))particle(P.STAR,u,-2,z,0,-7,0,.2,1.2);
    },
    onSkid(q){
      if(step%6===0){
        const [x,,z]=contact(q);
        traces.push({x,z,step});
      }
    },
    onCrumble(q){
      for(let i=0;i<3;i++)chip(q.x,-2,q.z,r.range(-25,30),-r.range(28,57),r.range(-22,22));
      particle(P.VAPOUR,q.x,-2,q.z,5,-8,0,.34,1.8);
    }
  });
  function strike(){
    for(let i=0;i<10;i++)particle(P.SPARK,hitX,hitY,hitZ,-r.range(52,105),
      r.range(-93,30),r.range(-50,60),r.range(.17,.36),1);
    for(let i=0;i<6;i++)chip(hitX,hitY,hitZ,-r.range(34,90),-r.range(52,110),r.range(-36,42));
  }
  function launch(){
    for(const piece of block.pieces){
      const {x,y,z}=piece;
      // The strike pushes right. Outer pieces peel away from the core.
      const vx=min(205,99+4.5*x+r.range(-54,54)),vy=-(48-4.5*y+r.range(-18,59));
      const vz=z*7.2+r.range(-68,68);
      panes.add({...piece,vx,vy,vz,va:r.range(-9,9),vf:r.range(-8,8),
        g:.88,bounce:r.range(.27,.43),drag:.75,life:1.9,
        brittle:3,crumble:r.range(.14,.46)});
      chip(x,y,z,vx*.72+r.range(-82,67),-r.range(118,258),vz*.8);
    }
    for(let i=0;i<16;i++){
      particle(P.VAPOUR,r.range(-12,12),-r.range(2,17),r.range(-12,12),
        r.range(-15,94),-r.range(2,18),r.range(-42,42),r.range(.5,1),r.range(2.3,4.6));
      particle(P.FLAKE,r.range(-12,12),-r.range(6,24),0,r.range(-32,110),
        -r.range(30,123),r.range(-61,61),r.range(.5,1.1),r.range(.6,1.3));
    }
    for(let i=0;i<7;i++){
      particle(P.STAR,r.range(-14,42),-r.range(7,38),r.range(-20,20),
        r.range(-22,36),-r.range(8,31),0,r.range(.34,.75),r.range(1,2.3));
    }
  }
  function advance(n){
    while(step<n*substeps){
      if(step===7*substeps)strike();
      if(step===20*substeps)launch();
      step++;
      for(const bodies of [panes,chips,dust]){
        for(const q of bodies.list){
          q.vz*=1-dt*(q.rest?10:q.hits?5:2.8);
          q.z+=q.vz*dt;
        }
        bodies.update(dt);
      }
      for(const q of panes.list)if(q.rest)settle(panes,q);
      endBy(step*dt,2.8,panes,chips,dust);
    }
  }
  function draw(p,n,view,shine,mist,facets){
    const project=q=>({...q,y:view.y(-q.y,q.z),vy:view.y(-q.vy,q.vz)});
    const particles=Object.create(dust),bits=Object.create(chips);
    particles.list=dust.list.filter(q=>mist||q.k!==P.VAPOUR&&q.k!==P.FLAKE).map(project);
    particles.draw(p,'back');
    if(mist)for(const t of traces){
      const a=(1-smooth(.13,.58,(step-t.step)*dt))*(1-smooth(69,82,n));
      if(a>0)p.line(t.x-1,view.ground(t.z),t.x+1,view.ground(t.z),ice[5],a*.68);
    }
    if(n<21){
      drawBlock(p,panes,block,n,view,shine,facets);
      bits.list=chips.list.map(project);
      bits.draw(p);
    }
    else{
      contactShade(p,panes,view,0);
      const depth=q=>view.near(-q.y,q.z);
      for(const q of [...panes.list,...chips.list].sort((a,b)=>depth(a)-depth(b))){
        if(q.mesh)drawBlockPiece(p,panes,q,n,view,shine);
        else{
          bits.list=[project(q)];
          bits.draw(p);
        }
      }
    }
    particles.draw(p,'front');
    const y=view.y(15,0);
    if(n<21)p.glow(0,y,33,ice[4],.14+.19*smooth(8,19,n));
    if(n>=19&&n<32){
      const k=n<21?.56:Math.pow(.58,n-21);
      p.glow(0,y,56,ice[6],k*.74);
      p.glow(10,y,60,ice[4],.48*(1-smooth(21,32,n)));
      flare(p,0,y,26*k,k,ice);
    }
  }
  return {advance,draw};
}

export function blockView(seed){
  const block=fractureBlock(seed),frost=frostPatch(seed);
  let sim,previous=-1;
  return (n,view,{shine=true,mist=true,facets=false})=>{
    if(!sim||n<previous)sim=simulation(seed,block);
    previous=n;
    sim.advance(n);
    const {width,height,x,ground}=blockStage;
    const frame=createFrame(width,height,-x,-ground),p=painterFor(frame);
    if(mist)frost(p,view,n);
    sim.draw(p,n,view,shine,mist,facets);
    return frame;
  };
}
