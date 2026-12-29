// pickups/loot-beam, drawn directly on a double grid. The guard is the light source.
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

// Oblique rings. The rim thins, then separates into arcs as it dissipates.
// The tall sides of the ellipse move fast at launch, almost stopping at the perimeter.
function ripple(f,t,front){
  const q=t/33;
  if(q<0||q>=1)return;
  const r=6+48*(1-(1-q)**3),thick=1.45+3.9*(1-q)**3;
  const fade=(1-smooth(.38,1,q))*smooth(0,.052,q);
  for(let j=front?1:-13;j<=(front?13:0);j++)for(let i=-60;i<=60;i++){
    const d=hypot(i,j*5)-r;
    if(abs(d)>thick*1.6+.4)continue;
    const side=i/r,arc=.68+.32*cos(side*13-q*8+Math.sign(j));
    const a=fade*(1-smooth(.72,1.07,abs(d)/thick))*(1-smooth(arc,arc+.23,q));
    if(a<=0)continue;
    const tone=d>thick*.48?3:d>-.23*thick?9:d>-.71*thick?6:4;
    dot(f,X+i,Y+j,violet[tone],a*(front?.92:.64));
    light(f,X+i,Y+j,a*25);
  }
  if(front)for(const s of [-1,1]){
    glow(f,X+s*r,Y,12,4,54*fade);
    if(q>.2)star(f,X+s*r,Y,3*fade,2*fade,fade);
  }
}

// A threaded shaft. The centre stays straight and tapers into separated glints.
// The flanking strands brighten in sequence as the pulse overtakes them.
function pillar(f,t,beat,peak){
  const a=t/T*TAU;
  for(let h=0;h<=300;h++){
    const y=Y-h,u=h/300,root=exp(-h/21),tail=smooth(.59,1,u);
    const fade=1-smooth(.6,1,u);
    const crest=bump(h-peak,18),surge=phase(h/100-t*3/T);
    const lift=bump(surge-.12,.11),width=(8.5-5.1*u+8*root)*(1+.2*beat)+1.2*lift;
    const half=width*(.2+.16*root)+.42*lift+crest;
    const halo=width*3.3+9,flow=sin(h*.058-a*4)+.6*sin(h*.19-a*5);
    const gap=smooth(.03,.27,1-tail*.91+flow*tail*.40);
    const haze=(.18+.82*fade)*(1+.5*beat+crest);
    for(let i=-floor(halo);i<=halo;i++){
      const d=abs(i),q=d/width,side=Math.sign(i);
      const x=X+i;
      if(d<halo)light(f,x,y,(23*bump(d,halo)+31*bump(d,width*1.85))*haze);
      if(q>1.6)continue;
      const fletch=q-.07*side*flow;
      if(d<=half)dot(f,x,y,violet[lift>.6||crest>.5||u<.27?11:10],gap*(1-smooth(.90,1,u)));
      else if(fletch<1.20){
        const tier=fletch<.48?8:fletch<.71?6:fletch<.98?4:3;
        const lit=round(1.3*lift+crest*1.8+beat*root);
        dot(f,x,y,violet[min(10,tier+lit)],(fletch>1?.44:.88)*fade);
      }
    }
    for(const s of [-1,1])for(let m=0;m<3;m++){
      const bend=sin(h*.049-a*(m+1)+m*2.5+s);
      const distance=width*(.6+.61*m)+bend*(.9+m*.55)+m*4*sin(u*3.14);
      const x=X+round(s*distance),run=phase(h/(37+13*m)-t/T*(4-m)+.13*s+m*.31);
      const k=fade*(m===0?.87:(.43+.52*lift)*smooth(.1,.55,run)*(1-smooth(.76,1,run)));
      if(k>.01)dot(f,x,y,violet[m===0?9:5],k);
    }
  }
  // A single highlight accelerates from the guard. A thin diamond sharpens the leading edge.
  if(peak>0){
    const u=(t/T-.22)/.42,k=smooth(0,.105,u)*(1-smooth(.86,1,u)),cy=Y-round(peak);
    if(k>.02){
      for(let h=-14;h<=14;h++){
        const edge=round((14-abs(h))*.51);
        for(const s of [-1,1])dot(f,X+s*edge,cy+h,violet[9],k*.9);
      }
      star(f,X,cy,16*k,18*k,k);
    }
  }
  glow(f,X,Y-11,42,14,64+35*beat);
  star(f,X,Y-10,18+13*beat,7+6*beat,.6+.39*beat);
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

// Heavy flecks arc back towards the floor. Pinpricks in the column lift faster
// and fade near the narrow part, leaving room for the travelling highlight.
function motes(f,t,seed){
  const rng=dice(seed,221);
  for(let i=0;i<38;i++){
    const inner=i%3===0,side=i%2?1:-1,age=phase(t/T-rng())*T;
    const life=rng.in(31,65),speed=rng.in(1.7,3.4)*(inner?1.42:1);
    const offset=inner?rng.in(2,10):rng.in(12,36),theta=rng()*TAU;
    const h=7+age*speed;
    const k=smooth(0,8,age)*(1-smooth(life-14,life,age))*(1-smooth(208,279,h));
    if(k<=0)continue;
    const x=X+round(side*(offset+sin(theta+age*.14)*3)*(1-h*.002)),y=Y-round(h);
    if(i%5===1){
      const tw=k*(.6+.4*cos(age*.38+theta));star(f,x,y,3.7*tw,5*tw,tw);
    }else{
      const n=inner?7:4;
      if(!inner&&i%3===1)dot(f,x+1,y+1,violet[6],k*.9);
      for(let j=0;j<n;j++)dot(f,x,y+j,violet[j===0?10:j<2?8:5],k*(1-j/n));
      glow(f,x,y,4,7,29*k);
    }
  }
  for(let i=0;i<10;i++){
    const age=phase(t/36-.08*2-rng.in(0,.18))*36,v=rng.in(1.8,3.1),vx=rng.in(.58,1.7);
    const k=smooth(0,3,age)*(1-smooth(.7,1,age*.115/v));
    if(k<=0)continue;
    const x=round(X+(i%2?1:-1)*(age*vx+4)),y=round(Y-2-age*(v-.115*age));
    dot(f,x,y,violet[9],k);dot(f,x,y+1,violet[5],k);
  }
}

export function render(n,seed=4){
  const t=(n%T+T)%T,age=phase(t/36-.16)*36;
  const beat=exp(-age*.205)+exp((age-36)*.92);
  const q=(t/T-.22)/.42,peak=q>0&&q<1?8+292*q*q:-90;
  const f={w:W,h:H,color:new Uint32Array(W*H),light:new Uint32Array(W*H)};
  glow(f,X,Y,70,11,83+53*beat);
  ripple(f,age,false);
  pillar(f,t,beat,peak);
  motes(f,t,seed);
  sword(f,age,beat);
  ripple(f,age,true);
  return f;
}
