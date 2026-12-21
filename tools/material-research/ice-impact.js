// Each pair shares a clock. A shorter take retires at its own end.
import * as block from '../../upstream/src/fx/ice/ice-shatter.js';
import {centroid} from '../../upstream/src/fx/ice/_lib.js';
import {clearFrame,createFrame,createFx} from '../../upstream/src/core/fx.js';
import {validSeed} from '../../src/core/seed.js';
import {width,height,ring} from '../style-scenes/brush.js';
import {descriptor,fps,standalone} from './combinations/forms.js';
import {render} from './combinations/render.js';
import {icePalette as ice} from './ice-orb.js';
import {burstPaint} from './ice-burst.js';
import {physicalBurst,secondLength,sideRipple} from './ice-burst-second.js';
import {effectView} from './effect-view.js';
import {blockStage,blockView} from './ice-block-view.js';

const {abs,hypot,round}=Math;
const impact=descriptor('burst','ice');
export const defaultRingAngle=2;
export const defaultViewAngle=45;
const {size,origin,duration}=block.meta;
export const scenes={
  burst:{width,height,ground:impact.pivot.y,length:impact.frames,fps},
  burst2:{width,height,ground:impact.pivot.y,length:secondLength,fps,referenceLength:impact.frames},
  burst3:{width,height,ground:impact.pivot.y,length:secondLength,fps},
  burstSide:{width,height,ground:impact.pivot.y,length:secondLength,fps},
  // Reserve space below the original pivot for the entire top-down circle.
  burstAngle:{width,height:176,ground:impact.pivot.y,length:secondLength,fps},
  burstView:{width,height:216,ground:128,length:secondLength,fps},
  shatterView:{...blockStage,length:round(duration*block.meta.fps),fps:block.meta.fps},
  shatter:{width:size[0],height:size[1],ground:origin[1],
    length:round(duration*block.meta.fps),fps:block.meta.fps}
};

// The three textured polygons in ice-shatter are the front, top and side.
// Work in unjolted coordinates so the light moves independently of the cut.
function surface(pts,time,shine){
  const [[x0,y0]]=pts;
  const top=y0<0,front=!top&&x0<0;
  const shift=x0-(front||top?-16:12);
  const sweep=-30+64*(time-.04)/.26;
  return (px,y)=>{
    const x=px-shift;
    if(!front){
      if(top)return ice[y> -29.5?7:x+y*.7< -21?6:5];
      const v=y+.75*(x-12);
      return ice[v> -4?1:x<13.5?4:v< -19?3:2];
    }
    const u=x+.61*(y+15),v=y-.38*x;
    const low=v> -7,edge=u>5;
    let tone=low?(edge?1:2):edge?3:u< -7?5:v< -19?5:4;
    if(abs(v+7)<.64&&u<5)tone=4;
    if((abs(u-5)<.65&&!low)||(abs(u+7)<.56&&v< -11))tone=6;
    if(y> -2)tone=2;
    // A single oblique sweep crosses the fixed facets before the cracks.
    const d=abs(x-.55*(y+14)-sweep+(edge?2:low?4:0));
    if(shine&&d<2.4&&y< -4)tone=d<1.2&&!low?7:Math.max(6,tone);
    return ice[tone];
  };
}

// Keep the native vertices, bounce and edge glints. The same vertex follows
// a pane throughout its fall, so the ridge turns with it even as it foreshortens.
function fragment(pts,tone,shine){
  const {x,y,area}=centroid(pts);
  const dx=pts[0][0]-x,dy=pts[0][1]-y,length=hypot(dx,dy);
  if(area<6||length<.1)return tone;
  const sign=.55*dy-.84*dx<0?-1:1;
  const flash=shine&&(tone>>>0)===0xffffffff;
  return (px,py)=>{
    const d=sign*((py-y)*dx-(px-x)*dy)/length;
    return ice[d<-.55?2:d<.55?6:flash?7:5];
  };
}

// Pass a private painter view only to the foreground draw. Leave the
// shared Painter, source module, floor, crack lines, particles and glow alone.
function paintedBlock(options){
  const native=block.create(options);
  return {...native,draw(p,t,o){
    const view=Object.create(p);
    view.poly=(pts,tone,a)=>{
      if(typeof tone==='function')tone=surface(pts,t,o.shine);
      else if(t>=.68)tone=fragment(pts,tone,o.shine);
      p.poly(pts,tone,a);
    };
    native.draw(view,t,o);
  }};
}

function shatterReader(seed,spatial=false){
  const frames=spatial?null:[0,1].map(()=>createFrame(...size,-origin[0],-origin[1]));
  const variant={meta:block.meta,create:paintedBlock};
  const draw=spatial?blockView(seed):null;
  let players,at;
  return (n,{shine=true,mist=true,angle=defaultViewAngle,reference}={})=>{
    if(!players||n<at){
      players=[block,variant].map(mod=>createFx(mod,{seed}));
      at=0;
    }
    while(at<n){
      for(const fx of players)fx.update(1/block.meta.fps);
      at++;
    }
    if(spatial){
      const view=effectView(angle);
      const i=reference==='first'?1:0;
      players[i].options.shine=true;
      // Draw at native scale with room for the glow outside the old crop.
      const {width,height,x,ground}=blockStage;
      const left=createFrame(width,height,-x,-ground);
      players[i].draw(left);
      return [left,draw(n,view,{shine,mist})];
    }
    players[1].options.shine=shine;
    players.forEach((fx,i)=>fx.draw(clearFrame(frames[i])));
    return frames;
  };
}

// Buffers are for immediate playback. Read any frame, including backwards.
export function iceImpact(key,seed=53){
  if(!Object.hasOwn(scenes,key)||!validSeed(seed))throw RangeError('Invalid ice comparison');
  const scene=scenes[key];
  if(key==='burstView'){
    const stage={frameHeight:scene.height,pivotY:scene.ground};
    const flat=physicalBurst(seed,stage),deep=physicalBurst(seed,{...stage,depth:true});
    const spatial=physicalBurst(seed,{...stage,spatial:true});
    return {...scene,read(n,{angle=defaultViewAngle,shine,mist,reference='third'}={}){
      if(!Number.isInteger(n)||n<0||n>=scene.length)throw RangeError('Invalid ice frame');
      const view=effectView(angle);
      const left=reference==='view1'?spatial(n,{view,shine,mist,sharpen:false})
        :(reference==='second'?flat:deep)(n);
      return [left,spatial(n,{view,shine,mist})];
    }};
  }
  const isBlock=key==='shatter'||key==='shatterView';
  const draw=isBlock?shatterReader(seed,key==='shatterView'):burstPaint();
  const second=['burst2','burst3','burstSide','burstAngle'].includes(key)
    ?physicalBurst(seed,{frameHeight:scene.height}):null;
  const third=key==='burst3'?physicalBurst(seed,{depth:true}):null;
  return {...scene,read(n,options={}){
    if(!Number.isInteger(n)||n<0||n>=scene.length)throw RangeError('Invalid ice frame');
    if(isBlock)return draw(n,options);
    // Redraw the same simulation step with only the floor ring changed.
    if(key==='burstSide')return [second(n),second(n,{...options,impactRing:sideRipple})];
    if(key==='burstAngle'){
      const angle=options.angle??defaultRingAngle;
      const view=effectView(angle);
      const impactRing=(g,f,amount,radius,fall)=>ring(g,0,0,radius,view.ground(radius),amount,.2*f,fall);
      return [second(n),second(n,{...options,impactRing})];
    }
    if(third)return [second(n),third(n,options)];
    const part=standalone('burst','ice',seed,n);
    if(second){
      const left=part?(options.original?render(part):draw(part)):createFrame(width,height);
      return [left,second(n,options)];
    }
    return [render(part),draw(part,options)];
  }};
}
