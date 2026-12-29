// Eleven stars come down slantwise, one after another, where and when those of the original do. A star is a small
// four-pointed body with a sheath round it that runs out into a long tail: full behind the head, drawn thin, worn into
// strands at its end, and when the head is gone the tail still pours in after it. Each blow presses a ring out over the
// floor, throws a first spray of quick sparks, and a second of slow ones a little later that hop and roll out.
// Drawn for twice the density of cells. 75 frames of a thirtieth of a second, any of which can be asked for.
import {clamp,dice,glow,grain,keep,mix,smooth} from '../remake-1/relief-forge.js';
import {dot,over,ramp} from '../remake-2/quiet-ink.js';
import {soften} from '../remake-3/vapor-ink.js';
import {Rng} from '../../upstream/src/core/math.js';

const W=464,H=344,OX=248,OY=300,T=75,TAU=Math.PI*2,{sin,cos,floor,ceil,max,min,abs,PI,hypot,atan2}=Math,N=11,SPREAD=46,HIGH=124,SLANT=.38,TAIL=5.1,FLAT=.26;
const C=ramp('#1a0b33 #2f1460 #4f2296 #7436cc #9a55ea #bd83fa #dcb4ff #f1ddff #ffffff'),V=[126,64,222],P=[176,112,248];

const setup=keep(seed=>{
  // The draw of the original, number for number: places, order, heights, times.
  const R=new Rng(seed),xs=Array.from({length:N},(_,i)=>-SPREAD+((i+R.range(.2,.8))*2*SPREAD)/N);
  for(let i=N-1;i>0;i--){const j=R.int(0,i);[xs[i],xs[j]]=[xs[j],xs[i]];}
  const stars=xs.map((x,i)=>{const y=R.range(-3,2),h=HIGH*R.range(.85,1);return {x:OX+x*2,y:OY+y*2,sx:OX+(x-h*SLANT)*2,sy:OY+(y-h)*2,t0:(.04+i*.105+R.range(0,.05))*30,long:R.range(.3,.4)*30,big:R.chance(.35),ph:R.range(0,TAU)};});
  const D=dice(seed,131);
  for(const s of stars){
    s.hit=s.t0+s.long;s.way=atan2(s.y-s.sy,s.x-s.sx);s.u=D()*256;s.v=D()*256;
    s.dust=Array.from({length:s.big?15:11},()=>({q:D.in(.08,.94),off:D.in(-4,4),vx:D.in(-.5,.5),vy:D.in(-.1,.55),life:D.in(11,23),r:D()<.34?D.in(2,3.8):0,c:D()<.5?7:D()<.5?6:5,ph:D()*TAU}));
    // Quick ones leave with the blow and are thin; slow ones are thrown up after them and come down to hop.
    s.sparks=Array.from({length:s.big?25:16},(_,i)=>{const late=i%5>2,a=D.in(-1.28,1.28)+.12,v=late?D.in(1.7,3.4):D.in(3.4,8.2);return {late,at:late?D.in(1.6,5):D.in(0,.7),vx:sin(a)*v*(late?.62:1),vy:-cos(a)*v*(late?1.12:.9)-.5,life:late?D.in(16,27):D.in(7,14),fat:late?D()<.45:D()<.3,floor:D.in(-3,5)};});
    s.spikes=Array.from({length:s.big?7:5},(_,i)=>({a:-PI/2+((i+.5)/(s.big?7:5)-.5)*2.7+D.in(-.16,.16),l:D.in(10,24)*(s.big?1.2:.9)}));
  }
  return {stars};
});
const at=(s,n)=>{const q=clamp((n-s.t0)/s.long),e=q*(.35+.65*q);return [mix(s.sx,s.x,e),mix(s.sy,s.y,e),q];};

// The tail lies along the way the head has come. Two sheaths and a thread of light, each spent sooner than the one outside it.
function tail(out,s,n){
  const from=max(s.t0,n-TAIL),[hx,hy]=at(s,n),[ex,ey]=at(s,from),l=hypot(hx-ex,hy-ey);
  if(l<1.5)return;
  const c=(hx-ex)/l,d=(hy-ey)/l,full=s.big?6.2:4.5,young=smooth(0,4,n-s.t0),left=1-smooth(0,TAIL,n-s.hit),w=full+2,x0=floor(min(hx,ex)-w),x1=ceil(max(hx,ex)+w),y0=floor(min(hy,ey)-w),y1=ceil(max(hy,ey)+w);
  for(let y=max(0,y0);y<=min(H-1,y1);y++)for(let x=max(0,x0);x<=min(W-1,x1);x++){
    const X=x+.5-hx,Y=y+.5-hy,back=-(X*c+Y*d),u=back/l;
    if(u<-.03||u>1)continue;
    // It sways a little, more toward its end, and carries streaks that run back along it.
    const across=Y*c-X*d-1.7*u*sin(u*7-n*.9+s.ph),run=grain(back*.55+n*13+s.u,across*9+s.v),half=full*(u<.05?.75+5*u:1)*(1-clamp(u))**1.25*(.62+.38*young)*(.55+.45*left)+.5,e=abs(across)/half;
    const wear=e+(run-.5)*(.35+1.3*u);
    if(wear>=1||u>.55&&run<(u-.55)*1.1)continue;
    const heat=(1-wear)*(1.15-u*.95),k=heat>.86?8:heat>.68?7:heat>.5?6:heat>.33?5:heat>.18?4:heat>.07?3:2;
    over(out.color,y*W+x,C[k],clamp((k<4?.7:k<5?.86:1)*(1.25-u*.75)));
  }
  for(let u=.06;u<.9;u+=.13)glow(out,hx-c*l*u,hy-d*l*u,(s.big?17:13)*(1-u)+4,P,.12*(1-u)*left);
}
// The head: four points, the one behind drawn out, its faces lit from in front. It turns a little as it falls.
function head(out,s,n){
  const [x,y]=at(s,n),r=(s.big?11:8)*(.7+.3*smooth(0,3,n-s.t0)),turn=.34*sin(n*.55+s.ph),R=ceil(r*1.7),c=cos(s.way),d=sin(s.way);
  for(let j=-R;j<=R;j++)for(let i=-R;i<=R;i++){
    const a=i*c+j*d,b=j*c-i*d,p=a*cos(turn)+b*sin(turn),q=b*cos(turn)-a*sin(turn),e=(abs(p)/(r*(p<0?1.45:.95)))**.62+(abs(q)/(r*.98))**.62;
    if(e>1)continue;
    const face=(p>0)===(q>0),k=e<.4?8:e<.62?(face?7:6):e<.84?(face?6:5):face?4:3;
    dot(out,x+i,y+j,C[k]);
  }
  glow(out,x,y,s.big?36:27,P,.44);glow(out,x,y,9,[214,178,255],.12);
}
// The blow, seen on the floor. `far` draws the half behind it, so that what stands there comes between.
function ring(out,s,t,far){
  const reach=s.big?50:38;
  for(const [late,part,thick] of [[0,1,1],[3.2,.62,.55]]){
    const k=(t-late)/(late?11:14);
    if(k<=0||k>=1)continue;
    const r=6+(reach*part-6)*(1-(1-k)**3),w=max(1.1,5.2*thick*(1-k)**1.3),m=ceil(r*8);
    for(let i=0;i<m;i++){
      const a=i/m*TAU,q=sin(a);if(q<0!==far)continue;
      const g=grain(i/m*768+s.u,s.v+k*18);if(g<k**1.6*.95)continue;
      // The front of it stands up steep and bright, the back slopes off into violet.
      for(let e=0;e<w;e+=.5){const u=e/w,tone=(u<.25?8:u<.45?6:u<.72?5:3)-(k>.35?1:0)-(k>.65?1:0)-(far?1:0)-(late?1:0);dot(out,s.x+cos(a)*(r-e),s.y+1+q*(r-e)*FLAT-(u<.3?(1-k)*1.6*thick:0),C[max(2,tone)],clamp(1.3-k)*(1-u*.35));}
    }
  }
}
function blow(out,s,t){
  // 1. Tongues of light where it struck, up and out, gone in a few frames.
  if(t<6.5){
    const k=t/6.5,open=1-(1-clamp(t/2.2+.35))**2;
    for(const q of s.spikes){const l=q.l*open*(1-.45*k),c=cos(q.a),d=sin(q.a)*.92;for(let e=2+l*k*.75;e<l;e+=.45){const u=e/l,w=(s.big?2.5:1.9)*(1-u)**.8*(1-k*.7);for(let b=-w;b<=w;b+=.6)dot(out,s.x+c*e-d*b,s.y-1+d*e+c*b,C[u<.35&&k<.45?8:u<.6?7-(k>.5?1:0):5-(k>.5?1:0)]);}}
    const r=(s.big?7:5.4)*(1-k)**.8;for(let y=-ceil(r);y<=1;y++)for(let x=-ceil(r*1.5);x<=r*1.5;x++){const e=hypot(x/1.5,y*1.15)/r;if(e<1)dot(out,s.x+x,s.y+y,C[e<.34?8:e<.6?7:e<.8?6:4]);}
  }
  // 2. The place it struck cools from white to violet.
  const cool=1-t/22;if(cool>0)for(let x=-5;x<=5;x++){const e=abs(x)/(6*cool);if(e<1&&grain(x*9+s.u,3)>.15)dot(out,s.x+x,s.y+(abs(x)<3&&cool>.4?1:0),C[clamp(floor((1-e*.6)*cool*9),2,8)],min(1,cool*1.8));}
  // 3. Sparks: the slow ones meet the floor, lose half of what they have, and hop on.
  for(const p of s.sparks){
    let a=t-p.at;if(a<=0||a>=p.life)continue;
    const g=p.late?.34:.3,age=a/p.life;let x=s.x,vx=p.vx,vy=p.vy,y=-1;
    for(let hop=0;hop<4;hop++){const land=(-vy+Math.sqrt(vy*vy+2*g*max(0,p.floor-y)))/g;if(a<land||hop===3){x+=vx*a;y=min(p.floor,y+vy*a+.5*g*a*a);vy+=g*a;break;}a-=land;x+=vx*land;y=p.floor;vy=-(vy+g*land)*.46;vx*=.66;if(abs(vy)<.35){x+=vx*a*.5;vy=0;break;}}
    const v=hypot(vx,vy),l=p.late?min(3,v*.7):min(9,v*1.5),k=age<.3?8:age<.55?7:age<.78?5:4;
    for(let e=0;e<=l;e+=.7){const u=e/(l+.01);dot(out,x-vx/(v+.01)*e,s.y+y-vy/(v+.01)*e,C[max(3,k-floor(u*3.4))],(1-u*.5)*(1-smooth(.8,1,age)));}
    if(p.fat){dot(out,x+1,s.y+y,C[max(3,k-1)],1-smooth(.75,1,age));dot(out,x,s.y+y+1,C[max(3,k-2)],1-smooth(.75,1,age));}
  }
}

export function render(n,seed=13){
  n=floor(n);
  const out={w:W,h:H,color:new Uint32Array(W*H),light:new Uint32Array(W*H)};
  if(n<0||n>=T)return out;
  const {stars}=setup(seed),lit=clamp(n/9)*(1-clamp((n-51)/21));
  for(const x of [-72,0,72])glow(out,OX+x,OY-2,80,V,.12*lit,.8);
  for(const s of stars){const t=n-s.hit;if(t>=0&&t<15)ring(out,s,t,true);}
  for(const s of stars){
    // What it sheds on its way hangs where it was shed, twinkles, and sinks a little.
    for(const q of s.dust){
      const born=s.t0+s.long*q.q,t=n-born;if(t<0||t>=q.life)continue;
      const [x0,y0]=at(s,born),k=t/q.life,x=x0+q.off+q.vx*t,y=y0+q.vy*t+q.off*.3,b=(1-k)**.7*(.7+.3*sin(t*1.3+q.ph));
      dot(out,x,y,C[k<.55?q.c:max(4,q.c-2)],clamp(b*1.3));
      if(q.r){const r=q.r*(1-k)*(.6+.4*sin(t*.9+q.ph));for(let i=1;i<=r;i++)for(const [a,c] of [[1,0],[-1,0],[0,1],[0,-1]])dot(out,x+a*i,y+c*i,C[i<2?6:4],b);glow(out,x,y,6,P,.2*b);}
    }
  }
  for(const s of stars)if(n>=s.t0&&n<s.hit+TAIL)tail(out,s,n);
  for(const s of stars){
    const t=n-s.hit;
    if(n>=s.t0&&t<0)head(out,s,n);
    if(t<0||t>32)continue;
    if(t<15)ring(out,s,t,false);
    blow(out,s,t);
    const k=clamp(1-t/9.6);glow(out,s.x,s.y-16,s.big?78:64,P,.44*k*k,.85);glow(out,s.x,s.y-4,24,[206,160,255],.26*clamp(1-t/3));glow(out,s.x,s.y-1,20,P,.24*clamp(1-t/21),.7);
  }
  soften(out,24);
  return out;
}
