import {flare,sparkle} from '../../upstream/src/core/index.js';
import {icePalette as ice} from './ice-orb.js';
import {drawCrystal} from './ice-crystal-mesh.js';
import {world,hit} from './ice-block-mesh.js';

const {abs,hypot,max,min,round}=Math;

// Recover the material coordinates on a projected plane. Do not resample
// the whole picture: cracks and markings stay attached to the turning face.
function texture(poly,local,sample){
  const [x,y]=poly[0],a=local[0];
  for(let i=2;i<poly.length;i++){
    const [x1,y1]=poly[i-1],[x2,y2]=poly[i];
    const det=(x1-x)*(y2-y)-(x2-x)*(y1-y);
    if(abs(det)<.01)continue;
    const b=local[i-1],c=local[i];
    return (px,py)=>{
      const u=((px-x)*(y2-y)-(py-y)*(x2-x))/det;
      const v=((py-y)*(x1-x)-(px-x)*(y1-y))/det;
      const at=j=>a[j]+u*(b[j]-a[j])+v*(c[j]-a[j]);
      return sample(at(3),at(4),at(5));
    };
  }
  return ice[3];
}

// A broad plane, a smaller bevel and a dark foot. Only the moving
// reflection uses white inside the block before impact.
function glass(kind,x,y,z,sweep){
  const top=kind==='top',side=kind==='side';
  const u=side?12-z:x,v=top?z-12:y;
  const cut=u+.62*v+5,base=v-.34*u;
  let tone;
  if(side)tone=base> -10?1:cut<4?3:2;
  else if(top)tone=cut< -9?4:base< -15?5:cut>9?3:5;
  else tone=base> -5?1:base> -10?2:cut>7?3:cut< -10?5:base< -22?5:4;
  if(abs(cut-7)<.6&&v< -6||abs(base+10)<.5&&u<4)tone=min(6,tone+2);
  if(top&&v> -1.5)tone=6;
  if(top&&z< -10.6)tone=4;
  if(kind==='front'){
    // A second, refracted wedge sits just above the dark foot.
    const lip=y+6.4-.14*x;
    if(y> -12&&x> -12&&x<12&&lip>0&&lip<(12-x)*.16)tone=3;
    if(x>10&&y> -18&&y< -3&&x+.21*y>9)tone=4;
    if(x< -12&&y< -10&&x-.12*y< -10)tone=6;
    if(x< -3&&abs(x+.8*y+23)<1)tone=6;
  }
  if(side&&z>7&&z+.16*y>7.8)tone=4;
  if(!top&&v> -1.5)tone=1;
  const d=abs(x-.55*(y+15)+.45*(z-12)-sweep+(cut>7?2:0));
  if(d<2.6&&(top||y< -4))tone=d<1.15&&!side?7:6;
  return tone;
}

function paintFace(q,n,shine,visible,facets=false){
  const intact=n<21,warning=intact&&n>=19,white=warning&&!facets;
  const sweep=shine&&intact?-35+7*n:Infinity;
  const alpha=min(1,q.life/.32);
  return (p,poly,local,lit,sign)=>{
    const kind=local[0][6];
    if(intact)visible.add(kind);
    const skin=['front','top','side'].includes(kind);
    const glint=!intact&&shine&&!q.rest&&lit>.925;
    const tone=lit>.68?5:lit>.32?4:lit>-.1?3:lit>-.48?2:1;
    const middle=local.reduce((sum,v)=>sum+v[3]+v[4]*.48-v[5]*.67,0)/local.length;
    const fill=white?ice[7]:texture(poly,local,(x,y,z)=>{
      if(skin){
        const source=glass(kind,x,y,z,sweep);
        return ice[intact?source:glint?7:round(.58*source+.42*tone)];
      }
      // A narrow internal bevel travels with the cut, away from the
      // polished skin. Only a face turning into the light turns white.
      const d=x+.48*y-.67*z-middle;
      if(glint)return ice[d<0?6:7];
      return ice[d<-.55?tone:d<.4?min(6,tone+2):max(1,tone-1)];
    });
    p.poly(poly,fill,alpha);
    for(let i=0;i<poly.length;i++){
      const [x,y]=poly[i],[u,v]=poly[(i+1)%poly.length],len=hypot(u-x,v-y);
      if(len<.55)continue;
      const l=sign*((u-x)*.82-(v-y)*.57)/len;
      const edge=white?7:intact&&kind==='top'?l>.3?6:7:l>.82?7:l>.22?6:l>-.32?4:1;
      // In the warning probe keep the projected bevel visible even when
      // the normal reflection and the white fill would both be white.
      p.line(x,y,u,v,ice[facets&&warning?min(2,edge):edge],alpha);
    }
  };
}

function cracking(p,seams,visible,project,n){
  const range=(n-7)*4.6;
  for(const {kind,ends,depth} of seams){
    if(!visible.has(kind))continue;
    const distance=a=>hypot(...a.map((x,i)=>x-hit[i]));
    const [a,b]=distance(ends[0])<=distance(ends[1])?ends:[ends[1],ends[0]];
    const start=distance(a)+depth*2;
    if(range<=start)continue;
    const k=min(1,(range-start)/hypot(...a.map((x,i)=>x-b[i])));
    const [x,y]=project(a),[u,v]=project(a.map((x,i)=>x+(b[i]-x)*k));
    if(depth<3)p.line(x,y+1,u,v+1,ice[1]);
    p.line(x,y,u,v,ice[depth<2||k<1?7:6]);
  }
}

export function drawBlock(p,panes,block,n,view,shine,facets=false){
  const jolt=n===8||n===9?2:n===10||n===11||n===17?1:0;
  const project=point=>{
    const [x,y,z]=world(point);
    return view.project(x+jolt,-y,z);
  };
  const visible=new Set();
  drawCrystal(p,panes,{...block.whole,x:jolt},view,0,n,shine,ice,paintFace(block.whole,n,shine,visible,facets));
  if(n>=8&&n<19)cracking(p,block.seams,visible,project,n);
  if(n>=8&&n<14){
    const [x,y]=project(hit),k=(14-n)/6;
    sparkle(p,x,y,8*k,ice[6],ice[4],.6*k);
    flare(p,x,y,16*k*k,k,ice);
  }
}

export function drawBlockPiece(p,panes,q,n,view,shine){
  drawCrystal(p,panes,q,view,0,n,shine,ice,paintFace(q,n,shine));
}
