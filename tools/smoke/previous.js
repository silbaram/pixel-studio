// Frozen before the pixel art pass. Only the comparison tool and regression
// tests import these renderers. The editor always uses the current material.
function body(p,{r,t,c,accent,light,dark,a,v,o}){
  const b=r*(1+o.pulse*.14*Math.sin(t*16*o.pulseSpeed));
  const core=o.coreSize/100;
  t*=o.motion;
  if(o.glow)p.glow(0,0,b*2.2,c,a*o.glow*.8);
  // Paint the rear half of each orbit behind the silhouette.
  const orbit=front=>{
    for(let i=0;i<o.satellites;i++){
      const theta=t*3+i*2*Math.PI/o.satellites;
      if((Math.sin(theta)>=0)!==front)continue;
      const point=u=>[b*1.7*Math.cos(u),b*(.72*Math.sin(u)-.32*Math.cos(u))];
      const [x,y]=point(theta),size=Math.max(1.5,b*(front ? .14 : .1));
      for(let j=0;j<5;j++)p.line(...point(theta-j*.08),...point(theta-(j+1)*.08),light,a*(1-j/5));
      p.disc(x,y,size,c,a);
      p.disc(x,y,size*.65,accent,a);
      if(o.glow)p.glow(x,y,size*3,light,a*o.glow*.65);
    }
  };
  orbit(false);
  if(v===0){
    p.disc(0,0,b,dark,a);
    p.disc(1,-1,b*.91,c,a);
    p.disc(3,-2,b*.7,light,a);
    if(core)p.disc(4,-3,b*.43*core,accent,a);
    p.arc(0,0,b+3,1.5,t*6,t*6+2.8,light,a);
  }else if(v===1){
    const w=b*1.42, h=b*(.76+.13*Math.sin(t*8));
    p.poly([[-w,0],[-.35*b,-h],[w,0],[-.35*b,h]],dark,a);
    p.poly([[-w,0],[-.35*b,-h],[w,0]],c,a);
    p.poly([[w,0],[-.35*b,h],[-.05*b,0]],light,a);
    // Keep the highlight inside the crystal, even at maximum core size.
    if(core){
      const reach=Math.min(1,core);
      const inset=Math.max(0,core-1)*.65;
      p.poly([[-.35*b*reach,-h*reach],[(-.05-inset)*b*reach,0],[w*reach,0]],accent,a);
    }
    p.line(-w,0,w,0,light,a);
  }else{
    const pts=Array.from({length:12},(_,i)=>{
      const theta=t*2+i*Math.PI/6,dist=b*(i%2 ? .6:1.35);
      return [Math.cos(theta)*dist,Math.sin(theta)*dist];
    });
    p.poly(pts,c,a);
    for(let i=0;i<12;i+=2)p.poly([[0,0],pts[i],pts[i+1]],light,a);
    if(core)p.disc(0,0,b*.35*core,accent,a);
  }
  orbit(true);
}

function trail(p,{t,c,light,dark,a,v,o,rand}){
  const w=o.width/2,L=o.length;
  t*=o.flow;
  const curve=u=>o.bend*u*u+o.sway*Math.sin(u*9-t*7)*Math.sin(u*Math.PI);
  const count=Math.round([9,42,2][v]*o.density/100);
  if(o.glow){
    for(let j=0;j<20;j++){
      const u=j/20,thickness=Math.min(10,4+w)*(1-u*.55);
      p.glow(-L*u,-curve(u),thickness,c,a*o.glow*(1-u)*Math.min(.6,L/(20*thickness)));
    }
  }
  if(v===0){
    for(let j=0;j<count;j++){
      const len=L*(.55+.4*rand(j,1)+.05*Math.sin(t*17+j));
      const y=w*(rand(j,2)-.5)*2;
      const tip=y+w*Math.sin(t*12+j)*.7;
      const u=len/L;
      p.poly([[0,y-w*.55],[-len*.6,y*.7-curve(.6*u)],[-len,tip-curve(u)],
        [-len*.55,y+w*.46-curve(.55*u)],[0,y+w*.55]],j<3?dark:c,a*.85);
    }
    p.poly([[0,-w*.7],[-L*.76,Math.cos(t*16)*w*.3-curve(.76)],[0,w*.7]],light,a);
  }else if(v===1){
    for(let i=0;i<count;i++){
      const u=(rand(i,0)+t*(1+rand(i,1)))%1;
      const x=-L*u,y=(rand(i,2)-.5)*w*(2+u*2);
      p.beam(x,y-curve(u),x+L*.06,y-curve(Math.max(0,u-.06)),1+rand(i,3)*3*(1-u),i%3?c:light,a*(1-u));
    }
  }else{
    for(let j=0;j<count;j++)for(let i=0;i<40;i++){
      const u=i/40;
      const y=f=>w*Math.sin(f*8-t*10+j*2*Math.PI/count)*(1-f*.5)-curve(f);
      p.beam(-u*L,y(u),-(u+.025)*L,y(u+.025),1+w*.52*(1-u),j%2?light:c,a*(1-u*.88));
    }
  }
}

function glow(p,{r,t,q,c,light,a,v,o}){
  const k=a*o.glow*(.9+.1*Math.sin(t*12*o.shimmer))*(1-q*o.fade/100);
  r*=1-o.pulse/100*(.5-.5*Math.cos(t*6));
  const core=o.coreSize/100;
  for(let i=0;i<o.rays;i++){
    const angle=t*.6+(i+.5)*2*Math.PI/o.rays;
    const len=r*(.78+.14*Math.cos(t*5));
    const x=Math.cos(angle)*len,y=Math.sin(angle)*len;
    p.glowLine(x*.16,y*.16,x,y,Math.max(2,r*.07),light,k*.54);
  }
  if(v===0){
    p.glow(0,0,r,c,k*1.2);
    p.glow(0,0,r*.47*core,light,k*.7);
  }else if(v===1){
    p.glow(0,0,r*.6*core,c,k);
    for(let i=0;i<4;i++){
      const angle=t*.6+i*Math.PI/4,len=r*(i%2 ? .42:.88);
      const x=Math.cos(angle)*len,y=Math.sin(angle)*len;
      p.glowLine(-x,-y,x,y,Math.max(2,r*.08),i%2?light:c,k*.48);
    }
  }else{
    p.glowRing(0,0,r*(.56+.08*Math.sin(t*8)),r*.22,c,k*1.2);
    p.glow(0,0,r*.36*core,light,k*.6);
  }
}

function wave(p,{r,q,c,light,a,v,o}){
  for(let j=0;j<2;j++){
    const u=q-j*.14;
    if(u<0)continue;
    const R=r*(1-Math.pow(1-u,3))*(j ? .8:1)+1;
    const w=Math.max(1,o.width*(1-u)),alpha=a*(1-q*q)*(j ? .62:1),tint=j?c:light;
    if(v===0){
      p.ring(0,0,R,w,tint,alpha);
      p.ring(0,0,R+2,1,c,alpha*.72);
    }else if(v===1){
      for(let i=0;i<6;i++){
        const rad=Math.PI/3,at=rad*(i+j*.5);
        p.beam(R*Math.cos(at),R*Math.sin(at),R*Math.cos(at+rad),R*Math.sin(at+rad),w,tint,alpha);
      }
    }else{
      for(let i=0;i<5;i++){
        const start=i*Math.PI*.4+u*(j?-2:2);
        p.arc(0,0,R,w,start,start+.88,tint,alpha);
      }
    }
  }
}

// Evaluate the two ellipse boundaries in local space.
function ring(p,{r,q,c,accent,light,dark,a,v,o}){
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
    const ix=Math.max(rx*.4,rx-w),iy=Math.max(ry*.35,ry-Math.max(1.05,w*(.24+.76*o.aspect/100)));
    const alpha=a*(1-.15*j)*Math.min(1,(1-u)*1.9);
    const power=alpha*o.glow*(1-u),halo=power?Math.min(20,rx*.6):0;
    const edge=u<.1?fx.mix(light,accent,.7):light;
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
      const inner=x*x/(ix*ix)+y*y/(iy*iy);
      // Flattening can squeeze the band below one pixel near the tips.
      // Keep the last interior pixel of each row and column along the rim.
      if(inner<1&&outer+(2*Math.abs(x)+1)/(rx*rx)<=1&&outer+(2*Math.abs(y)+1)/(ry*ry)<=1)return;
      const depth=inner<1?0:(1-outer)/(inner-outer);
      p.blendPx(sx,sy,depth<.32?edge:depth<.72?c:dark,alpha);
    });
  }
}

function shards(p,{q,c,light,dark,a,v,o,rand}){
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
    if(v===0){
      p.beam(X,Y,X-x*14*s,Y-y*14*s,1+s,c,alpha);
      p.line(X,Y,X-x*4*s,Y-y*4*s,light,alpha);
    }else if(v===1){
      const a1=[X-x*10*s,Y-y*10*s],a2=[X-y*3*s,Y+x*3*s],a3=[X+x*4*s,Y+y*4*s];
      p.poly([a1,a2,a3,[X+y*3*s,Y-x*3*s]],i%3?c:dark,alpha);
      p.poly([a1,a2,a3],light,alpha);
    }else{
      const b=(.72+.28*Math.sin(q*16+i))*s*3;
      p.line(X-b,Y,X+b,Y,c,alpha);
      p.line(X,Y-b*1.6,X,Y+b*1.6,light,alpha);
    }
  }
}

function smoke(p,{q,c,light,dark,a,v,o,rand}){
  q/=o.lifetime/100;
  if(q>=1)return;
  for(let i=0;i<o.count;i++){
    const angle=i*2.4+q*4;
    const spread=v===2?Math.cos(angle)*(8+q*26):(rand(i,1)-.5)*(v===1?105:60)*Math.sqrt(q);
    const gust=o.turbulence*Math.sin(q*Math.PI)*Math.sin(angle+q*6);
    const x=spread*(o.spread/100)+o.drift*q+gust;
    const y=-o.rise*q*(.5+rand(i,2)*.5)+(v===2?Math.sin(angle)*10:(rand(i,3)-.5)*24*q);
    const alpha=a*Math.min(1,q*8)*(1-q)**1.4;
    const r=(o.startSize+(20-o.startSize)*q)*(.7+rand(i,4)*.55);
    if(o.glow)p.glow(x,y,r,light,alpha*o.glow*.36);
    if(v===0){
      p.disc(x,y,r,dark,alpha*.48);
      p.disc(x-2,y-3,r*.85,c,alpha*.44);
      p.arc(x-2,y-3,r*.85,1,3.7,5.4,light,alpha*.36);
    }else if(v===1){
      p.beam(x-r,y,x+r,y,r*.85,c,alpha*.26);
      p.line(x-r*1.5,y,x+r*1.5,y,light,alpha*.5);
    }else{
      p.arc(x,y,r,Math.max(1,r*.38),angle,angle+3.6,c,alpha*.66);
      p.arc(x,y,r,1,angle,angle+2,light,alpha*.8);
    }
  }
}

function beam(p,{q,t,c,dark,a,v,o}){
  if(!a||q>=1)return;
  const core=fx.hex(o.coreColor),rim=fx.mix(c,core,.44);
  const tau=Math.PI*2,L=o.length,phase=t*o.speed;
  const release=Math.max(0,(q-.72)/.28);
  const tail=o.ending==='끝으로 수축'?release**2:0;
  const head=1-(1-Math.min(1,q*5*o.speed))**2;
  const fade=o.ending==='서서히 사라짐'?1-release:1;
  const alpha=a*fade,energy=alpha*o.glow;
  const start=-L/2+L*tail,end=-L/2+L*head;
  const bend=Math.min(32,L*.22),twist=Math.min(19,L*.1);
  const strand=1/Math.sqrt(o.count);
  const cap=(x,y,size,power)=>{
    const h=size*(.92+.08*Math.cos(tau*phase*3));
    if(energy)p.glow(x,y,Math.min(20,h*2),c,energy*power);
    p.poly([[x-h*.75,y],[x,y-h],[x+h*.75,y],[x,y+h]],c,alpha);
    p.poly([[x-h*.6,y],[x,y-h*.72],[x+h*.6,y],[x,y+h*.72]],core,alpha);
  };

  // Anchor both ends. A helix changes depth as it winds around the axis.
  // The travelling highlight moves independently of the envelope.
  for(let i=0;i<o.count;i++){
    const lane=i-(o.count-1)/2,angle=tau*i/o.count;
    const path=u=>{
      const envelope=Math.sin(Math.PI*u);
      const sweep=v===2?twist*Math.sin(tau*(2*u-phase)+angle)
        :lane*Math.min(12,L*.12)-(v===1?bend:0);
      return envelope*(sweep+o.wobble*Math.sin(tau*(3*u-2*phase)+angle));
    };
    // Each column owns its light samples. Overlapping segment end caps
    // would otherwise leave bright seams, especially on tight curves.
    for(let x=Math.floor(start);x<end;x++){
      const u=Math.max(0,Math.min(1,(x+.5)/L+.5));
      const y=path(u),slope=path(u+.5/L)-path(u-.5/L);
      const depth=v===2 ? .75+.25*Math.cos(tau*(2*u-phase)+angle) : 1;
      const r=Math.max(.7,(o.startWidth+(o.endWidth-o.startWidth)*u)*.5*strand*depth);
      const pulse=Math.max(0,Math.cos(tau*(2*u-phase*2)+angle))**8;
      const width=r+Math.abs(slope)*.5;
      const halo=energy?5+r*.8:0,extent=width+halo;
      p.each(x,y-extent,x+1,y+extent,(lx,ly,sx,sy)=>{
        if(lx<x||lx>=x+1||lx<start||lx>end)return;
        const d=Math.abs(ly-y),f=d/width;
        if(f<=1){
          const ink=f<.32+pulse*.27?core:f<.56?rim:f<.82?c:dark;
          p.blendPx(sx,sy,ink,alpha*depth);
        }
        if(d<extent&&energy)p.add(sx,sy,c,energy*strand*(.48+.36*pulse)*(1-d/extent)**2);
      });
    }
    // Broken slivers travel alongside the envelope, never beyond its ends.
    for(let j=0;j<6;j++){
      const u=(j*.381966+phase*.85+i*.19)%1;
      if(u<tail||u>head)continue;
      const envelope=Math.sin(Math.PI*u);
      const offset=(j%2?1:-1)*(5+(j%3)*2+o.startWidth*.4)*envelope;
      const steps=3+2*(j%3);
      for(let k=0;k<steps&&u-k/L>=tail;k++){
        const at=u-k/L;
        p.blend(L*(at-.5),path(at)+offset,k?c:rim,alpha*envelope*(1-k/steps));
      }
    }
    // During extension and retraction the strands have distinct endpoints.
    // Draw a shared cap only where they meet, so glow never stacks there.
    if(tail>0)cap(start,path(tail),(3+o.startWidth*.53)*strand,strand);
    if(head>0&&head<1)cap(end,path(head),(3+o.endWidth*.53)*strand,strand);
  }
  if(tail===0)cap(start,0,3+o.startWidth*.53,1);
  if(head===1)cap(end,0,3+o.endWidth*.53,1);
}

export const previous={body,trail,glow,wave,ring,shards,smoke,beam};
