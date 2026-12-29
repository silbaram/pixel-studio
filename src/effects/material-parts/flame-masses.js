// The fire of five effects that drew it as round balls, or as a cone with straight
// sides, in drawings under review. The original simulation runs untouched, and its
// light is the original's. Only the shapes in it become tongues of flame that lean
// the way the fire goes, run into each other and tear into points of different length.
// Each function is also exported with its complete effect as text, so it only uses
// its arguments.

// Paint a list of tongues as one body of fire. Each has the place where it is hottest,
// the direction it licks in (`ux`, `uy`), its length ahead of that place (`len`) and
// behind it (`back`), half its width, its `heat` from 0, white, to 1, burnt out, what
// tells it from the others (`key`), and how far the fire in it has run (`run`).
export function createFlameMasses(){
  const {min,max,floor,ceil,abs,sqrt,imul}=Math,N=128;
  const lattice=Float32Array.from({length:N*N},(_,i)=>{
    let v=imul(i+211,668265263)^imul(i+37,374761393);
    v=imul(v^(v>>>13),1274126177);
    return ((v^(v>>>16))>>>0)/2147483648-1;
  });
  const noise=(x,y)=>{
    const i=floor(x),j=floor(y),a=x-i,b=y-j,u=a*a*(3-2*a),v=b*b*(3-2*b);
    const l=i&127,r=(i+1)&127,t=(j&127)*N,d=((j+1)&127)*N;
    return (lattice[l+t]*(1-u)+lattice[r+t]*u)*(1-v)+(lattice[l+d]*(1-u)+lattice[r+d]*u)*v;
  };
  let body=new Float32Array(0),warmth,heats;
  // `ramp` runs from white to the last dark red.
  return (p,tongues,ramp,{rag=1,rim=3.4,join=.42}={})=>{
    if(!tongues.length)return;
    let x0=Infinity,y0=Infinity,x1=-Infinity,y1=-Infinity;
    const boxes=tongues.map(({x,y,ux,uy,len,back,wide})=>{
      const w=wide*1.6+1.5,ax=x+ux*len*1.4,ay=y+uy*len*1.4,bx=x-ux*back*1.3,by=y-uy*back*1.3;
      const box=[floor(min(ax,bx)-w),floor(min(ay,by)-w),ceil(max(ax,bx)+w),ceil(max(ay,by)+w)];
      x0=min(x0,box[0]);y0=min(y0,box[1]);x1=max(x1,box[2]);y1=max(y1,box[3]);
      return box;
    });
    const W=x1-x0+1,H=y1-y0+1,last=ramp.length-1;
    if(body.length<W*H)[body,warmth,heats]=Array.from({length:3},()=>new Float32Array(W*H));
    body.fill(0,0,W*H);warmth.fill(0,0,W*H);heats.fill(0,0,W*H);
    tongues.forEach(({x,y,ux,uy,len,back,wide,heat,key,run,bend=0},n)=>{
      const rough=rag*min(1,.45+wide*.12)*(.85+.5*heat),core=heat*last-1,cleft=min(.42,wide*.075),worn=.6+.9*heat;
      for(let cy=boxes[n][1];cy<=boxes[n][3];cy++)for(let cx=boxes[n][0];cx<=boxes[n][2];cx++){
        const gx=cx+.5-x,gy=cy+.5-y,s=gx*ux+gy*uy,side=gy*ux-gx*uy;
        // A wide one ends in several points of different length.
        const u=s>0?s/(len*(1+cleft*noise(side*.36+key*2.3,s*.03-run*.8))):-s/back;
        if(u>1.3)continue;
        const far=s>0?u*u:0;
        // The tip swings, and the two sides of a tongue are never the same.
        const q=side-wide*far*(bend+.8*noise(key*3.1+s*.05,run*.5));
        const tear=noise(q*.25+key,s*.1-run),fine=noise(q*.55-key*1.7,s*.21-run*1.6);
        // Full where it is hot, round behind and drawn out ahead.
        const v=q/(wide*(s>0?1-.45*u:1));
        const left=1-v*v-(s>0?.62*far+.3*u:u*u)+rough*(.3+(s>0?.8:.75*heat)*u)*(.8*tear+.42*fine);
        if(left<=-join)continue;
        // Near ones run into each other. The hotter one counts for more.
        const own=(left+join)*(left+join),i=(cy-y0)*W+cx-x0;
        const step=core+(s>0?1.5*far:0)+.95*max(0,-tear)*(.5+wide*.06)*worn+(s>0?wide*.16*far:0)-.35*fine,hot=own*own*(1.6-heat);
        body[i]+=own;warmth[i]+=hot;
        heats[i]+=hot*step;
      }
    });
    p.each(x0,y0,x1+1,y1+1,(lx,ly,sx,sy)=>{
      const cx=floor(lx)-x0,cy=floor(ly)-y0;
      if(cx<0||cy<0||cx>=W||cy>=H)return;
      const i=cy*W+cx,left=sqrt(body[i])-join;
      if(left<=.04)return;
      // Cooler towards the edge. What has burnt out is gone: the fire gets thinner
      // instead of fading.
      const step=heats[i]/warmth[i]+rim*(1-min(1,left*1.12));
      if(step<last+.35)p.put(sx,sy,ramp[max(0,min(last,floor(step+.5)))],1);
    });
  };
}

// The burst of an explosion or a hit, from the particles of its simulation. The little
// fires that burn where a brand has landed are marked BACK and stay the original's.
export function createBurstFire(drawFlames,{FIRE,BACK,ramp},look){
  const part=x=>x-Math.floor(x),mine=q=>q.k===FIRE&&!(q.flag&BACK);
  return (p,list)=>{
    const {up,push,long,wide}=look,last=ramp.length-1,tongues=[];
    for(const q of list){
      if(!mine(q)||q.delay>0)continue;
      const k=q.life/q.max,age=1-k,e=part(q.seed),e2=part(q.seed*7.31),e3=part(q.seed*3.77);
      const heat=Math.min(.999,Math.pow(age,.62)+e*.1),step=Math.min(last-1,Math.floor(heat*last));
      const r=q.size*(.55+.45*Math.min(1,age*7))*(1-age*.55);
      if(step<6)p.glow(q.x,q.y,r*2.4+2,ramp[step],.18*k);
      const vx=q.vx*push+(part(q.seed*5.13)-.5)*up*.8*age,vy=q.vy*push-up,sp=Math.hypot(vx,vy)||1;
      // A few lead, and the others lick beside them. Fire hardly licks downwards.
      const small=q.size<2,size=small?1:e2<.34?1.3:(.78+.3*e3)*(1-.4*age);
      tongues.push({x:q.x,y:q.y,ux:vx/sp,uy:vy/sp,wide:Math.max(.9,r*wide*size*(1-.3*age)),len:Math.max(1.6,r*long*size*(.75+.6*e3)*(1+.7*age)*(1-.55*Math.max(0,vy/sp))),back:Math.max(.9,r*(small?.8:1.05)*size),
        heat,key:q.seed*3.7,run:age*q.max*(3.2+2*e),bend:(e2-.5)*1.3});
    }
    drawFlames(p,tongues,ramp);
    return list.filter(q=>!mine(q));
  };
}

// What sets the burst of one effect apart from the other: how much it is drawn upwards
// against the way its parts fly, and how long and wide its tongues are.
export const burstLooks={
  'explosions/small-explosion':{up:26,push:.55,long:1.75,wide:.95},
  'projectiles/homing-missile':{up:20,push:.7,long:1.9,wide:.9}
};

// The meteor: a tail that streams back along the way it came, and the fire of the
// impact, from the particles of its simulation at the time `t`. `lit` adds the light
// that a layer still gets from the original.
export function createMeteorFire(drawFlames,{FIRE,BACK}){
  const part=x=>x-Math.floor(x),mine=q=>q.k===FIRE&&!(q.flag&BACK),HIT=.62,back=[-112/Math.hypot(112,142),-142/Math.hypot(112,142)];
  return (p,list,H,t,lit)=>{
    const last=H.length-1,tail=[],burst=[];
    for(const q of list){
      if(!mine(q)||q.delay>0)continue;
      const k=q.life/q.max,age=1-k,e=part(q.seed),e2=part(q.seed*7.31),e3=part(q.seed*3.77);
      const heat=Math.min(.999,Math.pow(age,.62)+e*.1),step=Math.min(last-1,Math.floor(heat*last));
      const r=q.size*(.55+.45*Math.min(1,age*7))*(1-age*.55);
      if(lit&&step<6)p.glow(q.x,q.y,r*2.4+2,H[step],.18*k);
      const flying=q.size>=2.9&&t-(q.max-q.life)<HIT,small=q.size<2.5;
      let ux,uy;
      if(flying){
        const lift=.55*age,sway=(e2-.5)*.5;
        ux=back[0]*(1-lift)-back[1]*sway;uy=back[1]-lift*.25+back[0]*sway;
      }else{ux=q.vx*.6+(e2-.5)*22*age;uy=q.vy*.6-24;}
      const sp=Math.hypot(ux,uy)||1,size=small?1:flying?.72+.75*e2*e2:e2<.34?1.3:(.78+.3*e3)*(1-.4*age);
      (flying?tail:burst).push({x:q.x,y:q.y,ux:ux/sp,uy:uy/sp,wide:Math.max(.9,r*size*(flying?.86:.95-.25*age)),
        len:Math.max(1.6,r*size*(flying?(2.2+1.4*e3)*(.6+.4*Math.min(1,age*6)):(1.3+1.05*e3)*(1+.7*age)*(1-.55*Math.max(0,uy/sp)))),back:Math.max(.9,r*(small?.8:1.05)*size),
        heat,key:q.seed*3.7,run:age*q.max*(flying?5:3.2+2*e),bend:(e2-.5)*(flying?.9:1.3)});
    }
    drawFlames(p,tail,H);
    drawFlames(p,burst,H);
    return list.filter(q=>!mine(q));
  };
}

// The breath: two layers of tongues along the stream, the outer one longer and cooler.
// `fire` holds the age, the place and the make of every puff the original has now.
export function createBreathFire(drawFlames){
  return (p,fire,H,lit)=>{
    const last=H.length-1,outer=[],inner=[];
    for(const [age,x,y,q] of fire){
      const u=age/q.fl,edge=Math.abs(q.e),size=q.s*(.75+1.6*u),tear=Math.max(0,Math.min(1,(u-.32)/.2));
      const hot=Math.min(.999,Math.pow(u,1.5)*(.85+.2*edge)+.3*edge*edge),own=size*(1-.55*tear);
      const heat=Math.min(.999,Math.pow(hot,.62)+q.f*.1),step=Math.min(last-1,Math.floor(heat*last));
      const r=own*(.55+.45*Math.min(1,hot*7))*(1-hot*.55);
      if(lit&&step<6)p.glow(x,y,r*2.4+2,H[step],.1*(1-hot));
      // They fan out along the stream first and bend upwards once it has slowed down.
      const f2=q.f*7.31%1,f3=q.f*31.7%1,ux=1-.7*u*u,uy=q.e*(.5-.2*u)-.1-.9*u*u,sp=Math.hypot(ux,uy);
      // What is drawn out ahead is taken from behind, so the stream gets no longer.
      const make=(wide,len,heat)=>({x:x-ux/sp*len*.2*Math.min(1,u*3),y:y-uy/sp*len*.2*Math.min(1,u*3),ux:ux/sp,uy:uy/sp,wide:Math.max(.9,wide),len:Math.max(1.8,len),back:Math.max(.9,wide*1.3),
        heat,key:q.f*371,run:age*7,bend:-(f2-.35)*1.1});
      // A few long ones lead. The nearer to the edge, the thinner they are.
      const lead=f2<.24?1.25:.62+.25*f3;
      outer.push(make(r*lead*(.86-.3*edge),r*lead*(1.9+2*f3)*(1+.7*u+.5*edge),Math.min(.999,heat+.1)));
      if(edge<.5&&u<.62)inner.push(make(r*lead*.62,r*lead*(1.7+1.4*f3),Math.max(0,heat-.07)));
    }
    drawFlames(p,outer,H);
    drawFlames(p,inner,H,{rim:2.2});
  };
}

// The tornado: strands of fire that wind up the same funnel, each with a width, a heat
// and a height of its own. They close at the foot and come apart further up, where
// the far side shows darker between them.
export function createTornadoFire(pnoise){
  const TAU=Math.PI*2,{abs,sin,cos,min,max,floor,ceil,asin}=Math;
  const strands=[{at:0,wide:1.12,top:1.19,cool:0},{at:2.3,wide:.78,top:1,cool:.7},{at:4.15,wide:.92,top:1.1,cool:.35}];
  const turn=a=>a-TAU*floor(a/TAU+.5);
  return (p,H,{S,HT,ph,cx,rad,spin,fl})=>{
    const last=H.length-1;
    for(let y=0;y>=-HT*1.2;y--){
      const v=-y/HT,vv=min(1,v),c=cx(vv),r=rad(vv)*(1-.25*max(0,v-1)),sp=spin(v);
      // How far a strand covers the place it is asked for: 1 in its middle, 0 at its edge.
      const at=(th,side)=>{
        let best=-9,cool=0;
        for(let i=0;i<strands.length;i++){
          const {at,wide,top,cool:own}=strands[i],end=v/top;
          if(end>1)continue;
          const d=turn(th+sp+at+.35*pnoise(v*5-ph*6+i*9,6,S+11+i));
          const w=wide*(1.25-.5*end)*(1-end**6)+.75*max(0,1-v/.3);
          const tear=pnoise(v*9+d*.8-ph*24+i*7,24,S+21+i),fine=pnoise(v*21-d*1.6-ph*48+i*5,48,S+31+i);
          const left=1-(d/w)**2+(.3+.75*end)*(.7*tear+.4*fine);
          if(left>best){best=left;cool=own+2.1*end**2+.8*max(0,-tear);}
        }
        return [best,cool];
      };
      const reach=side=>{
        const [near]=at(side*Math.PI/2);
        return .9+.24*max(0,min(1,near))+.16*pnoise(v*8-ph*20+side*3,20,S+41)*(.4+v);
      };
      const l=reach(-1),R=reach(1);
      for(let x=floor(c-r*l*1.02);x<=ceil(c+r*R*1.02);x++){
        const dx=(x+.5-c)/(r*(x+.5<c?l:R));
        if(abs(dx)>1)continue;
        const th=asin(dx),[near,cool]=at(th),depth=cos(th);
        let step=99;
        if(near>.12*vv)step=1.1+cool+2.7*(1-min(1,near*1.15))+1.5*(1-depth)+.8*vv;
        else{
          const [far,dull]=at(Math.PI-th);
          if(far>.12+.55*vv*vv)step=4.6+dull*.7+1.8*(1-min(1,far));
        }
        step+=(1-fl)*2.4;
        if(step<last+.4)p.cell(x+.5,y+.5,H[max(0,min(last,floor(step+.5)))]);
      }
    }
  };
}
