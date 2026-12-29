// The first bundle of the smoke family after the three impacts: eight layers in
// drawings of their own, all under review. The original simulation runs untouched
// and no seed is treated on its own. Five of them throw dust up from the floor and
// share createImpactSmoke with the hammer and the boulder, each with its own
// numbers. The other three are what a discharge leaves in the air. They never
// reach down to the floor, so they have a function of their own.
// The functions are also exported with a complete effect as text, so they only
// use their arguments.

// What the numbers mean stands in impact-smoke.js. On top of those, `floor` is the
// height below which a particle set out as dust on the floor, for originals that do
// not mark it, `fade` how much it takes on the colour that old smoke has, and
// `tinted` leaves out smoke without a colour of its own, which is what fire left.
// `apart` holds back some of those that rise in one place, so they stand above each
// other instead of side by side on a stalk. `thin` is the share of its opacity that
// is left, where the few heavy banks would hide more than the original's discs.
export const floorLooks={
  // Straight down: the same dust to both sides, and a low heap over the crater.
  'holy/smite':{at:0,way:0,gather:15,large:.95,reach:104,flat:1.3,tall:.98,tail:1.5,drag:.55,lean:0,sink:.12,foot:2,thread:false,apart:.65,thin:.84},
  // A blade into the floor: flatter than the hammer, and forward along the cut.
  'melee/heavy-cleave':{at:30.886787878353584,way:.8,gather:12,large:.55,reach:97,flat:1.35,tall:.78,tail:1.5,drag:.6,lean:.5,sink:.3,foot:3,thread:false},
  // Pushed out from under the column, which keeps its own smoke above.
  'fire/flame-pillar':{at:0,way:0,gather:13,large:.85,reach:86,flat:1.35,tall:.98,tail:1.7,drag:.55,lean:0,sink:0,foot:0,thread:false,tinted:true,thin:.84},
  // Earth that the roots let go of, outwards.
  'nature/root-snare':{at:0,way:0,gather:9,large:1,reach:58,flat:1.25,tall:1.05,tail:1.1,drag:.5,lean:0,sink:0,foot:0,thread:false,floor:20,fade:1,thin:.84},
  // A statue that falls in: powder comes down to the floor and stays there.
  'status/petrified':{at:0,way:0,gather:8,large:.8,reach:54,flat:1.5,tall:.72,tail:1.6,drag:.6,lean:0,sink:.55,foot:2,thread:false,floor:7,fade:.6,thin:.88}
};
// `tail` is how far a wisp hangs back towards where it came out, `way` how much
// it leans to the right, where the current was heading, `wind` how far it goes round
// the middle of its group, `rise` how much further up it gets, `gather` how far
// apart, in cells, puffs still hang together, `large` how much larger the largest are.
export const airLooks={
  'lightning/charge-up':{gather:18,tail:.8,way:0,wind:1.5,rise:3,large:.7},
  'lightning/zap-hit':{gather:12,tail:1,way:.6,wind:.3,rise:3,large:.55},
  'lightning/chain-lightning':{gather:10,tail:1,way:.2,wind:.4,rise:4,large:.65}
};

// Hands createImpactSmoke the dust of an original that does not mark it the way
// the hammer does. Returns the particles that are still drawn as they were.
export function createFloorDust(createImpact,drawMasses,tools,look){
  const {min,exp}=Math,{SMOKE,BIG,ramp,mix}=tools,{at:middle,floor,fade=0,tinted=false,apart=0,thin=1}=look;
  const impact=createImpact((p,masses,light)=>drawMasses(p,masses.map(m=>({...m,a:m.a*thin})),light),tools,look);
  return (p,list,at=middle)=>{
    const mine=q=>q.k===SMOKE&&!(tinted&&!q.col);
    impact(p,list.filter(mine).map(q=>{
      const age=q.max-q.life,o=min(1,age/q.max);
      if(apart&&!(q.flag&BIG)){
        const e=q.seed*7.7-Math.floor(q.seed*7.7);
        return {...q,y:q.y*(1-apart*e*min(1,o*3)),size:q.size*(1-.4*o*(1-e))};
      }
      if(!floor)return q;
      // Where it set out, read back from its drag and its lift.
      const v=(q.vy+13.3)*exp(1.2*age),low=q.y+13.3*age-v*(1-exp(-1.2*age))/1.2>-floor;
      const col=mix(q.col,mix(q.col,ramp[min(ramp.length-1,Math.floor(o*ramp.length))],o),fade);
      return {...q,col,flag:low?BIG:0,vy:low?0:q.vy};
    }),at);
    return list.filter(q=>!mine(q));
  };
}

export function createAirHaze(drawMasses,{SMOKE,ramp,mix,scale,smooth,WHITE},{gather,tail,way,wind,rise,large}){
  const {min,max,exp,sin,cos,floor}=Math,part=x=>x-floor(x);
  return (p,list)=>{
    const puffs=[],masses=[];
    for(const q of list){
      if(q.k!==SMOKE||q.delay>0)continue;
      const age=q.max-q.life,k=q.life/q.max,o=1-k,e=part(q.seed*1.37),e2=part(q.seed*5.11),e3=part(q.seed*11.9);
      // How far it has come since it set out, read back from its drag and its lift.
      const dx=q.vx*(exp(1.6*age)-1)/1.6,v=(q.vy+13.3)*exp(1.2*age),dy=v*(1-exp(-1.2*age))/1.2-13.3*age;
      const own=q.size*(.65+min(1,o*2.5)*.45+o*.4);
      puffs.push({q,age,k,o,e,e2,e3,dx,dy,own,weight:own*own*min(1,age*8)*min(1,k*2.5)*(.2+e)});
    }
    for(const {q,age,k,o,e,e2,e3,dx,dy,own} of puffs){
      let mx=0,my=0,turn=0,sum=0;
      for(const n of puffs){
        const w=n.weight*exp(-(((n.q.x-q.x)**2+(n.q.y-q.y)**2)/gather**2));
        mx+=n.q.x*w;my+=n.q.y*w;turn+=(n.e3<.5?-1:1)*w;sum+=w;
      }
      const side=turn<0?-1:1,since=smooth(.04,.5,age);
      // The light ones close up to the heavy ones and go round them.
      const close=.5*since*(1-e),ax=sum?q.x-mx/sum:0,ay=sum?q.y-my/sum:0,turned=side*wind*since,c=cos(turned),s=sin(turned);
      const x=q.x-ax+(ax*c-ay*s)*(1-close)+way*since*(4+6*e),y=q.y-ay+(ax*s+ay*c)*(1-close)-rise*since*(.4+e);
      const c0=mix(q.col,ramp[min(ramp.length-1,floor(o*ramp.length))],o*.7),tones=[mix(c0,WHITE,.2),mix(c0,WHITE,.05),c0,c0,scale(c0,.78)];
      const r=own*(.55+large*e**1.3),come=min(1,age*12),thin=k**.7*(1-smooth(.7,1,o)),gone=smooth(.3+.25*e2,1,o);
      const body={spin:side,turn:e3*6+side*age*(.8+.5*e2),swirl:1.7,rough:.7+.4*o,tones};
      // What it draws after it: a thread that winds back to where it came out, never
      // below that, and lets go there first.
      const x0=q.x-dx,y0=q.y-dy,n=3,bend=own*(.5+.5*e2)*since;
      for(let i=n;i>0;i--){
        const u=i/n*tail*min(1,age*5),w=max(1.8,r*(.76-.38*i/n));
        masses.push({...body,x:x+(x0-x)*u+side*sin(u*4.2+age*1.2)*bend*(u<.95?1:.5),y:y+(y0-y)*u,rx:w,ry:w*1.25,tilt:side*cos(u*4.2+age*1.2)*.5,
          key:q.seed*3.3+i*7,a:.62*come*thin*(1-.4*i/n)*smooth(.02,.16,age),release:.04+.3*smooth(.1+.35*(1-i/n),.9,o),shade:.1+.7*i/n+.3*o});
      }
      masses.push({...body,x,y,rx:r*(1.1+.2*e2),ry:r*(1-.1*e2),tilt:(e2-.5)*.5,key:q.seed*3.3,a:.74*come*thin,release:.32*gone,shade:.35*o-.15*e});
    }
    drawMasses(p,masses,{veil:.6,bias:.6});
    return list.filter(q=>q.k!==SMOKE);
  };
}
