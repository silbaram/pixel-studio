// A floating door. Everything, including the short streaks, is sampled from a
// closed 72-frame clock. The ground anchor is (152,212) on the double grid.
import {clamp,dice,glow,smooth} from '../remake-1/relief-forge.js';
import {dot,over,ramp} from '../remake-2/quiet-ink.js';

const C=ramp('#100a26 #1d103e #301758 #46218d #622cb2 #8440cf #a15bea #c188ff #dbb0ff #f6deff #fffaff');
const B=ramp('#3a268b #5a48d0 #7978ed #98a5ff #cddaff');
const tau=Math.PI*2,{sin,cos,abs,floor}=Math;
const fract=x=>x-floor(x);
const plum=[130,54,245],lilac=[197,147,255];

function glint(f,x,y,p,size){
  if(p<=0)return;
  const r=size*p;
  if(r>1.25)for(const s of [-1,1]){
    dot(f,x+s,y,C[3],p*.76);dot(f,x,y+s,C[3],p*.76);
  }
  for(let j=1;j<=r;j++){
    const v=p*(1-j/(r+1));
    dot(f,x,y-j,j===1?C[8]:C[6],v*.82);dot(f,x,y+j,j===1?C[8]:C[6],v*.82);
    if(j<r*.68){dot(f,x-j,y,C[8],v);dot(f,x+j,y,C[8],v);}
  }
  dot(f,x,y,C[10],p);
  if(r>1)glow(f,x,y,3+r*1.4,plum,p*.42);
}

function reflection(f,t,R){
  glow(f,152,212,76,plum,.47,.17);
  glow(f,152,211,43,lilac,.62,.12);
  // Thin, broken ripples projected onto the floor.
  for(let j=0;j<3;j++){
    const k=fract(-t/tau*2+j/3),a=(1-k)*smooth(0,.22,k);
    const r=21+47*k;
    for(let i=-Math.ceil(r);i<=r;i++){
      const u=i/r,dy=Math.sqrt(Math.max(0,1-u*u))*r*.092;
      for(const s of [-1,1]){
        const l=cos(4*u+t*2+s+j)+sin(8*u-t*3+j);
        if(l<-.8)continue;
        dot(f,152+i,212+s*dy,C[l>.32?8:5],a*.86);
      }
    }
  }
  for(let i=0;i<25;i++){
    const k=fract(R()-t/tau*2),x=R.in(-52,52),y=211+R.in(-3,3);
    const l=(1-abs(x)/54)*sin(k*Math.PI);
    for(let j=0;j<1+12*l;j++)dot(f,152+x+j-5,y,C[i%3?8:10],l*.95);
  }
}

export function render(n,seed=4){
  const w=304,h=232,f={w,h,color:new Uint32Array(w*h),light:new Uint32Array(w*h)};
  const phase=((n%72+72)%72)/72,t=-phase*tau;
  const R=dice(seed,821),offset=R.in(0,tau);
  const X=152,Y=143+sin(t)*1.6,rx=35+cos(2*t),ry=58+sin(t*2)*1.15;
  const rim=a=>1+.026*sin(3*a-2*t+offset)+.018*cos(5*a-3*t)+.009*sin(11*a+2*t);
  reflection(f,t,dice(seed,52));
  // Fold the inner ribbons into a displaced vanishing point. Separate hot
  // folds by a dark band so the mouth stays open at normal sprite scale.
  for(let y=73;y<211;y++)for(let x=108;x<=196;x++){
    const u=(x+.5-X)/rx,v=(y+.5-Y)/ry,r=Math.hypot(u,v);
    if(r>1.16)continue;
    const a=Math.atan2(v,u),d=r-rim(a),i=y*w+x;
    const px=d*Math.hypot(rx*cos(a),ry*sin(a));
    if(px>3.3)continue;
    const spark=Math.max(0,cos(2*a-4*t+.24*sin(a*3)))**3;
    const move=sin(5*a-2*t)*.7+cos(8*a+3*t)*.32;
    if(px>-4.5){
      const z=abs(px+1.05+move);
      let c;
      if(z<.95+spark*1.1)c=C[spark>.17||move>.13?10:9];
      else if(z<2.3+spark)c=move<-.55?B[3]:C[7+Math.floor(spark*2)];
      else if(px<0)c=C[4+Math.round(spark*3)];
      else c=C[3];
      over(f.color,i,c,px<1.7?1:clamp((3.35-px)*.6));
      continue;
    }
    const k=(1-r*r),du=u-.12*k,dv=v+.065*k;
    const radius=Math.hypot(du,dv),angle=Math.atan2(dv,du);
    const z=radius+.021*sin(angle*5-t*2+radius*8);
    const bend=angle-t+3.9*(z-1)+.22*sin(5*z+t)+.16*sin(angle*2-2*t);
    const wave=fract(bend*3/tau+.06*sin(3*angle-t));
    const rise=smooth(.16,.93,z),edge=smooth(.04,.35,z);
    const crest=smooth(.13,.9,wave)*(1-smooth(.92,.98,wave));
    const flicker=sin(5*bend+z*17+t*3)+cos(3*angle-4*t+z*15);
    let level=1.5*edge+rise*2.35+(1.2+2*rise)*edge*crest+.35*flicker;
    if(wave>.78&&wave<.89&&flicker>.15)level+=1.45*edge;
    if(wave<.15&&flicker<.1)level-=.9;
    if(wave>.36&&wave<.425&&cos(angle*4+z*5)>0)level+=1.2*edge;
    const shade=Math.floor(clamp(level,0,8));
    f.color[i]=sin(bend+offset)>0&&shade>=4?B[shade-4]:C[shade];
  }
  for(let j=0;j<40;j++){
    const a=tau*j/40,b=Math.max(0,cos(2*a-4*t))**4;
    glow(f,X+rx*cos(a),Y+ry*sin(a),15+6*b,plum,.13+.19*b);
  }
  // Broken strands lead alternately behind the door and out over its lip.
  for(let j=0;j<8;j++){
    const dir=j<6?1:-1;
    const a0=R.in(0,.31)+j*2.39+t*dir,span=R.in(1.15,2.94);
    const gap=R.in(3,12);
    for(let i=0;i<=160;i++){
      const k=i/160,a=a0+span*k,full=sin(k*Math.PI),r=rim(a);
      const out=gap*(1-k)**1.3+sin(3*a+t*2)*1.65-1;
      const xx=X+(rx*r+out)*cos(a),yy=Y+(ry*r+out*.73)*sin(a);
      if(yy>208)continue;
      const thick=full*(j%3===0?2.85:1.25);
      if(thick<.31)continue;
      for(let q=0;q<thick;q++){
        const c=q===0?C[j%2?7:8]:q===1?C[9]:C[5];
        dot(f,xx+q*cos(a),yy+q*sin(a),c,full*.88);
      }
    }
  }
  // Sparks accelerate as they fall inward. The tail samples the same
  // trajectory a fraction of a beat earlier than the head.
  for(let i=0;i<76;i++){
    const outer=i<35, start=R()*tau,cycles=i%4===0?2:1;
    const k=fract(phase*cycles+R()),reach=outer?R.in(1.74,2.97):R.in(.54,1.03);
    const age=smooth(0,.14,k)*(1-smooth(.74,1,k)),spin=R.in(1.4,3.4);
    if(!age)continue;
    const length=outer?(i%3===0?21:10):2;
    for(let j=length;j>=0;j--){
      const q=Math.max(0,k-j*.0022);
      const r=reach-(reach-(outer ? .91 : .11))*q*q;
      const a=start-spin*(.24*q+.76*q*q);
      const x=X+rx*r*cos(a),y=Y+(r<=1?ry*r:ry+28*(r-1))*sin(a);
      const alpha=age*(1-smooth(197,211,y));
      if(alpha<=.05)continue;
      if(j)dot(f,x,y,i%2?C[6]:B[2],alpha*(1-j/(length+1))*.72);
      else glint(f,x,y,alpha,(i%7===0?5:i%4===0?2.5:1)*(outer?1:.64));
    }
  }
  for(let j=0;j<2;j++){
    const a=2*t+Math.PI*j,r=rim(a),x=X+rx*r*cos(a),y=Y+ry*r*sin(a);
    glint(f,x,y,.92,6+2*sin(t*3+j));
    glow(f,x,y,16,lilac,.44);
  }
  return f;
}
