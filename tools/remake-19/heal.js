// A wave of spring light. Ground coordinates use a 5:1 foreshortening.
// The moving edge and the germination clock are inverses of one another.
import {clamp,dice,glow,keep,mix,smooth} from '../remake-1/relief-forge.js';
import {dot,over,ramp} from '../remake-2/quiet-ink.js';

const {sin,cos,sqrt,hypot,atan2,min,max,round,floor,ceil,abs,PI}=Math;
const W=512,H=272,X=256,Y=208,R=208,TAU=PI*2;
const C=ramp('#082b28 #11543a #17774a #249947 #54c550 #92e368 #c9fa90 #e2ffb7 #fbffe1 #ffffff');
const jade=[84,216,78],gold=[232,255,147];
const out=t=>1-(1-clamp(t))**3;
const passed=d=>9+30*(1-Math.cbrt(1-clamp(d/R)));
const plan=keep(seed=>{
  const rnd=dice(seed,1903),phase=rnd()*TAU;
  // The small signs may overlap in depth. Separate the larger signs in
  // projection so the far row can rise between the ones in front.
  const sites=[];
  for(let j=0;j<26;j++){
    const big=j<10,L=big?rnd.in(8,11):rnd.in(3.3,5.4);
    let best,score=-1;
    for(let i=0;i<18;i++){
      const a=TAU*rnd(),d=R*sqrt(rnd.in(.047,.93)),x=cos(a)*d,z=sin(a)*d;
      const rise=rnd.in(37,71)*(big?1:.84),y=z*.2-rise;
      let space=hypot(x,y*.55)*.65;
      for(const p of sites)space=min(space,hypot(p.x-x,p.z*.2-p.rise-y)-p.L);
      if(space>score){best={x,z,d,rise};score=space;}
    }
    sites.push({...best,L,big,start:passed(best.d)+rnd.in(.25,2),life:rnd.in(28,40),a:rnd()*TAU});
  }
  const grains=Array.from({length:74},(_,i)=>{
    const a=TAU*(i+rnd())/74,d=R*rnd.in(.36,1);
    return {a,d,start:passed(d),speed:rnd.in(.45,1.5),life:rnd.in(13,33),q:rnd()};
  });
  const sparks=Array.from({length:21},(_,i)=>({
    a:TAU*(i+rnd())/21,speed:rnd.in(2.8,6.9),life:rnd.in(15,31),lean:rnd.in(-1,1)
  }));
  return {phase,sites:sites.sort((a,b)=>a.z-b.z),grains,sparks};
});

function glint(f,x,y,r,t=1){
  if(r<.5||t<=0)return;
  for(let i=-floor(r);i<=r;i++){
    const a=abs(i)/(r+.1);
    dot(f,x,y+i,C[a<.42?9:6],t*(1-.5*a));
    if(i&&a<.82)dot(f,x+i,y,C[a<.4?8:5],t*(1-.6*a));
  }
  if(r>3)glow(f,x,y,2*r,gold,.26*t);
}

// A bevel on the top and left catches the light before the face does.
// The lower edge stays green on both backgrounds.
function cross(f,x,y,r,tilt,shine,alpha){
  if(r<1||alpha<=0)return;
  const c=cos(tilt),s=sin(tilt),b=max(1.1,r*.37),lim=ceil(r+3);
  glow(f,x,y,r*2.45,jade,alpha*(.19+.10*shine));
  for(let j=-lim;j<=lim;j++)for(let i=-lim;i<=lim;i++){
    const u=i*c+j*s,v=j*c-i*s,small=min(abs(u),abs(v)),large=max(abs(u),abs(v));
    const d=min(b-small,r-large,r+b-.14*r-large-small);
    if(d<-.96)continue;
    const light=(abs(u)>abs(v)?(r-large<b-small?-u:-v):(r-large<b-small?-v:-u))>0;
    const beam=abs((u+v)/r+1.5-3*shine);
    let tone=d<.3?0:d<1.5?(light?6:2):d<2.4?(light?8:4):v>0?5:6;
    if(d>.65&&(beam<.16||small<b*.26&&large<r*.8))tone=9;
    dot(f,x+i,y+j,C[tone],alpha);
  }
}

function ground(f,n,r,phase){
  const life=1-smooth(38,49,n),wash=1-smooth(38,59,n);
  if(wash<=0||r<=0)return;
  const rx=ceil(r+5);
  for(let j=-ceil(rx*.2)-2;j<=ceil(rx*.2)+2;j++)for(let i=-rx;i<=rx;i++){
    const x=i+.5,z=(j+.5)*5,d=sqrt(x*x+z*z),k=r-d;
    if(k< -5)continue;
    const at=(Y+j)*W+X+i,a=atan2(z,x),near=z/d;
    const fleck=.52+.24*cos(8*a-.21*n+phase)+.24*sin(15*a+.34*n);
    const age=n-passed(d),edge=k/sqrt(1+24*near*near);
    if(k>0){
      // Curl a pair of leaf veins away from each rib. The imprint stays
      // behind for a moment as the light rolls past.
      const u=d/R,leaf=cos(8*(a-.16)+.45*sin(PI*u)),ridge=abs(leaf-cos(2.9*sin(PI*u)));
      const vein=ridge<.09&&u>.07&&u<.96;
      const band=1-smooth(0,13,age),stain=.36*wash*(1-smooth(5,34,age));
      const shade=clamp((leaf+1)*.5+.13*fleck);
      if(stain>.005)over(f.color,at,C[vein?6:2+floor(2*shade)],stain*(vein?1.85:.42+shade));
      if(band>.02)over(f.color,at,C[k<10?5:3],band*.23*(1+fleck));
    }
    if(life<=0)continue;
    const width=1.45+2.6*fleck+.85*near+2*(1-r/R);
    if(edge>=-1.05&&edge<width){
      const h=edge/width;
      let tone=edge<0?2:edge<1.03?8:h<.56?6:h<.8?4:2;
      if(edge>0&&fleck>.76&&h<.58)tone=9;
      over(f.color,at,C[tone],life*(edge<0?.68:.93)*(.91+.09*near));
    }else if(abs(edge-width-2)<.63&&fleck>.53&&k<.53*r){
      over(f.color,at,C[6],.78*life);
    }
  }
  if(life<=0)return;
  glow(f,X,Y,r+18,jade,.11*life,.22);
  for(let i=0;i<14;i++){
    const a=i*TAU/14+(i%2?1:-1)*(.024*n+phase*.1);
    const x=X+r*cos(a),y=Y+r*sin(a)*.2;
    const g=.5+.5*cos(1.7*i+n*.48);
    glow(f,x,y,18+6*g,jade,.32*life*smooth(0,72,r),.42);
    glint(f,x,y,1+g*3,life*smooth(0,51,r));
  }
}

// A pair of leaves grows outwards from the passing wave. The bent tips
// unfurl after the root and fold down as the last motes leave.
function sprout(f,x,y,h,side,roll,alpha){
  if(h<1)return;
  // Invert the local rotation at pixel centres, leaving no holes in the fold.
  const a=.43+.25*sin(roll),c=cos(a),s=sin(a),end=ceil(h+1);
  for(let j=-end;j<=1;j++)for(let i=-2;i<=end;i++){
    const u=(i*c-j*s)/h;
    if(u<0||u>1)continue;
    const w=(.14+.053*cos(roll))*h*sin(PI*u)**.8;
    const v=i*s+j*c+h*.164*sin(PI*u);
    if(abs(v)>w+.4)continue;
    const tone=abs(v)<.58?7:v<0?(v<-.78*w?6:4):v>.55*w?0:2;
    dot(f,x+i*side,y+j,C[tone],alpha);
  }
}
function rise(f,n,p){
  const age=n-p.start,t=age/p.life;
  if(t<=0)return;
  const x=X+p.x,y=Y+p.z*.2;
  const k=out(t),sway=sin(t*4+p.a);
  const u=x+5*sway*k,v=y-2-p.rise*k;
  // A few flecks from the large signs rise on the last updraft.
  if(p.big&&t>.84){
    const start=p.start+p.life*.84,age=n-start;
    const life=75+9*(.5+.5*cos(3*p.a))-start;
    if(age<life){
      const q=age/life,a=sin(q*PI)**.72;
      const px=x+5*sin(3.36+p.a)+q*(16*sin(p.a)+6*sin(age*.21));
      const py=y-p.rise-4-37*q*(1.55-.55*q);
      glint(f,px,py,1.4+.65*cos(.27*age+p.a),a);
      glow(f,px,py,7,jade,.21*a);
    }
  }
  if(t>1.24)return;
  const fade=1-smooth(.65,1,t);
  if(p.big&&fade>0){
    glow(f,x,y,22,jade,.3*fade,.33);
    const h=out(t*3.2)*fade;
    for(let j=0;j<3*h;j++)dot(f,x,y+j,C[3],fade);
    for(const side of [1,-1]){
      const size=(15+4*side*sin(p.a))*h;
      sprout(f,x,y,size,side,side*p.a+.7-1.5*t,fade);
    }
  }
  if(t<.48){
    const length=(y-v)*(1-t/.48);
    for(let j=0;j<length;j++){
      const w=1-j/length,xx=mix(u,x,j/(y-v));
      dot(f,xx,v+j,C[6],w*.83);
      if(p.big)dot(f,xx-1,v+j,C[3],w*.7);
    }
    if(p.big)glint(f,x,y,5*(1-t/.48));
  }
  // A sprung overshoot and a slow drift, then the four arms peel apart.
  const swell=out(t*6)+.22*sin(PI*clamp((t-.065)*5.8));
  if(t<.92){
    const r=p.L*swell*(1-.5*smooth(.77,.92,t));
    cross(f,u,v,r,.115*sway*(1-t),clamp((t-.24)*2.2),(.84+.16*clamp(.5+p.z/200))*(1-smooth(.84,.92,t)));
    if(p.big&&t>.24&&t<.63)glint(f,u+.3*r,v-r*.91,4*sin(PI*(t-.24)/.39));
  }
  if(t>.84){
    const a=clamp((t-.84)/.4),d=p.L*(.26+1.35*out(a));
    for(let j=0;j<4;j++){
      const g=j*PI*.5+.34*a;
      glint(f,u+cos(g)*d+4*a*sway,v+sin(g)*d-13*a,1.1+(1-a)*p.L*.17,1-a);
    }
  }
}

function fountain(f,n,S){
  if(n<=10){
    const t=n/10;
    for(const s of S.sparks){
      const u=clamp(t*1.25+.17*s.lean),r=(1-u*u)*(51+4*s.speed);
      if(r<1)continue;
      const a=s.a+u*.75;
      for(let j=0;j<=7;j++){
        const d=r+j*1.7;
        dot(f,X+cos(a)*d,Y-5+sin(a)*d*.2-(1-u)*s.speed,C[j?5:8],(.32+.65*t)*(1-j/8));
      }
    }
    glint(f,X,Y-5,4+12*t**3);
    glow(f,X,Y-6,19+24*t,jade,.22+t*.25,.76);
  }
  const t=n-9;
  if(t<0)return;
  if(t<16){
    const a=clamp(t/15),tip=Y-8-92*out(2.2*a)-20*a;
    const base=Y-4-104*clamp((a-.35)/.65)**2;
    const power=1-smooth(.57,1,a);
    for(let j=ceil(tip);j<=base;j++){
      const v=(j-tip)/(base-tip),r=(3+4*a+10*v**6)*power;
      for(let i=-ceil(r);i<=r;i++){
        const q=abs(i)/(r+.1);
        dot(f,X+i,j,C[q<.28?9:q<.56?6:q<.85?4:1],power);
      }
      if(j%9===0)glow(f,X,j,21,jade,.19*power);
      for(const side of [-1,1]){
        const x=side*(r+sin(PI*v)*(6+6*sin(v*4+side+t*.28)));
        dot(f,X+x,j,C[5],power*.88);
      }
    }
    glint(f,X,Y-6,23*(1-smooth(0,6,t)));
    glow(f,X,Y-9,72,jade,.29*power,.72);
    glint(f,X,tip,6*power);
  }
  if(t<31){
    const y=Y-9-104*out(t/10)-t*.7;
    const r=15*out(t/6)*(1-smooth(19,31,t));
    cross(f,X,y,r,0,clamp((t-8)/9),1-smooth(24,31,t));
    if(t>10&&t<20)glint(f,X-r*.27,y-r*.94,6*sin(PI*(t-10)/10));
  }
  for(const s of S.sparks){
    const q=t/s.life;
    if(q>=1)continue;
    const x=X+cos(s.a)*s.speed*t*(1-.53*q),y=Y-5-s.speed*t*(1-.38*q)+.043*t*t;
    glint(f,x,y,1.2+1.8*(.5+.5*sin(s.a+q*6)),(1-q)*.94);
  }
}

export function render(n,seed=6){
  const f={w:W,h:H,color:new Uint32Array(W*H),light:new Uint32Array(W*H)};
  if(n<0||n>=87)return f;
  const S=plan(seed);
  ground(f,n,R*out((n-9)/30),S.phase);
  for(const p of S.grains){
    const t=(n-p.start)/p.life;
    if(t<=0||t>=1)continue;
    const d=p.d+(R-p.d)*.54*out(t),a=p.a+.05*sin(t*3+p.a);
    const x=X+cos(a)*d,y=Y+sin(a)*.2*d-p.speed*p.life*t*(1.55-.44*t);
    const alpha=(1-t*t)*min(1,t*12);
    if(p.q>.73)glint(f,x,y,1+2*sin(t*PI),alpha);
    else dot(f,x,y,C[p.q>.4?7:5],alpha);
  }
  for(const p of S.sites)if(p.z<0)rise(f,n,p);
  fountain(f,n,S);
  for(const p of S.sites)if(p.z>=0)rise(f,n,p);
  return f;
}
