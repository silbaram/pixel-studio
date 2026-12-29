// The fourth bundle of the smoke family: what a shot and a flight leave in the air,
// all under review. As before the original simulation runs untouched and no seed is
// treated on its own. The originals drop puffs of three kinds, and each kind is drawn
// as what it is: gas that a blast has thrown out becomes a cloud that rolls, what was
// left along a way becomes one band that winds, widens and tears, and what runs away
// over the floor is drawn by createImpactSmoke, like the dust of the bundles before.
// Nothing of the first two ever comes down to the floor: it hangs where it was left.
// The function is also exported with a complete effect as text, so it only uses its
// arguments.

// `parts` go from back to front. A puff belongs to the one with its `warm` and, where
// two have the same, its `r0`: these numbers are the original's. `mild` is how opaque a
// part is. Of a cloud, `near` is how far apart, in cells, puffs still hang together,
// `full` how much larger the largest of them are and `jet` how long, in seconds, they
// are still tied to the place they came from, which is `from` cells beside the one the
// effect gives. Of a band, `run` is its length, the time it took and the power of that,
// so a place on it can be told from when it was left, `turn` how many cells one winding
// is long, `wind` how far it goes to the side, `wide` how thick the band is and `hook`
// how far its first end bends round, and when that end was left. The puffs of a `loose` one keep more of their
// scatter. `edge` is how far to the left, up and to the right of where the effect
// stands anything may get, and how far above it what hangs in the air has to stay.
export const shotLooks={
  // A shove of gas that rolls over itself, and a thread that stays at the muzzle.
  'projectiles/muzzle-shotgun':{edge:[40,78,112,3],parts:[
    {warm:.6,as:'band',run:[24,.25,1],turn:15,wind:.4,wide:.8,mild:.62,hook:[2.2,.08]},
    {warm:1,as:'cloud',near:13,full:1.25,mild:.52,jet:.24}]},
  // One thread that hooks up and back over the gun.
  'projectiles/muzzle-pistol':{edge:[40,62,48,3],parts:[
    {warm:0,as:'cloud',from:[-9,-2],near:8,full:.6,mild:.55,jet:.3},
    {warm:.9,as:'cloud',near:8,full:1.1,mild:.6,jet:.12},
    {warm:.7,as:'band',run:[30,.3,1],turn:17,wind:.5,wide:.78,mild:.74,hook:[5,.02]}]},
  // The way it flew, left hanging, and the column where it hit.
  'projectiles/homing-missile':{edge:[156,117,84,0],parts:[
    {warm:.8,as:'band',run:[330,1.15,1.45],turn:34,wind:.9,wide:1.05,mild:.5},
    {warm:1,r0:2,as:'cloud',from:[-128,-14],near:9,full:.9,mild:.55,jet:.3},
    {warm:1,r0:3,as:'cloud',near:15,full:1,mild:.55,jet:.5},
    {warm:.3,as:'floor',way:0,gather:12,large:.6,reach:80,flat:1.2,tall:1.05,tail:1.3,drag:.5,lean:0,sink:0,foot:0,thread:false}]},
  // A thin thread straight up, and a plume that takes the colour of the star.
  'projectiles/flare':{edge:[72,222,72,-3],parts:[
    {warm:.9,as:'band',run:[150,.85,-3],turn:41,wind:.55,wide:1.1,mild:.48},
    {warm:.8,as:'cloud',near:8,full:.8,mild:.5,jet:0},
    {warm:1,r0:2.5,as:'cloud',near:11,full:.8,mild:.5,jet:.2},
    {warm:1,r0:2,as:'band',run:[70,3.1,1],turn:26,wind:1.6,wide:.85,mild:.42,loose:.8}]},
  // Shot after shot into the same haze.
  'projectiles/muzzle-smg':{edge:[52,62,52,3],parts:[
    {warm:0,as:'cloud',from:[-9,-2],near:9,full:.8,mild:.3,jet:.4},
    {warm:1,as:'cloud',near:10,full:.8,mild:.32,jet:.2}]}
};

export function createShotSmoke(createImpact,drawMasses,{mix,scale,smooth,WHITE},look){
  const {abs,min,max,exp,sin,cos,floor,hypot,atan2,sign,PI}=Math,part=x=>x-floor(x),{parts,edge}=look;
  const floors=parts.map(o=>o.as==='floor'?createImpact((p,masses)=>{o.made=masses;},{SMOKE:1,BIG:1,mix,scale,smooth,WHITE},o):null);
  // `puffs` is the smoke of the original and `shades` what it is about to draw of it:
  // the same ones, without those that wait. `SM` and `WR` are its colours, dark to
  // light, by themselves and by the light of the fire.
  return (p,puffs,shades,{SM,WR,t,at})=>{
    const live=puffs.filter(q=>!(q.delay>0)),groups=parts.map(()=>[]);
    live.forEach((q,i)=>{
      const {r,a,b,w}=shades[i],n=parts.findIndex(o=>o.warm===q.warm&&(o.r0===undefined||o.r0===q.r0));
      const k=q.age/q.life,e=part(q.seed*1.37),e2=part(q.seed*5.11),e3=part(q.seed*11.9);
      // A colour between two of the seven, and between the two sets of them.
      const tone=v=>{
        const u=max(0,min(5.999,v)),j=floor(u),m=u-j;
        return mix(mix(SM[j],SM[j+1],m),mix(WR[j],WR[j+1],m),min(.76,w));
      };
      const light=b*5.9+w*1.5,lit=min(1,w);
      if(n>=0)groups[n].push({q,x:q.x,y:q.y,age:q.age,k,r,a,e,e2,e3,tone,light,born:t-q.age,
        tones:[1.1,.9,.7,.5,.32].map(v=>tone(light*(v+(1-v)*.45*lit))),
        weight:r*r*(.15+e)*min(1,q.age*12)*min(1,(1-k)*2.5)});
    });
    const cloud=(list,{near,full,mild,jet,from=[0,0]},masses)=>{
      let cx=0,cy=0,all=0,span=0;
      for(const m of list){cx+=m.x*m.weight;cy+=m.y*m.weight;all+=m.weight;}
      cx/=all||1;cy/=all||1;
      for(const m of list)span+=((m.x-cx)**2+(m.y-cy)**2)*m.weight;
      span=6+Math.sqrt(span/(all||1));
      list.sort((a,b)=>a.e-b.e);
      for(const m of list){
        const {x:qx,y:qy,age,k,r:own,e,e2,e3,tones}=m;
        let mx=0,my=0,sum=0;
        for(const n of list){
          const w=n.weight*exp(-((n.x-qx)**2+(n.y-qy)**2)/(near*near));
          mx+=n.x*w;my+=n.y*w;sum+=w;
        }
        mx=sum?mx/sum:qx;my=sum?my/sum:qy;
        // One that flew off alone comes back to the cloud and thins out early, or it
        // would hang beside it as a ball.
        const alone=smooth(.35,.85,m.weight/(sum||1))*(list.length>1?1:0),since=smooth(.03,.35,age),late=smooth(.35,.95,k);
        const pull=.7*since*(1-.6*e),home=.45*alone*since;
        let x=qx+(mx-qx)*pull,y=qy+(my-qy)*pull;
        x+=(cx-x)*home;y+=(cy-y)*home;
        const size=(.58+full*.7*e**1.5)*(1+.3*late)*(1-.25*alone),r=own*size;
        // What is above rolls up and back, what is below the other way round.
        const rise=max(-1,min(1,(y-cy)/span*1.6)),side=rise<0?-1:1,spin=side*(.45+.55*abs(rise));
        const come=min(1,age*30),a=mild*come*min(1,(1-k)*(1.25+.5*e))**.95*(1-.4*alone*since),gone=smooth(.25+.25*e2-.1*alone,.97,k);
        const under=max(-1,min(1,((y-cy)*.85+(x-cx)*.4)/span));
        const body={spin,turn:e3*PI*2+spin*age*(1+.8*e2),key:m.q.seed*3.3,swirl:1.3-.6*late,rough:1+.5*k,tones,release:.05*alone+.62*gone};
        // Still tied to where it came from: gas behind it, thinner and thinner.
        const tied=jet?exp(-age/jet)*come:0,fx=at[0]+from[0],fy=at[1]+from[1],long=hypot(x-fx,y-fy),tilt=atan2(y-fy,x-fx);
        if(tied>.08&&long>r*.6)for(let i=2;i>0;i--){
          const u=1-.3*i,w=long*.3,h=r*(.86-.22*i);
          masses.push({...body,x:fx+(x-fx)*u,y:fy+(y-fy)*u,rx:max(w,h),ry:h,tilt,key:body.key+13*i,a:a*tied*(.8-.2*i),shade:.4+.2*i,rough:1.4,release:min(.85,body.release+.1*i)});
        }
        masses.push({...body,x,y,rx:r*(1.08+.22*e2),ry:r*(1-.12*e2),tilt:(e3-.6)*.7,a,shade:.7*under+.4*k-.25*e});
        // A large one carries a smaller one on its edge. Its own underside stays light, or
        // it would look out of the lit side like an eye.
        const bump=.8*smooth(.5,.8,e)*(1-late*.5),out=x<cx?-1:1;
        if(bump>0&&own>3)masses.push({...body,x:x+out*r*(.35+.55*e2),y:y-r*(.85-.45*e2),rx:r*(.5+.16*e3)*(.7+.3*bump),ry:r*(.42+.12*e2)*(.7+.3*bump),
          key:body.key+7,turn:e2*6+spin*age*2,a:a*bump,shade:.6*under-.2,tilt:0,tones:tones.map((c,i)=>i<2?c:mix(c,tones[1],.6))});
      }
    };
    const band=(list,{run:[long,time,power],turn,wind,wide,mild,hook:[hook,first]=[0,0],loose=.35},masses)=>{
      const n=list.length;
      if(!n)return;
      list.sort((a,b)=>a.born-b.born);
      const place=born=>{const u=max(0,min(1,born/time));return long*(power>0?u**power:1-(1-u)**-power);};
      // The way as the puffs lie now, without their scatter, and what all around has in
      // common: how much there is left, and how wide it has become.
      const way=list.map((m,i)=>{
        let x=0,y=0,k=0,a=0,r=0,sum=0;
        for(let j=max(0,i-16);j<min(n,i+17);j++){
          const o=list[j],w=exp(-((o.x-m.x)**2+(o.y-m.y)**2)/(2*(2.5+m.r)**2))*(1-o.k)*min(1,o.age*20+.05);
          x+=o.x*w;y+=o.y*w;k+=o.k*w;a+=o.a*w;r+=o.r*w;sum+=w;
        }
        return {x:x/sum,y:y/sum,k:k/sum,a:a/sum,r:r/sum,sum,s:place(m.born)};
      });
      // Where the band goes from there. It winds slowly to both sides, more the longer it
      // hangs, and the end that was left first can bend round, up and back.
      const line=list.map((m,i)=>{
        const c=way[i],before=way[max(0,i-4)],after=way[min(n-1,i+4)],old=smooth(.05,1.1,m.age),phase=c.s*2*PI/turn;
        const ux=after.x-before.x,uy=after.y-before.y,d=hypot(ux,uy)||1,swing=sin(phase-m.age*.9)+.55*sin(phase*.43+1.7+m.age*.5);
        const off=wind*swing*(.1+2.9*old),bend=hook?3.4*(1-smooth(0,.75,(m.born-first)/time)):0,round=hook*smooth(.06,.8,m.age);
        return {phase,side:swing/hypot(swing,.35),x:c.x+(m.x-c.x)*loose-uy/d*off+round*(cos(bend)-1),y:c.y+(m.y-c.y)*loose+ux/d*off-round*sin(bend)};
      });
      list.forEach((m,i)=>{
        const {q,age,e,e2,e3,tones}=m,c=way[i],{x,y,phase,side}=line[i],r=max(1.25,m.r*wide);
        const before=line[max(0,i-(n>40?3:1))],after=line[min(n-1,i+(n>40?3:1))],ux=after.x-before.x,uy=after.y-before.y,d=hypot(ux,uy);
        const tilt=d>.01?atan2(uy,ux):0,nx=d>.01?-uy/d:0,ny=d>.01?ux/d:0;
        // Whole pieces let go together, not one puff after the other.
        const piece=.5+.5*sin(phase*.61+2.1)*sin(phase*.23+.6),gone=smooth(.2+.4*piece,.95+.05*piece,c.k);
        const last=min(1,(1-m.k)*5)*(1-.7*gone*smooth(.55,.9,c.k)),a=mild*min(1,age*30)*last*(1-c.k)**.62;
        // A thread two cells thick has no lit and no dark side, or it would be striped.
        const thin=1-smooth(1.6,3.2,r);
        const body={key:q.seed*3.3,tones:thin?tones.map(c=>mix(c,tones[1],thin)):tones,spin:side,turn:e3*PI*2+side*age*1.4,swirl:1.5-.6*c.k,rough:1+.5*c.k,release:.55*gone};
        // The band itself, drawn out along the way as far as the next puff.
        const gap=max(hypot(x-line[max(0,i-1)].x,y-line[max(0,i-1)].y),hypot(x-line[min(n-1,i+1)].x,y-line[min(n-1,i+1)].y));
        masses.push({...body,x,y,rx:max(r*(1.35+.5*e2),min(gap*.9,r*2.2)),ry:r*(.72+.2*e),tilt,a,shade:.15+.3*c.k});
        // Some of them have rolled out to the side it leans to.
        const big=smooth(.5,.9,e)*smooth(.12,.7,age);
        if(big>0){
          const w=r*(.7+.45*big*e2);
          masses.push({...body,x:x+nx*side*r*.55*big,y:y+ny*side*r*.55*big,rx:w*1.1,ry:w*.95,tilt:0,key:body.key+7,a:a*big,shade:-.2+.3*c.k+.5*side*ny});
        }
      });
    };
    const ground=(list,o,n,masses)=>{
      if(!list.length)return;
      floors[n](p,list.map(({q,k,r,tone,light})=>{
        const o=k,grown=.65+min(1,o*2.5)*.45+o*.5;
        return {k:1,delay:0,flag:1,max:q.life,life:q.life-q.age,x:q.x,y:min(0,q.y),vy:0,size:r/grown,seed:q.seed,col:tone(light*.72)};
      }),0);
      masses.push(...o.made.map(m=>({...m,a:m.a*(o.mild??.85),lies:true})));
    };
    const masses=[];
    groups.forEach((list,n)=>{
      const o=parts[n];
      if(o.as==='band')band(list,o,masses);
      else if(o.as==='cloud')cloud(list,o,masses);
      else ground(list,o,n,masses);
    });
    // Held back softly before the edge of the frame.
    const [left,top,right,above]=edge,hold=(over,soft=10)=>(over+=soft)>0?over-soft*(1-exp(-over/soft)):0;
    drawMasses(p,masses.map(m=>{
      const w=max(m.rx,m.ry)*1.2,half=1.15*hypot(m.rx*sin(m.tilt),m.ry*cos(m.tilt));
      return {...m,x:m.x-hold(m.x+w-right)+hold(w-m.x-left),y:m.y+hold(w-m.y-top)-(m.lies?0:hold(m.y+half+above,5))};
    }),{veil:.6,bias:.6});
  };
}
