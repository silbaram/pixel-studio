// Later drawings of the smoke of two complete effects. Each runs the drawing
// before it, beginning with smoke-masses.js, and only changes the list of
// masses on its way to the painter. No seed is treated on its own.
// The one of the smoke bomb is confirmed, and saved work embeds it as text, so
// it keeps its name and stays as it is. The three of the ground explosion are
// still under review.
// Each function is also exported with its complete effect as text, so it only
// uses its arguments.

// The smoke bomb. The confirmed lobes tear from the outside in, which uncovers
// the canister earlier than the original does, and a lobe that comes late is
// opaque after two frames. Here the undersides stay and late lobes fade in.
export function createBombDraft(createBombSmoke,drawMasses,smooth,TAU,VAPOUR){
  const part=x=>x-Math.floor(x);
  let lobes;
  const settle=(m,i)=>{
    const {b,x,y,r,k}=lobes[i],h=b.wob/TAU,h2=part(h*7.13+.31),h3=part(h*13.7+.77);
    // A lobe that comes after the burst rises out of the smoke around it.
    const late=smooth(1.05,1.25,b.t0),born=1-late*(1-smooth(-.04,.24,b.age));
    m.a*=born;
    m.shade+=1.3*late*(1-smooth(0,.4,b.age));
    if(b.d<-.35)return [m];
    // In front of the canister, thin smoke hangs from the lobe to the floor and
    // goes last. It is thickest in the middle, where the cloud came out.
    const near=1-smooth(8,48,Math.abs(x)),low=1-smooth(4,20,-y-r);
    const thick=Math.max(near*near*smooth(.35,.9,b.age),(.6+.4*near)*smooth(.06,.28,k));
    if(low<=0||thick<=0)return [m];
    const tall=Math.max(4.5,.8-(y+r*(.05+.3*h2))/2);
    return [{
      x:x+(h2-.5)*r*.4,y:-tall*.9,rx:r*(.72+.3*h3),ry:tall,
      spin:m.spin,turn:m.turn*.4+h3*3,key:m.key+17,swirl:1.2,rough:1.25,
      a:born*thick*low*(.92-.36*smooth(0,.3,k))*(1-k),release:Math.max(0,k-.1),
      tones:m.tones,shade:m.shade+.7
    },m];
  };
  const {cloud}=createBombSmoke((p,masses,look)=>drawMasses(p,masses.flatMap(settle),look),smooth,TAU,VAPOUR);
  return {
    cloud(p,list,tones){lobes=list;cloud(p,list,tones);},
    // The wisps it sheds and the thread of the canister are the confirmed ones.
    wisps:createBombSmoke(drawMasses,smooth,TAU,VAPOUR).wisps
  };
}

// The ground explosion. The confirmed dust beside the column lifts off and
// tears within a second, one side much earlier than the other. Here it rolls on
// over the floor on both sides, each as far as its own puffs go. What the fire
// left softens before it comes apart, so no hard leaves remain.
export function createBlastDraft(createBlastSmoke,drawMasses,tools){
  const {SMOKE,BIG,mix,smooth}=tools,part=x=>x-Math.floor(x);
  let puffs,lead,S;
  const soften=(m,q,o,e,e2,e3)=>{
    const late=smooth(.3,.75,o),middle=m.tones[2],less=1-.4*late*smooth(.45,.95,e);
    if(late<=0)return [m];
    m.rough=1+(m.rough-1)*(1-.75*late);m.swirl*=1-.6*late;m.tilt*=1-.5*late;
    m.rx*=less;m.ry*=less;m.x+=(q.x-m.x)*.35*late;m.y+=(q.y-m.y)*.35*late;
    m.a*=1-.3*late;m.release*=1-.2*late;
    m.tones=m.tones.map(c=>mix(c,middle,.5*late));
    // A thin torn haze behind it takes the edge off its outline.
    return [{...m,
      x:m.x+(e2-.5)*4*S,y:m.y-2*S*e,rx:m.rx*(1.15+.2*e2),ry:m.ry*(1.1+.2*e3),
      key:m.key+11,turn:m.turn+1.7,swirl:.7,rough:1.5,a:m.a*.3*late,release:Math.min(.8,m.release+.12)
    },m];
  };
  const settle=(m,i)=>{
    const q=puffs[i],k=q.life/q.max,o=1-k,out=Math.sign(q.x)||1;
    const e=part(q.seed*1.37),e2=part(q.seed*5.11),e3=part(q.seed*11.9);
    if(!q.col)return soften(m,q,o,e,e2,e3);
    const wide=smooth(12*S,34*S,Math.abs(q.x));
    m.swirl*=1-.4*smooth(.5,.9,o);
    if(!wide)return [m];
    // A small puff gets back some of the size it had in the original. On the
    // side with more dust none is larger than that.
    const own=q.size*(.65+Math.min(1,o*2.5)*.45+o*(q.flag&BIG?.5:.4)),more=Math.max(0,out*lead);
    const grown=Math.max(1,own*(.62+.3*e)/m.rx),fit=Math.min(grown,1+(Math.min(1,own*.95/m.rx)-1)*more+(grown-1));
    m.rx*=1+(fit-1)*wide;m.ry*=1+(fit-1)*wide*.8;
    // It stays on the floor and moves out as far as the original. The larger
    // ones still lift a little.
    const floor=q.y+own-m.ry*.96;
    m.x+=(q.x-m.x)*wide*.6;m.y+=(floor-m.y)*wide*.85*(1-.45*e*smooth(.3,.9,o));
    m.release*=1-.55*wide*(1-smooth(.75,1,o));
    m.a=Math.max(m.a,wide*.78*Math.min(1,o*12)*Math.min(1,k*(2.9-1.5*more+1.2*e)));
    m.a*=(1-.3*wide*smooth(.6,.85,o))*(1-wide*smooth(.84,.98,o));
    // A flat tail trails behind it towards the column.
    const ry=Math.max(3.5*S,m.ry*.5);
    return [m,{...m,
      x:m.x-out*m.rx*(.75+.7*e2),y:Math.min(q.y+own,1.5*S)-ry*.9,rx:m.rx*(.8+.35*e3),ry,tilt:0,
      key:m.key+23,turn:m.turn+2.1,a:m.a*.7*wide*smooth(.12,.4,o),release:m.release*.8+.08
    }];
  };
  const smoke=createBlastSmoke((p,masses,look)=>drawMasses(p,masses.flatMap(settle),look),tools);
  return (p,list,size)=>{
    S=size;
    // The same puffs, in the same order, as the confirmed drawing takes.
    puffs=list.filter(q=>q.k===SMOKE&&q.size>=1.5&&!(q.delay>0));
    let right=0,all=0;
    for(const q of puffs){
      const w=q.size*Math.min(1,q.life/q.max*2.5)*smooth(12*S,34*S,Math.abs(q.x));
      all+=w;right+=q.x<0?-w:w;
    }
    lead=all?right/all:0;
    return smoke(p,list,size);
  };
}

// The third drawing of the ground explosion. It takes the masses of the second
// one and weighs them: what leans to one side is trimmed a little there and
// given to the other, and dust that falls out of the column keeps creeping
// over the floor, further on the side that has less. The two sides still come
// from the particles they have and do not mirror each other.
export function createBlastThird(createBlastDraft,createBlastSmoke,drawMasses,tools){
  const {SMOKE,smooth}=tools,part=x=>x-Math.floor(x);
  let puffs,S;
  const settle=masses=>{
    // The second drawing makes one or two masses of each puff, next to each other.
    let at=0;
    const owned=puffs.map(q=>{
      const own=[];
      while(at<masses.length&&[0,11,23].some(n=>Math.abs(masses[at].key-q.seed*3.3-n)<1e-6))own.push(masses[at++]);
      return own;
    });
    const weigh=()=>{
      let sum=0,pull=0,low=0,lean=0;
      for(const m of masses){
        const w=m.a*m.rx*m.ry*(1-m.release),near=smooth(-34*S,-8*S,m.y);
        sum+=w;pull+=w*m.x;low+=w*near;lean+=w*near*m.x;
      }
      // The last wisps are too few to say where the middle is, so less follows it.
      return [sum?pull/(sum+150*S*S):0,low?lean/low:0];
    };
    const [centre]=weigh(),heavy=centre/Math.sqrt(centre*centre+36*S*S);
    puffs.forEach((q,i)=>{
      // Nothing changes while the burst itself is on.
      const age=q.max-q.life,since=smooth(.3,.8,age),late=smooth(1.4,2.1,age);
      for(const m of owned[i]){
        const wide=smooth(10*S,42*S,Math.abs(m.x))*(Math.sign(m.x)||1),more=wide*heavy*since;
        const grow=more>0?1-.2*more:1-.12*more;
        m.rx*=grow;m.ry*=1+(grow-1)*.8;m.a*=1-.12*Math.max(0,more)*(1-late);
        // A bank beside the column sinks back to the floor. The larger ones less.
        if(q.col)m.y+=(S-m.ry*.92-m.y)*Math.abs(wide)*(.7-.3*part(q.seed*1.37))*smooth(.5,1,age);
        // The thin haze around what the fire left widens and stays a little longer.
        if(!q.col&&m.key>q.seed*3.3+5){m.rx*=1+.35*late;m.ry*=1+.35*late;m.a*=1+1.3*late;}
        // The column leans away from the heavier bank, more the higher it is.
        m.x-=centre*(1-Math.abs(wide))*(.06+.24*smooth(0,90*S,-m.y)+.15*late)*since;
      }
    });
    const [,tilt]=weigh(),sheets=[];
    puffs.forEach((q,i)=>{
      const m=owned[i].at(-1);
      if(!q.col||!m)return;
      const beside=smooth(16*S,40*S,Math.abs(q.x));
      if(beside>=1)return;
      const age=q.max-q.life,k=q.life/q.max,e=part(q.seed*1.37),e2=part(q.seed*5.11),e3=part(q.seed*11.9);
      // Few of them are large. The far ones are thinner and go first.
      const u=e3*2-1,far=Math.abs(u),big=e**1.8,come=smooth(.6,1.15,age-.25*far),go=smooth(1.1,1.8,age+.35*far-.12*big);
      const a=(.28+.34*big)*(1-.45*far)*(1-beside)*come*(1-go)*Math.min(1,k*5);
      if(a<=.02)return;
      const run=.35+.65*smooth(.4,1.6,age),x=(u*58*S-tilt*.4)*run,mid=1-smooth(4*S,34*S,Math.abs(x));
      // Under the column some of it still stands higher and meets the smoke above.
      const tall=mid*e2*e2,ry=S*(2.6+5.5*big*(1-tall)+11*tall),rx=S*(9+15*big*(1-.5*tall)+5*e2);
      sheets.push({x,y:1.5*S-ry*(.72+.35*e2*come),rx,ry,tilt:(e2-.5)*.25,spin:Math.sign(x)||1,turn:e2*6+age*.9,
        key:m.key+41,swirl:1.1,rough:1.5,a,release:.1+.3*far+.45*go,tones:m.tones,shade:1.1});
    });
    return [...sheets,...masses];
  };
  const smoke=createBlastDraft(createBlastSmoke,(p,masses,look)=>drawMasses(p,settle(masses),look),tools);
  return (p,list,size)=>{
    S=size;
    puffs=list.filter(q=>q.k===SMOKE&&q.size>=1.5&&!(q.delay>0));
    return smoke(p,list,size);
  };
}

// The fourth drawing of the ground explosion. What the third one lays under the
// column piles up to a dark flat plate that stays behind like a shadow. Here
// the same dust hangs together with the column: it lies thinner and lighter on
// the floor, some of it is drawn up to the foot of the column, and all of it
// thins out as that foot leaves the floor. Everything else is the third one's.
export function createBlastFourth(createBlastThird,createBlastDraft,createBlastSmoke,drawMasses,tools){
  const {smooth}=tools,part=x=>x-Math.floor(x);
  let S;
  const gather=masses=>{
    // Only the dust under the column carries a shade of its own.
    const dust=masses.filter(m=>m.shade!==undefined),rest=masses.filter(m=>m.shade===undefined);
    if(!dust.length)return masses;
    // Where the column ends: its low masses, the large ones more than crumbs.
    // `under` is the same for the really large ones, over what lies on the floor.
    let sum=0,foot=0,middle=0,large=0,under=0;
    for(const m of rest){
      const up=Math.max(0,-m.y-m.ry*.85),size=m.rx*m.ry,w=m.a*(1-m.release)*size**1.5*Math.exp(-up/(14*S)-(m.x/(26*S))**2),wide=w*size*Math.exp(up/(35*S));
      sum+=w;foot+=w*up;middle+=w*m.x;large+=wide;under+=wide*up;
    }
    foot=sum?foot/sum:0;middle=sum?middle/sum:0;under=large?under/large:0;
    const lift=smooth(14*S,52*S,foot),reach=Math.min(under+9*S,54*S);
    const low=[],high=[];
    for(const m of dust){
      const e=part(m.key*.371),e2=part(m.key*.713),e3=part(m.key*1.93);
      const a=m.a*(1-.6*lift);
      // On the floor: rounder, lighter, and more of it comes off as it thins.
      const ry=m.ry*(1.1+.6*e);
      low.push({...m,ry,rx:m.rx*(.75+.3*e2),y:1.5*S-ry*(.8+.2*e2),
        a:a*.6,shade:-.4+.5*e3,rough:1.5,release:Math.min(.85,m.release+.06+.3*lift)});
      // Drawn up: narrower towards the column, and it turns as it goes.
      const up=(.2+.8*e)*reach,s=up/reach,r=S*(8+8*e2)*(1-.3*s);
      high.push({...m,x:m.x*.7*(1-.8*s)+middle*(.3+.6*s)+(e3-.5)*8*S,y:Math.min(-up,1.5*S-r*.85),rx:r*(1.3-.3*s),ry:r,
        tilt:(e3-.5)*.9,turn:m.turn+e*4,key:m.key+7,a:a*.95,shade:-.3+.6*e2,swirl:1.6,rough:1.25,
        release:Math.min(.85,.08+.34*lift+m.release*.45)});
    }
    return [...low,...high,...rest];
  };
  const smoke=createBlastThird(createBlastDraft,createBlastSmoke,(p,masses,look)=>drawMasses(p,gather(masses),look),tools);
  return (p,list,size)=>{
    S=size;
    return smoke(p,list,size);
  };
}
