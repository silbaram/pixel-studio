// Coin collect. Positions in twice the source resolution. The fountain, the
// pull into the counter and the score all share one arrival time per coin.
import {clamp,dice,glow,keep,mix,smooth} from '../remake-1/relief-forge.js';
import {dot,ramp} from '../remake-2/quiet-ink.js';

const W=352,H=232,X=120,G=204,Y=172,TX=244,TY=50;
const POP=9,FLY=17.4,GAP=2.25,TRIP=8.4,FOLD=60;
const {sin,cos,PI,abs,round,floor,min,max,hypot}=Math,turn=2*PI;
const gold=ramp('#321408 #632b08 #a6510b #d67d10 #f5ac19 #ffcf38 #ffe46a #fff3ac #fffbe3 #ffffff');
const steel=ramp('#0c0a18 #181428 #241f36 #332d48 #4d4765 #76678a #ab96a7');
const sun=[255,151,24];

function block(f,x,y,w,h,c,a=1){
  for(let j=0;j<h;j++)for(let i=0;i<w;i++)dot(f,x+i,y+j,c,a);
}
function star(f,x,y,r){
  if(r<.55)return;
  x=round(x);y=round(y);
  for(let i=-floor(r);i<=r;i++){
    const c=abs(i)<r*.53?gold[9]:gold[5];
    dot(f,x,y+i,c);
    if(abs(i)<=r*.76)dot(f,x+i,y,c);
    if(r>5&&abs(i)<r*.32){
      dot(f,x+1,y+i,gold[7]);dot(f,x-1,y+i,gold[7]);
      dot(f,x+i,y+1,gold[7]);dot(f,x+i,y-1,gold[7]);
    }
  }
  glow(f,x,y,r*1.7,sun,.48);
}

// Project a reeded cylinder about its vertical axis. The exposed side swaps
// edges every half turn. Cut the five-point stamp into the two broad faces.
function coin(f,cx,cy,r,angle,tilt,flash=0){
  const ca=cos(angle),sa=sin(angle),w=abs(ca),rim=.37*abs(sa),dir=sa*ca<0?-1:1;
  const ct=cos(tilt),st=sin(tilt),reach=Math.ceil(r*1.12);
  cx=round(cx);cy=round(cy);
  for(let j=-reach;j<=reach;j++)for(let i=-reach;i<=reach;i++){
    const x=(ct*i+st*j)/r,y=(ct*j-st*i)/r;
    if(abs(y)>1)continue;
    const side=Math.sqrt(1-y*y),edge=w*side+rim/2-abs(x);
    if(edge<0)continue;
    const u=(x+dir*rim/2)/max(.001,w),d=hypot(u,y);
    let k;
    if(edge*r<.8||abs(y)>1-.8/r)k=0;
    else if(d>1||w<.055){
      const reed=Math.floor((Math.asin(y)+1.57)*7.5);
      k=(reed%2?2:3)+(y<-.12?1:0)+(abs(y+.48)<.16?2:0);
    }else{
      const light=-u*.65-y*.76;
      const sweep=abs(u+.57*y-1.45*sin(2*angle+.45));
      if(d>.83)k=light>.3?7:light>-.38?5:3;
      else if(d>.70)k=light>.18?2:light>-.42?3:6;
      else{
        const a=abs((Math.atan2(y,u)+PI/2+turn*1.1)%(turn/5)-turn/10);
        const border=.59*.36/(.36*cos(a)+.75*sin(a));
        if(d<border)k=light>0?8:5;
        else if(d<border+.107)k=light>0?3:1;
        else k=light>.2?5:4;
      }
      if(sweep<.105&&k>3)k=min(8,k+2);
      if(k>1&&flash>.12)k=min(8,k+round(flash*1.25));
    }
    dot(f,cx+i,cy+j,gold[k]);
  }
  glow(f,cx,cy,r*1.8,sun,.14+.17*flash);
}

const plan=keep(key=>{
  const [seed,total]=key.split(':').map(Number),rng=dice(seed,2403);
  const bits=Array.from({length:22},(_,i)=>{
    const a=turn*(i+rng.in(-.24,.24))/22,s=rng.in(3.1,6.2);
    return {dx:s*cos(a),dy:s*sin(a),life:rng.in(7,16),r:i%3===0?rng.in(3,7):1.8};
  });
  const coins=Array.from({length:total},(_,i)=>{
    const p=total===1?0:2*i/(total-1)-1,launch=FLY+i*GAP;
    const lift=(i%2===0?99:63)-18*p*p+rng.in(-7,7);
    const apex=Math.sqrt(2*lift/1.38);
    return {p,launch,hit:launch+TRIP,lift,apex,dx:p*84+rng.in(-4,4),
      phase:rng()*turn,spin:rng.in(.29,.45)*(i%3===1?-1:1),tilt:rng.in(-.4,.4)};
  });
  return {bits,coins};
});
function fountain(c,n){
  const t=max(0,n-POP),u=clamp(t/c.apex),hang=max(0,t-c.apex);
  return [X+c.dx*(1-(1-u)**2.15)+3*c.p*sin(hang*.2),
    Y-c.lift*u*(2-u)+3*sin(hang*.32)*sin(c.phase+hang*.1)];
}
function position(c,n){
  if(n<=c.launch)return fountain(c,n);
  const [x,y]=fountain(c,c.launch),u=clamp((n-c.launch)/TRIP);
  // Inertia gives way to attraction. Coins further left arc higher.
  const t=u*(.16+.84*u),v=1-t,high=11+10*(c.p+1);
  return [mix(x,TX,t),y*v*v+high*2*t*v+TY*t*t];
}
function arc(f,c,n){
  if(n<=c.launch||n>=c.hit+3)return;
  const dim=clamp(1-(n-c.hit)/3),end=min(c.hit,n),start=max(c.launch,n-4.5);
  const [x0,y0]=position(c,start),[x1,y1]=position(c,end);
  const steps=Math.ceil(hypot(x1-x0,y1-y0)*2+4);
  for(let i=0;i<=steps;i++){
    const u=i/steps,[x,y]=position(c,mix(start,end,u)),a=u*dim;
    if(a<.02)continue;
    if(a>.42)dot(f,x,y+1,gold[3],a*.82);
    if(a>.66)dot(f,x,y-1,gold[6],a*.78);
    dot(f,x,y,gold[a>.6?8:5],a);
  }
  if(dim>.15){
    const [x,y]=position(c,mix(start,end,.58));
    star(f,x,y+2,3*dim);
  }
}

function burst(f,n,bits){
  const age=n-POP;
  if(age<0||age>16)return;
  for(const {dx,dy,r,life} of bits){
    const u=age/life;if(u>=1)continue;
    const t=(age+1.4)*(1-.29*u),x=X+dx*t,y=Y+dy*t*(dy>0 ? .34 : 1);
    star(f,x,y,r*(1-u*u));
  }
  const k=clamp(age/14),radius=8+71*(1-(1-k)**3);
  if(k<1){
    for(let i=0;i<480;i++){
      const a=i*turn/480;
      if(cos(a*9+.2)<k*1.8-1.15)continue;
      const x=X+radius*cos(a),y=G+.17*radius*sin(a);
      dot(f,x,y,gold[6],1-k);dot(f,x,y+1,gold[3],(1-k)*.66);
    }
    glow(f,X,G,radius,sun,(1-k)*.52,.18);
  }
  if(age<9){
    const p=age/9,r=12+38*(1-(1-p)**2);
    for(let i=0;i<300;i++){
      const a=turn*i/300;
      if(sin(7*a+.28*age)<p*2-1)continue;
      dot(f,X+r*cos(a),Y+r*sin(a)*.53,gold[6],1-p);
    }
  }
  if(age<6){
    const force=1-age/6;
    for(let j=0;j<12;j++){
      const a=turn*(j+.25)/12,L=force*(j%3===0?51:31),dx=cos(a),dy=sin(a)*.72;
      for(let i=0;i<L;i++){
        const w=3*(1-i/L);
        for(let b=-floor(w);b<=w;b++)dot(f,X+dx*i-b*dy,Y+dy*i+b*dx,gold[abs(b)<w*.64?8:5]);
      }
    }
    glow(f,X,Y,46,sun,.73*force);
  }
}

// A four-by-seven pixel typeface. Keep place values still while the changing
// digit kicks up. The row of inset notches records the exact number delivered.
const digits=[
  [6,9,9,9,9,9,6],[2,6,2,2,2,2,7],[14,3,1,7,12,8,15],[14,3,1,6,1,3,14],
  [2,6,10,10,15,2,2],[15,8,8,14,1,1,14],[6,8,8,14,9,9,6],[15,1,1,2,4,4,4],
  [6,9,9,6,9,9,6],[6,9,9,7,1,1,6]
];
function number(f,value,bounce){
  const str=String(value),scale=str.length>2?2:3,left=302-Math.ceil((str.length*5-1)*scale/2);
  for(let i=0;i<5;i++){
    block(f,left-18+i*2,TY-5+i*2,2,2,steel[6]);
    block(f,left-18+i*2,TY+3-i*2,2,2,steel[6]);
  }
  for(let z=0;z<str.length;z++){
    const digit=digits[Number(str[z])],p=10**(str.length-z-1);
    const lift=round(3*bounce*(value%p===0?1:0));
    for(let j=0;j<7;j++)for(let i=0;i<4;i++)if(digit[j]&(8>>i)){
      const x=left+(z*5+i)*scale,y=TY+j*scale-floor(3.5*scale)-lift;
      if(!(digit[j+1]&(8>>i)))block(f,x,y+scale,scale,2,gold[2]);
      block(f,x,y,scale,scale,gold[j<2?8:j<4?6:5]);
    }
  }
}

function counter(f,n,coins,from){
  const a=clamp((n-1.8)/6),z=clamp((n-FOLD)/6);
  const open=(1+(a-1)**2*(3.2*a-1))*(1-z*z*(3*z-2));
  if(open<.04)return;
  const arrived=coins.filter(c=>n>=c.hit),amount=arrived.length;
  const age=amount?n-arrived[amount-1].hit:99,bounce=clamp(1-age/4.2);
  const h=round(21*open),shine=(n-45)/8;
  for(let j=-h;j<=h;j++){
    const inset=max(0,abs(j)-h+6);
    for(let i=inset;i<120-inset;i++){
      const edge=min(h-abs(j),i-inset,119-i-inset);
      let k=edge<2?0:edge===2?(j<0?5:3):edge===3?1:j<-h+7?4:j<0?3:j<h-6?2:1;
      if(edge>3&&shine>0&&shine<1&&abs(i+j*.55+25-170*shine)<5)k=min(6,k+1);
      dot(f,220+i,TY+j,steel[k]);
    }
  }
  if(open<.68)return;
  const total=coins.length;
  for(let i=0;i<total;i++){
    const size=floor(60/total),x=302-floor(size*total/2)+size*i;
    block(f,x,TY+13,size-1,3,steel[0]);
    block(f,x,TY+13,size-1,2,i<amount?gold[5]:steel[4]);
  }
  number(f,from+amount,bounce);
  if(n>=45&&n<54)star(f,297+(n-45)*4,TY-17,sin(PI*(n-45)/9)*6);
  return true;
}
function socket(f,n,coins){
  const hit=coins.filter(c=>n>=c.hit).at(-1);
  const age=hit?n-hit.hit:99,bump=clamp(1-age/4.2);
  const radius=11+2.8*bump;
  for(let j=-15;j<=15;j++)for(let i=-15;i<=15;i++){
    const d=hypot(i,j);
    if(d<15)dot(f,TX+i,TY+j,d<14?steel[0]:steel[j<0?1:4]);
  }
  if(age<5){
    const r=13+2*age;
    for(let i=0;i<116;i++){
      const a=turn*i/116;
      if(sin(a*6)<-.45)continue;
      dot(f,TX+r*cos(a),TY+r*sin(a),gold[6],1-age/5);
    }
    glow(f,TX,TY,24,sun,bump*.39);
  }
  coin(f,TX,TY,radius,.07,.04,bump);
  for(const c of coins){
    const t=n-c.hit;if(t<0||t>7)continue;
    const a=c.phase+t*.12,r=14+t*1.35;
    star(f,TX+cos(a)*r,TY+sin(a)*r,4*(1-t/7));
  }
}
export function render(n,seed=4,count=10,from=12){
  const f={w:W,h:H,color:new Uint32Array(W*H),light:new Uint32Array(W*H)};
  n=floor(n);
  if(n<0||n>=66)return f;
  const {coins,bits}=plan(seed+':'+clamp(round(count),1,12));
  const panel=counter(f,n,coins,clamp(round(from),0,987));
  if(n<POP){
    const y=Y+3*sin(n*.3);
    for(let i=-15;i<=15;i++)for(let j=-3;j<=3;j++)if(i*i+25*j*j<225)dot(f,X+i,G+j,steel[0],.65);
    glow(f,X,G,27,sun,.36,.27);
    coin(f,X,y,14,n*7/30,-.08,clamp((n-6)*.5));
    star(f,X-6,y-7,6*max(0,sin((n-2)*PI/4)));
    for(const s of [-1,1])star(f,X+s*21*cos(.23*n),y+s*6*sin(.23*n),2.5);
  }else{
    burst(f,n,bits);
    for(const c of coins)arc(f,c,n);
    for(const c of coins){
      if(n>=c.hit||n===POP)continue;
      const [x,y]=position(c,n),t=n-POP;
      const u=clamp((n-c.launch)/TRIP);
      const r=(6+4*smooth(0,4,t))*(1-.26*u*u);
      const angle=c.phase+t*c.spin,tilt=c.tilt+sin(t*.24)*.22-u*.52;
      coin(f,x,y,r,angle,tilt,.48*u);
      if(t>=c.apex&&n<c.launch&&abs(cos(angle))>.72)star(f,x-r*.5,y-r*.6,4*max(0,sin(t*.78+c.phase)));
    }
  }
  if(panel)socket(f,n,coins);
  return f;
}
