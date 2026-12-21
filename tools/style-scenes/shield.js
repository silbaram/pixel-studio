import {burst,ring,clamp,smooth,tau} from './brush.js';
import {fps} from './sequence.js';

export function shield(g,{body,impact,age,target}){
  if(!body&&!impact)return;
  const {edge,mid,lit,hot,spark}=g.roles;
  const f=body?Math.round(body.age*fps):age;
  const release=body?0:clamp((age+1)/14);
  const phase=tau*(f%24)/24;
  const open=body?smooth((f+1)/11):1;
  const opacity=1-smooth(release);
  const base=31;
  const halfWidth=34,top=-40;
  ring(g,0,base,19+open*24,9,opacity,phase,release*.72);
  if(g.fine)ring(g,0,base,13+open*21,6,opacity,phase+.3,.13+release);
  // Draw the shell as two open sides. The centre remains transparent.
  const path=g.fine?[[0,top],[12,-38],[24,-32],[33,-22],[38,-9],[38,4],[34,15],[25,25],[13,31],[0,34]]
    :[[0,top],[14,-31],[halfWidth,-25],[33,0],[25,15],[0,34]];
  for(const sign of [-1,1]){
    for(let i=1;i<path.length;i++){
      const [x,y]=path[i-1],[x1,y1]=path[i];
      const n=Math.max(Math.abs(x1-x),Math.abs(y1-y));
      for(let j=0;j<n;j++){
        const u=(i-1+j/n)/(path.length-1);
        if(u<1-open||release>0&&g.rand(Math.floor(u*22),sign+2)<release)continue;
        const px=sign*(x+(x1-x)*j/n),py=y+(y1-y)*j/n;
        const light=Math.cos(2*tau*u-phase+sign);
        const shift=release*(12+5*Math.sin(45*u));
        const X=px+sign*shift,Y=py-release*12;
        const nx=Math.abs(y1-y)>=Math.abs(x1-x)?sign:0,ny=nx?0:Math.sign(x-x1);
        g.line(X-3*nx,Y-3*ny,X+3*nx,Y+3*ny,edge,opacity);
        g.line(X-2*nx,Y-2*ny,X+2*nx,Y+2*ny,mid,opacity);
        if(g.fine)g.dot(X-nx,Y-ny,lit,opacity);
        g.dot(X,Y,light>.32?hot:lit,opacity);
        if(g.fine&&light>.64)g.dot(X+sign,Y-1,spark,opacity);
      }
    }
  }
  if(body){
    const y=top+(1-open)*46;
    g.poly([[-6,y],[0,y-9],[6,y],[0,y+9]],mid);
    g.poly([[-3,y],[0,y-6],[3,y],[0,y+6]],hot);
    g.glow(0,y,15,.72);
    if(g.fine&&open===1){
      for(const s of [-1,1]){
        g.line(27*s,-20,31*s,-9,lit);
        g.line(21*s,-26,27*s,-20,lit);
        const x=38*s;
        g.poly([[x,-9],[x+5,-2],[x,5],[x-5,-2]],edge);
        g.poly([[x,-7],[x+3,-2],[x,3],[x-3,-2]],hot);
        g.dot(x,-2,mid);
        g.star(32*s,-23,2+Math.sin(phase+s));
      }
    }
    if(impact){
      const x=impact.x-target.x,y=impact.y-target.y;
      burst(g,x,y,[11,18,13,7][age],-.18);
      g.star(x,y,6);
    }
  }else{
    const count=g.fine?19:10;
    for(let i=0;i<count;i++){
      const a=i*tau/count;
      const x=(31+release*14)*Math.cos(a),y=29*Math.sin(a)-release*18;
      g.star(x,y,3*(1-release),opacity);
    }
  }
}
