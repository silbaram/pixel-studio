// The second bundle of the fire family, under review: the fire two explosions throw out,
// and the hot part of the rolling fireball of the big one. The original simulations run
// untouched and all light is the original's. No seed is treated on its own.
// The first function is also exported with its complete effects as text, so it only uses
// its arguments.

// What sets one blast apart from the other. `up` is how much its fire is drawn upwards
// against the way it flies, `push` how much of that way is left in it, `long` and `wide`
// the size of its tongues, `lead` the share of those that lead, `curl` how much they bend.
// `climb` is how fast one has to rise, in cells a second, to be part of a pillar: those
// stand close to each other and are drawn out along it. `trail` is how far each is still tied
// to where it has come from.
export const blastLooks={
  // A small charge: short tongues that spit out to the sides and are gone at once.
  'explosions/grenade':{up:15,push:.8,long:1.5,wide:.9,lead:.36,curl:1.2,climb:0,trail:1.5},
  // Fuel: a broad low roll of fire, and the pillar that shoots up out of the drum.
  'explosions/barrel-explosion':{up:30,push:.6,long:1.35,wide:1,lead:.3,curl:1.5,climb:60,trail:.5}
};

// `fires` are the particles the blast has thrown out, as the original has them now, and
// `ramp` its colours from white to the last dark red. `lit` adds the light of each, which
// a layer of the editor still gets from the original.
export function createBlastFire(drawFlames,{up,push,long,wide,lead,curl,climb,trail}){
  const {min,max,hypot,floor,pow}=Math,part=x=>x-floor(x);
  return (p,fires,ramp,lit)=>{
    const last=ramp.length-1,tongues=[];
    for(const q of fires){
      const k=q.life/q.max,age=1-k,e=part(q.seed),e2=part(q.seed*7.31),e3=part(q.seed*3.77);
      const heat=min(.999,pow(age,.62)+e*.1),step=min(last-1,floor(heat*last));
      const r=q.size*(.55+.45*min(1,age*7))*(1-age*.55);
      if(lit&&step<6)p.glow(q.x,q.y,r*2.4+2,ramp[step],.18*k);
      // How fast it set out upwards, read back from its drag and its lift.
      const rise=climb?min(1,max(0,(-(q.vy-(-29.7))*Math.exp(3.2*age*q.max)-climb)/climb)):0;
      const vx=q.vx*push*(1-.5*rise)+(part(q.seed*5.13)-.5)*up*.9*age,vy=q.vy*push-up*(.6+.8*age),sp=hypot(vx,vy)||1;
      // A few lead, and the others lick beside them. Fire hardly licks downwards.
      const size=(e2<lead?1.22:.74+.3*e3)*(1-.25*age),down=1-.55*max(0,vy/sp);
      const len=max(1.6,r*long*size*(.7+.7*e3)*(1+.7*age)*down*(1-.12*rise)),tied=trail*(1-rise)*min(1,age*6)*(1-age)*(.5+e2);
      // What is behind it stays above the floor, as far as the original's ball does.
      const low=vy<0?max(r*.8,(1.5-q.y)*sp/-vy):Infinity,back=max(.9,min(low,r*size*(.95+.9*rise+tied)));
      // One of the pillar is drawn out behind and not ahead, so the pillar gets no taller.
      const x=q.x-vx/sp*len*.3*rise,y=q.y-vy/sp*len*.45*rise;
      tongues.push({x,y,ux:vx/sp,uy:vy/sp,wide:max(1,r*wide*size*(1-.2*age)),len,back,
        heat,key:q.seed*3.7,run:age*q.max*(3+2*e),bend:(e2-.5)*curl});
    }
    drawFlames(p,tongues,ramp);
  };
}

// The rolling fireball. Its lobes are the original's, in the same order, and so is every
// cell of smoke in them, the light from below and the light around. Where a lobe burns the
// original paints it as a ball of its own, with a hot middle and a dark seam around it.
// Here all that burns shares one sheet of fire: its heat is that of the lobes together,
// and what runs through it are streaks that roll over with the cloud.
export function createPlumeFire(lobe,clamp){
  const {min,max,floor,ceil,abs,sqrt,hypot,atan2,imul,PI}=Math,N=128;
  const lattice=Float32Array.from({length:N*N},(_,i)=>{
    let v=imul(i+577,668265263)^imul(i+91,374761393);
    v=imul(v^(v>>>13),1274126177);
    return ((v^(v>>>16))>>>0)/2147483648-1;
  });
  const noise=(x,y)=>{
    const i=floor(x),j=floor(y),a=x-i,b=y-j,u=a*a*(3-2*a),v=b*b*(3-2*b);
    const l=i&127,r=(i+1)&127,t=(j&127)*N,d=((j+1)&127)*N;
    return (lattice[l+t]*(1-u)+lattice[r+t]*u)*(1-v)+(lattice[l+d]*(1-u)+lattice[r+d]*u)*v;
  };
  // `sheet` holds what all lobes share of a cell, worked out when the first of them gets there.
  let weight=new Float32Array(0),heats,sheet;
  // How much fire is in one place of a lobe: the original's own measure.
  const burning=(e,dx,dy)=>{
    const d2=dx*dx+dy*dy;
    if(d2>1)return 0;
    return e.fire*(1.32-.78*sqrt(d2))+.14*(-.5*dx-.66*dy+.56*sqrt(1-d2))*e.fire;
  };
  // lobe() of the original for one that burns, cell for cell in its order and with its
  // numbers. Only the colour of what burns comes from the sheet. Its light is the original's.
  const burningLobe=(p,e,FR,SM,glow,a,dark,colour,last)=>{
    const {x,y,r,fire,z}=e;
    if(r<.7||a<=.01)return;
    const n=FR.length,m=SM.length,back=(z<-.35?1:0)+dark,rim=1-min(.35,1.6/r),seam=1-min(.3,1.3/r),soft=a*(.55+.4*(1-min(1,a))),light=.05*fire;
    const ax=p.tx+(x-r)*p.fx,bx=p.tx+(x+r)*p.fx,cx=p.tx+x*p.fx;
    const sx0=max(p.ox,floor(min(ax,bx))),sx1=min(p.ox+p.w-1,ceil(max(ax,bx))),sy0=max(p.oy,floor(p.ty+y-r)),sy1=min(p.oy+p.h-1,ceil(p.ty+y+r));
    for(let sy=sy0;sy<=sy1;sy++){
      const ly=sy+.5-p.ty,dy=(ly-y)/r;
      if(dy*dy>=1)continue;
      const hw=r*sqrt(1-dy*dy);
      for(let sx=max(sx0,floor(cx-hw-.5)),end=min(sx1,ceil(cx+hw));sx<=end;sx++){
        const lx=(sx+.5-p.tx)*p.fx,dx=(lx-x)/r,d2=dx*dx+dy*dy;
        if(d2>1)continue;
        const d=sqrt(d2),nz=sqrt(1-d2),sky=-.5*dx-.66*dy+.56*nz,v=fire*(1.32-.78*d)+.14*sky*fire;
        if(v>.44){
          let i=min(n-3,max(0,floor((1.3-v)*(n-1)*.78)));
          if(d>seam)i=min(6,max(4,i+2));
          else if(d>seam-.22)i=min(n-3,i+1);
          p.blendPx(sx,sy,FR[max(0,min(last,floor(colour(lx,ly,min(1,(v-.44)/.36),fire)+.5)))],a);
          p.add(sx,sy,FR[i],light);
          continue;
        }
        const g=glow*(.82*dy+.3*nz),s=sky*.5+.5;
        const c=g>.45?FR[g>.66?4:5]:g>.3?FR[6]:g>.2?FR[7]:SM[min(m-1,(s>.8?0:s>.62?1:s>.42?2:s>.22?3:4)+back)];
        p.blendPx(sx,sy,c,d<=rim?a:soft);
        if(g>.45)p.add(sx,sy,c,.1*glow);
      }
    }
  };
  return (p,plume,FR,SM)=>{
    const o=plume.o,t=plume.t;
    if(t>=o.fade[1]+.5)return;
    const S=plume.shape(t),base=o.heat-o.cool*t,span=S.ring+S.tube||1,age=clamp(t/o.fade[1]),list=plume.lobesAt(t);
    let x0=Infinity,y0=Infinity,x1=-Infinity,y1=-Infinity;
    for(const e of list){
      e.fire=clamp((e.heat-.2)/.75);
      if(e.fire<=.25)continue;
      x0=min(x0,floor(e.x-e.r));y0=min(y0,floor(e.y-e.r));x1=max(x1,ceil(e.x+e.r));y1=max(y1,ceil(e.y+e.r));
    }
    const W=x1-x0+1,H=y1-y0+1,any=x1>=x0;
    if(any){
      if(weight.length<W*H)[weight,heats,sheet]=[new Float32Array(W*H),new Float32Array(W*H),new Float64Array(W*H*3)];
      weight.fill(0,0,W*H);heats.fill(0,0,W*H);sheet.fill(NaN,0,W*H*3);
      for(const e of list)if(e.fire>.25)for(let y=floor(e.y-e.r);y<=ceil(e.y+e.r);y++)for(let x=floor(e.x-e.r);x<=ceil(e.x+e.r);x++){
        const dx=(x+.5-e.x)/e.r,dy=(y+.5-e.y)/e.r,d2=dx*dx+dy*dy;
        if(d2>=1)continue;
        // The nearer to us, the more of what is seen is its own.
        const w=(1-d2)*(1-d2)*(1.3+e.z),i=(y-y0)*W+x-x0;
        weight[i]+=w;heats[i]+=w*e.fire;
      }
    }
    const last=FR.length-3,roll=plume.roll;
    const share=(lx,ly,i)=>{
      // Along the way it rolls: up through the middle, out over the top and down outside.
      const gx=lx-S.x,gy=ly-S.y,rx=abs(gx)-S.ring*.75,ry=gy/o.squash,far=hypot(rx,ry)/(S.tube+4);
      const bend=1.7*noise(gx*.075+3,gy*.075+t*1.1),flow=atan2(ry,rx)/PI*4.5-roll*1.6;
      const streak=noise(far*4+bend+gx*.045,flow+bend*.8),fine=noise(far*8.5-bend*1.7+gx*.1,flow*1.9+20);
      const w=weight[i],cool=1-(w?heats[i]/w:0),edge=1-min(1,w*.62);
      sheet[i*3]=2+cool*3.4+far*.6*(.4+cool)-(2.1+2*cool)*streak;
      sheet[i*3+1]=edge*edge*4;
      sheet[i*3+2]=fine;
    };
    // `own` is how far inside the burning part of its lobe the cell is, from 0 to 1. A lobe that
    // has nearly gone out glows in cracks and has no bright disc left in it.
    const colour=(lx,ly,own,fire)=>{
      const i=(floor(ly)-y0)*W+floor(lx)-x0,dying=1-fire*fire;
      if(sheet[i*3]!==sheet[i*3])share(lx,ly,i);
      return max(.6+3.2*dying,sheet[i*3]+sheet[i*3+1]*(1-.5*dying)+(1-own)*3*dying-(1.1+1.3*dying)*sheet[i*3+2]);
    };
    // A painter that stands straight and writes its own cells can be given them one by one,
    // which takes a fraction of the time. Any other gets them by way of the original's lobe.
    if(p.sn===0&&p.cs===1&&!Object.hasOwn(p,'blendPx')&&!o.style){
      for(const e of list){
        const glow=clamp((base+.45)/.85)*o.glow*(.4+.35*max(0,-e.up)+.4*e.c)*e.q.gv,a=e.fade*(.82+.18*e.fire),dark=age>.72?1:0;
        // No place of a lobe is hotter than 1.46 times its fire, and it burns from .44 on.
        if(e.fire<=.3)lobe(p,e.x,e.y,e.r,FR,SM,e.fire,glow,a,e.z,dark,0);
        else burningLobe(p,e,FR,SM,glow,a,dark,colour,last);
        if(e.fire>.25)p.glow(e.x,e.y,e.r*1.25+2,FR[2],.07*e.fire);
      }
      const hot=plume.hot(t);
      if(hot>0)p.glow(S.x,S.y,span*1.8+14,FR[3],.32*hot*o.glow);
      return;
    }
    const cells=Object.create(p);
    let e;
    cells.blendPx=(sx,sy,c,a)=>{
      const lx=p.fromX?p.fromX(sx+.5,sy+.5):sx+.5-p.tx,ly=p.fromY?p.fromY(sx+.5,sy+.5):sy+.5-p.ty;
      const v=burning(e,(lx-e.x)/e.r,(ly-e.y)/e.r);
      if(v>.44)c=FR[max(0,min(last,floor(colour(lx,ly,min(1,(v-.44)/.36),e.fire)+.5)))];
      p.blendPx(sx,sy,c,a);
    };
    for(e of list){
      const glow=clamp((base+.45)/.85)*o.glow*(.4+.35*max(0,-e.up)+.4*e.c)*e.q.gv;
      lobe(cells,e.x,e.y,e.r,FR,SM,e.fire,glow,e.fade*(.82+.18*e.fire),e.z,age>.72?1:0,o.style);
      if(e.fire>.25)p.glow(e.x,e.y,e.r*1.25+2,FR[2],.07*e.fire);
    }
    const hot=plume.hot(t);
    if(hot>0)p.glow(S.x,S.y,span*1.8+14,FR[3],.32*hot*o.glow);
  };
}
