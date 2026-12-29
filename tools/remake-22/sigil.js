// A curse drawn stroke by stroke. The pen leaves cut glass behind it;
// when the seal fails, those same lengths of glass fall and bounce.
import {clamp,dice,glow,keep,mix,smooth} from '../remake-1/relief-forge.js';
import {dot,over,ramp} from '../remake-2/quiet-ink.js';

const W=336,H=256,X=168,Y=124,ground=224,flare=78,fracture=82.2;
const {sin,cos,atan2,hypot,sqrt,PI,abs,min,max,round,floor,ceil}=Math,turn=PI*2;
const C=ramp('#09061b #180c30 #2a1150 #461a84 #6022ac #7933d6 #9d5cec #b98bff #d9b6ff #f5dbff #fff7ff');
const violet=[120,42,255],lilac=[189,102,255];
const polar=(r,a)=>[X+r*cos(a),Y+r*sin(a)];
const angle=i=>-PI/2+i*turn/7;
const seals=[
  [[-3,-4],[0,0],[3,-4],[0,0],[0,4]],
  [[-3,3],[0,-4],[3,0],[-2,0],[1,4]],
  [[-3,-3],[2,-3],[-1,0],[2,3],[-3,3]],
  [[0,4],[0,-4],[-3,0],[3,0],[1,-3]],
  [[-3,3],[-3,-3],[3,3],[3,-3]],
  [[3,-3],[-2,-3],[2,2],[0,4],[-3,0]],
  [[-3,-1],[0,-4],[3,-1],[0,2],[0,4]]
];

// In the original units the five pen speeds are 420, 700, 550, 380 and 300
// pixels/sec. The three circles are subdivided so their cracks follow the rim.
const layout=keep(seed=>{
  const roll=dice(seed,2207),parts=[],points=[],runes=[],sparks=[],wisps=[];
  let cursor=3.6;
  function piece(a,b,width,speed,kind,at){
    const len=hypot(b[0]-a[0],b[1]-a[1]),x=(a[0]+b[0])/2,y=(a[1]+b[1])/2;
    const start=at??cursor,end=start+(speed?15*len/speed:0);
    if(speed)cursor=end;
    const drop=fracture+roll.in(0,2.5)+max(0,Y-y)*.041;
    const g=roll.in(.48,.76),vx=(x-X)*.014+roll.in(-.68,.68),vy=roll.in(-1.3,.5);
    const floorY=ground+roll.in(-3,5),hit=(sqrt(vy*vy+2*g*(floorY-y))-vy)/g;
    const bounce=(vy+hit*g)*roll.in(.13,.3);
    parts.push({a,b,x,y,len,width,start,end,kind,rot:atan2(b[1]-a[1],b[0]-a[0]),
      drop,g,vx,vy,floorY,hit,bounce,spin:roll.in(-.35,.35),phase:roll()*turn,
      life:min(124-drop,hit+roll.in(7,16)),shine:roll()});
  }
  function rim(r,count,w,speed,kind,offset=-PI/2){
    for(let i=0;i<count;i++)piece(polar(r,offset+turn*i/count),polar(r,offset+turn*(i+1)/count),w,speed,kind);
    cursor+=1.2;
  }
  rim(56,56,3.5,420,'rim');
  for(let i=0;i<7;i++){
    const a=polar(44,angle(3*i)),b=polar(44,angle(3*i+3));
    const q=t=>[mix(a[0],b[0],t),mix(a[1],b[1],t)];
    points.push({p:a,t:cursor,theta:angle(3*i)});
    for(let j=0;j<10;j++)piece(q(j/10),q((j+1)/10),2.75,700,'star');
  }
  cursor+=1.2;
  rim(44,42,2.4,550,'inside');
  rim(12,14,2.5,380,'heart',PI/2);
  const gem=[[X,Y-7],[X+4,Y],[X,Y+7],[X-4,Y]];
  for(let i=0;i<4;i++)piece(gem[i],gem[(i+1)%4],2.1,300,'heart');
  const end=cursor;
  for(let i=0;i<7;i++){
    const a=angle(i+.5),[x,y]=polar(50,a),at=48.6+i*2.1;
    const glyph=seals[i].map(([s,d])=>[x-s*sin(a)-d*cos(a),y+s*cos(a)-d*sin(a)]);
    runes.push({x,y,at});
    for(let j=1;j<glyph.length;j++)piece(glyph[j-1],glyph[j],1.65,0,'sign',at);
  }
  // Light dust pulled inward, heavy drops shed by the tip, and the outward flash.
  for(let i=0;i<44;i++)wisps.push({a:roll()*turn,r:roll.in(77,106),start:roll.in(7,75),life:roll.in(7,15),bend:roll.in(.09,.5)});
  function emit(x,y,t,qty,speed,life,gravity){
    for(let i=0;i<qty;i++){
      const a=roll()*turn,v=speed*roll.in(.35,1);
      sparks.push({x,y,t,vx:cos(a)*v,vy:sin(a)*v-speed*.22,g:gravity,life:life*roll.in(.6,1),wide:roll()>.8});
    }
  }
  for(let t=4;t<end;t+=.64){
    const seg=parts.find(p=>p.end>=t);
    if(!seg)continue;
    const q=clamp((t-seg.start)/max(.01,seg.end-seg.start));
    const x=mix(seg.a[0],seg.b[0],q),y=mix(seg.a[1],seg.b[1],q);
    emit(x,y,t,2,2.6,10,.18);
    if(roll()<.23)emit(x,y,t,1,1.2,21,.26);
  }
  for(const g of runes)emit(g.x,g.y,g.at,6,2.5,10,.15);
  emit(X,Y,flare,42,6,15,.11);
  const ash=Array.from({length:22},(_,i)=>{
    const a=roll()*turn,[x,y]=polar(i<14?roll.in(43,55):roll.in(6,35),a);
    return {x,y,a,t:fracture+roll.in(1,7),r:roll.in(4,10),v:roll.in(.42,1.25),drift:roll.in(-.6,.6),life:roll.in(17,32)};
  });
  return {parts,points,runes,end,wisps,sparks,ash};
});

// A dark edge on one side keeps the lit ridge distinct on a pale field.
function stroke(f,a,b,width,level,alpha=1,edge=true){
  const dx=b[0]-a[0],dy=b[1]-a[1],len=hypot(dx,dy);
  if(len<.05||width<=0||alpha<=0)return;
  const r=width*.5,pad=ceil(r)+1,ux=dx/len,uy=dy/len;
  const top=max(0,floor(min(a[1],b[1]))-pad),bottom=min(H-1,ceil(max(a[1],b[1]))+pad);
  const left=max(0,floor(min(a[0],b[0]))-pad),right=min(W-1,ceil(max(a[0],b[0]))+pad);
  for(let j=top;j<=bottom;j++)for(let i=left;i<=right;i++){
    const x=i+.5-a[0],y=j+.5-a[1],q=x*ux+y*uy,d=y*ux-x*uy;
    if(q<-.55||q>len+.55)continue;
    const o=j*W+i;
    if(abs(d)<=r){
      const value=d<-.32*r?level-2:d>.6*r?level-1:level;
      over(f.color,o,C[max(0,value)],alpha);
    }else if(edge&&abs(d)<r+.86 && q>.2 && q<len-.2){
      if((f.color[o]>>>24)<192)over(f.color,o,C[2],alpha*.91);
    }
  }
}

function star(f,x,y,length,rise,k){
  if(k<=0)return;
  for(let j=-rise;j<=rise;j++){
    const half=length*(1-abs(j)/rise)**(length>32?13:6);
    for(let i=-floor(half);i<=floor(half);i++){
      const q=abs(j)/rise+abs(i)/length;
      dot(f,x+i,y+j,C[q<.32?10:q<.7?9:7],k*(1-.44*q));
    }
  }
  glow(f,x,y,length+6,lilac,k*.72);
}

// Before the break the full mark can be read through the flash. Afterwards
// each shard turns independently, then lies down at its own contact point.
function falling(f,p,t){
  if(t>=p.life)return;
  const u=max(0,t-p.hit),fall=min(t,p.hit),b=max(0,p.bounce*u-.5*p.g*u*u);
  const fade=1-smooth(p.life-5,p.life,t);
  const x=p.x+p.vx*(fall+u*.55),y=u?p.floorY-b:p.y+p.vy*t+.5*p.g*t*t;
  const rot=p.rot+p.spin*(fall+min(u,2)),k=smooth(0,4,u)*(1-clamp(b/3));
  const a=mix(rot,PI*round(rot/PI),k),r=p.len*.5*sqrt(fade);
  const dx=r*cos(a),dy=r*sin(a),blink=sin(p.phase+t*.45);
  if(u&&u<3){
    glow(f,x,p.floorY,9,lilac,.38*(1-u/3),.36);
    for(const d of [-1,1])dot(f,x+d*(1+u),p.floorY-3*u+u*u,C[8],1-u/3);
  }
  const hot=(1-k)*(.5+.5*blink);
  stroke(f,[x-dx,y-dy],[x+dx,y+dy],(.72+p.width*.63)*fade,
    round(4+4*hot+p.shine),fade);
  if(hot>.45)glow(f,x,y,7,violet,.25*hot*fade);
}
function smoke(f,p,t){
  const k=t/p.life;
  if(k<=0||k>=1)return;
  const a=p.a+k*3.8,r=p.r*(.6+k),x=p.x+t*p.drift,y=p.y-p.v*t;
  const power=sin(PI*k)*.5;
  for(let j=0;j<4;j++){
    const u=a-j*1.23,d=r*(1-j*.2),cx=x+d*.67*cos(u),cy=y+d*.59*sin(u)+j;
    const size=ceil(d);
    for(let h=-size;h<=size;h++)for(let i=-size;i<=size;i++){
      const m=i*i+h*h;
      if(m>=d*d)continue;
      const cut=(i-d*.34)**2+(h-d*.52)**2;
      if(cut>d*d*.64)dot(f,cx+i,cy+h,C[h<-.58*d?5:2+j%2],power*(j?.59:.88));
    }
  }
}
function recoil(f,t){
  if(t<0||t>11)return;
  const k=1-smooth(0,5,t);
  if(k>0){
    glow(f,X,Y,103,lilac,k*.56);
    star(f,X,Y,round(81*k)+1,round(78*k)+1,k);
    for(let i=0;i<7;i++){
      const a=angle(i);
      stroke(f,polar(17,a),polar(49+18*k,a),k*1.8,10,k,false);
    }
  }
  if(t<1)return;
  const r=62+24*(1-(1-(t-1)/10)**2),life=1-smooth(2,11,t);
  for(let j=0;j<112;j++){
    const a=turn*j/112,q=(1+sin(a*7-.5))*.5;
    if(life<.7*q)continue;
    stroke(f,polar(r,a),polar(r,a+turn/112),1.6+life,8,life);
    if(q>.39)stroke(f,polar(r-5,a),polar(r-5,a+turn/112),1,6,life*.85,false);
  }
}

export function render(n,seed=7){
  const f={w:W,h:H,color:new Uint32Array(W*H),light:new Uint32Array(W*H)};
  if(n<3.6||n>=124)return f;
  const {parts,points,runes,end,wisps,sparks,ash}=layout(seed);
  const pulse=.5+.5*sin(n*.36),lit=smooth(2,35,n)*(1-smooth(81,108,n));
  glow(f,X,ground,76,violet,lit*(.21+.1*pulse),.14);
  glow(f,X,Y,98,violet,lit*(.15+.1*pulse));
  for(const p of ash)smoke(f,p,n-p.t);
  for(const p of wisps){
    const u=(n-p.start)/p.life;
    if(u<=0||u>=1||n>=flare)continue;
    const r=mix(p.r,54,u*u),a=p.a+u*p.bend;
    stroke(f,polar(r,a),polar(r+u*6,a-.045),1.3,7,sin(PI*u),false);
    dot(f,...polar(r,a),C[9],sin(PI*u));
  }
  let tip;
  for(const p of parts){
    if(n<p.start)continue;
    if(n>=p.drop){falling(f,p,n-p.drop);continue;}
    const sign=p.kind==='sign',u=p.end>n?(n-p.start)/(p.end-p.start):1;
    const b=u===1?p.b:[mix(p.a[0],p.b[0],u),mix(p.a[1],p.b[1],u)];
    const heat=max(1-smooth(0,4,n-p.start),smooth(72,78,n)*(1-smooth(78,82,n)));
    let value=sign?9:p.kind==='inside'?5:p.kind==='star'?7:6;
    if(!sign&&sin(.35*n-p.phase*.22+p.start*.27)>.7)value++;
    stroke(f,p.a,b,p.width,round(mix(value,10,heat)));
    glow(f,p.x,p.y,10,violet,.14+.3*heat);
    if(!sign&&n<=end)tip=b;
  }
  if(tip)star(f,...tip,8,12,1);
  if(n<85)for(const {p,t,theta} of points){
    if(n<t)continue;
    const k=1-smooth(80,84,n);
    for(const d of [-1,1]){
      const mid=polar(50,theta+.045*d);
      stroke(f,p,mid,1.5,7,k);
      stroke(f,mid,polar(60,theta),1.5,8,k);
    }
    star(f,...p,3,4,k*(.5+.5*abs(cos(.24*n+theta))));
  }
  if(n<84)for(const {x,y,at} of runes)if(n>=at&&n<at+3)star(f,x,y,6,8,1-(n-at)/3);
  if(n>end&&n<83)star(f,X,Y,4,7,.6+.36*pulse);
  recoil(f,n-flare);
  for(const p of sparks){
    const t=n-p.t;
    if(t<0||t>=p.life)continue;
    const x=p.x+p.vx*t,y=p.y+p.vy*t+.5*p.g*t*t;
    if(y>ground)continue;
    const k=1-t/p.life;
    stroke(f,[x,y],[x-p.vx*.75,y-(p.vy+p.g*t)*.75],p.wide?2:1,round(5+5*k),sqrt(k),false);
    if(p.wide)glow(f,x,y,6,lilac,.46*k);
  }
  return f;
}
