// The third bundle of fires, under review: the flames of a ring that runs along the floor,
// the fire a pillar sheds, the tongues at the edge of a breath, the tail of a fireball and
// what the big explosion throws out. As in the bundles before, where a fire comes from, how
// long it burns and its light are the original's, and only its shapes become tongues that
// lean the way the fire goes. They are painted by `createFlameMasses`.
// Each function is also exported with its complete effect as text, so it only uses its
// arguments.

// The ring. The original stands a tongue of the same kind on every site. Here some lead and
// the others stay low at their feet. How high they are goes in slow waves around the ring,
// and while the front passes they lean outwards. At the rim, where the front stops, they are
// drawn in instead. They do not all burn down alike: the ring opens at some places and lives
// on low at others. `site` is a flame of the original with
// its place, its `age`, its `life`, the height `h` it has now and how wide it is.
export function createRingFire(drawFlames,noise){
  const part=x=>x-Math.floor(x),{min,max,abs,cos,sin,atan2,hypot,PI}=Math;
  return (p,sites,H,t,{reach,flat})=>{
    // What stands on one circle is one wall of fire. The circles further away go first.
    const rows=new Map();
    for(const s of sites){
      const far=hypot(s.x,s.y/flat),a=atan2(s.y/flat,s.x),row=Math.round((far-10)/9),q=min(1,far/reach);
      const e=part(s.n*.6180339),e2=part(s.n*.7548776),e3=part(s.n*.5698402),u=s.age/s.life;
      // The same place on the ring, for all circles alike.
      const wave=noise(a*2.6+t*.9,31)*.6+noise(a*6.1-t*1.7,57)*.4,stay=noise(a*3.7,83+row);
      const led=e<.3,lead=led?1.12+.38*e2:.46+.42*e2,burn=min(1,u*(1.12-.22*stay)),low=1-burn**2.2;
      const h=s.h*s.rise*lead*(1+.34*wave)*low;
      if(h<1)continue;
      const fresh=1-min(1,s.age/.3),lean=cos(a)*(.5*fresh*(1-q*q)-.3*q*q)+(.3*noise(t*1.9+e3*9,s.n)+.22*wave)*(1-.45*q*q),n=hypot(lean,1);
      if(!rows.has(row))rows.set(row,[]);
      rows.get(row).push({x:s.x,y:s.y-.5,ux:lean/n,uy:-1/n,wide:max(1.2,s.w*(led?1.75:2.05)*(.5+.5*low)),len:h,back:max(.8,s.w*.5),
        heat:min(.97,.2+.16*e2*(1-q)+(led?.05:0)+.64*burn**.9),key:e*97+row*7,run:t*(2.8+e3),bend:(e2<.5?-1:1)*(.7+1.1*e3)+lean*.6});
    }
    const order=[...rows].sort(([a],[b])=>sites[0].back?b-a:a-b);
    for(const [,list] of order)drawFlames(p,list,H,{rag:1.2,rim:3.4,join:.46});
  };
}

// The fire a pillar sheds: small flames on the cracks, what is torn off its sides and its
// top, and the big pieces it falls into. A piece licks upwards and hangs on to the next
// one, and thins out into a tip instead of going round. The older ones lie behind.
// `lit` adds the light that the material on its own gets from the original.
export function createShedFire(drawFlames,{FIRE,BACK}){
  const part=x=>x-Math.floor(x),{min,max,pow,floor,hypot}=Math,mine=q=>q.k===FIRE&&!(q.flag&BACK);
  return (p,list,H,lit)=>{
    const last=H.length-1,old=[],young=[];
    for(const q of list){
      if(!mine(q)||q.delay>0)continue;
      const k=q.life/q.max,age=1-k,e=part(q.seed),e2=part(q.seed*7.31),e3=part(q.seed*3.77);
      const heat=min(.999,pow(age,.62)+e*.1),step=min(last-1,floor(heat*last)),r=q.size*(.55+.45*min(1,age*7))*(1-age*.55);
      if(lit&&step<6)p.glow(q.x,q.y,r*2.4+2,H[step],.18*k);
      const small=q.size<2.4,led=e2<.32,vx=q.vx*.5+(e3-.5)*16*age,vy=min(-12,q.vy*.55)-22,sp=hypot(vx,vy)||1;
      const size=small?1:led?1.2:.7+.3*e3,wide=max(.9,r*size*(small?.8:1.02)*(1-.34*age));
      (age>.45?old:young).push({x:q.x,y:q.y,ux:vx/sp,uy:vy/sp,wide,len:max(1.7,r*size*(small?1.7:led?2.5:1.7+.5*e)*(1+.75*age)),back:max(.9,r*size*(small?.8:1.15)*(1+.35*age)),
        heat:min(.985,heat*.94+(led?0:.05)),key:q.seed*3.7,run:age*q.max*(3.4+2*e),bend:(e2<.5?-1:1)*(.5+e3)});
    }
    drawFlames(p,old,H,{rag:1.15,rim:3,join:.5});
    drawFlames(p,young,H,{rag:1.05,join:.5});
    return list.filter(q=>!mine(q));
  };
}

// The tongues at the edge of the breath. Each belongs to one puff of the stream and is drawn
// right after it, so what lies over what is the original's. A few are long and lead, the
// others lick short beside them. They follow the stream first and turn upwards as it slows
// down, and burn out as a thin tip. The original gives every puff a bar of the same slant.
export function createBreathTongue(drawFlames,clamp){
  const {min,max,abs,pow,hypot}=Math;
  return (p,[age,x,y,q],H)=>{
    const u=age/q.fl,tear=clamp((u-.32)/.2);
    const edge=abs(q.e),size=q.s*(.75+1.6*u),heat=min(.999,pow(u,1.5)*(.85+.2*edge)+.3*edge*edge);
    // The first moment of it, which the original leaves out as well.
    if(size*(1.2-.6*heat)*tear<1)return;
    const f2=q.f*7.31%1,f3=q.f*31.7%1,led=f2<.3,ux=1.05-.95*u*u,uy=q.e*(.55-.25*u)-.12-1.15*u*u,sp=hypot(ux,uy);
    const wide=max(1,size*(led?.62:.34+.14*f3)*(1.12-.62*heat)*(.5+.5*tear)),len=size*(led?2.3+.7*f3:1.05+.75*f3)*(1.15-.45*heat)*tear;
    drawFlames(p,[{x:x+ux/sp*size*.1,y:y+uy/sp*size*.1,ux:ux/sp,uy:uy/sp,wide,len:max(1.6,len),back:max(1,wide*(led?1.5:1.2)),
      heat:min(.98,.12+heat*.86+(led?-.05:.06)),key:q.f*371,run:age*8,bend:-(led?1.3:.7)*(.35+f3)}],H,{rag:1.15,rim:3.1,join:.3});
  };
}

// The tail of the fireball, from the puffs the head has left behind, the oldest first. They
// become one wake that streams back along the way the ball came: broad and hot behind the
// head, then split into strands of different length that thin out and rise a little as they
// cool. The light of every puff stays where it was.
export function createTailFire(drawFlames){
  const part=x=>x-Math.floor(x),{min,max,pow,floor,hypot}=Math;
  return (p,fire,H)=>{
    const last=H.length-1,cold=[],hot=[];
    for(const [age,x,y,q] of fire){
      const u=age/q.fl,k=1-u,size=q.s*(1+1.3*u),e=part(q.f*371.7),e2=part(q.f*917.3);
      const heat=min(.999,pow(u,.62)+q.f*.1),step=min(last-1,floor(heat*last)),r=size*(.55+.45*min(1,u*7))*(1-u*.55);
      if(step<last-1&&step<6)p.glow(x,y,r*2.4+2,H[step],.07*k);
      // Nearer to the way of the head further back, and never all in one line.
      const led=e<.34,uy=-.05-.3*u*u-y*.045+(e2-.5)*.34*(.4+u),sp=hypot(1,uy),out=1-.72*max(0,(u-.45)/.55);
      const wide=max(.7,r*(led?1.12:.8)*(1-.4*u)*out),len=max(1.4,r*(led?3.1+e2:1.7+.9*e2)*(.8+.55*u)*(.4+.6*out));
      (u>.42?cold:hot).push({x,y,ux:-1/sp,uy:uy/sp,wide,len,back:max(.7,r*1.25*out),heat:min(.985,heat*.95+(led?-.03:.05)),key:q.f*53+q.s,run:age*9,bend:(e2<.5?-1:1)*(.35+.7*e)});
    }
    drawFlames(p,cold,H,{rag:1.1,rim:2.8,join:.44});
    drawFlames(p,hot,H,{rim:3,join:.44});
  };
}

// What the three beats of the big explosion throw out. The first flash of each stays one
// hot body. What flies off it reaches out along its way, a few far ahead of the others, and
// turns upwards as it slows down, until the last of it licks up as thin tips. What is
// fed into the column is drawn out along it. The fires that burn on the floor afterwards are
// a layer of their own and stay in the list.
export function createFannedFire(drawFlames,{FIRE,BACK}){
  const part=x=>x-Math.floor(x),{min,max,pow,floor,hypot}=Math,mine=q=>q.k===FIRE&&!(q.flag&BACK);
  return (p,list,H)=>{
    const last=H.length-1,old=[],young=[];
    for(const q of list){
      if(!mine(q)||q.delay>0)continue;
      const k=q.life/q.max,age=1-k,e=part(q.seed),e2=part(q.seed*7.31),e3=part(q.seed*3.77);
      const heat=min(.999,pow(age,.62)+e*.1),step=min(last-1,floor(heat*last)),r=q.size*(.55+.45*min(1,age*7))*(1-age*.55);
      if(step<6)p.glow(q.x,q.y,r*2.4+2,H[step],.18*k);
      const small=q.size<2.4,flash=!small&&q.max<.31,led=!small&&!flash&&e2<.3;
      const vx=q.vx*.8+(e3-.5)*44*age,vy=q.vy*.8-(flash?10:16+22*age),sp=hypot(vx,vy)||1,down=1-.5*max(0,vy/sp),out=1-.65*max(0,(age-.42)/.58);
      const size=small||flash?1:led?1.16:.66+.3*e3,wide=max(.8,r*size*(flash?1.05:small?.8:.92)*(1-.32*age)*out);
      const len=max(1.5,r*size*(flash?1.1:small?1.6:led?2.3+.6*e3:1.35+.6*e3)*(.62+.38*min(1,age*5)+.3*age)*down*(.35+.65*out));
      (age>.45?old:young).push({x:q.x-vx/sp*len*.12,y:q.y-vy/sp*len*.12,ux:vx/sp,uy:vy/sp,wide,len,back:max(.9,r*size*(small?.8:1.1)*(1+.4*age)),
        heat:min(.985,heat*.95+(led?-.02:.04)),key:q.seed*3.7,run:age*q.max*(3+2*e),bend:(e2<.5?-1:1)*(.35+.8*e)});
    }
    drawFlames(p,old,H,{rag:1.15,rim:3,join:.48});
    drawFlames(p,young,H,{rag:1.05,join:.46});
    return list.filter(q=>!mine(q));
  };
}
