// Healing bloom. World coordinates are relative to the sprout at (124,216).
// Six hinged petals share the same surface from closed bud to windblown petal.
import {clamp,dice,glow,smooth} from '../remake-1/relief-forge.js';
import {dot,ramp} from '../remake-2/quiet-ink.js';

const {sin,cos,PI,abs,round,max,min}=Math, turn=2*PI;
const leaf=ramp('#102c25 #195036 #287039 #439743 #7bc449 #b2e560 #d5f784 #f6ffcb');
const pink=ramp('#622046 #922556 #b83769 #db5085 #f37da0 #ffabc0 #ffd9dd #fff5de');
const sun=ramp('#74341a #b55a17 #e88815 #ffc331 #ffe565 #fff5a1 #ffffde');
const gold=[255,199,47],mint=[130,240,51],rose=[255,116,148];
const pulse=(a,b,c,d,t)=>smooth(a,b,t)*(1-smooth(c,d,t));
function oval(f,x,y,rx,ry,pick,a=1){
  if(rx<=0||ry<=0||a<=0)return;
  for(let j=Math.ceil(y-ry);j<=y+ry;j++)for(let i=Math.ceil(x-rx);i<=x+rx;i++){
    const u=(i-x)/rx,v=(j-y)/ry,r=u*u+v*v;
    if(r<=1)dot(f,i,j,pick(u,v,r),a);
  }
}
function glint(f,x,y,r,a,tone){
  if(r<.4||a<=0)return;
  x=round(x);y=round(y);
  for(let j=-Math.floor(r);j<=r;j++){
    const b=Math.floor(.73*r*(1-Math.sqrt(abs(j)/r))**2);
    for(let i=-b;i<=b;i++)dot(f,x+i,y+j,(abs(j)+abs(i))<.35*r?sun[6]:tone,a);
  }
}
function cross(f,x,y,s,a,flash){
  const r=round(s),b=max(1,round(s*.35));
  if(r<2)return;
  for(let j=-r;j<=r;j++)for(let i=-r;i<=r;i++){
    if(min(abs(i),abs(j))>b)continue;
    const top=j===-r||(j===-b&&abs(i)>b),side=i===r||(i===b&&abs(j)>b);
    const edge=j===r||(j===b&&abs(i)>b);
    dot(f,x+i,y+j,leaf[top?6:edge?0:side?1:abs(i+j)<2||flash?5:3],a);
  }
  glow(f,x,y,2*s+6,mint,(flash ? .40 : .16)*a);
}

// The leaf opens from the midrib. Its shaded half bends under the sunlit half.
function blade(f,x,y,sign,g,bend,angle,span,half){
  if(g<.04)return;
  const L=span*g,W=half*Math.sqrt(g)*min(1,g*2);
  for(let i=0;i<=L*2;i++){
    const u=i/(2*L),w=W*sin(PI*u)**.82*(1.3-.65*u);
    const X=x+sign*(i*.5)*cos(angle),Y=y-i*.5*sin(angle)-bend*g*sin(PI*u);
    for(let j=-w;j<=w;j+=.45){
      const rib=abs(j)<.66&&u<.92,vein=(u-.20*abs(j)/W+.02)% .22<.02;
      const tone=rib?6:j>w-1?0:j<-w+.85?6:j<0?(vein?5:u<.24?3:4):(vein?3:u<.34?1:2);
      dot(f,X+sign*j*sin(angle),Y+j*cos(angle),leaf[tone]);
    }
  }
}

// View the flower from above at a tilt. Keep the opening staggered and let
// each tip rock once as it reaches the end of its travel.
function corolla(f,x,y,i,n){
  const az=i*turn/6+.34,release=51+((i*37)%100)*.165;
  const p=clamp((n-21-i%3*.64)/10),open=smooth(0,1,p)+.072*sin(p*PI);
  const size=smooth(9,20,n),s=clamp((n-release)/(min(84,release+26)-release));
  if(!size||s===1)return;
  const sway=sin(.28*n+i)*open,dx=cos(az),dz=sin(az),near=dz>0;
  const flight=1-(1-s)**2,spin=s*(i%2?4.9:-3.8),roll=s*(i%2?7:5);
  const L=(19+10*open+1.5*cos(i*7))*size*(1-.62*flight)*(1-smooth(.77,1,s));
  const W=(6+4*open)*size*(1-.56*flight)*(1-smooth(.76,1,s));
  const tilt=1.32*open+.024*sway+.09*sin(PI*p);
  const X=x+flight*dx*35+12*sin(5*s+i)*s+18*s*s;
  const Y=y-65*s-7*sin(PI*s)+flight*dz*4;
  if(L<.45)return;
  const twist=cos(spin),tw=sin(spin);
  // Sample longitudinal ridges of a cupped petal. The seam and rim have
  // separate highlights so the petals remain readable under the flash.
  for(let a=0;a<=3*L;a++){
    const u=a/(3*L),rounding=sin(PI*u),lip=u**4;
    const breadth=W*max(0,sin(PI*u**1.34))**.6;
    const radius=L*u*sin(tilt)+(1-open)*6*rounding*size;
    const rise=L*u*cos(tilt)+open*(4*rounding+4*lip+1.2*sway*u);
    for(let b=-breadth;b<=breadth;b+=.36){
      const v=b/(breadth+.0001),r=abs(v),fold=2.6*rounding*(v*v-.44*abs(v));
      const edge=breadth-abs(b)<1.2;
      const lateral=b*cos(roll),out=radius+fold*(1-open);
      const px=out*dx-lateral*dz,py=(out*dz+lateral*dx)*.68-rise*.86-fold*open+b*sin(roll)*.52;
      const hit=rounding*.72+.21*dx-.38*dz-.5*v+cos(v*9)*.18;
      let t=clamp(round(2.5+u*2.8+hit-(near?0:.75)-s*.65),1,7);
      if(v<-.58&&u>.5)t=min(7,t+1);
      if((r<.075||abs(r-.48)<.05)&&u>.2&&u<.75)t=max(1,t-1);
      if(edge)t=(v<0&&u>.48||u>.92)?(breadth-abs(b)<.46?2:7):1;
      if(u<.17)t=near?2:1;
      dot(f,round(X+twist*px-tw*py),round(Y+tw*px+twist*py),pink[t]);
    }
  }
  if(s>.55)glint(f,X,Y,4*pulse(.55,.79,.85,1,s),1,pink[6]);
}

function foot(f,n){
  const a=pulse(0,12,73,91,n);
  const w=46*a;
  oval(f,124,216,w,4*a,(x,y,r)=>leaf[r>.65?1:r>.3?3:5],a*.7);
  glow(f,124,215.5,w*1.27,mint,a*.38,.23);
  const k=clamp((n-27.9)/19);
  if(k===0||k>=1)return;
  const r=12+61*(1-(1-k)**3);
  for(let i=0;i<600;i++){
    const t=i*turn/600,arc=sin(7*t+n*.26),x=124+r*cos(t),y=216+r*.18*sin(t);
    if(arc<2*k-1.35)continue;
    dot(f,x,y,leaf[5],1-k);
    dot(f,x,y-1,sun[6],1-k*k);
    if(arc>0)dot(f,x,y-2,leaf[6],1-k);
    if(i%60===0)glint(f,x,y,3,1-k,sun[5]);
  }
}

export function render(n,seed=4){
  const f={w:248,h:240,color:new Uint32Array(248*240),light:new Uint32Array(248*240)};
  const rand=dice(seed,33);
  const grow=1-(1-clamp(n/13))**3,wilt=smooth(72,90,n);
  const h=72*grow*(1-wilt),sway=3.7*sin(n*.09)*grow,open=smooth(23,32,n);
  const stem=u=>[124+(5*sin(u*PI*1.28)+u*u*(sway+3.6))*grow*(1-wilt),216-h*u];
  const [x,top]=stem(1),y=top-5*grow*(1-wilt);
  foot(f,n);
  for(let i=0;i<10;i++){
    const vx=rand.in(-1.65,1.65),vy=rand.in(2,5.5);
    const height=n*(vy-.29*n);
    if(height>0)oval(f,124+n*vx,216-height,1.4,1.5,(u,v)=>leaf[v<0?4:1]);
  }
  // Homing pollen accelerates into the opening bud. A second wave escapes it.
  for(let i=0;i<30;i++){
    const t=turn*rand(),d=rand.in(36,66),a=(n-rand.in(10,19))/9;
    if(a>0&&a<1){
      const r=d*(1-a*a),u=t+a*.35;
      glint(f,x+cos(u)*r,y+sin(u)*r*.76,1+2*sin(a*PI),sin(a*PI),i%3?leaf[6]:sun[4]);
    }
    const k=(n-28)/rand.in(16,29),v=rand.in(27,65);
    if(k>=0&&k<1){
      const r=v*(1-(1-k)**2);
      const X=x+cos(t)*r,Y=y+sin(t)*r*.64-k*24+15*k*k;
      glint(f,X,Y,(i%5?2:5)*(1-.8*k),1-k*k,i%2?sun[5]:leaf[6]);
    }
  }
  for(let i=0;i<16;i++){
    const at=29+i*2.86,life=min(97-at,rand.in(20,34)),k=(n-at)/life;
    const u=(22+((i>>1)*19)%34+rand.in(-2,2))*(i%2?1:-1),v=6+((i*15)%44),size=rand.in(3,6.2);
    if(k<=0||k>=1)continue;
    cross(f,124+u+sin(k*5+i)*4,215-v-k*48,size*(.52+.48*sin(PI*k)),sin(PI*k)**.7,sin(14*k+i)>.8);
  }
  for(let i=0;i<53;i++){
    const t=rand.in(28,73),px=rand.in(-47,47),height=rand.in(38,92),k=(n-t)/min(98-t,rand.in(18,36));
    if(k<=0||k>=1)continue;
    const X=124+px+sin(k*5+i)*4,Y=215-height*k;
    glint(f,X,Y,i%6===0?3:1.45,sin(PI*k),i%2?sun[4]:leaf[6]);
  }

  if(h>1){
    for(let j=0;j<h;j++){
      const [cx,cy]=stem(j/h);
      for(let k=-2;k<=2;k++)dot(f,cx+k,cy,leaf[[1,5,4,3,0][k+2]]);
    }
    for(const [u,sign,at] of [[.31,-1,4],[.57,1,8]]){
      const [X,Y]=stem(u);
      const t=clamp((n-at)/10),g=(smooth(0,1,t)+.13*sin(PI*t))*(1-wilt);
      blade(f,X,Y,sign,g,4+sin(n*.16+u),1.25-.83*g+.07*sin(n*.16+sign),30,7.6);
    }
    const bud=pulse(1,7,69,82,n);
    const head=pulse(1,6,11,19,n);
    if(head>0){
      blade(f,x,top+3,-1,head,.8,1.1+.13*cos(n*.6),11,3);
      blade(f,x,top+3,1,head,1,1.25,9,3.3);
    }
    for(const dir of [-1,1])blade(f,x,top+3,dir,bud,1.2,1.21-.55*open,12,3.25);
    for(const i of [4,5,3,2,0,1])corolla(f,x,y,i,n);
    const k=pulse(22,30,64,81,n),flash=pulse(25,28,29,36,n);
    if(k>0){
      const cx=x,cy=y-4;
      // As the petals leave, the receptacle still rests on the stem.
      oval(f,cx,cy+6,5*k,4*k,(u,v)=>leaf[v>.45?1:u<0?4:2]);
      oval(f,cx,cy,8*k,6*k,(u,v,r)=>sun[r>.83?0:v>.22?1:r>.36?3:5]);
      for(let i=0;i<11;i++){
        const a=i*turn/11+.16;
        const X=cx+cos(a)*k*8,Y=cy+sin(a)*k*5-1.5*k;
        oval(f,X,Y,1.5*k,1.7*k,(u,v)=>sun[v<.1?6:2]);
      }
      glint(f,cx,cy,k*(4+2*sin(.41*n))+13*flash,1,sun[5]);
      glow(f,cx,cy,15*k,gold,.82*k);
      glow(f,cx,cy,48+27*flash,gold,(.20+.38*flash)*k);
      glow(f,cx,cy+4,24,rose,.15*k);
      for(let j=1;j<=5;j++)glow(f,x,215-j*13,32,mint,k*.088,.95);
    }
  }
  return f;
}
