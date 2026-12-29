// The fifth bundle of the smoke family: smoke that keeps coming, all under review. As
// before the original runs untouched and no seed is treated on its own. A blast throws
// its smoke out once. Here there is always a new puff behind the last one, so what
// matters is the way each of them has come: every mass is drawn out along its own way,
// back to the place that gave it off, and what flows side by side closes up across the
// flow and not along it. That makes one stream out of a scatter of discs.
// The functions are also exported with a complete effect as text, so they only use their
// arguments.

// `groups` go from back to front, and a puff belongs to the first one that takes it.
// `col` 1 takes those with a colour of their own and 0 what a fire left, `big` the large
// ones, `up` how fast, in cells a second, they set out upwards, `size` the largest that
// is still a small one. Of a `plume`, `near` is how far apart, in cells, smoke still hangs
// together, `close` how much it closes up across its flow, `full` how much larger the
// largest are, `mild` how opaque all of it is, `tail` how many pieces hang behind one, how
// many seconds lie between them and how wide the last one is, `long` how far they are
// drawn out. `strands` is how many of them the stream is wound of, `wind` how many cells
// they swing to the side, how often in one `round` of so many seconds, and how many turns
// they make on the way. `roll` says which way it turns: 1 to the right, -1 to the left,
// 0 outwards on both sides. `glow` is how much of the fire is still in it and for how much
// of its life, `fade` how early it thins, `tear` how much it is torn at the end, `loose` how many
// cells some get ahead and others fall behind, `few` the share of them that is not drawn
// because the others carry the smoke, where there are many in one place, `drag` how
// many cells to the right and up it is carried on top of its own way. Of a `ribbon`, the
// puffs that one thing has dropped on its way are one band. `edge` is how far to the
// left, up and to the right of where the effect stands anything may get, and for smoke
// that hangs in the air how high over the floor it stays.
const plume={as:'plume',near:13,close:.7,full:1,mild:.62,tail:[2,.09,.4],long:1.25,strands:1,wind:[0,1,.15],round:1,roll:0,glow:[0,.3],fade:1,tear:.6,loose:0,few:0,drag:[0,0]};
export const steadyLooks={
  // Blown off the end of a cone of fire: long shreds that lie along the stream and only
  // then turn up. What comes off below stays thin.
  'fire/fire-breath':{edge:[8,68,142],groups:[{...plume,near:17,close:.6,full:1.35,mild:.43,tail:[3,.08,.5],long:1.55,strands:2,wind:[4,1,.3],round:1.5,glow:[.75,.45],fade:.9}]},
  // Fuel that rolls up and back over itself, thick and black, and a cough at the nozzle.
  'fire/flamethrower':{edge:[26,56,150],groups:[
    {...plume,big:0,mild:.66,near:4,tail:[4,.1,.4],long:1.5,roll:-1,wind:[2.5,0,.4],round:1.6,glow:[.4,.3]},
    {...plume,near:14,close:.6,full:1.6,mild:.5,tail:[3,.07,.6],long:1.2,wind:[2,1,.2],round:1.6,roll:-1,glow:[.9,.45],fade:.75,drag:[-15,3]}]},
  // Let go by a column that turns, so it goes on turning and opens as it climbs.
  'fire/fire-tornado':{edge:[58,132,58],groups:[{...plume,near:7,close:.35,full:.95,mild:.47,tail:[5,.075,.45],long:1.3,round:2,roll:1,glow:[.6,.4],fade:.85}]},
  // Out of the rift: dust over the floor, a few clouds that come up with it, threads off
  // the burning ring and the soot the beast falls into.
  'spawn/summon-rise':{edge:[86,90,86],groups:[
    {...plume,col:0,near:6,full:.5,mild:.5,tail:[4,.16,.35],long:1.5,wind:[1.6,2,.5],round:2,glow:[.4,.3]},
    {as:'floor',col:1,big:1,up:[-99,30],way:0,gather:11,large:1.05,reach:80,flat:1.2,tall:1.2,tail:1.4,drag:.5,lean:0,sink:0,foot:0,thread:false,mild:.95},
    {...plume,col:1,big:1,near:18,close:.8,full:1.35,mild:.56,tail:[5,.13,.6],long:1.2,wind:[5,1,.9],round:2.3,fade:.85,tear:.5},
    {...plume,col:1,near:16,close:.75,full:1.1,mild:.58,tail:[3,.14,.5],long:1.4,strands:3,wind:[6,1,.3],round:1.5,loose:4}]},
  // A rift that breathes: what it belches winds up over it, what it throws trails a ribbon.
  'spawn/spawn-portal':{edge:[102,118,102],groups:[
    {as:'ribbon',col:1,size:2.4,mild:.62,wide:1.1,wind:1.6},
    {...plume,near:20,close:.8,full:.9,mild:.5,tail:[3,.12,.5],long:1.3,strands:2,wind:[9,1,.7],round:1.6,fade:.85,loose:6,few:.4}]},
  // The smoke of something that burns upwards: it stays behind the front in long strands.
  'spawn/dissolve-burn':{edge:[46,98,46,3],groups:[
    {...plume,near:16,close:.9,full:.75,mild:.5,tail:[4,.27,.6],long:2.3,strands:3,wind:[9,0,.4],round:1.5,glow:[.3,.3],fade:.8,loose:9,few:.66}]},
  // A dead device: one thread that hooks as it climbs, and a darker one when its field goes out.
  'scifi/emp-blast':{edge:[74,80,74],groups:[
    {...plume,near:12,close:.8,full:.85,mild:.56,tail:[5,.15,.5],long:1.35,wind:[4,1,.8],round:1.7,fade:.9}]},
  // The soot over a column of fire. The dust at its foot has a colour and is not taken.
  'fire/flame-pillar':{edge:[90,230,90],groups:[
    {...plume,col:0,size:2.3,big:0,near:6,full:.6,mild:.55,tail:[4,.13,.35],long:1.5,wind:[1.2,2,.3],round:1.5,glow:[.5,.35]},
    {...plume,col:0,near:17,close:.75,full:1.5,mild:.5,tail:[3,.14,.6],long:1.25,strands:2,wind:[6,1,.6],round:1.6,glow:[.55,.35]}]}
};

export function createSteadySmoke(createImpact,drawMasses,{mix,scale,smooth,WHITE,ramp,ember},look){
  const {abs,min,max,exp,sin,cos,floor,hypot,atan2,PI}=Math,part=x=>x-floor(x),{groups,edge}=look;
  const floors=groups.map(o=>o.as==='floor'?createImpact((p,masses)=>{o.made=masses;},{SMOKE:1,BIG:1,mix,scale,smooth,WHITE},o):null);
  // The colour old smoke has, without the steps of the original's five colours.
  const cooled=o=>{const v=min(.999,max(0,o))*(ramp.length-1),i=floor(v);return mix(ramp[i],ramp[i+1],v-i);};
  const tonesOf=(col,o,[glow,till])=>{
    const c=col?mix(col,cooled(o),o):cooled(o*1.05),fire=glow*(1-smooth(till*.15,till,o));
    // What the fire still lights are the folds, and the side it came from.
    return [[mix(c,WHITE,.18),.1],[mix(c,WHITE,.07),.28],[c,.5],[scale(c,.8),.7],[scale(c,.62),.85]].map(([v,w])=>mix(v,ember,w*fire));
  };
  const takes=(o,q)=>(o.col===undefined||!!q.col===!!o.col)&&(o.big===undefined||!!q.big===!!o.big)&&(o.size===undefined||q.size<=o.size)&&
    (o.only===undefined||(q.col&0xffffff)===o.only)&&(o.up===undefined||q.up>=o.up[0]&&q.up<o.up[1]);
  // `puffs` have a place, an age, a life and a size, `back` for where they were some
  // seconds ago, and `mark`, a number of their own.
  return (p,puffs,now)=>{
    const sorted=groups.map(()=>[]),masses=[];
    for(const q of puffs){
      const n=groups.findIndex(o=>takes(o,q));
      if(n<0)continue;
      const o=q.age/q.life,e=part(q.mark*1.37),e2=part(q.mark*5.11),e3=part(q.mark*11.9);
      const own=q.size*(.65+min(1,o*2.5)*.45+o*(q.big?.5:.4)),step=min(.05,q.age),[bx,by]=step?q.back(step):[q.x,q.y];
      sorted[n].push({q,x:q.x,y:q.y,age:q.age,o,e,e2,e3,own,vx:step?(q.x-bx)/step:0,vy:step?(q.y-by)/step:-1,
        weight:own*own*(.15+e)*min(1,q.age*8)*min(1,(1-o)*2.5)});
    }
    const stream=(list,{near,close,full,mild,tail:[pieces,gap,foot],long,strands,wind:[swing,often,coil],round,roll,glow,fade,tear,loose,few,drag:[aside,lift]})=>{
      // The small ones first, so the large ones are not crumbled by them.
      list.sort((a,b)=>a.e-b.e);
      // Of the very first puffs none is left out, so it begins when the original does.
      const first=1-smooth(.2,.5,max(0,...list.map(m=>m.age)));
      for(const m of list){
        const drawn=few?max(first,smooth(few-.12,few+.12,m.e)):1;
        if(!drawn)continue;
        let mx=0,my=0,vx=0,vy=0,sum=0;
        for(const n of list){
          const w=n.weight*exp(-((n.x-m.x)**2+(n.y-m.y)**2)/(near*near))+1e-9;
          mx+=n.x*w;my+=n.y*w;vx+=n.vx*w;vy+=n.vy*w;sum+=w;
        }
        mx=mx/sum-m.x;my=my/sum-m.y;
        const fast=hypot(vx,vy)||1,ux=vx/fast,uy=vy/fast,nx=-uy,ny=ux;
        const {q,age,o,e,e2,e3,own}=m,since=smooth(.03,.4,age),late=smooth(.3,.95,o),light=1-e;
        // Across the flow it closes up, along it only a little.
        const across=(mx*nx+my*ny)*close*since*(.35+.65*light),along=(mx*ux+my*uy)*close*.35*since*light;
        // The stream swings as it is given off, the swing opens on the way, and its strands
        // go round each other.
        const phase=(now-age)/round*often+floor(e3*strands)/strands,ahead=along+loose*(e2-.5)*2*smooth(.05,.6,o);
        const swung=u=>swing*sin((phase+coil*u)*2*PI)*smooth(0,.65,u)*(.75+.5*e2);
        const sway=swung(o),swept=smooth(0,1,o),x=q.x+nx*(across+sway)+ux*ahead+aside*swept,y=q.y+ny*(across+sway)+uy*ahead-lift*swept;
        const out=sway*.5-(mx*nx+my*ny),side=roll||(out<0?-1:1),spin=side*(.6+.4*e2);
        const r=own*(.56+full*.72*e**1.8)*(1+.25*late),come=min(1,age*14);
        const a=mild*drawn*come*(.7+.3*e)*min(1,(1-o)*(1.5+1.1*e)/fade)**1.15,gone=tear*smooth(.3+.25*e2,1,o);
        const body={spin,turn:e3*PI*2+spin*age*(1.6+e2),key:part(q.mark*3.3)*40,swirl:1.55-.6*late,rough:.95+.55*o,tones:tonesOf(q.col,o,glow),release:gone};
        // Its way back, thinner and thinner, along the same swing. A piece never lies behind
        // the place where it began.
        let fx=x,fy=y;
        for(let i=1;i<=pieces;i++){
          const s=min(age,gap*i*(.6+.8*e)),was=1-s/(age||1),[bx,by]=q.back(s),u=1-i/(pieces+1),bend=smooth(0,1,was),side=across*bend+swung(o*was),far0=smooth(0,1,o*was);
          const tx=bx+nx*side+ux*ahead*bend+aside*far0,ty=by+ny*side+uy*ahead*bend-lift*far0;
          const far=hypot(fx-tx,fy-ty),w=max(1.1,r*(foot+(.95-foot)*u)*(1+.18*sin(i*2.3+q.mark)));
          masses.push({...body,x:(fx+tx)/2,y:(fy+ty)/2,rx:max(w,far*.62+w*.45),ry:w*(.95-.15*e2),tilt:far>.3?atan2(fy-ty,fx-tx):0,key:body.key+13*i,
            rough:1.35,a:a*(.4+.45*u),shade:.55-.35*u+.35*o,release:min(.86,gone+.07*i*(.2+o))});
          fx=tx;fy=ty;
        }
        const lie=atan2(uy,ux),stretched=1+(long-1)*(1-smooth(.15,.75,o)),flat=e2*.14;
        masses.push({...body,x,y,rx:r*stretched*(1.02+flat),ry:r*(1.02-flat)/stretched**.4,tilt:stretched>1.02?lie:late*side*.4,a,shade:.4*o-.3*e});
        // A large one carries smaller ones that roll over its edge.
        const bump=smooth(.45,.78,e)*(1-.6*late);
        if(bump>0&&own>2.4)masses.push({...body,x:x+nx*side*r*(.55+.3*e2)-ux*r*.2,y:y+ny*side*r*(.55+.3*e2)-abs(uy)*r*.15,rx:r*(.44+.14*e3)*(.7+.3*bump),ry:r*(.42+.12*e2)*(.7+.3*bump),
          key:body.key+7,turn:e2*6+spin*age*2,tilt:0,a:a*bump,shade:-.25+.3*o});
      }
    };
    // What one thing has dropped on its way. Of two that follow each other the later one is
    // the closest of those that are just a little younger.
    const band=(list,{mild,wide,wind})=>{
      list.sort((a,b)=>a.age-b.age);
      list.forEach((m,i)=>{
        let next=null,least=14;
        for(let j=i-1;j>=0&&m.age-list[j].age<.055;j--){
          const n=list[j],d=hypot(n.x-m.x,n.y-m.y)+abs(m.age-n.age-.033)*200;
          if(m.age-n.age>.012&&d<least){least=d;next=n;}
        }
        m.next=next;
        if(next)next.last=m;
      });
      for(const m of list){
        const {q,age,o,e,e2,e3,own,next,last}=m,to=next??m,from=last??m;
        const ux=to.x-from.x,uy=to.y-from.y,d=hypot(ux,uy)||1,nx=-uy/d,ny=ux/d,born=now-age;
        const sway=wind*(sin(born*17)+.5*sin(born*31+1))*smooth(.1,.8,o),r=max(1.05,own*wide*(.62+.3*sin(born*23+2)*o+.2*o));
        const x=m.x+nx*sway,y=m.y+ny*sway,gap=hypot(to.x-m.x,to.y-m.y),piece=.5+.5*sin(born*27+1.3),gone=smooth(.25+.35*piece,1,o);
        const a=mild*min(1,age*20)*min(1,(1-o)*1.9)**1.1,spin=sin(born*17)<0?-1:1,tones=tonesOf(q.col,o,[0,1]);
        const body={spin,turn:e3*6+spin*age*2,key:part(q.mark*3.3)*40,swirl:1.2,rough:.15+.5*o,tones:tones.map(c=>mix(c,tones[1],.45)),release:.6*gone};
        masses.push({...body,x:x+(to.x-m.x)*.5,y:y+(to.y-m.y)*.5,rx:max(r*1.35,gap*.95+r*.7),ry:max(1.25,r*(.9+.15*e)),tilt:d>.4?atan2(uy,ux):0,a,shade:.15+.3*o});
        if(e>.6&&o>.15)masses.push({...body,x:x+nx*spin*r*.8,y:y+ny*spin*r*.8,rx:r*(.7+.5*e2)*(.6+o),ry:r*(.6+.4*e2)*(.6+o),tilt:0,key:body.key+7,a:a*.8,shade:-.1+.3*o});
      }
    };
    const ground=(list,o,n)=>{
      if(!list.length)return;
      floors[n](p,list.map(({q})=>({k:1,delay:0,flag:1,max:q.life,life:q.life-q.age,x:q.x,y:min(0,q.y),vy:0,size:q.size,seed:q.seed,col:q.col})),0);
      // The first of them, one for each, are the thin sheet under the banks.
      masses.push(...o.made.map((m,i)=>({...m,a:m.a*o.mild*(i<list.length?.55:1)})));
    };
    sorted.forEach((list,n)=>{
      const o=groups[n];
      if(o.as==='ribbon')band(list,o);
      else if(o.as==='floor')ground(list,o,n);
      else stream(list,o);
    });
    // Held back softly before the edge of the frame.
    const [left,top,right,low]=edge,hold=over=>over>-10?over+10-10*(1-exp(-(over+10)/10)):0;
    drawMasses(p,masses.map(m=>{
      const w=max(m.rx,m.ry)*1.2;
      const y=m.y+hold(w-m.y-top);
      return {...m,x:m.x-hold(m.x+w-right)+hold(w-m.x-left),y:low?min(y,-low-hypot(m.ry*cos(m.tilt),m.rx*sin(m.tilt))):y};
    }),{veil:.6,bias:.6});
  };
}

// Smoke that the original keeps as particles. Returns those that are still drawn as they
// were.
export function createSteadyParticles(steady,{SMOKE,BIG},{groups}){
  const {exp}=Math,tinted=!groups.some(o=>o.col!==0);
  return (p,list,now)=>{
    const mine=q=>q.k===SMOKE&&!(tinted&&q.col);
    steady(p,list.filter(q=>mine(q)&&!(q.delay>0)).map(q=>{
      const age=q.max-q.life,big=q.flag&BIG?1:0,fall=big?-23/1.2:-16/1.2;
      // Where it was some seconds ago, read back from its drag and its lift.
      const back=s=>[q.x-q.vx*(exp(1.6*s)-1)/1.6,q.y-(q.vy-fall)*(exp(1.2*s)-1)/1.2-fall*s];
      return {x:q.x,y:q.y,age,life:q.max,size:q.size,col:q.col,big,seed:q.seed,mark:q.seed,back,up:-(q.vy-fall)*exp(1.2*age)-fall};
    }),now);
    return list.filter(q=>!mine(q));
  };
}
