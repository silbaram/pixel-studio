// Seven rays gather at one mark. All distances are measured in the 2x art grid.
// Timing in frames: open 9, hit 20, fold 61..74, lift 75..83, cool to 104.
import {clamp,dice,glow,keep,mix,smooth} from '../remake-1/relief-forge.js';
import {dot,ramp} from '../remake-2/quiet-ink.js';

const W=384,H=464,X=192,Y=408,SUN=76,T=105;
const {abs,round,min,max,cos,sin,PI,floor,hypot,sqrt}=Math,TAU=2*PI;
const C=ramp('#3b1d2a #7a3a2c #c4652e #f0a040 #ffd25e #fff0a0 #fffbe0 #ffffff');
const gold=[244,136,30],champagne=[255,221,125];
const frac=x=>x-floor(x);
const bell=(n,c,w)=>1-smooth(0,w,abs(n-c));
const windowAt=(x,a,b,c,d)=>smooth(a,b,x)*(1-smooth(c,d,x));
const plan=keep(seed=>{
  const r=dice(seed,1314),u=r.in,phase=()=>TAU*r();
  const rays=Array.from({length:7},(_,i)=>({
    side:(i-3)/3,tilt:i===3?0:u(-.013,.013),power:u(.83,1),delay:u(-.08,.08),q:phase()
  }));
  const feathers=Array.from({length:6},(_,i)=>({
    birth:23+4.8*i+u(0,2),life:u(42,51),x:u(27,85)*(i%2?1:-1),y:u(125,198),
    q:phase(),size:u(15,21),drift:u(-8,8)
  }));
  const sparks=Array.from({length:32},()=>({a:u(-1.26,1.26),v:u(5,12),life:u(11,22),wait:u(0,2)}));
  const dust=Array.from({length:162},(_,i)=>({a:phase(),x:u(-1,1),u:r(),v:u(.38,1.08),s:i%9===0}));
  const embers=Array.from({length:48},()=>({a:phase(),birth:u(20,75),life:u(12,24),v:u(18,48)}));
  return {rays,feathers,sparks,dust,embers};
});
function stroke(f,x,y,xx,yy,c,k){
  const m=max(1,Math.ceil(max(abs(xx-x),abs(yy-y))));
  for(let i=0;i<=m;i++)dot(f,round(mix(x,xx,i/m)),round(mix(y,yy,i/m)),c,k);
}
function star(f,x,y,size,k,width=.7){
  if(k<=0||size<1)return;
  glow(f,x,y,size*2.35,champagne,k*.63);
  for(let j=-floor(size);j<=size;j++){
    const a=1-abs(j)/size;
    dot(f,x,y+j,C[7],a*k);dot(f,x+j*width,y,C[7],a*k);
    if(size>5&&a>.5){dot(f,x-1,y+j,C[5],(a-.5)*k);dot(f,x+1,y+j,C[5],(a-.5)*k);}
  }
}
function fan(f,n,rays){
  if(n<9||n>83)return;
  const strength=windowAt(n,9,12,80,84);
  const lift=(Y-2)*clamp((n-75)/8)**2;
  const last=1-smooth(64,73,n);
  // Use the strongest ray rather than adding seven white lines where the fan closes.
  const field=new Float32Array(W*Y),warm=new Float32Array(W*Y);
  for(const ray of rays){
    const {side,tilt,q,power,delay}=ray,d=abs(side);
    const w=clamp((n-9-3*d)/12.6)-1;
    const open=(1+2.45*w*w*w+1.45*w*w)*(1-smooth(61.5-3*d,73.5,n));
    const slope=(.405*side+tilt)*open;
    const drop=clamp((n-9-1.8*d)/10.8);
    const reach=(Y-2)*drop*drop;
    const drawIn=1-smooth(.96,1,drop);
    const phase=frac((n-20)/18-(side+1)*.24+delay);
    for(let y=3;y<=min(Y-2-lift,reach+9);y++){
      const a=(Y-2-y)/(Y-2),h=1-a;
      const gate=strength*smooth(3,32,y)*smooth(lift-1,lift+7,Y-y);
      if(gate<=0)continue;
      const center=X+slope*(Y-2-y);
      const pulse=bell(h,phase,.21)+bell(h,phase-1,.21)+bell(h,phase+1,.21);
      const half=(2.35+a*(13-3*d))*(.86+.24*power)*(1-.63*smooth(72,82,n));
      const den=gate*power*(1-.19*d)*(.73+.31*pulse+.08*sin(q+n*.23-h*9));
      const front=bell(y,reach,20)*drawIn;
      const reachX=half*2.8;
      const drift=sin(q-n*.10+h*5);
      for(let x=max(2,floor(center-reachX));x<min(W-2,center+reachX);x++){
        const u=(x+.5-center)/half,g=abs(u),i=y*W+x;
        const ribbon=max(0,1-g*.71),v=sin(18*u+q+drift);
        const streak=bell(u,.49+.11*drift,.092)+bell(u,-.78-.07*drift,.054);
        const core=1-smooth(.35,1.43,abs(x+.5-center));
        const pane=ribbon*(.31+.16*v+.22*pulse)+.32*streak*last;
        // Fibres separate at the leading edge, then join at the ground.
        const gap=reach-y;
        const lag=clamp(g*.93+max(0,-v)*.11)*drawIn;
        const mask=mix(1,smooth(39*lag-2,51*lag+15,gap),drawIn)*smooth(2,13,min(x,W-1-x));
        field[i]=max(field[i],mask*den*(front*.61*ribbon+pane+.35*bell(u,0,.35)+.54*core));
        warm[i]=max(warm[i],mask*den*(1-g/2.8)**2);
      }
    }
    // A few grains of light run down either edge of the veil.
    for(let i=0;i<4;i++){
      const u=frac((n-i*4)/(25+i*3)+q*.91+i*.18),y=Y*u;
      const alpha=windowAt(u,.06,.16,.8,.95)*last*smooth(y,y+38,reach)*.9;
      if(alpha<=0)continue;
      const x=X+(slope+(i%2?1:-1)*(.03+.007*i))*(Y-y);
      if(x<8||x>=W-8)continue;
      stroke(f,x,y,x+3*slope,y-3,C[6],.49*alpha);
      star(f,x,y,2.6,alpha);
    }
  }
  for(let i=0;i<field.length;i++){
    const z=field[i],v=warm[i];
    if(z>.015){
      const c=z<.092?2:z<.19?3:z<.40?4:z<.63?5:z<.87?6:7;
      f.color[i]=((round(255*min(1,z*2.12))<<24)|(C[c]&0xffffff))>>>0;
    }
    if(v>.02)f.light[i]=round(81*v)|(round(53*v)<<8)|(round(26*v)<<16);
  }
  for(let i=0;i<9;i++){
    const y=44+42*i;
    if(y>Y-lift)continue;
    const radius=28+(Y-y)*.22;
    glow(f,X,y,radius,gold,.15*strength*smooth(y-32,y+45,reachAt(n))*smooth(lift,lift+53,Y-y)*(1+.22*sin(i-n*.23)),min(.61,(y-4)/radius));
  }
  function reachAt(n){return (Y-2)*clamp((n-9)/10.8)**2;}
}

// Open the solar disk first. A dark gold lining separates it from the converging light.
function sun(f,n){
  const s=smooth(0,13,n)*(1+.13*bell(n,12,6))*(1-smooth(74,85,n));
  if(s<=0)return;
  const k=windowAt(n,0,6,81,85),r=30*s,b=sin(n*.35);
  glow(f,X,SUN,69*s,champagne,k*(.46+.05*b));
  for(let i=0;i<16;i++){
    const a=n*.019+i*TAU/16,c=cos(a),p=sin(a);
    const len=(i%2===0?53:41)+3*sin(3*a+n*.24);
    for(let j=-2;j<=2;j++){
      const rad=(len-abs(j)*7)*s;
      stroke(f,X+c*r-j*p,SUN+p*r+j*c,X+rad*c,SUN+rad*p,C[j===0?6:3],k*(1-abs(j)*.33));
    }
    const rr=s*(len+4);
    if(i%2===0)star(f,X+rr*c,SUN+rr*p,s*3.4,.74*k);
  }
  const outer=Math.ceil(r*1.1);
  for(let j=-outer;j<=outer;j++)for(let i=-outer;i<=outer;i++){
    const rad=hypot(i,j)/s;
    if(rad>33)continue;
    const a=Math.atan2(j,i);
    const ring=cos(8*a+n*.045),flame=17+6*max(0,ring)**6;
    const c=rad<9?7:rad<flame?5:rad<18?4:rad<21?2:rad<23?6:rad<27?1:rad<29?3:rad<31?6:2;
    const idx=(SUN+j)*W+X+i;
    if(rad>13){
      const prior=f.light[idx],channel=shift=>round(mix(prior>>>shift&255,0x061830>>>shift&255,k));
      f.light[idx]=channel(0)|(channel(8)<<8)|(channel(16)<<16);
    }
    dot(f,X+i,SUN+j,C[c],k*(rad<18?.97:rad<27?.74:.94));
  }
  for(let i=0;i<8;i++){
    const a=TAU*i/8-n*.023;
    star(f,X+r*.83*cos(a),SUN+r*.83*sin(a),2.1*s,k);
  }
  star(f,X,SUN,(13+2*b)*s,k*.86,.83);

}
function mark(f,n){
  if(n<20||n>=104)return;
  const t=n-20,k=1-smooth(85,104,n),heat=1-smooth(74,100,n);
  const flash=bell(n,20,7)+bell(n,74,6);
  const spread=smooth(19,26,n),turn=n*.013;
  glow(f,X,Y-2,98,champagne,k*(.32+.28*flash),.33);
  glow(f,X,Y-8,68,gold,k*(.34+.12*sin(n*.28)),.8);
  // Two arcs trace the seal, meeting on the far side. The rim cools from white to red.
  for(let i=0;i<=270;i++){
    const a=i/270*TAU+PI*.5,ca=cos(a),sa=sin(a);
    if(min(i,270-i)>135*spread)continue;
    const tip=bell(min(i,270-i),135*spread,7)*(1-spread);
    const hot=heat+.18*cos(6*a-n*.19)+tip;
    const tone=hot>.94?7:hot>.71?5:hot>.45?4:hot>.2?3:2;
    const x=X+ca*52,y=Y+sa*12.48;
    dot(f,x,y+2,C[0],.84*k);dot(f,x,y+1,C[2],.89*k);
    dot(f,x,y,C[tone],k);
    dot(f,X+ca*35,Y+sa*8.4+1,C[1],k*.86);
    dot(f,X+ca*35,Y+sa*8.4,C[tone],k*.89);
    if(cos(12*(a-turn))>.1)dot(f,X+ca*46,Y+sa*11,C[4],k*.85);
    if(t<18||n>73&&n<89){
      const life=t<18?t/18:(n-74)/15,rr=9+83*(1-(1-life)**2);
      dot(f,X+ca*rr,Y+sa*rr*.24,C[6],1-life);
    }
  }
  for(let i=0;i<12;i++){
    const a=turn+i*TAU/12;
    if(sin(a)<cos(spread*PI))continue;
    const x=cos(a),y=sin(a)*.24;
    stroke(f,X+x*38,Y+y*38,X+x*48,Y+y*48,C[round(2+4*heat)],k);
    if(i%3===0)star(f,X+x*52,Y+y*52,4,k*heat);
  }
  star(f,X,Y-3,5+19*flash,k*min(1,flash+heat*.86),1.35);
  glow(f,X,Y-25,81,champagne,flash*.53,.54);
}
function feather(f,x,y,s,a,roll,k){
  const l=cos(a),m=sin(a);
  const w=s*.21*(.28+.72*abs(cos(roll)));
  for(let i=-2;i<s;i++){
    const u=clamp(i/s),bend=sin(u*PI)*s*.16;
    const cx=x+l*i-m*bend,cy=y+m*i+l*bend;
    const extent=w*sqrt(sin(PI*u));
    for(let j=-Math.ceil(extent);j<=Math.ceil(extent);j++) {
      if(j!==0&&(abs(j)>extent||abs(j)>.57*extent&&(i+round(abs(j)*.7))%5===1))continue;
      const c=j===0?6:j<0?5:cos(roll)<0?3:4;
      dot(f,cx-j*m,cy+j*l+1,C[2],.6*k);
      dot(f,cx-j*m,cy+j*l,C[c],k);
    }
  }
}

function airborne(f,n,layout){
  const {feathers,sparks,dust,embers}=layout;
  for(const [i,d] of dust.entries()){
    if(i<26&&n<12){
      const z=clamp(n/11),r=67*(1-z)+8;
      dot(f,X+cos(d.a)*r,SUN+sin(d.a)*r,C[6],sin(z*PI));
    }
    if(n>=74&&n<95&&i<16){
      const t=(n-74)/21;
      star(f,X+25*t*d.x,64+d.u*319-t*36,2+d.v*3,sin(PI*t));
    }
    if(n>9&&n<=83){
      const y=round(24+298*d.u+n*d.v);
      const x=round(X+d.x*(Y-y)*.42+5*sin(n*.11+d.a));
      const v=(f.light[y*W+x]&255)/100;
      const a=clamp(v*1.3)*(.64+.36*cos(n*.4+d.a));
      if(a>.05&&x>10&&x<W-10){
        if(d.s)star(f,x,y,3.7,a);
        else dot(f,x,y,C[7],a);
      }
    }
  }
  for(const s of sparks){
    const t=n-20-s.wait;
    const x=sin(s.a)*s.v,y=cos(s.a)*s.v;
    // High sideways velocities give a shorter hot trail before the ember cools.
    const life=min(s.life,(X-10)/max(.01,abs(x)));
    if(t<0||t>=life)continue;
    const u=t/life;
    const fall=t=>Y-4-t*y+.22*t*t;
    if(fall(t)>Y+4)continue;
    const a=(1-u)**.64;
    stroke(f,X+x*t,fall(t),X+x*(t-.82*a),fall(t-.82*a),C[round(7-4*u)],a);
    glow(f,X+x*t,fall(t),5,gold,a*.8);
  }
  for(const e of embers){
    const t=(n-e.birth)/e.life;
    if(t<=0||t>=1)continue;
    const x=X+cos(e.a)*48+sin(t*4)*5;
    const y=Y+sin(e.a)*12-2-e.v*t*(2-t);
    const k=sin(PI*t);
    dot(f,x,y,C[6],k);dot(f,x,y+1,C[4],k*.78);glow(f,x,y,5,gold,k*.65);
  }
  for(const m of feathers){
    const u=(n-m.birth)/m.life;
    if(u<=0||u>=1)continue;
    const roll=u*7+m.q,sw=sin(roll);
    const x=X+m.x+m.drift*u+sw*20;
    const y=m.y+u*165-6*sin(roll*2);
    feather(f,x,y,m.size,sw*.74+PI*(m.x>0?1:0),roll,windowAt(u,0,.14,.75,1));
  }
  if(n>81&&n<96)star(f,X,SUN,13*bell(n,85,11),bell(n,85,11));
}
export function render(n,seed=3){
  const f={w:W,h:H,color:new Uint32Array(W*H),light:new Uint32Array(W*H)};
  if(n<=0||n>=T-1)return f;
  const layout=plan(seed);
  fan(f,n,layout.rays);
  mark(f,n);
  sun(f,n);
  airborne(f,n,layout);
  return f;
}
