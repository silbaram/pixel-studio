import {fx,createFrame} from '../../src/core/runtime.js';
import {Painter} from '../../vendor/pixelfx/painter.js';
import {makeSurface,detailedInk,flatInk} from '../style-lab/paint.js';
import {studyProfile} from '../style-lab/project.js';
import {createPixelTools,pixelTokens} from '../../src/effects/pixel-style.js';
import {effects} from './sequence.js';

export const width=176,height=144;
export const tau=Math.PI*2;
export const clamp=x=>Math.max(0,Math.min(1,x));
export const smooth=x=>clamp(x)**2*(3-2*clamp(x));

const colours={
  lightning:['#291145','#491383','#7032c4','#9344ed','#bc7aff','#ddb2ff','#fff3fe','#ffffff'],
  shield:['#081e37','#0c4255','#086573','#00a295','#0fd59b','#4afbb1','#caffd9','#ffffff'],
  smoke:['#221e36','#35304c','#55486b','#766382','#a48ca2','#d2adb1','#f6c8a4','#fff1c8']
};
const glow=createPixelTools(fx,pixelTokens('glow',{thresholds:[.72,.48,.23,.01],power:[.38,.21,.105,.052]}));

export function brush(id,style,seed,pivot=effects[id].pivot,frameHeight=height){
  if(!['detail','retro'].includes(style))throw Error('Unknown painting style');
  const fine=style==='detail',step=fine?1:2;
  const inks=id==='smoke'&&!fine?
    ['#171732','#222040','#39355f','#504878','#655b91','#786ca0','#c6c5f2','#e8ecff']:colours[id];
  const palette=inks?(fine?inks:[0,2,2,2,5,5,6,6].map(i=>inks[i]))
    :studyProfile('body',id==='fireball'?'fire':'ice',style).palette;
  if(id==='fireball')palette.push(...(fine?
    ['#302033','#45293c','#683c46','#92504a','#d87d52','#ffc277']:
    ['#52263c','#52263c','#52263c','#b3614d','#b3614d','#ffcb7c']));
  const frame=createFrame(width,frameHeight);
  const p=new Painter(frame).place(width/2,pivot);
  const g=makeSurface({left:-width/2,top:-pivot,width,height:frameHeight,step});
  const paint=(fine?detailedInk:flatInk)(palette.map(fx.hex));
  const lights=[];
  // Resolve the entire surface before outlining it. A single band maximum
  // keeps overlapping light sources from bleaching opaque faces.
  function finish(){
    g.paint(p,paint);
    if(fine&&lights.length){
      const tint=fx.hex(palette[3]);
      for(const {cx,cy,radius,k} of lights){
        p.each(cx-radius,cy-radius,cx+radius,cy+radius,(x,y,sx,sy)=>{
          const i=sy*width+sx;
          if(frame.color[i])return;
          const band=glow.band(1-((x-cx)**2+(y-cy)**2)/(radius*radius));
          if(!glow.visible(band,sx,sy))return;
          const previous=frame.light[i];
          frame.light[i]=0;
          p.add(sx,sy,tint,k*glow.power[band]);
          frame.light[i]=Math.max(frame.light[i],previous);
        });
      }
    }
    return frame;
  }
  return {...g,fine,step,frame,finish,rand:(i,j=0)=>fx.rand(seed,i,j),
    glow:(cx,cy,radius,k=1)=>lights.push({cx,cy,radius,k})};
}

export function ring(g,cx,cy,rx,ry,amount=1,turn=0,gaps=0){
  if(rx<2||amount<=0)return;
  const {shade,mid,lit,hot}=g.roles;
  const n=Math.ceil(tau*rx);
  for(let i=0;i<n;i++){
    const a=tau*i/n;
    if(gaps&&Math.sin(a*5+turn)<gaps-1)continue;
    const x=cx+rx*Math.cos(a),y=cy+ry*Math.sin(a);
    const edge=Math.cos(3*a+turn);
    g.dot(x,y+g.step,edge>0?mid:shade,amount);
    g.dot(x,y,edge>.52?hot:edge>-.5?lit:mid,amount);
  }
}

export function ray(g,x,y,a,len,w,tone,alpha=1){
  if(len<1||alpha<=0)return;
  const dx=Math.cos(a),dy=Math.sin(a);
  g.poly([[x-w*dy,y+w*dx],[x+len*dx,y+len*dy],[x+w*dy,y-w*dx]],tone,alpha);
}

export function burst(g,x,y,r,rotation=0){
  const {base,mid,lit,hot,spark}=g.roles;
  if(!g.fine){
    for(const [scale,tone] of [[1,base],[.8,mid],[.56,hot]]){
      const len=r*scale;
      g.poly([[x-len*.6,y],[x,y-len*.6],[x+len*.6,y],[x,y+len*.6]],tone);
      for(let j=0;j<4;j++)ray(g,x,y,j*tau/4,len,len*.16,tone);
    }
    return;
  }
  for(let i=0;i<8;i++){
    const a=i*tau/8+rotation;
    const len=r*(i%2 ? .54 : 1);
    ray(g,x,y,a,len,r*.20,base);
    ray(g,x,y,a,len*.86,r*.155,mid);
    ray(g,x,y,a,len*.69,r*.12,lit);
    ray(g,x,y,a,len*.57,r*.085,hot);
  }
  const s=r*.21;
  g.poly([[x-s,y],[x,y-s],[x+s,y],[x,y+s]],spark);
  g.star(x,y,r*.33);
  g.glow(x,y,r*1.32,1);
}
