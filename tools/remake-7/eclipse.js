// Eclipse. Fixed occulting disc, streams of pearl light above the two limbs.
// All oscillations use whole harmonics of the four-second sky cycle.
import {clamp,dice,glow,grain,keep,smooth} from '../remake-1/relief-forge.js';
import {dot,over,ramp} from '../remake-2/quiet-ink.js';

const {cos,sin,abs,floor,max,min,sqrt,PI}=Math;
const W=320,H=288,X=160,Y=144,R=38,T=2*PI,A=-.72;
const sky=ramp('#06040b #0e0820 #150c26 #23113f #342056 #5a4f8a');
const silk=ramp('#33105c #461a84 #662ab4 #8445ce #9d5cec #b487ec #cfa6ff #daceff #e6defa #f6eaff #fffaf2 #ffffff');
const star=ramp('#5a4f8a #a99be0 #e6defa #fffaf2');
const landscape=keep(seed=>{
  const rnd=dice(seed,76),jets=[],stars=[],arches=[];
  // A fan narrows to its cusp; neighbouring fans part at different heights.
  for(const side of [0,PI]){
    for(const [i,b] of [-1.22,-.97,-.71,-.39,-.15,.17,.42,.76,1.09,1.39].entries()){
      const a=side+b+rnd.in(-.08,.08),p=rnd.in(0,T);
      jets.push({a,p,length:(12+78*abs(cos(a))**3)*rnd.in(.64,1.05),width:rnd.in(.105,.195),
        k:i%3+1,bend:rnd.in(-.14,.14)-b*.34,gain:rnd.in(.64,1.06)});
    }
  }
  for(let i=0;i<22;i++)arches.push({a:(i+rnd())*T/22,p:rnd()*T,k:i%3+1,
    height:rnd.in(3,10)*(i%4===1?1.33:1),wide:rnd.in(.065,.19)});
  for(let i=0;i<53;i++){
    const x=rnd.in(5,W-5),y=rnd.in(5,H-5);
    if((x-X)**2+(y-Y)**2>84**2)stars.push({x,y,k:1+i%4,p:rnd()*T,large:i%6===0});
  }
  return {jets,stars,arches};
});
function corona(f,t,{jets,arches}){
  const density=new Float32Array(W*H);
  function touch(x,y,p){
    const i=floor(y)*W+floor(x);
    if(p>density[i])density[i]=p;
  }
  // Pressure travels from each pair of footpoints out to the tip.
  // The core and the frayed edges of a streamer move at different speeds.
  for(const {a,p,length,width,k,bend,gain} of jets){
    const len=length*(1+.076*sin(k*t+p)+.04*cos(t)),root=a+.026*sin(t+p);
    for(let s=0;s<len;s+=.48){
      const u=s/len,r=R+s,wave=sin(k*t+p-u*6),curl=bend*u*(1.65-.65*u)+.053*u*wave;
      const mid=root+curl,wide=(.75+width*R*(1-u)**1.64*(1+.17*wave)+.84*sin(u*PI))/r;
      // The outer wisps lag behind the brighter arc. Their opening
      // angle is proportional to their distance from the limb.
      for(const sign of [-1,1]){
        const tail=mid+sign*(wide*1.18+.063*u*sin(p+sign)+.08*sin(u*PI+sign*.4));
        const strength=(1-u)**.68*(.62+.17*cos(8*u-k*t+p+sign))*gain;
        touch(X+r*cos(tail),Y+r*sin(tail),strength);
      }
      const dim=(1-u)**.63*(.83+.16*cos(12*u-k*t+p))*gain;
      for(let j=-18;j<=18;j++){
        const v=j/18,q=mid+wide*v,dist=abs(v);
        const streak=grain(p*6+v*5+wave*.34,2.3*u+cos(p+t)*.37);
        const fold=(1-dist*dist)*(.48+.82*streak)+.63*max(0,1-abs(v-.44*wave)*7);
        touch(X+r*cos(q),Y+r*sin(q),dim*fold);
      }
    }
  }
  // Closed loops of plasma straddle the bright, jagged inner corona.
  for(const {a,p,k,height,wide} of arches){
    const h=height*(1+.22*sin(k*t+p)),way=a+.027*cos(t+p);
    for(let j=0;j<3;j++){
      for(let i=0;i<=96;i++){
        const u=i/96,z=PI*u,q=way+cos(z)*wide*(1-j*.095)+.054*sin(z)*sin(p+t);
        const r=R+h*sin(z)*(1-j*.099);
        const power=(.37+.14*cos(2*z-k*t+p))*(1-j*.14);
        touch(X+r*cos(q),Y+r*sin(q),power);
      }
    }
  }
  const breath=1+.08*sin(t);
  glow(f,X,Y,137*breath,[123,44,203],.34,.77);
  glow(f,X,Y,79*breath,[169,155,227],.24);
  for(let y=-129;y<129;y++)for(let x=-142;x<142;x++){
    const i=(Y+y)*W+X+x,r=sqrt((x+.5)**2+(y+.5)**2),d=r-R;
    if(d<0||d>28&&!density[i])continue;
    const a=Math.atan2(y+.5,x+.5),g=grain(15*cos(a)+d*.14+cos(t),15*sin(a)+.67*sin(2*t+3*a));
    const needle=.5+.5*sin(56*a+3*sin(9*a+t)+.27*d);
    const fringe=clamp(1-d/((11+8*g+4*needle)*breath))**1.6*(.91+.18*needle);
    const hot=.5+.5*cos(a-A);
    const heat=fringe*.67+density[i]*(.29+.5*smooth(1,19,d));
    const light=heat*(.91+.08*hot+.12*(g-.45));
    if(d<1.08+.5*hot+.35*sin(a*13+t))f.color[i]=silk[hot>.74?11:9];
    else if(light>.052)over(f.color,i,silk[floor(clamp(11*light,0,10))],smooth(.04,.4,light)*.93);
  }
}
// Baily's beads are fixed to the lunar limb. Only the exposed light varies.
function diamond(f,t){
  const k=.75+.25*sin(2*t+1),bx=X+(R+.8)*cos(A),by=Y+(R+.8)*sin(A);
  for(let j=-4;j<=4;j++){
    const a=A+j*.105,b=1.1+.45*cos(j*8+t);
    if(j&&j!==-2){
      const x=X+cos(a)*(R+1),y=Y+sin(a)*(R+1);
      glow(f,x,y,8*b,[210,175,246],.41*k);
      for(let i=-2;i<3;i++)dot(f,x+cos(a)*.9*b+i*sin(a),y+sin(a)*.9*b-i*cos(a),star[3],clamp(1-.28*abs(i)));
    }
  }
  glow(f,bx,by,55*k,[202,167,255],.59*k);
  glow(f,bx,by,20,[252,241,255],.76*k);
  for(let j=0;j<8;j++){
    const a=A+.12+PI*j/4,l=(j===0?43:j%2?17:30)*k;
    for(let d=0;d<l;d+=.55){
      const u=d/l,v=(1-u)**3*3.6*k;
      for(let i=-floor(v);i<=v;i++)dot(f,bx+cos(a)*d-sin(a)*i,by+sin(a)*d+cos(a)*i,
        silk[u<.51?11:u<.72?9:6],1-u*u);
    }
  }
  for(let y=-7;y<=7;y++)for(let x=-7;x<=7;x++){
    const d=sqrt(x*x+y*y);
    if(d<6.4*k)dot(f,bx+x,by+y,silk[d<3.8*k?11:9]);
  }
}
function occult(f){
  for(let y=-R;y<R;y++)for(let x=-R;x<R;x++){
    const r=sqrt((x+.5)**2+(y+.5)**2);
    if(r>=R)continue;
    const i=(Y+y)*W+X+x;
    // A hint of earthshine only on the left. The disc blocks all backlight.
    const d=R-r,edge=max(0,-x/R-.18*y/R);
    const v=1-d/(1+6*edge);
    f.color[i]=sky[v>.82?4:v>.63?3:v>.34?2:v>0?1:0];
    f.light[i]=0;
  }
}
export function render(n,seed=3){
  const f={w:W,h:H,color:new Uint32Array(W*H),light:new Uint32Array(W*H)};
  const t=((floor(n)%120+120)%120)*T/120,s=landscape(seed);
  for(const {x,y,k,p,large} of s.stars){
    const v=(.5+.5*sin(k*t+p))**1.8;
    if(v<.02)continue;
    dot(f,x,y,star[floor(v*3)],v);if(v>.67)dot(f,x+1,y,star[1],(v-.67)*2.4);
    if(large&&v>.6){
      glow(f,x,y,5,[157,136,254],v*.32);
      for(const d of [-1,1]){
        dot(f,x+d,y,star[1],(v-.6)*1.75);dot(f,x,y+d,star[2],(v-.6)*1.7);
      }
    }
  }
  corona(f,t,s);diamond(f,t);occult(f);
  return f;
}
