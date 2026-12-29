// The dust and the smoke an impact leaves behind, one drawing for three
// effects: the thunderclap, the hammer smash and the boulder. As in shot-dirt.js
// the original simulation runs untouched and only the discs it draws become
// masses that roll, hang together and tear. No seed is treated on its own.
// The dust of the last two is confirmed, the haze of the first is under review.
// The function is also exported with its complete effect as text, so it only
// uses its arguments.

// What the three do not share. `at` is where the original hits the floor with
// its own size. `way` is how much more the dust goes on to the right, where the
// blow or the fall was heading. `gather` is how far apart, in cells, puffs still
// hang together, `large` how much larger the largest are, `reach` how far from
// `at` they may get before the frame ends. `flat` and `tall` are the shape of
// what runs over the floor, `tail` and `drag` the length and strength of the low
// dust behind it. `lean` tips what rises to the right, `sink` holds it back,
// `foot` is the number of masses that tie it to the floor. `thread` winds it up
// into one haze instead: smoke of a discharge, not dust thrown up by a blow.
export const impactLooks={
  'lightning/thunderclap':{at:0,way:0,gather:14,large:.8,reach:138,flat:1.45,tall:.85,tail:1.9,drag:.5,lean:0,sink:0,foot:0,thread:true},
  'melee/hammer-smash':{at:21.34541988316566,way:.6,gather:16,large:1.05,reach:97,flat:1.28,tall:.88,tail:1.3,drag:.62,lean:.2,sink:.18,foot:3,thread:false},
  'nature/boulder':{at:111.35305108921013,way:1,gather:14,large:1.05,reach:103,flat:1.25,tall:.95,tail:1.5,drag:.6,lean:.35,sink:.05,foot:3,thread:false}
};

// Returns the particles that are still drawn as they were.
export function createImpactSmoke(drawMasses,{SMOKE,BIG,mix,scale,smooth,WHITE},look){
  const {abs,min,max,exp,sin,cos,atan,hypot,sign,floor}=Math,part=x=>x-floor(x);
  const {way,gather,large,reach,flat,tall,tail,drag,lean,sink,foot,thread}=look;
  // Light to dark. The older it is, the closer they come to each other.
  const tonesOf=(c,soft)=>[[.2,1],[.06,1],[0,.92],[0,.74],[0,.56]].map(([w,s])=>mix(scale(mix(c,WHITE,w),s),scale(c,.88),soft));
  return (p,list,at=look.at)=>{
    const low=[],high=[],sheet=[],column=[],banks=[];
    for(const q of list){
      if(q.k!==SMOKE||q.delay>0)continue;
      const age=q.max-q.life,k=q.life/q.max,o=1-k,big=q.flag&BIG;
      const e=part(q.seed*1.37),e2=part(q.seed*5.11),e3=part(q.seed*11.9);
      const own=q.size*(.65+min(1,o*2.5)*.45+o*(big?.5:.4)),dx=q.x-at;
      // How fast it set out upwards, read back from its drag and its lift. The
      // originals give the dust on the floor at most 20 and the rest over 30.
      (big&&(q.vy+19.2)*exp(1.2*age)-19.2>-25?low:high).push({q,age,k,o,e,e2,e3,own,dx,
        out:sign(dx)||1,key:q.seed*3.3,weight:own*own*min(1,age*8)*min(1,k*2.5),tones:tonesOf(mix(q.col,WHITE,.1*o),.55*smooth(.4,.9,o))});
    }
    // The side that got the heavier ones grows and runs further, the other stays
    // small, so the two sides are not each other's mirror image.
    let right=0,both=0;
    for(const m of low){m.weight*=.08+m.e**3;both+=m.weight;right+=m.out*m.weight;}
    const lead=both?right/both:0;
    for(const {q,age,k,o,e,e2,e3,own,dx,out,key,tones} of low){
      // The few heavy ones draw the light ones around them, so the row breaks up
      // into banks with gaps in between.
      let mid=0,sum=0;
      for(const n of low)if(n.out===out){
        const w=n.weight*exp(-(((n.dx-dx)/gather)**2));
        mid+=w*n.dx;sum+=w;
      }
      const ahead=out*way,more=out*lead,near=1-smooth(35,75,abs(dx)),pull=sum?(mid/sum-dx)*.65*smooth(.05,.45,age)*(1-e):0;
      const size=(.42+large*e**1.7)*(1+.3*more),come=min(1,age*(14-8*e2)),thin=k**.6*(1-smooth(.68+.22*e2,1,o)),gone=smooth(.25+.3*e2,1,o);
      const rx=own*size*flat*(1+.3*e2+.2*ahead);
      const ry=min(rx*.8,own*size*tall*(1-.22*e)*(.72+.6*e3-.13*ahead)*(1+.2*smooth(0,.6,o)*e));
      // It slopes down to the side it runs to and rests on the floor. The large
      // ones lift a little of what the original rises.
      const tilt=out*(.3*e2-.08)*(1-o*.6),half=hypot(rx*sin(tilt),ry*cos(tilt)),lift=max(0,-q.y-own)*(.06+.34*e*e3)*smooth(.2,1,o);
      // What would leave the frame is held back, softly over the last 24 cells.
      const run=(dx+pull)*(1+(.22*ahead+.2*more)*near*smooth(0,.7,age)),over=max(0,abs(run)+rx*1.2-reach+24);
      const x=at+run-sign(run)*(over-24*(1-exp(-over/24)));
      const y=-half*.88-lift,body={x,y,rx,ry,tilt,spin:-out,turn:e3*6+out*age*(1.2+e2),key,swirl:1.6-.8*gone,rough:1.15+.4*o,
        a:.84*come*thin,release:.05+(.42+.2*e)*gone,tones,shade:.55-.5*e+.35*o};
      banks.push(body);
      // A large one carries a smaller one that rolls over its back, or it would
      // lie there as a plain loaf.
      const bump=smooth(.4,.7,e),u=1.3*e2-.55;
      if(bump>0)banks.push({...body,x:x+out*rx*u,y:y-ry*(.35+.3*e3)*cos(u*1.4),rx:rx*(.36+.14*e3)*(.7+.3*bump),ry:ry*(.52+.2*e2)*(.7+.3*bump),
        tilt:0,turn:e2*6+out*age*(1.8+e3),key:key+7,a:body.a*bump,shade:body.shade-.25});
      // A low tail behind it, back to where it came from.
      const long=own*(tail+.8*e2),h=own*(.3+.2*e3)*(1+.3*o);
      sheet.push({x:x-out*(rx*.5+long*.55),y:-h*.8,rx:long,ry:h,tilt:0,spin:-out,turn:e*6+out*age*.6,key:key+17,swirl:.9,rough:1.6,
        a:drag*come*thin*smooth(.04,.3,age),release:.08+.45*gone,tones,shade:.9-.3*e});
    }
    // What hangs in the air sways as one, more the higher it is.
    let mx=0,when=0,phase=0,all=0;
    for(const {q,age,e,weight:w} of high){mx+=q.x*w;when+=age*w;phase+=e*w;all+=w;}
    mx=all?mx/all:at;when/=all||1;phase*=12/(all||1);
    const wind=y=>(1.5-.13*y)*sin(-y*.1-when*2.4+phase);
    for(const {q,age,k,o,e,e2,e3,own,key,tones} of high){
      const side=e3<.5?-1:1,since=smooth(.1,.9,age),come=min(1,age*12);
      if(thread){
        const n=5,up=own*(.6+2.3*smooth(.35,1,e))*(.6+.6*since),pale=tones.map(c=>mix(c,tones[2],.5));
        const centre=u=>mx+(q.x-mx)*(1-.6*since*u)+wind(q.y-up*u);
        for(let i=0;i<n;i++){
          const u=(i+.4)/n,w=own*(.74-.32*u)*(.62+.45*e2)*(1+.3*o);
          column.push({x:centre(u),y:q.y-up*u,rx:w,ry:max(w*.95,up/n*1.25),tilt:atan((centre(u+.05)-centre(u-.05))/(.1*up)),
            spin:side,turn:e3*6+side*age*.8+u*1.5,key:key+u*2.6,swirl:1.6,rough:1.15+.45*o,
            a:(.52+.18*e)*come*k**.8*(1-.45*u),release:.1+.4*smooth(.25+.3*(1-u),1,o),tones:pale,shade:.2-.45*u+.35*o});
        }
        // Down to the floor, thinner. This lets go of it first.
        for(let i=0;i<2;i++){
          const u=(i+.8)/2,w=own*(.6+.4*part(e*7+i*.37)),tall=max(w*.9,-q.y*.27),y=min(q.y*(1-u),-tall*.95);
          sheet.push({x:mx+(q.x-mx)*(1-.45*u)+wind(y)+(part(e3*5+i*.61)-.5)*own*1.6*u,y,rx:w*(1+.5*u),ry:tall,tilt:(e2-.5)*.6,
            spin:side,turn:e*6+side*age,key:key+31+i*7,swirl:1.4,rough:1.5,
            a:(.46-.1*u)*smooth(0,.22,age)*k**.7*(1-smooth(.4+.25*(1-u),.9,o)),release:.14+.45*smooth(.15,.9,o),tones:pale,shade:.5});
        }
        continue;
      }
      const r=own*(.6+.75*e**1.5),thin=k**.6*(1-smooth(.68,1,o)),gone=smooth(.3+.25*e2,1,o);
      const x=q.x-way*q.y*lean*since+side*2*e2,y=q.y*(1-(sink+.2*e2)*since);
      column.push({x,y,rx:r*(1.05+.2*e2),ry:r*(1.03-.12*e2),tilt:way*.3*since*e3,spin:side,turn:e3*6+side*age*(1+e2),
        key,swirl:1.7-.9*smooth(.3,.8,o),rough:1.05+.5*o,a:.8*come*thin,release:.44*gone,tones,shade:.15+.5*o-.3*e});
      // Loose earth between it and the place that was hit, wide at the floor.
      for(let i=0;i<foot;i++){
        const u=(i+.35+.5*e2)/foot,w=own*(1.2-.4*u)*(.7+.5*part(e*7+i*.37));
        column.unshift({x:at+(x-at)*u**1.3+(part(e3*5+i*.61)-.5)*own*(3.2-2.6*u),y:min(y*u,-w*.8),rx:w*(1.45-.45*u),ry:w*(.85+.2*u),
          tilt:(part(e*3+i*.4)-.5)*.8,spin:side,turn:e*6-side*age*1.3,key:key+31+i*13,swirl:1.3,rough:1.35,
          a:.64*come*thin*smooth(.03,.2,age-.05*i),release:.05+.44*gone,tones,shade:.5-.35*u+.4*o});
      }
    }
    drawMasses(p,[...sheet,...column,...banks],{veil:.6,bias:.6});
    return list.filter(q=>q.k!==SMOKE);
  };
}
