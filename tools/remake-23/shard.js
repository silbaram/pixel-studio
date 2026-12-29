// A second drawing of pickups/crystal-shard, twice as fine, from its own code: nothing is scaled up from the old frames.
// Kept from the original: the leaning amber shard with its top sheared off, how it hovers and sways in 96 frames, the
// light that climbs its cracks twice a loop and flares out of the break, three splinters on a tilted ring, the pool of
// light on the floor, the amber colours, and embers that leave at the moments the seed gives them.
// New: the shard is a solid of flat faces with shell-shaped bites out of it. One sees into it: the faces at the back
// show through, bent, thin places are lighter, and a sheen slides over a face as it turns to the light. The light in
// the cracks lights the stone round them on its way. The splinters are solids too, each of its own weight: the chunk
// hangs low and turns over once, the needle rides high and spins. Out of the break come rays, embers that soon hang in
// the air, and crumbs that fall and skip on the floor.
import {clamp,dice,grain,keep,mix,smooth,turn,chain} from '../remake-1/relief-forge.js';
import {dot,ramp} from '../remake-2/quiet-ink.js';

const W=128,H=152,OX=64,OY=136,T=96,HALFWAY=48,{sin,cos,floor,ceil,round,min,max,abs,sqrt,hypot,exp,imul,atan2,PI}=Math,TAU=PI*2;
const AMBER=ramp('#1a0a04 #2c1005 #3e1606 #571f07 #702a08 #8c390a #a8480c #c4600f #e07818 #f09028 #ffa838 #ffc05e #ffd890 #ffecc4 #ffffff');
const wrap=(t,n=T)=>((t%n)+n)%n,pick=v=>AMBER[clamp(round(v),0,14)];
// The dice of the original, so that every seed throws its embers at the same moments as there.
const chance=(...ns)=>{let h=0x9e3779b9;for(const n of ns){h=imul(h^(n|0),0x85ebca6b);h^=h>>>13;h=imul(h,0xc2b2ae35);h^=h>>>16;}return (h>>>0)/4294967296;};

// Solids: planes {n,d,kind} that enclose them, and bites, balls taken out of them.
const unit=(x,y,z)=>{const l=hypot(x,y,z);return [x/l,y/l,z/l];},LEAN=.2,TILT=.18,CT=cos(TILT),ST=sin(TILT);
const lean=([x,y,z])=>[x*cos(LEAN)-y*sin(LEAN),x*sin(LEAN)+y*cos(LEAN),z];
const SIDE=1,CAP=2,FOOT=3,BREAK=4,CHIP=5;
const BODY=(()=>{
  const planes=[],bend=[0,8,-6,4,-9,5],far=[1,.86,1.08,.94,.82,1.04],low=[13,11,14,12,10,13.6];
  for(let k=0;k<6;k++){
    const a=(k*60+bend[k])*PI/180,r=9.6*far[k],up=atan2(26,r),down=atan2(low[k],r);
    planes.push({n:[cos(a),0,sin(a)],d:r,kind:SIDE},{n:[sin(up)*cos(a),cos(up),sin(up)*sin(a)],d:sin(up)*r+cos(up)*12,kind:CAP},{n:[sin(down)*cos(a),-cos(down),sin(down)*sin(a)],d:sin(down)*r+cos(down)*12,kind:FOOT});
  }
  const shear=unit(.7,.62,.34);planes.push({n:shear,d:shear[1]*14.4-shear[0]*1.2,kind:BREAK});
  for(const [n,d] of [[unit(-.7,-.25,.65),8],[unit(.75,.15,.6),7.8],[unit(-.55,.5,.3),13.6],[unit(.62,-.6,.5),15.2]])planes.push({n,d,kind:CHIP});
  for(const p of planes)p.n=lean(p.n);
  const bite=(x,y,z,r,kind)=>({c:lean([x,y,z]),r,kind});
  return {planes,bites:[bite(15.5,23,9,16.4,BREAK),bite(11.6,-3.5,6.6,4.6,CHIP),bite(-10.4,-9.5,5.5,3.6,CHIP)],size:31};
})();
// A splinter: four uneven sides, a long point and a short one.
const splinter=(long,wide,flat,key)=>{
  const planes=[];
  for(let k=0;k<4;k++){const a=(k*90+chance(key,k)*34-17)*PI/180,r=(k&1?flat:wide)*(.8+.4*chance(key,k,1));for(const [s,l] of [[1,long*1.25],[-1,long*.75]]){const q=unit(l*cos(a),s*r,l*sin(a));planes.push({n:q,d:q[1]*s*l,kind:SIDE});}}
  return {planes,bites:[],size:ceil(long*1.3+2)};
};
// heavy, middling, light: how far out they go, how much they hang down, how often they turn over in a loop
const PIECES=[{solid:splinter(7.4,4.8,3.9,5),out:27,hang:3.4,turns:1,axis:[.5,.3,.8],bob:.8},{solid:splinter(8,3,2.2,11),out:30,hang:0,turns:2,axis:[.35,.2,.9],bob:1.4},{solid:splinter(7.2,1.9,1.4,23),out:32.5,hang:-4,turns:4,axis:[.2,.5,.85],bob:2.6}];

// Light from the top left and a little in front, as the eye sees it, and the half way to the eye.
const LIGHT=unit(-.55,.72*CT-.42*ST,.72*ST+.42*CT),HALF=unit(LIGHT[0],LIGHT[1],LIGHT[2]+1),FLAT=hypot(.55,.42);
// Draws a solid turned by `m`. `tone(hit)` gives the step of the ramp, -1 for nothing.
function cut(solid,m,cx,cy,tone,paint){
  const see=v=>[m[0]*v[0]+m[1]*v[1]+m[2]*v[2],m[3]*v[0]+m[4]*v[1]+m[5]*v[2],m[6]*v[0]+m[7]*v[1]+m[8]*v[2]];
  const P=solid.planes.map(p=>({n:see(p.n),d:p.d,kind:p.kind})),B=solid.bites.map(b=>({c:see(b.c),r:b.r,kind:b.kind})),R=solid.size,S=2*R+3,id=new Int16Array(S*S).fill(-1),inner=new Int16Array(S*S).fill(-1),v=new Float32Array(S*S);
  for(let j=0;j<S;j++)for(let i=0;i<S;i++){
    const x=i-R-1+.5,y=R+1-j-.5;let z=1e9,back=-1e9,face=-1;
    for(let k=0;k<P.length;k++){const {n,d}=P[k],q=d-n[0]*x-n[1]*y;if(abs(n[2])<1e-5){if(q<0){z=-1e9;break;}}else if(n[2]>0){if(q/n[2]<z){z=q/n[2];face=k;}}else back=max(back,q/n[2]);}
    if(z<=back)continue;
    let n=P[face].n,kind=P[face].kind,shell=-1;
    for(let k=0;k<B.length;k++){const {c,r}=B[k],a=x-c[0],b=y-c[1],e=r*r-a*a-b*b;if(e<=0)continue;const s=sqrt(e);if(z<c[2]+s&&z>c[2]-s){z=c[2]-s;if(z<=back)break;n=[-a/r,-b/r,s/r];kind=B[k].kind;face=100+k;shell=hypot(a+r*.55,b+r*.6);}}
    if(z<=back)continue;
    // onward through the stone, bent towards the inside, to the face at the back
    const w=unit(-n[0]*.5,-n[1]*.5,-n[2]*.5-1);let deep=1e9,rear=-1;
    for(let k=0;k<P.length;k++){const q=P[k].n,f=q[0]*w[0]+q[1]*w[1]+q[2]*w[2];if(f<1e-5)continue;const s=(P[k].d-q[0]*x-q[1]*y-q[2]*z)/f;if(s<deep){deep=s;rear=k;}}
    const o=j*S+i;id[o]=face;inner[o]=rear;v[o]=tone({x,y,z,n,kind,shell,deep,rear:rear<0?n:P[rear].n});
  }
  for(let j=1;j<S-1;j++)for(let i=1;i<S-1;i++){
    const o=j*S+i,X=cx+i-R-1,Y=cy+j-R-1;
    if(id[o]<0){if(id[o-1]>=0||id[o+1]>=0||id[o-S]>=0||id[o+S]>=0)paint(X,Y,0,true);continue;}
    let c=v[o];const r=id[o+1],d=id[o+S],u=id[o-S],l=id[o-1];
    // Where faces meet: a ridge that looks up to the light catches it, one that looks away sinks.
    if((r>=0&&r!==id[o])||(d>=0&&d!==id[o])){const step=(r>=0&&r!==id[o]?v[o+1]-c:0)+(d>=0&&d!==id[o]?v[o+S]-c:0);c+=step<0?1.7:-1.1;}
    else if((inner[o+1]!==inner[o]&&r===id[o])||(inner[o+S]!==inner[o]&&d===id[o]))c+=.8;
    if(u<0||l<0)c+=1.1;else if(r<0||d<0)c-=1.2;
    paint(X,Y,c,false);
  }
}

const pose=t=>{const s=sin(t/T*TAU);return {high:54+3.6*s,spin:.3+.62*s};};
// Where the light in the cracks is: from below the foot, -.3, to past the top, 1.4, twice a loop.
const climb=t=>wrap(t,HALFWAY)/HALFWAY*1.7-.3,BANG=1.35/1.7*HALFWAY;
const flare=t=>{const s=wrap(t-BANG+HALFWAY/2,HALFWAY)-HALFWAY/2;return s<0?smooth(-4.5,0,s):(1-s/8.5>0?(1-s/8.5)**1.6:0);};
const stand=spin=>{const c=cos(spin),s=sin(spin);return [c,0,-s,-s*ST,CT,-c*ST,s*CT,ST,c*CT];};
const spot=(q,m)=>{const [x,y,z]=lean(q);return [m[0]*x+m[1]*y+m[2]*z,m[3]*x+m[4]*y+m[5]*z];};
// The cracks, in the stone's own frame, broken up finer than their corners.
const CRACKS=[[[1,-18,.6],[-1.6,-10,1],[1.2,-2,.4],[-.8,6,1.2],[2.8,13,.8],[4.4,17,1.2]],[[1.2,-2,.4],[4.8,3,2],[6.8,8.4,2.4]],[[-.8,6,1.2],[-4,13,.8],[-5.2,21,.4],[-4.8,29,.2]],[[-1.6,-10,1],[-5.6,-6,1.6]]].map((c,k)=>{
  const out=[];for(let i=1;i<c.length;i++){const a=c[i-1],b=c[i],n=ceil(hypot(b[0]-a[0],b[1]-a[1])*1.6);for(let j=0;j<n;j++){const u=j/n,q=(chance(k,i,floor(j/3))-.5)*1.9*(j>2?1:0);out.push([mix(a[0],b[0],u)+q,mix(a[1],b[1],u),mix(a[2],b[2],u)]);}}
  return out;
});

function shard(f,t,kind){
  const {high,spin}=pose(t),m=stand(spin),cx=OX,cy=OY-round(high),s0=climb(t),bang=flare(t),lit=[];
  for(const c of CRACKS)for(const q of c){const [x,y]=spot(q,m),b=.3+exp(-((((q[1]/2+9)/22-s0)/.14)**2));lit.push([x,y,b]);}
  const tone=({x,y,n,kind:k,shell,deep,rear})=>{
    // n is as the eye sees it; the upright faces are lit by the level part of the light
    const wy=n[1]*CT+n[2]*ST,wz=n[2]*CT-n[1]*ST,lam=max(0,n[0]*LIGHT[0]+n[1]*LIGHT[1]+n[2]*LIGHT[2]);
    const gx=n[0]+x*.011,gy=n[1]+y*.007,gl=hypot(gx,gy,n[2]),spec=max(0,(gx*HALF[0]+gy*HALF[1]+n[2]*HALF[2])/gl)**26;
    let b=k===SIDE?.1+.42*max(0,(-.55*n[0]+.42*wz)/FLAT)**1.3:k===CAP?.16+.42*lam**1.2:k===FOOT?.03+.4*max(0,(-.55*n[0]-.43*wy+.42*wz)/hypot(n[0],wy*.6,wz))**2:k===BREAK?.6+.24*lam:.2+.42*lam;
    // ripples of the break, like the lines of a shell
    if(shell>=0)b+=(k===BREAK?.075:.06)*sin(shell*(k===BREAK?1.5:2.4))+(k===BREAK?0:.04);
    const through=max(0,rear[0]*.5-rear[1]*.45-rear[2]*.35);
    if(k!==BREAK)b+=.2*(through-.35)+.13*(1-min(1,deep/17));
    let glow=0;for(const [a,c,q] of lit){const d=(a-x)**2+(c-y)**2;if(d<64)glow=max(glow,(q-.22)*exp(-d/13));}
    return 1.6+(b+spec*.55)*11.4+glow*3.4+(k===BREAK?3.2*bang:bang*.9*smooth(-6,20,y));
  };
  cut(BODY,m,cx,cy,tone,(x,y,c,rim)=>{const o=y*W+x;f.color[o]=rim?AMBER[0]:pick(clamp(c,2,13.4));kind[o]=rim?1:2;});
  // The cracks themselves: a glowing thread with a dark lip.
  const thread=[];
  for(const c of CRACKS)for(let i=1;i<c.length;i++){
    const [ax,ay]=spot(c[i-1],m),[bx,by]=spot(c[i],m),n=ceil(max(abs(bx-ax),abs(by-ay))*2)||1,b=.3+exp(-((((c[i][1]/2+9)/22-s0)/.14)**2));
    for(let j=0;j<n;j++){const x=floor(cx+mix(ax,bx,j/n)),y=floor(cy-mix(ay,by,j/n)),o=y*W+x;if(kind[o]<2)continue;kind[o]=4;thread.push([o,b]);f.color[o]=b>.88?AMBER[14]:b>.6?AMBER[13]:b>.4?AMBER[12]:AMBER[10];}
  }
  for(const [o,b] of thread)if(b<.75)for(const q of [o+1,o+W])if(kind[q]===2){kind[q]=3;f.color[q]=AMBER[4];break;}
  return {cx,cy,m,s0,bang,at:spot([3.6,16.8,1.8],m)};
}

function piece(f,t,i,cy,back,kind){
  const p=PIECES[i],a=t/T*TAU+i*TAU/3,s=sin(a);if(s<0!==back)return;
  const near=(s+1)/2,x=OX+cos(a)*p.out,y=cy+2+s*7.6-cos(a)*3+p.hang+p.bob*sin(a*2+i),m=chain(turn(...p.axis,a*p.turns+i*1.7),turn(0,0,1,.9*i-.6)),k=.78+.22*near;
  const solid={...p.solid,planes:p.solid.planes.map(q=>({...q,d:q.d*k}))};let shine=0;
  cut(solid,m,round(x),round(y),({x,y,n,deep})=>{
    const lam=max(0,n[0]*LIGHT[0]+n[1]*LIGHT[1]+n[2]*LIGHT[2]),gx=n[0]-x*.075,gy=n[1]-y*.075,spec=max(0,(gx*HALF[0]+gy*HALF[1]+n[2]*HALF[2])/hypot(gx,gy,n[2]))**30;shine=max(shine,spec);
    return 3+(.56*lam**1.2+.42*spec+.1*(1-min(1,deep/7)))*mix(7,12,near)+1.4*near;
  },(x,y,c,rim)=>{if(x<1||y<1||x>W-2||y>H-2)return;const o=y*W+x;if(rim&&kind[o]===5)return;f.color[o]=rim?AMBER[back?2:0]:pick(clamp(c,back?3:4,back?10:14));kind[o]=5;});
  gleam(f,x,y,14,12,[190,72,0],(back?.12:.2)*(.5+.5*near)+.16*shine*near,.5,.12);
  if(shine>.8&&near>.55)star(f,round(x)-1,round(y)-2,round(5*(shine-.8)/.2*near));
}
// A glint; its arms never darken what is brighter than they are.
function star(f,x,y,n){
  const set=(i,j,c)=>{const o=(y+j)*W+x+i,d=f.color[o];if(x+i>0&&x+i<W-1&&y+j>0&&y+j<H-1&&(d>>>24<128||(d>>>8&255)<(AMBER[c]>>>8&255)))f.color[o]=AMBER[c];};
  for(let d=n;d>0;d--)for(const [i,j] of [[d,0],[-d,0],[0,d],[0,-d]])set(i,j,d>n*.6?11:13);
  if(n>0)set(0,0,14);
}
function gleam(f,x,y,rx,ry,[a,b,c],k,air,solid){
  for(let j=max(2,floor(y-ry));j<=min(H-3,y+ry);j++)for(let i=max(2,floor(x-rx));i<=min(W-3,x+rx);i++){
    const d=hypot((i+.5-x)/rx,(j+.5-y)/ry);if(d>=1)continue;const o=j*W+i,q=(1-d*d)**2*k*mix(air,solid,(f.color[o]>>>24)/255)*min(1,min(i,W-1-i,j,H-1-j)/10),l=f.light[o];
    f.light[o]=min(255,(l&255)+round(a*q))|min(255,(l>>>8&255)+round(b*q))<<8|min(255,(l>>>16&255)+round(c*q))<<16;
  }
}

const plan=keep(seed=>{
  const roll=dice(seed,2301);
  return {u:roll()*200,v:roll()*200,
    embers:Array.from({length:7},(_,i)=>({born:BANG+chance(i,seed,1)*3.6,life:18+chance(i,seed,2)*13.5,x:(chance(i,seed,3)-.5)*8,rise:28+chance(i,seed,4)*28,p:i,big:i%3===0})),
    crumbs:Array.from({length:4},(_,i)=>({born:BANG+roll.in(-.5,1.5),life:roll.in(33,42),vx:(i&1?1:-1)*roll.in(.35,1)+.25,vy:roll.in(1.3,2.3),floor:roll.in(-2,3),p:roll()*TAU})),
    rays:Array.from({length:9},(_,i)=>({way:(i-4)*.29+roll.in(-.09,.09),long:(i&1?15:26)*roll.in(.8,1.15)*(1-abs(i-4)*.07),wide:roll.in(1.5,2.5),late:roll.in(0,1.6)}))};
});

export function render(n,seed=8){
  const S=plan(seed),f={w:W,h:H,color:new Uint32Array(W*H),light:new Uint32Array(W*H)},t=wrap(floor(n)),kind=new Uint8Array(W*H),{high}=pose(t),cy=OY-round(high),bang=flare(t),s0=climb(t),inside=exp(-(((s0-.45)/.45)**2));
  // The floor: warm light in a broken pool, more of it when the shard flares, and the shadows of all that hovers.
  const warm=.55+.2*inside+.5*bang;
  for(let j=-7;j<=8;j++)for(let i=-42;i<=42;i++){const d=hypot(i/40,(j+.5)/7),h=grain(i*4+S.u,j*17+S.v);if(d<1&&h>d*1.5-.5)dot(f,OX+i,OY+j,AMBER[d<.4?9:d<.7?8:7],(.24-.15*d)*warm);}
  const shade=(x,y,rx,ry,k)=>{for(let j=-ceil(ry);j<=ry;j++)for(let i=-ceil(rx);i<=rx;i++){const d=hypot((i+.5)/rx,(j+.5)/ry);if(d<1)dot(f,x+i,y+j,AMBER[0],(d<.6?1:.55)*k);}};
  shade(OX,OY,12-(high-54)*.4,2.6,.6);
  PIECES.forEach((p,i)=>{const a=t/T*TAU+i*TAU/3;shade(OX+cos(a)*p.out,OY+sin(a)*3.4,p.solid.size*.4,1.3,.3);});
  // light behind the stone
  gleam(f,OX,cy,44,42,[150,62,0],.3+.12*inside+.22*bang,.62,0);
  for(let i=0;i<3;i++)piece(f,t,i,cy,true,kind);
  const Q=shard(f,t,kind),fx=Q.cx+Q.at[0],fy=Q.cy-Q.at[1];
  // The flare: rays that stand on the break, white at the root, amber at the edge.
  if(bang>.02)for(const r of S.rays){
    const k=clamp(bang*1.15-.06*r.late),a=-PI/2+.32+r.way*1.25,l=r.long*k,c=cos(a),s=sin(a);
    for(let q=2;q<l+3;q+=.5){const u=(q-2)/(l+1),w=r.wide*k*(1-u);for(let v=-w;v<=w;v+=.5){const x=floor(fx+c*q-s*v),y=floor(fy+s*q+c*v);if(x<2||y<2||x>W-3||kind[y*W+x]===5)continue;f.color[y*W+x]=pick(14-3.4*abs(v)/(w+.3)-4.2*u*u-(1-k)*1.5);}}
  }
  if(bang>.02){const r=4.6*bang;for(let j=-5;j<=5;j++)for(let i=-6;i<=6;i++){const d=hypot(i*.8,j)/r;if(d<1)dot(f,fx+i,fy+j,AMBER[d<.62?14:13]);}}
  for(const p of S.embers){
    const age=wrap(t-p.born,HALFWAY);if(age>=p.life)continue;
    const u=age/p.life,k=1-u,q=pose(t-age),m=stand(q.spin),[a,b]=spot([3.6,16.8,1.8],m),go=(1-exp(-2.6*u))/(1-exp(-2.6)),x=OX+a+p.x*(.4+.9*go)+sin(age/30*5+p.p)*4*u,y=OY-round(q.high)-b-p.rise*go;
    if(sin(age*1.1+p.p*2)<-.72&&u>.4)continue;
    const c=k>.6?14:k>.3?12:10;dot(f,x,y,AMBER[c]);if(age<5)for(let d=1;d<4-age*.6;d++)dot(f,x,y+d,AMBER[c-d-1]);
    if(p.big&&k>.25){dot(f,x+1,y,AMBER[c-1]);dot(f,x,y+1,AMBER[c-2]);dot(f,x+1,y+1,AMBER[c-3]);}
    gleam(f,x+.5,y+.5,6,6,[200,84,0],.26*k,.5,.2);
  }
  // Crumbs are heavy: out, down, a skip, and still.
  for(const p of S.crumbs){
    const age=wrap(t-p.born,HALFWAY);if(age<2.5||age>=p.life)continue;
    const q=pose(t-age),[a,b]=spot([3.6,16.8,1.8],stand(q.spin)),y0=round(q.high)+b,G=.27,hit=(p.vy+sqrt(p.vy*p.vy+2*G*(y0-p.floor)))/G;
    let x=OX+a+p.vx*min(age,hit),h=y0+p.vy*age-.5*G*age*age;
    if(age>hit){const v=age-hit,w=(G*hit-p.vy)*.3;x+=p.vx*.5*min(v,2*w/G);h=p.floor+max(0,w*v-.5*G*v*v);}
    const k=1-smooth(p.life-7,p.life,age),y=OY-h,on=sin(age*.8+p.p);
    dot(f,x,y,AMBER[on>.3?13:9],k);dot(f,x+1,y,AMBER[on>.3?10:7],k);dot(f,x,y+1,AMBER[6],k);dot(f,x+1,y+1,AMBER[3],k);
  }
  for(let i=0;i<3;i++)piece(f,t,i,cy,false,kind);
  gleam(f,OX,cy+4,20,28,[200,92,0],.12+.2*inside,.35,.3);
  if(bang>.02)gleam(f,fx,fy-3,34,32,[220,92,0],.46*bang,.6,.25);
  gleam(f,OX,OY,44,10,[190,84,0],.12+.14*inside+.35*bang,.4,.7);
  return f;
}
