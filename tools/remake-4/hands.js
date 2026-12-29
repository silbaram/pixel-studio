// Shadow hands that burst out of a tar-black pool: long arms, large and small, whose fingers bend joint by joint
// and end in pale claws. They close in on whoever stands in the middle, strain, let go, snatch once more, and are
// hauled under in jerks, clawing for a hold until the last finger slips. Drawn for twice the density of cells.
// 93 frames of a thirtieth of a second. Where a thing is depends on the frame alone, so any frame can be asked for.
import {Relief,clamp,dice,glow,grain,keep,mix,smooth} from '../remake-1/relief-forge.js';
import {dot,over,ramp} from '../remake-2/quiet-ink.js';
import {breathe,settle} from '../remake-3/refined-air.js';
import {soften} from '../remake-3/vapor-ink.js';

const W=400,H=232,OX=200,OY=200,T=93,RX=84,FLAT=.19,TAU=Math.PI*2,{sin,cos,floor,ceil,max,min,abs,PI,sqrt,exp,hypot}=Math;
const C=ramp('#07040d #150a26 #2a1150 #461a84 #6f2cc0 #9d5cec #cfa6ff #f6eaff'),V=[111,44,192],P=[157,92,236];
const skin=ramp('#07040d #0d0718 #150a26 #1f0e3a #34165f #5b2a9c #9d5cec #d9b8ff'),far=ramp('#07040d #0b0614 #120920 #190c2e #281148 #431f78 #7440b8 #a97ce0');
const claw=ramp('#461a84 #7a45c0 #b48ae6 #e2ccff #f6eaff #ffffff #ffffff'),dull=ramp('#2a1150 #4d2a86 #7a50b4 #a985da #cdb0f0 #e2ccff #f0e2ff');
const mats=[null,skin,claw,far,dull].map((ramp,i)=>ramp&&{ramp,lamp:i%2?ramp.slice(2):ramp,base:i%2?.13:.34,key:i%2?.5:.6,shade:i%2?.7:.3,rim:i%2?.3:.12,take:i%2?.62:.4});

const back=(x,s)=>1+(s+1)*(x-1)**3+s*(x-1)**2;
const poolAt=n=>RX*(1-(1-clamp(n/9.6))**3)*(1-clamp((n-70.5)/13.5)**3);

const setup=keep(seed=>{
  const R=dice(seed,61),arms=[],drops=[],rings=[],air=[],motes=[],k=R()*256;
  // Four long arms as of old, two of them behind; small ones reach up between them, later and less far.
  const plan=[[-40,-6,1,1],[34,-6,1,3],[-61,5,1,0],[57,5,1,2],[-13,-9,.56,5],[13,8,.62,7],[-31,10,.5,9],[72,-3,.52,6],[-77,-2,.55,8]];
  plan.forEach(([x,y,size,at],i)=>{
    const small=size<1,rear=y<0,side=x<0?1:-1,big=small?size*R.in(.95,1.1):rear?.92*R.in(.96,1.04):R.in(1,1.08);
    arms.push({x:x+R.in(-4,4),y,side,rear,small,big,long:small?R.in(26,42):rear?R.in(82,96):R.in(62,74),lean:R.in(.14,.27)*(small?.6:1),bend:R.in(.42,.68)*(small?.7:1),face:R.in(.5,.95),
      up:9+at*1.8+R.in(0,1),shut:9+at*1.8+R.in(9,10.5),again:small?99:R.in(34,38),down:small?R.in(37,49):43.5+[6,0,9,3][i]*.9+R.in(0,1.5),last:small?R.in(9,12):R.in(14.5,17.5),ph:R()*TAU,u:R()*256,v:R()*256,
      fingers:Array.from({length:5},()=>({long:R.in(.93,1.07),lag:R.in(0,2.2),bow:R.in(-.13,.13),ph:R()*TAU}))});
  });
  const fling=(a,at,m,k)=>{for(let i=0;i<m;i++)drops.push({x:a.x+R.in(-6,6)*a.big,y:a.y,at:at+R.in(0,1.4),vx:R.in(-4,4)*k,vy:-R.in(2.6,7.6)*k,r:R()<.3?2.4:R()<.6?1.7:1.1});rings.push({x:a.x,y:a.y,at,life:20,far:30*a.big});};
  for(const a of arms){fling(a,a.up,a.small?6:14,a.small?.62:1);fling(a,a.down+a.last-2,a.small?4:9,a.small?.5:.72);rings.push({x:a.x,y:a.y,at:a.down+2,life:18,far:22*a.big});}
  for(let i=0;i<8;i++)rings.push({x:R.in(-58,58),y:R.in(-7,8),at:R.in(8,62),life:18,far:R.in(12,24)});
  for(let i=0;i<13;i++)air.push({x:R.in(-66,66),at:R.in(5,58),life:R.in(18,27),size:R.in(8,15),up:R.in(.7,1.5),vx:R.in(-.35,.35),u:R()*256,v:R()*256});
  for(let i=0;i<20;i++)motes.push({x:R.in(-66,66),at:R.in(6,64),life:R.in(13,25),up:R.in(1.4,3.4),sway:R()*TAU,c:R()<.4?7:R()<.6?6:5});
  return {arms,drops,rings,air,motes,k};
});

// One bone in its flesh: a rod from `a` to `b` ([x,y,z] on the screen), `ra` thick at one end and `rb` at the other.
function rod(f,a,b,ra,rb,made,tone,keepOut,lines=0,u=0){
  const dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2],l2=dx*dx+dy*dy,l=sqrt(l2)||1,most=max(ra,rb)+1;
  const x0=max(0,floor(min(a[0],b[0])-most)),x1=min(W-1,ceil(max(a[0],b[0])+most)),y0=max(0,floor(min(a[1],b[1])-most)),y1=min(H-1,ceil(max(a[1],b[1])+most));
  for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){
    const px=x+.5-a[0],py=y+.5-a[1],k=l2?clamp((px*dx+py*dy)/l2):0,ox=px-dx*k,oy=py-dy*k,r=max(.72,ra+(rb-ra)*k),d=(ox*ox+oy*oy)/(r*r);
    if(d>=1||keepOut&&keepOut(x+.5,y+.5))continue;
    const up=sqrt(1-d),across=(ox*-dy+oy*dx)/l/r;
    // Sinews run along the long rods.
    const g=lines?(grain(across*26+u,k*l*.32+u)-.5)*lines:0;
    f.put(y*W+x,a[2]+dz*k+up*r,ox/r,oy/r,up+.08,made,tone+g-(up<.3?.05:0));
  }
}
const add=(a,b,k)=>[a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k],lean=(a,b,t)=>{const c=cos(t),s=sin(t);return [a[0]*c+b[0]*s,a[1]*c+b[1]*s,a[2]*c+b[2]*s];};

// What an arm does at frame n: how far it is out, how closed its hand is, how hard it is hauled down.
function act(a,n){
  const e=clamp((n-a.up)/6.8),t=n-a.down,q=clamp(t/a.last);
  if(e<=0||q>=1)return null;
  // Down in two hauls. Between them it wins back a little.
  const sunk=t<=0?0:.4*smooth(0,.3,q)-.13*smooth(.32,.56,q)+.73*smooth(.6,1,q)**1.25;
  const shut=lag=>{
    const s=k=>clamp((n-lag-k)/4.4),first=back(s(a.shut),1.9),open=smooth(a.again-7,a.again-2,n-lag),second=back(s(a.again),1.9);
    const held=n>a.again?second:first*(1-.85*open);
    // Hauled under, the fingers fly open, then rake at the air again.
    return t>0?mix(held,q<.34?-.35:.45+.5*sin((n-lag*2)*.72+a.ph),smooth(0,3,t)):held;
  };
  const tight=n>a.shut&&t<0?1:t>0?1.5:0;
  return {out:back(e,1.5)*(1-sunk),sunk,q,shut,shake:tight*(.022*sin(n*1.57+a.ph)+.013*sin(n*2.6+a.ph*2)),pull:smooth(a.shut,a.shut+7,n)*(1-smooth(a.again-8,a.again-3,n))+smooth(a.again,a.again+5,n)*(t>0?1-.6*q:1),t};
}
function draw(f,a,n){
  const m=act(a,n);
  if(!m)return null;
  const z=a.big,S=a.side,X=OX+a.x,Y=OY+a.y,bone=a.rear?3:1,nail=bone+1,reach=a.long*m.out-(1-m.out)*36*z,depth=a.y*3;
  // The arm: up from the pool leaning out, then at the elbow in toward the middle; it draws its catch in and down.
  const grip=m.shut(0),low=X-S*(m.pull*2),t1=-PI/2-S*(a.lean+.11*m.pull)+m.shake+.045*sin(n*.075+a.ph),t2=t1+S*(a.bend*(.34+.6*m.pull)+a.lean*.8+.18*m.sunk)-m.shake*2;
  const upper=a.long*.52,fore=a.long*.48,start=[low,Y+(a.long-reach),depth],elbow=add(start,[cos(t1),sin(t1),0],upper),wrist=add(elbow,[cos(t2),sin(t2),.12],fore);
  const wide=6.6*z,pit=(x,y)=>y>Y+2.4*sqrt(max(0,1-((x-low)/(wide*1.9))**2));
  if(wrist[1]-46*z>Y)return null;
  rod(f,start,elbow,wide*1.06,wide*.74,bone,0,pit,.24,a.u);
  rod(f,elbow,add(elbow,[cos(t1),sin(t1),0],1),wide*.86,wide*.8,bone,.04,pit);
  const belly=add(elbow,[cos(t2),sin(t2),.1],fore*.36);
  rod(f,elbow,belly,wide*.74,wide*.8,bone,0,pit,.26,a.v);rod(f,belly,wrist,wide*.8,wide*.5,bone,0,pit,.26,a.v+30);
  // The hand: `D` from wrist to fingers, `N` the way the palm looks (to the middle and to us), `A` across the knuckles.
  const t3=t2+S*(.16+.3*max(0,grip)-.32*m.sunk)+m.shake*2,D=[cos(t3),sin(t3),.14],In=[-sin(t3)*S,cos(t3)*S,0],face=a.face,N=[In[0]*cos(face),In[1]*cos(face),sin(face)],A=[D[1]*N[2]-D[2]*N[1],D[2]*N[0]-D[0]*N[2],D[0]*N[1]-D[1]*N[0]];
  const palm=13.5*z,span=7.1*z,out=S*A[1]>0?1:-1,heel=add(wrist,D,2*z);
  rod(f,wrist,heel,wide*.5,3.9*z,bone,0,pit);
  for(let i=0;i<4;i++){
    const o=(i-1.5)/1.5,F=a.fingers[i],g=m.shut(F.lag),kn=add(add(add(wrist,D,palm*(1-.09*o*o)),A,o*span),N,-1.4*z*(1-o*o));
    rod(f,add(heel,A,o*2.4*z),kn,3.3*z,2.75*z,bone,-.02,pit);
    const spread=.27*(1-.62*clamp(g))*o+F.bow*.6,way=lean(D,A,spread),L=[1.02,1.16,1.1,.86][i]*F.long*z,fold=[mix(-.2,.62,g),mix(.5,1.02,g),mix(.42,.72,g)];
    let at=kn,turn=0;
    // Three joints to a finger, each a knuckle a little thicker than the bone behind it, and a hooked claw.
    [11.5,8.6,6.2].forEach((len,j)=>{
      turn+=fold[j]+(j?0:F.bow)+.05*sin(n*.9+F.ph)*(m.t>0?2:1);
      const to=add(at,lean(way,N,turn),len*L/1.05),r=[2.5,2.1,1.75][j]*z;
      rod(f,at,to,r,r*.8,bone,.02,pit);rod(f,at,at,r*1.17,r*1.17,bone,.07,pit);at=to;
    });
    const mid=add(at,lean(way,N,turn+.22),4*z),tip=add(mid,lean(way,N,turn+.62),4.4*z);
    rod(f,at,mid,1.75*z,1.25*z,nail,.06,pit);rod(f,mid,tip,1.25*z,.4,nail,.16,pit);
  }
  // The thumb comes across from the other side.
  const F=a.fingers[4],g=m.shut(F.lag),root=add(add(wrist,D,3.4*z),A,-out*5*z),dir=lean(lean(D,A,-out*(1.02-.3*g)),N,.2+.42*g);
  let at=add(root,dir,8*z);rod(f,root,at,3.3*z,2.5*z,bone,0,pit);
  [8.4,6].forEach((len,j)=>{const d=lean(dir,lean(N,D,.7),(j+1)*mix(.26,.72,g)),to=add(at,d,len*z);rod(f,at,to,(2.4-.3*j)*z,(1.9-.2*j)*z,bone,.02,pit);rod(f,at,at,2.7*z,2.7*z,bone,.06,pit);at=to;});
  const td=lean(dir,lean(N,D,.7),3*mix(.26,.68,g)),tip=add(at,td,7*z);rod(f,at,tip,1.7*z,.4,nail,.12,pit);
  return {m,X:low,Y,wide,z,palm:add(wrist,D,palm*.8)};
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
      const R=3+q.far*(1-(1-max(0,s-late))**2),m=ceil(R*7);if(s<late)continue;
      for(let i=0;i<m;i++){const a=i/m*TAU,x=q.x+R*cos(a),y=q.y+R*FLAT*1.25*sin(a);if(grain(i/m*512+S.k+q.x,40)<.3+.6*s||inside(x,y)>.95)continue;dot(out,OX+x,OY+y,C[tone]);}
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
  const body=new Uint32Array(W*H);
  f.paint(body,mats,[{x:OX,y:OY+6,z:44,reach:118,power:.95*k}],[-.6,-.72,.36]);
  for(let i=0;i<body.length;i++)if(body[i])out.color[i]=body[i];
  // Where an arm stands in the tar the skin of it is drawn up a little, and shines.
  for(const q of seen){
    const w=q.wide*1.4;
    for(let x=-ceil(w);x<=w;x++){const e=sqrt(max(0,1-(x/w)**2)),y=q.Y+2.4*e,g=grain(x*5+S.k+q.X,n*2);if(inside(q.X+x-OX,y-OY)>.97)continue;dot(out,q.X+x,y,C[g>.7?6:g>.35?5:4]);if(abs(x)>q.wide*.7){dot(out,q.X+x,y-1,C[2]);if(abs(x)<q.wide*1.25)dot(out,q.X+x,y-2,C[1]);}}
  }
  // 4. The snatch: a few short scratches of light round the closing claws.
  S.arms.forEach((a,j)=>{for(const at of [a.shut,a.again]){
    const t=n-at-2.5,q=seen.find(q=>q.X===OX+a.x-a.side*q.m.pull*2);
    if(t<0||t>=5||!q||a.small)continue;
    for(let i=0;i<7;i++){const D=dice(seed,900+j*31+i),b=D()*TAU,R=(17+t*4.2+D.in(0,5))*a.big,l=D.in(3,7)*(1-t/5);for(let s=0;s<l;s++)dot(out,q.palm[0]+cos(b)*(R+s),q.palm[1]+sin(b)*(R+s),C[t<2?7:s<l/2?5:6]);}
    glow(out,q.palm[0],q.palm[1],44,P,.5*(1-t/5)**2);
  }});
  for(const p of S.motes){const t=n-p.at,s=t/p.life;if(s<=0||s>=1)continue;const x=OX+p.x+5*sin(p.sway+t*.17),y=OY-4-p.up*t;dot(out,x,y,C[s<.6?p.c:4]);if(s<.4)dot(out,x,y+1,C[4]);glow(out,x,y,8,P,.3*(1-s));}
  // 5. Light: the pool's own, and a blink at each splash.
  glow(out,OX,OY-24,150,V,.24*k);glow(out,OX,OY-10,r*1.7+24,V,.32*k,.6);
  for(const q of S.rings)if(q.far>12&&n>=q.at&&n<q.at+7)glow(out,OX+q.x,OY+q.y-12,48,P,.3*(1-(n-q.at)/7)**2*min(1,q.far/30));
  soften(out,24);
  return out;
}
