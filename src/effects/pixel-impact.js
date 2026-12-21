export function shards(p,{q,c,accent,light,dark,a,v,o,rand}){
  const hot=fx.mix(light,accent,.86),edge=fx.mix(fx.scale(c,.62),fx.hex('#83254d'),.32);
  const warm=fx.mix(c,light,.36);
  // Screen Y increases downwards. Centre the cone on the requested
  // counterclockwise heading, retaining the old full-circle sample order.
  const start=(360-o.direction-o.spread/2-o.twist*q)*Math.PI/180;
  for(let i=0;i<o.count;i++){
    const angle=start+(i+rand(i,0))*Math.PI*2/o.count*(o.spread/360);
    const x=Math.cos(angle),y=Math.sin(angle);
    const distance=o.range*(.38+.62*rand(i,1))*(1-(1-q)**3);
    const X=x*distance,Y=y*distance+q*q*o.gravity;
    const s=(1-q)*(.4+rand(i,2))*(o.size/100),alpha=a*Math.min(1,(1-q)*3);
    if(o.glow)p.glow(X,Y,2+s*5,c,alpha*o.glow*.65);
    // Points in the local direction of travel, with a separate normal
    // for the bevel. Small sparks end as single luminous pixels.
    const point=(u,v=0)=>[X+s*(x*u-y*v),Y+s*(y*u+x*v)];
    if(v===0){
      const len=13+rand(i,3)*11;
      const side=i%2?1:-1;
      const tip=point(2.85),left=point(-3,2.85*side),right=point(-4,-2.35*side);
      const tail=point(-len);
      p.poly([tip,left,tail,right],edge,alpha);
      p.poly([tip,point(-2,2*side),tail,point(-3,-1.55*side)],c,alpha);
      p.poly([tip,left,point(-len*.56)],warm,alpha);
      p.line(...point(-len*.56),X,Y,f=>f<.5?warm:hot,alpha);
      p.disc(X,Y,s*1.08,hot,alpha);
      if(s>.4){
        const peel=3.5+rand(i,4)*2.8;
        p.line(...point(-len*.86,side*(peel-2)),...point(-len*.56,side*peel),c,alpha);
        p.disc(...point(-len*.56,side*peel),s*.83,light,alpha);
      }
    }else if(v===1){
      const A=point(-11),B=point(-.8,3.6),C=point(4),D=point(-2,-3.5);
      const fold=point(-2.8,.6);
      p.poly([A,B,C,D],dark,alpha);
      p.poly([A,fold,D],c,alpha);
      p.poly([D,fold,C],light,alpha);
      p.poly([C,fold,B],warm,alpha);
      p.line(...fold,...C,hot,alpha);
      if(s>.65)p.line(...D,...C,light,alpha);
    }else{
      const b=(.72+.28*Math.sin(q*16+i))*s*4;
      const arm=b*(i%3 ? .86 : 1.14);
      p.poly([[X-arm,Y],[X,Y-b*.65],[X+arm,Y],[X,Y+b*.65]],c,alpha);
      p.line(X-arm,Y,X+arm,Y,warm,alpha);
      p.line(X,Y-b*1.56,X,Y+b*1.56,light,alpha);
      p.disc(X,Y,b*.37,hot,alpha);
    }
  }
}

export function ring(p,{r,q,c,accent,light,dark,a,v,o}){
  if(!a||q>=1)return;
  const spacing=o.spacing/100,span=1-spacing*(o.count-1);
  for(let j=0;j<o.count;j++){
    const u=(q-spacing*j)/span;
    if(u<0||u>=1)continue;
    // Only reverse the radius. Brightness and line width still decay with age.
    const travel=o.expansion==='안쪽으로'?1-u:o.expansion==='퍼졌다 모이기'?1-Math.abs(2*u-1):u;
    if(o.profile){
      fx.drawRingBand(p,o,u,v,j,travel);
      continue;
    }
    const reach=r*(1-.1*j),start=Math.min(8,reach*.2);
    const rx=reach-(reach-start)*(1-travel)**o.ease,ry=Math.max(1.5,rx*o.aspect/100);
    const w=Math.max(1.1,o.width*(1-u)**.8);
    const ix=Math.max(rx*.4,rx-w),iy=Math.max(ry*.35,ry-Math.max(1.05,w*(.4+.6*o.aspect/100)));
    const alpha=a*(1-.15*j)*Math.min(1,(1-u)*1.9);
    const power=alpha*o.glow*(1-u),halo=power?Math.min(20,rx*.6):0;
    const edge=u<.1?fx.mix(light,accent,.7):light;
    const glint=fx.mix(light,accent,.85),mid=fx.mix(c,light,.35);
    const shadow=fx.mix(dark,fx.hex('#352a58'),.32);
    const h=Math.max(ry,halo);
    p.each(-rx-halo,-h,rx+halo,h,(x,y,sx,sy)=>{
      // Partition the light as well as the colour so stacking the two
      // halves with the same settings reconstructs the exact full ring.
      if((v===1&&y<0)||(v===2&&y>=0))return;
      if(halo){
        const dx=Math.abs(x)-rx,d2=dx*dx+y*y;
        if(d2<halo*halo)p.add(sx,sy,c,power*(1-Math.sqrt(d2)/halo)**2);
      }
      const outer=x*x/(rx*rx)+y*y/(ry*ry);
      if(outer>1)return;
      const theta=Math.atan2(y/ry,x/rx);
      const crest=Math.max(0,Math.cos(5*theta-u*8+j))**3;
      const tooth=Math.max(0,Math.sin(12*theta-u*13));
      const ridge=Math.min(.25,w/rx)*(.72*crest+.34*tooth);
      const inner=x*x/(ix*ix)+y*y/(iy*iy);
      const inset=Math.max(0,1-ridge*2.2);
      // Flattening can squeeze the band below one pixel near the tips.
      // Keep the last interior pixel of each row and column along the rim.
      if(inner<inset&&outer+(2*Math.abs(x)+1)/(rx*rx)<=1&&outer+(2*Math.abs(y)+1)/(ry*ry)<=1)return;
      const depth=inner<inset?0:(1-outer)/(inner/inset-outer);
      // Sweep reflections along the ellipse, independent of perspective.
      // Both halves use the same phase and the same continuous silhouette.
      const facet=Math.cos(theta*6-u*6.28+j*1.7+depth*.85);
      const gleam=Math.cos(theta*4+u*7-j*.74-depth*.72);
      let ink=depth<.18?edge:depth<.52?c:depth<.78?dark:shadow;
      if(facet>.15&&depth<.68)ink=depth<.32?glint:mid;
      if(gleam>.83&&depth<.89)ink=gleam>.955?glint:edge;
      if(depth>.79&&facet>.28)ink=c;
      if(crest>.68&&depth<.83)ink=crest>.92?glint:mid;
      p.blendPx(sx,sy,ink,alpha);
    });
  }
}

export function wave(p,{r,q,c,dark,light,a,v,o}){
  for(let j=0;j<2;j++){
    const u=q-j*.14;
    if(u<0)continue;
    const R=r*(1-Math.pow(1-u,3))*(j ? .8:1)+1;
    const w=Math.max(1,o.width*(1-u)),alpha=a*(1-q*q)*(j ? .62:1),tint=j?c:light;
    const hot=fx.mix(light,fx.hex('#ffffff'),.62);
    const phase=u*2.3+j*1.6;
    if(v===0){
      // Separate the shock front, the trailing shade and loose outer arcs.
      const bound=R+4;
      p.each(-bound,-bound,bound,bound,(x,y,sx,sy)=>{
        const d=R-Math.sqrt(x*x+y*y);
        if(d< -3||d>w+3)return;
        const theta=Math.atan2(y,x)-phase;
        const peak=Math.cos(theta*6),fragment=Math.cos(theta*12-.8);
        let ink=0;
        if(d< -1)ink=d< -1.82&&peak>.1?c:0;
        else if(d<0)ink=fragment>.3?hot:0;
        else if(d<.95)ink=peak>-.32?hot:tint;
        else if(d<w)ink=fragment>.56?tint:c;
        else if(d<w+1)ink=dark;
        else if(d>w+2&&peak<-.45)ink=light;
        if(ink)p.blendPx(sx,sy,ink,alpha);
      });
    }else if(v===1){
      for(let i=0;i<6;i++){
        const rad=Math.PI/3,at=rad*(i+j*.5);
        const pt=k=>[k*Math.cos(at),k*Math.sin(at)];
        const end=k=>[k*Math.cos(at+rad),k*Math.sin(at+rad)];
        p.beam(...pt(R),...end(R),w+1,dark,alpha);
        p.beam(...pt(R),...end(R),w,tint,alpha);
        p.line(...pt(R),...end(R),hot,alpha);
        p.disc(...pt(R),w*.8,hot,alpha);
      }
    }else{
      for(let i=0;i<5;i++){
        const start=i*Math.PI*.4+u*(j?-2:2);
        p.arc(0,0,R+1,f=>1+w*f,start,start+1.06,tint,alpha);
        p.arc(0,0,R+1,1,start+.46,start+1.06,hot,alpha);
        p.arc(0,0,R+3,1,start+.12,start+.89,c,alpha);
      }
    }
  }
}
