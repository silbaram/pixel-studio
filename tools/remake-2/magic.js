// 수직 광주 · 30 Hz, 117 frames. Coordinates are on the 2x drawing grid.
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
const [ink,deep,shade,violet,purple,lilac,rose,pearl,white,iris,lavender]=[
  0x160b32,0x291349,0x492181,0x7136ba,0x9f52e1,0xc288ff,0xe3baff,
  0xf9eaff,0xffffff,0x8158d7,0xac9bff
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


// Eight individual cuts, each written in a 6 by 9 rectangle.
// They stand upright above the ring and wake in clockwise order.
const cuts=[
 [[0,9,0,0],[0,0,6,4],[6,4,0,6]],
 [[3,0,3,9],[0,2,3,5],[6,2,3,5]],
 [[0,0,5,3],[5,3,1,6],[1,6,6,9],[0,0,0,9]],
 [[3,0,6,4],[6,4,3,8],[3,8,0,4],[0,4,3,0],[3,8,3,10]],
 [[0,9,0,1],[0,1,6,6],[6,6,6,0],[1,6,4,9]],
 [[0,3,3,0],[3,0,6,3],[3,0,3,9],[0,6,3,9]],
 [[0,0,0,8],[0,4,5,0],[0,4,5,8],[5,0,5,3]],
 [[0,9,6,0],[0,0,6,9],[0,0,6,0]]
];
function floorPass(b,n,front,charge,burst,hold){
  const {line,ring,gem,star,aura}=b;
  const end=1-ramp(76,104,n), sy=.294, R=88;
  if(!end)return;
  const phase=(n-27)/30, chase=5*phase+4*phase*phase;
  const pt=(t,r)=>[X+cos(t)*r,Y+sin(t)*r*sy];
  const onSide=t=>(sin(t)>=0)===front;
  if(!front){
    aura(X,Y,137,46,purple,ramp(2,15,n)*end*(.18+charge*.16+hold*.1));
    // A thin violet stain separates the engraving from light floors.
    for(let y=-24;y<=24;y++){
      const span=sqrt(1-y*y/(25*25))*83;
      line(X-span,Y+y,X+span,Y+y,deep,end*ramp(9,21,n)*(.47+.11*charge));
    }
  }
  // Warm tips become cooler edges. Arcs are split by depth for correct occlusion.
  for(const [r,start,stop] of [[R,1.2,12.6],[R-8,3,14.4],[50,9,18]]){
    const u=sat((n-start)/(stop-start));
    if(!u)continue;
    const pen=(a0,a1)=>{
      if(a1<=a0)return;
      ring(X,Y+1,r,r*sy,a0,a1,ink,end*.91,4);
      ring(X,Y,r,r*sy,a0,a1,violet,end,3);
      ring(X,Y,r,r*sy,a0,a1,r===R?rose:(n<28?lilac:lavender),end,1);
    };
    if(r===50){
      const a=-PI/2+TAU*u;
      if(front)pen(0,min(a,PI));
      else{pen(-PI/2,min(a,0));pen(PI,a);}
      if(u<1&&onSide(a))star(...pt(a,r),3,lilac,.95);
    }else{
      const a=PI*u;
      const part=front?min(PI/2,a):max(0,a-PI/2),center=front?PI/2:-PI/2;
      pen(center-part,center+part);
      for(const s of [-1,1]){
        const g=PI/2+s*a;
        if(u<1&&onSide(g))star(...pt(g,r),r===R?5:2,pearl,.9);
      }
    }
  }
  for(let i=0;i<8;i++){
    const angle=i*TAU/8;
    if(!onSide(angle))continue;
    const a=ramp(16,23,n)*end;
    if(!a)continue;
    const [x,y]=pt(angle,R+4);
    const [xx,yy]=pt(angle,R+11);
    line(...pt(angle-.072,R-1),xx,yy,shade,a,3);
    line(...pt(angle+.072,R-1),xx,yy,shade,a,3);
    line(...pt(angle-.072,R-1),xx,yy,lilac,a);
    line(...pt(angle+.072,R-1),xx,yy,lilac,a);
    gem(x,y,2,1.4,pearl,a);
  }
  for(let j=0;j<64;j++){
    const g=(j+.5)*TAU/64;
    if(!onSide(g))continue;
    const a=ramp(0,3,n-3.2-Math.acos(sin(g))*3.8)*end;
    if(!a)continue;
    const k=j%8===3, strength=j%2===0?.38:.85;
    line(...pt(g,R-7),...pt(g,R-(j%2?1:4)),k?pearl:lilac,a*strength,k?2:1);
    if(k)gem(...pt(g,R+2),3,2,pearl,a);
  }
  if(n>27&&n<73){
    for(const extra of [0,PI]){
      const g=chase+extra;
      for(let i=0;i<15;i++){
        const z=g-i*.024;
        if(onSide(z))line(...pt(z,R),...pt(z+.023,R),pearl,1-i/17,2);
      }
      if(onSide(g))star(...pt(g,R),3+sin(g),pearl,.89);
    }
  }
  // Keep both triangles of the original six-pointed mark.
  for(let j=0;j<6;j++){
    const u=sat((n-15.6-3.6*(j%3))/3.6);
    if(!u)continue;
    const g=-PI/2+j*TAU/3+(j>=3?PI:0);
    const [x,y]=pt(g,49),[xx,yy]=pt(g+TAU/3,49);
    const visible=(y>=Y)===front;
    if(!visible&&((yy>=Y)!==front))continue;
    const cross=(y>=Y)===(yy>=Y)?1:(Y-y)/(yy-y);
    const from=visible?0:cross,to=visible?min(cross,u):u;
    if(to<=from)continue;
    const p=t=>[x+(xx-x)*t,y+(yy-y)*t];
    line(...p(from),...p(to),shade,end,3);
    line(...p(from),...p(to),charge>.65?pearl:lilac,end);
  }
  for(let j=0;j<8;j++){
    const g=(j+.5)*TAU/8-PI/2;
    if(!onSide(g))continue;
    const [x,y]=pt(g,65);
    const since=n-27-12*j/7, off=n-78.6-j*2.4;
    const a=ramp(10+j,13+j,n)*(1-ramp(0,7.5,off));
    if(a<=0)continue;
    const lift=rise(since/5), z=y-3-7*lift+sin(j+n*.17)*lift;
    const hot=ramp(0,2,since)*(1-ramp(2,5,since));
    const c=since<0?purple:hot||burst>.6?white:rose;
    for(const [u,v,U,V] of cuts[j])line(x-3+u,z-8+v,x-3+U,z-8+V,deep,.94*a,3);
    for(const [u,v,U,V] of cuts[j])line(x-3+u,z-9+v,x-3+U,z-9+V,c,a);
    if(lift>0){
      aura(x,z-3,15,17,lilac,(.25+.39*hot)*a);
      if(hot)star(x,z-7,4*hot,pearl,a);
      gem(x,y,2,1,lilac,a);
    }
  }
}
function shock(b,n,front){
  for(let j=0;j<2;j++){
    const u=(n-45.6-2.4*j)/(j?12:15);
    if(u<0||u>=1)continue;
    const r=j?32+80*rise(u):48+112*rise(u), a=1-u*u;
    const g=front?0:PI;
    const w=max(1,round(5*(1-u)));
    b.ring(X,Y,r,r*.292,g,g+PI,shade,a*.79,w+2);
    b.ring(X,Y-1,r,r*.292,g,g+PI,j?lilac:rose,a,w);
    b.ring(X,Y-1,r+1,r*.292,g,g+PI,white,a*.95);
    for(let k=0;k<24;k++)b.gem(X+cos(g+k*PI/24)*r,Y+sin(g+k*PI/24)*r*.292,2,1.7,pearl,Math.sqrt(a));
    for(let i=0;i<12;i++){
      const z=g+i*PI/12+.02;
      b.ring(X,Y,r-6,r*.292-2,z,z+.064+.045*sin(i*7),purple,a*.77);
    }
  }
}

function pillar(b,n,seed,burst,hold) {
  const {line,put,star,aura,ring}=b;
  if(n<40||n>=90)return;
  if(n<46){
    const u=ramp(39,44.4,n),top=Y-364*rise(u);
    line(X,Y-1,X,top,lilac,u*.84);
    line(X,Y-1,X,top+(Y-top)*.4,pearl,u*.78);
    star(X,top,3.3*u,pearl,u,1.68);
    aura(X,Y,29,13,rose,.34*u);
    return;
  }
  // Straight to the top edge, including the original F46 attack. The envelope
  // changes width over time; all internal filaments travel along a fixed axis.
  const u=n/30-1.52, release=rise((n-72.6)/13.5);
  const width=22*(1+.38*Math.exp(-9*u))*(1-.85*release);
  const height=round(Y*(1-2**(-10*sat(u/.09))));
  const top=height>=Y-1?0:Y-height;
  const rng=makeRand(seed), glint=rng()*TAU;
  const pal=[white,pearl,0xffc5ed,0xff8acc,0xe1519c,0xba3477,shade,deep];
  const count=Math.ceil(width*1.1);
  for(let h=0;h<=Y-top;h++){
    const y=Y-h;
    const current=sin(.038*h+.55*n+glint)+.7*sin(.073*h+.33*n);
    const neck=.04*current;
    for(let dx=-count;dx<=count;dx++){
      const q=abs(dx)/width;
      if(q>1.06)continue;
      const section=q+(q<.82?neck:0);
      let level=section<.18?0:section<.28?1:section<.41?2:section<.60?3:section<.79?4:q<.9?5:q<.98?2:6;
      if(launchStripe(dx,width,h,n,glint)&&q>.33&&q<.82)level=max(1,level-2);
      if(q>.16&&q<.75&&sin((dx+.5)*.93+n*.045)>.62)level=min(5,level+1);
      if(q<.7&&burst>.55)level=max(0,level-1);
      const broken=sin(.11*h+.6*n+.21*dx)*.12;
      if(q>.82&&q<.93&&((h+floor(n*3.1))%71)<9)level=3;
      const alpha=hold*(q>.98?.93:1);
      if(n<77||alpha+broken>.21)put(X+dx,y,pal[level],alpha);
    }
    if(h%10===0){
      const w=width+8;
      aura(X,y,w*2.55,30,purple,(.078+.04*burst)*hold);
      aura(X,y,w*1.16,19,lilac,.089*hold);
    }
  }
  // Narrow planes of reflected light climbing through the shaft.
  for(let i=0;i<9;i++){
    const side=i%2?-1:1, depth=side*(.39+.28*rng());
    const cx=X+width*depth, y=Y-((n*(5+3*rng())+rng()*Y)%Y);
    const h=24+22*rng(),w=2+1.2*rng();
    if(y-h<top||y+h*.44>Y-1)continue;
    const alpha=hold*ramp(0,18,y-h-top)*ramp(-2,13,Y-y-h*.44);
    b.poly([[cx,y-h],[cx+w,y-6],[cx,y+h*.44],[cx-w,y+4]],i%3?lavender:rose,alpha*.65);
    line(cx,y-h,cx-.5,y+6,pearl,alpha*.8);
  }
  // The narrow trailing lines rise at different speeds inside the same beam.
  for(let j=0;j<17;j++){
    const dir=j%2?-1:1, side=dir*(.33+.89*rng());
    const x=X+side*width, y=Y-((n*(4+5*rng())+rng()*Y)%Y);
    const len=7+38*rng();
    if(y<top||y>=Y-2)continue;
    line(x,y,x,max(top,y-len),j%3?pearl:lilac,hold*.77);
    if(j%5===1)star(x,y,1.6,pearl,hold);
  }
  for(let i=0;i<5;i++){
    const t=(n-48-5*i)/24;
    if(t<=0||t>=1)continue;
    const r=width*(1.3+.42*t), y=Y-5-244*t*(2-t),a=(1-t)*hold;
    ring(X,y,r,r*.28,PI,TAU,lilac,a*.32);
    ring(X,y,r,r*.28,0,PI,shade,a*.74,3);
    ring(X,y-1,r,r*.28,0,PI,pearl,a*.94,1);
  }
  aura(X,Y-6,85,37,rose,.43*hold+.35*burst);
  aura(X,Y-92,83,146,purple,.14*hold);
  if(burst>0)star(X,Y-5,46*burst,pearl,burst,.44);
}
function launchStripe(x,r,h,n,phi){
  return abs(x-r*(.57+.075*sin(phi+n*.12+h*.009)))<.74||
    abs(x+r*(.67+.049*cos(n*.13+h*.014)))<.67;
}

function motes(b,n,seed){
  const rng=makeRand(seed+633);
  for(let i=0;i<145;i++){
    const entry=i<21,cast=i>=21&&i<80,breakup=i>=109;
    const angle=rng()*TAU, f=rng(), radius=55+32*rng();
    const start=entry?8+rng()*29:cast?45.6+3*rng():breakup?72+10*rng():48+23*rng();
    const length=entry?9+7*rng():cast?14+14*rng():breakup?20+13*rng():15+14*rng();
    const u=(n-start)/length;
    if(u<=0||u>=1)continue;
    const s=sin(angle),c=cos(angle);
    let x,y;
    if(entry){
      x=X+c*radius*(1-.42*u*u);
      y=Y+s*radius*.29-u*(10+22*f);
    }else if(cast){
      const r=25+(70+77*f)*u*(2-u);
      x=X+r*c;y=Y+r*s*.212-u*(45+f*78)-u*(1-u)*f*108;
    }else if(breakup){
      x=X+c*(12+27*u);y=Y-28-270*f-u*(44+s*20);
    }else{
      x=X+c*(23+37*f+8*u);y=Y-20-180*f-u*(36+s*19);
    }
    const alpha=ramp(0,.13,u)*ramp(1,.5,u)*ramp(116,106,n);
    const size=(.69+.31*sin(phase(i)+n*.58))*alpha;
    const color=i%4?rose:lavender;
    if(i%4===1&&size>.28)b.gem(x,y,2.2*size,5.1*size,violet,.86*alpha);
    if(i%4===1)b.star(x,y,size*(entry?1.65:3.2+2.55*f),color,alpha);
    else if(cast&&i%2===0)b.line(x,y,x-c*7*size,y+3*size,color,.85*alpha);
    else b.gem(x,y,.71+size,1+size*2,color,alpha);
  }
}
const phase=i=>i*2.39996;
export function render(n,seed=6){
  const b=brush();
  if(n<=1||n>=116)return b.frame;
  const charge=ramp(27,45.6,n)*(1-ramp(46,51,n));
  const burst=ramp(45,46,n)*(1-ramp(47,52,n));
  const hold=ramp(45,46,n)*(1-ramp(80,89,n));
  floorPass(b,n,false,charge,burst,hold);
  shock(b,n,false);
  pillar(b,n,seed,burst,hold);
  floorPass(b,n,true,charge,burst,hold);
  shock(b,n,true);
  motes(b,n,seed);
  return b.frame;
}
