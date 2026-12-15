// materialProject embeds this function in the exported source. All motion
// depends on playback time, so seeking does not require a simulation history.
export function beam(p,{q,t,c,dark,a,v,o}){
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
