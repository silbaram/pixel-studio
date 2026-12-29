// The second bundle of the smoke family: ground dust of seven effects that hit more
// than one place, or one place more than once. All are under review. As in the first
// bundle the original simulation runs untouched, no seed is treated on its own, and
// the masses are those of createImpactSmoke, which the hammer and the boulder share.
// What is new here is that every particle is handed to it with the place it really
// came from, so a place, a direction and an order that the original has stay.
// The function is also exported with a complete effect as text, so it only uses its
// arguments.

// The numbers that are not explained here stand in impact-smoke.js and, for `thin`,
// `fade` and `apart`, in role-smoke.js. `rise` is how fast, in cells a second, a
// particle must set out upwards to stand above the floor. `spots` are the places that
// were hit: the first and how far apart they are. Without them everything that set out
// within `own` cells of the middle belongs to one place, and the rest each to the
// place it set out from. `heap` is the place of what the original marks as large.
// `spread` is how much of the way it runs it keeps. `ring` is dust that runs around in
// a circle seen from the side, so half of it lies behind and half before the middle.
// `edge` is how far to the left and to the right of where the effect stands it may
// get. `single` and `shared` are the size of what stands alone and of what shares its
// place, `pale` makes it lighter, and `wane` lets it go earlier, for an original that
// is thin and already fades when it comes. `hollow` is how much less can be seen of it
// in the middle, where somebody stands. `grains` is dust that the original throws as the
// small kind of particle. Of the others only the smoke is taken, so what is a layer of
// its own stays as it is in the complete effect too.
const base={at:0,way:0,gather:14,large:.9,reach:999,flat:1.3,tall:.9,tail:1.5,drag:.55,lean:0,sink:.1,foot:2,thread:false,thin:.84,fade:.5};
export const spotLooks={
  // A rift that jolts three times, each time further out: every burst where it broke out.
  'nature/quake':{...base,own:12,shared:.85,large:1.15,apart:.5,foot:1,rise:24,edge:[140,140],thin:.78},
  // A spike and two beside it, right after each other: one place, dust to both sides.
  'nature/earth-spike':{...base,own:999,rise:18,edge:[132,132]},
  // Six thorns in a row, each larger: every one keeps its dust to itself.
  'nature/thorns':{...base,spots:[10,20.8],spread:.55,way:.4,gather:7,shared:.72,large:1.35,flat:1.1,tall:1.1,tail:1.2,drag:.5,rise:13,edge:[44,180],thin:.74},
  // The wind under a blade: a low wake along its way, heaped up where it ends.
  'melee/spear-sweep':{...base,own:0,heap:46,way:.6,rise:99,edge:[100,108]},
  // A column over the crater and two fronts that run out from it.
  'impacts/ground-slam':{...base,own:14,rise:21,apart:.25,edge:[140,140]},
  // Two rings around the feet, and a little that hangs over them.
  'impacts/heavy-landing':{...base,grains:true,ring:true,single:.6,spread:1.1,gather:10,large:1.2,flat:1.2,tall:1,tail:1.2,drag:.4,foot:1,rise:20,edge:[84,84],thin:.74,fade:0,pale:.12,wane:1.35,hollow:.6}
};

export function createSpotDust(createImpact,drawMasses,tools,look){
  const {abs,min,max,exp,sin,sign,round,floor}=Math,part=x=>x-floor(x),{SMOKE,DUST,BIG,ramp,mix,smooth,WHITE}=tools;
  const {own=0,spots,heap,rise,edge,spread=1,ring=false,grains=false,single=.8,shared=1,pale=0,wane=1,hollow=0,gather,fade=0,apart=0,thin=1}=look,step=1/120;
  let made;
  const impact=createImpact((p,masses)=>{made=masses;},tools,look);
  // Where a particle set out and how fast: its own steps, taken back one by one.
  const birth=(q,now)=>{
    let {x,y,vx,vy}=q;
    for(let n=round((q.max-q.life)/step),i=0;i<n;i++){
      x-=vx*step;y-=vy*step;
      if(q.k===SMOKE){
        vx=vx/(1-1.6*step)-sin((now-i*step)*1.3+q.seed)*8*step;
        vy=vy/(1-1.2*step)+(q.flag&BIG?23:16)*step;
      }else{vx/=1-4*step;vy=(vy+5*step)/(1-4*step);}
    }
    return {x,vx,vy};
  };
  return (p,list,now)=>{
    const mine=q=>q.k===(grains?DUST:SMOKE),puffs=[],places=new Map();
    for(const q of list){
      if(!mine(q)||q.delay>0)continue;
      const from=birth(q,now),high=-from.vy>rise,age=q.max-q.life,o=age/q.max,e=part(q.seed*1.37),out=sign(from.vx)||1;
      const at=spots?spots[0]+spots[1]*round((from.x-spots[0])/spots[1]):heap&&q.flag&BIG?heap:abs(from.x)>own&&!ring?from.x:0;
      const alone=ring?!high:!spots&&at!==0&&at!==heap;
      // It runs to the side it set out to, also before it has crossed the place.
      const x=at+(high?q.x-at:out*max(.5,out*(q.x-at)))*(high?1:spread);
      puffs.push({q,x,from,at,alone,high,age,o,e,out,weight:q.size**2*(.08+e**3)*min(1,age*8)*min(1,(1-o)*2.5)});
    }
    for(const m of puffs){
      const {q,from,at,alone,high,age,o,e,out}=m;
      let x=m.x,y=q.y;
      if(alone){
        // The few heavy ones draw the light ones around them.
        let mid=0,sum=0;
        for(const n of puffs)if(n.alone&&n.high===high&&(!ring||n.out===out)){
          const w=n.weight*exp(-(((n.x-x)/gather)**2));
          mid+=w*n.x;sum+=w;
        }
        if(sum)x+=(mid/sum-x)*.6*smooth(.05,.45,age)*(1-e);
      }
      if(high&&apart)y*=1-apart*part(q.seed*7.7)*min(1,o*3);
      const now=ramp[min(ramp.length-1,floor(o*ramp.length))],col=q.col?mix(mix(q.col,mix(q.col,now,o),fade),WHITE,pale):now;
      const key=alone?q:(high?'high ':'low ')+at,copy={...q,k:SMOKE,x,y:ring&&!high?0:y,col,size:q.size*(alone?single:shared),
        life:q.max*(q.life/q.max)**wane,flag:high?0:BIG,vy:high?q.vy:0};
      if(!places.has(key))places.set(key,{at,high,list:[],old:age,
        // Where on the floor its part of the ring lies, behind or before the middle.
        down:ring&&!high?max(-7,min(7,(from.vy+6)*(1-exp(-4*age))/4)):0});
      places.get(key).list.push(copy);
    }
    // What stands, then the thin dust on the floor, then the banks before it.
    const column=[],sheet=[],banks=[];
    for(const {at,high,list,down,old} of places.values()){
      impact(p,list,at);
      const own=made.map(m=>{
        // Held back softly before the edge of the frame.
        const s=sign(m.x),over=max(0,abs(m.x)+m.rx*1.2-edge[s<0?0:1]+16);
        return {...m,x:m.x-s*(over-16*(1-exp(-over/16))),y:m.y+down,a:m.a*thin*(1-hollow*smooth(.05,.3,old)*(1-smooth(4,26,abs(m.x))))};
      });
      if(high)column.push(...own);
      else{sheet.push(...own.slice(0,list.length));banks.push(...own.slice(list.length));}
    }
    drawMasses(p,[...column,...sheet,...banks],{veil:.6,bias:.6});
    return list.filter(q=>!mine(q));
  };
}

// What the lightning leaves on the scorched floor is not dust but the remains of the
// discharge, like those of the first bundle: thin, and wound up. They start on the
// floor, so their tails go back to it. The last wisps have no colour of their own.
export const scorchLook={gather:13,tail:1,way:0,wind:.9,rise:2,large:.6,thin:.84};
export function createScorchHaze(createHaze,drawMasses,tools,look){
  const {SMOKE,ramp,mix}=tools,haze=createHaze((p,masses,light)=>drawMasses(p,masses.map(m=>({...m,a:m.a*look.thin})),light),tools,look);
  return (p,list)=>haze(p,list.map(q=>q.k===SMOKE&&!q.col?{...q,col:mix(ramp[0],ramp[2],.5)}:q)).filter(q=>q.k!==SMOKE);
}
