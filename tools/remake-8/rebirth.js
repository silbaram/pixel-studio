// One lies slumped on a knee, grey as ash. Light comes down, takes hold at the feet and climbs, and what it passes gets
// its colour back and rises with it. Wings open from the shoulder blades, arm first, then the feathers in turn; a ring
// of light closes over the head. They lift, and beat once: the arm leads, each quill follows, its tip last of all. Then
// they come apart from the tips inward and the feathers sail off, while the figure is set down on its own feet.
// The figure has bones of fixed length and is lit from behind, so it stays a shape before the wings.
// Drawn for twice the density of cells. 144 frames of a thirtieth of a second, any of which can be asked for.
import {Relief,clamp,dice,glow,grain,keep,mix,smooth} from '../remake-1/relief-forge.js';
import {dot,over,ramp} from '../remake-2/quiet-ink.js';

const W=384,H=320,OX=192,OY=280,T=144,TAU=Math.PI*2,{sin,cos,floor,ceil,max,min,abs,PI,sqrt,exp,hypot,atan2,round}=Math;
const G=ramp('#7a3a2c #a24d2b #c4652e #dc832f #f0a040 #fab84c #ffd25e #ffe180 #fff0a0 #fff7c8 #fffbe8 #ffffff'),GOLD=[255,196,84],PALE=[255,236,170];
const life=ramp('#1d1822 #322a34 #4c4149 #6d5f63 #94857f #bcae9f #ddd2bd #f3ebd6 #fffaee'),joint=ramp('#141018 #211b25 #322933 #483c44 #61535a #7f7070'),ash=ramp('#121018 #1c1924 #2a2632 #3a3546 #4c465a #625c70 #7a7487'),soot=ramp('#0e0c13 #16131c #211d29 #2e2937 #3d3749');
const lamp=ramp('#c4652e #f0a040 #ffd25e #fff0a0 #fffbe0'),mats=[null,life,joint,ash,soot].map((ramp,i)=>ramp&&{ramp,lamp:i<3?lamp:ramp,base:i%2?.28:.24,key:.55,shade:.85,rim:.12,take:i<3?.5:0});
const seg=(n,a,b)=>clamp((n-a)/(b-a)),io=x=>x*x*(3-2*x),back=(x,s)=>1+(s+1)*(x-1)**3+s*(x-1)**2,outC=x=>1-(1-x)**3;
// The story, in frames.
const POUR=10.2,CLIMB=15,RISEN=34.5,OPEN=33,HALO=37,RING=45,LIFT=58.5,TOP=66,LOW=70.2,HOLD=73.4,REST=87,PART=89;

// --- the figure. Hands and feet are given, in cells from the point between the feet, y up; the joints follow.
const KEYS=[
  [0,{hip:[-3,20],bow:.8,turn:.72,nod:.85,hn:[15,6,9],hf:[15,22,-4],fn:[-15,3.6,5],ff:[12,3.6,-5],lift:0,toe:0}],
  [15,{hip:[-3,20],bow:.8,turn:.72,nod:.85,hn:[15,6,9],hf:[15,22,-4],fn:[-15,3.6,5],ff:[12,3.6,-5],lift:0,toe:0}],
  [21,{hip:[-3,21],bow:.72,turn:.74,nod:.55,hn:[14,8,9],hf:[15,24,-4],fn:[-14,3.6,5],ff:[11,3.6,-5],lift:0,toe:0}],
  [28,{hip:[-1,29],bow:.42,turn:.9,nod:.3,hn:[5,23,10],hf:[17,30,-5],fn:[-9,3.6,5],ff:[9,3.6,-5],lift:0,toe:0}],
  [35,{hip:[0,37.4],bow:.04,turn:1.08,nod:-.12,hn:[-19,35,7],hf:[20,36,-2],fn:[-5,3.6,4],ff:[6,3.6,-4],lift:0,toe:0}],
  [45,{hip:[0,39],bow:-.05,turn:1.16,nod:-.22,hn:[-30,64,5],hf:[32,65,-1],fn:[-5,5,4],ff:[7,6.4,-4],lift:4,toe:.7}],
  [58,{hip:[0,39],bow:-.04,turn:1.16,nod:-.16,hn:[-31,62,5],hf:[33,63,-1],fn:[-5,5,4],ff:[7,7,-4],lift:6,toe:.9}],
  [65,{hip:[0,37.5],bow:.05,turn:1.16,nod:-.06,hn:[-27,72,5],hf:[29,73,-1],fn:[-6,7,4],ff:[7,9.5,-4],lift:4,toe:.8}],
  [72,{hip:[0,40],bow:-.1,turn:1.16,nod:-.3,hn:[-33,58,6],hf:[35,59,0],fn:[-4,3.8,4],ff:[6,5,-4],lift:17,toe:1.15}],
  [88,{hip:[0,39],bow:-.03,turn:1.14,nod:-.12,hn:[-29,56,6],hf:[31,57,-1],fn:[-5,5,4],ff:[7,7,-4],lift:12,toe:.9}],
  [113,{hip:[0,37.5],bow:.05,turn:1,nod:.06,hn:[-18,35,8],hf:[19,35,-3],fn:[-6,3.8,4],ff:[7,3.8,-4],lift:0,toe:.1}],
  [119,{hip:[1,33.5],bow:.2,turn:.9,nod:.14,hn:[-15,32,8],hf:[17,33,-4],fn:[-8,3.6,4],ff:[9,3.6,-4],lift:0,toe:0}],
  [130,{hip:[0,36],bow:.09,turn:.8,nod:0,hn:[-11,33,8],hf:[14,33,-5],fn:[-9,3.6,4],ff:[10,3.6,-4],lift:0,toe:0}],
  [144,{hip:[0,36],bow:.07,turn:.8,nod:-.02,hn:[-11,33,8],hf:[14,33,-5],fn:[-9,3.6,4],ff:[10,3.6,-4],lift:0,toe:0}]];
function stance(n){
  let i=0;while(i<KEYS.length-2&&n>=KEYS[i+1][0])i++;
  const [a,p]=KEYS[i],[b,q]=KEYS[i+1],k=io(clamp((n-a)/(b-a))),o={};
  for(const m in p)o[m]=Array.isArray(p[m])?p[m].map((v,j)=>mix(v,q[m][j],k)):mix(p[m],q[m],k);
  const breath=n<15?.5*sin(n*.21):n>44&&n<62||n>120?.55*sin(n*.2):0;
  o.hip=[o.hip[0],o.hip[1]+breath*.5];o.bow-=breath*.018;o.hn=[o.hn[0],o.hn[1]+breath,o.hn[2]];o.hf=[o.hf[0],o.hf[1]+breath,o.hf[2]];
  return o;
}
const plus=(a,b,k=1)=>[a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k],size=a=>hypot(...a),unit=a=>{const l=size(a)||1;return a.map(v=>v/l);},dotp=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
// Two bones between `a` and `to`, bent toward `pole`.
function bend(a,to,l1,l2,pole){
  let d=plus(to,a,-1),l=size(d);const most=l1+l2-.05;if(l>most){d=d.map(v=>v*most/l);l=most;}
  const u=unit(d),s=(l1*l1-l2*l2+l*l)/(2*l),h=sqrt(max(0,l1*l1-s*s)),v=unit(plus(pole,u,-dotp(pole,u)));
  return [plus(plus(a,u,s),v,h),plus(a,d)];
}
function bones(n){
  const q=stance(n),up=k=>[sin(q.bow*k),cos(q.bow*k),0],hip=[q.hip[0],q.hip[1]+q.lift,0],waist=plus(hip,up(.45),5.6),chest=plus(waist,up(1),9.4),neck=plus(chest,up(1.05),8.4),face=q.bow*.5+q.nod,head=plus(neck,[sin(face),cos(face),0],6.6);
  const side=(t,b)=>[-sin(t)*cos(b),sin(t)*sin(b),cos(t)],N=side(q.turn,q.bow),M=side(mix(.63,q.turn,.5),q.bow*.3),sh=k=>plus(plus(chest,up(1),4.6),N,k*11.2),hp=k=>plus(plus(hip,up(.3),-2.2),M,k*5.2);
  const raise=(p,s)=>{const c=clamp((p[1]+q.lift-s[1]+4)/20);return c;},floorY=p=>[p[0],p[1]+q.lift,p[2]];
  const hn=floorY(q.hn),hf=floorY(q.hf),fn=floorY(q.fn),ff=floorY(q.ff),sn=sh(1),sf=sh(-1),an=raise(q.hn,sn),af=raise(q.hf,sf);
  const [en,wn]=bend(sn,hn,15.6,15.2,[-.6-.5*an,-1+.35*an,.5]),[ef,wf]=bend(sf,hf,15.6,15.2,[-.4+1*af,-1+.35*af,-.5]);
  const k=[cos(q.turn*.8),.1,sin(q.turn*.8)],h1=hp(1),h2=hp(-1),[kn,tn]=bend(h1,fn,17.4,16.8,plus(k,M,.25)),[kf,tf]=bend(h2,ff,17.4,16.8,plus(k,M,-.25));
  return {q,hip,waist,chest,neck,head,face,N,sn,sf,en,wn,ef,wf,h1,h2,kn,tn,kf,tf,F:[cos(q.turn),0,sin(q.turn)]};
}
function figure(f,B,line){
  const {q}=B,mat=(m,y)=>m+(y<line?2:0);
  // A limb of flesh between two joints; `belly` swells it a third of the way down.
  const limb=(a,b,ra,rb,m,belly=0,tone=0)=>{
    const [ax,ay,az]=[OX+a[0],OY-a[1],a[2]],dx=b[0]-a[0],dy=a[1]-b[1],dz=b[2]-a[2],l2=dx*dx+dy*dy,R=max(ra,rb)+belly+1;
    for(let y=max(0,floor(min(ay,ay+dy)-R));y<=min(H-1,max(ay,ay+dy)+R);y++)for(let x=max(0,floor(min(ax,ax+dx)-R));x<=min(W-1,max(ax,ax+dx)+R);x++){
      const px=x+.5-ax,py=y+.5-ay,k=l2?clamp((px*dx+py*dy)/l2):0,ox=px-dx*k,oy=py-dy*k,r=ra+(rb-ra)*k+belly*sin(PI*min(1,k*1.25))**2,d=(ox*ox+oy*oy)/(r*r);
      if(d<1){const u=sqrt(1-d);f.put(y*W+x,az+dz*k+u*r,ox/r,oy/r,u+.06,mat(m,y-3.4*u+ox*.35),tone-(d>.72?.05:0));}
    }
  };
  const ball=(c,rx,ry,rz,way,m,tone=0,cut=null)=>{
    const s=sin(way),k=cos(way),X=OX+c[0],Y=OY-c[1],R=max(rx,ry)+1;
    for(let y=max(0,floor(Y-R));y<=min(H-1,Y+R);y++)for(let x=max(0,floor(X-R));x<=min(W-1,X+R);x++){
      const dx=x+.5-X,dy=y+.5-Y,p=(dx*k+dy*s)/rx,v=(dy*k-dx*s)/ry,d=p*p+v*v;
      if(d>=1||cut&&!cut(p,v))continue;const u=sqrt(1-d);f.put(y*W+x,c[2]+u*rz,(p*k/rx-v*s/ry)*rz,(p*s/rx+v*k/ry)*rz,u,mat(m,y-3.4*u+dx*.12),tone);
    }
  };
  const leg=(h,k,t,z)=>{
    limb(h,k,5.4,3.8,1,.7,z);ball(k,3.7,3.7,3.9,0,2,.02);limb(plus(k,plus(t,k,-1),.12),t,3.6,2.4,1,1,z);ball(t,2.6,2.6,2.6,0,2);
    const d=[cos(q.turn*.62)*cos(q.toe),-sin(q.toe),sin(q.turn*.62)*cos(q.toe)],heel=plus(t,[-1.4,-1.5,0]);limb(heel,plus(heel,d,8.6),2.5,1.9,1,0,z+.03);
  };
  const arm=(s,e,w,z)=>{
    ball(s,4.5,4.5,4.6,0,1,z+.04);limb(plus(s,plus(e,s,-1),.2),e,3.2,2.5,1,.4,z);ball(e,2.7,2.7,2.8,0,2,.02);limb(plus(e,plus(w,e,-1),.14),w,2.8,1.8,1,.6,z);
    const d=unit(plus(w,e,-1)),p=plus(w,d,2.2);ball(p,2.5,2.1,2.3,atan2(-d[1],d[0]),1,z+.05);limb(plus(p,d,.8),plus(p,plus(d,[0,-.18,.1]),4.4),1.35,.8,1,0,z+.03);limb(p,plus(p,[d[0]*.8-d[1]*.7*(d[0]<0?1:-1),d[1]*.8+.5,.4],3),.95,.7,1,0,z);
  };
  leg(B.h2,B.kf,B.tf,-.1);arm(B.sf,B.ef,B.wf,-.08);
  ball(B.hip,6.7,5.4,5.6,-q.bow*.4,1,-.04);limb(B.hip,B.waist,5.7,6,2,.2);
  // Chest: a barrel, broad at the shoulders; the plate over it is parted down the middle.
  const wide=mix(8.2,11,sin(q.turn)),lean=q.bow;
  ball(plus(B.chest,[sin(lean),cos(lean),0],.6),wide,8.8,7.4,lean,1,.02);ball(plus(B.waist,[sin(lean),cos(lean),0],3.2),wide*.76,5.6,6.2,lean,1,-.05);
  limb(B.neck,plus(B.neck,plus(B.head,B.neck,-1),.6),2.8,2.7,2);
  leg(B.h1,B.kn,B.tn,.02);
  // The head: a shell over the crown and nape, the face a darker plate that looks where he is going.
  const c=B.face*.9;ball(B.head,6.3,7.2,6.4,c,1,.05);ball(plus(plus(B.head,B.F,2.6),[0,-.9,1.2]),4.1,4.7,4.6,c,2,.06,(p,v)=>v>-.62);
  arm(B.sn,B.en,B.wn,.03);
}

// --- the wings. [where along the arm, angle from the outward level (down is +), length, width, kind]
const ARM=[[0,0],[14,-18],[30,-38],[40,-54]],SHUT=[[0,0],[4,-4],[6,-7],[8,-7]],QUILLS=(()=>{
  const list=[],row=(m,kind,s0,s1,a0,a1,l,w,p=1)=>{for(let i=0;i<m;i++){const k=i/(m-1);list.push({s:mix(s0,s1,k),a:mix(a0,a1,k**p),l:l(k),w:w(k),kind,k});}};
  row(9,1,.12,.74,1.42,.1,k=>mix(24,48,k**.8),k=>mix(6.2,7.6,k));
  row(9,0,.79,1,-.06,-1.2,k=>50+13*sin(PI*k**.95)-10*k**3,k=>7.5-1.1*k*k,.92);
  row(12,2,.15,.99,1.28,-1.16,k=>mix(15,27,sin(PI*(.12+.62*k))),()=>5.9);
  row(11,3,.06,1,1.1,-1.02,k=>9+5*sin(PI*k),()=>4.8);
  return list;
})(),REACH=QUILLS.map(q=>hypot(...along(ARM,q.s).map((v,i)=>v+(i?sin(q.a):cos(q.a))*q.l))),FAR=max(...REACH);
function along(p,s){const x=s*3,i=min(2,floor(x)),f=x-i;return [mix(p[i][0],p[i+1][0],f),mix(p[i][1],p[i+1][1],f)];}
// How far the wing is turned at frame n: raised slowly, thrown down, and let up a touch too far.
const beat=n=>(n<LIFT?0:n<TOP?-.36*io(seg(n,LIFT,TOP)):n<LOW?mix(-.36,.74,seg(n,TOP,LOW)**1.6):n<HOLD?.74+.05*sin(PI*seg(n,LOW,HOLD)):.74*(1-back(seg(n,HOLD,REST),1.1)))+.018*sin(n*.13)*smooth(46,56,n)*(1-smooth(LIFT-4,LIFT,n));

const setup=keep(seed=>{
  const R=dice(seed,141),S={};
  S.quills=[0,1].map(side=>QUILLS.map((q,i)=>({...q,i,open:q.kind===0?1.4+q.k*4.6:q.kind===1?q.s*2.6:q.kind===2?.6+q.s*2:q.s*1.6,off:PART+(1-REACH[i]/FAR)*6.5+R.in(0,1.4),l:q.l*R.in(.96,1.05),a:q.a+R.in(-.025,.025),u:R()*256,
    vx:R.in(1.1,3.9),vy:-R.in(1.4,3.6),spin:R.in(-.09,.09),ph:R()*TAU,w0:R.in(.11,.17),A:R.in(5,11),sink:R.in(.55,1.15),life:q.kind<2?R.in(27,43):R.in(9,24),roll:R.in(.2,.9),keep:q.kind<2||R()<.45})));
  S.early=[0,1].flatMap(side=>Array.from({length:3},()=>({side,i:floor(R.in(2,9)),at:LOW-.6+R.in(0,2),vx:R.in(1,3),vy:R.in(.2,1.6),ph:R()*TAU,w0:R.in(.11,.16),A:R.in(5,9),sink:R.in(.5,.9),life:R.in(34,46),u:R()*256,l:R.in(20,26)})));
  S.rays=Array.from({length:6},(_,i)=>({o:-.75+i*.3+R.in(-.08,.08),w:R.in(.1,.2),b:R.in(.55,1),f:R.in(.05,.115),p:R()*TAU}));
  S.motes=Array.from({length:44},()=>({q:R.in(-1,1),y:R()*280,v:R.in(.3,.75),A:R.in(1.2,5),p:R()*TAU,f:R.in(.02,.05),c:R()<.3?11:R()<.6?9:7}));
  S.falls=Array.from({length:17},()=>({q:R.in(-.85,.85),at:R.in(2,84),v:R.in(3.4,6),l:R.in(5,12)}));
  S.rise=Array.from({length:46},(_,i)=>({k:R(),side:R()<.5?-1:1,vx:R.in(.3,1.8),vy:R.in(.9,3),life:R.in(9,20),c:R()<.4?10:7}));
  S.burst=Array.from({length:22},()=>{const a=R()*TAU;return {a,v:R.in(1.6,5.2),life:R.in(10,22),r:R()<.35?R.in(2,4):0,c:R()<.5?11:8};});
  S.splash=Array.from({length:18},()=>({a:-PI/2+R.in(-1.25,1.25),v:R.in(2,5.6),life:R.in(9,18),c:R()<.4?10:7}));
  S.gust=[-1,1].flatMap(d=>Array.from({length:9},()=>({d,x:R.in(14,46),y:R.in(1,7),v:R.in(4.5,9),life:R.in(8,15)})));
  S.shine=Array.from({length:15},()=>({at:R.in(44,86),life:R.in(8,14),side:R()<.5?0:1,i:9+floor(R()*9),r:R.in(2,4.6)}));
  S.melt=Array.from({length:22},()=>({g:R()*TAU,at:R.in(99,112),vx:R.in(-.4,.4),vy:R.in(.5,1.4),life:R.in(13,24)}));
  S.u=R()*256;
  return S;
});
// One quill of a wing at frame n: its foot, the way it points at its foot and at its tip, its length, how lit.
function quill(q,side,n,root){
  const o=back(seg(n,OPEN,OPEN+12),1.5),spread=back(seg(n,OPEN+q.open,OPEN+q.open+13),1.7),d=side?1:-1;
  // The shoulder turns first; what is farther out along the arm is later.
  const place=(p,s)=>{const r=beat(n-.8*s),c=cos(r),e=sin(r);return [p[0]*c-p[1]*e,p[0]*e+p[1]*c];},[bx,by]=place(along(ARM.map((p,i)=>[mix(SHUT[i][0],p[0],o),mix(SHUT[i][1],p[1],o)]),q.s),q.s);
  const lag=.4+1*q.s,own=mix(1.46+.03*(q.i%6),q.a,spread),here=beat(n-lag),tip=beat(n-lag-(q.kind===0?2.7:q.kind===1?1.9:1)*(q.l/52)),rest=q.kind===0?.13+.24*q.k:q.kind===1?.17-.05*q.k:.08;
  return {x:root[0]+d*bx,y:root[1]+by,d,a0:own+here,a1:own+tip+rest*spread,l:q.l*mix(.28,1,spread),w:q.w*mix(.6,1,clamp(spread)),hot:exp(-max(0,n-OPEN-q.open)/3)*.18};
}
// A feather: a shaft that bends from a0 to a1, and barbs off both sides of it, close and in step.
function plume(b,p,z,id,kind,u0,shut=1,gone=0){
  const steps=ceil(p.l/.45),ds=p.l/steps;let x=p.x,y=p.y;
  const put=(X,Y,Z,t)=>{const i=floor(X),j=floor(Y);if(i<0||j<0||i>=W||j>=H)return;const k=j*W+i;if(Z>b.z[k]){b.z[k]=Z;b.t[k]=t;b.id[k]=id;}};
  for(let i=0;i<=steps;i++){
    const u=i/steps,a=mix(p.a0,p.a1,u**1.4),cx=cos(a)*p.d,cy=sin(a),barb=floor(i*ds/1.35),own=grain(barb*29+u0,u0),v=clamp((u-.04)/.96),full=min(1,v*5+.25)*(1-max(0,(v-.5)/.5)**2.1)**(kind===0?.78:.66);
    // `s` is -1 on the leading side of the vane, narrow and lit, and 1 on the trailing one.
    for(const s of [-1,1]){
      if(gone&&grain(barb*31+u0,s*20+70)<gone)continue;
      const half=p.w*(s<0?.4:.66)*full*(.93+.1*own)*shut,lean=mix(.95,.5,v),l=half/sin(lean);
      for(let r=0;r<=l;r+=.5){
        const w=r/l,A=a+s*lean*(1-.2*w),X=x+cos(A)*p.d*r,Y=y+sin(A)*r;
        const tone=(kind===0?.94:kind===1?.92:kind===2?.98:1)-(kind<2?.44:.3)*v**1.5+(s<0?.05:-.1-.13*w)-(barb%3===0?.055:0)+(own-.5)*.07+p.hot;
        put(X,Y,z-w*.3,tone);
      }
    }
    if(u<.93&&!(gone>.8&&u>(1-gone)*4))put(x,y,z+.4,(kind<2?1:1.02)-.2*v+p.hot);
    x+=cx*ds;y+=cy*ds;
  }
  return [x,y];
}
// A feather that has come off sails up and out, is soon stopped, and rocks down.
function loose(q,p,t,out=1){
  const d=p.d,go=(1-exp(-.105*t))/.105,s=smooth(2,16,t),h=t<3?0:t<17?(t-3)**2/28:t-10,f=q.w0*t+q.ph,rest=.3*sin(q.ph*3),k=smooth(3,20,t);
  const mid=(p.a0+p.a1)/2,a=mix(mid+(q.spin??0)*t,rest-.55*sin(f),k),l=p.l*mix(1,p.l>40?.6:.8,smooth(0,12,t)),cx=p.x+d*cos(mid)*p.l*.5,cy=p.y+sin(mid)*p.l*.5;
  const x=cx+d*q.vx*out*go+q.A*(sin(f)-sin(q.ph))*s,y=cy+q.vy*go+q.sink*(h+.7*sin(2*f)/(2*q.w0)*s),bow=.35*cos(f)*s;
  return {x:x-d*cos(a)*l*.5,y:y-sin(a)*l*.5,d,a0:a-bow,a1:a+bow,l,w:p.w*mix(1,.95,k),hot:exp(-t/2.5)*.16,open:mix(1,.42+.58*abs(cos(q.roll+f*.8)),k)};
}

export function render(n,seed=5){
  n=floor(n);
  const out={w:W,h:H,color:new Uint32Array(W*H),light:new Uint32Array(W*H)};
  if(n<0||n>=T)return out;
  const S=setup(seed),B=bones(n),lift=B.q.lift,wings=smooth(OPEN,OPEN+8,n)*(1-smooth(PART,PART+9,n));
  // 1. The shaft of light. Colour is thin in it; it is mostly light, spent before the top of the picture.
  const shaft=smooth(0,3.6,n)*(1-smooth(90,112,n)),front=mix(-280,2,seg(n,0,POUR)**2),narrow=mix(.4,1,outC(seg(n,0,18)))*mix(1,.12,seg(n,87,108)**3),half=y=>mix(16,50,(y+280)/280)*narrow;
  const beam=q=>{if(abs(q)>1.25)return 0;let v=.35*max(0,1-q*q);for(const r of S.rays){const d=(q-r.o)/r.w;v+=.6*r.b*exp(-d*d)*(.72+.28*sin(n*r.f*1.9+r.p));}return v*smooth(1.25,.7,abs(q));};
  if(shaft>0){
    const lut=Float32Array.from({length:201},(_,i)=>beam((i-100)/80));
    for(let y=-280;y<min(front,1);y++){
      const w=half(y),k=shaft*smooth(-280,-226,y)*(.72+.28*smooth(-280,0,y))*smooth(front,front-26,y),j=OY+y;
      for(let x=-ceil(w*1.25);x<=w*1.25;x++){
        const v=lut[clamp(round((x+.5)/w*80)+100,0,200)]*k;if(v<.02)continue;
        const i=j*W+OX+x,m=v*.23;out.light[i]=min(255,GOLD[0]*m)|min(255,GOLD[1]*m*1.02)<<8|min(255,GOLD[2]*m*1.15)<<16;
        if(v>.12)over(out.color,i,G[8],min(.2,v*.13));
      }
    }
    for(const p of S.falls){const t=n-p.at;if(t<0||n>94)continue;const y=-262+p.v*t+.16*t*t;if(y>min(front,-6))continue;for(let e=0;e<p.l;e++)dot(out,OX+p.q*half(y-e)+.5,OY+y-e,G[e<2?11:e<p.l*.5?9:7],shaft*smooth(-270,-215,y)*(1-e/p.l));}
    for(const m of S.motes){const y=-((m.y-n*m.v)%280+280)%280;if(y>front)continue;const w=half(y),x=m.q*w+m.A*sin(n*m.f*2+m.p),v=beam(x/w)*shaft*smooth(-280,-220,y);if(v>.25)dot(out,OX+x,OY+y,G[m.c],min(1,v*1.25));}
    if(n<POUR+1.5&&front>-250)glow(out,OX,OY+min(front,0),28,PALE,.5*shaft);
  }
  // 2. The floor takes the light: a shallow pool of broken bright lines, a ring when it first lands.
  const pool=shaft*smooth(POUR-1.5,POUR+3,n),pw=half(0)*1.25;
  const wide=20-min(9,lift*.55);for(let y=-2;y<=3;y++)for(let x=-ceil(wide);x<=wide;x++)if((x/wide)**2+(y/3.4)**2<1)over(out.color,(OY+y)*W+OX+x,0xff0b0406,.42);
  if(pool>0){
    for(let y=-6;y<=8;y++)for(let x=-ceil(pw);x<=pw;x++){const e=hypot(x/pw,y/8.5),g=grain(x*1.6+S.u+3*sin(n*.05),y*19+S.u+n*.12);if(e>=1||g<.42+.42*e)continue;dot(out,OX+x,OY+y,G[clamp(floor((1-e)*7+g*4.4),3,10)],pool*(1-e)**.6*(y<0?.55:.85));}
    glow(out,OX,OY,pw*1.7,GOLD,.26*pool,.36);glow(out,OX,OY-8,pw*1.2,GOLD,.14*pool);
  }
  const ring=(from,life,r0,r1)=>{const k=(n-from)/life;if(k<=0||k>=1)return;const r=mix(r0,r1,outC(k)),m=ceil(r*7);for(let i=0;i<m;i++){const a=i/m*TAU,g=grain(i/m*768+S.u,from);if(g<k*.9)continue;for(let e=0;e<3.4*(1-k)+1;e++)dot(out,OX+cos(a)*(r-e),OY+sin(a)*(r-e)*.18,G[e<1?(k<.4?10:8):e<2?6:4],(1-k*.8)*(e?.7:1));}};
  ring(POUR,14,8,74);ring(LOW-.8,16,20,150);
  for(const p of S.gust){const t=n-LOW+.5;if(t<0||t>=p.life)continue;const go=(1-exp(-.12*t))/.12,x=p.d*(p.x+p.v*go),k=t/p.life;for(let e=0;e<7*(1-k);e++)dot(out,OX+x-p.d*e,OY-p.y*(1+.3*k),G[e<2?9:e<4?6:4],(1-k)*.85);}
  // 3. The wings and what is left of them, in one depth: each feather lies over the one below it.
  const b={z:new Float32Array(W*H).fill(-1e6),t:new Float32Array(W*H),id:new Uint8Array(W*H)},veil=new Float32Array(256).fill(1),tips=[];
  const root=(side,m=n)=>{const c=m===n?B:bones(m);return [OX+c.chest[0]+(side?6:-6)-sin(c.q.bow)*3,OY-c.chest[1]-4];};
  let id=0;
  if(n>=OPEN)S.quills.forEach((set,side)=>set.forEach((q,i)=>{
    id++;const t=n-q.off,z=[20,0,60,90][q.kind]+(q.kind===1?i:i%12)*1.2;
    if(t<0){const p=quill(q,side,n,root(side)),e=plume(b,p,z,id,q.kind,q.u);veil[id]=smooth(-.5,3,n-OPEN);if(q.kind===0)tips.push([side,q,e]);return;}
    if(!q.keep&&t>8||t>=q.life)return;
    const p=loose(q,quill(q,side,q.off,root(side,q.off)),t),k=t/(q.keep?q.life:8);
    plume(b,p,z,id,q.kind,q.u,p.open*(q.keep?1:1-.8*k),smooth(q.keep?.62:.1,1,k));veil[id]=1-.6*smooth(.74,1,k);
  }));
  for(const q of S.early){id++;const t=n-q.at;if(t<0||t>=q.life)continue;const w=S.quills[q.side][q.i],p=quill(w,q.side,q.at,root(q.side,q.at)),m={...p,x:p.x+p.d*cos(p.a0)*p.l*.4,y:p.y+sin(p.a0)*p.l*.4,l:q.l,w:6.4},e=loose({...q,roll:.4},m,t);plume(b,e,t<3?18:130,id,1,q.u,e.open*min(1,.4+t*.2),smooth(.62,1,t/q.life));veil[id]=1-.6*smooth(.74,1,t/q.life);}
  // The tips draw thin arcs behind them on the way down.
  if(n>TOP&&n<LOW+4)for(const [side,q] of tips.filter((_,i)=>i%3===1)){let last=null;for(let j=0;j<16;j++){const m=n-j*.24;if(m<TOP-1)break;const p=quill(q,side,m,root(side));let x=p.x,y=p.y;for(let i=0;i<12;i++){const a=mix(p.a0,p.a1,((i+.5)/12)**1.4);x+=cos(a)*p.d*p.l/12;y+=sin(a)*p.l/12;}if(last){const l=ceil(hypot(x-last[0],y-last[1]));for(let e=0;e<l;e++)dot(out,mix(last[0],x,e/l),mix(last[1],y,e/l),G[j<4?10:j<9?7:5],(1-j/16)*(1-smooth(LOW,LOW+4,n)));}last=[x,y];}}
  for(let i=0;i<b.id.length;i++){
    const o=b.id[i];if(!o)continue;
    const x=i%W,r=x<W-1?b.id[i+1]:0,l=x?b.id[i-1]:0,u=i>=W?b.id[i-W]:0,d=i+W<b.id.length?b.id[i+W]:0;let v=b.t[i];
    // Shade where another feather lies over this one, and a rust edge round the whole.
    if(!r||!l||!u||!d)v-=!d?.4:!u?.12:.28;else for(const [q,j] of [[r,i+1],[l,i-1],[u,i-W],[d,i+W]])if(q!==o&&b.z[j]>b.z[i]){v-=.24;break;}
    over(out.color,i,G[clamp(floor(v*11.4),0,11)],veil[o]);
  }
  // 4. The ring over the head: the far half goes behind it.
  const form=outC(seg(n,HALO,RING)),dim=1-smooth(100,116,n),hx=OX+B.head[0]*.6,hy=OY-(n<RING?mix(94,B.head[1]+18,form):B.head[1]+18)+.8*sin(n*.12);
  const halo=far=>{
    if(form<=0||dim<=0)return;
    const glint=(n-RING)*.14+PI/2;
    for(let i=0;i<220;i++){
      const g=i/220*TAU,s=sin(g);if(s<0!==far)continue;
      const from=abs(((g-PI/2+PI)%TAU+TAU)%TAU-PI);if(from>form*PI+.02)continue;
      if(dim<1&&grain(i*4.6+S.u,9)>dim*1.1)continue;
      const e=abs(((g-glint+PI)%TAU+TAU)%TAU-PI),hot=e<.3||form<1&&from>form*PI-.3,x=hx+cos(g)*19,y=hy+s*5.2;
      if(far){dot(out,x,y,G[hot?9:6],dim);dot(out,x,y+1,G[4],dim);}
      else{dot(out,x,y-1,G[hot?11:9],dim);dot(out,x,y,G[hot?11:8],dim);dot(out,x,y+1,G[hot?7:5],dim);dot(out,x,y+2,G[2],dim*.7);}
    }
  };
  halo(true);
  // 5. The figure. Above the climbing line it is ash, below it is itself; the line is the brightest thing there is.
  const f=new Relief(W,H,OX,OY,0),climb=mix(-2,B.head[1]+10,io(seg(n,CLIMB,RISEN))),line=n>=RISEN?-1:OY-climb,body=new Uint32Array(W*H);
  figure(f,B,line);
  f.paint(body,mats,n>CLIMB&&n<RISEN+8?[{x:OX,y:n<RISEN?line+3:OY-B.chest[1],z:16,reach:n<RISEN?34:60,power:.62*(n<RISEN?1:1-(n-RISEN)/8)}]:[],[-.32,-.82,.47]);
  const Z=f.z,flash=n>=RISEN?exp(-(n-RISEN)/2.6):0,behind=max(wings,flash);
  for(let y=1;y<H-1;y++)for(let x=1;x<W-1;x++){
    const i=y*W+x;if(!body[i])continue;
    let c=body[i];const open=(j,k)=>!body[j]||Z[j]<Z[i]-k,l=open(i-1,16),r=open(i+1,16),u=open(i-W,16),d=open(i+W,16),bare=!body[i-1]||!body[i+1]||!body[i-W]||!body[i+W],e=n<RISEN?y-3.4*f.nz[i]+f.nx[i]*1.6-line+1.6*(grain(x*7,n*9)-.5):99,alive=n>=RISEN||e>=0;
    out.light[i]=0;out.color[i]=c;
    if(alive&&behind>.05){
      // Light from behind: the body itself goes a tone down into warm shade, its edges burn.
      over(out.color,i,0xff3a2b55,.11*wings);
      if(l||r||u)over(out.color,i,G[u?10:9],(bare?.95:.42)*behind);else if(!bare&&(open(i-2,16)||open(i+2,16)))over(out.color,i,G[6],.42*behind);
    }else if(bare&&d)over(out.color,i,0xff120c10,.6);
    if(flash>.08)over(out.color,i,G[9],.5*flash);
    if(n<RISEN&&n>CLIMB&&e>-.8&&e<15){if(e<.5)out.color[i]=G[11];else if(e<1.7)out.color[i]=G[9];else over(out.color,i,G[7],.62*exp(-(e-2.5)/4.5));if(bare&&e>=0)over(out.color,i,G[8],1-e/15);}
  }
  halo(false);
  // 6. What flies: off the climbing line, at the landing of the light, out of the first opening, off the ring as it melts.
  for(const p of S.rise){const born=CLIMB+p.k*(RISEN-CLIMB),t=n-born;if(t<0||t>=p.life)continue;const y0=mix(-2,70,io(p.k)),k=t/p.life;dot(out,OX+p.side*(9+p.vx*t),OY-y0-p.vy*t*(1-.3*k),G[k<.5?p.c:5],1-k*k);if(k<.4)dot(out,OX+p.side*(9+p.vx*t),OY-y0-p.vy*t+1,G[6],.8);}
  const plusSign=(x,y,r,k,c=10)=>{for(let i=0;i<=r;i++)for(const [a,e] of [[1,0],[-1,0],[0,1],[0,-1]])dot(out,x+a*i,y+e*i,G[i?c-2:11],k*(1-i/(r+1.5)));};
  for(const p of S.splash){const t=n-POUR;if(t<0||t>=p.life)continue;const k=t/p.life,go=(1-exp(-.16*t))/.16,x=OX+cos(p.a)*p.v*go*1.5,y=OY-2+sin(p.a)*p.v*go*.8+.09*t*t;if(y<OY+3){dot(out,x,y,G[k<.5?p.c:5],1-k*k);dot(out,x-cos(p.a),y-sin(p.a),G[6],.7*(1-k));}}
  for(const p of S.burst){const t=n-RISEN;if(t<0||t>=p.life)continue;const k=t/p.life,go=(1-exp(-.13*t))/.13,x=OX+cos(p.a)*(14+p.v*go),y=OY-50+sin(p.a)*(22+p.v*go*.75);if(p.r)plusSign(x,y,p.r*(1-k),1-k);else dot(out,x,y,G[k<.5?p.c:6],1-k*k);}
  for(const p of S.shine){const t=n-p.at,k=t/p.life;if(k<=0||k>=1||n>=PART)continue;const q=tips.find(v=>v[0]===p.side&&v[1].i===p.i);if(q)plusSign(q[2][0],q[2][1],p.r*sin(PI*k),1);}
  for(const p of S.melt){const t=n-p.at,k=t/p.life;if(k<0||k>=1)continue;const h=bones(p.at),x=OX+h.head[0]*.6+cos(p.g)*19+p.vx*t,y=OY-h.head[1]-18+sin(p.g)*5.2-p.vy*t;dot(out,x,y,G[k<.4?10:k<.7?7:5],1-k*k);}
  // 7. Light, all of it soft and none on the figure's own face.
  glow(out,OX,OY-12,84,GOLD,.42*clamp(1-(n-POUR)/12)**2*(n>=POUR?1:0));
  if(n>CLIMB&&n<RISEN)glow(out,OX,line,46,GOLD,.3);
  if(n>=RISEN)glow(out,OX,OY-54,130,GOLD,.42*clamp(1-(n-RISEN)/15)**2);
  if(wings>0){const r=beat(n-1);for(const d of [-1,1])glow(out,OX+d*58,OY-B.chest[1]-26+r*46,82,GOLD,.21*wings);glow(out,OX,OY-B.chest[1]-6,150,GOLD,.1*wings);}
  if(n>=LOW-1&&n<LOW+12)for(const d of [-1,1])glow(out,OX+d*66,OY-70,92,GOLD,.24*(1-(n-LOW+1)/13)**2);
  if(form>0&&dim>0){glow(out,hx,hy,40,GOLD,.3*form*dim);if(n>=RING)glow(out,hx,hy,60,PALE,.26*clamp(1-(n-RING)/9)**2);}
  for(let i=0;i<body.length;i++)if(body[i]){const v=out.light[i],k=.3;out.light[i]=floor((v&255)*k)|floor((v>>>8&255)*k)<<8|floor((v>>>16&255)*k)<<16;}
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){const e=min(x,W-1-x,H-1-y,y);if(e>=24){if(x<W/2&&y>=24&&y<H-24)x=W-25;continue;}const i=y*W+x,v=out.light[i];if(!v)continue;const k=smooth(0,24,e);out.light[i]=round((v&255)*k)|round((v>>>8&255)*k)<<8|round((v>>>16&255)*k)<<16;}
  return out;
}
