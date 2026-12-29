// A second drawing of water/splash, twice as fine, from its own code: nothing is scaled up from the old frames.
// The moments are the original's: a pebble meets the water at 0.16 seconds, the crown stands a quarter of a second, a
// jet springs back at 0.46, its bead comes down, three bubbles rise, and at 75 frames the water is still. New is that
// it is one piece of water. The surface is a sum of waves, and each wave is sent out by something: by the stone, by the
// jet as it sinks, and by every single drop at the place and in the moment in which it comes down. Rings are therefore
// never drawn as lines; they are slopes that catch the light, cross each other and run out. The crown is a clear skin,
// one looks through the near wall at the far one; it tears from the lip. Four things move in four ways: the stone falls,
// the skin rises and slumps, heavy drops fly their arcs, and spray is stopped by the air and hangs.
// `stone` false leaves out the pebble and nothing else.
import {Relief,block,chain,clamp,dice,glow,grain,keep,mix,smooth,turn} from '../remake-1/relief-forge.js';
import {dot,over,ramp} from '../remake-2/quiet-ink.js';
import {haze} from '../remake-3/vapor-ink.js';

const W=352,H=200,OX=176,OY=156,T=75,TAU=Math.PI*2,{sin,cos,floor,ceil,min,max,abs,sqrt,hypot,exp,PI}=Math;
// S: how much of the depth of the water is seen. G: the pull of the earth in cells a frame. Moments in frames.
const S=.22,G=1.82,HIT=4.8,TEAR=8.1,JET=13.8,PINCH=17.4,SLUMP=25.2;
const C=ramp('#0a1630 #123063 #1b5596 #2a7fc4 #45a9e3 #86d3f5 #cdf1ff #ffffff'),ROCK=ramp('#141219 #221f2b #34303f #4a4558 #655f74 #8a8498 #b0aabd'),SKY=[134,211,245],SEA=[42,127,196];

const out3=k=>1-(1-clamp(k))**3,in2=k=>clamp(k)**2;
// The crown `u` seconds after the blow: height, radius at the foot and at the lip; and the height of the jet.
const high=u=>38*out3(u/.09)*(1-in2((u-.12)/.3)),foot=u=>6+15*out3(u/.45),lip=u=>foot(u)+high(u)*.42+6*out3(u/.25),spout=u=>52*(out3(u/.12)-in2((u-.15)/.28));

const plan=keep(seed=>{
  const roll=dice(seed,1511),u=roll()*256,v=roll()*256,drops=[],waves=[];
  const wavy=a=>.8+.3*(grain(u+cos(a)*34,v+sin(a)*34)-.5)+.1*(grain(v+cos(a)*90,u+sin(a)*90)-.5);
  const fingers=Array.from({length:12},(_,i)=>({a:(i+roll.in(-.3,.3))/12*TAU,l:i%3===1?roll.in(.08,.2):roll.in(.2,.46),w:roll.in(.1,.16),r:roll()<.35?roll.in(2.5,3.2):roll.in(1.6,2.3)}));
  // The lip runs up toward each finger.
  const rise=a=>{let h=0;for(const f of fingers){const d=((a-f.a+PI)%TAU+TAU)%TAU-PI;h=max(h,exp(-((d/f.w)**2))*f.l);}return h;};
  const tip=(f,u)=>{const h=high(u),r=lip(u),l=h*f.l*1.25;return [cos(f.a)*(r+l*.5),sin(f.a)*(r+l*.5),h*(wavy(f.a)+.3*f.l)+l];};
  // A drop, where it comes down and when. There it starts a wave; a heavy one also throws up a few small ones.
  const drop=(at,x,z,h,vx,vz,vh,r,small)=>{
    const t=(vh+sqrt(max(0,vh*vh+2*G*h)))/G,d={at,x,z,h,vx,vz,vh,r,land:at+t,X:x+vx*t,Z:z+vz*t,p:roll()*TAU};
    drops.push(d);if(d.land>T-9)return d;
    waves.push({x:d.X,z:d.Z,at:d.land,r0:1,r1:5+r*5.2,life:11+r*3.4,a:.55+.24*r,len:4.4+r*.8});
    if(r>1.6&&!small)for(let i=0;i<1+floor(r);i++){const a=roll()*TAU,s=roll.in(.7,2.2);drop(d.land+.4,d.X,d.Z,.5,cos(a)*s,sin(a)*s,roll.in(3.4,6.6),roll.in(.6,1.1),true);}
    return d;
  };
  waves.push({x:0,z:0,at:HIT,r0:14,r1:112,life:61,a:1.3,len:8,main:true},{x:0,z:0,at:HIT+4.2,r0:8,r1:78,life:52,a:.95,len:7,main:true},{x:0,z:0,at:SLUMP,r0:5,r1:62,life:44,a:1,len:7,main:true});
  for(let i=0;i<20;i++){const a=roll()*TAU,s=roll.in(3,7.9);drop(HIT+roll.in(.1,1.3),cos(a)*6,sin(a)*6,roll.in(2,12),cos(a)*s,sin(a)*s,roll.in(10,17.2),roll()<.25?roll.in(1.3,1.8):roll.in(.6,1.1));}
  for(const f of fingers){const [x,z,h]=tip(f,(TEAR-HIT)/30),a=f.a+roll.in(-.08,.08),s=roll.in(2.1,5.6);f.drop=drop(TEAR,x,z,h,cos(a)*s,sin(a)*s,roll.in(5.8,12),f.r);}
  for(let i=0;i<7;i++){const at=HIT+roll.in(4,9),q=(at-HIT)/30,a=roll()*TAU,r=lip(q),s=roll.in(1,2.8);drop(at,cos(a)*r,sin(a)*r,high(q)*wavy(a)*roll.in(.7,1),cos(a)*s,sin(a)*s,roll.in(-.6,2.8),roll.in(.9,1.9));}
  for(let i=0;i<8;i++){const a=roll()*TAU,r=lip(.3)*roll.in(.8,1),s=roll.in(1,2.6);drop(HIT+9+roll.in(-1,1),cos(a)*r,sin(a)*r,roll.in(6,14),cos(a)*s,sin(a)*s,roll.in(2,5),roll()<.4?roll.in(1.6,2.2):roll.in(.8,1.4));}
  // The bead of the jet, two small ones out of its neck.
  const side=roll()<.5?-1:1,bead=drop(PINCH,side*1.2,.4,spout(.12)+3,side*roll.in(.15,.4),0,3.7,3.5);
  drop(PINCH+1.5,side*.8,.3,spout(.15)-5,-side*roll.in(.2,.5),.1,1.6,1.7,true);drop(PINCH+3,side*.6,.3,spout(.2)-6,side*roll.in(.2,.6),-.1,.6,1.2,true);
  const bubbles=[.95,1.2,1.5].map(s=>{const b={at:HIT+s*30,x:roll.in(-11,11),z:roll.in(-13,13),r:roll.in(2.7,4.5)};waves.push({x:b.x,z:b.z,at:b.at+6,r0:2,r1:15,life:17,a:.85,len:5});for(let i=0;i<2;i++)drop(b.at+6,b.x,b.z,2,roll.in(-1.2,1.2),roll.in(-.6,.6),roll.in(3.2,5.6),roll.in(.6,1),true);return b;});
  const spray=Array.from({length:58},(_,i)=>{const a=roll()*TAU,k=roll();return {at:HIT+.4+roll()*2.6,x:cos(a)*16,z:sin(a)*16,h:roll.in(8,32),vx:cos(a)*roll.in(1.5,7),vz:sin(a)*roll.in(1,5),vh:roll.in(2,8.5),drag:mix(.1,.22,k),sink:mix(.75,.25,k),life:roll.in(18,38),p:roll()*TAU,big:i%7===0};});
  const mist=[];
  for(let i=0;i<9;i++){const s=i%2?1:-1;mist.push({at:HIT+roll.in(0,3),x:s*roll.in(8,24),y:-roll.in(2,14),vx:s*roll.in(1.6,4.6),vy:-roll.in(.25,1),r:roll.in(9,15),life:roll.in(26,42),a:roll.in(.17,.26),u:roll()*256,v:roll()*256});}
  for(let i=0;i<3;i++)mist.push({at:PINCH+i,x:roll.in(-6,6),y:-spout(.12)+roll.in(4,16),vx:roll.in(-.9,.9),vy:-roll.in(.2,.7),r:roll.in(6,9),life:roll.in(18,28),a:.17,u:roll()*256,v:roll()*256});
  for(let i=0;i<4;i++)mist.push({at:SLUMP+i*.7,x:roll.in(-12,12),y:-roll.in(2,7),vx:roll.in(-2,2),vy:-roll.in(.2,.6),r:roll.in(8,13),life:roll.in(22,34),a:.17,u:roll()*256,v:roll()*256});
  return {u,v,wavy,rise,tip,fingers,drops,waves,bubbles,spray,mist,bead,side,pebble:block(dice(seed,77),5.1,{sides:7,long:1.12,taper:.86,thick:1.25}),turn:[roll.in(-1,1),roll.in(-1,1),roll.in(-1,1)]};
});

// A drop of water: clear in the middle, a dark skin above, the light gathered low, one spark high on the left.
function bead(f,x,y,vx,vy,r,near=1){
  const v=hypot(vx,vy),c=v?vx/v:0,s=v?vy/v:1,long=1+min(.8,v*.045);
  if(r<1.15){dot(f,x,y,C[near?6:5],near?1:.85);if(v>3){dot(f,x-c*1.2,y-s*1.2,C[near?5:4],.9);if(v>8)dot(f,x-c*2.4,y-s*2.4,C[3],.75);}else if(r>.9)dot(f,x,y+1,C[4],.8);return;}
  const L=ceil(r*long+1.5);
  for(let j=-L;j<=L;j++)for(let i=-L;i<=L;i++){
    const X=floor(x)+i+.5-x,Y=floor(y)+j+.5-y,p=(X*c+Y*s)/(r*long),q=(Y*c-X*s)/(r*(p<0?1+p*.4*min(1,v/8):1)),d=p*p+q*q;
    if(d>1)continue;
    const lit=(-X*.6-Y*.74)/r;
    dot(f,x+i,y+j,C[max(1,(lit>.34&&d<.6?7:d>.56?(lit>.3?5:lit>-.35?3:6):lit<-.3?6:lit>.05?3:4)-(near?0:1))],d>.56||lit>.34?1:.72);
  }
}

const X0=4,X1=W-5,Y0=OY-30,Y1=OY+31,HIGH=new Float32Array(W*H),SLOPE=new Float32Array(W*H);
const NA=300,NV=44,FAR=new Int32Array(W*H),NEAR=new Int32Array(W*H),DEEP=new Float32Array(W*H);
export function render(n,seed=3,stone=true){
  n=floor(n);
  const out={w:W,h:H,color:new Uint32Array(W*H),light:new Uint32Array(W*H)},inks=out.color;
  if(n<0||n>=T)return out;
  const P=plan(seed),u=(n-HIT)/30,hole=u>0&&u<.26?foot(u)*.9*(1-smooth(.12,.26,u)):0;

  // 1. The surface. Every wave runs out from where it began; an uneven ground swell bends it and lets it gap.
  if(u>0){
    for(let y=Y0;y<=Y1;y++){HIGH.fill(0,y*W,y*W+W);SLOPE.fill(0,y*W,y*W+W);}
    for(const w of P.waves){
      const age=n-w.at,k=age/w.life;if(age<0||k>=1)continue;
      const R=w.r0+(w.r1-w.r0)*(1-(1-k)**2.6),power=w.a*(1-k)**1.35*min(1,.45+age*.3),len=w.len*(1+.85*k),wide=len*(w.main?1.35:.95),m=R+wide*2.2+(w.main?6:1);
      for(let y=max(Y0,floor(OY+(w.z-m)*S));y<=min(Y1,OY+(w.z+m)*S);y++)for(let x=max(X0,floor(OX+w.x-m));x<=min(X1,OX+w.x+m);x++){
        const X=x+.5-OX-w.x,Z=(y+.5-OY)/S-w.z,r=hypot(X,Z)||1,i=y*W+x,wx=x*1.5+P.u,wz=(y-OY)/S*1.5+P.v;
        const bent=w.main?(grain(wx*.62,wz*.62)-.5)*13*min(1,r/45):(grain(wx*1.6,wz*1.6)-.5)*3,q=(r+bent-R)/wide;if(abs(q)>2.2)continue;
        const e=exp(-q*q*(q>0?1.9:.8))*power*(.42+1.15*grain(wx+w.at*9,wz*.8+w.at*5)),a=(r+bent-R)/len*TAU;
        HIGH[i]+=e*cos(a);SLOPE[i]+=e*sin(a)*(-X*.42+Z*.72)/r;
      }
    }
    for(let y=Y0;y<=Y1;y++)for(let x=X0;x<=X1;x++){
      const i=y*W+x,h=HIGH[i],s=SLOPE[i];if(!h&&!s)continue;
      const X=x+.5-OX,Z=(y+.5-OY)/S;if(hole&&hypot(X,Z)<hole)continue;
      const v=h*.62+s*.72,g=grain(x*5.5+P.v,y*13+n*1.3+P.u);
      if(v>.88&&g>.45)over(inks,i,C[g>.8?7:6]);
      else if(v>.56)over(inks,i,C[g>.35?6:5],.95);
      else if(v>.34)over(inks,i,C[5],.85);
      else if(v>.19)over(inks,i,C[4],.7);
      else if(v>.1)over(inks,i,C[3],.42);
      else if(v<-.42)over(inks,i,C[1],.6);
      else if(v<-.2)over(inks,i,C[2],.42);
      else if(v<-.1)over(inks,i,C[2],.2);
    }
  }
  // Foam where the crown came down: a net that is drawn wide and wears through.
  if(u>.2&&u<2){
    const k=smooth(.2,.34,u)*(1-smooth(.45,1.95,u)),rx=8+24*out3((u-.2)/.7),ry=rx*S+1;
    for(let y=-ceil(ry);y<=ry;y++)for(let x=-ceil(rx);x<=rx;x++){
      const X=(x+.5)/rx,Y=(y+.5)/ry,d=X*X+Y*Y;if(d>1)continue;
      const s=26/rx+.5,g=grain(x*3.1*s+P.u+n*.35,y*11*s+P.v-n*.5),f=grain(x*7+P.v,y*20+n*.8),net=1-abs(g-.5)*7+(f-.5)*.9;
      if(net<1.5-k*(1.6-d*.95))continue;
      dot(out,OX+x,OY+y,C[net>.95&&f>.7?7:f>.3?6:5],f>.3?.95:.75);
    }
  }

  // The pebble, turning as it falls, with a few torn threads of air after it. For two frames it is seen going under.
  if(stone&&n<7){
    const v=n/HIT,under=n>HIT,y=under?OY+2+(n-HIT)*3.4:OY-140+140*(.4*v+.6*v*v),part=new Relief(30,30,15,15,.3),face=new Uint32Array(900);
    part.chunk(P.pebble,[0,0,0],chain(turn(P.turn[0],P.turn[1],P.turn[2]+.3,1+n*.62),turn(1,0,.3,.5)),{top:1,side:1,ground:false});
    part.paint(face,[null,{ramp:ROCK,base:.24,key:.62,shade:0,rim:.16}]);
    if(!under)for(let j=0;j<4;j++)for(let q=0;q<4-j*.6;q++)dot(out,OX+[-2,2,0,-1][j]+.5*sin(q+n),y-8-j*5-q,ROCK[5-j],.62-j*.13);
    else over(inks,OY*W+OX,C[1]);
    for(let j=0;j<30;j++)for(let i=0;i<30;i++){const c=face[j*30+i],X=i-15,Y=floor(y)+j-15;if(!c)continue;if(under&&hypot(X/hole,(Y-OY)/(hole*S+1.5))>1)continue;dot(out,OX+X,Y,c);}
  }

  // 2. The hollow it has struck: one sees the far wall of it, and into the dark.
  if(hole>1.5){
    const ry=hole*S+1.4;
    for(let y=-ceil(ry);y<=ry;y++)for(let x=-ceil(hole);x<=hole;x++){
      const X=(x+.5)/hole,Y=(y+.5)/ry,d=hypot(X,Y);if(d>1)continue;
      const g=grain(x*7+P.u,y*4+n*5),i=(OY+y)*W+OX+x,c=d>.86?(Y>0?5:3):Y<-.25?(g>.6?3:2):g>.8?2:Y>.35?1:0;
      if(stone&&n<7&&d<.8&&inks[i]>>>24>200&&Y<.5)continue;
      over(inks,i,C[c],d>.86?.9:.94);
    }
  }

  // 3. The crown, cast as a skin into a far and a near half. How far it has torn is asked at every place of it.
  const h=u>0?high(u):0,standing=h>1.5&&u<.42;
  const rip=smooth(.12,.36,u);let cx0=W,cx1=0,cy0=H,cy1=0;
  const torn=(a,v)=>rip>0?rip*(.5+.75*v)-grain(a*40.74+P.u,v*34+P.v-n*.8)*.95:-1;
  if(standing){
    const r0=foot(u),rt=lip(u);FAR.fill(-1);NEAR.fill(-1);DEEP.fill(-1e6);
    for(let q=0;q<NA;q++){
      const a=q/NA*TAU,ca=cos(a),sa=sin(a),tall=h*(P.wavy(a)+.3*P.rise(a)*(1-rip)),flare=rt*(1+.09*(grain(P.v+ca*26,P.u+sa*26)-.5));
      for(let k=0;k<=NV;k++){
        const v=k/NV;if(torn(a,v)>0)continue;
        const r=r0+(flare-r0)*v**2.1+1.1*v*sin(v*13-n*1.4+6*grain(ca*50+P.u,sa*50)),z=sa*r,x=floor(OX+ca*r),y=floor(OY+z*S-tall*v),i=y*W+x,to=sa<0?FAR:NEAR;
        if(x<1||x>=W-1||y<1)continue;
        if(sa<0){if(to[i]<0||k>to[i]%100)to[i]=q*100+k;}else if(z>DEEP[i]){DEEP[i]=z;to[i]=q*100+k;}
        if(x<cx0)cx0=x;if(x>cx1)cx1=x;if(y<cy0)cy0=y;if(y>cy1)cy1=y;
      }
    }
  }
  const skin=(from,near)=>{
    for(let y=cy0;y<=cy1;y++)for(let x=cx0;x<=cx1;x++){
      const i=y*W+x,p=from[i];if(p<0)continue;
      const a=floor(p/100)/NA*TAU,v=p%100/NV,ca=cos(a),bright=u<.07?1:0,edge=torn(a,v)>-.085&&rip>.02,streak=grain(a*92+P.v,v*15+P.u-n*1.7),fine=grain(a*230+P.u,v*24-n*3),side=abs(ca);
      const top=v>.95;
      if(!near){
        if(top||edge)over(inks,i,C[fine>.5?5:4],.92);
        else over(inks,i,C[(v>.66?3:2)+(streak>.68?1:0)+bright],streak>.68?.86:.66);
        continue;
      }
      if(top)over(inks,i,C[fine>.72&&ca<.4?7:fine>.2?6:5],1);
      else if(edge)over(inks,i,C[fine>.4?6:5],.95);
      else if(side>.88)over(inks,i,C[ca<0?(fine>.72?7:6):side>.965?5:4],.92);
      else if(v<.09)over(inks,i,C[fine>.55?6:5],.88);
      else if(streak>.74)over(inks,i,C[ca<.1?6:5],.8);
      else if(streak>.56)over(inks,i,C[5],.42+.2*bright);
      else if(streak<.2)over(inks,i,C[3],.4);
      else over(inks,i,C[ca<0?5:4],.2+.24*bright);
    }
  };
  // Threads that run out of the lip, each with a bead at its end until that tears off and flies on.
  const reach=1-smooth((TEAR-HIT)/30,(TEAR-HIT)/30+.11,u);
  const threads=near=>{
    if(u<=0||reach<=0)return;
    for(const f of P.fingers){
      if(sin(f.a)>=0!==near)continue;
      const r=lip(u),h0=h*(P.wavy(f.a)+.3*f.l),[tx,tz,th]=P.tip(f,u),x0=OX+cos(f.a)*r,y0=OY+sin(f.a)*r*S-h0,x1=mix(x0,OX+tx,reach),y1=mix(y0,OY+tz*S-th,reach),m=ceil(hypot(x1-x0,y1-y0));
      for(let j=0;j<=m;j++){const k=j/(m||1),x=mix(x0,x1,k)+cos(f.a)*1.6*sin(k*PI)-(k<.2?1:0),y=mix(y0,y1,k),w=k<.2?3:k<.6||k>.88?2:1;for(let q=0;q<w;q++)dot(out,x+q,y,C[near?(q?4:k>.7?6:5):q?2:4],near?.95:.8);}
      if(n<TEAR)bead(out,x1,y1-1,cos(f.a)*2,-4,f.r*min(1,.4+u*6),near?1:0);
    }
  };
  const flying=near=>{
    for(const d of P.drops){
      const t=n-d.at;if(t<0||n>=d.land||d.Z>=0!==near)continue;
      const x=OX+d.x+d.vx*t,y=OY+(d.z+d.vz*t)*S-d.h-d.vh*t+G*t*t/2;if(y<3||x<4||x>W-5)continue;
      const vy=d.vz*S-d.vh+G*t;bead(out,x,y,d.vx,vy,d.r*(1+.06*sin(t*1.7+d.p)),near?1:0);if(d.r>1.5)glow(out,x,y,8,SKY,.14);
    }
  };
  if(standing)skin(FAR,false);
  threads(false);flying(false);

  // 4. The jet. It necks as it climbs, throws off its bead, thins, and comes down upon its own foot.
  const j0=(n-JET)/30,tall=j0>0?spout(j0):0;
  if(tall>1.5){
    const fallen=smooth(.13,.4,j0),bulb=n<PINCH;
    for(let r=-1;r<=tall+(bulb?4:0);r++){
      const v=clamp(1-r/tall),neck=1+(.2+.62*fallen)*sin(r*.44-n*1.25+P.u)*(1-v*.8),cx=OX+P.side*(1.5*sin(r*.055+.4)+.6*sin(r*.2-n*.7)*(1-v)),tip=bulb&&r>tall-4.6?sqrt(max(0,1-((r-tall+1)/4.2)**2))*3.9:0;
      const w=max(tip,(1.5+3.4*v**2.6)*neck)+9*exp(-max(0,r)/2.6)*(1-.3*fallen);if(w<.62)continue;
      const y=OY+1-r;
      for(let x=floor(cx-w);x<=cx+w;x++){
        const q=(x+.5-cx)/w;if(abs(q)>1)continue;
        const g=grain(x*8+P.v,r*3.4-n*7),skirt=r<5;
        dot(out,x,y,C[q<-.6?6:q<-.22?(g>.72?7:5):q<.2?(g>.55?4:3):q<.6?(g>.4?5:4):skirt?5:g>.6?6:3],q>-.22&&q<.6?.82:.97);
      }
    }
    glow(out,OX,OY-tall*.5,16,SKY,.2,max(1,tall/22));
  }
  if(standing)skin(NEAR,true);
  threads(true);flying(true);

  // 5. Where a drop comes down the water gives, closes, and spits a little.
  for(const d of P.drops){
    const t=n-d.land;if(t<0||t>=5||d.land>T-9)continue;
    const x=OX+d.X,y=OY+d.Z*S,r=d.r;if(x<6||x>W-7)continue;
    if(r<1.15){if(t<2)dot(out,x,y-(t<1?0:1),C[t<1?7:6]);continue;}
    const w=r*(1+t*.42),up=(r*1.9)*sin(PI*min(1,(t+.7)/5));
    const tilt=grain(d.p*40,7)-.5;for(const [q,k] of [[-1.05,.45+.5*tilt],[-.3+tilt,1.15],[.95,.5-.6*tilt]])for(let j=0;j<up*k;j++){const X=x+q*w*(.7+.5*j/(up*k)),end=j>up*k-1.2;dot(out,X,y-j-(t>3?1:0),C[end?(t<2?7:6):q<0?5:4],.95);if(r>2&&!end&&j<up*k*.5)dot(out,X+(q<0?1:-1),y-j,C[4],.8);}
    if(t<2)for(let q=-floor(w*.6);q<=w*.6;q++)dot(out,x+q,y,C[1],.7);
    glow(out,x,y,9,SKY,.22*(1-t/5));
  }
  // Air of the stone: three bubbles that dome the surface and burst.
  for(const b of P.bubbles){
    const t=n-b.at;if(t<0||t>=6)continue;
    const k=t/6,r=b.r*(1.12*out3(k*1.6)),x=OX+b.x,y=OY+b.z*S;
    for(let j=-ceil(r);j<=1;j++)for(let i=-ceil(r);i<=r;i++){const d=hypot(i+.5,j)/r;if(d>1||j>0&&d>.8)continue;const rim=d>1-1.15/r;dot(out,x+i,y+j,C[rim?(i<0?6:5):4],rim?.95:.22);}
    dot(out,x-r*.4,y-r*.55,C[7]);
  }

  // 6. Spray: fine as dust, quick for an instant, then it hangs and sinks. And a breath of mist along the water.
  for(const m of P.mist){
    const t=n-m.at,k=t/m.life;if(k<=0||k>=1)continue;
    const go=(1-exp(-.08*t))/.08,r=m.r*(.55+.75*(1-(1-k)**2));haze(out,OX+m.x+m.vx*go,OY+m.y+m.vy*go-r*.25,r*1.35,r*.62,C[5],m.a*(1-k*.6),m.u,m.v+t*.8,.27+.6*k);
  }
  for(const s of P.spray){
    const t=n-s.at,k=t/s.life;if(t<0||k>=1)continue;
    const go=(1-exp(-s.drag*t))/s.drag,x=OX+s.x+s.vx*go+1.2*sin(t*.13+s.p),y=OY+(s.z+s.vz*go)*S-s.h-s.vh*go+s.sink*max(0,t-go*.6);
    if(y>OY+(s.z+s.vz*go)*S||y<4||k>.6&&sin(t*.8+s.p)<k*1.6-1)continue;
    dot(out,x,y,C[k<.35?6:k<.7?5:4],s.big?1:.85-.3*k);if(s.big&&k<.6){dot(out,x+1,y,C[5],.8);dot(out,x,y+1,C[4],.8);}
  }

  // 7. Light: cool, short at the blow, faint while the water settles.
  if(u>0){
    glow(out,OX,OY-14,92,SKY,.3*exp(-u*6),.46);glow(out,OX,OY-4,66,SEA,.22*(1-smooth(0,1.6,u)),.6);glow(out,OX,OY+2,128,SEA,.15*(1-smooth(.1,2.1,u)),.31);
  }
  return out;
}
