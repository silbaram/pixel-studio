// A black pool opens and tendrils lash up out of it, no two alike: heavy ones that are all muscle at the root, long
// lean ones behind, thin whips between them. What moves them starts at the root and runs up, so the middle bends
// late and the tip last of all; it hooks over with its pale side and its suckers inward, now before a neighbour, now
// behind it. Then they draw their hooks tight and slide under, and the pool shuts. Drawn for twice the density of
// cells. 96 frames of a thirtieth of a second; where a thing is depends on the frame alone.
import {Relief,clamp,dice,glow,grain,keep,mix,smooth} from '../remake-1/relief-forge.js';
import {dot,ramp} from '../remake-2/quiet-ink.js';
import {breathe,settle} from '../remake-3/refined-air.js';
import {soften} from '../remake-3/vapor-ink.js';

const W=416,H=260,OX=208,OY=212,T=96,RX=80,FLAT=.19,TAU=Math.PI*2,{sin,cos,floor,ceil,max,min,abs,PI,sqrt,exp,hypot,atan2}=Math;
const C=ramp('#07040d #150c26 #2a1150 #461a84 #6f2cc0 #9d5cec #cfa6ff #f6eaff'),V=[111,44,192],P=[157,92,236];
const skin=ramp('#07040d #0b0616 #120a22 #1a0e33 #261148 #381868 #532592 #7a42c6 #a873ee'),far=ramp('#07040d #0a0614 #0e071a #140a25 #1b0d35 #28124e #3f1e74 #653aa6 #9a68de');
const pale=ramp('#1a0e33 #2c1553 #46227f #6638a8 #8a5acb #b088e2 #d6b8f8'),dim=ramp('#160b2a #23113f #371a63 #502b85 #6d45a6 #8e68c4 #b492dc'),cup=ramp('#1a0e33 #371a63 #6638a8 #a377dc #dcc2fb #f6eaff #ffffff');
const mats=[null,skin,far,pale,dim,cup].map((ramp,i)=>ramp&&{ramp,lamp:ramp.slice(2),base:i<3?.17:i<5?.25:.3,key:i<3?.44:.5,shade:.75,rim:i===1?.3:i===2?.22:.12,take:i<3?.5:.35});

const back=(x,s)=>1+(s+1)*(x-1)**3+s*(x-1)**2,ease=x=>x<.5?4*x**3:1-(2-2*x)**3/2;
const poolAt=n=>RX*(1-(1-clamp((n+1)/10.2))**3)*(1-clamp((n-75)/13.5)**3);

const setup=keep(seed=>{
  const R=dice(seed,71),all=[],drops=[],rings=[],air=[],motes=[],k=R()*256,pm=()=>R()<.5?-1:1;
  // [x, y, length, girth, how early]: two lean giants and a thick one behind, heavy ones before, whips between.
  const plan=[[-40,-7,112,8.2,3],[-9,-9,126,10.4,0],[39,-7,104,7.4,4],[-57,4,80,10.2,2],[4,7,74,11.4,5],[55,5,88,9.2,1],[-25,8,52,4.6,8],[24,-3,66,4.4,7],[68,0,42,3.8,9],[-70,-2,46,4,6]],last=[2,7,4,6,3,5,0,1,1,0];
  plan.forEach(([x,y,long,wide,early],i)=>{
    const side=x+R.in(-14,14)<0?-1:1,thin=wide<5;
    const a={x:x+R.in(-5,5),y,long:long*R.in(.92,1.08),wide:wide*R.in(.94,1.06),thin,rear:y<-4,side,lean:side*(.05+abs(x)/260)+R.in(-.09,.09),curl:R()<.74?-side:side,hook:R.in(3.1,4.7)*(thin?.85:1),from:R.in(.42,.58),taper:R.in(.72,1),bow:R.in(.22,.5)*pm(),knot:R.in(1.1,1.7),
      lag:R.in(9,15),a1:R.in(.17,.3),w1:R.in(.085,.125),p1:R()*TAU,a2:R.in(.05,.1),w2:R.in(.2,.28),p2:R()*TAU,A:R.in(.12,.2),turns:R.in(.8,1.25),om:R.in(.15,.21),ph:R()*TAU,z:R.in(.25,.55)*pm(),pz:R()*TAU,tilt:R.in(.3,.6)*pm(),roll:R.in(.35,.8),
      up:8.6+early*1.3+R.in(0,.8),down:45+last[i]*3+R.in(0,1.4),last:thin?12:15.5,whip:!thin&&R()<.5?{at:R.in(29,42),a:R.in(.5,.8)*pm()}:null};
    all.push(a);
    const fling=(at,m,q)=>{for(let j=0;j<m;j++)drops.push({x:a.x+R.in(-6,6),y:a.y,at:at+R.in(0,1.6),vx:R.in(-4.2,4.2)*q,vy:-R.in(3,8.2)*q,r:R()<.3?2.3:R()<.6?1.6:1});rings.push({x:a.x,y:a.y,at,life:20,far:thin?18:32});};
    fling(a.up,thin?5:12,thin?.6:.95);fling(a.down+a.last*.8,thin?3:7,.55);
    // It never stands still, and the pool never settles round it.
    for(let at=a.up+9+R.in(0,6);at<a.down+a.last-4;at+=R.in(8,12))rings.push({x:a.x,y:a.y,at,life:16,far:(thin?10:17)*R.in(.85,1.2),soft:true});
  });
  for(let i=0;i<14;i++)air.push({x:R.in(-62,62),at:R.in(5,58),life:R.in(18,27),size:R.in(8,15),up:R.in(.7,1.5),vx:R.in(-.35,.35),u:R()*256,v:R()*256});
  for(let i=0;i<24;i++)motes.push({x:R.in(-62,62),at:R.in(6,64),life:R.in(14,27),up:R.in(1.4,3.6),sway:R()*TAU,c:R()<.4?7:R()<.6?6:5});
  return {all,drops,rings,air,motes,k,drips:Array.from({length:18},()=>({i:floor(R()*7),at:R.in(20,52),s:R.in(.4,.9),r:R.in(1,1.8)}))};
});

// The middle line of a tendril from where it leaves the pool to its tip: [x,y,z, way, tilt, how far along, half width].
function spine(a,n){
  const e=clamp((n-a.up)/7),q=clamp((n-a.down)/a.last);
  if(e<=0||q>=1)return null;
  const out=back(e,1.5)*(1+.06*sin(PI*clamp(q/.3)))*(1-ease(clamp((q-.1)/.9))),L=a.long,hidden=max(0,(1-out)*L),pts=[],step=.9;
  let x=OX+a.x,y=OY+a.y+1,z=a.y*3.4;
  const push=(n-a.up)*7,slow=((n-a.up)*2.3)%(L*1.7)-8;
  for(let s=hidden;s<=L*max(1,out);s+=step){
    const u=min(1,s/L),m=n-u*a.lag,t=m-a.up;
    const sway=a.a1*sin(a.w1*m+a.p1)+a.a2*sin(a.w2*m+a.p2),wave=a.A*sin(u*TAU*a.turns-a.om*n+a.ph);
    // The first lash goes over to one side and is caught; the tip gets it long after the root.
    const lash=a.side*.62*exp(-(((t-3)/4.5)**2))-a.side*.3*exp(-(((t-11)/5)**2)),whip=a.whip?a.whip.a*(exp(-(((m-a.whip.at)/3.6)**2))-.45*exp(-(((m-a.whip.at-8)/5)**2))):0;
    const shut=mix(1.2,.12,smooth(-6,2,t))+.88*smooth(4,17,t)+.13*sin(a.w1*.9*m+a.ph)+.4*smooth(0,.5,q);
    const way=-PI/2+a.lean*(.7+.8*u)+a.bow*sin(PI*a.knot*u)*smooth(0,12,t+8)+(sway+lash+whip)*(.12+.95*u)+wave*(.15+.85*u)+a.curl*a.hook*shut*max(0,(u-a.from)/(1-a.from))**1.55;
    const el=a.z*sin(PI*1.3*u+a.pz)*smooth(.02,.34,u)+.28*u*sin(a.w1*.8*m+a.pz)+a.tilt*smooth(a.from,1,u);
    const bulge=1+.16*exp(-(((s-push)/13)**2))+.1*exp(-(((s-slow)/10)**2)),w=a.wide*((1-u)**a.taper*.94+.06*(1-u)**.3)*bulge*(1+.2*exp(-(s-hidden)/5))+.72;
    pts.push([x,y,z,way,el,u,w,s]);
    x+=cos(way)*cos(el)*step;y+=(sin(way)*cos(el)+sin(el)*.16)*step;z+=sin(el)*step;
  }
  return {pts,push,slow,L,q};
}
// Which way its pale side looks at a point of the line.
function under(a,p){const [,,,way,el,u]=p,k=a.roll+.35*sin(u*5+a.pz),c=cos(k),s=sin(k);return [-sin(way)*a.curl*c-cos(way)*sin(el)*s,cos(way)*a.curl*c-sin(way)*sin(el)*s,cos(el)*s];}

function draw(f,a,n){
  const m=spine(a,n);
  if(!m||m.pts.length<3)return null;
  const Y=OY+a.y,{pts}=m,root=pts[0],hide=a.rear?2:1,soft=a.rear?4:3,wide=root[6];
  const low=(x,y)=>y>Y+2.2*sqrt(max(0,1-((x-root[0])/(wide*1.25))**2));
  for(let i=0;i<pts.length;i++){
    const p=pts[i],[x,y,z,,,u,w,s]=p,B=under(a,p),lit=.3*exp(-(((s-m.push)/4)**2))+.17*exp(-(((s-m.slow)/3)**2));
    for(let j=max(0,floor(y-w));j<=min(H-1,y+w);j++)for(let k=max(0,floor(x-w));k<=min(W-1,x+w);k++){
      const ox=(k+.5-x)/w,oy=(j+.5-y)/w,d=ox*ox+oy*oy;
      if(d>=1||low(k+.5,j+.5))continue;
      const up=sqrt(1-d),at=j*W+k,Z=z+up*w;
      if(Z<=f.z[at])continue;
      const face=ox*B[0]+oy*B[1]+up*B[2],from=s-pts[0][7],belly=face>.62+.5*(1-smooth(3,30,from));
      f.put(at,Z,ox,oy,up+.05,belly?soft:hide,lit+(belly?.05:face>.5?-.09*smooth(8,30,from):0)-.13*(1-smooth(0,26,from)));
    }
  }
  // Suckers in two rows that pass each other, smaller and closer toward the tip.
  let next=m.L*.2,row=1;
  for(const p of pts){
    const [x,y,z,way,el,u,w,s]=p;
    if(s<next||w<1.7||s-pts[0][7]<5)continue;
    next=s+w*.62+1.3;row=-row;
    const B=under(a,p),t=[cos(way)*cos(el),sin(way)*cos(el),sin(el)],X=[t[1]*B[2]-t[2]*B[1],t[2]*B[0]-t[0]*B[2],t[0]*B[1]-t[1]*B[0]],c=cos(.36),k=sin(.36)*row,N=[0,1,2].map(i=>B[i]*c+X[i]*k),r=max(.9,w*.31);
    if(N[2]<.1)continue;
    const cx=x+N[0]*w*.95,cy=y+N[1]*w*.95,l=hypot(N[0],N[1])||1,ax=N[0]/l,ay=N[1]/l;
    for(let j=floor(cy-r-1);j<=cy+r;j++)for(let i=floor(cx-r-1);i<=cx+r;i++){
      if(i<0||j<0||i>=W||j>=H||low(i+.5,j+.5))continue;
      const dx=i+.5-cx,dy=j+.5-cy,g=(dx*ax+dy*ay)/max(.35,N[2]),h=dy*ax-dx*ay,d=(g*g+h*h)/(r*r);
      if(d<1)f.put(j*W+i,z+N[2]*w+1.1,N[0],N[1],N[2]+.05,5,(d>.4||r<1.5?.14:-.42)-(a.rear?.2:0));
    }
  }
  return {a,m,pts,wide,x:root[0],Y};
}
function bead(f,x,y,z,vx,vy,r){
  const l=min(7,hypot(vx,vy)*.8),k=l/(hypot(vx,vy)||1);
  for(let s=0;s<=1;s+=.2){const w=max(.7,r*(1-s*.7)),X=x-vx*k*s,Y=y-vy*k*s;for(let j=floor(Y-w);j<=Y+w;j++)for(let i=floor(X-w);i<=X+w;i++){const ox=(i+.5-X)/w,oy=(j+.5-Y)/w,d=ox*ox+oy*oy;if(d<1&&i>=0&&j>=0&&i<W&&j<H)f.put(j*W+i,z+sqrt(1-d)*w,ox,oy,sqrt(1-d)+.08,1,.16);}}
}

export function render(n,seed){
  n=floor(n);
  const out={w:W,h:H,color:new Uint32Array(W*H),light:new Uint32Array(W*H)};
  if(n<0||n>=T)return out;
  const S=setup(seed),r=poolAt(n),k=r/RX,ry=r*FLAT;
  // 1. The pool: black, turning slowly, with a broken lit lip and rings round whatever stands in it.
  const edge=a=>1-.07*grain((a/TAU+.5)*768+S.k,n*.5)+.03*sin(a*5+n*.1),inside=(x,y)=>{if(r<1)return 9;const X=x/r,Y=y/ry;return hypot(X,Y)/edge(atan2(Y,X));};
  if(r>=1)for(let y=-ceil(ry)-1;y<=ry+1;y++)for(let x=-ceil(r)-1;x<=r+1;x++){
    const d=inside(x+.5,y+.5);
    if(d>=1)continue;
    const a=atan2(y/ry,x/r),g=grain((a/TAU+.5)*256+d*70-n*.75+S.k,d*70+n*.25),lip=y<0;
    out.color[(OY+y)*W+OX+x]=d>1-1.5/ry*(.4+.6*abs(sin(a)))-.012?(g>.36?C[lip?5:3]:C[lip?4:2]):d>.86&&lip?C[g>.5?3:2]:g>.93?C[3]:g>.8&&d>.3?C[2]:g>.5?C[1]:C[0];
  }
  for(const q of S.rings){
    const s=(n-q.at)/q.life;
    if(s<=0||s>=1)continue;
    for(const [late,tone] of q.soft?[[0,s<.4?4:3]]:[[0,s<.35?6:s<.7?5:4],[.22,s<.5?4:3]]){
      if(s<late)continue;
      const R=4+q.far*(1-(1-(s-late))**2),m=ceil(R*7);
      for(let i=0;i<m;i++){const a=i/m*TAU,x=q.x+R*cos(a),y=q.y+R*FLAT*1.25*sin(a);if(grain(i/m*512+S.k+q.x,40)<.3+.6*s||inside(x,y)>.95)continue;dot(out,OX+x,OY+y,C[tone]);}
    }
  }
  // 2. A dark breath off it.
  const air=new Float32Array(W*H);
  for(const p of S.air){const t=n-p.at,s=t/p.life;if(s>0&&s<1)breathe(air,W,H,OX+p.x+p.vx*t,OY-4-p.up*t,p.size*(.7+.6*s),p.size*(.8+.9*s),.85*k*smooth(0,.2,s),p.u,p.v+t*.5,smooth(.2,1,s));}
  settle(out,air,[C[3],C[4],C[5]]);
  // 3. The tendrils and what they throw about, in one relief: who is before whom comes out by itself.
  const f=new Relief(W,H,OX,OY,.16),seen=[];
  for(const a of S.all){const q=draw(f,a,n);if(q)seen.push(q);}
  for(const p of S.drops){
    const t=n-p.at;
    if(t<=0)continue;
    const x=p.x+p.vx*t*(1-.012*t),y=p.y+p.vy*t+.4*t*t,v=p.vy+.8*t;
    if(y<=p.y+1){bead(f,OX+x,OY+y,p.y*3+14,p.vx,v,p.r);continue;}
    // What falls beside the pool lies there a moment and dries.
    const land=(-p.vy+sqrt(p.vy*p.vy+1.6))/.8,X=p.x+p.vx*land*(1-.012*land),s=(t-land)/15;
    if(s>1||n>86||inside(X,p.y)<1)continue;
    const w=1+p.r*1.5*(1-s*.6);for(let i=-ceil(w);i<=w;i++){dot(out,OX+X+i,OY+p.y+1,C[abs(i)<w*.5?0:1],1-s*.7);if(abs(i)<w*.45)dot(out,OX+X+i,OY+p.y,C[i<0?4:2],1-s);}
  }
  for(const d of S.drips){
    const a=S.all[d.i],t=n-d.at;
    if(t<0||t>16||d.at<a.up+10||d.at>a.down)continue;
    const p=spine(a,d.at)?.pts,b=p?.[floor(p.length*d.s)];
    if(b&&b[1]+b[6]+.3*t*t<OY+a.y)bead(f,b[0],b[1]+b[6]+.2*t+.3*t*t,b[2]+4,0,min(5,.6*t),d.r);
  }
  const body=new Uint32Array(W*H);
  f.paint(body,mats,[{x:OX,y:OY+4,z:40,reach:104,power:.72*k}],[-.6,-.72,.36]);
  // Wet skin: one narrow run of light along the shoulder of every bend, and none on the pale side.
  for(let i=0;i<body.length;i++){
    if(!body[i])continue;
    if(f.made[i]<3){const s=-.5*f.nx[i]-.6*f.ny[i]+.62*f.nz[i],g=grain((i%W)*1.7+S.k,floor(i/W)*1.7);if(s>.978&&g>.3)body[i]=C[f.made[i]===1?(s>.992&&g>.5?7:6):(s>.99?5:4)];}
    out.color[i]=body[i];
  }
  // The skin of the pool is drawn up round each root, and shines.
  for(const q of seen){
    const w=q.wide*1.35;
    for(let x=-ceil(w);x<=w;x++){const e=sqrt(max(0,1-(x/w)**2)),y=q.Y+2.3*e,g=grain(x*5+S.k+q.x,n*2);if(inside(q.x+x-OX,y-OY)>.97)continue;dot(out,q.x+x,y,C[g>.72?6:g>.35?5:4]);if(abs(x)>q.wide*.72){dot(out,q.x+x,y-1,C[2]);if(abs(x)<q.wide*1.2)dot(out,q.x+x,y-2,C[1]);}}
  }
  for(const p of S.motes){const t=n-p.at,s=t/p.life;if(s<=0||s>=1)continue;const x=OX+p.x+5*sin(p.sway+t*.17),y=OY-4-p.up*t;dot(out,x,y,C[s<.6?p.c:4]);if(s<.4)dot(out,x,y+1,C[4]);glow(out,x,y,8,P,.3*(1-s));}
  // 4. Light: the pool's own, a blink at each splash, and what runs up a tendril as it lashes.
  glow(out,OX,OY-28,160,V,.22*k);glow(out,OX,OY-10,r*1.7+24,V,.3*k,.6);
  for(const q of S.rings)if(q.far>16&&!q.soft&&n>=q.at&&n<q.at+7)glow(out,OX+q.x,OY+q.y-12,48,P,.3*(1-(n-q.at)/7)**2*min(1,q.far/32));
  for(const q of seen){const p=q.pts.find(p=>p[7]>=q.m.push);if(p)glow(out,p[0],p[1],20,P,.3);}
  soften(out,24);
  return out;
}
