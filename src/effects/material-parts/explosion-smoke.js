// The third bundle of the smoke family: what five explosions leave behind, all under
// review. As before the original simulation runs untouched and no seed is treated on
// its own. An explosion makes four kinds of smoke at once, and each keeps its part:
// what the fire left, which has no colour of its own and cools as it climbs; soot, which
// is black from the start; dust that runs away over the floor; and dust that the
// updraft takes along. The dust on the floor is drawn by createImpactSmoke, like that of
// the hammer and the boulder. The other three are drawn here.
// The function is also exported with a complete effect as text, so it only uses its
// arguments.

// The numbers that are not explained here stand in impact-smoke.js. `at` is where the
// original goes off. `near` is how far apart, in cells, smoke still hangs together, `full`
// how much larger the largest of it are, `mild` how opaque all of it is. `heap` makes
// the smaller dust on the floor larger, where only a few make up a side. `stem` is the
// half width of an updraft in the middle and `ring` dust that runs around in a circle
// seen from the side, so what is far away stands higher in the picture. `dust` is the
// colour of the dust where the smoke of a cloud has a colour too. `path` is the way
// something fell, from where to where, with its smoke along it. `edge` is how far to the
// left, up and to the right of where the effect stands anything may get.
const base={at:0,way:0,gather:14,large:.95,reach:999,flat:1.3,tall:.95,tail:1.5,drag:.55,lean:0,sink:0,foot:0,thread:false,
  near:16,full:1,mild:.8,thin:.84,heap:1,stem:0,ring:false,dust:0,path:null};
export const explosionLooks={
  // A small, quick one: a knot of smoke over the place, and dust to both sides.
  'explosions/grenade':{...base,at:41.55653151632488,gather:12,near:13,large:.5,heap:1.7,flat:1.15,tall:1.3,tail:1.3,mild:.7,edge:[156,166,136]},
  // A drum of fuel: heavy black smoke below, what the fire left in a column above it.
  'explosions/barrel-explosion':{...base,large:.45,heap:1.7,flat:1.15,tall:1.35,tail:1.3,near:15,full:1.1,mild:.7,edge:[146,200,146]},
  // It falls from the upper left, so its smoke starts up there and is thrown forward.
  'fire/meteor':{...base,way:.35,near:17,full:1.05,mild:.7,path:[-112,-142,0,0],edge:[148,206,120]},
  // Three blasts above each other over a floor that is torn up and drawn back in.
  'explosions/big-explosion':{...base,near:19,stem:15,large:1.05,edge:[176,258,176]},
  // The dust races away in every direction. The cloud above has drawings of its own.
  'explosions/nuke':{...base,near:18,stem:11,ring:true,dust:0x66748a,gather:20,large:1.1,flat:1.35,tall:1.05,edge:[196,280,196]}
};

export function createExplosionSmoke(createImpact,drawMasses,tools,look){
  const {abs,min,max,exp,sin,cos,floor,hypot,atan2,PI}=Math,part=x=>x-floor(x);
  const {SMOKE,BIG,ramp,ember,mix,scale,smooth,WHITE}=tools,{near,full,mild,thin,heap,stem,ring,dust,path,edge}=look,step=1/120;
  let made;
  const impact=createImpact((p,masses)=>{made=masses;},tools,look);
  // The colour old smoke has, without the steps of the original's five colours.
  const cooled=o=>{const v=min(.999,max(0,o))*(ramp.length-1),i=floor(v);return mix(ramp[i],ramp[i+1],v-i);};
  const black=c=>(c&255)+(c>>>8&255)+(c>>>16&255)<160;
  // How far a particle has come up from the floor without any help.
  const natural=(age,big)=>{const u=big?19.2:13.3,v=6-u;return u*age+v*(1-exp(-1.2*age))/1.2;};
  // Nothing hangs through the floor.
  const floored=(y,ry)=>min(y,2-ry*.95);
  // Where something set out: its own steps, taken back one by one.
  const birth=(q,now)=>{
    let {x,y,vx,vy}=q;
    for(let n=Math.round((q.max-q.life)/step),i=0;i<n;i++){
      x-=vx*step;y-=vy*step;
      vx=vx/(1-1.6*step)-sin((now-i*step)*1.3+q.seed)*8*step;
      vy=vy/(1-1.2*step)+(q.flag&BIG?23:16)*step;
    }
    return [x,y];
  };
  const [px,py]=path??[0,0],long=hypot(px,py)||1,ux=-px/long,uy=-py/long;
  return (p,list,now,at=look.at)=>{
    const hot=[],low=[],high=[],far=[];
    // The tiny smoke of what is still burning on the floor stays as it was.
    const mine=q=>q.k===SMOKE&&(q.col||q.flag&BIG||q.size>=2.5);
    for(const q of list){
      if(!mine(q)||q.delay>0)continue;
      const age=q.max-q.life,k=q.life/q.max,o=1-k,big=q.flag&BIG;
      const e=part(q.seed*1.37),e2=part(q.seed*5.11),e3=part(q.seed*11.9);
      const own=q.size*(.65+min(1,o*2.5)*.45+o*(big?.5:.4)),m={q,age,k,o,e,e2,e3,own};
      if(!q.col||black(q.col)||dust&&(q.col&0xffffff)!==dust){
        m.weight=own*own*(.15+e)*min(1,age*8)*min(1,k*2.5);
        hot.push(m);
        continue;
      }
      // How much of it the updraft has: it stands higher than it would have come alone.
      const dx=q.x-at,start=ring?max(-48,(q.vy+13.3)*exp(1.2*age)-11.3)/1.2:0,away=start*(1-exp(-1.2*age)),down=away>0?11*(1-exp(-away/10)):away*.62;
      const beside=stem?smooth(stem*1.1,stem*2.2,abs(dx)):1,free=-q.y-natural(age,big);
      const up=stem?max((1-beside)*smooth(3,18,free),smooth(55,75,-q.y)):0;
      if(up>0)high.push({...m,up,dx});
      if(up>=1)continue;
      // Of a ring only the larger ones, or every one of them would be a heap.
      if(ring&&e<.3)continue;
      (start<-14?far:low).push({...q,flag:BIG,vy:0,y:min(0,q.y-down),size:q.size*(1+(heap-1)*(1-e)),part:(1-up)*min(1,o*12)/min(1,age*11+.01),down});
    }
    const masses=[];
    // What runs over the floor. The far side of a ring lies behind everything.
    const banks=(dusty,shade)=>{
      if(!dusty.length)return [[],[]];
      impact(p,dusty,at);
      const own=made.map((m,i)=>{
        // The painter's list has first the tails, one for each, then the banks.
        const q=dusty[min(i,dusty.length-1)],n=i<dusty.length?q:dusty.find(q=>abs(q.seed*3.3-m.key)<1e-6||abs(q.seed*3.3+7-m.key)<1e-6)??q;
        return {...m,y:m.y+n.down,rx:m.rx*(1+shade*.012*n.down),ry:m.ry*(1+shade*.016*n.down),a:m.a*thin*n.part,shade:m.shade-.4*shade};
      });
      return [own.slice(0,dusty.length),own.slice(dusty.length)];
    };
    // What is nearer stands lower in the picture and comes later.
    if(ring)for(const dusty of [far,low])dusty.sort((a,b)=>a.down-b.down);
    if(far.length)masses.push(...banks(far,1)[1]);
    const [sheet,front]=banks(low,0);
    masses.push(...sheet);
    // What the updraft took: one body, narrow, that winds as it goes up.
    for(const {q,age,k,o,e,e2,e3,own,up} of high){
      const side=e3<.5?-1:1,c=mix(q.col,cooled(o),.7*o),tones=[mix(c,WHITE,.16),mix(c,WHITE,.05),c,scale(c,.8),scale(c,.62)];
      const r=own*(.64+.55*e**1.4),come=min(1,o*12),gone=smooth(.45+.25*e2,1,o),sway=(1.2+.02*-q.y)*sin(-q.y*.09-now*2.2);
      const body={x:q.x+sway+side*r*.25,spin:side,turn:e3*6+side*age*1.6,key:q.seed*3.3,tones,swirl:1.6,rough:1.1+.4*o,release:.6*gone};
      masses.push({...body,y:floored(q.y+r*1.3,r*1.35),rx:r*.85,ry:r*1.35,key:body.key+13,a:.6*up*come*k**.7,shade:.6,tilt:side*.15},
        {...body,y:floored(q.y,r),rx:r*(1+.15*e2),ry:r*(1.05-.1*e2),a:mild*up*come*k**.55,shade:.3*o-.3*e,tilt:0});
    }
    // What the fire left, and the soot behind it. The large ones come last, or the many
    // small ones would crumble them.
    const before=q=>q.col&&black(q.col)?0:1;
    hot.sort((a,b)=>before(a.q)-before(b.q)||a.e-b.e);
    for(const m of hot){
      const {q,age,k,o,e,e2,e3,own}=m;
      let mx=0,my=0,sum=0;
      for(const n of hot){
        const w=n.weight*exp(-(((n.q.x-q.x)**2+((n.q.y-q.y)*.8)**2)/(near*near)));
        mx+=n.q.x*w;my+=n.q.y*w;sum+=w;
      }
      mx=sum?mx/sum:q.x;my=sum?my/sum:q.y;
      const soot=q.col&&black(q.col)?1:0,late=smooth(.2,.9,o),aside=q.x-mx+(e3-.5),out=aside/hypot(aside,3);
      // Smoke along the way something fell: `fell` says how much it belongs to it.
      let fell=0,along=0;
      if(path){
        const [fx,fy]=birth(q,now),s=long-(fx-px)*ux-(fy-py)*uy,off=abs((fx-px)*uy-(fy-py)*ux);
        fell=smooth(34,58,s)*(1-smooth(16,30,off));along=s;
      }
      // Black smoke stays black longer. In the other the fire still glows from inside at
      // first, so its folds are red and its lit side is not.
      const c=q.col?mix(q.col,cooled(o),soot?.5*o:o):cooled(o*1.05),glow=q.col?0:1-smooth(.04,.34,o);
      const tones=[[mix(c,WHITE,.17),.12],[mix(c,WHITE,.07),.3],[c,.5],[scale(c,.8),.68],[scale(c,.62),.8]].map(([v,w])=>mix(v,ember,w*glow));
      // The light ones close up to the heavy ones, so a few torn banks are left at the
      // end instead of a scatter of puffs.
      const pull=.75*smooth(.08,.5,o)*(1-.7*e)*(1-.4*fell);
      const size=(.6+full*.75*e**1.5)*(1+.35*late*(1-fell)),r=own*size;
      const come=min(1,o*12),fade=min(1,k*(1.8+1.2*e))**1.25,gone=smooth(.3+.2*e2,1,o),wave=fell*sin(along*.13-now*1.1+1)*(1+5*smooth(.1,1.2,age));
      const x=q.x+(mx-q.x)*pull+out*(1-fell)*3*e2*smooth(.08,.6,o)-uy*wave,y=q.y+(my-q.y)*pull-(1-fell)*late*5*e3+ux*wave;
      const a=mild*come*fade*(q.flag&BIG?1:.75),spin=fell?(sin(along*.13+1)<0?-1:1):-out;
      const body={spin,turn:e3*PI*2+spin*o*(1.8+e2),key:q.seed*3.3,swirl:1.6-.8*late,rough:1+.3*late,tones,release:.8*gone};
      if(fell>.5){
        // Drawn out along the way, and with a thread to the one before it. The first one
        // has none, or it would reach past the place where the way begins.
        const tilt=atan2(uy,ux),stretch=1.5-.4*smooth(.2,1.2,age),joined=smooth(0,r*3,long-along);
        masses.push({...body,x:x-ux*r*1.1*joined,y:y-uy*r*1.1*joined,rx:r*(1+.9*joined),ry:r*.72,tilt:tilt+wave*.03,key:body.key+13,a:a*.6*joined,shade:.6,release:min(.85,body.release+.12)},
          {...body,x,y,rx:r*stretch,ry:r*(1.02-.1*e2),tilt:tilt*(1-smooth(.4,1.2,age)*.6),a,shade:.2*o-.25*e});
        continue;
      }
      // Below it hangs what it draws after it, thinner and thinner, back towards its group.
      const tail=smooth(.05,.3,age)*(1-smooth(.5,.95,o));
      if(tail>0&&own>2.6&&(!q.col||soot))for(let i=2;i>0;i--){
        const w=r*(.92-.24*i+.15*e3),h=r*(1-.2*i+.2*e2);
        masses.push({...body,x:x+(mx-x)*.3*i+out*r*(.12*i-.2*e3),y:floored(y+r*(.15+.6*i),h),rx:w,ry:h,key:body.key+13*i,rough:1.5,
          a:a*tail*(.72-.24*i),shade:.4+.3*i,release:min(.85,body.release+.08+.14*i)});
      }
      masses.push({...body,x,y:floored(y,r),rx:r*(1.04+.16*e2),ry:r*(1.02-.12*e2),tilt:late*out*(.2+.6*e2),a,shade:.35*o-.3*e});
      // A large one carries smaller ones that roll over its upper edge.
      const bump=smooth(.45,.75,e)*(1-late*.6);
      if(bump>0&&own>4)masses.push({...body,x:x+out*r*(.15+.6*e2),y:y-r*(.75-.35*e2),rx:r*(.42+.14*e3)*(.7+.3*bump),ry:r*(.4+.12*e2)*(.7+.3*bump),
        key:body.key+7,turn:e2*6+spin*age*2,a:a*bump,shade:-.25});
    }
    masses.push(...front);
    // Held back softly before the edge of the frame.
    const [left,top,right]=edge,hold=(over)=>over>0?over-14*(1-exp(-over/14)):0;
    drawMasses(p,masses.map(m=>{
      const w=max(m.rx,m.ry)*1.2;
      return {...m,x:m.x-hold(m.x+w-right+14)+hold(w-m.x-left+14),y:m.y+hold(w-m.y-top+14)};
    }),{veil:.6,bias:.6});
    return list.filter(q=>!mine(q));
  };
}
