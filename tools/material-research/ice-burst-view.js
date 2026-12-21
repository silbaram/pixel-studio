// A blade and all its eventual pieces share the same ridge and two sloping
// faces. Cutting the solid in blade coordinates keeps the first break closed.
import {centroid} from '../../upstream/src/fx/ice/_lib.js';
import {shape,drawCrystal,contactShade,pointTaper,pointForDisplay} from './ice-crystal-mesh.js';
import {fps} from './combinations/forms.js';
export {CrystalPanes} from './ice-crystal-mesh.js';
import {iceFootprint} from '../style-scenes/ice.js';
import {icePalette as ice} from './ice-orb.js';
import {depthMotion,frostBed} from './ice-burst-depth.js';

// Depth at the root and tip of each of the seven blades in the original fan.
const lean=[[-5,-25],[-4,-22],[-5,-42],[1,10],[2,14],[5,33],[4,29]];

// The burst already tapers in depth. Pull its broad shoulders toward
// the original ridge in blade coordinates, shared by all cuts. Leave
// the foot and tip anchored. Short blades need more of their width.
function burstShape(q,polygon,mid,profile){
  shape(q,polygon,mid,profile);
  const {length,offset,slope}=profile;
  const narrow=Math.min(.36,length*.005);
  q.mesh.ridgeSide=[];
  q.pointOffsets=q.mesh.vertices.map(([,,z,u,v])=>{
    const k=Math.min(1,v/(length*.3));
    const across=u-offset*(1-v/length);
    q.mesh.ridgeSide.push(Math.abs(across)<1e-5?0:Math.sign(across));
    const du=-across*k*narrow;
    return [q.nx*du,q.ny*du,(slope*(v-mid.y)-z)*k*.2];
  });
}

export function crystalVolume(seed,floor){
  const motion=depthMotion(seed),opening=[];
  const frost=frostBed(seed,iceFootprint.radius);
  function blade(index,[,length,angle],cut){
    const [root,tip]=lean[index],slope=(tip-root)/length;
    const profile={...cut,root,slope,length};
    const mid=centroid(cut.outline),[x,y]=cut.at(mid.x,mid.y);
    const whole={x,y,a:angle-Math.PI/2,f:0,nx:0,ny:1,life:1};
    burstShape(whole,cut.outline,mid,profile);
    opening.push(whole);
    return (q,polygon,mid)=>{
      motion.launch(q);
      burstShape(q,polygon,mid,profile);
      // Most of the impulse goes outward, with a different tumble per cut.
      q.vz=q.vz*.63+q.z*1.7;
    };
  }
  function draw(p,{panes,chips,dust,traces,opacity,n,view,shine,mist,sharpen}){
    const taper=sharpen?pointTaper(view.angle,n/fps,1/fps):0;
    const project=q=>({...q,y:view.y(floor-q.y,q.z),vy:view.y(-q.vy,q.vz)});
    const byDistance=(a,b)=>view.near(floor-a.y,a.z)-view.near(floor-b.y,b.z);
    const particles=Object.create(dust),grains=Object.create(chips);
    const bodies=n<2?[...opening]:[...panes.list,...chips.list];
    if(n>=2){
      if(mist){
        frost(p,n,view);
        particles.list=[...dust.list].sort(byDistance).map(project);
        particles.draw(p,'back');
        for(const t of traces){
          const alpha=opacity(t);
          if(alpha<=0)continue;
          const y=view.ground(t.z);
          p.line(t.x-1,y,t.x+1,y,ice[5],alpha*.75);
        }
      }
      contactShade(p,panes,view,floor);
    }
    for(const q of bodies.sort(byDistance)){
      if(q.mesh)drawCrystal(p,panes,pointForDisplay(q,taper),view,floor,n,shine);
      else{
        grains.list=[project(q)];
        grains.draw(p);
      }
    }
    if(n>=2&&mist)particles.draw(p,'front');
  }
  return {...motion,blade,draw};
}
