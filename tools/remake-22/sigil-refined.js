// The seal of sigil.js once more, with two things changed: the flash and the smoke.
// Drawing, runes, hold, ring, falling glass and every moment of time are as they were, number for number.
//
// The flash (frames 78 to 82) used to be white paint and white light on top of the seal, which on a pale ground wiped
// out the crossings of the star. Now it burns behind the seal, as light behind leaded glass: the panes between the
// lines fill with violet that is brightest at the heart, rays shoot out past the rim, and the lines stand in front,
// white-hot between dark leads. In the heart itself the ground is white and the lines are dark against it. Light that
// falls on empty air holds next to no green, so it tints a pale ground instead of bleaching it.
//
// The smoke used to be one crescent stamped many times. Now each strand of mist is a streak of its own that winds up
// round a point of its own, thins out, and is eaten through from its weak places until nothing is left. Slight strands
// leave fast and are gone early; heavy ones hang, while the glass has long fallen past them.
import {clamp,dice,glow,grain,keep,mix,smooth} from '../remake-1/relief-forge.js';
import {dot,over,ramp} from '../remake-2/quiet-ink.js';

const W=336,H=256,X=168,Y=124,ground=224,flare=78,fracture=82.2;
const {sin,cos,atan2,hypot,sqrt,exp,PI,abs,min,max,round,floor,ceil}=Math,turn=PI*2;
const C=ramp('#09061b #180c30 #2a1150 #461a84 #6022ac #7933d6 #9d5cec #b98bff #d9b6ff #f5dbff #fff7ff');
const violet=[120,42,255],lilac=[189,102,255],air=[112,8,255];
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
  // Mist has dice of its own. `hook` is the place on the strand round which it winds, `coil` how far.
  const own=dice(seed,3313),mist=Array.from({length:38},(_,i)=>{
    const slight=i%3===0,a=(i+own())/24*turn,[x,y]=polar(i<24?own.in(40,55):own.in(4,36),a),long=slight?own.in(8,13):own.in(11,20);
    return {x,y,long,wide:long*own.in(.24,.5),way:a+PI/2+own.in(-.7,.7),t:fracture+own.in(.2,slight?4:6),life:slight?own.in(17,27):own.in(31,39),
      rise:slight?own.in(1.5,2.5):own.in(.5,1.2),drift:(x-X)*.009+own.in(-.5,.5),hook:own.in(-.9,.9),coil:(own()<.5?-1:1)*own.in(1.6,4.6),
      bend:own.in(-1.1,1.1),grow:own.in(.5,1.1),u:own()*256,v:own()*256};
  });
  return {parts,points,runes,end,wisps,sparks,mist,twist:own()*256,inner:[...parts].sort((a,b)=>(b.kind==='heart')-(a.kind==='heart'))};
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
// All strands add up in one sheet, which is then painted in a few steps, its upper left side lit.
function haze(f,mist,n){
  if(n<fracture)return;
  const thick=new Float32Array(W*H);let top=H,bottom=0,left=W,right=0;
  for(const p of mist){
    const t=n-p.t,k=t/p.life;
    if(k<=0||k>=1)continue;
    const gone=8*(1-exp(-t/8)),s=1+p.grow*sqrt(k)*1.3,a=p.long*s,b=p.wide*s*(1-.25*k),c=cos(p.way),z=sin(p.way);
    const x=p.x+p.drift*t+2.5*sin(t*.16+p.u),y=p.y-p.rise*(gone+.35*t),reach=a*1.35+3;
    const hx=p.hook*a,wind=p.coil*smooth(-.1,.85,k),near=1/(a*a*.42),torn=smooth(.12,1.1,k),last=smooth(.62,1,k)**1.4,born=smooth(0,.16,k);
    const x0=max(1,floor(x-reach)),x1=min(W-2,ceil(x+reach)),y0=max(1,floor(y-reach)),y1=min(H-2,ceil(y+reach));
    top=min(top,y0);bottom=max(bottom,y1);left=min(left,x0);right=max(right,x1);
    for(let j=y0;j<=y1;j++)for(let i=x0;i<=x1;i++){
      const dx=i+.5-x,dy=j+.5-y;
      if(dx*dx+dy*dy>reach*reach)continue;
      // back along the winding to where this cell was on the straight strand
      const w=(grain(i*.8+p.u,j*.8+n*.5)-.5)*7*(.4+k),P=dx*c+dy*z-hx+w,Q=dy*c-dx*z+w*.6,turned=wind*exp(-(P*P+Q*Q)*near),C1=cos(turned),S1=sin(turned);
      const u=P*C1+Q*S1+hx,q=u/a,v=Q*C1-P*S1-p.bend*b*(q*q-.3),e=1-q*q-v*v/(b*b);
      if(e<=-.35)continue;
      const N=grain(u/s*1.5+p.u,v/s*2.8+p.v),weak=grain(u/s*2.4+p.v,v/s*5+p.u),thread=abs(2*weak-1),fold=grain(u/s*4+p.v,v/s*9+p.v)-.5;
      // folds, then a tear along the length, and at last breaks across it
      const d=e*.55+(N-.5)*1.4+fold*.62-.1-torn*(.1+1.15*thread)-(last?last*(1.4+2*grain(u/s*5+p.u,v/s*3+p.u)):0);
      if(d>0)thick[j*W+i]+=d/(1+d*.7)*born;
    }
  }
  for(let y=top;y<=bottom;y++)for(let x=left;x<=right;x++){
    const o=y*W+x,d=thick[o];
    if(d<.07)continue;
    const lit=d*2-thick[o-1]-thick[o-W],shade=d-thick[o+W+1];
    const tone=lit>.3?6:lit>.13?5:shade>.24?2:d>.62?3:4;
    over(f.color,o,C[tone],d<.17?.3:d<.36?.46:d<.62?.6:.72);
  }
}

// Where the flash is white, and how far its panes reach. It is out at the same frame as before.
const force=t=>1-smooth(0,5,t),white=t=>25*force(t)**1.7,panes=t=>61*(1-smooth(.5,5.2,t));
function blaze(f,t,twist){
  const k=force(t),hot=white(t),far=panes(t);
  for(let y=Y-84;y<=Y+84;y++)for(let x=X-84;x<=X+84;x++){
    const dx=x+.5-X,dy=y+.5-Y,r=hypot(dx,dy),o=y*W+x;
    if(r>84)continue;
    const c=dx/r,s=dy/r,ray=grain(c*34+twist,s*34+40),fine=grain(c*92+twist,s*92+90);
    const spike=max(0,fine-.55)*2.2;
    if(r<hot*(.72+.3*ray+.75*spike)){f.color[o]=C[10];continue;}
    // rays beyond the rim: seven from the points of the star, seven short ones between them, and the long cross
    let v=0;
    const a=atan2(dy,dx)-angle(0),i=round(a/turn*14),off=r*abs(sin(a-i*turn/14)),long=(i&1?11:23)*k*(.8+.4*grain(i*37+twist,9)),h=(i&1?3.4:4.6)*(1-(r-55)/long);
    if(r>55&&off<h)v=off<h*.3?10:off<h*.62?8:6;
    const m=min(abs(dx),abs(dy)),l=max(abs(dx),abs(dy)),q=l/((abs(dx)>abs(dy)?81:78)*k+1);
    if(q<1&&m<1.6*(1-q)+.5)v=max(v,q<.75?10:8);
    if(r<far*(t<1.5?1:.5+.35*ray+.8*spike)&&r<57){
      const face=((dx*.6+dy*.8)/11|0)+((dx*.9-dy*.4)/13|0)&1;
      v=max(v,clamp(round(10.6-6*(r/60)**.72+(fine-.5)*3.4+(face-.5)*.5-t*.35),4,9));
    }
    if(v)f.color[o]=C[v];
  }
  glow(f,X,Y,103,air,k*1.5);
}
// One length of the seal in front of the flash: `lead` is the dark border, drawn for all before any `core`.
function front(f,{a,b,width,kind},level,hot,lead){
  const dx=b[0]-a[0],dy=b[1]-a[1],len=hypot(dx,dy);
  if(len<.05)return;
  const r=width*.5+(lead?1.05:0),pad=ceil(r)+1,ux=dx/len,uy=dy/len;
  for(let j=floor(min(a[1],b[1]))-pad;j<=max(a[1],b[1])+pad;j++)for(let i=floor(min(a[0],b[0]))-pad;i<=max(a[0],b[0])+pad;i++){
    const x=i+.5-a[0],y=j+.5-a[1],q=x*ux+y*uy,d=y*ux-x*uy;
    if(q<-.55||q>len+.55||abs(d)>r)continue;
    const heart=hypot(i+.5-X,j+.5-Y)<hot;
    if(lead){if(!heart)f.color[j*W+i]=C[2];}
    else f.color[j*W+i]=C[heart?(kind==='heart'?7:d<0?1:2):max(0,d<-.32*r?level-2:d>.6*r?level-1:level)];
  }
}
// Light on air loses its green, light on paint most of its strength.
function temper(f,k){
  for(let o=0;o<f.light.length;o++){
    const l=f.light[o];
    if(!l)continue;
    const solid=f.color[o]>>>24>200,r=l&255,g=l>>>8&255,b=l>>>16&255,q=solid?.22:1;
    f.light[o]=mix(r,r*q*.9,k)|mix(g,min(g*q,7),k)<<8|mix(b,b*q*.74,k)<<16;
  }
}
// The ring that runs outward, as before.
function recoil(f,t){
  if(t<1||t>11)return;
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
  const {parts,points,runes,end,wisps,sparks,mist,twist,inner}=layout(seed),t=n-flare,flash=t>=0&&t<5;
  const pulse=.5+.5*sin(n*.36),lit=smooth(2,35,n)*(1-smooth(81,108,n));
  glow(f,X,ground,76,violet,lit*(.21+.1*pulse),.14);
  glow(f,X,Y,98,violet,lit*(.15+.1*pulse));
  haze(f,mist,n);
  if(flash){
    blaze(f,t,twist);
    star(f,X,Y,4,7,.6+.36*pulse);
    spray();
    for(const p of parts)front(f,p,2,white(t),true);
  }
  for(const p of wisps){
    const u=(n-p.start)/p.life;
    if(u<=0||u>=1||n>=flare)continue;
    const r=mix(p.r,54,u*u),a=p.a+u*p.bend;
    stroke(f,polar(r,a),polar(r+u*6,a-.045),1.3,7,sin(PI*u),false);
    dot(f,...polar(r,a),C[9],sin(PI*u));
  }
  let tip;
  for(const p of flash?inner:parts){
    if(n<p.start)continue;
    if(n>=p.drop){falling(f,p,n-p.drop);continue;}
    const sign=p.kind==='sign',u=p.end>n?(n-p.start)/(p.end-p.start):1;
    const b=u===1?p.b:[mix(p.a[0],p.b[0],u),mix(p.a[1],p.b[1],u)];
    const heat=max(1-smooth(0,4,n-p.start),smooth(72,78,n)*(1-smooth(78,82,n)));
    let value=sign?9:p.kind==='inside'?5:p.kind==='star'?7:6;
    if(!sign&&sin(.35*n-p.phase*.22+p.start*.27)>.7)value++;
    value=round(mix(value,10,heat));
    if(flash)front(f,p,value,white(t));else stroke(f,p.a,b,p.width,value);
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
  if(n>end&&n<flare)star(f,X,Y,4,7,.6+.36*pulse);
  recoil(f,t);
  if(flash)temper(f,1-smooth(3,5,t));else spray();
  return f;
  function spray(){for(const p of sparks){
    const t=n-p.t;
    if(t<0||t>=p.life)continue;
    const x=p.x+p.vx*t,y=p.y+p.vy*t+.5*p.g*t*t;
    if(y>ground)continue;
    const k=1-t/p.life;
    stroke(f,[x,y],[x-p.vx*.75,y-(p.vy+p.g*t)*.75],p.wide?2:1,round(5+5*k),sqrt(k),false);
    if(p.wide)glow(f,x,y,6,lilac,.46*k);
  }}
}
