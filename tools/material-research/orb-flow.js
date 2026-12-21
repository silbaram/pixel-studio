// Second surface study. Coordinates are in native pixels, y down. The head
// receives the same past positions as the trail, even when the trail is hidden.
import {cycle} from './combinations/forms.js';
import {renderDrawing} from './combinations/render.js';
import {ease,fireInk,hash,noise} from './study-paint.js';

const {sin,cos,PI,hypot,min,max,abs,floor,round,sqrt,atan2}=Math;
const tau=2*PI,degree=PI/180;
const ink=v=>fireInk[min(8,max(0,round(v)))];

// path[0] is the head. path[n] is the sum of the last n backward
// displacements. No stored angle or dependence on the order of seeking.
export function plumeMotion(path){
  const history=(path?.length??1)-1,steps=min(5,history);
  const still={tilt:0,wind:0,backX:0,backY:0};
  if(steps<=0)return still;
  const {x,y}=path[steps];
  const length=hypot(x,y);
  if(!length)return still;
  const wind=ease(0,8,history)*ease(0,5,length/steps);
  // Mix buoyancy with the opposite velocity. Keep a short diagonal plume
  // for lateral flight and leave most of the wake to the trail.
  const angle=atan2(-x,length-y);
  const lean=min(55*degree,max(35*degree,abs(angle)));
  return {tilt:Math.sign(angle)*lean*wind,wind,backX:x/length,backY:y/length};
}

// A row of the moving field repeats after an integer number of cells.
// Interpolate adjacent rows, never crossfade two unrelated pictures.
function periodicHeat(seed,t){
  const sx=hash(seed,40)*255,sy=floor(hash(seed,41)*255);
  return (x,y,rows)=>{
    const h=y+t*rows,i=floor(h),f=h-i;
    const row=(i%rows+rows)%rows;
    const a=noise(x+sx,sy+row),b=noise(x+sx,sy+(row+1)%rows);
    return a+(b-a)*f*f*(3-2*f);
  };
}

function tongues(seed,a,wind,tilt,r){
  const rand=i=>hash(seed,200+i);
  const side=rand(0)<.5?-1:1;
  const main=side*(1+rand(1)*3);
  // One broad rising fold, a shorter fork and two broken shoulders.
  const roots=[
    [main,5.1,12.5,1],
    [main-side*(5.8+rand(2)*2.5),3.6,7.2,2],
    [side*(10+rand(3)*2),2.7,4.6,1],
    [-side*(10.5+rand(4)*2),2,2.8,2]
  ];
  return roots.map(([x,width,height,cycles],i)=>{
    // Let the root slide a little toward the top when air bends the tip.
    // This keeps the short tongue out of the centreline of the wake.
    x+=sin(tilt)*3.6*(1-abs(x)/r);
    const phase=rand(5+i)*tau+a*cycles;
    const y=sqrt(r*r-x*x)-4;
    const pulse=i===0 ? .89+.18*sin(phase) : .73+.25*sin(phase);
    const reach=height*pulse*(1-.5*wind);
    const curl=side*(2.35+rand(10+i)*1.45);
    return {x,y,width:width*(1-.12*wind),span:4+reach,phase,curl};
  });
}

// Sampling a bent taper on a pixel grid can leave a disconnected tip.
// In flight keep only the eight-connected extensions of the hot body.
function keepAttached(body,surface,tips){
  const w=body.w,neighbors=[-w-1,-w,-w+1,-1,1,w-1,w,w+1];
  const pending=new Set(tips);
  const queue=[];
  for(const i of tips)if(neighbors.some(d=>body.color[i+d])){
    pending.delete(i);
    queue.push(i);
  }
  while(queue.length){
    const i=queue.pop();
    for(const d of neighbors)if(pending.delete(i+d))queue.push(i+d);
  }
  for(const i of pending){
    surface.color[i]=0;
    surface.light[i]=body.light[i];
  }
}

export function drawFlowOrb(part,path=null){
  const {seed,radius:r,pivot}=part;
  const body=renderDrawing(part,g=>g.glow(0,0,r*1.9,.72));
  const surface={...body,color:body.color.slice(),light:body.light.slice()};
  const {wind,tilt,backX,backY}=plumeMotion(path);
  const t=(part.age%cycle)/cycle,a=t*tau,heat=periodicHeat(seed,t);
  const c=cos(tilt),s=sin(tilt),roots=tongues(seed,a,wind,tilt,r);
  const dx=cos(a),dy=.7*sin(2*a);
  const phase=tau*hash(seed,92);
  const tips=[];
  for(let y=-2*r;y<=r+2;y++)for(let x=-2*r;x<=2*r;x++){
    const radius=hypot(x,y);
    if(radius>2*r)continue;
    // u across the plume, v from the centre toward its tip.
    const u=c*x-s*y,v=-s*x-c*y;
    const fine=heat(u*.42,-v*.33,6),fold=heat(u*.17,-v*.15,3);
    const rear=ease(0,r*.5,x*backX+y*backY);
    const open=ease(0,r,v)*ease(0,r,-y)*(1-wind*(1-rear));
    const edge=r-radius+(.45+1.65*open)*(.64*fold+.36*fine);
    let tone=-Infinity;
    if(edge>=0){
      const d=hypot(x-dx,y-dy);
      const theta=atan2(y-dy,x-dx);
      // A stable hot radius and rolling folds, with more contrast in the
      // outer orange band. Pure white is reserved for a much smaller core.
      const twist=sin(3*theta+d*.43-a+phase);
      // Opposing samples transfer heat across the core without shifting
      // the brightness of the whole ball with one unusually hot seed.
      const ridge=fold-heat(-u*.17,v*.15,3);
      const shape=1.04*twist+1.42*ridge+.91*fine;
      const value=5.5+(9.73-d+shape)*.49;
      const roll=heat(u*.23+.45*fold,-v*.12+.2*fine,3);
      const detail=ease(10,14,d)*(1.55*roll+1.1*fold+fine)*(.65+.35*open);
      tone=min(value+detail,5.2+max(0,12-d),edge*1.55+.25+open);
    }
    if(v>0)for(const root of roots){
      const h=(v-root.y)/root.span;
      if(h<=0||h>=1)continue;
      const offset=h*root.curl*sin(root.phase+5*h);
      const depth=root.width*(1-h*.92)-abs(u-root.x-offset)+fine*.92;
      if(depth<0)continue;
      tone=max(tone,min(5.2,.75+depth*1.42+fine*1.05-h*.7));
    }
    if(tone===-Infinity)continue;
    const i=(pivot.y+y)*body.w+pivot.x+x;
    surface.color[i]=ink(tone);
    surface.light[i]=0;
    if(edge>=0){
      body.color[i]=surface.color[i];
      body.light[i]=0;
    }else tips.push(i);
  }

  if(path!==null)keepAttached(body,surface,tips);
  // The projectile trail supplies its own moving sparks. During a solo
  // loop a few detached embers rise from the shoulders on both controls.
  if(path===null)for(let j=1;j<roots.length;j++){
    const root=roots[j],life=(t+hash(seed,230+j))%1;
    if(life>=.54)continue;
    const x=round(root.x+2*sin(root.phase+life*4));
    const y=-round(root.y+8+life*16);
    const i=(pivot.y+y)*body.w+pivot.x+x;
    if(!surface.color[i]){
      body.color[i]=surface.color[i]=ink(5-life*8);
      body.light[i]=surface.light[i]=0;
    }
  }
  return {body,surface};
}
