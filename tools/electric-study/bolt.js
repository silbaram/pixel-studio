// Path subdivision uses the original MIT-licensed pixelfx helper. Keeping the
// initial RNG draws and displacement matches its main channel at half scale.
// See upstream/src/fx/lightning/_lib.js and lightning-strike.js for credits.
import {Rng,rand,hex} from '../../upstream/src/core/index.js';
import {createFrame,painterFor} from '../../upstream/src/core/fx.js';
import {zigzag} from '../../upstream/src/fx/lightning/_lib.js';

export const width=176,height=144,x0=88,y0=114,fps=30,contact=23,duration=90;
export const strikes=[23,32,38];
const envelope=[1,.72,.30,.95,.50,.80,.22];
const gains=[1,.80,.55];
const ink=['#151438','#292462','#3e3ca6','#465edf','#318fff','#64cdff','#bef5ff','#ffffff'].map(hex);
const clamp=n=>Math.max(0,Math.min(1,n));

// Clip forks at the boundary without altering the main channel or its anchors.
export function pathsFor(seed){
  const r=new Rng(seed),x=r.range(8,18)*(r.chance(.5)?1:-1);
  const {paths}=zigzag(r,x,-224,0,-1,.17,.5);
  const result=[];
  for(const {pts,w} of paths){
    const points=[];
    for(const [px,py] of pts){
      if(w<1&&(Math.abs(px)>115||py>-3||py< -218))break;
      points.push([px*.5,Math.max(-110,Math.min(0,(py+1)*110/223))]);
    }
    if(w===1||points.length>3)result.push({points,w});
  }
  return result;
}

export function charge(n,steady=false){
  const i=strikes.findLastIndex(t=>n>=t);
  if(i<0)return {i,age:n-contact,k:0};
  const age=n-strikes[i];
  return {i,age,k:age<envelope.length?gains[i]*(steady ? .64:envelope[age]):0};
}

// Ink the same geometry into a fine or coarse grid. The brightest mark wins
// where branches cross. Light is stored separately from the shape.
function brush(frame,retro){
  const step=retro?2:1;
  const field=new Uint8Array(width*height);
  const mark=(x,y,level)=>{
    if(x< -x0||x>=width-x0||y< -y0||y>=height-y0)return;
    const i=Math.floor((y0+y)/step)*step*width+Math.floor((x0+x)/step)*step;
    if(level>field[i])field[i]=level;
  };
  function dot(x,y,tone,thick=false){
    if(thick){
      mark(x-step,y,tone-2);mark(x+step,y,tone-2);
      mark(x,y-step,tone-2);mark(x,y+step,tone-2);
    }
    mark(x,y,tone);
  }
  function line(a,b,tone,thick=false){
    const dx=b[0]-a[0],dy=b[1]-a[1];
    const len=Math.ceil(Math.max(Math.abs(dx),Math.abs(dy))*1.5)||1;
    for(let j=0;j<=len;j++)dot(a[0]+dx*j/len,a[1]+dy*j/len,tone,thick);
  }
  const p=painterFor(frame);
  function halo(x,y,r,k){
    if(!retro&&k>0)p.glow(x,y,r,ink[4],k);
  }
  function finish(){
    for(let i=0;i<field.length;i+=step){
      const tone=field[i];
      if(!tone)continue;
      const c=retro?ink[tone<=2?1:tone<=4?3:tone<=6?5:7]:ink[tone];
      for(let dy=0;dy<step;dy++)for(let dx=0;dx<step;dx++){
        const j=i+dy*width+dx;
        frame.color[j]=c;
        frame.light[j]=0;
      }
    }
    // Short stepped halos instead of full-precision light gradients.
    if(!retro)for(let j=0;j<field.length;j++){
      const v=frame.light[j];
      if(!v)continue;
      const b=v>>>16&255;
      const k=b<7?0:b<23?12:b<52?33:b<101?74:140;
      frame.light[j]=(k>>2)|((k*3>>2)<<8)|(k<<16);
    }
    return frame;
  }
  return {dot,line,halo,finish};
}

function leader(g,n,paths,forks){
  const progress=clamp((n-13)/9);
  const reach=-110+95*progress**1.2;
  if(progress>0)for(const {points,w} of paths){
    if(!forks&&w<1)continue;
    for(let j=1;j<points.length;j++){
      const [x,y]=points[j];
      if(y>reach)break;
      g.line(points[j-1],points[j],y>reach-10?(w===1?6:4):(w===1?3:2));
      if(j%4===0&&y>-103)g.halo(x,y,5,.14);
    }
  }
  if(n>18){
    const h=2.8*(n-18);
    g.line([0,0],[1,-h*.55],6);
    g.line([1,-h*.55],[-1,-h],5);
  }
  const rx=14*clamp(n/7);
  for(let j=0;j<24;j++){
    const a=j*Math.PI/12+n*.042;
    const x=Math.cos(a)*rx,y=Math.sin(a)*rx*.25;
    g.line([x,y],[x+Math.sin(a)*1.5,y],y>0?4:2);
  }
  g.halo(0,0,10,.15+.4*progress);
}

function ground(g,seed,age,i,k,n){
  // The leading edge travels outwards along a stable crack. Hot fragments
  // take independent parabolic paths and fall below their launch point.
  const elapsed=n-contact;
  const front=1-(1-clamp((elapsed+1)/11))**3;
  for(let j=0;j<7;j++){
    const r=new Rng(seed*91+j+17);
    const dir=j%2?-1:1,slope=r.range(-.19,.18),length=r.range(6,14);
    let a=[0,0];
    for(let t=1;t<=length*front;t++){
      const b=[a[0]+dir*r.range(1.4,3.4),a[1]+r.range(-1.1,1.1)+slope];
      const fresh=t>length*front-2&&elapsed<10;
      if(elapsed<30+Math.floor(12*rand(seed,j,t))){
        g.line(a,b,fresh?6:k>.6&&t<6?5:elapsed<18?3:1);
        if(k>.1&&Math.abs(t-age*2)<2)g.line([a[0],a[1]-1],[b[0],b[1]-2],6);
      }
      a=b;
    }
  }
  for(let s=0;s<=i;s++){
    const t=n-strikes[s];
    if(t<=0||t>25)continue;
    const r=new Rng(seed+s*43);
    for(let j=0;j<Math.ceil(24*gains[s]);j++){
      const vx=r.range(-3.5,3.5),vy=r.range(1.4,5.5),life=r.range(6,23);
      const x=t*vx*(1-t*.013),y=t*(t*.18-vy);
      if(t>life||y>3||Math.abs(x)>76)continue;
      g.line([x,y],[x+vx*.53,y+(t*.36-vy)*.53],t<life*.3?7:t<life*.65?5:3);
      if(j%3===0)g.halo(x,y,4,.22*(1-t/life));
    }
  }
  if(k>0){
    const len=2+12*k*(age===0?1:.4);
    g.line([-len,0],[len,0],6);
    g.line([-len*.33,0],[len*.33,0],7,true);
    g.halo(0,-3,22,k*.93);
  }
}

export const gapThreshold=.35;

export function candidate(seed,n,{retro=false,forks=true,steady=false,surface=true,gaps=false}={}){
  const frame=createFrame(width,height,-x0,-y0);
  if(n<=0||n>=duration)return frame;
  const paths=pathsFor(seed);
  const g=brush(frame,retro);
  if(n<contact){
    leader(g,n,paths,forks);
    return g.finish();
  }
  const {i,age,k}=charge(n,steady);
  if(surface)ground(g,seed,age,i,k,n);
  const discharge=i<2||age<7;
  for(const {points,w} of paths){
    const trunk=w===1;
    if(!trunk&&(!forks||i!==0||k<.45))continue;
    const drift=([x,y])=>[x+i*.75*Math.sin(-Math.PI*y/110),y];
    let a=drift(points[0]);
    for(let j=1;j<points.length;j++){
      const b=drift(points[j]),[x,y]=b;
      if(!discharge){
        const end=8+Math.round(20*(.5*rand(seed,j,5)+.5*(1+y/110)));
        if(age<end)g.line(a,b,age<10?5:age<14?4:age<19?3:2);
        else if(age<end+5&&j%6===0)g.dot(x,y+age-end,3);
      }else if(trunk){
        const tone=k>.56?7:k>.23?6:k>0?5:4;
        // Only suppress the weak channel ink. The halo, strike clock,
        // surface, branches and subsequent cooling use the same inputs.
        if(!gaps||k>=gapThreshold)g.line(a,b,tone,k>.55||k>.32&&j%7<3);
        if(j%3===0&&y>-97)g.halo(x,y,10,.40*k);
      }else{
        const taper=j/points.length;
        if(!retro||w>.4&&taper<.8)g.line(a,b,taper<.25?6:taper<.7?5:4);
        if(j%4===0&&y>-102)g.halo(x,y,5,k*.22);
      }
      a=b;
    }
  }
  return g.finish();
}
