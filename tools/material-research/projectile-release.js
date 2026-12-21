// Detached art is sampled from the last local frame, never from a future move.
import {painterFor} from '../../upstream/src/core/fx.js';
import {hex,mix} from '../../upstream/src/core/color.js';
import {rng} from '../../upstream/src/core/math.js';
import {VOLT,zigzag,stroke} from '../../upstream/src/fx/lightning/_lib.js';
import {icePalette as frost} from './ice-orb.js';
import {ease,put} from './study-paint.js';
import {reach} from './combinations/forms.js';

const volt=VOLT.map(hex);
const {min,max,round,hypot,cos,sin,PI}=Math;
const clamp=x=>max(0,min(1,x));
const impulse=(t,drag)=>drag*(1-Math.exp(-t/drag));

function parcels(trail,last){
  const list=[];
  trail.color.forEach((c,i)=>{
    const light=trail.light[i];
    if(!c&&!light)return;
    const x=i%trail.w-88,y=Math.floor(i/trail.w)-72;
    // Find the closest point on the actual route, not the last heading.
    let along=0,start=0,nearest=Infinity;
    for(let j=1;j<last.path.length;j++){
      const a=last.path[j-1],b=last.path[j];
      const dx=b.x-a.x,dy=b.y-a.y,len=hypot(dx,dy);
      const t=clamp(((x-a.x)*dx+(y-a.y)*dy)/(len*len));
      const d=(x-a.x-t*dx)**2+(y-a.y-t*dy)**2;
      if(d<nearest){along=start+len*t;nearest=d}
      start+=len;
    }
    list.push({x,y,c,light,d:along,cross:Math.sqrt(nearest)});
  });
  return list;
}

function detachedWake(ice,trail,last){
  const list=parcels(trail,last);
  return (out,end,age,revised)=>{
    const recall=end==='cancel',hit=end==='hit';
    const pull=revised&&recall&&!ice;
    const life=pull?3:ice?(recall?4:hit?13:17):(recall?2:hit?8:10);
    if(age>=life)return;
    const t=(age+(recall?.65:0))/life,p=painterFor(out);
    for(const {x,y,c,light,d,cross} of list){
      const old=d/reach,grain=sin(.37*d+cross*.3)+.4*sin(d*.8);
      const span=ice?.96-.44*old+.085*grain-.024*cross:.94-.44*old+.13*grain;
      // The exposed crystal at the attachment breaks first. The thin
      // airborne frost has its own lifetime along the old path.
      const solid=ice&&(c>>>24)===255;
      const split=solid&&!recall?(.38*(1-ease(0,23,d))+.07*sin(d*.66-y*.42)):0;
      const thaw=revised&&hit&&solid;
      // During breakup the dense core turns into wisps along the old
      // route. The airborne edge mist retains its original lifetime.
      const fray=thaw?ease(.6,5.7,age+.69*grain+.4*sin(y*.71)):0;
      const u=pull?[.11,.38,.7][age]:recall?t:t/max(.17,span-split)+fray*.48;
      if(u>=1)continue;
      const fold=pull?[.83,.49,.19][age]:recall?(1-t)**1.55:1;
      const fall=ice&&!recall?round((solid?5+2*grain:-3)*u*u-fray*(6+3*sin(.26*d))):0;
      const X=last.x+round(x*fold+fray*grain*2),Y=last.y+round(y*fold)+fall;
      // As the spent crystal coasts forward it uncovers the part of the
      // strip that was hidden by the orb. Let this end go cold first.
      const base=end!=='expire'?1:ice?.32+.5*ease(5,26,d):.85;
      const alpha=(1-ease(ice?.26:.22,1,u))*base*(1-.64*fray);
      if(c){
        const tone=mix(c,ice?frost[3]:volt[3],.72*u);
        put(out,Y*out.w+X,tone,alpha*(c>>>24)/255);
      }
      if(light)p.add(X,Y,light,(1-u)**2*(end==='expire'?.52:1));
    }
  };
}

// Remove the charged field first. A dying arc keeps the original direction
// and shortens along one frozen set of bends rather than flashing radially.
function electricRelease({seed,last,head}){
  const {x,y,vx,vy}=last,speed=hypot(vx,vy);
  const dx=round(16*vx/speed),dy=round(16*vy/speed);
  const path=zigzag(rng(seed,831),-dx,-dy,dx,dy,.24,.52).paths[0].pts;
  return (out,end,age,contact,revised)=>{
    const hit=end==='hit',recall=end==='cancel';
    const pull=revised&&recall;
    const life=hit||pull?3:recall?2:12;
    if(age>=life)return;
    const t=age/life;
    const drift=pull?[-.36,-.72,-1][age]:hit?2*t:recall?-t:impulse(age,3)*.53;
    const cx=x+round(vx*drift),cy=y+round(vy*drift);
    const p=painterFor(out).place(cx,cy);
    const k=pull?[.89,.63,.34][age]:recall?.72*(1-t):hit?.78*(1-t):1-.75*t;
    for(let j=-22;j<=22;j++)for(let i=-22;i<=22;i++){
      const u=round(i/k),v=round(j/k);
      if(Math.abs(u)>38||Math.abs(v)>38)continue;
      const c=head.color[(72+v)*head.w+88+u];
      if(!c)continue;
      const bright=(c>>>8&255)>118;
      const fade=pull?[.96,.81,.56][age]:hit||recall?1-t:1-ease(0,bright?.81:.49,t);
      if(fade>0)put(out,(cy+j)*out.w+cx+i,hit||recall?c:mix(c,volt[0],.15),fade*(c>>>24)/255);
    }
    p.glow(0,0,26*k,volt[4],(hit?.6:.21)*(1-t));
    if(!hit&&!recall&&age>0){
      const length=max(2,Math.ceil(path.length*(1-t)));
      const start=Math.floor((path.length-length)*.67);
      const points=path.slice(start,start+length);
      for(let i=1;i<points.length;i++)p.line(...points[i-1],...points[i],volt[t<.32?6:t<.6?5:3]);
    }
    if(hit&&age===0)stroke(p,{paths:[{pts:path,w:1}]},.9,volt,.7);
  };
}

// Cut the last illuminated surface into contiguous angular pieces. Each
// piece carries its own texels, bevel, angular velocity and cooling time.
function fracture(head,geometry,seed){
  const {w}=head;
  const R=rng(seed,846);
  const anchors=[[0,-2],[0,6]];
  for(let j=0;j<9;j++){
    const angle=j*2*PI/9+R.range(-.18,.18);
    anchors.push([cos(angle)*R.range(10,15),sin(angle)*R.range(10,15)]);
  }
  const owner=new Uint8Array(head.color.length);
  const pieces=anchors.map(([x,y],id)=>({x:round(x),y:round(y),id:id+1,
    spin:R.sign()*R.range(.08,.26),kick:R.range(.21,.39),life:R.int(17,29),radius:0}));
  for(const {i,x,y} of geometry.cells){
    let best=Infinity;
    for(const q of pieces){
      const d=(x-q.x)**2+(y-q.y)**2;
      if(d<best){best=d;owner[i]=q.id}
    }
    const q=pieces[owner[i]-1];
    q.radius=max(q.radius,Math.ceil(Math.sqrt(best))+1);
  }
  return (out,last,end,age)=>{
    const hit=end==='hit',recall=end==='cancel';
    const drift=impulse(age,hit?6:4),t=(age+1)/4;
    const p=painterFor(out);
    for(const q of pieces){
      const life=recall?4:hit?q.life:q.life-8;
      if(age>=life)continue;
      const u=age/life;
      const scale=recall?1-t*.86:1-ease(hit?.49:.08,1,u)*.94;
      const a=q.spin*drift*(hit?2.4:recall?-.4:.52);
      const cs=cos(a),sn=sin(a),spread=hit?q.kick:.024;
      const x=last.x+(recall?q.x*(1-t)-last.vx*t:q.x+drift*(last.vx*(hit?.22:.55)+q.x*spread));
      const y=last.y+(recall?q.y*(1-t)-last.vy*t:q.y+drift*(last.vy*.32+q.y*spread-(hit?1.38:0))+
        (hit?.079:.054)*age*age);
      const r=Math.ceil(q.radius*scale);
      // Inverse sampling keeps fast-turning pieces solid, including their edges.
      for(let j=-r;j<=r;j++)for(let i=-r;i<=r;i++){
        const sx=q.x+round((cs*i+sn*j)/scale),sy=q.y+round((cs*j-sn*i)/scale);
        const k=(sy+72)*w+sx+88;
        if(owner[k]!==q.id)continue;
        const top=owner[k-w]!==q.id||owner[k-1]!==q.id;
        const side=owner[k+w]!==q.id||owner[k+1]!==q.id;
        let c=head.color[k];
        if(hit){
          if(age===0)c=top?frost[7]:side?frost[3]:mix(c,frost[7],.28);
          else if(top)c=frost[age<4||Math.sin(a+q.id)>.88?7:5];
          else if(side)c=frost[2];
        }else if(!recall)c=mix(c,frost[2],.18+.53*u);
        const px=round(x)+i,py=round(y)+j;
        if(px<0||px>=out.w||py<0||py>=out.h)continue;
        put(out,py*out.w+px,c,1-ease(.68,1,u));
      }
      if(hit&&age>0&&age<12)p.glow(x,y,8,frost[4],.18*(1-u));
    }
  };
}

function iceRelease({seed,last,head,geometry}){
  const pieces=fracture(head,geometry,seed);
  const chips=Array.from({length:24},(_,i)=>{
    const R=rng(seed,849,i),a=R.range(0,PI*2),speed=R.range(2,7);
    return {vx:cos(a)*speed,vy:sin(a)*speed*.75-1.1,life:R.int(9,23),size:R.range(1,3)};
  });
  return (out,end,age,contact)=>{
    if(age>=30)return;
    const hit=end==='hit',recall=end==='cancel';
    const p=painterFor(out);
    if(!recall&&age<14){
      const life=1-age/14;
      p.glow(last.x,last.y,27*life,frost[4],(hit?.46:.1)*life);
    }
    pieces(out,last,end,age);
    if(!hit)return;
    p.place(contact.x,contact.y);
    if(age<4){
      const r=[12,15,9,4][age];
      p.glow(0,0,2.3*r,frost[5],1.12-age*.21);
      p.line(-r,0,r,0,frost[7]);
      p.line(0,-r*.75,0,r*.75,frost[7]);
      p.circle(0,0,r*.29,frost[7]);
    }
    for(const q of chips){
      if(age>=q.life)continue;
      const d=impulse(age,6),x=q.vx*d,y=q.vy*d+.103*age*age;
      const r=q.size*(1-age/q.life);
      p.line(x,y,x-r,y+r*.8,frost[age<7?6:4]);
      if(r>1)p.px(x,y,frost[7]);
    }
  };
}

export function releasePainter(state){
  return {wake:detachedWake(state.ice,state.trail,state.last),
    front:state.ice?iceRelease(state):electricRelease(state)};
}
