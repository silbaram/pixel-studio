// The young adventurer who can stand in for the grey stand-in of the comparisons. A preview only: nothing in the picker, the saved
// documents or the exported pictures knows this file.
//
// Upstream solves a pose into joints (`skeleton`) and the grey figure is drawn from those joints. This one is drawn from the same
// joints, so hands, soles, weapon and the moment of every pose are the same ones; only what is laid over the bones is new. Each part
// goes through one depth buffer, on the grid it is shown on: `scale` 1 for the originals, 2 for the drawings, which are twice as fine.
import {STAND,skeleton,WEAPONS} from '../../upstream/src/core/rig.js';
import {REST} from './stance.js';
import {hex} from '../../upstream/src/core/color.js';

const {max,min,ceil,floor,round,hypot,sqrt,cos,sin,atan2,abs,PI}=Math,STILL={chest:0,cloth:0,shoulder:0,head:0,elbow:0,hand:0};
const pack=v=>hex(v)>>>0,ramp=s=>s.split(' ').map(pack);
// four tones and the line round it, from the light down
const CLOTH=ramp('#6483b4 #40598a #2c3e66 #1f2b4a #121829'),STEEL=ramp('#f1f5fa #b7c4d6 #7b8aa3 #4d5971 #232a3b'),
  HIDE=ramp('#c4905f #96643f #6a432f #482c25 #25160f'),WOOL=ramp('#9a93a3 #716a7b #504a5c #393443 #1d1a25'),
  SKIN=ramp('#ffdfbd #f2bd93 #cd8c6c #97604f #40231f'),HAIR=ramp('#e09a5e #ac6239 #763d2c #4d2626 #26121a'),
  NECK=ramp('#e8d9b4 #c9a868 #96733f #654a2f #2e2018');
const EYE=pack('#2b2233'),BROW=pack('#5b2e28'),RIM=pack('#15151f');

const add=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]],sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],mul=(a,s)=>[a[0]*s,a[1]*s,a[2]*s];
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],unit=a=>mul(a,1/(hypot(...a)||1e-6)),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const turnY=t=>[cos(t),0,sin(t),0,1,0,-sin(t),0,cos(t)],turnZ=t=>[cos(t),-sin(t),0,sin(t),cos(t),0,0,0,1];
const mm=(A,B)=>[0,1,2].flatMap(r=>[0,1,2].map(c=>A[r*3]*B[c]+A[r*3+1]*B[3+c]+A[r*3+2]*B[6+c]));
const mv=(M,v)=>[M[0]*v[0]+M[1]*v[1]+M[2]*v[2],M[3]*v[0]+M[4]*v[1]+M[5]*v[2],M[6]*v[0]+M[7]*v[1]+M[8]*v[2]];
const LIGHT=unit([-.5,.74,.52]),DEG=PI/180;

// The scratch grid, wide enough for a raised scythe, with the feet at (150,180) in upstream's units.
const W=600,H=480,depth=new Float32Array(W*H),shade=new Float32Array(W*H),part=new Uint8Array(W*H),stuff=new Array(W*H),flat=new Uint32Array(W*H),tone=new Int8Array(W*H);
let touched=[],K=2,grounded=true;
const X=x=>x+150*K,Y=y=>y+180*K;
function plot(i,z,v,id,mat,c=0){
  if(!part[i])touched.push(i);else if(z<=depth[i])return;
  depth[i]=z;shade[i]=v;part[i]=id;stuff[i]=mat;flat[i]=c;
}
// Everything between two corners of upstream's space, as pixels of the grid and the point each one looks through.
function cells(x0,y0,x1,y1,f){
  for(let r=floor((-y1+.5)*K)-1;r<=ceil((-y0+.5)*K);r++){
    const y=.5-(r+.5)/K;
    if(grounded&&y<1.2)break;
    for(let c=floor((x0+.5)*K)-1;c<=ceil((x1+.5)*K);c++)f((c+.5)/K-.5,y,Y(r)*W+X(c));
  }
}
// A round limb. `dress(u)` says what it is made of along its length.
function limb(a,b,ra,rb,id,dress,bulge=0){
  const d=sub(b,a),n=max(2,ceil(hypot(...d)*2.5*K));
  for(let k=0;k<=n;k++){
    const u=k/n,c=add(a,mul(d,u)),r=ra+(rb-ra)*u+bulge*sin(u*PI),mat=typeof dress==='function'?dress(u):dress;
    if(mat)cells(c[0]-r,c[1]-r,c[0]+r,c[1]+r,(x,y,i)=>{
      const dx=x-c[0],dy=y-c[1],q=r*r-dx*dx-dy*dy;
      if(q<0)return;
      const dz=sqrt(q);plot(i,c[2]+dz,(dx*LIGHT[0]+dy*LIGHT[1]+dz*LIGHT[2])/r,id,mat);
    });
  }
}
// An egg that lies in the axes of `R`. `dress` gets the point on it in those axes, so that a hem or a hairline turns with the body.
function egg(at,R,r,id,dress){
  const big=max(...r),D=r.map(v=>1/(v*v)),A=[];
  for(let i=0;i<3;i++)for(let j=0;j<3;j++)A.push(R[i*3]*D[0]*R[j*3]+R[i*3+1]*D[1]*R[j*3+1]+R[i*3+2]*D[2]*R[j*3+2]);
  cells(at[0]-big,at[1]-big,at[0]+big,at[1]+big,(x,y,i)=>{
    const dx=x-at[0],dy=y-at[1],qb=2*(A[2]*dx+A[5]*dy),qc=A[0]*dx*dx+2*A[1]*dx*dy+A[4]*dy*dy-1,q=qb*qb-4*A[8]*qc;
    if(q<0)return;
    const dz=(sqrt(q)-qb)/(2*A[8]),n=unit([A[0]*dx+A[1]*dy+A[2]*dz,A[3]*dx+A[4]*dy+A[5]*dz,A[6]*dx+A[7]*dy+A[8]*dz]);
    const p=[R[0]*dx+R[3]*dy+R[6]*dz,R[1]*dx+R[4]*dy+R[7]*dz,R[2]*dx+R[5]*dy+R[8]*dz],mat=typeof dress==='function'?dress(p):dress;
    if(mat)plot(i,at[2]+dz,dot(n,LIGHT),id,mat);
  });
}

// What upstream turns but does not hand out: the axes of hips, chest, head and feet, read back from the joints it does.
function stance(pose){
  const q={...STAND,...pose},J=Object.fromEntries(Object.entries(skeleton(pose).joints).map(([k,[x,y,z]])=>[k,[x,-y,z]]));
  const whole=(q.yaw??0)+(q.face===-1?PI:0),W=turnY(-whole),B=turnY(whole),tilt=atan2(q.lean,13),T=36*DEG;
  const across=mv(B,sub(J.hipN,J.hipF)),hips=atan2(-hypot(across[0],across[1])*Math.sign(-across[0]||1)*-1,across[2]),turn=q.turn??T+(hips-T)/.45;
  const look=T*.9+(turn-T)*.35,nod=tilt*.35+(q.hy??0)*7*DEG,roll=(q.hx??0)*7*DEG;
  const foot=(ankle,toe,up)=>{
    const v=sub(J[toe],J[ankle]),l=hypot(v[0],v[2])||1,d=[v[0]/l,v[2]/l],p=up?-55*DEG:0;
    return [cos(p)*d[0],-sin(p)*d[0],-d[1],sin(p),cos(p),0,cos(p)*d[1],-sin(p)*d[1],d[0]];
  };
  return {q,J,W,tilt,hip:mm(W,mm(turnZ(-tilt*.25),turnY(-hips))),chest:mm(W,mm(turnZ(-tilt),turnY(-turn))),head:mm(W,mm(turnZ(-nod-roll),turnY(-look))),
    footN:foot('ankleN','toeN',q.toeF),footF:foot('ankleF','toeF',q.toeB)};
}

// The breath of a pose (stance.js). Hips, legs and feet do not know of it. The ribs grow by less than a cell at a time; whatever has a
// drawing of its own on it, the plates, the head, the fists and what they hold, moves by whole cells, so that it stays that drawing.
function breathe(S){
  const {J,q}=S,b=S.breath=q.breath??STILL,step=v=>floor(v*K+.49)/K;
  if(!q.breath)return;
  const up=(names,y,x=0)=>{for(const k of names)J[k]=add(J[k],[x,y,0]);};
  up(['chest'],.3*b.chest);
  up(['shoulderN','shoulderF'],step(b.shoulder));up(['neck'],step(.5*b.shoulder));up(['head'],step(.5*b.head));
  for(const s of 'NF')up(['elbow'+s],step(.5*b.elbow),step(.5*b.elbow)*Math.sign(J['elbow'+s][0]-J.pelvis[0]));
  up(['handN','handF'],step(.5*b.hand));
}
let ids=0;
function person(S){
  const {J,hip,chest,head,breath:b}=S,at=(o,R,v)=>add(o,mv(R,v));
  ids=0;
  // trousers and the skirt of the tunic under one belt
  const seat=++ids,coat=++ids,belt=++ids;
  egg(at(J.pelvis,hip,[0,-.6,0]),hip,[2.8,2.7,4],seat,WOOL);
  egg(at(J.pelvis,hip,[.1,-.1,0]),hip,[3.35,3.3,4.45],coat,p=>p[1]>-2.1&&CLOTH);
  limb(J.pelvis,J.chest,2.9,3.2,coat,CLOTH,.2+.4*b.cloth);
  // the strap runs from the near shoulder to the far hip, and a pale edge down the front says which way the chest is turned
  egg(at(J.chest,chest,[.15+.5*b.chest,.45,0]),chest,[3.4+.5*b.chest,4.05+.3*b.chest,5.1+.35*b.chest],coat,p=>p[0]>.4&&abs(p[1]*.62-p[2]*.78+.5)<.62?HIDE:CLOTH);
  egg(at(J.waist,hip,[.05,-1.1,0]),hip,[3.55,.95,4.35],belt,p=>p[0]>3&&abs(p[2])<1?STEEL:HIDE);
  const collar=++ids,throat=++ids;
  limb(J.neck,at(J.neck,head,[.1,1.7,0]),1.3,1.2,throat,SKIN);
  egg(at(J.neck,chest,[.25,.15,0]),chest,[2.5,1.25,2.75],collar,NECK);
  // the head: a face with a nose, then hair in a cap, a parted fringe and a short tuft at the nape
  const face=S.face=++ids,hair=++ids,h=v=>at(J.head,head,v);
  egg(h([0,.1,0]),head,[2.95,3.2,2.7],face,SKIN);egg(h([.75,-.6,0]),head,[2.45,2.45,2.2],face,SKIN);egg(h([3.1,-.7,0]),head,[.6,.5,.5],face,SKIN);
  egg(h([-.45,.55,0]),head,[3.3,3.35,3.1],hair,p=>!(p[0]>1.1&&p[1]<1.5)&&p[1]>-2.3&&HAIR);
  // locks taper to a point, so that at this size the hair does not turn into a cap
  for(const [a,b,r] of [[[.7,2.9,-1.2],[3.1,1.25,-2],1.25],[[.6,3.1,.1],[3.5,1.55,.1],1.35],[[.4,2.8,1.4],[2.7,.75,1.9],1.25],[[-.2,1.6,2.4],[.9,-1.35,2.75],1.05],
    [[-2,.9,1.4],[-3.7,-2.3,1.7],1.35],[[-2.2,.6,-.6],[-4.1,-1.5,-.7],1.35],[[-1.7,2.6,.5],[-4,2.3,.6],1.1],[[-.6,3.3,.3],[-2.2,4.55,.4],.9]])limb(h(a),h(b),r,.3,hair,HAIR);
  for(const [side,far] of [['F',1],['N',0]]){
    const s=far?-1:1,sh=J['shoulder'+side],el=J['elbow'+side],ha=J['hand'+side],up=++ids,plate=++ids,fore=++ids,cuff=++ids,fist=++ids;
    limb(sh,el,2.2,1.65,up,CLOTH);
    egg(at(sh,chest,[0,.45,s*.3]),chest,[2.75,2.35,2.65],plate,p=>p[1]>-.55&&STEEL);
    const d=sub(ha,el),on=u=>add(el,mul(d,u));
    limb(el,ha,1.6,1.15,fore,u=>u<.6?CLOTH:HIDE);
    limb(on(.5),on(.64),1.95,1.75,cuff,HIDE);
    limb(ha,add(ha,mul(unit(d),.5)),1.8,1.45,fist,HIDE);
    if(far)for(const id of [up,plate,fore,cuff,fist])S.dim.add(id);
  }
  for(const [side,far] of [['F',1],['N',0]]){
    const hp=J['hip'+side],kn=J['knee'+side],an=J['ankle'+side],R=S['foot'+side],thigh=++ids,shin=++ids,top=++ids,shoe=++ids;
    limb(hp,kn,2.85,2.05,thigh,u=>u>.12&&WOOL);
    const d=sub(an,kn),on=u=>add(kn,mul(d,u));
    limb(kn,an,2,1.45,shin,u=>u<.4?WOOL:HIDE,.25);
    limb(on(.3),on(.42),2.45,2.3,top,HIDE);
    limb(at(an,R,[-1.4,-.55,0]),at(an,R,[4.4,-1.05,0]),1.65,1.3,shoe,HIDE);
    if(far)for(const id of [thigh,shin,top,shoe])S.dim.add(id);
  }
}

// What they hold. Upstream's own weapons, drawn along the same handle; they carry their colours with them.
function along(hand,axis,side,id){
  const n=cross(axis,side),at=(i,k,lift=0)=>[0,1,2].map(j=>hand[j]+axis[j]*i+side[j]*k+n[j]*lift);
  const dab=([x,y,z],c)=>{
    if(grounded&&round(y)<0)return;
    const cx=X(floor((x+.5)*K)),cy=Y(ceil((-y+.5)*K)-1);
    if(cx>=0&&cy>=0&&cx<W&&cy<H)plot(cy*W+cx,z+.05,2,id,null,c);
  };
  const T=(i,k,c,lift=0)=>{
    if(K===1)return dab(at(i,k,lift),c);
    for(const a of [-.1,.1])for(const b of [-.1,.1])dab(at(i+a,k+b,lift),c);
  };
  T.at=at;T.dab=dab;return T;
}
// Upstream's bow writes its string straight into its own buffer, so the bow is strung here.
const wood=[pack('#8a5a32'),pack('#5a3820'),pack('#b8862a'),pack('#e8edf6'),pack('#ffffff')];
function bow(T,q,off){
  for(let u=-1;u<=1.001;u+=.0125){const k=u*17,i=6*(1-u*u)-1;T(i,k,abs(u)>.85?wood[2]:wood[0]);T(i+.8,k,wood[1]);}
  const mid=q.pull?off:T.at(-1,0),line=(A,B,c)=>{const d=sub(B,A),n=ceil(hypot(...d)*5);for(let k=0;k<=n;k++)T.dab(add(A,mul(d,k/n)),c);};
  line(T.at(-1,-17),mid,wood[3]);line(T.at(-1,17),mid,wood[3]);
  if(q.nocked){line(mid,T.at(13,0),wood[0]);for(let i=9;i<=13;i+=.2)for(let k=-(13-i)*.45;k<=(13-i)*.45;k+=.2)T(i,k,wood[4]);}
}
function arms(S){
  const {q,J,W:R}=S,wl=q.wl??1,sa=q.sa??0;
  const hold=(name,hand,a,l,z)=>{
    S.held.add(++ids);
    const T=along(hand,mv(R,[cos(a)*l,-sin(a)*l,z]),mv(R,[-sin(a),-cos(a),0]),ids);
    if(name==='bow')bow(T,q,J.handF);else WEAPONS[name].draw(T,q,J.handF);
  };
  if(q.weapon)hold(q.weapon,J.handN,sa,wl,sqrt(max(0,1-wl*wl))*(q.wz??1));
  if(q.offWeapon)hold(q.offWeapon,J.handF,q.sb??PI,1,0);
}

function finish(S){
  const by=[-1,1,-W,W];
  for(const i of touched){
    const v=shade[i],mat=stuff[i];
    // skin keeps to its light tones: the face has to be read at a glance
    tone[i]=mat?mat===SKIN?(v>-.05?0:v>-.42?1:2)+(part[i]===S.face?0:1):min(3,(v>.84?0:v>.46?1:v>.04?2:3)+(S.dim.has(part[i])?1:0)):0;
  }
  // a lone tone joins its neighbours
  for(const i of touched){
    if(!stuff[i])continue;
    const votes=[0,0,0,0];
    for(const d of by)if(part[i+d]===part[i]&&stuff[i+d]===stuff[i])votes[tone[i+d]]++;
    if(!votes[tone[i]]&&max(...votes))tone[i]=votes.indexOf(max(...votes));
  }
  const out=new Map();
  for(const i of touched)out.set(i,stuff[i]?stuff[i][tone[i]]:flat[i]);
  // where one thing stands before another: a step darker, and the line of its own colour once there is air between them
  for(const i of touched)for(const d of [1,W]){
    const j=i+d;
    if(!part[j]||part[j]===part[i])continue;
    const far=depth[i]<depth[j]?i:j,gap=abs(depth[i]-depth[j]),steel=!stuff[i]||!stuff[j];
    if(!stuff[far]){if(gap>1)out.set(far,RIM);continue;}
    if(gap>2.4||steel)out.set(far,stuff[far][4]);else if(gap>.7)out.set(far,stuff[far][min(3,tone[far]+1)]);
  }
  // eyes under the fringe, on the side the head looks to
  for(const z of [1.2,-1.15]){
    const p=add(S.J.head,mv(S.head,[2.55,-.12,z])),n=mv(S.head,[1,0,z*.35]);
    if(n[2]<.02)continue;
    const c=X(floor((p[0]+.5)*K)),r=Y(ceil((-p[1]+.5)*K)-1);
    for(let k=0;k<K;k++){const i=(r+k)*W+c;if(part[i]===S.face)out.set(i,EYE);}
  }
  for(const i of touched)for(const d of by){const j=i+d;if(!part[j]&&!out.has(j))out.set(j,stuff[i]?stuff[i][4]:RIM);}
  const n=out.size,f={n,xs:new Int16Array(n),ys:new Int16Array(n),color:new Uint32Array(n)};
  let k=0;
  for(const [i,c] of out){f.xs[k]=i%W-150*K;f.ys[k]=floor(i/W)-180*K;f.color[k++]=c;}
  for(const i of touched)part[i]=0;
  touched=[];
  return f;
}

const drawn=new Map();
/** The cells of a pose, with the feet at (0,0), on a grid `scale` times as fine as upstream's: { n, xs, ys, color }. */
export function figure(pose=REST,scale=2){
  const {x,y,ghost,...rest}=pose,air=(y??0)<-.5,key=scale+(air?'air':'')+JSON.stringify(rest);
  let f=drawn.get(key);
  if(!f){
    if(drawn.size>800)drawn.clear();
    K=scale;grounded=!air;
    const S={...stance(pose),dim:new Set(),held:new Set()};
    breathe(S);person(S);arms(S);
    drawn.set(key,f=finish(S));
  }
  return f;
}
