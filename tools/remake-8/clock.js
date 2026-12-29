// A pocket of stopped time. The dial is a sheet of violet glass. Its moving
// ornament freezes on the same clock as the motes. Fracture cells define both
// the cracks in the dial and the texture coordinates of the falling pieces.
import {clamp, dice, glow, keep, smooth} from '../remake-1/relief-forge.js';
import {dot, over, ramp} from '../remake-2/quiet-ink.js';

const {PI,sin,cos,abs,hypot,atan2,round,min,max,floor}=Math;
const W=392,H=272,X=196,Y=152,T=PI*2,L=62,D=2*L+1;
const ticks=[.36,.46,.57,.70,.85,1.03,1.24,1.49];
const violet=ramp('#100d29 #211544 #39226b #582f9c #8250cf #a96df3 #d89bff #eed4ff #fff5fe #ffffff');
const frozen=ramp('#0c1226 #17233c #243552 #374d6b #536b90 #7794b5 #a6c6dd #d8eaf5 #f8ffff #ffffff');
const lum=[145,63,255],ice=[143,199,255],white=[255,244,255];
const spring=(t,p)=>1+(p+1)*(t-1)**3+p*(t-1)**2;
const local=t=>t<.3?t:.3+1.45/2.6*(1-clamp((1.75-t)/1.45)**2.6);
const blank=(w,h)=>({w,h,color:new Uint32Array(w*h),light:new Uint32Array(w*h)});

function line(f,x,y,u,v,c,a=1){
  const steps=max(1,Math.ceil(max(abs(x-u),abs(y-v))));
  for(let j=0;j<=steps;j++)dot(f,x+(u-x)*j/steps+.5,y+(v-y)*j/steps+.5,c,a);
}
function arc(f,r,a,b,c,opacity){
  if(opacity<=0||r<1)return;
  const count=Math.ceil((b-a)*r*1.25);
  for(let i=0;i<=count;i++){
    const t=a+(b-a)*i/count;
    dot(f,X+r*cos(t),Y+r*sin(t),c,opacity);
  }
}
function star(f,x,y,r,c,a=1){
  if(r<.4||a<=0)return;
  for(let k=-floor(r);k<=r;k++){
    const strength=a*(1-abs(k)/(r+1));
    dot(f,x,y+k,c,strength);
    if(k)dot(f,x+k,y,c,strength);
  }
}

const pattern=keep(seed=>{
  const rnd=dice(seed,301),nodes=[],dust=[],motes=[];
  for(const [count,r] of [[5,8],[10,25],[16,46]]){
    const phase=rnd()*T;
    for(let j=0;j<count;j++){
      const a=phase+(j+rnd.in(-.32,.32))*T/count,d=r*rnd.in(.76,1.13);
      const x=round(d*cos(a)),y=round(d*sin(a));
      const speed=rnd.in(1.3,3.8);
      nodes.push({x,y,r:0,vx:speed*cos(a),vy:speed*sin(a)-rnd.in(1.35,3.4),
        spin:rnd.in(-.23,.23),turn:rnd.in(.09,.25),life:rnd.in(21,33),phase:rnd()*T});
    }
  }
  const owner=new Uint8Array(D*D),edge=new Float32Array(D*D);
  for(let y=-L,i=0;y<=L;y++)for(let x=-L;x<=L;x++,i++){
    let first=Infinity,second=Infinity,id=0;
    // Small notches in the fracture lines. The shard lookup uses this same map.
    const u=x+.55*sin(y*.72+x*.16),v=y+.6*sin(x*.6-y*.15);
    for(let k=0;k<nodes.length;k++){
      const n=nodes[k],d=(u-n.x)**2+(v-n.y)**2;
      if(d<first){second=first;first=d;id=k;}else if(d<second)second=d;
    }
    owner[i]=id;edge[i]=Math.sqrt(second)-Math.sqrt(first);
    const node=nodes[id];
    node.r=max(node.r,Math.ceil(hypot(x-node.x,y-node.y))+1);
  }
  for(let j=0;j<86;j++){
    const a=T*rnd(),s=rnd.in(1.2,5.6),r=rnd.in(8,49);
    dust.push({x:r*cos(a),y:r*sin(a),vx:cos(a)*s,vy:sin(a)*s-2.1,life:rnd.in(10,31),phase:rnd()*T});
  }
  for(let j=0;j<20;j++)motes.push({a:rnd()*T,r:rnd.in(69,100),w:rnd.in(1.8,3)*(j%2?1:-1),tilt:rnd.in(-.75,.75)});
  return {nodes,owner,edge,dust,motes};
});

function dial(K,hand,tc,fracture,edge){
  const face=blank(D,D),buf=face.color;
  const hour=.9-PI/2+(hand+PI/2)/12;
  const c=cos(hand),s=sin(hand),ca=cos(hour),sa=sin(hour);
  for(let y=-L,i=0;y<=L;y++)for(let x=-L;x<=L;x++,i++){
    const r=hypot(x,y);
    if(r>60)continue;
    const a=atan2(y,x),b=a+PI*2,spoke=b/(T/12),k=round(spoke);
    const da=abs(spoke-k)*T/12*r,quarter=k%3===0;
    const shine=cos(2*a+.75)+.37*cos(4*a-tc*5),lit=round(shine*1.15);
    let color=0,alpha=1;
    // Glass gradient, bevelled rings and the twelve stone settings.
    if(r<47){
      const band=x+y*.58+35-51*tc;
      color=r>42?3:r>36?2:r<12?2:1;
      alpha=.58+.33*(r/46)**2;
      if(abs(band)<5||(band>9&&band<11)){color+=2;alpha-=.06;}
      if(abs(r-35)<.54||abs(r-15)<.7){color=5;alpha=.67;}
      if(abs(r-32)<.54&&cos(12*a)<-.38){color=4;alpha=.8;}
      // Pierced rosette with a slow counter-rotating escapement.
      const gear=a-1.45*tc;
      if(abs(r-(18+(cos(gear*24)>.15?2:0)))<.7){color=5;alpha=.77;}
      if(abs(r-(24+4*cos(gear*6)))<.65){color=4;alpha=.87;}
      if(r>42&&abs(spoke*5-round(spoke*5))<.117){color=7;alpha=1;}
      if(da<1.25&&r>37){color=8;alpha=1;}
      if(da/(quarter?3.5:2.2)+abs(r-36)/(quarter?7.5:4)<1){
        color=spoke<k?8:6;alpha=1;
      }
    }else if(r<54){
      color=r<48?7:r<49.5?2:r<51?5+lit:r<53?7+lit:3;
    }else if(r<55.3)color=6+lit;
    else if(r<57.5&&da<9)color=4+lit;
    if(r>46&&da/4+abs(r-52)/(quarter?8:5)<1){
      color=da/2+abs(r-52)/4<1?8:spoke<k?6:3;
    }
    if(!color)continue;
    // Blued steel hands, the longer with an open counterweight.
    const u=ca*x+sa*y,v=ca*y-sa*x;
    if(u>0&&u<27&&abs(v)<(27-u)*.11+1){color=v<0?7:5;alpha=1;}
    if(abs(u-19)/8+abs(v)/5<1){color=abs(v)<1?9:v<0?8:6;alpha=1;}
    const p=x*c+y*s,q=y*c-x*s;
    if((p>-10&&p<43&&abs(q)<1.45)||abs(p-35)/8+abs(q)/3.6<1){
      color=q<.55?9:6;alpha=1;
    }
    if(abs(hypot(p+11,q)-3.3)<.95){color=8;alpha=1;}
    if(r<6.8){color=r>5.4?7:r>3.5?2:r>2?6:9;alpha=1;}
    if(fracture>0){
      const d=hypot(x+4,y-3);
      if(d<fracture*76+4*sin(a*7)){
        if(edge[i]<1.17){color=9;alpha=1;}
        else if(edge[i]<2.6){color=1;alpha=1;}
      }
    }
    over(buf,i,K[color],alpha);
  }
  return buf;
}

// Inverse mapping avoids holes when a shard turns. Vertical acceleration is
// shared by all pieces. Wider ones keep their markings until the last glint.
function shatter(f,glass,{nodes,owner,edge,dust},dt){
  for(let k=0;k<nodes.length;k++){
    const v=nodes[k],a=dt*v.spin,cs=cos(a),sn=sin(a),tilt=cos(v.turn*dt);
    const cx=X+v.x+v.vx*dt,cy=Y+v.y+v.vy*dt+.185*dt*dt;
    const hit=(Math.sqrt(v.vy**2+.74*(84-v.y))-v.vy)/.37;
    const since=dt-hit;
    if(since>=0 && since<7 && hit<v.life){
      const fx=X+v.x+v.vx*hit, power=(1-smooth(v.life-11,v.life,hit))*(1-since/7);
      if(power>.015){
        const height=(7-since)*since;
        for(let j=-1;j<=1;j++){
          const dx=(j*1.6+v.vx*.44)*since;
          const dy=height*(.38+.32*abs(sin(v.phase+j)));
          line(f,fx+dx,236-dy,fx+dx-1.6*j,236-.75*dy,frozen[8],power);
        }
        line(f,fx-2-since,236,fx+2+since,236,violet[6],power);
        glow(f,fx,236,24,lum,power*.4,.36);
      }
    }
    const opacity=(1-smooth(v.life-11,v.life,dt))*(1-smooth(218,240,cy));
    if(opacity<=0||abs(tilt)<.018)continue;
    const scale=(1-.43*smooth(0,23,dt))*(.3+.7*opacity),r=Math.ceil(v.r*scale);
    const flash=max(0,cos(v.phase+dt*.73))**10;
    for(let j=-r;j<=r;j++)for(let i=-r;i<=r;i++){
      const u=round(v.x+(i*cs+j*sn)/(scale*tilt)),w=round(v.y+(j*cs-i*sn)/scale);
      if(abs(u)>L||abs(w)>L)continue;
      const q=(w+L)*D+u+L;
      if(owner[q]!==k||!glass[q])continue;
      const y=round(cy)+j,x=round(cx)+i;
      if(y>236||y<1||x<1||x>=W-1)continue;
      const ix=y*W+x;
      over(f.color,ix,glass[q],opacity*(glass[q]>>>24)/255);
      if(flash>.025)over(f.color,ix,edge[q]<2?frozen[9]:violet[6],flash*opacity*.56);
    }
    if(flash>.45&&dt>2)star(f,cx,cy,flash*4,frozen[9],opacity);
  }
  for(const b of dust){
    const a=1-smooth(b.life*.38,b.life,dt);
    if(a<=0)continue;
    const x=X+b.x+b.vx*dt,y=Y+b.y+b.vy*dt+.195*dt*dt;
    const h=.5+.5*cos(b.phase+dt*.9),c=h>.6?violet[8]:violet[5];
    if(y>246||y<5)continue;
    if(y>236){
      const dy=y-236;
      line(f,x-1-dy*.3,236,x+1+dy*.3,236,c,a*(1-dy/10));
      dot(f,x,236-dy*(1-dy/10),c,a);
    }else if(dt<7)line(f,x,y,x-b.vx,y-b.vy-.39*dt,c,a);
    else star(f,x,y,1+h*2.5,c,a);
  }
}
export function render(n,seed=14){
  const f=blank(W,H);
  if(n<0||n>=106)return f;
  const t=n/30,tc=local(t),dt=n-72.6,scale=spring(clamp(t/.3),2.12);
  const state=pattern(seed),cold=t>=1.75,K=cold?frozen:violet,light=cold?ice:lum;
  let hand=-PI/2;
  for(const tick of ticks)hand+=T/12*spring(clamp((t-tick)/.07),3);
  const glass=dial(K,hand,tc,smooth(2.2,2.385,t),state.edge);
  if(dt>0){
    shatter(f,glass,state,dt);
    const q=clamp(dt/7),r=53+59*(1-(1-q)**3);
    if(q<1){
      arc(f,r,0,T,K[8],1-q);
      arc(f,r-3,0,T,violet[6],.62*(1-q));
      glow(f,X,Y,111,white,1.2*(1-q)**2);
      star(f,X,Y,48*(1-q),K[9]);
    }
    glow(f,X,Y,115,lum,.59*(1-smooth(0,16,dt)));
    return f;
  }
  const speed=clamp((1.75-t)/1.45)**1.6;
  if(t<.35){
    const q=t/.35;
    arc(f,20+61*(1-(1-q)**3),0,T,violet[8],1-q);
    star(f,X,Y,38*clamp(1-2*q),K[9]);
    glow(f,X,Y,92,lum,.86*(1-q));
  }
  if(scale<.01)return f;
  // Broken orbital markings decelerate together. Each new beat throws an
  // expanding wave which hangs in space at the same instant as the hands.
  for(let j=0;j<12;j++){
    const a=j*T/12+.65*tc,r=64*scale;
    arc(f,r,a,a+.35,K[6],.74);
    arc(f,r+3,a,a+.08,K[7],.87);
    if(j%3===0)star(f,X+r*cos(a),Y+r*sin(a),3,K[8]);
  }
  for(let j=0;j<ticks.length;j++){
    const tick=ticks[j],age=t-tick;
    if(age<0)continue;
    const q=clamp((tc-local(tick))/.31);
    if(q<1)arc(f,56+47*(1-(1-q)**3),0,T,K[6],.65*(1-q)**1.5);
  }
  function motes(front){
    for(const m of state.motes){
      const a=m.a+tc*m.w;
      if((sin(a)>=0)!==front)continue;
      for(let k=round(9*speed);k>=0;k--){
        const b=a-m.w*.012*k,x=X+m.r*scale*cos(b),y=Y+m.r*scale*(m.tilt*cos(b)+.37*sin(b));
        if(k)dot(f,x,y,K[6],.63-.06*k);
        else star(f,x,y,front?2:1,K[8],front ? .92 : .65);
      }
    }
  }
  motes(false);
  const half=round(60*scale);
  for(let j=-half;j<=half;j++)for(let i=-half;i<=half;i++){
    const u=round(i/scale),v=round(j/scale);
    if(abs(u)>L||abs(v)>L)continue;
    const p=glass[(L+v)*D+L+u];
    if(p)f.color[(Y+j)*W+X+i]=p;
  }
  for(let j=0;j<12;j++){
    const a=T*j/12,r=52*scale;
    glow(f,X+r*cos(a),Y+r*sin(a),29,light,(j%3 ? .25 : .55)*scale);
  }
  glow(f,X,Y,94*scale,light,cold ? .14 : .29);
  const x=X+41*scale*cos(hand),y=Y+41*scale*sin(hand);
  for(const tick of ticks){
    const beat=clamp(1-(t-tick)/.15);
    if(t<tick||!beat)continue;
    star(f,x,y,8*beat,K[9]);
    glow(f,x,y,38,light,.8*beat);
  }
  motes(true);
  const freeze=clamp(1-(t-1.75)/.21);
  if(cold&&freeze){
    glow(f,X,Y,112,white,1.22*freeze**2);
    arc(f,54+49*(1-freeze),0,T,K[9],freeze);
    star(f,X,Y,34*freeze,K[9]);
  }
  if(n>=67)glow(f,X-4,Y+3,65,ice,.42*smooth(66,73,n));
  return f;
}
