// Same fan, cuts, opening and clock as round one. From the first separation
// onwards the spike study's Panes own the motion and floor contacts.
import {Bits,B,Particles,P,GRAVITY,rng,painterFor} from '../../upstream/src/core/index.js';
import {centroid,splitPoly,endBy} from '../../upstream/src/fx/ice/_lib.js';
import {StudyPanes} from './ice-probe-source.js';
import {icePalette as ice} from './ice-orb.js';
import {burstPaint,splitBlade} from './ice-burst.js';
import {ice as drawIce} from '../style-scenes/ice.js';
import {fps,standalone} from './combinations/forms.js';
import {renderDrawing} from './combinations/render.js';
import {landingPlane} from './ice-burst-depth.js';
import {crystalVolume} from './ice-burst-view.js';
import {CrystalPanes,settle} from './ice-crystal-mesh.js';

export const secondLength=54;
const {abs,cos,sin,PI,max,min,hypot,sqrt}=Math;
const ground=()=>2;
const substeps=4,dt=1/(fps*substeps);

// At side-view scale the normal two-pixel rim would fill the whole
// ellipse. Draw each lip just once, then let the centre fade first.
export function sideRipple(g,n,amount){
  const t=min(1,max(0,n-1)/8);
  const floor=ground(),radius=Math.round(5+26*t*(2-t));
  const {mid,lit,hot}=g.roles;
  for(let x=-radius;x<=radius;x++){
    const u=abs(x)/radius;
    const a=amount*max(0,1-max(0,n-2)*(1-u)*.27);
    if(u>.89)g.dot(x,floor,hot,a);
    else{
      g.dot(x,floor-(u<.46?2:1),mid,a*.65);
      g.dot(x,floor+(u<.71?1:0),u>.6?hot:lit,a);
    }
  }
}

// X runs along the long axis. StudyPanes rotates the cross section through
// the signed cosine k. Transform each pixel back to its original face.
function cutSurface(q,k,flash){
  const ca=cos(q.a),sa=sin(q.a);
  const reflect=flash&&q.shine&&q.spinning;
  return {
    fill(x,y){
      const dx=x-q.x,dy=y-q.y;
      const u=(dy*ca-dx*sa)/k,v=dx*ca+dy*sa;
      const d=u*q.ny+v*q.nx;
      if(abs(k)<.48||q.small)return ice[d<0?5:2];
      if(d<-.6)return ice[reflect?7:q.back?4:5];
      if(d<.55)return ice[reflect?7:6];
      return ice[d<2?3:2];
    },
    edge(light){
      if(abs(k)<=.25)return ice[6];
      if(light>.32)return ice[reflect||light>.84?7:6];
      return ice[light>-.22?4:1];
    }
  };
}

// Split wide faces again on an oblique plane. Small offcuts keep the same
// point of origin as their neighbours but break up sooner on landing.
function divide(pts,r){
  const {x,y,area}=centroid(pts);
  const span=Math.max(...pts.map(p=>p[1]))-Math.min(...pts.map(p=>p[1]));
  if(span>20&&area<146)return splitPoly(pts,x,y,r.range(-.48,.48));
  if(area<116)return [pts];
  const halves=splitPoly(pts,x,y,PI/2+r.range(-.55,.55));
  return halves.flatMap(half=>{
    const m=centroid(half);
    return m.area<185?[half]:splitPoly(half,m.x,m.y,r.range(-.8,.8));
  });
}

function simulation(g,fan,seed,depth,spatial){
  const r=rng(seed,212),dust=new Particles({rng:rng(seed,213),ground});
  const chips=new Bits({ground}),traces=[];
  let step=0;
  const plane=depth?landingPlane(seed,ground()):null;
  const volume=spatial?crystalVolume(seed,ground()):null;
  const motion=volume??plane;
  const offset=q=>plane?plane.offset(q):0;
  function splinter(x,y,parent,amount,speed){
    for(let i=0;i<amount;i++){
      chips.add({kind:r.chance(.15)?B.CHUNK:B.SHARD,x,y:y-1,
        vx:parent.vx*.32+r.range(-speed*.54,speed*.54),vy:-r.range(speed*.38,speed),
        g:.93,drag:1.3,bounce:.29,life:r.range(.42,.81),a:r.range(0,PI),
        va:r.range(-18,18),s:r.range(1.1,2.45),c:ice[r.int(4,7)],ramp:ice});
      motion?.chip(chips.list.at(-1),parent);
    }
  }
  function particle(parent,...args){
    dust.spawn(...args);
    if(!volume)return;
    const q=dust.list.at(-1);
    q.z=parent?.z??0;
    q.vz=(parent?.vz??0)*.24+sin(q.seed)*20;
  }
  function vapour(x,y,vx,scale,parent){
    particle(parent,P.VAPOUR,x,y-1,vx*.28+r.range(-22,22),r.range(-18,-6),
      r.range(.34,.65),ice[5],scale);
  }
  function trace(x,q){
    traces.push({x,y:ground()+offset(q),z:q.z,at:step,life:r.range(.24,.46)});
  }
  const PaneType=volume?CrystalPanes:StudyPanes;
  const panes=new PaneType({
    ground,
    onLand(q,x,y,speed){
      // Emit from the point of contact, not the centre of a tilted shard.
      const [touch,,z]=panes.corners(q).reduce((a,b)=>a[1]>b[1]?a:b);
      const contact=volume?{...q,z}:q;
      trace(touch,contact);
      if(speed<105)return;
      vapour(touch,y+offset(q),q.vx,q.small?1.8:3.1,contact);
      if(!q.small)splitGlint(touch,y,contact);
    },
    onSkid(q,x){
      if(step%5===0)trace(x,q);
    },
    onCrumble(q){
      splinter(q.x,ground(),q,q.small?2:3,72);
      vapour(q.x,ground()+offset(q),q.vx,1.9,q);
    }
  });
  function splitGlint(x,y,q){
    splinter(x,y,q,2,95);
    if(r.chance(.24))particle(q,P.STAR,x,y+offset(q)-2,0,-7,.23,ice[7],1.6);
  }
  for(const [i,blade] of fan.entries()){
    const cut=splitBlade(g,blade,i);
    const {pieces,at}=cut;
    const solid=volume?.blade(i,blade,cut);
    for(const piece of pieces.flatMap(pts=>divide(pts,r))){
      const mid=centroid(piece),[x,y]=at(mid.x,mid.y);
      // Change the tumble axis without changing the starting polygon.
      const tilt=r.range(-1.15,1.15),ct=cos(tilt),st=sin(tilt);
      const pts=piece.map(([u,v])=>[(v-mid.y)*ct+(u-mid.x)*st,(u-mid.x)*ct-(v-mid.y)*st]);
      const radius=max(...pts.map(([a,b])=>hypot(a,b)));
      const small=mid.area<64;
      const sign=abs(x)<7?r.sign():Math.sign(x);
      const gravity=.96;
      // Leave room for the rotating tip above the highest possible apex.
      const up=sqrt(2*gravity*GRAVITY*max(0,103+y-radius));
      const vx=sign*(58-abs(x))*r.range(.22,1.87)*(i===2||i>=5 ? .54:1);
      panes.add({x,y,pts,vx,vy:-min(up,r.range(111,small?262:222)),
        a:blade[2]-PI/2+tilt,va:r.sign()*r.range(2.4,small?12:8),
        f:0,vf:r.sign()*r.range(1.5,10),nx:st,ny:ct,g:gravity,drag:1.35,
        bounce:small ? .25:r.range(.31,.41),brittle:small?1:r.chance(.62)?2:3,
        crumble:r.range(.12,.26),life:r.range(1.18,1.48),
        solid:true,cut:cutSurface,small,back:i<2});
      const parent=panes.list.at(-1);
      plane?.launch(parent);
      solid?.(parent,piece,mid);
      splinter(x,y,parent,small?1:2,min(205,up));
      if(r.chance(.64))particle(parent,P.FLAKE,x,y,vx*.5,-min(up*.42,45),
        r.range(.36,.8),ice[r.int(5,7)],r.range(.6,1.15));
    }
  }
  for(let j=0;j<6;j++)vapour(r.range(-12,12),ground(),r.range(-80,80),2.6);
  for(let i=0;i<5;i++){
    const parent=panes.list[r.int(0,panes.list.length-1)];
    particle(parent,P.STAR,parent.x,parent.y,parent.vx*.35,-r.range(9,32),r.range(.24,.48),ice[7],r.range(1.1,2.2));
  }

  return {
    advance(n){
      while(step<(n-1)*substeps){
        step++;
        motion?.advance(panes.list,dt);
        motion?.advance(chips.list,dt);
        volume?.advance(dust.list,dt);
        dust.update(dt);
        chips.update(dt);
        panes.update(dt);
        for(const q of panes.list)if(q.rest)settle(panes,q);
        endBy(1/fps+step*dt,secondLength/fps,panes,chips,dust);
      }
    },
    draw(p,n,{shine=true,mist=true,view,sharpen=true}){
      const opacity=({at,life})=>min(1-(step-at)*dt/life,(secondLength-2-step/substeps)/6);
      if(volume){
        volume.draw(p,{panes,chips,dust,traces,opacity,n,view,shine,mist,sharpen});
        return;
      }
      if(mist)plane?.frost(p,1+step/substeps);
      plane?.contactShade(p,panes,ground());
      if(mist){
        dust.draw(p,'back');
        for(const point of traces){
          const {x,y}=point,alpha=opacity(point);
          if(alpha>0)p.line(x-1,y,x+1,y,ice[5],alpha*.75);
        }
      }
      for(const q of panes.list){
        q.shine=shine;
        q.spinning=step>4*substeps;
      }
      if(plane)plane.draw(p,panes,chips);
      else{
        panes.draw(p,ice);
        chips.draw(p);
      }
      if(mist)dust.draw(p,'front');
    }
  };
}

export function physicalBurst(seed,{depth=false,frameHeight,spatial=false,pivotY}={}){
  const opening=burstPaint(),base={...standalone('burst','ice',seed,0),frameHeight};
  if(pivotY!==undefined)base.pivot={...base.pivot,y:pivotY};
  let sim,previous=-1;
  return (n,options={})=>{
    if(n<previous)sim=null;
    previous=n;
    if(n<2&&!spatial)return opening({...base,age:n},options);
    const frame=renderDrawing({...base,age:n},(g,{age})=>{
      drawIce(g,{impact:true,age},{impactRing:options.impactRing,view:spatial?options.view:null,fracture(brush,fan){
        sim??=simulation(brush,fan,seed,depth,spatial);
      }});
    });
    sim.advance(n);
    sim.draw(painterFor(frame).place(base.pivot.x,base.pivot.y),n,options);
    return frame;
  };
}
