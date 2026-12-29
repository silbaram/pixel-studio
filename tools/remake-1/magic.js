// 성좌의 문 · 30 Hz, 117 frames. Coordinates are on the 2x drawing grid.
// Each pass is evaluated from the original clock. Rewinding never changes a particle.
const W=400,H=440,X=200,Y=384;
const {sin,cos,PI,abs,min,max,floor,round,sqrt}=Math, TAU=2*PI;
const sat=x=>min(1,max(0,x));
function ease(x){x=sat(x);return x*x*(3-2*x);}
const ramp=(a,b,x)=>ease((x-a)/(b-a));
const rise=x=>1-(1-sat(x))**3;
function makeRand(seed) {
  let a=(seed|0)^0x718A1C;
  return ()=>{a=(Math.imul(a,1664525)+1013904223)>>>0;return a/4294967296;};
}
const rgb=hex=>((hex&255)<<16)|(hex&65280)|(hex>>>16);
const [ink,deep,shade,violet,purple,lilac,rose,pearl,white,azure,sky,mint,brass,amber,gold]=[
  0x100e30,0x21114b,0x412077,0x6033b6,0x9051f1,0xc48aff,0xf1b1ff,0xffe9ff,0xffffff,
  0x3660d3,0x59c8ff,0xb9ffff,0x985285,0xffb067,0xffebac
].map(rgb);
function brush() {
  const color=new Uint32Array(W*H),light=new Uint32Array(W*H);
  function put(x,y,c,a=1) {
    x=round(x);y=round(y);
    if(x<0||x>=W||y<0||y>=H||a<.004)return;
    const i=x+y*W;
    if(a>=.998){color[i]=0xff000000|c;return;}
    const old=color[i], b=(old>>>24)*(1-a)/255, sum=a+b;
    if(!b){color[i]=(round(a*255)<<24)|c;return;}
    const t=a/sum, s=1-t;
    color[i]=round(sum*255)<<24|round((c&255)*t+(old&255)*s)|
      round((c>>8&255)*t+(old>>8&255)*s)<<8|round((c>>16&255)*t+(old>>16&255)*s)<<16;
  }
  function aura(x,y,rx,ry,c,gain) {
    if(gain<.005||rx<1||ry<1)return;
    const u=1/rx,v=1/ry, r=c&255,g=c>>8&255,b=c>>16&255;
    const end=min(H-1,y+ry),right=min(W-1,x+rx);
    for(let j=max(0,floor(y-ry));j<=end;j++){
      const dy=(j-y)*v, m=1-dy*dy;
      for(let i=max(0,floor(x-rx)),k=j*W+i;i<=right;i++,k++){
        const dx=(i-x)*u,d=m-dx*dx;if(d<=0)continue;
        const a=d*d*d*gain,old=light[k];
        const lr=min(255,(old&255)+round(r*a)),lg=min(255,(old>>8&255)+round(g*a)),lb=min(255,(old>>16&255)+round(b*a));
        if(lr|lg|lb)light[k]=0xff000000|lr|lg<<8|lb<<16;
      }
    }
  }
  function line(x,y,u,v,c,a=1,w=1) {
    if(a<.004||w<=0)return;
    const dx=u-x,dy=v-y,len=max(1,Math.ceil(max(abs(dx),abs(dy))));
    const tall=abs(dx)<abs(dy), half=(w-1)>>1;
    for(let i=0;i<=len;i++){
      const t=i/len,xx=x+t*dx,yy=y+t*dy;
      for(let j=-half;j<w-half;j++)put(xx+(tall?j:0),yy+(tall?0:j),c,a);
    }
  }
  function poly(pts,c,a=1) {
    if(a<.004)return;
    let lo=H,hi=0;
    for(const p of pts){lo=min(lo,p[1]);hi=max(hi,p[1]);}
    const hits=[];
    for(let y=max(0,Math.ceil(lo));y<min(hi,H);y++){
      hits.length=0;
      for(let i=0,j=pts.length-1;i<pts.length;j=i++){
        const p=pts[i],q=pts[j];
        if((p[1]>y)!==(q[1]>y))hits.push(p[0]+(y-p[1])*(q[0]-p[0])/(q[1]-p[1]));
      }
      hits.sort((u,v)=>u-v);
      for(let j=0;j<hits.length-1;j+=2)
        for(let x=max(0,Math.ceil(hits[j]));x<=min(W-1,hits[j+1]);x++)put(x,y,c,a);
    }
  }
  function ring(x,y,r,h,from,to,c,a=1,w=1,tilt=0) {
    if(a<.005||abs(to-from)<.002||r<.25)return;
    const n=max(3,Math.ceil(abs(to-from)*sqrt(r)*1.2)), ct=cos(tilt),st=sin(tilt);
    let ox,oy;
    for(let i=0;i<=n;i++){
      const t=from+(to-from)*i/n,dx=cos(t)*r,dy=sin(t)*h;
      const xx=x+dx*ct-dy*st,yy=y+dx*st+dy*ct;
      if(i)line(ox,oy,xx,yy,c,a,w);
      ox=xx;oy=yy;
    }
  }
  function gem(x,y,r,h,c,a=1) {
    poly([[x,y-h],[x+r,y],[x,y+h],[x-r,y]],c,a);
  }
  function star(x,y,r,c,a=1,tall=1.42){
    if(r<.5||a<.02)return;
    if(r>3) {
      aura(x,y,2.6*r,2.6*r,c,.29*a);
      gem(x,y,.37*r,.42*r*tall,c,a);
    }
    line(x-r,y,x+r,y,c,a);
    line(x,y-r*tall,x,y+r*tall,c,a);
    if(r>2)gem(x,y,.17*r,.27*r,white,a);
    put(x,y,white,a);
  }
  return {frame:{w:W,h:H,color,light},put,aura,line,poly,ring,gem,star};
}

// Engraved on the ground plane. The two pen tips travel in opposite directions.
// The stars are drawn chord by chord; the inscription wakes after the pen passes.
function seal(b,n,power,gate) {
  const {aura,line,ring,star,gem}=b;
  const writing=rise((n+.25)/20), end=1-ramp(78,103,n);
  const q=writing*end;
  if(!q)return;
  const sy=.264,theta=n*.005,fill=ramp(4,23,n);
  const R=126+6*power, stamp=R*sy;
  aura(X,Y,R*1.45,65,purple,q*(.23+.27*power));
  for(let i=0;i<stamp;i++){
    const f=i/stamp,w=R*sqrt(1-f*f);
    for(const dir of [-1,1])line(X-w,Y+i*dir,X+w,Y+i*dir,deep,fill*end*.72);
  }
  for(let j=0;j<12;j++){
    const a0=TAU*j/12+theta, a1=a0+TAU/12-.044;
    const wake=fill*end*ramp(3,18,n);
    ring(X,Y+4,R,R*sy,a0,a1,ink,wake,4);
    ring(X,Y+3,R,R*sy,a0,a1,violet,wake,2);
    ring(X,Y+5,R,R*sy,a0+.02,a1-.07,azure,wake);
  }
  for(const side of [1,-1]){
    const start=PI/2, angle=start+side*PI*writing;
    for(const [r,c,w,dy] of [[R+2,ink,5,1],[R+1,azure,2,1],[R,lilac,2,0],[R-5,violet,2,0],[R-18,purple,2,0],[R-21,sky,1,0]]){
      ring(X,Y+dy,r,r*sy,start,angle,c,end,w);
    }
    if(writing<1)star(X+cos(angle)*R,Y+sin(angle)*stamp,7,rose,1);
  }
  for(let i=0;i<96;i++){
    const g=i*TAU/96+theta, t=sat((writing-Math.acos(sin(g))/PI)*35)*end;
    if(!t)continue;
    const pt=(r)=>[X+r*cos(g),Y+sy*r*sin(g)];
    line(...pt(R-4),...pt(R+(i%4?0:5)),i%4?lilac:pearl,t*.94);
  }
  for(let i=0;i<32;i++){
    const g=i*TAU/32+theta,s=sin(g),c=cos(g);
    const a=ramp(8+Math.acos(s)*5,16+Math.acos(s)*5,n)*end;
    if(!a)continue;
    const point=(u,v)=>[X+(R-12+v)*c-u*s,Y+((R-12+v)*s+u*c)*sy];
    if(i%4===0){
      line(...point(-8,0),...point(0,10),gold,a);
      line(...point(8,0),...point(0,10),gold,a);
      const [x,y]=point(0,0);gem(x,y,4,4,brass,a);gem(x,y,2,3,gold,a);
    }else{
      const k=i%3===1?1:-1;
      for(const [u,v,uu,vv] of [[-5,4,-5,-4],[-5,-4,4*k,2],[0,-5,0,4],[5,5,5,-3]])
        line(...point(u,v),...point(uu,vv),i%3?rose:mint,a*.86);
    }
  }
  for(let j=0;j<2;j++){
    const r=89-21*j,g0=-PI/2+theta*(j?-2:1),a=(1-j*.35)*end;
    const k=rise((n-10-j*5)/24);
    ring(X,Y,r,r*sy,g0,g0+TAU*k,j?lilac:sky,a);
    for(let i=0;i<7;i++){
      const pos=u=>[X+cos(u)*r,Y+sin(u)*r*sy];
      const p=pos(g0+3*i*TAU/7),v=pos(g0+3*(i+1)*TAU/7),s=sat(k*7-i);
      if(s>0)line(...p,p[0]+s*(v[0]-p[0]),p[1]+s*(v[1]-p[1]),j?purple:lilac,a,.9);
    }
  }
  for(let i=0;i<8;i++){
    const g=theta+i*PI/4, x=X+R*cos(g),y=Y+stamp*sin(g);
    const a=ramp(16+i*1.8,20+i*1.8,n)*end;
    if(!a)continue;
    gem(x,y,9,4,violet,a);star(x,y,3.6+1.4*cos(n*.22+i)+power*2,gold,a);
    const t=gate*(1-ramp(57,75,n));
    if(t>0)line(x,y,x,y-t*(8+13*power),i%2?sky:rose,a*t*.72);
  }
}

// Faceted suspended pieces. Keep an actual dark face next to the lit bevel.
function prism(b,x,y,r,h,lean,a,cool) {
  if(a<.01||h<.7)return;
  const {line,poly,aura}=b;
  const l=[x-r,y], t=[x+lean,y-h], m=[x-r*.18,y-h*.10], rr=[x+r,y],d=[x-lean*.56,y+h*.56];
  poly([t,rr,d,l],ink,a);
  poly([l,t,m],cool?azure:violet,a);
  poly([t,m,rr],cool?sky:lilac,a);
  poly([rr,m,d],cool?azure:shade,a);
  line(...l,...t,cool?sky:rose,a);
  line(...t,...m,cool?mint:pearl,a);
  line(...rr,...d,purple,a);
  if(h>11)aura(t[0],t[1],8,12,cool?sky:purple,.38*a);
}
function petals(b,n,front,power,gate) {
  for(let i=0;i<10;i++){
    const a=(i+.3)*TAU/10-.016*n-.3*power,s=sin(a);
    if((s>=0)!==front)continue;
    const q=ramp(20+i*1.45,35+i*1.15,n)*(1-ramp(66+i*.75,84+i*.62,n));
    if(!q)continue;
    const radius=90+12*power;
    const x=X+cos(a)*radius,y=Y+s*radius*.265-(12+22*power+4*sin(n*.21+i*2))*q;
    const r=(i%2?5:7)*q,h=(i%2?9:18)*q*(1+.65*power);
    b.line(x,y+h*.75,x,Y+s*radius*.265,purple,.38*q);
    prism(b,x,y,r,h,cos(a)*h*.36,q*(.82+.18*s),i%2);
    if(i%2===0)b.star(x+cos(a)*h*.46,y-h-5,3.3,pearl,gate);
  }
}

// A suspended astrolabe. The dark disc and crescents sit behind the axial shaft.
// The two tilted orbits pass partly in front of the light.
function astrolabe(b,n,front,peak){
  const {line,ring,gem,aura,star,poly}=b;
  const birth=rise((n-48)/13), fall=ramp(68,89,n);
  const a=birth*(1-fall);
  if(!a)return;
  const x=X, y=Y-202-46*birth-13*fall;
  const r=84*birth+5*fall, speed=.016*n, outer=r*1.21;
  if(!front){
    aura(x,y,2.25*r,2.2*r,violet,.53*a);
    for(let dy=-floor(r*.79);dy<=r*.79;dy++){
      const w=sqrt((r*.79)**2-dy*dy);
      line(x-w,y+dy,x+w,y+dy,deep,a*.96);
    }
    for(const [scale,c,w] of [[.78,shade,6],[.81,purple,2],[.88,brass,1],[.952,ink,9],[1,azure,2],[1.03,lilac,1]]){
      ring(x,y,r*scale,r*scale,0,TAU,c,a,w);
    }
    // Tapering lunar horns, narrow illuminated rim and a recessed cut.
    for(const side of [-1,1]){
      for(let i=-51;i<54;i++){
        const h=i/54, outer=sqrt(1-h*h),inner=outer*(.67+.19*(h+1)/2);
        const yy=y+r*h*.72,xx=x+side*r*.74*outer;
        line(xx,yy,x+side*r*.74*inner,yy,i%7===0?azure:violet,a,2);
        line(xx,yy,x+side*r*(.74-.058*(1-h*h))*outer,yy,i>0?lilac:sky,a,2);
      }
    }
    for(let i=0;i<48;i++){
      const g=TAU*i/48-speed, s=sin(g),c=cos(g);
      const p=d=>[x+d*c,y+d*s];
      const strong=i%6===0;
      if(!strong) {
        const tip=p(r*.961);
        gem(...tip,i%2?1.3:1.9,i%2?1.3:2.8,i%2?sky:gold,a);
      }
      line(...p(r*.9),...p(strong?outer:r*.98),i%3?lilac:gold,a*(strong?1:.72));
      if(!strong)continue;
      const left=p(r*.99),tip=p(outer+5),tangent=[s*6,-c*6];
      const m=p(r*1.07);
      poly([left,[m[0]-tangent[0],m[1]-tangent[1]],tip,[m[0]+tangent[0],m[1]+tangent[1]]],brass,a);
      line(...left,...tip,gold,a,2);
      star(...tip,3.5,amber,a);
    }
    // Foreshortened constellation: broken links, never a flat opaque badge.
    for(let i=0;i<6;i++){
      const g=i*TAU/6+speed*1.25;
      const p=(u,d)=>[x+cos(u)*d*r,y+sin(u)*d*r];
      const v=p(g,.70);
      for(const d of [-1,1])line(...v,...p(g+d*PI/6,.31),i%2?lilac:azure,a*.9);
      gem(...v,2.5,4.2,pearl,a);
    }
  }
  for(const side of [-1,1]){
    const angle=side*(.41+.06*sin(n*.18)),from=front?0:PI,to=from+PI;
    const q=front?.78:1;
    ring(x,y,1.69*r,.384*r,from,to,ink,a*q*.81,3,angle);
    ring(x,y,1.69*r,.384*r,from,to,side>0?lilac:sky,a*q,1,angle);
    ring(x,y,1.52*r,.335*r,from+.35,to-.35,deep,a*.9,2,angle);
    ring(x,y,1.52*r,.335*r,from+.36,to-.36,side>0?gold:mint,a*.92,1,angle);
    for(let i=0;i<4;i++){
      const g=(n*.077+TAU*i/4+side+TAU)%TAU;
      if((sin(g)>0)!==front)continue;
      const dx=cos(g)*1.69*r, dy=sin(g)*.384*r;
      star(x+dx*cos(angle)-dy*sin(angle),y+dx*sin(angle)+dy*cos(angle),i%2?3:6,side>0?gold:mint,a);
    }
  }
  if(front) {
    star(x,y,13*a+6*peak,white,a);
    aura(x,y,82,34,rose,a*.42);
  }
}

function beam(b,n,power,peak){
  const {line,put,aura}=b;
  if(power<=0)return;
  const length=374*rise((n-45)/5), strength=(.77+.14*sin(n*.47)+peak*.62)*power;
  const shrink=ramp(70,83,n), yEnd=Y-length, y0=Y-length*shrink;
  if(length<1)return;
  const half=(y0-yEnd)*.52;
  aura(X,yEnd+half,95*strength+36,half*1.73,violet,strength*.46);
  for(let i=0;i<length;i++){
    const z=i/length;
    if(z<shrink)continue;
    const y=Y-i;
    const taper=ramp(0,.11,1-z)*ramp(-.035,.055,z-shrink);
    const k=(1+1.15*(1-z)**9+.23*sin(z*9-n*.42))*strength*taper;
    const r=18*k, x=X+2*sin(z*10+n*.62)+sin(z*28-n*.25);
    const notch=sin(z*22+n*.58)*.15;
    const dl=1+notch,dr=1-notch;
    line(x-r*1.49*dl,y,x+r*1.52*dr,y,deep,.92*taper);
    line(x-r*1.42*dl,y,x+r*1.43*dr,y,shade,.82*taper);
    line(x-r*1.21*dl,y,x+r*1.34*dr,y,violet,.86*taper);
    line(x-r*.95*dl,y,x+r*.88*dr,y,purple,.9*taper);
    line(x-r*.75*dl,y,x+r*.51*dr,y,lilac,taper);
    line(x-r*.28*dl,y,x+r*.29*dr,y,pearl,taper);
    if(z<.47||peak>.3)line(x-r*.105,y,x+r*.09,y,white,taper);
    put(x-r*1.3*dl,y,sky,taper);put(x+r*1.39*dr,y,rose,taper);
    // The narrow light owns a small part of the column. Its owner is visible even without bloom.
    if(i%8===0)aura(x,y,19*k,21,lilac,taper*.21);
  }
  for(let j=0;j<17;j++){
    const side=(j%2?1:-1),q=(j*.618+n*.034)%1;
    const dx=side*(15+(j*23)%51)*(.66+.34*strength);
    const x=X+dx, y=Y-q*length, h=18+((j*71)%102);
    if(q<shrink)continue;
    const a=power*sin(q*PI);
    line(x,y,x,max(yEnd+3,y-h),j%3?lilac:sky,a*.71,j%5?1:2);
  }
  // Two brush-like helixes alternately crossing the dark and bright sides.
  for(let j=0;j<3;j++){
    let old;
    for(let i=0;i<=166;i++){
      const u=i/166, g=u*TAU*1.46+n*.191+j*TAU/3;
      const r=(33+31*cos(u*PI)**4+11*sin(u*7+.34*n))*power;
      const x=X+cos(g)*r, y=Y-length*u+sin(g)*r*.242;
      const a=power*ramp(shrink,shrink+.064,u)*ramp(.99,.86,u);
      const w=(2.5+2.7*sin(g+.4))*a;
      if(old&&a>0){
        const [xx,yy]=old;
        if(sin(g)>-.1){
          line(xx,yy,x,y,deep,.73*a,3+round(w));
          line(xx,yy,x,y,j===0?azure:purple,a,2+round(w));
          line(xx,yy-1,x,y-1,j===0?mint:rose,a,1+round(w*.4));
          line(xx,yy+6,x,y+6,j===0?sky:lilac,a*.76);
        }else if(abs(x-X)>r*.65)line(xx,yy,x,y,azure,.8*a);
      }
      old=[x,y];
    }
  }
}

function sparks(b,n,seed){
  const rng=makeRand(seed);
  for(let i=0;i<148;i++) {
    const opening=i<42, burst=i>=42&&i<116;
    const start=opening?5+rng()*30:burst?46+rng()*12:68+rng()*11;
    const life=opening?10+rng()*16:burst?14+23*rng():21+16*rng();
    const angle=rng()*TAU, spin=(rng()-.5)*2.4, phase=rng()*9, r=rng();
    const u=(n-start)/life;if(u<=0||u>=1)continue;
    let x,y;
    if(opening){
      const rad=(90+33*r)*(1-.73*u*u);
      x=X+rad*cos(angle+spin*u);y=Y+rad*.26*sin(angle+spin*u)-u*(27+r*86);
    }else if(burst){
      const rad=(46+138*r)*rise(u);
      x=X+rad*cos(angle+u*spin*.23);
      y=Y+rad*.22*sin(angle+u*spin*.23)-4*u*(1-u)*(.21+.73*r)*168-u*104;
    }else{
      const rad=(12+88*r)*(1+.38*u);
      x=X+rad*cos(angle+.6*spin*u);
      y=Y-310*(.24+.74*r)-36*sin(PI*u)+148*u*u;
    }
    const a=ramp(0,.12,u)*ramp(1,.56,u)*ramp(116,105,n);
    const c=i%5===0?gold:i%2?sky:lilac;
    const size=(.65+.35*sin(n*.46+phase))*a;
    if(i%6===0)b.star(x,y,size*(3+4*r),c,a);
    else if(i%3===0)b.gem(x,y,1+size,1+5*size,c,a);
    else b.line(x,y,x+spin*.8,y-size*(1+8*r),c,a);
  }
}
export function render(n,seed=6){
  const b=brush();
  if(n>=116)return b.frame;
  const peak=ramp(44,47,n)*(1-ramp(47,54,n)),power=ramp(45,49,n)*(1-ramp(68,83,n));
  const gate=ramp(22,43,n)*(1-ramp(70,88,n)),focus=ramp(12,45,n)*(1-ramp(46,52,n));
  seal(b,n,power,gate);
  for(let j=0;j<2;j++){
    const u=(n-46-5*j)/20;
    if(u<=0||u>=1)continue;
    const r=30+161*rise(u), sy=.23;
    for(const [edge,c,width] of [[0,shade,4],[-2,j?lilac:sky,2],[-8,j?gold:pearl,1]]){
      b.ring(X,Y,r+edge,(r+edge)*sy,0,TAU,c,1-u**2,width);
    }
  }
  petals(b,n,false,power,gate);
  astrolabe(b,n,false,peak);
  if(focus>0){
    const y=Y-24-116*focus+12*ramp(40,45,n);
    const r=14+27*focus;
    b.aura(X,y,115*focus,100*focus,violet,.33*focus);
    for(const side of [1,-1]){
      const t=side*(.4+.33*sin(n*.141));
      b.ring(X,y,r*1.45,r*.36,0,TAU,shade,.72*focus,3,t);
      b.ring(X,y,r*1.45,r*.36,0,TAU,side===1?sky:gold,.82*focus,1,t);
      for(let j=0;j<3;j++){
        const g=n*.13+side+TAU*j/3,dx=r*1.45*cos(g),dy=r*.36*sin(g);
        b.star(X+dx*cos(t)-dy*sin(t),y+dy*cos(t)+dx*sin(t),4*focus,j%2?mint:gold,focus);
      }
    }
    for(let j=0;j<4;j++){
      let xx,yy;
      for(let i=0;i<=50;i++){
        const u=i/50,g=n*.093+PI*j*.5+2.4*u,rad=(1-u)**1.7*94;
        const x=X+cos(g)*rad,z=Y+(y-Y)*u+sin(g)*rad*.26;
        if(i)b.line(xx,yy,x,z,j%2?sky:lilac,focus*.75);
        xx=x;yy=z;
      }
    }
    prism(b,X,y,17*focus,32*focus,0,focus,true);
    b.star(X,y,13*focus,gold,focus,1.9);
    b.aura(X,y,r*.78,r*.92,azure,.36*focus);
  }
  beam(b,n,power,peak);
  astrolabe(b,n,true,peak);
  b.aura(X,Y-4,126,43,rose,.34*power+.38*peak);
  b.aura(X,Y-1,66,26,sky,.45*power);
  if(peak>0) b.star(X,Y-6,68*peak,white,peak,.42);
  petals(b,n,true,power,gate);
  sparks(b,n,seed);
  // Slow chips peel off the inscription only after the beam lets go.
  const trail=makeRand(seed+503);
  for(let i=0;i<52;i++) {
    const t=(n-76-trail()*15)/26, g=trail()*TAU, v=trail();
    if(t<0||t>=1)continue;
    const r=119*(1-t*.46), x=X+r*cos(g+.4*t), y=Y+r*.26*sin(g+.4*t)-t*(24+74*v);
    const alpha=sin(PI*t)*ramp(116,107,n);
    if(i%7===0)b.star(x,y,4*alpha,i%3?sky:gold,alpha);
    else b.gem(x,y,1+alpha,2+v*4*alpha,i%2?purple:lilac,alpha);
  }
  return b.frame;
}
