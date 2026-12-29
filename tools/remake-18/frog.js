// A second drawing of critters/frog, twice as fine, from its own code: nothing is scaled up from the old frames.
// The beats are the original's: the throat swells twice, a blink at 27, the crouch from 28.5, off the ground at 36, the
// fly taken at 42, down again at 48.6, the gulp from 52.5 to 58.5, a new fly from 58.5; so are the greens, the size and
// a leap 44 cells high. The frog has a skeleton now. Its hind leg is thigh, shin, long foot and toes: folded in a Z when
// it sits, it opens joint after joint while the toes still push on the ground, trails stretched through the air, swings
// forward and folds again under the landing. The hands reach the ground first. The tongue is thrown at the fly where it
// really is, sticks to it and brings it home; the frog swallows as frogs do, with its eyes pressed shut.
// Body and limbs are rounded lumps that melt into each other, lit from the upper left.
// 78 frames; other seeds start elsewhere in the loop, as in the original.
import {clamp,dice,grain,keep,mix,smooth} from '../remake-1/relief-forge.js';
import {dot,over,ramp} from '../remake-2/quiet-ink.js';

const W=224,H=176,OX=112,OY=160,T=78,TAU=Math.PI*2,{sin,cos,floor,ceil,round,min,max,abs,sqrt,hypot,exp,atan2,PI}=Math;
const CROUCH=28.5,UP=36,SNAP=42,LAND=48.6,GULP=52.5,BACK=58.5,HOP=44;
const SKIN=ramp('#0a160c #173a18 #256024 #3a8a2e #4c9f38 #62b440 #84c958 #a8e070 #e8ffc0'),PALE=ramp('#3f3f1c #5e5a24 #8d8740 #bdb45a #d8d082 #efe9a8 #fbf8d4'),SAC=ramp('#6f8a3a #93a850 #b4c468 #d0dc88 #e6eeb0 #fbffe0');
const EYE=ramp('#0a160c #3a2a08 #7d5a12 #c89420 #ffd860 #fff6c8'),RED=ramp('#4a1626 #8a2c45 #b8455e #e8607a #ff9bab'),DUST=ramp('#544c5e #6f6579 #8a7f92 #aca2b3'),FLY=ramp('#141018 #57536e #c8d0e0 #c24a40 #8580a0');
const LIGHT=[-.46,.74,.49],SUB=3;
const wrap=t=>((t%T)+T)%T,seg=(t,a,b)=>clamp((t-a)/(b-a)),ease=u=>u*u*(3-2*u);
// A value led through moments [[frame, value], ...] without a kink; held before the first and after the last.
const lead=(t,list)=>{
  const n=list.length;if(t<=list[0][0])return list[0][1];if(t>=list[n-1][0])return list[n-1][1];
  let i=1;while(t>list[i][0])i++;
  const [a,p]=list[i-1],[b,q]=list[i],s=k=>k<=0||k>=n-1?0:(list[k+1][1]-list[k-1][1])/(list[k+1][0]-list[k-1][0]),h=b-a,u=(t-a)/h,v=1-u;
  return p*(1+2*u)*v*v+s(i-1)*h*u*v*v+q*u*u*(3-2*u)-s(i)*h*u*u*v;
};

// Where the fly is: three small rounds above the frog, gone while it is swallowed, then a new one from the left.
const home=t=>{const a=t/T*TAU*3;return [32+12*sin(a)+1.5*sin(a*7),80-6*sin(2*a)+1.2*sin(a*5)];};
const fly=t=>{
  t=wrap(t);if(t>SNAP&&t<BACK)return null;
  const [x,y]=home(t),k=wrap(t-BACK);if(k>=13.5)return [x,y];
  const u=1-(1-k/13.5)**3;return [mix(-104,x,u),mix(92,y,u)+3*sin(k)*(1-u)];
};

// Everything about the pose at one moment. Cells, x ahead, y up from the ground.
const pose=t=>{
  const air=t>=UP&&t<LAND,q=air?(t-UP)/(LAND-UP):0,age=wrap(t-LAND),by=air?HOP*4*q*(1-q):0;
  const sq=t>=CROUCH&&t<UP?-.23*ease(seg(t,CROUCH,34.5))+.1*seg(t,34.5,UP)**2:air?mix(.17,.03,min(1,q*2.2)):-.25*exp(-age/30*6.5)*cos(age/30*2.4*TAU);
  const turn=lead(t,[[0,.09],[CROUCH,.09],[34,-.06],[UP,.2],[38.5,.52],[42,.34],[45.5,-.02],[LAND,-.2],[51.5,-.07],[56,.1],[60,.09]]);
  const x=lead(t,[[0,0],[CROUCH,0],[34,-3.2],[UP,-1.5],[39,2.6],[LAND,1.6],[52,0],[60,0]]),gulp=smooth(GULP-1,GULP+1.5,t)*(1-smooth(BACK-1,BACK+1.5,t));
  let throat=0;for(const [a,b,k] of [[1.5,13.5,1],[15,25.5,1],[GULP,BACK,.42]])if(t>a&&t<b)throat=k*sin(PI*(t-a)/(b-a))**.7;
  const shut=max(smooth(25.6,26.8,t)*(1-smooth(27.6,29,t)),gulp,.55*smooth(LAND-1,LAND+.6,t)*(1-smooth(50.5,52,t))),open=smooth(39.4,40.6,t)*(1-smooth(43.8,45,t));
  const breath=air?0:sin(t/T*TAU*5)*.5,sx=1-.55*sq,sy=1+sq,c=cos(turn),s=sin(turn),cx=x-2,cy=14+by+12*sq+(air?0:breath*.25);
  // From the frog's own upright frame (its middle is at (-2,14)) to the ground's and back.
  const out=(lx,ly)=>{const a=(lx+2)*sx,b=(ly-14)*sy;return [cx+a*c-b*s,cy+a*s+b*c];};
  const into=(X,Y)=>{const a=X-cx,b=Y-cy;return [(a*c+b*s)/sx-2,(b*c-a*s)/sy+14];};
  return {t,air,q,age,by,sq,turn,x,throat,gulp,shut,open,breath,sx,sy,c,s,out,into};
};

// Two bones between two points: where the joint is. `side` 1 bends it forward and up, -1 back.
const THIGH=13,SHIN=13,FOOT=11,ARM=7.6,FORE=8;
const joint=(ax,ay,bx,by,l1,l2,side)=>{
  let dx=bx-ax,dy=by-ay,d=hypot(dx,dy)||1e-3;const most=(l1+l2)*.998;if(d>most){bx=ax+dx/d*most;by=ay+dy/d*most;dx=bx-ax;dy=by-ay;d=most;}
  const a=(l1*l1-l2*l2+d*d)/(2*d),h=sqrt(max(0,l1*l1-a*a));return [ax+dx/d*a-dy/d*h*side,ay+dy/d*a+dx/d*h*side,bx,by];
};
// The hind leg. Its toes stay where they are while the leg can reach them; then they trail, and come forward to land.
const hind=(P,far)=>{
  const {t}=P,[hx,hy]=P.out(-15+(far?3:0),9.5+(far?1:0)),plant=far?5:0,late=far?.35:0,ground=far?2.6:1.2;
  let toe=[plant,ground],way=-.08;
  const reach=a=>hypot(toe[0]-FOOT*cos(a)-hx,toe[1]-FOOT*sin(a)-hy);
  if(t>=CROUCH&&t<LAND+4){
    while(way>-1.9&&reach(way)>(THIGH+SHIN)*.985)way-=.04;
    const s=t-late,free=smooth(37.4,38.6,s)*(1-smooth(LAND-1.6,LAND,s));
    if(free>0){
      const fx=lead(s,[[37,-9],[39.5,-24],[42.5,-31],[44.5,-22],[46.5,-1],[LAND,13]]),fy=lead(s,[[37,-32],[39.5,-26],[42.5,-14],[44.5,-13],[46.5,-15],[LAND,-9]]),w=lead(s,[[37,-1.75],[39.5,-2.35],[42.5,-2.75],[44.5,-2.2],[46.5,-.95],[LAND,-.12]]);
      toe=[mix(toe[0],hx+fx,free),max(ground,mix(toe[1],hy+fy,free))];way=mix(way,w,free);
    }
  }
  const ax=toe[0]-FOOT*cos(way),ay=max(ground,toe[1]-FOOT*sin(way)),[kx,ky,ex,ey]=joint(hx,hy,ax,ay,THIGH,SHIN,1);
  return {hip:[hx,hy],knee:[kx,ky],heel:[ex,ey],toe,way,spread:lead(t,[[UP,1],[38.5,.35],[43,.3],[47.5,1.25],[52,1]])};
};
const fore=(P,far)=>{
  const {t}=P,[sx,sy]=P.out(8+(far?5:0),9.5+(far?.6:0)),at=far?20:14,ground=far?2.4:1;
  let hand=[at,ground];
  const free=smooth(UP-.4,UP+1,t)*(1-smooth(LAND-1.4,LAND-.5,t));
  if(free>0){const fx=lead(t,[[UP,3],[39,-5],[43,-3],[46,7],[LAND,8]]),fy=lead(t,[[UP,-9],[39,-9],[43,-8.5],[46,-11],[LAND,-11]]);hand=[mix(at,sx+fx,free),max(ground,mix(ground,sy+fy,free))];}
  const [ex,ey,hx,hy]=joint(sx,sy,hand[0],hand[1],ARM,FORE,-1);
  return {hip:[sx,sy],knee:[ex,ey],toe:[hx,max(ground,hy)],way:lead(t,[[UP,0],[39,-1.7],[43,-1.4],[46.5,-.5],[LAND,0]]),spread:lead(t,[[UP,1],[39,.4],[45,.9],[48,1.3],[53,1]])};
};

// The bench: lumps are laid on a sheet three times finer than the picture, near ones hide far ones and neighbours run
// into each other softly. Then every cell takes what most of its nine parts show.
const BW=104,BH=112,FW=BW*SUB,FH=BH*SUB,BX=OX-52,BY=OY-106,Z=new Float32Array(FW*FH),NX=new Float32Array(FW*FH),NY=new Float32Array(FW*FH),NZ=new Float32Array(FW*FH),MAT=new Uint8Array(FW*FH),VAL=new Float32Array(FW*FH),COVER=new Uint8Array(BW*BH);
let box=[0,0,0,0];
const clear=(x0,y0,x1,y1)=>{box=[max(0,floor(x0+OX-BX))*SUB,max(0,floor(OY-y1-BY))*SUB,min(BW,ceil(x1+OX-BX))*SUB-1,min(BH,ceil(OY-y0-BY))*SUB-1];for(let j=box[1];j<=box[3];j++){Z.fill(-1e6,j*FW+box[0],j*FW+box[2]+1);MAT.fill(0,j*FW+box[0],j*FW+box[2]+1);}};
const lay=(o,z,nx,ny,nz,soft)=>{
  const a=Z[o];if(a<-1e5){Z[o]=z;NX[o]=nx;NY[o]=ny;NZ[o]=nz;MAT[o]=1;return;}
  const k=clamp(.5+(z-a)/(2*soft)),h=max(0,1-abs(z-a)/soft);
  Z[o]=max(a,z)+h*h*soft*.25;NX[o]+=(nx-NX[o])*k;NY[o]+=(ny-NY[o])*k;NZ[o]+=(nz-NZ[o])*k;
};
const cells=(x0,y0,x1,y1,each)=>{
  const i0=max(box[0],floor((x0+OX-BX)*SUB)),i1=min(box[2],ceil((x1+OX-BX)*SUB)),j0=max(box[1],floor((OY-y1-BY)*SUB)),j1=min(box[3],ceil((OY-y0-BY)*SUB));
  for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++)each(j*FW+i,(i+.5)/SUB+BX-OX,OY-BY-(j+.5)/SUB);
};
// A limb between two joints, thicker at one end.
const limb=([ax,ay],[bx,by],r0,r1,z0=0,z1=0,soft=2)=>{
  const dx=bx-ax,dy=by-ay,L=dx*dx+dy*dy||1e-3,r=max(r0,r1);
  cells(min(ax,bx)-r,min(ay,by)-r,max(ax,bx)+r,max(ay,by)+r,(o,x,y)=>{
    const u=clamp(((x-ax)*dx+(y-ay)*dy)/L),R=mix(r0,r1,u)*(1+.1*sin(PI*u)),px=x-ax-dx*u,py=y-ay-dy*u,d=px*px+py*py;if(d>=R*R)return;
    const h=sqrt(R*R-d);lay(o,mix(z0,z1,u)+h,px/R,py/R,h/R,soft);
  });
};
// Turns the sheet into cells of the picture. `tint(value, ...)` picks the colour; a dark edge goes round what was laid.
function print(f,tint,edge){
  const c0=floor(box[0]/SUB),c1=min(BW-1,floor(box[2]/SUB)),r0=floor(box[1]/SUB),r1=min(BH-1,floor(box[3]/SUB));
  for(let r=r0;r<=r1;r++)for(let c=c0;c<=c1;c++){
    const n=[0,0,0,0,0],v=[0,0,0,0,0];let any=0;
    for(let b=0;b<SUB;b++)for(let a=0;a<SUB;a++){const o=(r*SUB+b)*FW+c*SUB+a,m=MAT[o];if(m){any++;n[m]++;v[m]+=VAL[o];}}
    let m=0;if(any>4){m=1;for(let k=2;k<5;k++)if(n[k]>n[m])m=k;const x=BX+c,y=BY+r;if(x>0&&y>0&&x<W-1&&y<H-1)f.color[y*W+x]=tint(m,v[m]/n[m]);}
    COVER[r*BW+c]=m;
  }
  if(edge)for(let r=r0;r<=r1;r++)for(let c=c0;c<=c1;c++){
    if(COVER[r*BW+c])continue;
    const up=r>r0&&COVER[(r-1)*BW+c],down=r<r1&&COVER[(r+1)*BW+c],left=c>c0&&COVER[r*BW+c-1],right=c<c1&&COVER[r*BW+c+1];
    if(up||down||left||right)over(f.color,(BY+r)*W+BX+c,edge,up||left?1:.88);
  }
}
const shade=o=>{const l=hypot(NX[o],NY[o],NZ[o])||1;return (NX[o]*LIGHT[0]+NY[o]*LIGHT[1]+NZ[o]*LIGHT[2])/l;};
const pick=(set,v)=>set[clamp(floor(v),0,set.length-1)];

// Trunk and head in the frog's own frame: [x, y, along, across, deep, z, turned by].
const LUMPS=[[-13,12,9.5,8.6,8,0,.1],[-4,13.4,15,10.4,10,0,.12],[5.5,12.4,9.5,9,9,1,0],[12.5,18,11.4,8,8.4,1.5,-.12],[18.6,16.8,6.6,5.4,5.6,1.5,-.16]];
const plan=keep(seed=>{
  const roll=dice(seed,1801);
  // Spots that lie along the back, larger ones behind; the original's four are among them.
  const spots=[[-11,19.6,3.5],[-2,21,2.9],[-17.6,14.4,2.5],[4,21.6,2],[-6.4,16.4,1.9],[1.6,16.6,1.5],[16.6,22,1.5],[-20,10,1.6]].map(([x,y,r])=>({x:x+roll.in(-.5,.5),y:y+roll.in(-.4,.4),r:r*roll.in(.92,1.1),p:roll()*TAU,k:roll.in(.82,1.2)}));
  const puff=(at,n,pow,salt)=>Array.from({length:n},(_,i)=>{const s=i%2?1:-1;return {at,s,x:s*roll.in(3,15),v:roll.in(16,60)*pow,r:roll.in(3,5.8)*(.6+.4*pow),up:roll.in(1,8)*pow,life:roll.in(17,33)*(.6+.4*pow),u:roll()*200,v0:roll()*200,z:roll.in(-1,1),salt};});
  const dust=[...puff(UP+.8,9,.6),...puff(LAND,15,1)],grit=Array.from({length:10},(_,i)=>({at:i<3?UP+1:LAND,x:roll.in(-16,16),vx:roll.in(-1.5,1.5),vy:roll.in(1.4,3.4),big:i%3===0,z:roll.in(-1,3)}));
  return {shift:round((((seed-1)*.618%1)+1)%1*T),spots,dust,grit,u:roll()*200};
});

function toes(f,L,tones,edge,n,long){
  // Long toes with a thin web between them, spread from the end of the foot.
  const [x,y]=L.toe,flat=clamp(1-abs(sin(L.way))*1.4),tips=[];
  for(let k=0;k<n;k++){const s=(k/(n-1)-.5)*L.spread,a=L.way+s*mix(1.25,.5,flat),l=long*(1-.22*abs(s));tips.push([x+cos(a)*l,y+sin(a)*l+(flat>.5?-(k/(n-1))*1.2+.6:0)]);}
  const at=(X,Y,c,a=1)=>dot(f,OX+X,OY-max(.2,Y),c,a);
  for(let k=1;k<n;k++)for(let u=.15;u<.7;u+=.12)for(let v=.2;v<.9;v+=.2)at(mix(x,mix(tips[k-1][0],tips[k][0],v),u),mix(y,mix(tips[k-1][1],tips[k][1],v),u),tones[0],.9);
  for(const [tx,ty] of tips){const m=ceil(hypot(tx-x,ty-y)*1.4);for(let i=0;i<=m;i++){const X=mix(x,tx,i/m),Y=mix(y,ty,i/m);if(Y>1.4)at(X,Y-1,edge,.8);at(X,Y,tones[i===m?2:1]);}}
}
function leg(f,P,L,far,u){
  const {hip,knee,heel,toe}=L,xs=[hip[0],knee[0],heel?.[0]??toe[0],toe[0]],ys=[hip[1],knee[1],heel?.[1]??toe[1],toe[1]];
  clear(min(...xs)-8,max(-1,min(...ys)-8),max(...xs)+8,max(...ys)+8);
  if(heel){limb(hip,knee,6,4.3,2,3,2.5);limb(knee,heel,4.2,2.3,1.5,.5,2);limb(heel,toe,2.4,1.5,0,0,1.5);}
  else{limb(hip,knee,3.7,2.6,2,2,2);limb(knee,toe,2.6,1.6,1.5,1,1.5);}
  const bars=(a,b,x,y)=>{const dx=b[0]-a[0],dy=b[1]-a[1],l=dx*dx+dy*dy||1,k=((x-a[0])*dx+(y-a[1])*dy)/l,side=((x-a[0])*dy-(y-a[1])*dx)/sqrt(l);return [k,side];};
  cells(-60,-2,60,110,(o,x,y)=>{
    if(!MAT[o])return;
    const day=shade(o);let v=(far?2.2:3.9)+(far?2.2:3.9)*(day-.42);
    if(heel){
      // Dark bars across thigh and shin; they stay on the skin while the joints move.
      const [k,s]=bars(hip,knee,x,y),[m]=bars(knee,heel,x,y),nearShin=hypot(x-heel[0],y-heel[1])<hypot(x-hip[0],y-hip[1]);
      const at=nearShin?m*3.2+.2:k*2.7+.12*s;if(!far&&at-floor(at)<.36&&(nearShin?m>.1&&m<.95:k>.15&&k<.95)&&day>.05)v-=1.6;
    }
    if(!far&&day>.93)v+=.9;
    if(y<2.2)v-=.7;
    VAL[o]=v+(grain(x*9+u,y*9)>.8?-.35:0);
  });
  print(f,(m,v)=>SKIN[clamp(floor(v),1,7)],far?SKIN[0]:SKIN[1]);
  toes(f,L,far?[SKIN[1],SKIN[2],SKIN[2]]:[SKIN[2],SKIN[4],SKIN[6]],SKIN[0],heel?4:3,heel?6.5:4.6);
}

function body(f,P,S){
  const {out,into,c,s,sx,sy,throat,open}=P,[mx,my]=out(-2,16);
  clear(mx-34,max(-1,my-28),mx+36,my+28);
  // Lumps, looked at in the frog's own frame, so that turning and squashing the frog squashes all of them together.
  const swell=1+.018*P.breath,all=LUMPS.map(([x,y,a,b,d,z,w],i)=>[x,y,a,b*(i<3?swell:1),d,z,cos(w),sin(w)]);
  if(P.gulp>0)all.push([lead(P.t,[[GULP,15],[BACK,5]]),9.5,4.6,3.8*P.gulp+.5,4,5,1,0]);
  cells(mx-34,-1,mx+36,my+28,(o,X,Y)=>{
    const [x,y]=into(X,Y);
    for(const [cx,cy,a,b,d,z,cw,sw] of all){
      const dx=x-cx,dy=y-cy,p=(dx*cw+dy*sw)/a,q=(dy*cw-dx*sw)/b,r=p*p+q*q;if(r>=1)continue;
      const h=sqrt(1-r),n0=p/a,n1=q/b,lx=(n0*cw-n1*sw)/sx,ly=(n0*sw+n1*cw)/sy,nz=h/d,l=hypot(lx,ly,nz);
      lay(o,z+h*d,(lx*c-ly*s)/l,(lx*s+ly*c)/l,nz/l,5);
    }
    if(!MAT[o])return;
    const day=shade(o),g=grain(x*7+S.u,y*7+40),line=9.6+1.1*sin(x*.5+1)+(x<-8?-(x+8)*-.55:0)+(g-.5)*2.2;
    // The belly is pale up to a wavering line, the back green; a light ridge runs from the eye to the hip.
    if(y<line&&x>-12){MAT[o]=2;VAL[o]=3.7+3.2*(day-.3)-(y<line-3.5?.5:0)-(P.air?0:smooth(6,2,Y)*1.2);return;}
    let v=4.5+4.3*(day-.42);
    const ridge=21.2-.012*(x+1)**2-.05*(x+1);if(x>-16&&x<5&&abs(y-ridge)<.8)v+=.9;
    let mark=9;for(const k of S.spots){const w=1+.16*sin(3*atan2(y-k.y,x-k.x)+k.p);mark=min(mark,hypot((x-k.x)*k.k,y-k.y)/(k.r*w));}
    if(mark<1)v=min(v-2.4,mark>.76?2.6:3.4);else if(mark<1.4&&day>.2)v+=.6;
    // The drum of the ear behind the eye.
    const ear=hypot(x-3.4,(y-18.6)*1.1);if(ear<2.7)v+=ear>1.8?-1.5:ear<.8?.7:-.4;
    if(y<line+4&&g>.72)v-=.7;
    if(day>.955)v+=1.1;
    VAL[o]=v;
  });
  // The far eye looks over the head.
  const [ox,oy]=out(17.2,26.2);
  for(let j=-5;j<=5;j++)for(let i=-5;i<=5;i++){const d=hypot(i,j);if(d<5.4)dot(f,OX+ox+i,OY-oy-j,d>4.4?SKIN[0]:j>2.6||d>3.6?SKIN[j>2.6?5:4]:P.shut>.5?SKIN[4]:abs(j-.8)<.9&&i>-2?EYE[0]:EYE[j>1?4:3]);}
  print(f,(m,v)=>m===2?PALE[clamp(floor(v),1,6)]:SKIN[clamp(floor(v),1,8)],SKIN[0]);
  const put=(x,y,col,a)=>{const [X,Y]=out(x,y);dot(f,OX+X,OY-Y,col,a);};

  // The throat: loose folds when it is empty, a tight bright bladder when it is full.
  if(throat>.04){
    const r=2+6*throat,[tx,ty]=out(15.5,10.8-r*.12),R=ceil(r+2);
    for(let j=-R;j<=R;j++)for(let i=-R;i<=R;i++){
      const X=floor(OX+tx)+i,Y=floor(OY-ty)+j,px=(X+.5-OX-tx)/(r*1.12),py=(OY-ty-Y-.5)/r,d=px*px+py*py;if(d>=1.32)continue;
      if(Y>=OY)continue;
      if(d>=1){if(py<.35||px>.5)dot(f,X,Y,py<0?SKIN[0]:SKIN[2],.9);continue;}
      const h=sqrt(1-d),day=px*LIGHT[0]+py*LIGHT[1]+h*LIGHT[2],vein=throat>.5&&abs(sin(px*7+py*2.4))<.16&&d>.25;
      // Light comes through it from behind, so its lower right is not dark but warm.
      dot(f,X,Y,pick(SAC,1.4+3*day+(px>.3&&py<-.2?.9:0)-(vein?.7:0)));
    }
    dot(f,OX+tx-r*.42,OY-ty-r*.45,SAC[5]);if(r>4.5){dot(f,OX+tx-r*.42+1,OY-ty-r*.45,SAC[5]);dot(f,OX+tx-r*.42,OY-ty-r*.45+1,SAC[5]);}
  }else for(let k=0;k<3;k++)put(12+k*2.6,10.4+k*.7,PALE[2]);

  // The mouth: a long line that turns up under the eye; open, a red hollow between the jaws.
  const lip=x=>15.4+.028*(x-15)**2-(x>21?(x-21)*.12:0);
  if(open>.05)for(let x=11;x<=25;x+=.4){const gap=5.4*open*((x-11)/14)**.8;for(let y=-gap;y<=.4;y+=.45)put(x,lip(x)+y,y<-gap+.9?PALE[3]:y>-.6?RED[0]:RED[1]);}
  for(let x=7.5;x<=24.6;x+=.45)put(x,lip(x),SKIN[1]);
  put(6.8,lip(7)+.7,SKIN[1]);put(22.6,19.7,SKIN[1]);

  // The eye: a gold ball with a lying pupil that follows the fly. The lids close over it; it sinks when the frog swallows.
  const [ex,ey]=out(10.6,26-2.4*P.gulp),r=6.1,look=fly(P.t)??home(SNAP),dx=look[0]-ex,dy=look[1]-ey,dl=hypot(dx,dy)||1,gx=dx/dl*1.1,gy=dy/dl*1;
  for(let j=-7;j<=7;j++)for(let i=-7;i<=7;i++){
    const X=floor(OX+ex)+i,Y=floor(OY-ey)+j,px=X+.5-OX-ex,py=OY-ey-Y-.5,d=hypot(px,py);if(d>=r+1)continue;
    if(d>=r){if(py>-1.5)dot(f,X,Y,SKIN[0]);continue;}
    const day=(px*LIGHT[0]+py*LIGHT[1])/r,lid=d>r-1.35&&(py>.5||P.shut>.2),closed=py>r-1.3-(r*1.75)*P.shut||py<-r+1+(r*.5)*P.shut;
    if(lid||closed){const seam=P.shut>.8&&abs(py+2.3)<.6;dot(f,X,Y,seam?SKIN[0]:SKIN[clamp(floor(4.6+3.2*day),2,7)]);continue;}
    if(d>r-1.35){dot(f,X,Y,SKIN[py<-2?3:4]);continue;}
    const pupil=((px-gx)/2.9)**2+((py-gy)/1.55)**2<1;
    dot(f,X,Y,pupil?EYE[0]:d>r-2.2?EYE[py>0?2:2]:EYE[clamp(floor(3.4+1.5*day),2,4)]);
  }
  if(P.shut<.4){dot(f,OX+ex+gx-1.6,OY-ey-gy-1.6,EYE[5]);dot(f,OX+ex+gx-.6,OY-ey-gy-1.6,EYE[5]);dot(f,OX+ex+gx+1.6,OY-ey-gy+.8,EYE[3]);}
}

// The tongue leaves the mouth at 40.2, meets the fly at 42 and is back at 44.4 with it.
function tongue(f,P){
  const {t}=P;if(t<=40.2||t>=44.6)return;
  const [mx,my]=P.out(21,14.6),[fx,fy]=home(SNAP),k=t<SNAP?1-(1-(t-40.2)/1.8)**2:t<42.5?1:1-ease(seg(t,42.5,44.5)),x=mix(mx,fx,k),y=mix(my,fy,k),dx=x-mx,dy=y-my,l=hypot(dx,dy)||1,n=ceil(l*2);
  // Thrown, it is stretched nearly straight; drawn home it goes slack and bends.
  const slack=(t<SNAP?.6:2.4)*sin(PI*min(1,k));
  for(let i=0;i<=n;i++){
    const u=i/n,b=slack*sin(PI*u)*(t<SNAP?1:cos(u*4)),X=mx+dx*u-dy/l*b,Y=my+dy*u+dx/l*b,w=mix(1.5,.8,u);
    for(let e=-w;e<=w;e+=.5)dot(f,OX+X-dy/l*e,OY-Y-dx/l*e,RED[e>w*.4?4:e<-w*.3?2:3]);
  }
  for(let j=-2;j<=2;j++)for(let i=-2;i<=2;i++)if(hypot(i,j)<2.4)dot(f,OX+x+i,OY-y+j,RED[i+j<-1?4:i+j>1?2:3]);
  if(t>=SNAP){buzz(f,x+1,y+.6,t,true);if(t<43.2)for(const a of [.3,1.5,2.6,-.7]){const r=5+(t-SNAP)*2.5;dot(f,OX+x+cos(a)*r,OY-y-sin(a)*r,EYE[4]);dot(f,OX+x+cos(a)*(r+1),OY-y-sin(a)*(r+1),EYE[3],.8);}}
}
function buzz(f,x,y,t,stuck){
  const X=OX+x,Y=OY-y,a=round(t)&1;
  // Wings are a blur of two strokes; the body has a blue rim, or it would be lost on dark ground.
  for(const s of [-1,1])for(let i=1;i<=3;i++){const h=stuck?-.4*i:a?1.1*i:.35*i;dot(f,X+s*i+.5,Y-1.5-h,FLY[2],i<3?.85:.55);if(!stuck&&i>1)dot(f,X+s*i+.5,Y-1.5-(a?.3*i:1*i),FLY[2],.28);}
for(let i=-2;i<=2;i++){if(abs(i)<2)dot(f,X+i,Y-1,FLY[4]);dot(f,X+i,Y,FLY[i===2?3:i<0?1:0]);if(abs(i)<2)dot(f,X+i,Y+1,FLY[i<0?1:0]);}
}

function dust(f,S,t,front){
  for(const p of S.dust){
    if(p.z>0!==front)continue;
    const age=wrap(t-p.at),k=age/p.life;if(k>=1)continue;
    const go=p.v/3.5*2*(1-exp(-age/30*3.5)),r=p.r*(.55+1.05*(1-(1-k)**2)),x=OX+p.x+p.s*go,y=OY-r*.55-p.up*k+p.z*1.2,R=ceil(r*1.3);
    for(let j=-R;j<=R;j++)for(let i=-R;i<=R;i++){
      const X=floor(x)+i,Y=floor(y)+j;if(Y>OY+2||X<3||X>W-4)continue;
      const px=(X+.5-x)/r,py=(Y+.5-y)/(r*.74),d=px*px+py*py,g=grain((X-p.s*go*.8)*7+p.u,(Y+p.up*k)*9+p.v0),e=grain((X-p.s*go*.9)*19+p.v0,(Y+p.up*k)*21+p.u),m=1-d*.95+(g-.5)*1.9+(e-.5)*.9-.25-1.25*k*k-.35*k;
      if(m<=0)continue;
      dot(f,X,Y,DUST[clamp(floor(1.5-px*.7-py*1.4+(g-.5)*1.6),0,3)],m>.45?.7-.4*k:.4-.24*k);
    }
  }
  if(!front)return;
  for(const p of S.grit){
    const age=wrap(t-p.at),fall=p.vy/.39,g=.39;if(age>24)continue;
    const hop=p.vy*.42,a2=age-fall*1,x=OX+p.x+p.vx*min(age,fall)+(age>fall?p.vx*.4*min(a2,2*hop/g):0),y=age<fall?p.vy*age-g*age*age/2:a2<2*hop/g?hop*a2-g*a2*a2/2:0;
    if(age>16&&(age|0)%2)continue;
    dot(f,x,OY-max(0,y)-1+p.z,DUST[p.big?3:2]);if(p.big)dot(f,x+1,OY-max(0,y)-1+p.z,DUST[1]);
  }
}

export function render(n,seed=1){
  const S=plan(seed),f={w:W,h:H,color:new Uint32Array(W*H),light:new Uint32Array(W*H)},t=wrap(floor(n)+S.shift),P=pose(t);
  // Its shadow: smaller and thinner the higher it is.
  const high=P.by/HOP,wide=27*(1-.34*high);
  for(let j=-3;j<=3;j++)for(let i=-30;i<=30;i++){const d=hypot((i+.5)/wide,(j+.5)/3.3);if(d<1)dot(f,OX+P.x+i,OY+j,SKIN[0],(d<.72?.58:.34)*(1-.45*high));}
  dust(f,S,t,false);
  leg(f,P,hind(P,true),true,S.u);leg(f,P,fore(P,true),true,S.u);
  body(f,P,S);tongue(f,P);
  leg(f,P,fore(P,false),false,S.u);leg(f,P,hind(P,false),false,S.u+50);
  dust(f,S,t,true);
  const g=fly(t);if(g)buzz(f,g[0],g[1],t);
  return f;
}
