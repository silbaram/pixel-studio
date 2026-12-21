// Embedded in exported projects. Every drawing can be replayed from its time.
export function beam(p,{q,t,c,pixel,a,v,o}){
  if(!a||q>=1)return;
  const tau=Math.PI*2,L=o.length,phase=t*o.speed;
  const release=Math.max(0,(q-.72)/.28);
  const tail=o.ending==='끝으로 수축'?release**2:0;
  const head=1-(1-Math.min(1,q*5*o.speed))**2;
  const alpha=a*(o.ending==='서서히 사라짐'?1-release:1);
  const start=L*(tail-.5),end=L*(head-.5);
  const bend=Math.min(32,L*.22),twist=Math.min(19,L*.1);
  const strand=1/Math.sqrt(o.count);
  const {ink,bands}=pixel.palette(c,fx.hex(o.coreColor));

  // Resolve overlaps before drawing. Light takes the strongest band only.
  // A solid pixel always wins, then the nearer strand, then the brighter tone.
  // Groups of four palette entries, from back to front.
  const glint=bands.length+1,body=glint+ink.length,tip=body+3*ink.length;
  const pixels=new Uint8Array(p.w*p.h),used=[];
  const mark=(sx,sy,value)=>{
    const at=(sy-p.oy)*p.w+sx-p.ox;
    if(value<=pixels[at])return;
    if(!pixels[at])used.push(at);
    pixels[at]=value;
  };
  const halo=(sx,sy,f)=>{
    if(!o.glow)return;
    const band=pixel.band(f);
    if(pixel.visible(band,sx,sy))mark(sx,sy,bands.length-band);
  };
  const turn=(o.raySpeed??0)*t*Math.PI/180,cos=Math.cos(turn),sin=Math.sin(turn);
  const showStart=o.caps!=='끝만'&&o.caps!=='숨김',showEnd=o.caps!=='시작만'&&o.caps!=='숨김';
  const cap=(x,y,size)=>{
    const h=size*(.94+.06*Math.cos(tau*phase*3));
    const span=Math.min(20,h*2.12),reach=Math.min(h,12.8);
    p.each(x-span,y-span,x+span,y+span,(px,py,sx,sy)=>{
      const dx=px-x,dy=py-y,dist=Math.sqrt(dx*dx+dy*dy);
      const ax=Math.abs(dx*cos+dy*sin)/reach,ay=Math.abs(dy*cos-dx*sin)/reach;
      const ray=Math.max(ax,ay)+5*Math.min(ax,ay);
      const shape=Math.min(dist/h,ray*.48);
      if(shape<.73)mark(sx,sy,tip+(shape<.27?3:shape<.45?2:shape<.6?1:0));
      else halo(sx,sy,(dist-h*.65)/(span-h*.65));
    });
  };

  for(let i=0;i<o.count;i++){
    const lane=i-(o.count-1)/2,angle=tau*i/o.count;
    const path=u=>{
      const envelope=Math.sin(Math.PI*u);
      const sweep=v===2?twist*Math.sin(tau*(2*u-phase)+angle)
        :lane*Math.min(12,L*.12)-(v===1?bend:0);
      return envelope*(sweep+o.wobble*Math.sin(tau*(3*u-2*phase)+angle));
    };
    for(let x=Math.floor(start);x<end;x++){
      const u=Math.max(tail,Math.min(head,(x+.5)/L+.5));
      const y=path(u),slope=path(u+.5/L)-path(u-.5/L);
      const depth=v===2 ? .5+.5*Math.cos(tau*(2*u-phase)+angle) : 1;
      const r=(o.startWidth+(o.endWidth-o.startWidth)*u)*.5*strand*(.58+.42*depth);
      const pulse=Math.max(0,Math.cos(tau*(2*u-phase*2)+angle))**8;
      const crest=Math.sin(tau*(3*u-2*phase)+angle);
      // Include the full rise across a column, even on a one-pixel curve.
      const width=Math.max(.72,r*(1+.18*pulse+.08*crest))+.5*Math.abs(slope);
      const fringe=4+r*.65+2*pulse,extent=width+(o.glow?fringe:0);
      const base=body+ink.length*Math.floor(depth*2);
      p.each(x,y-extent,x+1,y+extent,(lx,ly,sx,sy)=>{
        if(lx<x||lx>=x+1||lx<start||lx>end)return;
        const d=ly-y,f=Math.abs(d)/width;
        if(f>1){halo(sx,sy,(Math.abs(d)-width)/fringe);return;}
        const axis=Math.abs(d+width*.14*crest);
        // The rear of a helix recedes by one tone, never by translucency.
        let tone=axis<=Math.max(.56,width*(.22+.23*pulse))?3:
          axis<width*.53?2:f<.8?1:0;
        if(f>.65&&d<0&&crest>.55)tone=2;
        if(depth<.42&&tone>0)tone--;
        mark(sx,sy,base+tone);
      });
    }
    // Short tapered glints echo the path and stop at the moving tips.
    for(let j=0;j<9;j++){
      const u=(j*.381966+phase*.85+i*.19)%1;
      if(u<tail||u>head)continue;
      const envelope=Math.sin(Math.PI*u);
      const offset=(j%2?1:-1)*(6+(j%3)*2+o.startWidth*.4)*envelope;
      const steps=Math.round((4+3*(j%4))*envelope);
      for(let k=0;k<steps&&u-k/L>=tail;k++){
        const at=u-k/L;
        const x=L*(at-.5),y=path(at)+offset*(1-k/steps*.18);
        const sx=p.cellX(x,y),sy=p.cellY(x,y);
        if(sx>=p.ox&&sx<p.ox+p.w&&sy>=p.oy&&sy<p.oy+p.h)
          mark(sx,sy,glint+(k===0?3:k<steps*.45?2:1));
      }
    }
    if(showStart&&tail>0)cap(start,path(tail),(3+o.startWidth*.53)*strand);
    if(showEnd&&head<1)cap(end,path(head),(3+o.endWidth*.53)*strand);
  }
  if(showStart&&tail===0)cap(start,0,3+o.startWidth*.53);
  if(showEnd&&head===1)cap(end,0,3+o.endWidth*.53);

  for(const at of used){
    const sx=at%p.w+p.ox,sy=Math.floor(at/p.w)+p.oy,level=pixels[at]-1;
    if(level<bands.length){
      const band=bands.length-1-level;
      p.add(sx,sy,bands[band],pixel.power[band]*alpha*o.glow);
    }else p.put(sx,sy,ink[(level-bands.length)%ink.length],alpha);
  }
}
