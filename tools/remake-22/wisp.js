// A second drawing of critters/wisp, twice as fine, from its own code: nothing is scaled up from the old frames.
// Kept from the original: the figure of eight over the floor in 96 frames, the round head with its little face, three
// tongues for a tail, the one blink, puffs and sparks shed along the path, the cold colours, and a loop that other
// seeds enter elsewhere.
// New: head and tail are one flame. Every part of the tail stands where the head was a moment ago and has risen since,
// so that it streams behind in the crossing, and at the ends of the eight, when the head has already turned, it still
// swings on and whips round. The side tongues are later than the middle one. Above the pale face burns a blue-green
// heart, a kernel that flickers and melts into the tail. The face is turned on the ball and looks into the bend before the body goes there.
import {clamp,dice,grain,keep,mix,smooth} from '../remake-1/relief-forge.js';
import {dot,over,ramp} from '../remake-2/quiet-ink.js';

const W=256,H=208,OX=128,OY=192,T=96,R=15,FLOW=256*5/T,{sin,cos,floor,ceil,round,min,max,abs,sqrt,hypot,PI}=Math,TAU=PI*2;
const COLD=ramp('#0a1f2e #0f3d52 #125a68 #14707e #1a8c93 #1fa8a8 #36c4b8 #4fe0c8 #7ceedc #a8fff0 #d8fff8 #ffffff'),HEART=ramp('#0c5a78 #0f7f96 #14a0a8 #24c0b8 #4adcd0 #84f0e4');
const wrap=(t,n=T)=>((t%n)+n)%n,pick=(set,v)=>set[clamp(floor(v),0,set.length-1)];
// Its path, y up from the floor, and its speed in cells a frame.
const place=t=>{const a=t/T*TAU;return [68*sin(a),72+20*sin(2*a)];},speed=t=>{const a=t/T*TAU;return [68*TAU/T*cos(a),40*TAU/T*cos(2*a)];};

const plan=keep(seed=>{
  const roll=dice(seed,2201);
  const puffs=Array.from({length:30},()=>({born:roll()*T,life:roll.in(9,18),x:roll.in(-6,6),y:roll.in(0,8),vx:roll.in(-.5,.5),vy:roll.in(.4,1),r:roll.in(2,4.2),u:roll()*250}));
  const sparks=Array.from({length:26},()=>({born:roll()*T,life:roll.in(24,48),x:roll.in(-10,10),y:roll.in(8,24),vx:roll.in(-1.3,1.3),vy:roll.in(1.3,3),p:roll()*TAU,big:roll()<.3}));
  return {shift:(((seed-1)*.618%1)+1)%1*T,puffs,sparks,u:roll()*200,v:roll()*200,p:roll()*TAU};
});

// The three tongues: where they stand on the head, how long, how wide, how many frames later each cell of length is.
const TONGUES=[{x:0,long:47,wide:11.5,late:.145,wave:2.6,p:0,row:0},{x:-7.5,long:30,wide:6.2,late:.21,wave:2,p:2.1,row:60},{x:7.5,long:32,wide:6,late:.195,wave:2.2,p:4.2,row:120}];
function tail(t,S){
  const [hx,hy]=place(t);
  return TONGUES.map(q=>{
    const list=[];
    for(let s=0;s<=q.long;s++){
      const u=s/q.long,[px,py]=place(t-s*q.late),lick=.72+.56*grain(s*5.2-t*FLOW+S.u,q.row+S.v),sway=q.wave*u**1.2*sin(s*.19-t/T*TAU*7+q.p+S.p);
      list.push([px+q.x*(1-.45*u)+sway,py+3+s*.84,max(.35,q.wide*(1-u)**1.05*mix(1,lick,smooth(0,.35,u))),u]);
    }
    return {list,hx,hy};
  });
}

function flame(f,t,S,kind){
  const [X,Y]=place(t),[vx,vy]=speed(t),v=hypot(vx,vy)||1,long=1+.022*v,dx=vx/v,dy=vy/v,tongues=tail(t,S);
  let x0=X-R-4,x1=X+R+4,y1=Y+R+4;for(const {list} of tongues)for(const [x,y,w] of list){x0=min(x0,x-w-1);x1=max(x1,x+w+1);y1=max(y1,y+w+1);}
  for(let j=floor(OY-y1);j<=ceil(OY-Y+R+4);j++)for(let i=floor(OX+x0);i<=ceil(OX+x1);i++){
    if(i<1||j<1||i>W-2||j>H-2)continue;
    const x=i+.5-OX,y=OY-j-.5,ax=x-X,ay=y-Y,along=ax*dx+ay*dy,side=ax*dy-ay*dx,ang=Math.atan2(ay,ax);
    // The head: a ball of cold fire, drawn out a little along its way, its rim flickering upward.
    const rim=R+1.5*(grain(cos(ang)*26+90+S.u,sin(ang)*26+90-t*FLOW*.6)-.5)*(ay<0?.7:1.5),r=hypot(along/long,side*sqrt(long))/rim;
    let c=-1;
    if(r<1)c=r>.88?5+17*(1-r):r>.68?7+10*(.88-r):9+8*(.68-r);
    let core=-1;
    for(let k=0;k<3;k++){
      const list=tongues[k].list;let best=9,at=0,near=0;
      for(let n=0;n<list.length;n++){const p=list[n],e=((x-p[0])**2+(y-p[1])**2)/(p[2]*p[2]);if(e<best){best=e;at=p[3];near=n;}}
      if(best>=1)continue;
      const q=1-sqrt(best),h=4.6+8.6*q**.8*(1-.5*at*at)-1.9*at*at+(grain(near*5.2-t*FLOW+S.u,x*7+k*40)-.5)*1.6;c=max(c,h);
      // The heart, a blue-green flame inside the flame.
      if(k===0&&near>8&&near<31){const p=list[near],e=(near-8)/23,w=4.3*sin(PI*e**.55)*(.62+.76*grain(near*7-t*FLOW,200+S.v)),d=hypot(x-p[0],y-p[1])/max(.3,w);if(d<1)core=.72*d+.62*e*e;}
    }
    if(c<0)continue;
    const o=j*W+i;kind[o]=1;
    f.color[o]=core>=0?pick(HEART,.4+6.2*core):pick(COLD,c);
  }
  // A dark rim, so that it stands on a pale ground as well.
  for(let j=1;j<H-1;j++)for(let i=1;i<W-1;i++){const o=j*W+i;if(kind[o]!==1&&(kind[o-1]===1||kind[o+1]===1||kind[o-W]===1||kind[o+W]===1))over(f.color,o,COLD[2],.86);}
}

// The face, set by hand on the ball: `yaw` turns it, the eyes go ahead of the body into the bend.
function face(f,t){
  const [X,Y]=place(t),yaw=.42*cos((t+5)/T*TAU),nod=1.5*cos(2*(t+3)/T*TAU),cx=OX+X,cy=OY-Y-nod*.8,blink=t>66&&t<68.5,slow=1-min(1,abs(speed(t)[0])/2.2),put=(x,y,c,a)=>dot(f,x,y,c,a);
  for(const s of [-1,1]){
    const a=yaw+s*.37,x=round(cx+R*.93*sin(a)),y=round(cy+1),slim=cos(a)<.84,look=yaw>0?1:-1;
    if(blink){for(const [i,j] of [[-2,1],[-1,2],[0,2],[1,1]])put(x+i,y+j,COLD[0]);continue;}
    for(let j=-4;j<=3;j++)for(let i=-2;i<(slim?1:2);i++)if((j>-4&&j<3)||(slim?i===-1:i===-1||i===0))put(x+i,y+j,COLD[j>1?1:0]);
    const g=slim?-1:look>0?0:-1;put(x+g,y-3,COLD[11]);put(x+g,y-2,COLD[11]);if(!slim)put(x-1-g,y+1,COLD[5]);
    // A cool blush under each eye.
    const b=round(cx+R*.93*sin(yaw+s*.72));for(let i=-1;i<=1;i++)put(b+i,y+4,COLD[8]);
  }
  const mx=round(cx+R*.9*sin(yaw)),my=round(cy+7);
  if(slow>.35){for(const [i,j] of [[-2,0],[-1,1],[0,1],[1,0]])put(mx+i,my+j,COLD[1]);if(slow>.7){put(mx-1,my,COLD[4]);put(mx,my,COLD[4]);}}
  else for(const [i,c] of [[-2,3],[-1,1],[0,1],[1,3]])put(mx+i,my,COLD[c]);
}

// A puff that has come off the flame: a small tongue that cools from the outside and is eaten away.
function puff(f,x,y,r,k,u){
  for(let j=floor(y-r*1.9);j<=y+r+1;j++)for(let i=floor(x-r-1);i<=x+r+1;i++){
    const a=(i+.5-x)/r,b=(j+.5-y)/r,d=hypot(a,b<0?b*.6:b)+(grain(i*11+u,j*11+u)-.5)*.7;if(d>=.95)continue;
    dot(f,i,j,pick(COLD,(d<.4?9.5:d<.7?7.5:5)-4.5*(1-k)),min(1,k*3));
  }
}
function gleam(f,x,y,rx,ry,[a,b,c],k,air,solid,skip){
  for(let j=max(2,floor(y-ry));j<=min(H-3,y+ry);j++)for(let i=max(2,floor(x-rx));i<=min(W-3,x+rx);i++){
    const d=hypot((i+.5-x)/rx,(j+.5-y)/ry);if(d>=1)continue;const o=j*W+i;if(skip&&skip[o])continue;
    const q=(1-d*d)**2*k*mix(air,solid,(f.color[o]>>>24)/255)*min(1,min(i,W-1-i,j,H-1-j)/14),l=f.light[o];f.light[o]=min(255,(l&255)+round(a*q))|min(255,(l>>>8&255)+round(b*q))<<8|min(255,(l>>>16&255)+round(c*q))<<16;
  }
}

export function render(n,seed=1){
  const S=plan(seed),f={w:W,h:H,color:new Uint32Array(W*H),light:new Uint32Array(W*H)},t=wrap(floor(n)+S.shift),[X,Y]=place(t),kind=new Uint8Array(W*H),near=clamp(1-(Y-48)/60);
  // The floor, lit cold beneath it, more so as it dips, and its small shadow.
  for(let j=-8;j<=9;j++)for(let i=-54;i<=54;i++){const d=hypot(i/52,(j+.5)/8),h=grain((X+i)*4+S.u,j*17+S.v);if(d<1&&h>d*1.5-.5)dot(f,OX+X+i,OY+j,COLD[d<.4?5:d<.7?4:3],(.2-.13*d)*(.6+.7*near));}
  for(let j=-3;j<=3;j++)for(let i=-16;i<=16;i++){const d=hypot((i+.5)/15,(j+.5)/2.7);if(d<1)dot(f,OX+X+i,OY+j,COLD[0],(d<.6?.52:.3)*(.7+.4*near));}
  // Puffs are light: they stop in the air where they were shed and only rise.
  for(const p of S.puffs){const age=wrap(t-p.born);if(age>=p.life)continue;const k=1-age/p.life,[x,y]=place(t-age),go=(1-Math.exp(-age*.09))/.09;puff(f,OX+x+p.x+p.vx*go,OY-y-p.y-p.vy*go-.03*age*age,p.r*(.6+.4*min(1,age/4))*(.45+.55*k),k,p.u);}
  flame(f,t,S,kind);
  // Sparks wander up on their own ways, slower and slower.
  for(const p of S.sparks){
    const age=wrap(t-p.born);if(age>=p.life)continue;const k=1-age/p.life,[x0,y0]=place(t-age),go=(1-Math.exp(-age*.053))/.053,x=OX+x0+p.x+p.vx*go+6*sin(age*.077+p.p)*min(1,age/30),y=OY-y0-p.y-p.vy*go*.8-age*.12;
    if(y<5||x<5||x>W-6||kind[floor(y)*W+floor(x)])continue;const on=sin(age*.9+p.p)>-.6||k>.7,c=k>.66?10:k>.38?8:6;if(!on)continue;
    dot(f,x,y,COLD[c],min(1,k*4));if(p.big&&k>.3){dot(f,x+1,y,COLD[c-2],min(1,k*4));dot(f,x,y+1,COLD[c-3],min(1,k*4));}if(k>.45)gleam(f,x,y,6,6,[90,220,205],.3*k,.38,.3);
  }
  face(f,t);
  // Light: cold and close. The air takes little of it, so that a pale ground keeps its colour, and the eyes stay dark.
  const dark=new Uint8Array(W*H);for(let j=floor(OY-Y-8);j<OY-Y+13;j++)for(let i=floor(OX+X-15);i<OX+X+15;i++){const o=j*W+i,c=f.color[o];if(kind[o]&&(c>>>8&255)<100)dark[o]=1;}
  const fl=.88+.12*sin(t/T*TAU*11+S.p)*sin(t/T*TAU*4),[bx,by]=place(t-3);
  gleam(f,OX+mix(X,bx,.6),OY-mix(Y,by,.6)-12,88,80,[24,130,130],.34*fl,.5,.12,dark);gleam(f,OX+X,OY-Y-3,36,36,[40,180,186],.3*fl,.42,.2,dark);
  gleam(f,OX+X,OY,58,15,[50,170,155],(.14+.2*near),.35,.8);
  return f;
}
