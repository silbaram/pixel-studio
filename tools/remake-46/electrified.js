// A second drawing of lightning/electrified, twice as fine, from its own code: nothing is scaled up from the old frames.
// Kept from the original: current runs through someone (who is not drawn); arcs crawl over the edge of the body, three jolts in
// sixty frames, the first the hardest, light the body up; the feet ground out; sparks spray; the deep violet to icy white of
// it, the cyan of the sparks, the place, the size, the beat.
// New: a jolt has a way and keeps to it. A leader feels its way down first; then the whole channel is lit at once, winding
// behind the back and across the legs to one foot, and runs out over the floor. It dies, and the same channel strikes again,
// thinner, and once more, before it breaks into beads. The face is never crossed. Light sparks shoot, are stopped by the air
// and drift; heavy drops are thrown, fall, bounce and cool.
// `halves` gives what is behind the body and what is in front of it apart; `render` puts the one over the other.
import {clamp,dice,grain,keep,smooth} from '../remake-1/relief-forge.js';
import {over,ramp} from '../remake-2/quiet-ink.js';

const W=216,H=184,LOOP=60,CX=108,FEET=152,TALL=76,{sin,cos,floor,ceil,round,min,max,abs,hypot,sqrt,exp,PI}=Math,TAU=PI*2;
const VOLT=ramp('#120a33 #2a1b78 #4630c0 #5a62f0 #58a6ff #9ed8ff #e4f6ff #ffffff'),volt=v=>VOLT[clamp(round(v),0,7)];
const SPARK=ramp('#ffffff #c8f8ff #7ff3ff #1ab8e6'),spark=v=>SPARK[clamp(round(v),0,3)];
// the light it gives, taken from its own ink; little red in it, so it does not bleach a pale ground
const LAMP=[(VOLT[4]&255)*.170,(VOLT[4]>>>8&255)*.229,(VOLT[4]>>>16&255)*.329];
const wrap=(v,m)=>((v%m)+m)%m;
// the outline of the one who stands in it: first and last cell of every second row, from the head down
const BODY='lnkojpjpjqjqjphrgsgtgtgsfrfrfreqeqeqfrfrfsgshththtisititjtititisisisishuhviu',L=j=>2*(BODY.charCodeAt(j*2)-97)-24,E=j=>2*(BODY.charCodeAt(j*2+1)-97)-23;
const within=(x,y)=>{const j=y>>1;return y>=0&&j<38&&x>=L(j)&&x<=E(j);};

// the three jolts: when, how hard, and the way from the air to a foot; the last number says whether it comes there in front of
// the body or behind it, and it changes sides only at the edge
const JOLTS=[
  {at:3,k:1,way:[[33,-94,0],[17,-60,0],[-4,-50,0],[-22,-40,0],[2,-29,1],[14,-17,1],[-9,-3,1]]},
  {at:22,k:.7,way:[[-40,-70,0],[-20,-50,0],[4,-42,0],[21,-33,0],[-5,-19,1],[13,-3,1]]},
  {at:41,k:.9,way:[[-14,-104,0],[8,-80,0],[25,-51,0],[-1,-40,1],[-19,-29,1],[20,-15,0],[-10,-3,1]]},
];
// how bright the channel is, frame by frame: struck, gone, struck again, gone, and once more
const FIRE=[1,.86,.4,.16,.78,.44,.2,.1,.5,.26,.17,.13,.1,.07,.04];
const fire=a=>a<0?0:FIRE[a]??0;

const plan=keep(seed=>{
  const q=dice(seed,101);
  // a jagged line between two points: halved again and again, each time thrown aside by less
  const jag=(x0,y0,x1,y1,part)=>{let p=[[x0,y0],[x1,y1]],off=hypot(x1-x0,y1-y0)*part;while(hypot(p[1][0]-p[0][0],p[1][1]-p[0][1])>5){const o=[p[0]];for(let i=1;i<p.length;i++){const [ax,ay]=p[i-1],[bx,by]=p[i],l=hypot(bx-ax,by-ay)||1,v=q.in(-off,off);o.push([(ax+bx)/2-(by-ay)/l*v,(ay+by)/2+(bx-ax)/l*v],p[i]);}p=o;off*=.54;}return p;};
  return {
    u:q()*256,
    jolts:JOLTS.map(({at,k,way})=>{
      const trunk=[];for(let i=1;i<way.length;i++){const [ax,ay]=way[i-1],[bx,by,z]=way[i];jag(ax,ay,bx,by,.27).forEach(([x,y],j)=>{if(j||i===1)trunk.push([CX+x,FEET+y,z]);});}
      // side branches that reach out into the air, and runners over the floor from the foot it leaves by
      const forks=Array.from({length:round(3+3*k)},(_,i)=>{const [x,y,z]=trunk[floor((i+q.in(.1,.8))/(3+3*k)*trunk.length*.8)],s=x<CX?-1:1,a=q.in(-1,.5),l=q.in(13,28)*(.6+.4*k);return {z,first:i%3!==1,p:jag(x,y,x+s*cos(a)*l,max(8,y+sin(a)*l),.26)};});
      const [fx]=trunk[trunk.length-1],floors=Array.from({length:round(3+3*k)},(_,i)=>{const a=(i+q.in(.15,.85))/round(3+3*k)*TAU,l=q.in(17,38)*(.55+.45*k);return {a,p:jag(fx,FEET-2,fx+cos(a)*l*1.25,FEET+2+sin(a)*l*.42,.16)};});
      const from=i=>i%3?trunk[floor(q()*trunk.length)]:trunk[trunk.length-1];
      return {at,k,trunk,forks,floors,fx,
        light:Array.from({length:round(22*k)},(_,i)=>{const [x,y]=from(i),a=(x<CX?PI:0)+q.in(-1.25,1.25);return {x,y,late:i%4===3?4:0,vx:cos(a)*q.in(4,9),vy:sin(a)*q.in(3,7)-1.6,rise:q.in(.1,.5),life:q.in(8,16)};}),
        drops:Array.from({length:round(11*k)},(_,i)=>{const [x,y]=from(i),s=q()<.5?-1:1;return {x,y,late:i%3===2?4:0,vx:s*q.in(.7,2.1),vy:q.in(1.8,4.4),life:q.in(24,38),big:i%3!==1};})};
    }),
    // small arcs that creep along the edge between the jolts
    creep:Array.from({length:13},(_,i)=>({t0:(i+q.in(0,.7))/13*LOOP,life:floor(q.in(4,8)),side:i&1?1:-1,y:q.in(8,60),go:q.in(1.2,3)*(q()<.4?-1:1),long:q.in(11,21),out:q.in(3,8),w:q()*256,z:i%3===0?0:1,k:q.in(.4,.62)})),
  };
});

const heat=[0,1].map(()=>new Float32Array(W*H));
export function halves(n,seed=5){
  const t=wrap(floor(n),LOOP),P=plan(seed);
  const make=()=>({w:W,h:H,color:new Uint32Array(W*H),light:new Uint32Array(W*H)}),back=make(),front=make(),glow=new Float32Array(W*H),two=[back,front];
  const put=(f,x,y,c,a=1)=>{x=floor(x);y=floor(y);if(x>1&&y>1&&x<W-2&&y<H-2&&a>.03)over(f.color,y*W+x,c,min(1,a));};
  const shine=(x,y,r,power,wide=1)=>{
    for(let j=max(1,floor(y-r));j<=min(H-2,ceil(y+r));j++)for(let i=max(1,floor(x-r*wide));i<=min(W-2,ceil(x+r*wide));i++){const q=((i+.5-x)/wide)**2+(j+.5-y)**2;if(q<r*r){const k=1-sqrt(q)/r,o=j*W+i;glow[o]=max(glow[o],k*k*power);}}
  };
  heat[0].fill(0);heat[1].fill(0);
  // sparks pass behind the head, never over the face, and are gone before the rim of the picture
  const spit=(x,y,c,a=1)=>put(floor(y)<FEET-TALL+18&&within(floor(x)-CX,floor(y)-FEET+TALL)?back:front,x,y,c,a*smooth(2,16,min(x,W-1-x,y)));
  // a stroke of the channel: how hot each cell near it is; `e` from 0 to 1 sets the core and how fast it cools outwards
  const stroke=(z,ax,ay,bx,by,e)=>{
    const core=2.4+5*e,fall=2.3-1.05*e,r=core/fall,dx=bx-ax,dy=by-ay,q=dx*dx+dy*dy||1,B=heat[z];
    for(let j=max(2,floor(min(ay,by)-r));j<=min(H-3,ceil(max(ay,by)+r));j++)for(let i=max(2,floor(min(ax,bx)-r));i<=min(W-3,ceil(max(ax,bx)+r));i++){
      const x=i+.5-ax,y=j+.5-ay,k=clamp((x*dx+y*dy)/q),v=core-fall*hypot(x-dx*k,y-dy*k),o=j*W+i;if(v>B[o])B[o]=v;
    }
  };
  const flick=(i,s)=>grain(i*7.3+t*37,P.u+s*31)-.5;
  let jolt=0;

  for(const s of P.jolts){
    const a=wrap(t-s.at+8,LOOP)-8,e=fire(a)*s.k**.5,N=s.trunk.length;if(a>40)continue;
    jolt=max(jolt,e);
    // the leader comes down in steps, thin and blue, before anything is lit
    if(a>=-4&&a<0){const upto=N*(a+5)/5;for(let i=1;i<upto;i++){const [ax,ay]=s.trunk[i-1],[bx,by,z]=s.trunk[i],v=i/upto;if(v<.35&&i&1)continue;stroke(z,ax,ay,bx,by,.02+.3*v**3);}const [x,y]=s.trunk[max(0,min(N-1,floor(upto)))];shine(x,y,14,.5);}
    if(e>.02){
      // the heated channel is carried up a little between one stroke and the next, but it stays the same channel
      const lift=a*.16,beads=a>5&&a!==8&&a!==9;
      for(let i=1;i<N;i++){
        const [ax,ay]=s.trunk[i-1],[bx,by,z]=s.trunk[i],g=lift*(1-i/N),g0=lift*(1-(i-1)/N);if(beads&&flick(i,a)>.04)continue;
        stroke(z,ax+flick(i-1,1)*.9,ay-g0,bx+flick(i,1)*.9,by-g,e*(.82+.18*(1-abs(i/N-.5))));if(i%2===0&&e>.12)shine(bx,by,12+16*e,.7*e);
      }
      for(const {z,first,p} of s.forks){const v=e*(a<2?.55:a===4||a===5?(first?.42:0):0);if(v>.05)for(let i=1;i<p.length;i++)stroke(z,...p[i-1],...p[i],v*(1-.72*i/p.length));}
      for(const {a:g,p} of s.floors){const v=e*(a<3?.72:a<10?.5:.3),m=p.length*(a<2?1:a<6?.8:.55);for(let i=1;i<m;i++)stroke(sin(g)<-.15?0:1,...p[i-1],...p[i],v*(1-.7*i/p.length));}
      shine(s.fx,FEET+1,16+26*e,.9*e,1.7);
    }
    // the light sparks: fast, stopped by the air at once, then they only drift
    for(const d of s.light){
      const b=a-d.late;if(b<0||b>=d.life)continue;const f=(1-exp(-b*.3))/.3,u=b/d.life,x=d.x+d.vx*f,y=d.y+d.vy*f-d.rise*b,v=exp(-b*.3),m=1.6+5*v;if(u>.7&&(floor(b)+floor(d.x))&1)continue;
      for(let i=0;i<m;i++)spit(x-d.vx*v*i/m*.8,y-d.vy*v*i/m*.8,spark(3*u+i*.7),1-.2*i);if(b<6)shine(x,y,7,.4*(1-u));
    }
    // the heavy drops: thrown, they fall, bounce once or twice and cool
    for(const d of s.drops){
      const b=a-d.late;if(b<0||b>=d.life)continue;
      const at=b=>{let x=d.x+d.vx*b,y=d.y,v=-d.vy,G=.3,left=b,go=d.vx;const floorY=FEET+1+d.vx*1.2;x=d.x;for(let k=0;k<4;k++){const T=(-v+sqrt(max(0,v*v+2*G*(floorY-y))))/G;if(left<=T||k===3){if(k<3||v<-.2)return [x+go*left,min(floorY,y+v*left+.5*G*left*left),v+G*left];return [x,floorY,0];}x+=go*T;left-=T;v=-(v+G*T)*.36;y=floorY;go*=.62;}return [x,y,0];};
      const [x,y,v]=at(b),u=b/d.life,c=2.7*u**.8;if(u>.82&&floor(b)&1)continue;
      for(let i=9;i>=1;i--){const [px,py]=at(max(0,b-i*.28)),v=i/9;spit(px,py,spark(c+.5+2.2*v),.9-.65*v);if(d.big&&i<5)spit(px,py+1,spark(c+1.4+1.6*v),.7-.5*v);}
      if(d.big)for(const [i,j,h] of [[0,-1,.5],[1,-1,1],[-1,0,.6],[0,0,-1],[1,0,0],[2,0,2],[0,1,1],[1,1,2.4]])spit(x+i,y+j,spark(c+h));else{spit(x,y,spark(c-1));spit(x+1,y,spark(c+1));}
      shine(x,y,9,.55*(1-u));
    }
  }

  // ---- between them small arcs creep along the edge
  for(const s of P.creep){
    const a=wrap(t-floor(s.t0),LOOP);if(a>=s.life)continue;const y=s.y+s.go*a,k=s.k*(jolt>.3?.5:1)*(a===s.life-1?.5:1),m=ceil(s.long/3);let was;
    for(let i=0;i<=m;i++){
      const v=i/m,Y=clamp(y+s.long*(v-.5),2,TALL-3),edge=s.side>0?E(Y>>1)+1:L(Y>>1)-1,x=CX+edge+s.side*sin(PI*v)*s.out*(.7+.3*a/s.life)+(grain(i*23+(t>>1)*61,s.w)-.5)*4.4,now=[x,FEET-TALL+Y+(grain(i*29+(t>>1)*43,s.w+90)-.5)*3];
      if(was)stroke(s.z,...was,...now,k);was=now;
    }
    shine(CX+(s.side>0?1:-1)*20,FEET-TALL+y,13,.42*k);
  }

  // ---- the body in it: a broken cold line round it always, and when it is struck a film, thinner on the face, and a hot edge
  // on the side where the channel runs
  for(let y=-2;y<=TALL;y++)for(let x=-26;x<=26;x++){
    const X=CX+x,Y=FEET-TALL+y;
    if(within(x,y)){
      if(jolt<.05)continue;const rim=!within(x-2,y)||!within(x+2,y)||!within(x,y-2),o=Y*W+X,near=max(heat[0][o],heat[1][o]);
      const k=jolt*(y<16?.45:1);put(front,X,Y,rim?volt(3.6+3*jolt):volt(3.4+1.8*jolt),(rim?.95:.34)*k*(rim&&near<.1?.7:1));
    }else if(Y<FEET+1){
      const by=within(x-1,y)||within(x+1,y)||within(x,y+1)||within(x,y-1),far=!by&&(within(x-2,y)||within(x+2,y)||within(x,y+2));if(!by&&!far)continue;
      const g=grain(x*5+(t>>1)*19,y*5+(t>>1)*7+P.u);if(by){if(g>.24-.2*jolt)put(back,X,Y,volt(1+1.4*(g>.6)+3.4*jolt),.95);}else if(jolt>.3||g>.72)put(back,X,Y,volt(.8+2.4*jolt),.4+.5*jolt);
    }
  }

  // ---- the channel is inked once, from how hot each cell is
  for(const z of [0,1])for(let o=0;o<W*H;o++){const v=heat[z][o];if(v>.35)over(two[z].color,o,volt(v),v>3?1:v>1.8?.8:.45);}

  shine(CX,FEET-36,56,.2+.75*jolt);shine(CX,FEET-2,42,.24+.4*jolt,1.4);
  for(let j=1;j<H-1;j++)for(let i=1;i<W-1;i++){
    const o=j*W+i,v=glow[o]&&min(1,glow[o])*smooth(0,12,min(i,W-1-i,j,H-1-j));if(v>.012)front.light[o]=round(LAMP[0]*v)|round(LAMP[1]*v)<<8|round(LAMP[2]*v)<<16;
  }
  return {back,front};
}
export function render(n,seed=5){
  const {back,front}=halves(n,seed),color=back.color;
  for(let o=0;o<W*H;o++){const c=front.color[o];if(c)over(color,o,(c|0xff000000)>>>0,(c>>>24)/255);}
  return {w:W,h:H,color,light:front.light};
}
