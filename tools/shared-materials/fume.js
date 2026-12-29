// Smoke that hangs in the air: what an explosion, a shot, a flight, a flame and a rift leave above the floor. The confirmed drawings of the grenade, the drum, the flare, the jetpack and seven
// more each carried the same sums as text of their own, and three others the brush alone.
// As with the other files here the sum is written once. An effect keeps where every puff of its original is, how old and how large it is, its colours and its light, and gives them from
// outside; recompose-layers.mjs puts the piece back into the complete effects and compares every cell. The brush is that of the dust on the floor: `lumps` in dust.js.
//
//   knot       what a blast throws out in one place: it hangs together, climbs, cools    grenade, drum, big explosion, large cloud
//              from the glow in its folds to soot, and trails what it draws after it
//   updraft    one body that is drawn up, narrow, and winds on its way                   big explosion, large cloud
//   cloud      gas shoved out of a mouth: tied to it at first, rolls over itself, and    shotgun, pistol, homing missile, flare
//              what flew off alone comes back to it
//   band       what was left along a way: one line that winds, widens and lets go in     those four
//              whole pieces, with an end that can bend round and back
//   stream     smoke that keeps coming: every mass is drawn out along the way it came,   rift, jetpack, shadow flames
//              and strands of it go round each other
//   among      the middle of what lies around one                                        all of them, the cannon and the ground explosion
//   cooled     a colour between the steps of old smoke, and toned: its five tones,       those with a fire in them
//              with the fire that is still in its folds
//   held       how something stops softly before the edge of a picture                   all eleven
//
// The grain smoke of the assembly kit adds its puffs up and thins at the rim, its curled smoke opens from the middle, and the rolling dust lies on a floor. None of the three can be set to
// hang together in the air, to be one line, or to come out of a place without an end.
//
// What makes a smoke that of one effect stays there: the four drawings of the ground explosion over each other, the lobes that hide the floor round the smoke bomb, the shot of the cannon, the
// ribbons behind what the rift throws, the way the smoke of the meteor falls, and the three that are one drawing each: the void that curls, the gas in sheets and the trail of the rocket.
import {dice,keep} from '../remake-1/relief-forge.js';
import {lumps,swollen} from './dust.js';
import {sheet} from './lights.js';

const {sin,cos,sqrt,floor,ceil,min,max,abs,hypot,atan2,exp,PI}=Math,TAU=PI*2,part=x=>x-floor(x);
// as the effects have it: the step from 0 at `a` to 1 at `b`
const smooth=(a,b,x)=>{const t=min(1,max(0,(x-a)/(b-a)));return t*t*(3-2*t);};

// ---- colours, as numbers, mixed and dimmed as the effects do it
const three=(r,g,b)=>255<<24|(b&255)<<16|(g&255)<<8|r&255;
export const tint=(a,b,t)=>{t=t<0?0:t>1?1:t;const s=i=>{const v=a>>>i&255;return v+((b>>>i&255)-v)*t;};return three(s(0),s(8),s(16));};
const dim=(c,k)=>three(...[0,8,16].map(i=>min(255,(c>>>i&255)*k)));
/** The colour of smoke that has used up `o` of its life, from 0 to 1, between the steps of `ramp`. */
export const cooled=(ramp,o)=>{const v=min(.999,max(0,o))*(ramp.length-1),i=floor(v);return tint(ramp[i],ramp[i+1],v-i);};
/** The five tones of a lump, from light to dark, made of one colour. `fire` is how much of `ember` is still in it: the folds glow, and by `folds` the lit side does so least. */
export const toned=(c,{white=-1,pale:[high,lit]=[.17,.07],ember=0,fire=0,folds=[.12,.3,.5,.68,.8]}={})=>[tint(c,white,high),tint(c,white,lit),c,dim(c,.8),dim(c,.62)].map((v,i)=>tint(v,ember,folds[i]*fire));

// ---- where it goes. A puff is {x,y,age,o,k,e,e2,e3,own,weight,key,tones}: its place, how many seconds old it is, how much of its life is gone and is left, its three dice, its radius, how much it
// counts for the others, and its number. What comes back are lumps for the brush, back to front.
/** The middle of what lies around (x,y) and how much that is: near ones count, by `soft` cells squared, and `flat` is how much less a step up or down is than one aside. */
export const among=(list,x,y,soft,flat=1)=>{
  let mx=0,my=0,sum=0;for(const n of list){const w=n.weight*exp(-((n.x-x)**2+((n.y-y)*flat)**2)/soft);mx+=n.x*w;my+=n.y*w;sum+=w;}
  return sum?[mx/sum,my/sum,sum]:[x,y,0];
};
/** How far something that is `over` cells past a line is taken back, so that it stops softly within `soft` cells of it. */
export const held=(over,soft)=>over>0?over-soft*(1-exp(-over/soft)):0;
const rest=(y,ry,low)=>min(y,low-ry*.95);
/**
 * What a blast throws out in one place. `near` is how far apart puffs still hang together, `full` how much larger the largest of them are, `mild` how dense all of it is and `low` where the floor
 * is that nothing hangs through; `round` are the ones it can be drawn to, where only some of a cloud are asked for. A puff has more to say: `soot` is 1 for what is black from the start and lies behind the rest, `mass` how dense it is by itself, `trails` whether anything hangs below it.
 */
export const knot=(list,{near,full,mild,low=2,round=list})=>{
  const out=[];
  // the large ones come last, or the many small ones would crumble them
  list.sort((a,b)=>b.soot-a.soot||a.e-b.e);
  for(const {x:x0,y:y0,age,k,o,e,e2,e3,own,key,tones,mass=1,trails=true} of list){
    const [mx,my]=among(round,x0,y0,near*near,.8),late=smooth(.2,.9,o),aside=x0-mx+(e3-.5),side=aside/hypot(aside,3);
    // the light ones close up to the heavy ones, so a few torn banks are left at the end instead of a scatter of puffs
    const pull=.75*smooth(.08,.5,o)*(1-.7*e),r=own*((.6+full*.75*e**1.5)*(1+.35*late)),come=min(1,o*12),fade=min(1,k*(1.8+1.2*e))**1.25,gone=smooth(.3+.2*e2,1,o);
    const x=x0+(mx-x0)*pull+side*3*e2*smooth(.08,.6,o),y=y0+(my-y0)*pull-late*5*e3,a=mild*come*fade*mass,spin=-side;
    const body={spin,turn:e3*PI*2+spin*o*(1.8+e2),key,swirl:1.6-.8*late,rough:1+.3*late,tones,release:.8*gone};
    // below it hangs what it draws after it, thinner and thinner, back towards its group
    const tail=smooth(.05,.3,age)*(1-smooth(.5,.95,o));
    if(tail>0&&own>2.6&&trails)for(let i=2;i>0;i--){
      const w=r*(.92-.24*i+.15*e3),h=r*(1-.2*i+.2*e2);
      out.push({...body,x:x+(mx-x)*.3*i+side*r*(.12*i-.2*e3),y:rest(y+r*(.15+.6*i),h,low),rx:w,ry:h,key:key+13*i,rough:1.5,a:a*tail*(.72-.24*i),shade:.4+.3*i,release:min(.85,body.release+.08+.14*i)});
    }
    out.push({...body,x,y:rest(y,r,low),rx:r*(1.04+.16*e2),ry:r*(1.02-.12*e2),tilt:late*side*(.2+.6*e2),a,shade:.35*o-.3*e});
    // a large one carries a smaller one that rolls over its upper edge
    const bump=smooth(.45,.75,e)*(1-late*.6);
    if(bump>0&&own>4)out.push({...body,x:x+side*r*(.15+.6*e2),y:y-r*(.75-.35*e2),rx:r*(.42+.14*e3)*(.7+.3*bump),ry:r*(.4+.12*e2)*(.7+.3*bump),key:key+7,turn:e2*6+spin*age*2,a:a*bump,shade:-.25});
  }
  return out;
};
/** One that is drawn up: narrow, with a longer one hanging behind it, so that those of a column close up to one body that winds. `up` is how much of it goes that way, `now` the time in seconds. */
export const updraft=({x,y,age,k,o,e,e2,e3,own,up=1,key,tones},{now,mild,low=2})=>{
  const side=e3<.5?-1:1,r=own*(.64+.55*e**1.4),come=min(1,o*12),gone=smooth(.45+.25*e2,1,o),sway=(1.2+.02*-y)*sin(-y*.09-now*2.2);
  const body={x:x+sway+side*r*.25,spin:side,turn:e3*6+side*age*1.6,key,tones,swirl:1.6,rough:1.1+.4*o,release:.6*gone};
  return [{...body,y:rest(y+r*1.3,r*1.35,low),rx:r*.85,ry:r*1.35,key:key+13,a:.6*up*come*k**.7,shade:.6,tilt:side*.15},{...body,y:rest(y,r,low),rx:r*(1+.15*e2),ry:r*(1.05-.1*e2),a:mild*up*come*k**.55,shade:.3*o-.3*e,tilt:0}];
};
/**
 * Gas that was shoved out of the place `from`. `jet` is how long, in seconds, it is still tied to it. Of a puff `a` is not asked for: it thins by its own life `k`, which here is what is gone of it.
 */
export const cloud=(list,{near,full,mild,jet,from:[fx,fy]})=>{
  const out=[];let cx=0,cy=0,all=0,wide=0;
  for(const m of list){cx+=m.x*m.weight;cy+=m.y*m.weight;all+=m.weight;}cx/=all||1;cy/=all||1;
  for(const m of list)wide+=((m.x-cx)**2+(m.y-cy)**2)*m.weight;wide=6+sqrt(wide/(all||1));
  list.sort((a,b)=>a.e-b.e);
  for(const {x:x0,y:y0,age,k,r:own,e,e2,e3,weight,key,tones} of list){
    const [mx,my,sum]=among(list,x0,y0,near*near);
    // one that flew off alone comes back to the cloud and thins out early, or it would hang beside it as a ball
    const alone=smooth(.35,.85,weight/(sum||1))*(list.length>1?1:0),since=smooth(.03,.35,age),late=smooth(.35,.95,k),pull=.7*since*(1-.6*e),home=.45*alone*since;
    let x=x0+(mx-x0)*pull,y=y0+(my-y0)*pull;x+=(cx-x)*home;y+=(cy-y)*home;
    // what is above rolls up and back, what is below the other way round
    const r=own*((.58+full*.7*e**1.5)*(1+.3*late)*(1-.25*alone)),rise=max(-1,min(1,(y-cy)/wide*1.6)),spin=(rise<0?-1:1)*(.45+.55*abs(rise));
    const come=min(1,age*30),a=mild*come*min(1,(1-k)*(1.25+.5*e))**.95*(1-.4*alone*since),gone=smooth(.25+.25*e2-.1*alone,.97,k),under=max(-1,min(1,((y-cy)*.85+(x-cx)*.4)/wide));
    const body={spin,turn:e3*PI*2+spin*age*(1+.8*e2),key,swirl:1.3-.6*late,rough:1+.5*k,tones,release:.05*alone+.62*gone};
    // still tied to where it came from: gas behind it, thinner and thinner
    const tied=jet?exp(-age/jet)*come:0,long=hypot(x-fx,y-fy),tilt=atan2(y-fy,x-fx);
    if(tied>.08&&long>r*.6)for(let i=2;i>0;i--){
      const u=1-.3*i,w=long*.3,h=r*(.86-.22*i);
      out.push({...body,x:fx+(x-fx)*u,y:fy+(y-fy)*u,rx:max(w,h),ry:h,tilt,key:key+13*i,a:a*tied*(.8-.2*i),shade:.4+.2*i,rough:1.4,release:min(.85,body.release+.1*i)});
    }
    out.push({...body,x,y,rx:r*(1.08+.22*e2),ry:r*(1-.12*e2),tilt:(e3-.6)*.7,a,shade:.7*under+.4*k-.25*e});
    // a large one carries a smaller one on its edge. Its own underside stays light, or it would look out of the lit side like an eye
    const bump=.8*smooth(.5,.8,e)*(1-late*.5),side=x<cx?-1:1;
    if(bump>0&&own>3)out.push({...body,x:x+side*r*(.35+.55*e2),y:y-r*(.85-.45*e2),rx:r*(.5+.16*e3)*(.7+.3*bump),ry:r*(.42+.12*e2)*(.7+.3*bump),key:key+7,turn:e2*6+spin*age*2,a:a*bump,shade:.6*under-.2,tilt:0,tones:tones.map((c,i)=>i<2?c:tint(c,tones[1],.6))});
  }
  return out;
};
/**
 * What was left along a way, one line. A puff has `born`, the second it was left in, and `r`, its radius. `run` is the length of the way, the time it took and the power of that, so that a place on it is
 * told by that second; `turn` how many cells one winding is long, `wind` how far it goes to the side, `wide` how thick the line is, `hook` how far its first end bends round, and when that end was left.
 * `loose` is how much the puffs keep of their scatter.
 */
export const band=(list,{run:[long,time,power],turn,wind,wide,mild,hook:[hook,first]=[0,0],loose=.35})=>{
  const n=list.length,out=[];if(!n)return out;
  list.sort((a,b)=>a.born-b.born);
  const place=born=>{const u=max(0,min(1,born/time));return long*(power>0?u**power:1-(1-u)**-power);};
  // the way as the puffs lie now, without their scatter, and what all around has in common: how much of it is gone
  const way=list.map((m,i)=>{
    let x=0,y=0,k=0,sum=0;for(let j=max(0,i-16);j<min(n,i+17);j++){const o=list[j],w=exp(-((o.x-m.x)**2+(o.y-m.y)**2)/(2*(2.5+m.r)**2))*(1-o.k)*min(1,o.age*20+.05);x+=o.x*w;y+=o.y*w;k+=o.k*w;sum+=w;}
    return {x:x/sum,y:y/sum,k:k/sum,s:place(m.born)};
  });
  // where the line goes from there: it winds slowly to both sides, more the longer it hangs, and the end that was left first can bend round, up and back
  const line=list.map((m,i)=>{
    const c=way[i],before=way[max(0,i-4)],after=way[min(n-1,i+4)],old=smooth(.05,1.1,m.age),phase=c.s*2*PI/turn,ux=after.x-before.x,uy=after.y-before.y,d=hypot(ux,uy)||1,swing=sin(phase-m.age*.9)+.55*sin(phase*.43+1.7+m.age*.5);
    const off=wind*swing*(.1+2.9*old),bend=hook?3.4*(1-smooth(0,.75,(m.born-first)/time)):0,round=hook*smooth(.06,.8,m.age);
    return {phase,side:swing/hypot(swing,.35),x:c.x+(m.x-c.x)*loose-uy/d*off+round*(cos(bend)-1),y:c.y+(m.y-c.y)*loose+ux/d*off-round*sin(bend)};
  });
  const step=n>40?3:1;
  list.forEach(({k,age,e,e2,e3,r:own,key,tones},i)=>{
    const c=way[i],{x,y,phase,side}=line[i],r=max(1.25,own*wide),before=line[max(0,i-step)],after=line[min(n-1,i+step)],ux=after.x-before.x,uy=after.y-before.y,d=hypot(ux,uy);
    const tilt=d>.01?atan2(uy,ux):0,nx=d>.01?-uy/d:0,ny=d>.01?ux/d:0;
    // whole pieces let go together, not one puff after the other
    const piece=.5+.5*sin(phase*.61+2.1)*sin(phase*.23+.6),gone=smooth(.2+.4*piece,.95+.05*piece,c.k),last=min(1,(1-k)*5)*(1-.7*gone*smooth(.55,.9,c.k)),a=mild*min(1,age*30)*last*(1-c.k)**.62;
    // a thread two cells thick has no lit and no dark side, or it would be striped
    const thin=1-smooth(1.6,3.2,r),body={key,tones:thin?tones.map(c=>tint(c,tones[1],thin)):tones,spin:side,turn:e3*PI*2+side*age*1.4,swirl:1.5-.6*c.k,rough:1+.5*c.k,release:.55*gone};
    // the line itself, drawn out along the way as far as the next puff
    const gap=max(hypot(x-line[max(0,i-1)].x,y-line[max(0,i-1)].y),hypot(x-line[min(n-1,i+1)].x,y-line[min(n-1,i+1)].y));
    out.push({...body,x,y,rx:max(r*(1.35+.5*e2),min(gap*.9,r*2.2)),ry:r*(.72+.2*e),tilt,a,shade:.15+.3*c.k});
    // some of them have rolled out to the side it leans to
    const big=smooth(.5,.9,e)*smooth(.12,.7,age),w=r*(.7+.45*big*e2);
    if(big>0)out.push({...body,x:x+nx*side*r*.55*big,y:y+ny*side*r*.55*big,rx:w*1.1,ry:w*.95,tilt:0,key:key+7,a:a*big,shade:-.2+.3*c.k+.5*side*ny});
  });
  return out;
};
/**
 * Smoke that keeps coming. A puff also has its speed (vx,vy), `mark`, a number of its own, and back(s): where it was s seconds ago. `near` is how far apart it still hangs together, `close` how much it closes up
 * across its flow, `full` how much larger the largest are, `tail` how many pieces hang behind one, how many seconds lie between them and how wide the last is, `long` how far they are drawn out.
 * `strands` is how many of them it is wound of, `wind` how many cells they swing to the side, how often in one `round` of so many seconds, and how many turns they make on the way; `roll` the side it
 * turns to, 0 for both. `fade` is how early it thins, `tear` how much it is torn at the end, `loose` how far some get ahead, `few` the share that is not drawn, `drag` how far aside and up all of it is carried.
 */
export const stream=(list,{near,close,full,mild,tail:[pieces,gap,foot],long,strands,wind:[swing,often,coil],round,roll,fade,tear,loose,few,drag:[aside,lift]},now)=>{
  const out=[];list.sort((a,b)=>a.e-b.e);
  // of the very first puffs none is left out, so it begins when the original does
  const first=1-smooth(.2,.5,max(0,...list.map(m=>m.age)));
  for(const m of list){
    const drawn=few?max(first,smooth(few-.12,few+.12,m.e)):1;if(!drawn)continue;
    let mx=0,my=0,vx=0,vy=0,sum=0;for(const n of list){const w=n.weight*exp(-((n.x-m.x)**2+(n.y-m.y)**2)/(near*near))+1e-9;mx+=n.x*w;my+=n.y*w;vx+=n.vx*w;vy+=n.vy*w;sum+=w;}
    mx=mx/sum-m.x;my=my/sum-m.y;
    const fast=hypot(vx,vy)||1,ux=vx/fast,uy=vy/fast,nx=-uy,ny=ux,{age,o,e,e2,e3,own,mark}=m,since=smooth(.03,.4,age),late=smooth(.3,.95,o),light=1-e;
    // across the flow it closes up, along it only a little
    const across=(mx*nx+my*ny)*close*since*(.35+.65*light),along=(mx*ux+my*uy)*close*.35*since*light;
    // the stream swings as it is given off, the swing opens on the way, and its strands go round each other
    const phase=(now-age)/round*often+floor(e3*strands)/strands,ahead=along+loose*(e2-.5)*2*smooth(.05,.6,o),swung=u=>swing*sin((phase+coil*u)*2*PI)*smooth(0,.65,u)*(.75+.5*e2);
    const sway=swung(o),swept=smooth(0,1,o),x=m.x+nx*(across+sway)+ux*ahead+aside*swept,y=m.y+ny*(across+sway)+uy*ahead-lift*swept,off=sway*.5-(mx*nx+my*ny),side=roll||(off<0?-1:1),spin=side*(.6+.4*e2);
    const r=own*(.56+full*.72*e**1.8)*(1+.25*late),come=min(1,age*14),a=mild*drawn*come*(.7+.3*e)*min(1,(1-o)*(1.5+1.1*e)/fade)**1.15,gone=tear*smooth(.3+.25*e2,1,o);
    const body={spin,turn:e3*PI*2+spin*age*(1.6+e2),key:part(mark*3.3)*40,swirl:1.55-.6*late,rough:.95+.55*o,tones:m.tones,release:gone};
    // its way back, thinner and thinner, along the same swing. A piece never lies behind the place where it began
    let fx=x,fy=y;
    for(let i=1;i<=pieces;i++){
      const s=min(age,gap*i*(.6+.8*e)),was=1-s/(age||1),[bx,by]=m.back(s),u=1-i/(pieces+1),bend=smooth(0,1,was),side=across*bend+swung(o*was),far0=smooth(0,1,o*was);
      const tx=bx+nx*side+ux*ahead*bend+aside*far0,ty=by+ny*side+uy*ahead*bend-lift*far0,far=hypot(fx-tx,fy-ty),w=max(1.1,r*(foot+(.95-foot)*u)*(1+.18*sin(i*2.3+mark)));
      out.push({...body,x:(fx+tx)/2,y:(fy+ty)/2,rx:max(w,far*.62+w*.45),ry:w*(.95-.15*e2),tilt:far>.3?atan2(fy-ty,fx-tx):0,key:body.key+13*i,rough:1.35,a:a*(.4+.45*u),shade:.55-.35*u+.35*o,release:min(.86,gone+.07*i*(.2+o))});
      fx=tx;fy=ty;
    }
    const lie=atan2(uy,ux),stretched=1+(long-1)*(1-smooth(.15,.75,o)),flat=e2*.14;
    out.push({...body,x,y,rx:r*stretched*(1.02+flat),ry:r*(1.02-flat)/stretched**.4,tilt:stretched>1.02?lie:late*side*.4,a,shade:.4*o-.3*e});
    // a large one carries a smaller one that rolls over its edge
    const bump=smooth(.45,.78,e)*(1-.6*late);
    if(bump>0&&own>2.4)out.push({...body,x:x+nx*side*r*(.55+.3*e2)-ux*r*.2,y:y+ny*side*r*(.55+.3*e2)-abs(uy)*r*.15,rx:r*(.44+.14*e3)*(.7+.3*bump),ry:r*(.42+.12*e2)*(.7+.3*bump),key:body.key+7,turn:e2*6+spin*age*2,tilt:0,a:a*bump,shade:-.25+.3*o});
  }
  return out;
};

// ---- colours. A smoke is said by what it is when it is new and what becomes of it, and by the ember that can still be in its folds: what a fire leaves, a shot, burning oil, the violet fire
// and the red star.
const colour=h=>three(...[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)));
const smoky=(name,list,ember)=>{const R=list.split(' ').map(colour);return Object.freeze({name,R,ember:colour(ember),T:[...R].reverse()});};
export const FUMES={soot:smoky('그을린 빛','#7b6f72 #5d5660 #433d48 #2b2630 #1a171e','#6a1b14'),powder:smoky('화약 연기빛','#c8c1cf #a8a1b1 #888192 #6a6474 #4e4858','#ff8a2a'),
  coal:smoky('검은 기름빛','#4a434c #38323c #29242e #1d1a22 #131117','#c9281f'),violet:smoky('보랏빛','#8a5bc8 #6d3fae #4d2a82 #351c5c #211139','#cf9bff'),rose:smoky('붉은 신호빛','#c79aa6 #a3707f #7d4f60 #5a3848 #3d2734','#ff4d5e')};

// ---- the ways a layer can hang in the air, counted in the pixels and the seconds of the effects they are from; two cells of a layer are one of those pixels.
const PIXEL=2,DECK=[.97,.3,.62,.1,.8,.22,.45,.04,.7,.16,.54,.36];
// where something is that the air stops, and where something that it lifts as well
const flown=(v,drag,t)=>v*(1-exp(-drag*t))/drag,lifted=(up,lift,drag,t)=>(up-lift/drag)*(1-exp(-drag*t))/drag+lift/drag*t;
/**
 * A way: how many puffs it has, deal(q,i,n) one of them, at(p,age) where it is without a spread, own(p,age,o) its radius, and set(list,x) their lumps. `ends` are the puffs that go furthest to each side, and `fat` is how much
 * larger than its radius a lump can be: from both comes the room a layer takes. `low` is where the floor is, and `under` how far below it something hangs, by the size and by the spread.
 * The heavy ones are dealt, and one of them, `last`, lasts as long as any can, so that no movement ends in bare pictures.
 */
const WAYS={
  burst:{n:17,last:4,low:2,fat:1.75,fades:.93,
    deal:(q,i)=>{const a=-PI*q(),d=q.in(2,10),small=i>10;return {x:cos(a)*d,y:sin(a)*d-6,vx:cos(a)*(small?q.in(40,96):30),up:small?q.in(26,82):q.in(24,86),size:small?q.in(3.6,5.6):q.in(6.4,10.4),big:!small,life:small?q.in(1,1.55):q.in(1.45,2.2),t0:small?q.in(0,.08):q.in(0,.24)};},
    longest:{life:2.2,t0:.24},ends:[-1,1].flatMap(s=>[{x:s*10,y:-6,vx:s*30,up:86,size:10.4,big:true,life:2.2},{x:s*10,y:-6,vx:s*96,up:26,size:5.6,life:1.55},{x:s*7,y:-13,vx:s*68,up:82,size:5.6,life:1.55}]),
    at:(p,t)=>[p.x+flown(p.vx,1.6,t),p.y-lifted(p.up,p.big?23:16,1.2,t)],own:(p,t,o)=>swollen(p.size,o,p.big?.5:.4),
    set:(list,x)=>knot(list.map(m=>({...m,soot:0,mass:m.p.big?1:.8,tones:toned(cooled(x.ink.R,m.o*1.05),{ember:x.ink.ember,fire:x.fire*(1-smooth(.05,.42,m.o))})})),{near:14*max(.6,x.spread),full:.85,mild:.74})},
  rise:{n:26,last:25,low:2,fat:1.5,fades:.994,
    deal:(q,i,n)=>({x:q.in(-6,6),y:-q.in(0,6),vx:q.in(-9,9),up:q.in(84,158)*(1-.35*i/n),size:q.in(5.2,8.4),big:true,life:q.in(1.25,1.85),t0:.85*i/(n-1)}),
    longest:{life:1.85,t0:.85},ends:[-1,1].map(s=>({x:s*6,y:-6,vx:s*9,up:158,size:8.4,life:1.85})),
    at:(p,t)=>[p.x*(1+.5*t)+flown(p.vx,1.6,t),p.y-lifted(p.up,23,1.2,t)],own:(p,t,o)=>swollen(p.size,o,.5),
    set:(list,x)=>list.sort((a,b)=>b.age-a.age).flatMap(m=>updraft({...m,tones:toned(cooled(x.ink.R,.1+.8*m.o),{pale:[.16,.05],ember:x.ink.ember,fire:x.fire*.75*(1-smooth(.05,.4,m.o))})},{now:x.age,mild:.8}))},
  shove:{n:22,last:3,fat:1.95,fades:.9587,path:true,
    deal:(q,i)=>{const a=q.in(-.42,.34),v=q.in(60,225)*(i<7?1.15:.8);return {x:q.in(0,4),y:q.in(-1.5,1.5),vx:cos(a)*v,up:-sin(a)*v,r:[q.in(2.4,3.4),q.in(6.6,11.8)],grow:q.in(1.8,2.8),drag:q.in(2.6,3.6),lift:q.in(9,15),life:q.in(1.5,2.1),t0:q.in(0,.04)};},
    longest:{life:2.1,t0:.04},ends:[{x:4,y:-1.5,vx:259,up:0,r:[3.4,11.8],grow:2.8,drag:2.6,lift:9,life:2.1},...[-.42,.34].map(a=>({x:4,y:0,vx:cos(a)*259,up:-sin(a)*259,r:[3.4,11.8],grow:2.8,drag:2.6,lift:15,life:2.1})),{x:0,y:0,vx:40,up:0,r:[3.4,11.8],grow:2.8,drag:3.6,lift:9,life:2.1}],
    at:(p,t,x)=>[x.dir*(p.x+flown(p.vx,p.drag,t)),p.y-lifted(p.up,p.lift,p.drag,t)],own:(p,t)=>p.r[0]+(p.r[1]-p.r[0])*(1-exp(-p.grow*t)),
    set:(list,x)=>cloud(list.map(m=>({...m,r:m.own,k:m.o,tones:toned(cooled(x.ink.R,.8*m.o),{ember:x.ink.ember,fire:x.fire*exp(-4*m.age)})})),{near:13*max(.6,x.spread),full:1.2,mild:.6,jet:.24,from:[0,0]})},
  stream:{n:22,round:2,fat:1.45,turns:true,
    deal:(q,i,n)=>({x:q.in(-3,3),y:0,v:q.in(34,58),size:q.in(3.2,5.2),life:q.in(1.35,1.95),t0:(i+q.in(-.3,.3))/n*2}),
    ends:[-1,1].map(s=>({x:s*3,y:0,v:58,size:5.2,life:1.95})),
    at:(p,t,x)=>{const go=flown(p.v,1.4,t);return [cos(x.turn)*p.x+sin(x.turn)*go,sin(x.turn)*p.x-cos(x.turn)*go-lifted(0,20,1.2,t)];},own:(p,t,o)=>swollen(p.size,o,.5),
    set:(list,x)=>stream(list.map(m=>{const step=min(.05,m.age),[bx,by]=step?m.back(step):[m.x,m.y];return {...m,vx:step?(m.x-bx)/step:0,vy:step?(m.y-by)/step:-1,mark:m.key,tones:toned(cooled(x.ink.R,m.o*1.05),{pale:[.18,.07],ember:x.ink.ember,fire:x.fire*.8*(1-smooth(.05,.42,m.o)),folds:[.1,.28,.5,.7,.85]})};}),
      {near:11*max(.6,x.spread),close:.75,full:.95,mild:.58,tail:[4,.1,.5],long:1.5,strands:2,wind:[6*x.spread,1,.7],round:2,roll:0,fade:.85,tear:.62,loose:4*x.spread,few:0,drag:[0,0]},x.age)},
  trail:{n:48,last:47,fat:1.7,fades:.8775,path:true,run:[156,.5,1],
    deal:(q,i,n)=>({u:i/(n-1),x:q.in(-.8,.8),y:q.in(-.8,.8),vx:-q.in(8,26),up:q.in(-6,7),r:[1.4,q.in(3.2,5.6)],life:q.in(1.25,1.85),t0:.5*i/(n-1)}),
    longest:{life:1.85,t0:.5},ends:[0,1].flatMap(u=>[-1,1].map(s=>({u,x:s*.8,y:s*.8,vx:-26,up:s*7,r:[1.4,5.6],life:1.85}))),more:8,
    at:(p,t,x)=>[x.dir*(-78+156*p.u+p.x+flown(p.vx,3,t)),p.y-lifted(p.up,4,3,t)],own:(p,t)=>p.r[0]+(p.r[1]-p.r[0])*(1-exp(-1.2*t)),
    set:(list,x)=>line(list,x,{run:[156*x.spread,.5,1],turn:36*x.spread,wind:1.5*x.spread,wide:1.05,mild:.62})},
  thread:{n:40,last:39,low:1,under:[1.25,1.5],fat:1.7,fades:.861,
    deal:(q,i,n)=>({u:i/(n-1),x:q.in(-.6,.6),y:0,vx:q.in(-5,5),up:q.in(-6,2),r:[1.3,q.in(2.8,4.6)],life:q.in(1.2,1.8),t0:.6*i/(n-1)}),
    longest:{life:1.8,t0:.6},ends:[0,1].flatMap(u=>[-1,1].map(s=>({u,x:s*.6,y:0,vx:s*5,up:2,r:[1.3,4.6],life:1.8}))),more:7,
    at:(p,t)=>[p.x+flown(p.vx,2,t),-3-118*(1-(1-p.u)**2)-lifted(p.up,3,2,t)],own:(p,t)=>p.r[0]+(p.r[1]-p.r[0])*(1-exp(-1.4*t)),
    set:(list,x)=>line(list,x,{run:[118*x.spread,.6,-2],turn:40*x.spread,wind:1.05*x.spread,wide:1.1,mild:.6})},
  hook:{n:22,last:21,fat:1.8,fades:.904,path:true,
    deal:(q,i,n)=>{const u=i/(n-1);return {u,x:0,y:0,vx:150-96*u+q.in(-12,12),vy:-8-13*u+q.in(-5,5),curl:-4.3+1.8*u+q.in(-.4,.4),r:[1.5,(4+u*2.6)*q.in(.8,1.2)],life:1.15+.45*u,t0:.36*u};},
    longest:{life:1.6,t0:.36},ends:[0,.5,1].flatMap(u=>[-1,1].flatMap(s=>[-1,1].map(z=>({u,x:0,y:0,vx:150-96*u+s*12,vy:-8-13*u+s*5,curl:-4.3+1.8*u+z*.4,r:[1.5,(4+u*2.6)*1.2],life:1.15+.45*u})))),more:8,
    // round and back: what turns on its way has no sum of its own, so it is walked, a hundredth of a second at a time
    at:(p,t,x)=>{const [X,Y]=walked(p,t);return [x.dir*X,Y];},own:(p,t)=>p.r[0]+(p.r[1]-p.r[0])*(1-exp(-1.6*t)),
    set:(list,x)=>line(list,x,{run:[46*x.spread,.36,1],turn:22*x.spread,wind:.8*x.spread,wide:.82,mild:.76,hook:[x.dir*7*x.spread,.02]})}
};
const line=(list,x,look)=>band(list.map(m=>({...m,r:m.own,k:m.o,born:m.p.t0,tones:toned(cooled(x.ink.R,.1+.75*m.o),{pale:[.2,.09],ember:x.ink.ember,fire:x.fire*exp(-4.5*m.age)})})),look);
// how far one has come after t seconds that the air stops and lifts while it turns; every hundredth is kept with the puff
const walked=(p,t)=>{
  const at=p.walk??=[[p.x,p.y,p.vx,p.vy]],i=floor(t*100),k=t*100-i;
  while(at.length<i+2){let [x,y,vx,vy]=at.at(-1);const c=cos(p.curl*.01),s=sin(p.curl*.01);[vx,vy]=[vx*c-vy*s,vx*s+vy*c-.06];vx-=vx*.022;vy-=vy*.022;at.push([x+vx*.01,y+vy*.01,vx,vy]);}
  const a=at[i],b=at[i+1];return [a[0]+(b[0]-a[0])*k,a[1]+(b[1]-a[1])*k];
};
// the puffs of a movement: dealt from a seed
const dealt=keep(key=>{
  const [name,seed]=key.split(' '),w=WAYS[name],q=dice(+seed,2400+Object.keys(WAYS).indexOf(name)*7),from=floor(q()*DECK.length);
  return Array.from({length:w.n},(_,i)=>{const p=w.deal(q,i,w.n),e=min(1,max(0,DECK[(from+i*5)%DECK.length]+(q()-.5)*.06)),last=i===w.last;return {...p,...last?w.longest:{},e:last?.62:e,e2:last?.6:q(),e3:q(),key:q()*90};});
},12);
/** The lumps of one picture of a movement, back to front, in pixels round the place it hangs by. */
export const laid=(name,x)=>{
  const w=WAYS[name],list=[],[left,top,right]=x.edge;
  dealt(name+' '+x.seed).forEach((p,i)=>{
    if(!x.keep(i))return;const life=p.life*x.k.life,at=t=>w.at(p,t,x).map(v=>v*x.spread);
    for(let age=w.round?((x.age-p.t0)%w.round+w.round)%w.round:x.age-p.t0;age>0&&age<life;age+=w.round??Infinity){const o=age/life,[X,Y]=at(age),own=w.own(p,age,o)*x.k.size;
      list.push({p,x:X,y:Y,age,o,k:1-o,e:p.e,e2:p.e2,e3:p.e3,key:p.key,own,weight:own*own*(.15+p.e)*min(1,age*10)*min(1,(1-o)*2.5),back:s=>at(age-s)});}
  });
  // held back softly before the edge of the room it has, by what a lump takes to that side; one that nearly fills the room lies in it and does not go from edge to edge
  const soft=8,within=(v,r,from,to)=>{const at=v-held(v+r-to+soft,soft)+held(from-v+r+soft,soft);return from+r<to-r?max(from+r,min(to-r,at)):(from+to)/2;};
  return w.set(list,x).map(m=>{const c=cos(m.tilt||0),s=sin(m.tilt||0),r=1.3*hypot(m.rx*c,m.ry*s),h=1.3*hypot(m.rx*s,m.ry*c);
    return {...m,x:within(m.x,r,-left,right),y:w.low===undefined?within(m.y,h,-top,x.edge[3]):m.y+held(h-m.y-top+soft,soft)};});
};
const rooms=new Map();
// how far a movement gets to the left, up, to the right and down, in pixels
const roomOf=(name,{size,spread,life,dir,turn})=>{
  const key=[name,size,spread,life,dir,turn].join(' ');let box=rooms.get(key);if(box)return box;
  const w=WAYS[name],x={dir,turn};box=[8,8,8,8];
  for(const p of w.ends)for(let i=1;i<=12;i++){const t=i/12*.92*p.life*life,[X,Y]=w.at(p,t,x).map(v=>v*spread),r=w.own(p,t,t/(p.life*life))*size*w.fat+8+(w.more??0)*spread;[-X,-Y,X,Y].forEach((v,k)=>{box[k]=max(box[k],v+r);});}
  if(w.low!==undefined){const [large,loose]=w.under??[.5,0];box[3]=w.low+loose*spread+large*size*max(...w.ends.map(p=>w.own(p,p.life,1)));}
  if(rooms.size>64)rooms.clear();rooms.set(key,box);return box;
};
const settingsOf=(name,{size=1,spread=1,life=1,path='right',turn=0})=>({size,spread,life,dir:WAYS[name].path&&path==='left'?-1:1,turn:WAYS[name].turns?turn*PI/180:0});
const painted=(x,masses)=>{
  const body=lumps(masses.map(m=>({...m,x:x.X+m.x*PIXEL,y:x.F+m.y*PIXEL,rx:m.rx*PIXEL,ry:m.ry*PIXEL})));
  if(body)for(let j=max(0,body.y0);j<=min(x.H-1,body.y1);j++)for(let i=max(0,body.x0);i<=min(x.W-1,body.x1);i++)body.lay(i,j,(c,a)=>x.put(x.front,i,j,c,a));
};
const SINCE=2.2,way=name=>x=>painted(x,laid(name,{...x,age:(x.t+(WAYS[name].round?0:SINCE))/30}));
// the sample of the line: two threads in a round, each while the other still hangs there
const LOOPS={'fume.cloud':{name:'stream',spread:.8,life:1,draw:way('stream')},'fume.band':{name:'thread',spread:.62,life:.72,
  draw:x=>painted(x,[0,1].map(i=>({t:(x.t+30*i)%60,seed:x.seed+i*1009})).sort((a,b)=>b.t-a.t).flatMap(o=>laid('thread',{...x,seed:o.seed,age:(o.t+SINCE)/30})))}};

/** id → {name,from,note,begins,draw(x)}. `from` are the finished effects that have it in them: the lists can be searched by their names. */
export const FUME_MATERIALS=[
  {id:'fume.cloud',name:'엉긴 연기',tint:'soot',from:['explosions/grenade','explosions/barrel-explosion','explosions/big-explosion','explosions/nuke','projectiles/muzzle-shotgun','projectiles/muzzle-pistol','projectiles/homing-missile','projectiles/flare','spawn/spawn-portal','scifi/jetpack','shadow/shadow-flames',
    'explosions/small-explosion','explosions/smoke-bomb','projectiles/cannonball'],
    note:'공중에서 덩이지어 구르는 연기입니다. 작은 덩이가 큰 덩이에 엉기며 솟고, 식을수록 어두워지다가 겉에서부터 찢겨 흩어집니다.',begins:'fume.burst'},
  {id:'fume.band',name:'연기 띠',tint:'powder',from:['projectiles/muzzle-shotgun','projectiles/muzzle-pistol','projectiles/homing-missile','projectiles/flare'],
    note:'지나간 길에 한 줄로 걸리는 연기입니다. 양옆으로 천천히 감기며 넓어지고, 토막째 끊겨 사라집니다.',begins:'fume.trail'}
].map(m=>({group:'fume',users:[],fume:true,draw:LOOPS[m.id].draw,...m}));
/** Whether the fire that made it is still seen in its folds while it is young. */
export const FUME_FORMS={'fume.cloud':{name:'연기 속 불빛',values:{ember:'불씨가 남음',cold:'식어 있음'}},'fume.band':{name:'연기 속 불빛',values:{cold:'식어 있음',ember:'불씨가 남음'}}};
export const FUME_PATHS={'fume.cloud':{name:'향하는 쪽',values:{right:'오른쪽',left:'왼쪽'}},'fume.band':{name:'향하는 쪽',values:{right:'오른쪽',left:'왼쪽'}}};
export const FUME_KNOBS={turn:{name:'방향',min:-180,max:180,step:5,value:0,unit:'°',hint:'흘러나오는 쪽. 0이면 위, 180이면 아래입니다. 어느 쪽으로 나와도 식으면서 떠오릅니다'}};
const KNOBS=['size','spread','amount','life'];
// the last picture is the last one with something on it: `fades` is the share of its life after which nothing is seen of the one that stays longest
const lasts=name=>{const w=WAYS[name];return w.round?()=>w.round*30:life=>1+floor(30*(w.longest.t0+w.longest.life*life*w.fades)-SINCE);};
export const FUME_MOTIONS=[
  {id:'fume.burst',on:'fume.cloud',name:'터져 솟으며 식음',at:'floor',shows:16,note:'폭발이 지나간 자리에서 한꺼번에 솟습니다. 처음에는 주름 속에 불빛이 남아 있고, 솟으면서 식어 흩어집니다.'},
  {id:'fume.rise',on:'fume.cloud',name:'기둥으로 빨려 오름',at:'floor',shows:28,note:'큰 폭발이 바닥의 것을 끌어올리는 자리입니다. 좁은 기둥으로 이어져 구불거리며 오릅니다.'},
  {id:'fume.shove',on:'fume.cloud',name:'한쪽으로 뿜겨 구름',at:'middle',shows:13,note:'총구나 분출구에서 한 번에 밀려 나온 연기입니다. 나온 자리에 잠깐 이어져 있다가 제자리에서 말리며 떠오릅니다.'},
  {id:'fume.stream',on:'fume.cloud',name:'끊임없이 흘러나옴',at:'middle',shows:30,note:'한자리에서 계속 나오는 연기입니다. 두 가닥이 서로 감기며 흐르고, 끝과 처음이 이어집니다. 방향으로 위아래와 옆을 고릅니다.'},
  {id:'fume.trail',on:'fume.band',name:'지나간 길에 걸림',at:'middle',shows:36,note:'날아간 것이 지나온 길에 차례로 남아 그 자리에 걸립니다. 먼저 남은 쪽부터 넓어지고 끊깁니다.'},
  {id:'fume.thread',on:'fume.band',name:'위로 그어져 감김',at:'floor',shows:24,note:'바닥에서 쏘아 올린 것이 남긴 가는 줄입니다. 위로 갈수록 느려지며, 다 오른 뒤에 좌우로 감깁니다.'},
  {id:'fume.hook',on:'fume.band',name:'뒤로 휘어 말림',at:'middle',shows:16,note:'앞으로 나왔다가 위로 휘어 나온 자리 위로 되돌아옵니다. 쏜 뒤의 총구에 어울립니다.'}
].map(({on,...m})=>{const name=m.id.slice(5),w=WAYS[name];return {X:512,Y:512,W:1024,H:1024,fume:true,materials:[on],knobs:[...KNOBS,...w.path?['path']:[],...w.turns?['turn']:[]],frames:lasts(name),draw:way(name),...w.round?{round:true}:{},...m};});

/** How far a layer reaches from the place it hangs by, in cells, whatever its seed is: [left, top, right, bottom]. The Studio takes the size of its picture from it, and nothing of a movement goes past it. */
export function fumeReach(material,motion,o={}){
  const loop=motion==='loop'?LOOPS[material]:null,name=loop?loop.name:motion.slice(5),s=settingsOf(name,loop?{size:o.size,spread:loop.spread,life:loop.life}:o);
  return roomOf(name,s).map((v,i)=>(i<2?-1:1)*(ceil(v*PIXEL)+2));
}

// ---- one picture, on a board just large enough for its settings
const PAD=16,even=v=>2*ceil(v/2);
/** One picture of a movement or of a sample, and the cell (X,Y) of it that lies on the place it hangs by. `material` is one of FUME_MATERIALS; an unknown `tint` is the colour it starts with. */
export function fumePicture({motion,draw,frame},material,{seed=1,tint,size=1,spread=1,amount=1,life=1,form,path='right',turn=0}={}){
  const loop=motion==='loop'?LOOPS[material]:null,name=loop?loop.name:motion.slice(5);if(loop){spread=loop.spread;life=loop.life;path='right';turn=0;}
  const ink=FUMES[tint]??FUMES[FUME_MATERIALS.find(m=>m.id===material).tint],forms=Object.keys(FUME_FORMS[material].values),s=settingsOf(name,{size,spread,life,path,turn}),[l,t,r,b]=fumeReach(material,motion,{size,spread,life,path,turn});
  const X=even(-l)+PAD,Y=even(-t)+PAD,W=X+even(r)+PAD,H=Y+even(b)+PAD,on=sheet(W,H,[0,0,0]);
  if(frame!==null)draw({...on,t:frame,seed,material,ink,W,H,X,F:Y,spread,dir:s.dir,turn:s.turn,edge:roomOf(name,s),fire:(forms.includes(form)?form:forms[0])==='ember'?1:0,k:{size,spread,amount,life},keep:amount>=1?()=>true:i=>(i*.6180339887+.37)%1<amount});
  return {back:on.back,front:on.front,X,Y};
}
