// Five dead heads on a leaning ring round a cold green flame. Each is a real skull in the round: a braincase, brows,
// cheekbones, hollow sockets, a jaw that hangs and shuts. They turn as they go by, near ones large and dark against
// the fire, far ones small and lit by it, and draw two threads of mist behind them that wind round each other.
// Drawn for twice the density of cells. A loop of 90 frames of a thirtieth of a second.
import {clamp,dice,glow,grain,keep,smooth} from '../remake-1/relief-forge.js';
import {dot,over,ramp} from '../remake-2/quiet-ink.js';
import {breathe} from '../remake-3/refined-air.js';
import {soften} from '../remake-3/vapor-ink.js';

const W=272,H=232,OX=136,OY=216,N=90,HEADS=5,CY=OY-104,RX=84,RY=22,TILT=-.12,ROOT=OY-62,TALL=74,TAU=Math.PI*2,{sin,cos,floor,ceil,max,min,abs,PI,sqrt,hypot,atan2}=Math;
const C=ramp('#040e10 #0a2228 #0f3d44 #16615f #23907f #45c4a0 #9af0c8 #e8fff4 #ffffff');
const BONE=ramp('#0c1a1c #182c2e #2c4a4a #436862 #5c847c #80a899 #a6cdb8 #c8e8d6 #e4fff0'),LIT=ramp('#0a2228 #0f3d44 #16615f #23907f #45c4a0 #7ddcb6 #9af0c8 #c8fae0 #e8fff4');

// The skull, in halves of its own width: x to its left, y down, z out of the face. [centre, radii, part]
const SOLID=[
  [[0,-.3,-.2],[.79,.72,.96],0],[[0,-.2,.34],[.64,.5,.44],0],[[.3,-.03,.6],[.33,.13,.2],1],[[-.3,-.03,.6],[.33,.13,.2],1],
  [[.55,.3,.4],[.2,.14,.34],1],[[-.55,.3,.4],[.2,.14,.34],1],[[0,.45,.46],[.4,.33,.38],2],[[0,.12,.72],[.1,.2,.15],1],
  [[.48,.62,.06],[.12,.38,.23],3],[[-.48,.62,.06],[.12,.38,.23],3],[[0,.98,.36],[.42,.17,.4],4],[[0,1.05,.62],[.22,.15,.17],3],[[0,.55,-.1],[.44,.42,.34],5]];
const HOLE=[[[.31,.19,.8],[.235,.215,.46]],[[-.31,.19,.8],[.235,.215,.46]],[[0,.44,.96],[.105,.15,.3]],[[.9,.06,.3],[.13,.22,.26]],[[-.9,.06,.3],[.13,.22,.26]]],EYE=[[.31,.2,.6],[-.31,.2,.6]],HINGE=[.38,-.06];

const setup=keep(seed=>{
  const R=dice(seed,101),heads=[],mist=[],motes=[];
  for(let i=0;i<HEADS;i++)heads.push({jaw:R()*TAU,nod:R()*TAU,eye:R()*TAU,u:R()*256,v:R()*256,crack:R.in(-.45,.45),gap:floor(R()*5),size:R.in(.95,1.05)});
  for(let i=0;i<HEADS*30;i++)mist.push({u:R()*256,v:R()*256,size:R.in(.85,1.2),up:R.in(.16,.42),out:R.in(-.16,.16)});
  for(let i=0;i<30;i++)motes.push({x:R.in(-13,13),up:R.in(66,112),every:[45,30,45][i%3],at:R()*90,w:R()*TAU,c:R()<.5?7:6,fat:R()<.25});
  return {heads,mist,motes,k:R()*256};
});
// Where head `i` is at frame `n`; near is 1 before the flame and -1 behind it.
function place(i,n){
  const a=(n/N+i/HEADS)*TAU,ex=cos(a)*RX,ey=sin(a)*RY,near=sin(a);
  return {x:ex*cos(TILT)-ey*sin(TILT),y:ex*sin(TILT)+ey*cos(TILT)+4*sin(n/N*TAU*2+i*1.7),near,a};
}
const times=(a,b)=>[0,3,6].flatMap(r=>[0,1,2].map(c=>a[r]*b[c]+a[r+1]*b[c+3]+a[r+2]*b[c+6])),apply=(m,[x,y,z])=>[m[0]*x+m[1]*y+m[2]*z,m[3]*x+m[4]*y+m[5]*z,m[6]*x+m[7]*y+m[8]*z];
// One ellipsoid as it is seen under turn `m`: where a line of sight enters it and where it leaves.
const shell=(m,[c,r,part=0])=>{
  const q=r.map(v=>1/(v*v)),A=(i,j)=>m[i*3]*m[j*3]*q[0]+m[i*3+1]*m[j*3+1]*q[1]+m[i*3+2]*m[j*3+2]*q[2];
  return {c:apply(m,c),a:A(0,0),b:A(1,1),d:A(2,2),e:A(0,1),f:A(0,2),g:A(1,2),part};
};
const pierce=(s,x,y,out)=>{const X=x-s.c[0],Y=y-s.c[1],b=s.f*X+s.g*Y,k=b*b-s.d*(s.a*X*X+2*s.e*X*Y+s.b*Y*Y-1);if(k<0)return false;const r=sqrt(k);out[0]=s.c[2]+(-b+r)/s.d;out[1]=s.c[2]+(-b-r)/s.d;return true;};
const facing=(s,x,y,z)=>{const X=x-s.c[0],Y=y-s.c[1],Z=z-s.c[2],a=s.a*X+s.e*Y+s.f*Z,b=s.e*X+s.b*Y+s.g*Z,c=s.f*X+s.g*Y+s.d*Z,l=hypot(a,b,c)||1;return [a/l,b/l,c/l];};

function skull(out,mask,S,i,n){
  const p=place(i,n),q=S.heads[i],t=n/N*TAU,near=p.near,s=13.2*q.size*(1+.17*near),cx=OX+p.x,cy=CY+p.y;
  // It looks where it is going, but never quite away from us; it leans into the turn and nods.
  const yaw=atan2(-sin(p.a)*.84,cos(p.a)*.84+1.16),pitch=.13*sin(t*2+q.nod)+.06-.1*near,roll=-.17*sin(p.a+.5)+.07*sin(t*3+q.nod),jaw=.1+.17*(.5+.5*sin(t*2+q.jaw))+.13*(.5+.5*sin(t*5+q.jaw*2))**3;
  const cY=cos(yaw),sY=sin(yaw),cP=cos(pitch),sP=sin(pitch),cR=cos(roll),sR=sin(roll);
  const m=times([cR,-sR,0,sR,cR,0,0,0,1],times([cY,0,sY,0,1,0,-sY,0,cY],[1,0,0,0,cP,-sP,0,sP,cP])),swing=([x,y,z])=>{const Y=y-HINGE[0],Z=z-HINGE[1];return [x,HINGE[0]+Y*cos(jaw)+Z*sin(jaw),HINGE[1]+Z*cos(jaw)-Y*sin(jaw)];};
  const solid=SOLID.map(([c,r,part])=>shell(m,[part===3||part===4?swing(c):c,r,part])),hole=HOLE.map(h=>shell(m,h)),io=[0,0],ho=[0,0],R=ceil(s*1.5);
  // The fire lights whichever side is turned to it.
  let fx=-p.x,fy=ROOT-28-cy,fz=-near*RX*.9;const fl=hypot(fx,fy,fz)||1,warm=.95*clamp(1.35-fl/105);fx/=fl;fy/=fl;fz/=fl;
  for(let y=-R;y<=R;y++)for(let x=-R;x<=R;x++){
    const px=floor(cx)+x,py=floor(cy)+y;if(px<0||py<0||px>=W||py>=H)continue;
    const X=(px+.5-cx)/s,Y=(py+.5-cy)/s;
    let limit=1e9,hit=null,z=0,sunk=0,which=-1;
    for(let go=0;go<5;go++){
      hit=null;z=-1e9;
      for(const o of solid)if(pierce(o,X,Y,io)&&io[1]<limit){const v=min(io[0],limit);if(v>z){z=v;hit=o;}}
      if(!hit)break;
      let cut=null;
      for(let h=0;h<hole.length;h++)if(hit.part!==5&&hit.part!==3&&hit.part!==4&&pierce(hole[h],X,Y,ho)&&z<=ho[0]+1e-6&&z>ho[1]+1e-6){cut=hole[h];which=h;sunk=max(sunk,ho[0]-ho[1]);limit=ho[1];break;}
      if(!cut)break;
    }
    if(!hit)continue;
    const inside=which>=0&&z>=limit-1e-6,nrm=inside?facing(hole[which],X,Y,z).map(v=>-v):facing(hit,X,Y,z),back=[m[0]*X+m[3]*Y+m[6]*z,m[1]*X+m[4]*Y+m[7]*z,m[2]*X+m[5]*Y+m[8]*z],at=py*W+px;
    const key=max(0,-.46*nrm[0]-.68*nrm[1]+.57*nrm[2]),fire=max(0,nrm[0]*fx+nrm[1]*fy+nrm[2]*fz)*warm,rough=grain(back[0]*30+q.u,back[1]*30+back[2]*16+q.v)-.5;
    let v=.21+.68*key+.13*rough-.16*(1-near)*.5-.09*(nrm[2]<.28);
    if(hit.part===5)v=.02;
    if(inside)v=which<3?-.25+.3*clamp(1-sunk*1.6)+.12*key:v-.13;
    // Teeth, two rows of them; one is missing. The seam of the braincase and a crack that runs up from a brow.
    if(!inside&&(hit.part===2&&back[1]>.56||hit.part===4&&back[1]<1.02+jaw*.2&&back[2]>.3)){const a=atan2(back[0],back[2]+.12)*4.6+20.5,k=a-floor(a);v=k<.3?-.05:hit.part===2&&floor(a)-18===q.gap?-.1:v+.2;}
    if(hit.part===0&&!inside){const c=abs(back[0]-q.crack-.09*sin(back[1]*17+q.u))+max(0,back[1]+.08)*3;if(c<.035&&back[2]>0&&back[1]>-.75)v-=.34;else if(c<.08&&back[2]>0&&back[1]>-.75)v+=.07;if(abs(back[2]+.34+.05*sin(back[0]*24))<.035)v-=.14;}
    const glowing=fire>.3+.2*(nrm[2]>.5)&&!(inside&&which<3),tone=clamp(floor((v+fire*.62)*9),0,8);
    out.color[at]=(glowing?LIT:BONE)[tone];mask[at]=near>=0?2:1;
  }
  // A cold point deep in each socket. It is seen only where nothing stands before it.
  const beat=.75+.25*sin(t*3+q.eye);
  EYE.forEach((e,h)=>{
    const [ex,ey,ez]=apply(m,e),x=cx+ex*s,y=cy+ey*s;
    let open=false;if(pierce(hole[h],ex,ey,ho)){open=true;for(const o of solid)if(pierce(o,ex,ey,io)&&io[0]>ho[0]+.02)open=false;}
    if(!open)return;
    const X=floor(x),Y=floor(y);
    for(const [a,b,c] of [[-1,0,4],[2,0,4],[0,-1,4],[1,-1,4],[0,2,3],[1,2,3],[0,0,beat>.8?8:7],[1,0,7],[0,1,6],[1,1,6]])if(near>-.6||c>5)dot(out,X+a,Y+b,C[c]);
    glow(out,x,y,12,[69,196,160],.34*beat*(.6+.4*near));
  });
}
// Mist off the heads: puffs keep to where they were breathed out, rise and come apart; two threads wind through them.
function trail(out,S,n,front){
  const air=new Float32Array(W*H);
  for(let i=0;i<HEADS;i++){
    for(let j=0;j<30;j++){
      const age=((n-j*3)%N+N)%N;if(age>33||age<1)continue;
      const p=place(i,n-age);if(p.near>=0!==front)continue;
      const q=S.mist[i*30+j],s=age/33,w=j/30*TAU*5+i,r=(3+8.5*s**.8)*q.size*(1+.12*p.near);
      breathe(air,W,H,OX+p.x+q.out*age,CY+p.y+3-q.up*age+(2+4*s)*sin(w+age*.09),r*1.35,r,.98*smooth(0,.1,s)*(.84+.16*p.near),q.u,q.v+age*.6,smooth(.12,1,s)*.96);
    }
  }
  for(let i=0;i<air.length;i++){const v=air[i];if(v>.12)over(out.color,i,C[v>.72?6:v>.5?5:v>.28?4:3],v>.72?.6:v>.5?.46:v>.28?.34:.2);}
  // The two threads are soft bands, not wires: a pale heart, a dim skirt, worn through as they age.
  const band=new Float32Array(W*H),far=new Uint8Array(W*H);
  for(let i=0;i<HEADS;i++)for(const side of [-1,1])for(let age=2;age<42;age+=.4){
    const p=place(i,n-age);if(p.near>=0!==front)continue;
    const s=age/42,w=(n-age)/N*TAU*8+i*1.3+side*PI/2,wide=1.5+7.5*s,x=OX+p.x+2.5*sin(w*.5),y=CY+p.y+2-.3*age+wide*sin(w),r=2.2+4.2*s,back=cos(w)<0,made=(1-s)**.8*smooth(0,.08,s)*(back?.62:1);
    for(let Y=floor(y-r);Y<=y+r;Y++)for(let X=floor(x-r);X<=x+r;X++){
      if(X<0||Y<0||X>=W||Y>=H)continue;
      const d=hypot(X+.5-x,Y+.5-y)/r+(grain(X*5+i*70,Y*7+n*256/N)-.5)*(.35+1.1*s);if(d>=1)continue;
      const v=made*(1-max(0,d)**1.6)*clamp(1.42-s*1.1+(grain(X*2.6+i*40,Y*4+n*256/N*2)-.5)*(1+2.4*s)),at=Y*W+X;
      if(v>band[at]){band[at]=v;far[at]=back?1:0;}
    }
  }
  for(let i=0;i<band.length;i++){const v=band[i];if(v>.1)over(out.color,i,C[clamp((v>.86?7:v>.6?6:v>.3?5:4)-far[i],3,7)],v>.86?.55:v>.6?.48:v>.3?.4:.24);}
}
// The flame hangs in the air like a drop: round below, drawn out above into licks that tear off.
function flame(out,S,n){
  const lift=n*256/N;
  for(let y=ROOT-TALL-12;y<=ROOT+3;y++)for(let x=OX-34;x<OX+34;x++){
    const u=(ROOT+2-y-.5)/TALL;if(u<0)continue;
    const X=x+.5-OX,sway=(7.5*(grain(S.k,y*.9+lift)-.5)+3*sin(n/N*TAU*2+u*3.4))*u**1.2,a=X-sway;
    const wide=20*(u<.2?sqrt(1-((.2-u)/.2)**2):max(0,1-(u-.2)/.9)**.92),big=grain(a*2.1+S.k+40,y*1.35+lift*2),fine=grain(a*4.8+S.k,y*2.6+lift*4);
    // Its edge is cut into tongues, deeper the higher it gets.
    const e=abs(a)/max(.8,wide)+(big-.5)*(.36+1.25*u)+(fine-.5)*(.16+.4*u);
    if(e>=1)continue;
    const heat=(1-e)*(1.24-u*.98)+(big-.5)*.24-.1*u,c=heat>1.02?8:heat>.82?7:heat>.58?6:heat>.33?5:heat>.15?4:3;
    // Cooler folds are drawn up through the body.
    const fold=abs(grain(a*3.2+90,y*1.1+lift*2)-.5)<.05&&heat<.8&&u>.12;
    over(out.color,y*W+x,C[fold?max(3,c-1):c],c<4?.72:c<5?.88:1);
  }
}

export function render(n,seed){
  n=((floor(n)%N)+N)%N;
  const S=setup(seed),out={w:W,h:H,color:new Uint32Array(W*H),light:new Uint32Array(W*H)},mask=new Uint8Array(W*H);
  const order=Array.from({length:HEADS},(_,i)=>[i,place(i,n).near]).sort((a,b)=>a[1]-b[1]);
  trail(out,S,n,false);
  for(const [i,near] of order)if(near<0)skull(out,mask,S,i,n);
  const under=out.color.slice();
  flame(out,S,n);
  for(let i=0;i<mask.length;i++)if(mask[i]&&out.color[i]!==under[i])mask[i]=0;
  for(const p of S.motes){
    const age=((n+p.at)%p.every+p.every)%p.every,s=age/p.every,at=s=>[OX+p.x+7*sin(p.w+s*5)*s,ROOT-14-p.up*s],[x,y]=at(s);
    if(s<.04||s>.94)continue;
    dot(out,x,y,C[s<.55?p.c:5],s<.7?1:.7);if(p.fat&&s<.6){dot(out,x+1,y,C[6]);dot(out,x,y+1,C[5]);}glow(out,x,y,7,[154,240,200],.26*(1-s));
  }
  trail(out,S,n,true);
  for(const [i,near] of order)if(near>=0)skull(out,mask,S,i,n);
  // Light: the flame's own, a breath of it on the floor. A head that hangs before the flame keeps its shape against it.
  const beat=1+.05*sin(n/N*TAU*3);
  glow(out,OX,ROOT-24,80,[69,196,160],.3*beat);glow(out,OX,ROOT-10,24,[154,240,200],.12*beat);glow(out,OX,CY,92,[35,144,127],.1);glow(out,OX,OY-2,80,[35,144,127],.2,.8);
  for(let i=0;i<mask.length;i++)if(mask[i]===2){const v=out.light[i],k=.34;out.light[i]=Math.round((v&255)*k)|Math.round((v>>>8&255)*k)<<8|Math.round((v>>>16&255)*k)<<16;}
  soften(out,20);
  return out;
}
