// Shadow hands that burst out of a tar-black pool: long arms, large and small, whose fingers bend joint by joint
// and end in pale claws. Each cocks its wrist and spreads its fingers, shoots its palm at the middle and shuts:
// fingers roll into the palm, the thumb locks over them. The fists strain for a moment and then haul whatever
// they hold down into the tar, and do not open again. Pool, arms and colours are those of hands.js. Drawn for twice the density of cells.
// 93 frames of a thirtieth of a second. Where a thing is depends on the frame alone, so any frame can be asked for.
import {Relief,clamp,dice,glow,grain,keep,mix,smooth} from '../remake-1/relief-forge.js';
import {dot,over,ramp} from '../remake-2/quiet-ink.js';
import {breathe,settle} from '../remake-3/refined-air.js';
import {soften} from '../remake-3/vapor-ink.js';

const W=400,H=232,OX=200,OY=200,T=93,RX=84,FLAT=.19,TAU=Math.PI*2,{sin,cos,floor,ceil,max,min,abs,PI,sqrt,exp,hypot}=Math;
const C=ramp('#07040d #150a26 #2a1150 #461a84 #6f2cc0 #9d5cec #cfa6ff #f6eaff'),V=[111,44,192],P=[157,92,236];
const skin=ramp('#07040d #0d0718 #150a26 #1f0e3a #34165f #5b2a9c #9d5cec #d9b8ff'),far=ramp('#07040d #0b0614 #120920 #190c2e #281148 #431f78 #7440b8 #a97ce0');
const claw=ramp('#461a84 #7a45c0 #b48ae6 #e2ccff #f6eaff #ffffff #ffffff'),dull=ramp('#2a1150 #4d2a86 #7a50b4 #a985da #cdb0f0 #e2ccff #f0e2ff');
const finger=ramp('#07040d #120920 #22103f #3a1a6c #5b2a9c #8a4ed8 #c39af6 #efdcff'),mats=[null,skin,claw,far,dull,finger,claw,far,dull].map((ramp,i)=>ramp&&{ramp,lamp:i%2?ramp.slice(2):ramp,base:i>4&&i%2?.2:i%2?.13:.34,key:i%2?.5:.6,shade:i%2?.7:.3,rim:i%2?.3:.12,take:i%2?.62:.4});

const back=(x,s)=>1+(s+1)*(x-1)**3+s*(x-1)**2;
const poolAt=n=>RX*(1-(1-clamp(n/9.6))**3)*(1-clamp((n-70.5)/13.5)**3);

const setup=keep(seed=>{
  const R=dice(seed,61),arms=[],drops=[],rings=[],air=[],motes=[],k=R()*256;
  // Four long arms as of old, two of them behind; small ones reach up between them, later and less far.
  const plan=[[-40,-6,1,1],[34,-6,1,3],[-61,5,1,0],[57,5,1,2],[-13,-9,.56,5],[13,8,.62,7],[-31,10,.5,9],[72,-3,.52,6],[-77,-2,.55,8]];
  plan.forEach(([x,y,size,at],i)=>{
    const small=size<1,rear=y<0,side=x<0?1:-1,big=small?size*R.in(.95,1.1):rear?.92*R.in(.96,1.04):R.in(1,1.08);
    arms.push({x:x+R.in(-4,4),y,side,rear,small,big,long:small?R.in(26,42):rear?R.in(82,96):R.in(62,74),lean:R.in(.14,.27)*(small?.6:1),bend:R.in(.42,.68)*(small?.7:1),face:R.in(.5,.95),
      up:9+at*1.8+R.in(0,1),ready:small?15.5+at*1.5:19.6+[0,1,0,1][i]*.9+R.in(0,.5),grab:small?21.4+at*1.5+R.in(0,1):25.6+[1.5,2.1,0,.7][i],down:small?41+at*.6:40.4+[2.4,3.4,0,1.2][i]+R.in(0,.5),last:small?R.in(10,12.5):R.in(17,18.5),ph:R()*TAU,u:R()*256,v:R()*256,
      fingers:Array.from({length:5},()=>({long:R.in(.93,1.07),lag:R.in(0,.5),bow:R.in(-.13,.13),ph:R()*TAU}))});
  });
  const fling=(a,at,m,k)=>{for(let i=0;i<m;i++)drops.push({x:a.x+R.in(-6,6)*a.big,y:a.y,at:at+R.in(0,1.4),vx:R.in(-4,4)*k,vy:-R.in(2.6,7.6)*k,r:R()<.3?2.4:R()<.6?1.7:1.1});rings.push({x:a.x,y:a.y,at,life:20,far:30*a.big});};
  for(const a of arms){fling(a,a.up,a.small?6:14,a.small?.62:1);fling(a,a.down+a.last-2,a.small?4:9,a.small?.5:.72);for(const late of [1,7.5])rings.push({x:a.x+a.side*(a.small?4:12),y:a.y,at:a.down+late,life:13,far:(a.small?20:34)*a.big,closing:true});}
  for(let i=0;i<8;i++)rings.push({x:R.in(-58,58),y:R.in(-7,8),at:R.in(8,62),life:18,far:R.in(12,24)});
  for(let i=0;i<13;i++)air.push({x:R.in(-66,66),at:R.in(5,58),life:R.in(18,27),size:R.in(8,15),up:R.in(.7,1.5),vx:R.in(-.35,.35),u:R()*256,v:R()*256});
  for(let i=0;i<20;i++)motes.push({x:R.in(-66,66),at:R.in(6,64),life:R.in(13,25),up:R.in(1.4,3.4),sway:R()*TAU,c:R()<.4?7:R()<.6?6:5});
  return {arms,drops,rings,air,motes,k};
});

// One bone in its flesh: a rod from `a` to `b` ([x,y,z] on the screen), `ra` thick at one end and `rb` at the other.
function rod(f,a,b,ra,rb,made,tone,keepOut,lines=0,u=0,seam=0){
  const dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2],l2=dx*dx+dy*dy,l=sqrt(l2)||1,most=max(ra,rb)+1;
  const x0=max(0,floor(min(a[0],b[0])-most)),x1=min(W-1,ceil(max(a[0],b[0])+most)),y0=max(0,floor(min(a[1],b[1])-most)),y1=min(H-1,ceil(max(a[1],b[1])+most));
  for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){
    const px=x+.5-a[0],py=y+.5-a[1],k=l2?clamp((px*dx+py*dy)/l2):0,ox=px-dx*k,oy=py-dy*k,r=max(.72,ra+(rb-ra)*k),d=(ox*ox+oy*oy)/(r*r);
    if(d>=1||keepOut&&keepOut(x+.5,y+.5))continue;
    const up=sqrt(1-d),across=(ox*-dy+oy*dx)/l/r;
    // Sinews run along the long rods.
    const g=lines?(grain(across*26+u,k*l*.32+u)-.5)*lines:0;
    f.put(y*W+x,a[2]+dz*k+up*r,ox/r,oy/r,up+.08,made,tone+g-(up<.3?.05:0)-(up<.52&&ox*.6+oy*.75>-.35*r?seam:0));
  }
}
const add=(a,b,k)=>[a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k],lean=(a,b,t)=>{const c=cos(t),s=sin(t);return [a[0]*c+b[0]*s,a[1]*c+b[1]*s,a[2]*c+b[2]*s];};

// What an arm does at frame n: how far it is out, how far it has cocked back, thrown itself in, and shut its hand.
function act(a,n){
  const e=clamp((n-a.up)/6.8),t=n-a.down,q=clamp(t/a.last);
  if(e<=0||q>=1)return null;
  // Down in two hauls with a dead stop between them. It never gives any of it back.
  const sunk=t<=0?0:.36*smooth(0,.26,q)+.64*smooth(.42,1,q)**1.2,cock=smooth(a.ready,a.ready+4.6,n)*(1-smooth(a.grab-.3,a.grab+1.7,n)),dash=back(clamp((n-a.grab)/3.6),.9);
  // The hand: loose, then wide open, then shut finger by finger while the palm is still flying in.
  const shut=lag=>{const k=clamp((n-a.grab-1.4-lag)/3);return k>0?mix(-.75,1,1-(1-k)**2):-.75*smooth(a.ready,a.ready+4,n);};
  const hold=smooth(a.grab+5,a.grab+7,n),squeeze=hold*(.5+.5*sin((n-a.grab)*1.05));
  return {out:back(e,1.5)*(1-sunk),sunk,cock,dash,shut,hold,squeeze,shake:hold*(1-.4*q)*(.02*sin(n*2.3+a.ph)+.014*sin(n*3.9+a.ph*2)),t};
}
function draw(f,a,n){
  const m=act(a,n);
  if(!m)return null;
  const z=a.big,S=a.side,X=OX+a.x,Y=OY+a.y,bone=a.rear||a.small?3:1,nail=bone+1,digit=bone+4,reach=a.long*m.out-(1-m.out)*36*z,depth=a.y*3,part=a.small?.7:1;
  // The arm: it leans out, further when it cocks; then swings in from the root and folds at the elbow.
  const low=X+S*3*m.dash*part,t1=-PI/2-S*(a.lean+.13*m.cock-(a.rear?.01:.1)*m.dash*part)+m.shake+.045*sin(n*.075+a.ph),t2=t1+S*(a.bend*.34+a.lean*.8-.2*m.cock+(a.rear?.02:.26)*m.dash*part+.34*m.sunk)-m.shake*2;
  const upper=a.long*.52,fore=a.long*(.48+.1*m.dash-.05*m.hold),start=[low,Y+(a.long-reach),depth],elbow=add(start,[cos(t1),sin(t1),0],upper),wrist=add(elbow,[cos(t2),sin(t2),.12],fore);
  const wide=6.6*z,taut=.24+.2*m.hold,pit=(x,y)=>y>Y+2.4*sqrt(max(0,1-((x-low)/(wide*1.9))**2));
  if(wrist[1]-46*z>Y)return null;
  rod(f,start,elbow,wide*1.06,wide*.74,bone,0,pit,taut,a.u);
  rod(f,elbow,add(elbow,[cos(t1),sin(t1),0],1),wide*.86,wide*.8,bone,.04,pit);
  const belly=add(elbow,[cos(t2),sin(t2),.1],fore*.36);
  rod(f,elbow,belly,wide*.74,wide*(.8+.08*m.hold),bone,0,pit,taut,a.v);rod(f,belly,wrist,wide*(.8+.08*m.hold),wide*.5,bone,0,pit,taut,a.v+30);
  // The hand: `D` from wrist to fingers, `N` the way the palm looks, `A` across the knuckles. The wrist is bent back
  // to cock it, snaps through with the throw, and rolls so that the shut fingers are turned to us.
  const g0=max(0,m.shut(.4)),h=z*(1+(a.small?.12:.27)*m.dash),t3=t2+S*(.14-.72*m.cock+(a.rear?.16:.3)*m.dash+.25*m.sunk)+m.shake*2,D=[cos(t3),sin(t3),.14],In=[-sin(t3)*S,cos(t3)*S,0],face=mix(a.face,1.02,max(g0,m.cock*.6)),N=[In[0]*cos(face),In[1]*cos(face),sin(face)],A=[D[1]*N[2]-D[2]*N[1],D[2]*N[0]-D[0]*N[2],D[0]*N[1]-D[1]*N[0]];
  const palm=13.5*h,span=7.1*h*(1+.1*m.cock-.05*m.squeeze),heel=add(wrist,D,2*h),local=([d,s,u])=>[0,1,2].map(i=>wrist[i]+(D[i]*d+A[i]*s*S+N[i]*u)*h);
  rod(f,wrist,heel,wide*.5,3.9*h,bone,0,pit);
  for(let i=0;i<4;i++){
    const o=(i-1.5)/1.5,F=a.fingers[i],g=m.shut((S>0?3-i:i)*.32+F.lag),w=max(0,-g),c=max(0,g),kn=add(add(add(wrist,D,palm*(1-.09*o*o)),A,o*span),N,-1.4*h*(1-o*o));
    rod(f,add(heel,A,o*2.4*h),kn,3.3*h,2.75*h,bone,-.02,pit);
    // Open, they fan out and lean back; shut, they roll up until the claws are sunk in the palm.
    const spread=.27*(1+1.1*w-.95*c)*o+F.bow*(.6-.5*c),way=lean(D,A,spread),L=[.94,1.08,1.04,.86][i]*F.long*h,fold=[-.45*w+1.4*c,.4-.12*w+(1.3+.05*m.squeeze)*c,.35+.05*w+.7*c];
    let at=kn,turn=0;
    [11.5,8.6,6.2].forEach((len,j)=>{
      turn+=fold[j]+(j?0:F.bow*(1-c));
      const to=add(at,lean(way,N,turn),len*L*(1-.1*c)),r=[2.6,2.3,1.85][j]*h*(1+.12*c);
      rod(f,at,to,r,r*.84,digit,j===1?.08*c:.02,pit,0,0,.2*c);rod(f,at,at,r*1.17,r*1.17,digit,.08+.12*m.hold*(j<2),pit,0,0,.12*c);at=to;
    });
    const mid=add(at,lean(way,N,turn+.22),4*h),tip=add(mid,lean(way,N,turn+.62),4.4*h);
    rod(f,at,mid,1.75*h,1.25*h,nail,.06,pit);rod(f,mid,tip,1.25*h,.4,nail,.16,pit);
  }
  // The thumb stands off toward the middle, and shuts last, across the fingers.
  const g=m.shut(1.7),c=max(0,g),w=max(0,-g),wideOpen=[[3.4,-5,0],[8.5,-11.5,3],[13-3*w,-17.5-2.5*w,5.5],[16.5-5*w,-21.5-4*w,7],[21-7*w,-26-5*w,6.5]],locked=[[3.4,-5.5,1],[7.2,-9.6,8.5],[9.8,-4.4,14.8],[10.2,2.2,16],[8.8,7.6,14]];
  const J=wideOpen.map((p,i)=>local(p.map((v,j)=>mix(v,locked[i][j],c)))),thick=[3.4,2.75,2.45,1.95];
  for(let i=0;i<3;i++){rod(f,J[i],J[i+1],thick[i]*h,thick[i+1]*h*.94,i?digit:bone,.07*c,pit,0,0,i?.26*c:0);if(i)rod(f,J[i],J[i],thick[i]*h*1.12,thick[i]*h*1.12,digit,.1+.1*m.hold,pit,0,0,.2*c);}
  rod(f,J[3],J[4],1.8*h,.45,nail,.14,pit);
  return {a,m,X:low,Y,wide,z,palm:local([9,0,8]),dir:D};
}

export function render(n,seed){
  n=floor(n);
  const out={w:W,h:H,color:new Uint32Array(W*H),light:new Uint32Array(W*H)};
  if(n<0||n>=T-6)return out;
  const S=setup(seed),r=poolAt(n),k=r/RX,ry=r*FLAT;
  if(r<1)return out;
  // 1. The pool: black tar that turns slowly, a broken lit lip, and rings where something breaks the skin of it.
  const edge=a=>1-.075*grain((a/TAU+.5)*768+S.k,n*.5)+.03*sin(a*5+n*.1),inside=(x,y)=>{const X=x/r,Y=y/ry,d=hypot(X,Y);return d/edge(Math.atan2(Y,X));};
  for(let y=-ceil(ry)-1;y<=ry+1;y++)for(let x=-ceil(r)-1;x<=r+1;x++){
    const d=inside(x+.5,y+.5);
    if(d>=1)continue;
    const a=Math.atan2(y/ry,x/r),g=grain((a/TAU+.5)*256+d*70-n*.75+S.k,d*70+n*.25),lip=y<0;
    out.color[(OY+y)*W+OX+x]=d>1-1.5/ry*(.4+.6*abs(sin(a)))-.012?(g>.36?C[lip?5:3]:C[lip?4:2]):d>.86&&lip?C[g>.5?3:2]:g>.93?C[3]:g>.8&&d>.3?C[2]:g>.5?C[1]:C[0];
  }
  for(const q of S.rings){
    const s=(n-q.at)/q.life;
    if(s<=0||s>=1)continue;
    for(const [late,tone] of [[0,s<.35?6:s<.7?5:4],[.22,s<.5?4:3]]){
      const R=q.closing?3+q.far*(1-max(0,s-late)**1.5):3+q.far*(1-(1-max(0,s-late))**2),m=ceil(R*7);if(s<late)continue;
      for(let i=0;i<m;i++){const a=i/m*TAU,x=q.x+R*cos(a),y=q.y+R*FLAT*1.25*sin(a);if(grain(i/m*512+S.k+q.x,40)<.3+.6*(q.closing?1-s*.6:s)||inside(x,y)>.95)continue;dot(out,OX+x,OY+y,C[q.closing?tone-1:tone]);}
    }
  }
  // 2. A little dark breath off the pool.
  const air=new Float32Array(W*H);
  for(const p of S.air){const t=n-p.at,s=t/p.life;if(s>0&&s<1)breathe(air,W,H,OX+p.x+p.vx*t,OY-4-p.up*t,p.size*(.7+.6*s),p.size*(.8+.9*s),.9*k*smooth(0,.2,s),p.u,p.v+t*.5,smooth(.2,1,s));}
  settle(out,air,[C[3],C[4],C[5]]);
  // 3. Arms and hands, in one relief under one light; the pool lights them from below.
  const f=new Relief(W,H,OX,OY,.16),seen=[];
  for(const a of S.arms){const q=draw(f,a,n);if(q)seen.push(q);}
  // Tar thrown up where they break through, and what drips off them.
  for(const p of S.drops){
    const t=n-p.at;
    if(t<=0)continue;
    const x=OX+p.x+p.vx*t*(1-.012*t),y=OY+p.y+p.vy*t+.36*t*t,v=p.vy+.72*t;
    if(y>OY+p.y+1)continue;
    rod(f,[x,y,p.y*3+12],[x-p.vx*.6,y-clamp(v,-5,5)*.8,p.y*3+12],p.r,.5,1,.12);
  }
  for(const q of seen){
    const from=q.a.grab+5.4;
    for(let i=0;i<(q.a.small?3:8);i++){
      const D=dice(seed,1300+i*7+floor(q.a.v)*17),t=n-from-i*(q.a.small?2.6:1.5)-D.in(0,1);
      if(t<=0||t>16)continue;
      const x=q.palm[0]+D.in(-7,7)*q.z+D.in(-.5,.5)*t,y=q.palm[1]+(5+D.in(0,4))*q.z+.3*t+.26*t*t;
      if(y>q.Y+1)continue;
      rod(f,[x,y,q.Y-OY+40],[x,y-min(6,1+t*.55),q.Y-OY+40],D.in(1.1,1.9)*q.z**.5,.5,1,.2);
    }
  }
  const body=new Uint32Array(W*H);
  f.paint(body,mats,[{x:OX,y:OY+6,z:44,reach:112,power:.78*k*(1-.42*smooth(39,48,n))}],[-.6,-.72,.36]);
  for(let i=0;i<body.length;i++)if(body[i])out.color[i]=body[i];
  // Where an arm stands in the tar the skin of it is drawn up a little, and shines.
  for(const q of seen){
    const w=q.wide*1.4;
    for(let x=-ceil(w);x<=w;x++){const e=sqrt(max(0,1-(x/w)**2)),y=q.Y+2.4*e,g=grain(x*5+S.k+q.X,n*2);if(inside(q.X+x-OX,y-OY)>.97)continue;dot(out,q.X+x,y,C[g>.7?6:g>.35?5:4]);if(abs(x)>q.wide*.7){dot(out,q.X+x,y-1,C[2]);if(abs(x)<q.wide*1.25)dot(out,q.X+x,y-2,C[1]);}}
  }
  // 4. What the grip does: air is driven off the back of the fist in short dark-violet strokes, never over it, and
  // tar is wrung out between the fingers for as long as it holds.
  for(const q of seen){
    const {a,m}=q,t=n-a.grab-3.6;
    if(t>=0&&t<6&&!a.small)for(let i=0;i<9;i++){const D=dice(seed,900+i+floor(a.u)*13),b=Math.atan2(q.dir[1],q.dir[0])+(D()<.5?-1:1)*D.in(.75,1.9),R=(21+t*3.4+D.in(0,4))*q.z,l=D.in(4,9)*(1-t/6);for(let s=0;s<l;s++)dot(out,q.palm[0]+cos(b)*(R+s),q.palm[1]+sin(b)*(R+s),C[t<2?(s<l/2?6:5):s<l/2?5:4]);}
  }
  for(const p of S.motes){const t=n-p.at,s=t/p.life;if(s<=0||s>=1)continue;const x=OX+p.x+5*sin(p.sway+t*.17),y=OY-4-p.up*t;dot(out,x,y,C[s<.6?p.c:4]);if(s<.4)dot(out,x,y+1,C[4]);glow(out,x,y,8,P,.3*(1-s));}
  // 5. Light: the pool's own, and a blink at each splash.
  glow(out,OX,OY-24,150,V,.24*k);glow(out,OX,OY-10,r*1.7+24,V,.32*k,.6);
  for(const q of S.rings)if(q.far>12&&!q.closing&&n>=q.at&&n<q.at+7)glow(out,OX+q.x,OY+q.y-12,48,P,.3*(1-(n-q.at)/7)**2*min(1,q.far/30));
  soften(out,24);
  return out;
}
