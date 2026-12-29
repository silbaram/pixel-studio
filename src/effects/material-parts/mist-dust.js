// The sixth and the seventh bundle of the smoke family, both under review: the vapour of
// five effects and the falling dust of two. As before the original simulation runs
// untouched and no seed is treated on its own. These particles are the small kind. They
// stop within a quarter of a second and then only fade where they are, so what the
// original leaves is a row of see-through discs. Here every one of them is told by the way
// it was sent off, and becomes a part of what that way makes: a front that creeps over the
// floor, breath that is drawn in, steam that stands over something, the smoke of a burst
// or a thread behind something that climbed.
// The functions are also exported with a complete effect as text, so they only use their
// arguments.

// The numbers of `floor` are those of impact-smoke.js. Everywhere `mild` is how opaque it
// is. `slow` is the speed, in cells a second, under which a particle was not sent off to a
// side but only let go: it stands as `steam`, `rise` times its own size high. What set out
// towards the middle is `drawn` in, a streak along the floor that is `long` times its own
// size. What set out more than `spill` above the floor runs down in a veil from there and
// away over the floor. `few` is the share that is left out where many lie in one place, and `clear` how
// much less there is in the middle, over how many cells, where somebody stands. `edge` is
// how far to the left and to the right anything may get.
const floor={at:0,way:0,gather:14,large:1,reach:999,flat:1.55,tall:.72,tail:1.8,drag:.5,lean:0,sink:0,foot:0,thread:false};
export const mistLooks={
  // A wave that runs out from the caster on both sides and lies there while the ice stands.
  'ice/frost-nova':{floor:{...floor,gather:13},mild:.6,slow:12,rise:1.25,long:2.6,few:.42,clear:[0,1],spill:99,edge:[999,999]},
  // The cold that was shut in: it falls out of the body to both sides. Later each piece steams.
  'spawn/shatter-death':{floor:{...floor,gather:11,flat:1.4,tall:.7},mild:.48,slow:6,rise:2.5,long:1.8,few:0,clear:[0,1],spill:4,edge:[78,78]},
  // Pressed away under a beam: two flat fronts and the foot of the beam free between them.
  'scifi/warp-in':{floor:{...floor,gather:12,large:.8,flat:1.95,tall:.5},mild:.62,slow:0,rise:0,long:3,few:0,clear:[.55,13],spill:99,edge:[88,88]}
};

// Where a particle of the small kind set out and how fast. Its steps are all alike, so they
// can be taken back at once.
export function mistBirth(q){
  const dt=1/120,keep=1-4*dt,n=Math.round((q.max-q.life)/dt),was=keep**-n,run=dt*keep*(was-1)/(1-keep);
  return {x:q.x-q.vx*run,y:q.y-(q.vy+1.25)*run+1.25*n*dt,vx:q.vx*was,vy:(q.vy+1.25)*was-1.25};
}

// Returns the particles that are still drawn as they were. `haze` is the light the original
// gives around each of them, and that stays as it is.
export function createFloorMist(createImpact,drawMasses,birth,{VAPOUR,mix,scale,smooth,WHITE},{floor,mild,slow,rise,long,few,clear:[bare,wide],spill,edge}){
  const {abs,min,max,exp,sin,cos,sign}=Math,part=x=>x-Math.floor(x);
  let made;
  const front=createImpact((p,masses)=>{made=masses;},{SMOKE:1,BIG:1,mix,scale,smooth,WHITE},floor);
  // Thin cold air, so its light and its dark are closer to each other than those of dust.
  const tonesOf=c=>[mix(c,WHITE,.4),mix(c,WHITE,.16),c,scale(c,.88),scale(c,.74)];
  return (p,list,haze)=>{
    const run=[],masses=[];
    for(const q of list){
      if(q.k!==VAPOUR||q.delay>0)continue;
      if(haze)p.glow(q.x,q.y,q.size*(.6+(1-q.life/q.max)*.9)*1.8,haze,.16*q.life/q.max);
      const from=birth(q),age=q.max-q.life,o=age/q.max,k=1-o,e=part(q.seed*1.37),e2=part(q.seed*5.11),e3=part(q.seed*11.9);
      const own=q.size*(.6+o*.9),side=sign(from.vx)||1,come=min(1,.35+age*12)*min(1,max(0,k-.016)*14),tones=tonesOf(q.col);
      const body={spin:side,turn:e3*6+side*age*(1+e2),key:part(q.seed*3.3)*40,swirl:1.6-.6*o,rough:1+.5*o,tones};
      if(abs(from.vx)<slow){
        // It stands over what gave it off, thin below, wider and bent further up, and lets
        // go at the top first.
        const n=5,up=own*rise*(.4+.8*smooth(0,.6,o))*(.7+.6*e),bend=own*(.35+.45*e2)*smooth(.05,.7,o),low=min(q.y+own*.4,-own*.35);
        for(let i=n-1;i>=0;i--){
          const u=i/(n-1),w=max(.9,own*(.42+.42*u)*(.8+.4*e2)),turn=u*3.4+e3*6+age*2.4;
          masses.push({...body,x:q.x+side*bend*(sin(turn)-sin(e3*6+age*2.4))*(.4+.6*u),y:low-up*u,rx:w,ry:max(w*.9,up/n*.9),tilt:side*.5*cos(turn)*smooth(.05,.6,o),
            key:body.key+i*5,a:mild*come*k**.9*(1-.45*u),release:min(.85,.05+.6*smooth(.2+.4*(1-u),1,o)),shade:.4-.4*u});
        }
        continue;
      }
      if(from.x*from.vx<0&&abs(from.x)>14){
        // Drawn in: thick in front, and a tail to where it came from.
        const len=min(abs(q.x-from.x)+own,own*long);
        for(const [u,w,a] of [[.85,.4,.55],[.42,.66,.75],[0,.9,1]])
          masses.push({...body,x:q.x-side*len*u,y:min(q.y,-own*w*.55),rx:own*w*1.25+len*.2,ry:own*w*.6,tilt:0,key:body.key+u*17,a:mild*come*k**.8*a,release:.1+.4*o*(.6+u),shade:.3+.4*u});
        continue;
      }
      if(from.y<-spill){
        // Cold air is heavy: it hangs where it came out, slides down to its side and joins
        // what runs away over the floor.
        const fall=smooth(.02,.55,o),size=own*(.8+.55*e),a=mild*come*k**.9;
        masses.push({...body,x:q.x,y:q.y*(1-.12*fall),rx:size,ry:size*.9,tilt:side*.35,a:a*(1-.45*fall),release:.06+.6*smooth(.1+.3*e2,.9,o),shade:.05});
        masses.push({...body,x:q.x+side*own*.75*fall,y:q.y*(1-.6*fall),rx:size*(.9+.35*fall),ry:size*.85,tilt:side*.55*fall,key:body.key+9,a:a*smooth(0,.25,o),release:.1+.45*smooth(.35,1,o),shade:.3});
        if(k>.016)run.push({q,drawn:smooth(.02,.4,o)*min(1,(k-.016)*14),own});
        continue;
      }
      const drawn=few?smooth(few-.14,few+.14,e2+.5*(1-smooth(0,.12,age))):1;
      if(drawn&&k>.016)run.push({q,drawn:drawn*min(1,(k-.016)*14),own});
    }
    if(run.length){
      front(p,run.map(({q})=>({k:1,flag:1,delay:0,max:q.max+.05,life:q.life,x:q.x,y:min(0,q.y),vy:0,size:q.size*(few?1.22:1.05),seed:q.seed,col:q.col})));
      // First one low sheet of each, then the banks before them, which lie flatter than dust
      // and do not reach back over the middle where that has to stay free.
      made.forEach((m,i)=>{
        const one=run[i]?.drawn??1,open=1-bare*(1-smooth(wide*.5,wide*1.4,abs(m.x)));
        masses.push({...m,rx:bare?min(m.rx,max(m.ry*1.3,abs(m.x)-wide*.6)):m.rx,tilt:m.tilt*.3,a:m.a*mild*open*one*(i<run.length?.7:1),tones:tonesOf(m.tones[2]),release:min(.85,m.release*1.15)});
      });
    }
    drawMasses(p,masses.map(m=>{
      const s=sign(m.x),over=max(0,abs(m.x)+m.rx*1.15-edge[s<0?0:1]+14);
      return over?{...m,x:m.x-s*(over-14*(1-exp(-over/14)))}:m;
    }),{veil:.6,bias:.55});
    return list.filter(q=>q.k!==VAPOUR);
  };
}

// What a firework leaves in the sky. The large ones came out of the burst together, each on
// a way of its own, and are drawn as one round cloud of so many lobes that opens from the
// middle. `even` is how far their ways and how far they get are evened out, `open` how much
// further than the original's they get, `full` how large they are. The small ones were left behind by
// what climbed: each is tied to the next one, so they are a thread. Those of a middle size
// lie on the ground where it was lit. `sizes` are the borders between the three.
export const burstLooks6={
  'explosions/firework-burst':{sizes:[2.6,5.5],even:.6,open:1.05,full:.86,mild:.52,thread:.62,gap:[.24,30]},
  'explosions/firework-rocket':{sizes:[2.6,5.5],even:.9,open:1.2,full:.84,mild:.52,thread:.66,gap:[.24,44]}
};
export function createBurstHaze(drawMasses,birth,{VAPOUR,mix,scale,smooth,WHITE},{sizes:[small,large],even,open,full,mild,thread,gap:[later,apart]}){
  const {abs,min,max,sin,cos,atan2,hypot,PI}=Math,part=x=>x-Math.floor(x),turnOf=a=>a-Math.round(a/(2*PI))*2*PI;
  const tonesOf=c=>[mix(c,WHITE,.2),mix(c,WHITE,.09),c,scale(c,.82),scale(c,.66)];
  return (p,list,now)=>{
    const lobes=[],puffs=[],masses=[];
    for(const q of list){
      if(q.k!==VAPOUR||q.delay>0)continue;
      const age=q.max-q.life,o=age/q.max,e=part(q.seed*1.37),e2=part(q.seed*5.11),e3=part(q.seed*11.9);
      const m={q,age,o,k:1-o,e,e2,e3,own:q.size*(.6+o*.9),come:min(1,.35+age*12)*min(1,max(0,.984-o)*14),from:birth(q),tones:tonesOf(q.col)};
      (q.size>=large?lobes:puffs).push(m);
    }
    // The thread first, then what lies over it.
    puffs.sort((a,b)=>a.age-b.age);
    puffs.forEach((m,i)=>{
      const {q,age,o,k,e,e2,e3,own,come,tones}=m,side=e3<.5?-1:1,body={spin:side,turn:e3*6+side*age*1.5,key:part(q.seed*3.3)*40,swirl:1.3,tones};
      if(q.size>=small){
        // Blown aside where it was lit, flat on the ground.
        const out=Math.sign(m.from.vx)||1,rx=own*(1.25+.4*e),ry=own*(.62+.2*e2);
        masses.push({...body,x:q.x+out*own*.7*smooth(0,.4,o),y:min(q.y,-ry*.8),rx,ry,tilt:out*.12,rough:1.2,a:mild*come*k**.9,release:.1+.45*smooth(.2,1,o),shade:.3});
        masses.push({...body,x:q.x-out*own*.5,y:-own*.28,rx:own*1.3,ry:own*.38,tilt:0,key:body.key+9,rough:1.5,a:mild*.6*come*k,release:.15+.4*o,shade:.7});
        return;
      }
      const born=now-age,next=puffs[i-1],tied=next&&next.q.size<small&&m.age-next.age<later&&hypot(next.q.x-q.x,next.q.y-q.y)<apart?next:null;
      // The thread sways as one: how far depends on where along it a piece lies.
      const sway=y=>2.2*sin(y*.11+now*1.6)*smooth(.05,.6,o),x=q.x+sway(q.y),w=max(1.15,own*(.6+.25*sin(born*31)));
      const tx=tied?tied.q.x+sway(tied.q.y):x,ty=tied?tied.q.y:q.y-own,dx=tx-x,dy=ty-q.y,d=hypot(dx,dy)||1,thin=.55+.45*sin(born*23+1);
      masses.push({...body,x:x+dx*.5,y:q.y+dy*.5,rx:w*(1-.35*thin*o),ry:max(w,d*.56),tilt:atan2(-dx,dy>0?dy:-dy)*(dy>0?1:-1),rough:.5+.7*o,
        a:thread*come*k**1.1*(1-.4*thin*smooth(.2,.8,o))*(1-.45*smooth(16,apart,d)),release:.05+.6*smooth(.2+.3*e,1,o),shade:.3});
      if(e2>.45)masses.push({...body,x:x+side*w*.7*(1+o),y:q.y,rx:w*(1+.5*e),ry:w*(.9+.3*e),tilt:0,key:body.key+7,rough:.9,a:thread*.9*come*k,release:.55*smooth(.3,1,o),shade:-.05});
    });
    if(lobes.length){
      let cx=0,cy=0;
      for(const m of lobes){cx+=m.from.x;cy+=m.from.y;m.a0=atan2(m.from.vy,m.from.vx);}
      cx/=lobes.length;cy/=lobes.length;
      // Around the burst in order. Their ways are moved towards an even spread.
      lobes.sort((a,b)=>a.a0-b.a0);
      const step=2*PI/lobes.length;
      let lead=0,mean=0;
      lobes.forEach((m,i)=>{
        lead+=turnOf(m.a0-lobes[0].a0-i*step)/lobes.length;
        mean+=(m.far=hypot(m.q.x-cx,m.q.y-cy))/lobes.length;
      });
      lobes.forEach((m,i)=>{
        const {q,age,o,k,e,e2,e3,own,come,tones}=m;
        m.a=m.a0+even*turnOf(lobes[0].a0+lead+i*step-m.a0);
        m.far=(m.far+(mean-m.far)*even)*open+own*.5*smooth(0,.6,o);
        m.r=own*full*(.7+.36*e);
        m.fade=mild*come*min(1,k*(1.3+.5*e))**1.15;
        m.body={spin:i%2?1:-1,turn:e3*6+(i%2?1:-1)*age*(.6+.5*e2),key:part(q.seed*3.3)*40,swirl:1.7-.5*o,rough:.7+.7*o,tones};
      });
      const links=[],heads=[],rolls=[];
      lobes.forEach((m,i)=>{
        const {o,e,e2,e3,a,far,r,fade,body}=m,n=lobes[(i+1)%lobes.length],ux=cos(a),uy=sin(a),gone=smooth(.35+.25*e2,1,o);
        // The middle is full at first and empties, so what stays is a ring.
        masses.push({...body,x:cx+ux*far*.42,y:cy+uy*far*.42,rx:max(r*.7,far*.42),ry:r*.72,tilt:a,key:body.key+23,a:fade*.85*(1-smooth(.08,.5,o)),release:.08+.75*smooth(.06,.5,o),shade:.4});
        // Neighbours hang together until the gaps between them open.
        const half=turnOf(n.a-a)/2+(n===m?PI:0),b=a+half,w=min(r,n.r)*(.86-.2*e3),wide=min(1.3,max(.8,abs(half)*far/w)),d=(far+n.far)/2*(.9+.06*e);
        if(n!==m)links.push({...body,x:cx+cos(b)*d,y:cy+sin(b)*d,rx:w*wide,ry:w*.8,tilt:b+PI/2,key:body.key+31,a:min(fade,n.fade)*.88*(1-.5*smooth(.4,.9,o)),release:.05+.7*smooth(.25+.3*e3,.95,o),shade:.3});
        heads.push({...body,x:cx+ux*far,y:cy+uy*far,rx:r*(1.06+.12*e2),ry:r*(.97-.08*e2),tilt:a+PI/2+body.spin*.35,a:fade,release:.5*gone,shade:.05+.3*o});
        // A roll on the outer rim fills the notch between the two, nearer to the one or the
        // other, so the whole stays round.
        const c=a+half*(.7+.6*e2),v=(r+n.r)*(.21+.09*e3),out=(far+n.far)/2+(r+n.r)*.3;
        rolls.push({...body,spin:-body.spin,x:cx+cos(c)*out,y:cy+sin(c)*out,rx:v*1.12,ry:v,tilt:0,key:body.key+11,a:fade*.95,release:.05+.55*gone,shade:-.12+.3*o});
      });
      masses.push(...links,...heads,...rolls);
    }
    drawMasses(p,masses,{veil:.55,bias:.55});
    return list.filter(q=>q.k!==VAPOUR);
  };
}

// Dust that something heavy knocks out of the floor as it comes down, or that slides into
// the hole it leaves. It never rises: each puff is pushed to its side, sags and is left as
// a thin smear. `gather` is how far apart, in cells, puffs belong to one place, `large` how
// much larger the largest are, `flat` and `tall` their shape, `tail` how far the smear goes
// back to the place, `settle` how much of its height one loses, `kick` the small heap that
// stands over the place at first.
export const dustLooks={
  'explosions/dirt-explosion':{gather:7,large:1.15,flat:1.3,tall:.95,tail:1.3,settle:.5,kick:1,mild:.74,edge:[122,122]},
  'nature/thorns':{gather:8,large:1.05,flat:1.4,tall:1.1,tail:1.5,settle:.62,kick:.9,mild:.7,edge:[999,999]}
};
export function createFallenDust(drawMasses,{DUST,mix,scale,smooth,WHITE},{gather,large,flat,tall,tail,settle,kick,mild,edge}){
  const {abs,min,max,exp,sign}=Math,part=x=>x-Math.floor(x);
  const tonesOf=(c,o)=>[[.2,1],[.07,1],[0,.94],[0,.8],[0,.64]].map(([w,s])=>mix(scale(mix(c,WHITE,w),s),c,.45*o));
  return (p,list)=>{
    const puffs=[],smears=[],heaps=[],banks=[];
    for(const q of list){
      if(q.k!==DUST||q.delay>0)continue;
      const age=q.max-q.life,o=age/q.max,e=part(q.seed*1.37),own=q.size*(.6+o*.9);
      puffs.push({q,age,o,e,own,out:sign(q.vx)||1,weight:own*own*(.1+e)*min(1,age*10)*min(1,(1-o)*3)+1e-9});
    }
    for(const {q,age,o,e,own,out} of puffs){
      let mid=0,sum=0;
      for(const n of puffs){
        const w=n.weight*exp(-(((n.q.x-q.x)/gather)**2));
        mid+=w*n.q.x;sum+=w;
      }
      // The light ones close up to the heavy one next to them, so there are places with
      // gaps between and no row.
      const e2=part(q.seed*5.11),e3=part(q.seed*11.9),k=1-o,close=.6*smooth(.02,.25,age)*(1-e),x=q.x+(mid/sum-q.x)*close;
      const size=.5+large*e**1.6,come=min(1,.4+age*18)*min(1,max(0,k-.012)*14),sag=1-settle*smooth(.1,.85,o),gone=smooth(.25+.3*e2,1,o);
      const rx=own*size*flat*(1+.35*smooth(0,.8,o)),ry=max(.9,own*size*tall*(.8+.4*e3)*sag),a=mild*come*min(1,k*(1.5+.6*e))**1.1;
      const body={spin:-out,turn:e3*6+out*age*(1.5+e2),key:part(q.seed*3.3)*40,swirl:1.5-.6*o,rough:1.1+.5*o,tones:tonesOf(q.col,o)};
      const back=own*(tail+.6*e2)*smooth(0,.3,o),h=max(.8,own*(.3+.15*e3)*sag);
      smears.push({...body,x:x-out*(rx*.4+back*.5),y:-h*.7,rx:own*.6+back,ry:h,tilt:0,key:body.key+17,rough:1.5,a:a*.62,release:.08+.45*gone,shade:.75});
      if(e>.35&&kick)heaps.push({...body,x:x-out*own*.5,y:-ry*(.9+kick*(1-smooth(0,.4,o))),rx:own*size*.7,ry:own*size*.62*(1-.5*smooth(.1,.6,o)),tilt:0,key:body.key+7,a:a*(1-smooth(.35,.75,o)),release:.1+.5*smooth(.1,.7,o),shade:-.05});
      banks.push({...body,x,y:-ry*.86,rx,ry,tilt:out*.1*(1-o),a,release:.05+.5*gone,shade:.45-.45*e+.3*o});
    }
    drawMasses(p,[...smears,...heaps,...banks].map(m=>{
      const s=sign(m.x),over=max(0,abs(m.x)+m.rx*1.15-edge[s<0?0:1]+12);
      return over?{...m,x:m.x-s*(over-12*(1-exp(-over/12)))}:m;
    }),{veil:.6,bias:.6});
    return list.filter(q=>q.k!==DUST);
  };
}
