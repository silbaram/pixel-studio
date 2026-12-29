// Second pass on pickups/loot-beam, drawn directly on a double grid. The guard is the light source.
// The tip and the lower quillon stay on the ground while light travels up the steel.
import {smooth, dice} from '../remake-1/relief-forge.js';
import {dot, ramp} from '../remake-2/quiet-ink.js';

const W=192,H=352,X=96,Y=324,T=72,TAU=Math.PI*2;
const {abs,min,max,floor,ceil,round,sin,cos,sqrt,hypot,exp}=Math;
const violet=ramp('#140a24 #2c1250 #4b1d86 #60279f #7330c0 #9040de #a050f0 #be78ff #d69cff #ecd4ff #fff6ff #ffffff');
const steel=ramp('#100e23 #292346 #414374 #65688f #898fc4 #a7b5df #d6dcef #f4f6ff #ffffff');
const gold=ramp('#3a2008 #724618 #ac681e #cc8d28 #eab238 #ffe27a #fff6cc');
const grip=ramp('#261329 #491f24 #814437 #bc7750');
const phase=q=>q-floor(q);
const bump=(x,r)=>max(0,1-(x/r)**2)**2;

// Add only the coloured light. A small green component keeps the lilac hue on pale floors.
function light(f,x,y,energy,warm=0){
  if(energy<=0||x<0||x>=W||y<0||y>=H)return;
  const i=y*W+x,b=f.light[i];
  f.light[i]=min(255,(b&255)+round(energy*(.57+.37*warm)))|
    min(255,(b>>8&255)+round(energy*(.13+.45*warm)))<<8|
    min(255,(b>>16&255)+round(energy*(1-.68*warm)))<<16;
}
function glow(f,cx,cy,rx,ry,e,warm=0){
  for(let y=max(0,ceil(cy-ry));y<=min(H-1,cy+ry);y++){
    const dy=((y-cy)/ry)**2,span=rx*sqrt(1-dy);
    for(let x=ceil(cx-span);x<=cx+span;x++)light(f,x,y,e*(1-dy-((x-cx)/rx)**2)**3,warm);
  }
}
function star(f,x,y,width,height,k){
  if(k<=0)return;
  x=round(x);y=round(y);
  for(const [dx,dy,length] of [[1,0,width],[0,1,height]]){
    for(let i=-floor(length);i<=length;i++){
      const q=abs(i)/(length+.3);
      dot(f,x+dx*i,y+dy*i,violet[q<.29?11:q<.72?9:7],min(1,k*1.6)*(1-q**3));
    }
  }
  if(k>.65&&width>=4)for(const i of [-1,1])for(const j of [-1,1])dot(f,x+i,y+j,violet[10],k);
  glow(f,x,y,width+5,height+6,60*k);
}


// Two beats in the original 72 frames. Each one narrows the column before release.
// The impulse travels from the guard to the tip of the column. Its wake relaxes
// later: the top is still opening when the foot has started gathering again.
function pulse(t){
  return phase((t-5.76+10)/36)*36-10;
}
function response(t){
  const u=pulse(t);
  return .92*bump(u-2.65,5.6)+.42*bump(u-5,8.5)-.37*bump(u+3,4.5)-.18*bump(u-13,6)+.12*bump(u-18,7);
}

function column(f,t){
  for(let h=1;h<=299;h++){
    const v=h/300,y=Y-h,a=t/T*TAU;
    const lag=31*(sqrt(v+.055)-sqrt(.055)),wave=response(t-lag);
    const spread=max(0,response(t-lag-2));
    const base=exp(-h/30),fade=1-smooth(.68,1,v);
    const w=(10.7+base*11-5*v)*(1+.34*wave),core=(1.96-v*1.12+base*.68)*(1+.55*wave);
    const pulseBand=bump(pulse(t-lag)-1.8,3.1);
    const flick=sin(h*.087-4*a)+.52*sin(h*.14-6*a);
    const haze=33+13*base+8*wave-8*v;
    for(let i=-ceil(haze);i<=ceil(haze);i++){
      const r=abs(i),x=X+i;
      const q=(r+.44*flick*Math.sign(i))/w;
      light(f,x,y,(bump(r,haze)*25+bump(r,w*1.75)*13)*(1+.65*wave)*fade);
      if(q>1.24)continue;
      const opacity=q<.7?1-smooth(.86,1,v):fade;
      const reflection=bump(q-.66-.06*flick*Math.sign(i),.12);
      const tone=r<core?(r<core*.66||pulseBand>.5?11:9):q<.38?8:q<.55?6:q<.82?4:3;
      dot(f,x,y,violet[min(11,tone+round(reflection*2.65+pulseBand*.81))],
        opacity*(1-smooth(.84,1.24,q)));
    }
    for(const side of [-1,1]){
      // Narrow side planes shear away, then fold back into the white core.
      const offset=w*1.19+(2+spread*5)*sin(Math.PI*v);
      const x=X+side*round(offset+.88*flick*side);
      dot(f,x,y,violet[6],.73*fade);
      if(pulseBand>.15)dot(f,x+side,y,violet[8],pulseBand*.86*fade);
    }
  }
}

// The leading edge of the shock wave moves out first. Its thin inner echo
// settles more slowly. Both follow the floor around the sword.
function ring(f,t,front){
  for(let echo=0;echo<2;echo++){
    const life=phase((t-5.76-4*echo)/36);
    const fade=smooth(0,.066,life)*(1-smooth(.39,1,life));
    const radius=7+(echo?46:62)*(1-(1-life)**(echo?2.25:3.45));
    const thickness=echo?1.55:2.7+2.5*(1-life)**4;
    for(let j=front?1:-17;j<=(front?17:0);j++)for(let i=-74;i<=74;i++){
      const d=hypot(i,j*4.5)-radius;
      if(abs(d)>thickness+1.5)continue;
      const a=fade*(1-smooth(thickness-1,thickness+1.5,abs(d)));
      const tone=echo?6:d>thickness*.54?4:d<-.34*thickness?6:9;
      dot(f,X+i,Y+j,violet[tone],a*(echo?.66:.94));
      light(f,X+i,Y+j,a*(echo?12:28));
    }
    if(!echo&&front)for(const s of [-1,1]){
      glow(f,X+s*radius,Y,14,5,64*fade);
      star(f,X+s*radius,Y,5*fade,3*fade,fade);
    }
  }
}

// Reflected strips rise directly from the hilt. Different acceleration and
// drag let the outer rays hang briefly as the inner pair folds back in.
function rays(f,t){
  for(let index=0;index<3;index++){
    const age=phase((t-5.76-1.5*index)/36)*36;
    const rise=1-(1-min(1,age/(10+index*3.5)))**2;
    const fall=smooth(9+index*3,31+index,age);
    const extent=rise*(1-.78*fall);
    const length=(137-36*index)*extent;
    const alpha=smooth(0,3,age)*(1-smooth(13,31,age));
    if(!alpha)continue;
    for(const s of [-1,1]){
      const reach=(21+10*index)*extent;
      for(let h=0;h<length;h++){
        const q=h/length;
        const offset=reach*(.48+.52*q)+7*sin(q*Math.PI);
        const span=.45+(3.7-.9*index)*sin(q*Math.PI);
        const x=X+s*round(offset),y=Y-8-h;
        const k=alpha*smooth(0,.13,q)*(1-smooth(.87,1,q));
        for(let j=-floor(span);j<=floor(span);j++){
          const tone=j===0?9:j===-floor(span)?5:j<0?7:6;
          dot(f,x+j*s,y,violet[tone],k*(j>0?.4:.85));
          light(f,x+j*s,y,30*k);
        }
      }
    }
  }
}

// A faceted, moving highlight; the upper point leads the long lower tail.
// The strong pass follows the original F16–46 climb. The returning beat
// only travels part way up, keeping the two strikes distinct.
function beacon(f,t,echo){
  const u=phase((t-(echo?51:15.84))/T)*T/(echo?22:30.24);
  if(u>=1)return;
  const a=smooth(0,.17,u)*(1-smooth(.77,1,u));
  const height=15+(echo?136:276)*(.33*u+.67*u*u);
  const w=(echo?11:19)*(.65+.35*a),top=1.42*w,tail=w*(1.68+.96*u);
  const cy=Y-round(height);
  glow(f,X,cy,w*2.3,w*2.6,52*a);
  for(let i=-floor(top);i<=floor(tail);i++){
    const taper=1-abs(i)/(i<0?top:tail);
    const width=w*taper*(.42+.58*taper);
    const y=cy+i;
    for(const s of [-1,1]){
      const x=X+s*round(width);
      dot(f,x+s,y,violet[4],.95*a);
      dot(f,x,y,violet[10],a);
      if(width<3)continue;
      dot(f,x-s,y,violet[7],a);
      for(let j=2;j<width-1;j++){
        const lit=(i<0)===(s<0);
        const o=y*W+X+j*s;
        if(!lit&&a>.01){
          const c=f.light[o],k=1-.74*a;
          f.light[o]=round((c&255)*k)|round((c>>8&255)*k)<<8|round((c>>16&255)*k)<<16;
        }
        dot(f,X+j*s,y,violet[lit?8:3],a*(lit?.68:.91));
      }
    }
  }
  star(f,X,cy,round(w*1.64*a),round(w*.84*a),a);
  for(const s of [-1,1]){
    const x=X+s*round(w);
    star(f,x,cy,3.6*a,6.8*a,a);
  }
}

function motes(f,t,seed){
  const r=dice(seed,221);
  for(let i=0;i<36;i++){
    const q=phase(t/T*(i%3?2:1)+r()), side=i%2?-1:1;
    const h=10+(i%3?r.in(128,282):r.in(75,205))*(q*.58+q*q*.42);
    const angle=r()*TAU+q*3.2,radius=r.in(16,46);
    const x=X+side*round((radius+sin(angle)*9)*(1-.45*q));
    const y=Y-round(h),k=smooth(0,.17,q)*(1-smooth(.5,1,q));
    if(i%4===0){
      const a=k*(.63+.37*cos(q*12+angle));
      star(f,x,y,3.6*a,6*a,a);
    }else{
      const len=i%3===1?7:3;
      for(let j=0;j<len;j++)dot(f,x,y+j,violet[j===0?10:j===1?8:5],k*(1-j/len));
      if(i%3===2)dot(f,x+1,y+1,violet[6],k);
      glow(f,x,y,4,7,35*k);
    }
  }
}
// The steel, hilt and stone use different highlights. The ridge along the blade
// throws a thin moving reflection as the pulse passes the guard.
function sword(f,age,beat){
  function metal(x,y,c){
    f.light[y*W+x]=0;
    dot(f,x,y,c);
  }
  const axis=x=>round((x-40)*.203),shine=age*2.35-4;
  for(let i=-24;i<=40;i++){
    const y=axis(i),dist=abs(i-shine);
    for(let j=y+1;j<=3;j++){
      const r=abs(j-1)/(i>24?1.9:3.65);
      if(r<1)dot(f,X+i,Y+j,steel[0],.50*(1-r*r)*smooth(-24,-10,i));
    }
    if(i<0)continue;
    const w=min(i+2,i>30?round((40-i)*.39):i<9?5:4);
    for(let k=-w;k<=w;k++){
      const glimmer=bump(i+k*.75-shine,6);
      const shade=k===-w?0:k===w?1:k===1-w?7:k<0?5:k===0?2:k===w-1?6:3;
      let c=steel[shade];
      if(k!==w&&k!==-w){
        if(glimmer>.06)c=steel[min(8,shade+ceil(glimmer*3))];
        else if(i<11&&k===1-w)c=violet[10];
        else if(i%8===4&&i<28&&k===0)c=gold[4];
      }
      metal(X+i,Y+y+k,c);
    }
    if(i>6&&dist<6)glow(f,X+i,Y+y-1,5,4,5*bump(dist,6));
  }
  for(let i=-19;i<=-2;i++)for(let j=-2;j<=2;j++){
    const band=(i+j+30)%4,trim=i<-15||i>-6;
    const c=abs(j)===2?steel[0]:trim?gold[j<0?5:j===0?3:1]:grip[band===1?3:band===2?2:1];
    metal(X+i,Y+axis(i)+j,c);
  }
  // Curved gold quillons with the lower one taking the weight.
  for(let j=-9;j<=9;j++){
    const b=round(-j*.24+j*j*.045)-1,w=abs(j)>7?2:1;
    for(let i=-w-1;i<=w+1;i++)metal(X+i+b,Y-9+j,abs(i)>w?steel[0]:gold[i===w?2:i===0?6:4]);
  }
  for(const [dx,dy,r] of [[-20,axis(-20),3],[0,-9,5]]){
    for(let j=-r;j<=r;j++)for(let i=-r;i<=r;i++){
      const edge=abs(i)+abs(j);
      if(edge>r)continue;
      const c=edge===r?steel[0]:edge===r-1?gold[i+j<=0?6:3]:violet[j<0?9:i<0?7:4];
      metal(X+dx+i,Y+dy+j,c);
    }
    metal(X+dx,Y+dy-1,steel[8]);glow(f,X+dx,Y+dy,5,5,22+24*beat);
  }
  if(shine>3&&shine<40)star(f,X+shine,Y+axis(shine)-3,3,4,.83*bump(shine-23,20));
}

export function render(n,seed=4){
  const t=(floor(n)%T+T)%T,age=phase(t/36-.16)*36;
  const beat=bump(pulse(t)-1,5),gather=bump(pulse(t)+2.6,4.5);
  const f={w:W,h:H,color:new Uint32Array(W*H),light:new Uint32Array(W*H)};
  glow(f,X,Y,70,12,77+38*beat);
  ring(f,t,false);
  column(f,t);
  rays(f,t);
  motes(f,t,seed);
  beacon(f,t,false);
  beacon(f,t,true);
  glow(f,X,Y-10,43,17,52+53*beat);
  star(f,X,Y-10,10+34*beat,8+18*beat,.48+.52*beat);
  sword(f,age,beat);
  star(f,X,Y-9,gather*7,gather*10,.92*gather);
  ring(f,t,true);
  return f;
}
