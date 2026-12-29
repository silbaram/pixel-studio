// Laser grid. Two gimbals and three independently sliding pairs share the original timing.
// Coordinates are in pixels at 2x. The sweepers leave heat in the floor, not in the air.
import {clamp,dice,glow,keep,mix} from '../remake-1/relief-forge.js';
import {dot,over,ramp} from '../remake-2/quiet-ink.js';

const W=256,H=168,G=152,T=Math.PI*2/90;
const steel=ramp('#100f1b #201e30 #322f46 #47465f #65667d #87899f #b6bad1 #e6ebfa');
const red=ramp('#320921 #700e24 #a91226 #e32734 #ff4940 #ff8270 #ffcec1 #fff5eb');
const hot=ramp('#2b1722 #66302e #aa4a27 #e78430 #ffc057 #fff39b #fffbe9');
const sides=[-1,1],slides=[[-14,8,1,0],[-31,12,2,1.3],[-48,9,1,3.6]];
const sweep=(n,s)=>128+s*68*Math.cos(T*n+(s>0?0:1.9));
const motes=keep(seed=>{
  const rng=dice(seed,139),make=(n,fn)=>Array.from({length:n},(_,i)=>fn(i));
  return {
    dust:make(155,()=>[rng.in(50,206),rng.in(39,146),rng()*Math.PI*2,rng()]),
    fire:make(180,i=>[i%90,i<90?-1:1,rng.in(-1.9,1.9),rng.in(1.5,3.8),rng()<.32,rng.in(-1,1)]),
    fog:make(13,()=>[rng.in(55,201),rng.in(44,139),rng()*Math.PI*2,rng.in(14,34)]),
  };
});

function streak(f,x,y,u,v,c,a=1){
  const count=Math.max(1,Math.ceil(Math.max(Math.abs(u-x),Math.abs(v-y))));
  for(let i=0;i<=count;i++)dot(f,mix(x,u,i/count),mix(y,v,i/count),c,a);
}

// Recessed rails, load-bearing flanges and three small shutters on each side.
// Column numbers run from the outside of the machine to its centre-facing edge.
function tower(f,s,rows,target){
  const cx=128+96*s;
  function box(u,y,w,h,c){
    for(let j=0;j<h;j++)for(let i=0;i<w;i++)dot(f,cx-s*(u+i),y+j,c);
  }
  function bolt(u,y){
    box(u-1,y-1,3,3,steel[0]);box(u,y,2,2,steel[3]);box(u,y,1,1,steel[6]);
  }
  for(let j=-4;j<=5;j++)box(-16+Math.abs(j),G+j,33-Math.abs(j)*2,1,steel[0]);
  box(-8,27,17,123,steel[0]);
  for(const [u,w,k] of [[-7,1,5],[-6,3,3],[-3,1,2],[-2,1,5],[0,4,1],[5,1,4],[6,2,2]])box(u,28,w,118,steel[k]);
  for(let y=43;y<143;y+=4)box(0,y,3,1,steel[2]);
  for(let y=47;y<=137;y+=18){
    box(-7,y,6,1,steel[0]);box(-7,y+1,4,1,steel[4]);bolt(-5,y+5);
    box(5,y,3,1,steel[1]);
  }
  box(-10,22,17,21,steel[0]);box(-8,20,14,4,steel[0]);
  box(-8,21,13,2,steel[5]);box(-6,21,6,1,steel[7]);
  box(-9,23,13,17,steel[3]);box(-9,23,1,16,steel[5]);
  box(-9,23,13,1,steel[6]);box(-9,38,12,2,steel[2]);
  for(let i=0;i<3;i++)box(-7+i*3,26,2,4,steel[1]);
  box(-7,32,7,3,steel[0]);box(-6,33,5,1,red[4]);bolt(-6,38);
  box(-10,140,20,13,steel[0]);box(-9,141,17,9,steel[2]);box(-9,141,17,1,steel[5]);
  for(let y=0;y<5;y++)for(let i=0;i<15;i++)box(-8+i,143+y,1,1,(i+y)%8<4?hot[y?3:4]:steel[0]);
  box(-12,149,24,6,steel[0]);box(-11,150,22,1,steel[6]);box(-11,151,22,2,steel[3]);
  bolt(-8,152);bolt(7,152);
  for(const y of rows){
    box(-2,y-5,12,11,steel[0]);box(-1,y-4,9,8,steel[3]);box(-1,y-4,9,1,steel[6]);
    box(-1,y+3,8,1,steel[2]);box(0,y-2,4,5,steel[0]);box(1,y-1,2,3,red[3]);
    box(5,y-3,6,7,red[1]);box(6,y-2,4,5,red[3]);box(8,y-1,3,3,red[6]);
    glow(f,cx-s*8,y,13,[211,21,14],.7);
  }
  // An arm rotates within the circular cap. The optical axis passes through its centre.
  const x=cx-s*8,y=36,angle=Math.atan2(G-y,target-x);
  for(let v=-9;v<=9;v++)for(let u=-9;u<=9;u++){
    const d=Math.hypot(u,v),along=u*Math.cos(angle)+v*Math.sin(angle),across=v*Math.cos(angle)-u*Math.sin(angle);
    let c=d<3?red[2]:d<5?steel[1]:d<6.6?steel[v<0?5:3]:d<8?steel[0]:0;
    if(Math.abs(across)<3.4&&along>=0&&along<9)c=Math.abs(across)>2?steel[0]:along>6?red[5]:steel[4];
    if(d<2)c=red[6];
    if(c)dot(f,x+u,y+v,c);
  }
  glow(f,x,y,13,[222,24,18],.58);
}

// Heat stays at each former point of contact. A heavy chip skips once while fine
// sparks cool on their first arc. The haze keeps rising after the chips fall.
function ground(f,n,fire){
  for(const s of sides){
    const heat=new Float32Array(W);
    for(let i=0;i<16;i++){
      const a=sweep(n-i,s),b=sweep(n-i-1,s);
      for(let j=Math.round(Math.min(a,b));j<=Math.round(Math.max(a,b));j++){
        const age=i+clamp(Math.abs((j-a)/(b-a||1)));
        heat[j]=Math.max(heat[j],1-age/16);
      }
    }
    for(let x=60;x<=196;x++){
      const k=heat[x];if(k<=0)continue;
      const split=(x*17%13)<5;
      dot(f,x,G-1,hot[0],.45*k);
      dot(f,x,G,hot[Math.floor(1+4*k*k)],k);
      dot(f,x,G+1,split?hot[1]:red[2],k*.65);
      if(split)dot(f,x,G+2,hot[1],k*.35);
    }
    const x=sweep(n,s);
    glow(f,x,G,24,[246,56,12],.85,.35);
    streak(f,x-5,G,x+5,G,hot[5]);streak(f,x,G-2,x,G+1,hot[6]);
  }
  for(const [birth,s,vx,vy,heavy,curl] of fire){
    const t=(n+90-birth)%90;
    if(t>23)continue;
    const start=sweep(birth,s),drift=start-sweep(birth-1,s);
    if(birth%3===0){
      const a=t/24,cy=G-1-t*.95,cx=start+curl*t*.49+Math.sin(6*a)*3;
      for(let j=-4;j<5;j++)for(let i=-8;i<=8;i++){
        const u=i/(2+6*a),v=j/(1+3*a),r=u*u+v*v;
        if(r<1)dot(f,cx+i,cy+j,r<.56?steel[4]:steel[3],(1-a)*.19);
      }
    }
    const g=heavy ? .59 : .35,hit=2*vy/g,skip=t>hit;
    if((skip&&!heavy)||t>hit*1.37||(!heavy&&t>9))continue;
    const dt=skip?t-hit:t,speed=skip?vy*.37:vy;
    const dx=vx-.33*drift,x=start+dx*(skip?hit+dt*.5:dt),y=G-dt*(speed-g*dt*.5);
    const c=skip?2:Math.max(2,5-Math.floor(t/3));
    streak(f,x,y,x-dx*.65,y+(speed-g*dt)*.65,hot[c]);
    dot(f,x,y,hot[c+1]);if(heavy&&!skip)dot(f,x-1,y,hot[c]);
    glow(f,x,y,4,[255,77,20],.4);
  }
}

// Use the nearest beam for the opaque centre. At crossings, adding five whole
// strips of light would wash the lattice out on a pale background.
function lattice(f,n,beams,{dust,fog}){
  const near=new Float32Array(W*H).fill(12);
  for(const [x0,y0,x1,y1] of beams){
    const dx=x1-x0,dy=y1-y0,L=Math.hypot(dx,dy),u=dx/L,v=dy/L;
    const left=Math.min(x0,x1)-10,right=Math.max(x0,x1)+10;
    for(let y=y0-10;y<=y1+10;y++)for(let x=Math.floor(left);x<=right;x++){
      const a=x-x0,b=y-y0,t=a*u+b*v;
      if(t<0||t>L)continue;
      const d=Math.abs(a*v-b*u),i=y*W+x;
      if(d<near[i])near[i]=d;
    }
  }
  const phase=T*n;
  for(const [x0,y0,p,size] of fog){
    const cx=x0+13*Math.cos(phase+p),cy=y0+6*Math.sin(phase*2+p);
    for(let j=-10;j<=10;j++)for(let i=-Math.floor(size);i<=size;i++){
      const x=Math.round(cx)+i,y=Math.round(cy)+j,d=near[y*W+x];
      if(d>8)continue;
      const u=i/size,v=(j+Math.sin(phase+p+u*3)*3)/7,k=1-u*u-v*v;
      if(k>.16)dot(f,x,y,red[4],(k>.55 ? .21 : .09)*(1-d/9));
    }
  }
  for(let i=0;i<near.length;i++){
    const d=near[i];
    if(d>9)continue;
    const a=1-d/9;
    if(d<.7)f.color[i]=red[7];
    else if(d<1.45)f.color[i]=red[4];
    else if(d<2.25)over(f.color,i,red[2],.8);
    const l=f.light[i],r=Math.min(255,(l&255)+Math.round(103*a*a));
    f.light[i]=(l&0xffff00)|r;
  }
  for(const [x0,y0,p,size] of dust){
    const x=x0+7*Math.sin(phase+p),y=y0+8*Math.cos(phase*2+p),d=near[Math.floor(y)*W+Math.floor(x)];
    if(d>=7)continue;
    const k=1-d/7;
    if(size>.79)dot(f,x-1,y,red[5],k);
    dot(f,x,y,red[7],k);glow(f,x,y,4,[238,56,35],k);
  }
  for(const s of sides){
    const start=128+88*s,end=sweep(n,s);
    for(const [,y] of beams.slice(0,3)){
      const x=mix(start,end,(y-36)/(G-36));
      if(x<45||x>211)continue;
      glow(f,x,y,11,[255,38,17],.66);
      streak(f,x,y-4,x,y+4,red[6],.55);
      streak(f,x-2,y,x+2,y,red[7]);dot(f,x,y-1,red[7]);dot(f,x,y+1,red[7]);
    }
  }
}
export function render(n,seed=31){
  n=((Math.floor(n)%90)+90)%90;
  const f={w:W,h:H,color:new Uint32Array(W*H),light:new Uint32Array(W*H)};
  const rows=slides.map(([y,a,b,p])=>Math.round(G+2*(y+a*Math.sin(n*T*b+p))));
  const beams=rows.map(y=>[40,y,216,y]),stuff=motes(seed);
  for(const s of sides){
    const x=sweep(n,s);
    tower(f,s,rows,x);
    beams.push([128+s*88,36,x,G]);
  }
  ground(f,n,stuff.fire);
  lattice(f,n,beams,stuff);
  return f;
}
