export function body(p,{r,t,c,accent,light,dark,a,v,o}){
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
  const hot=fx.mix(light,accent,.82),rim=fx.mix(fx.scale(c,.55),fx.hex('#431b50'),.36);
  const warm=fx.mix(fx.scale(c,1.48),light,.24);
  if(v===0){
    const deep=fx.rgb(...[fx.red,fx.green,fx.blue].map(channel=>channel(c)**2/255));
    const ember=fx.mix(deep,rim,.23);
    // A rotating inner current seen through a round shell. Keep the
    // reflection in the upper left while the coloured bands rotate.
    p.each(-b,-b,b,b,(px,py,sx,sy)=>{
      const x=px/b,y=py/b,d=Math.sqrt(x*x+y*y);
      if(d>1)return;
      const angle=Math.atan2(y,x),z=Math.sqrt(1-d*d);
      const swirl=Math.sin(3*angle+z*8-t*5)+.45*Math.cos(6*angle+d*9-t*4);
      const shine=z-.32*x-.42*y;
      const dx=x+.08+.06*Math.cos(t*4),dy=y+.04+.05*Math.sin(t*4);
      const heat=Math.sqrt(dx*dx+dy*dy)+d*.118*swirl;
      let tone=shine<.12?rim:shine<.49?ember:shine<.83?c:warm;
      if(heat<.66+.07*swirl)tone=shine<.68?c:warm;
      if(d>.58&&d<.88&&swirl<-.78)tone=shine<.68?ember:c;
      if(core&&heat<.48*core)tone=light;
      if(core&&heat<.305*core)tone=hot;
      if(d>.79&&d<.94&&y>.28&&swirl>-.15)tone=warm;
      if(d>.54&&d<.75&&swirl>1.1)tone=light;
      if(d>.92&&shine<.34)tone=rim;
      if(d>.71&&d<.91&&x+y<-.82&&swirl>-.85)tone=hot;
      if((x+.48)**2+(y+.5)**2<.019||(x+.28)**2+(y+.68)**2<.005)tone=hot;
      p.blendPx(sx,sy,tone,a);
    });
    for(let j=0;j<3;j++){
      const start=t*4+j*2.094,end=start+1.36-j*.24;
      const R=b+Math.max(2,b*.22);
      p.arc(0,0,R,u=>.65+1.35*u,start,end,u=>u<.52?c:light,a);
      p.disc(R*Math.cos(end),R*Math.sin(end),Math.max(.7,b*.085),hot,a);
    }
  }else if(v===1){
    // Each crystal face shares its two endpoints with the adjoining face.
    const w=b*1.42,h=b*(.76+.13*Math.sin(t*8));
    const L=[-w,0],T=[-.35*b,-h],R=[w,0],B=[-.35*b,h];
    const A=[-.69*b,-.12*h],D=[-.23*b,.38*h],E=[.52*b,-.11*h];
    for(const [points,tone] of [
      [[L,T,A],light],[[A,T,E],warm],[[T,R,E],light],[[L,A,D],c],
      [[A,E,D],light],[[D,E,R],warm],[[L,D,B],rim],[[B,D,R],dark]
    ])p.poly(points,tone,a);
    if(core){
      // Compress only the upper range to keep the core inside the crystal.
      const k=core<=1?core:1+(core-1)*.53;
      p.poly([[-.55*b*k,0],[-.2*b*k,-h*.44*k],[.9*b*k,0],[-.26*b*k,.24*h*k]],hot,a);
    }
    p.line(...D,...R,light,a);
    p.line(...A,...T,hot,a);
  }else{
    const pts=Array.from({length:12},(_,i)=>{
      const theta=t*2+i*Math.PI/6,dist=b*(i%2 ? .52 : 1.35);
      return [Math.cos(theta)*dist,Math.sin(theta)*dist];
    });
    for(let i=0;i<12;i+=2){
      const tip=pts[i],lit=tip[1]<0;
      p.poly([[0,0],pts[(i+11)%12],tip],lit?warm:c,a);
      p.poly([[0,0],tip,pts[i+1]],lit?dark:rim,a);
      p.line(0,0,...tip,light,a);
    }
    if(core){
      p.disc(0,0,b*.42*core,light,a);
      p.disc(0,0,b*.29*core,hot,a);
    }
  }
  orbit(true);
}

export function trail(p,{t,c,accent,light,dark,a,v,o,rand}){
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
  const hot=fx.mix(light,accent,.8),warm=fx.mix(fx.scale(c,1.64),light,.27);
  if(v===0){
    // Flame tongues advect down the tail. Cutting into the same surface
    // at several scales forms bright ridges and dark gaps between tongues.
    const phase=rand(0,4)*6.28-t*10,seed=rand(0,3)*6.28;
    const shadow=fx.mix(dark,fx.hex('#771943'),.38);
    const edge=fx.mix(c,fx.scale(c,.65),.55);
    for(let j=0;j<L;j++){
      const u=(j+.5)/L,center=-curve(u),phaseX=phase+u*13;
      const drift=u*.38*Math.sin(phaseX*.7+seed);
      const span=w*1.75+1;
      p.each(-j-1,center-span,-j,center+span,(x,y,sx,sy)=>{
        if(x< -j-1||x>=-j)return;
        const v=(y-center)/w;
        const z=v+drift+.13*Math.sin(u*11+phase+v*3);
        const lick=Math.sin(v*6.8+phaseX*.57+seed)+.55*Math.sin(v*12+phaseX);
        const split=Math.sin(v*10.2+phaseX*.46+Math.sin(phaseX)*.6);
        const heat=1.15-1.46*u-Math.abs(z)*.89+(.09+.26*u)*lick+.07*split;
        if(heat<0)return;
        const ink=heat<.1?shadow:heat<.22?edge:heat<.43?c:heat<.65?warm:heat<.87?light:hot;
        p.blendPx(sx,sy,ink,a);
      });
    }
    for(let i=0;i<count*2;i++){
      const u=(rand(i,1)+t*(.77+.46*rand(i,2)))%1;
      const y=w*(i%2?-1:1)*(.46+rand(i,3)*.95)*(.9+.22*u)-curve(u);
      const len=Math.min(u*L,1+L*.12*rand(i,4)*(1-u));
      const fade=Math.min(1,u*8,(1-u)*4);
      p.line(-L*u,y,-L*u+len,y+curve(u)-curve(u-len/L),f=>f>.68?warm:c,a*fade);
      if(len>3)p.disc(-L*u+len,y+curve(u)-curve(u-len/L),1,light,a*fade);
    }
  }else if(v===1){
    for(let i=0;i<count;i++){
      const u=(rand(i,0)+t*(1+rand(i,1)))%1;
      const x=-L*u,y=(rand(i,2)-.5)*w*(2+u*2);
      const s=(.5+rand(i,3)*1.8)*(1-u),alpha=a*(1-u*u);
      const tx=x-Math.min(L*(1-u),L*(.04+.06*s));
      const head=y-curve(u),tail=y-curve(-tx/L);
      p.poly([[tx,tail],[x,head-s],[x+s,head],[x,head+s]],i%4?c:dark,alpha);
      p.line((x+tx)/2,(head+tail)/2,x,head,light,alpha);
      p.disc(x,head,s*.65,hot,alpha);
    }
  }else{
    // A ribbon occupies one continuous strip per column. Use opacity
    // instead of a stipple mask, so thin strands remain connected.
    for(let j=0;j<count;j++)for(let i=0;i<L;i++){
      const u=(i+.5)/L,theta=u*8-t*10+j*2*Math.PI/count;
      const y=f=>w*Math.sin(f*8-t*10+j*2*Math.PI/count)*(1-f*.5)-curve(f);
      const center=y(u),slope=y(u+.5/L)-y(u-.5/L);
      const radius=.65+w*.27*(1-u)+Math.abs(slope)/2;
      const lit=Math.cos(theta),alpha=a*(1-u*u);
      p.each(-i-1,center-radius,-i,center+radius,(px,py,sx,sy)=>{
        if(px< -i-1||px>=-i)return;
        const d=(py-center)/radius;
        if(Math.abs(d)>1)return;
        const ink=d<-.6?light:d<-.14&&lit>0?hot:d>.54?dark:lit<0?c:warm;
        p.blendPx(sx,sy,ink,alpha);
      });
    }
  }
}

// The shape stays opaque and the halo steps down in whole bands, so the
// glow still reads with the additive plane switched off.
export function glow(p,{r,t,q,c,accent,pixel,a,v,o}){
  const flick=.9+.1*Math.sin(t*12*o.shimmer);
  // Energy sets the extent of every tier. Dimming over the lifetime pulls
  // the bands inward one step at a time instead of thinning the pixels.
  // Glow strength only scales the light, so zero leaves the plain sprite.
  const energy=flick*(1-q*o.fade/100),e=o.glow*energy;
  if(!a||energy<=0)return;
  r*=1-o.pulse/100*(.5-.5*Math.cos(t*6));
  const {ink:[,tint,light,hot],bands}=pixel.palette(c,accent);
  const gain=a*(v===1 ? .62 : 1)*Math.min(1.5,.5+.5*e);
  const g=o.coreSize/100*Math.sqrt(energy)*(v===2 ? .8 : 1);
  const ring=.56+.08*Math.sin(t*8),band=Math.max(1.2,r*.045)/r;
  const hideCore=o.coreDisplay==='숨김';
  // Rotate the cross and the rays together. The halo, orbiting glints
  // and ring highlights keep their own motion.
  const turn=(o.raySpeed??0)*t*Math.PI/180,cos=Math.cos(turn),sin=Math.sin(turn);
  const rays=[];
  const spike=(angle,from,to,width)=>rays.push([Math.cos(angle),Math.sin(angle),from,to,width]);
  for(let i=0;i<o.rays;i++)
    spike((i+.5)*2*Math.PI/o.rays,.1,.7+.14*Math.cos(t*5+i*1.7),Math.max(1,r*.03));
  if(v===1)for(let i=0;i<8;i++){
    const long=i%2===0,beat=Math.cos(t*5+(long?0:Math.PI));
    spike(i*Math.PI/4,.06,long ? .82+.12*beat : .42+.1*beat,Math.max(1,r*(long ? .05 : .03)));
  }
  // Detached glints keep their fixed orbits and pulse between whole shapes.
  const glints=[];
  for(let i=0;i<9;i++){
    const angle=i*2.4+t*o.shimmer*.54,dist=r*(v===2?ring:.3+.12*(i%3));
    const s=Math.max(0,Math.sin(i*4+t*o.shimmer*4));
    if(s>.2)glints.push([Math.floor(dist*Math.cos(angle)),Math.floor(dist*Math.sin(angle)),s]);
  }
  p.each(-r,-r,r,r,(x,y,sx,sy)=>{
    const u=x/r,w=y/r,d=Math.sqrt(u*u+w*w);
    if(d>=1)return;
    const X=Math.floor(x),Y=Math.floor(y);
    let ink=0,lit=bands.length;
    for(const [gx,gy,s] of glints){
      const m=Math.abs(X-gx)+Math.abs(Y-gy);
      if(m===0)ink=s>.6?hot:light;
      else if(!ink&&m===1&&s>.82&&r>26)ink=light;
      else if(!ink&&m===2&&(X===gx||Y===gy)&&s>.95&&r>40)ink=c;
    }
    const rx=u*cos+w*sin,ry=w*cos-u*sin;
    if(!hideCore&&!ink){
      const ax=Math.abs(rx),ay=Math.abs(ry);
      const dist=d/g,flare=(ax+ay+5*Math.min(ax,ay))/g;
      ink=dist<.055||flare<.17?hot:dist<.1||flare<.25?light:dist<.15||flare<.33?tint:dist<.19||flare<.38?c:0;
    }
    if(!ink)for(const [cs,sn,from,to,width] of rays){
      const along=rx*cs+ry*sn;
      if(along<from||along>to)continue;
      const across=Math.abs(ry*cs-rx*sn)*r,f=(along-from)/(to-from),half=width*(1-f);
      if(across<.6)ink=f<.4?hot:light;
      else if(across<half)ink=ink||c;
      else if(across<half+1.5)lit=1;
    }
    if(!ink&&v===2){
      const off=Math.abs(d-ring);
      if(off<band){
        const gleam=Math.cos(3*Math.atan2(w,u)-t*4)>.8;
        ink=off<band*.45?(gleam?hot:light):(gleam?tint:c);
      }
    }
    // Keep the central area clear of opaque ray roots as well. The
    // additive halo can still illuminate an object on the layer below.
    if(hideCore&&d<.32*g)ink=0;
    if(ink){p.put(sx,sy,ink,a);return;}
    const axis=v===2?Math.abs(d-ring)*2.9:d;
    if(axis<1&&e>0){
      const E=Math.sqrt(e)*(1-axis)**2.5;
      lit=Math.min(lit,pixel.band(E));
    }
    if(e>0&&pixel.visible(lit,sx,sy))p.add(sx,sy,bands[lit],pixel.power[lit]*gain);
  });
}
