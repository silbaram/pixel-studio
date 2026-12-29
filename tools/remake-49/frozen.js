// A second drawing of status/frozen, twice as fine, from its own code: nothing is scaled up from the old frames.
// Kept from the original: someone (who is not drawn) chilled to the bone; frost ferns that creep in from the outline, a shiver
// every thirty frames that cracks them off, icicles that drip, breath that steams after the shiver, snow on head and
// shoulders, a glint on the helmet, a crust of frost under the feet; the ice blues, the places, the sizes; sixty frames.
// New: every cold thing has its own weight. The ferns are real ones, stem, frond and barb, and the second set is not the
// first; the shiver breaks them into the pieces they were made of, which tumble and shatter. A drop swells for long, falls
// ever faster and freezes where it lands; one icicle in a beat snaps and goes down like a dart. Powder thrown off the
// shoulders is stopped by the air at once, breath rolls out and hangs, snow only sways.
// The shiver itself is drawn as an outline of cold that jumps from side to side, since the body stands still.
// `halves` gives what is behind the body and what is in front of it apart; `render` puts the one over the other.
import {clamp,dice,grain,keep,mix,smooth} from '../remake-1/relief-forge.js';
import {over,ramp} from '../remake-2/quiet-ink.js';

const W=144,H=128,LOOP=60,BEAT=30,CX=72,FEET=108,TALL=76,TOP=32,{sin,cos,floor,ceil,round,min,max,abs,hypot,sqrt,exp,atan2,PI}=Math,TAU=PI*2;
const ICE=ramp('#151a3d #212f6b #2c58aa #3a8bd8 #62c8f4 #a6ecff #dcfbff #ffffff'),ice=v=>ICE[clamp(round(v),0,7)];
// the light it gives, taken from its own ink; little red in it, so it does not bleach a pale ground
const LAMP=[(ICE[4]&255)*.15,(ICE[4]>>>8&255)*.24,(ICE[4]>>>16&255)*.25];
const wrap=(v,m)=>((v%m)+m)%m;
// the outline of the one who freezes: first and last cell of every second row, from the head down
const BODY='lnkojpjpjqjqjphrgsgtgtgsfrfrfreqeqeqfrfrfsgshththtisititjtititisisisishuhviu',L=j=>2*(BODY.charCodeAt(j*2)-97)-24,E=j=>2*(BODY.charCodeAt(j*2+1)-97)-23;
const within=(x,y)=>{const j=y>>1;return y>=0&&j<38&&x>=L(j)&&x<=E(j);};
// how deep every cell of the body lies under its outline
const DEEP=(()=>{const out=new Float32Array(48*TALL);for(let y=0;y<TALL;y++)for(let x=-24;x<24;x++){if(!within(x,y))continue;let d=9;for(let j=-8;j<=8;j++)for(let i=-8;i<=8;i++)if(!within(x+i,y+j)&&y+j<TALL)d=min(d,hypot(i,j));out[y*48+x+24]=d;}return out;})();
const FACE=(x,y)=>y>3&&y<15&&x>-2;
// where it hangs: [from the middle, from the top of the head, length, the beat in which it snaps]
const HANGS=[[-15,37,8,-1],[-12.5,43,14,0],[-9.5,48,9,-1],[14,23,13,1],[11,25,7,-1]];
const DRIPS=[[0,3],[2,13],[4,20],[1,27],[0,35],[3,8],[2,44],[4,51]];
// where snow can lie: [from, to, thickest]
const LEDGES=[[-4,6,4.4],[-13,-7,3.6],[9,14,3]];
const ground=x=>FEET+1+wrap(x,3)*.8;

const plan=keep(seed=>{
  const q=dice(seed,149);
  // a fern: its stem bends one way, its fronds stand off it in turns and carry barbs; every cell knows when it grows
  const fern=(x,y,a,taken,own)=>{
    const cells=[],seen=new Map(),m=round(q.in(19,26)),curl=q.in(.012,.04)*(q()<.5?-1:1),free=(i,j)=>{for(let v=-1;v<=1;v++)for(let u=-1;u<=1;u++){const o=taken.get((j+v)*64+i+u);if(o!==undefined&&o!==own)return false;}return true;};
    const put=(X,Y,u,part,side)=>{const i=floor(X),j=floor(Y);if(!within(i,j)||j<17||FACE(i,j)||!free(i,j))return false;const o=j*64+i,c=seen.get(o);if(c){if(u<c.u)c.u=u;return true;}const n={x:i,y:j,u,part,side};seen.set(o,n);cells.push(n);return true;};
    for(let s=0;s<m;s++){
      if(!put(x,y,s/m,0,0)&&s>2)break;
      if(s%4===2)for(const side of [-1,1]){
        const long=(1-s/m)*9.5+1.5;let b=a+side*1.08,X=x,Y=y;
        for(let k=1;k<=long;k++){b-=side*.07;X+=cos(b);Y+=sin(b);if(!put(X,Y,(s+k*.9)/m,k<long*.55?1:2,side))break;}
      }
      a+=curl;x+=cos(a);y+=sin(a);
    }
    // what breaks off together: a stretch of the stem with the fronds of one side
    const parts=new Map();for(const c of cells){if(c.u<.12)continue;const key=min(3,floor(c.u*3.6))*3+c.side,p=parts.get(key)??{cells:[],x:0,y:0};p.cells.push(c);p.x+=c.x;p.y+=c.y;parts.set(key,p);}
    return {cells,parts:[...parts.values()].map(p=>({cells:p.cells,x:p.x/p.cells.length,y:p.y/p.cells.length,vx:q.in(.35,1.7)*(p.x>0?1:-1)+q.in(-.3,.3),vy:-q.in(.3,1.9),spin:q.in(-.16,.16),late:q.in(0,2.2),big:max(...p.cells.map(c=>hypot(c.x-p.x/p.cells.length,c.y-p.y/p.cells.length)))}))};
  };
  const grove=k=>{const taken=new Map();return [22,33,47,60,72].map((h,i)=>{
    // of several ways to grow the fullest and steepest is taken
    let best,full=-1;for(let n=0;n<14;n++){
      const y=h+q.in(-4,3),side=(i+k)&1?1:-1,j=clamp(floor(y/2),0,37),rise=q.in(.35,1),f=fern(side>0?E(j):L(j),y,side>0?PI+rise:-rise,taken,i),stem=f.cells.filter(c=>!c.part),score=f.cells.length*(abs(stem[0].y-stem.at(-1).y)>stem.length*.42?1:.35);if(score>full){full=score;best=f;}
    }
    for(const c of best.cells)taken.set(c.y*64+c.x,i);return best;});};
  return {
    u:q()*256,
    ferns:[0,1].map(grove),
    shards:Array.from({length:14},(_,i)=>{const y=q.in(16,66),side=i&1?1:-1,j=floor(y/2);return {beat:i%4>1?1:0,x:side>0?E(j):L(j),y,vx:side*q.in(.8,2.4),vy:-q.in(.8,2.6),r:q.in(2.1,3.7),thin:q.in(.38,.6),a:q()*TAU,spin:q.in(-.4,.4),late:q.in(0,1.5)};}),
    powder:Array.from({length:30},(_,i)=>{const side=i&1?1:-1,head=i%3===0;return {beat:i%4>1?1:0,x:head?1+side*q.in(1,5):side*q.in(7,13),y:head?0:15,vx:side*q.in(1.2,4.2),vy:-q.in(1.1,3.6),fall:q.in(.45,.95),big:q()<.4,ph:q()*TAU,life:q.in(20,36)};}),
    puffs:Array.from({length:11},(_,i)=>({at:10+i*.8,v:q.in(2.5,3.9)*(1-i*.07),rise:q.in(.05,.3),spread:q.in(-1,1),r:q.in(4.6,7)*(1-i*.045),life:q.in(19,26),roll:q.in(.04,.09)*(q()<.5?-1:1),u:q()*256,w:q()*256})),
    flakes:Array.from({length:24},(_,i)=>({t0:(i+q())/24*LOOP,x:q.in(-46,46),y:q.in(5,22),v:q.in(.66,1.1),sway:q.in(2,4.5),turns:1+(i&1),ph:q()*TAU,near:i%3===0,life:q.in(72,118)})),
    spokes:Array.from({length:15},()=>[q.in(-.28,.28),q.in(.72,1.08),q()]),
  };
});
const rise=new Float32Array(W*H);

export function halves(n,seed=4){
  const t=wrap(floor(n),LOOP),P=plan(seed),turn=t/LOOP*TAU,beat=floor(t/BEAT),a=t%BEAT,shock=exp(-a*.22),jolt=a<7?(a&1?-1:1):0;
  const make=()=>({w:W,h:H,color:new Uint32Array(W*H),light:new Uint32Array(W*H)}),back=make(),front=make(),glow=new Float32Array(W*H);
  const put=(f,x,y,c,k=1)=>{x=floor(x);y=floor(y);const e=min(x,W-1-x,y,H-1-y);if(e<3)return;k=min(1,k)*(e<13?smooth(2,13,e):1);if(k>.03)over(f.color,y*W+x,c,k);};
  const shine=(x,y,r,power,wide=1)=>{
    for(let j=max(1,floor(y-r));j<=min(H-2,ceil(y+r));j++)for(let i=max(1,floor(x-r*wide));i<=min(W-2,ceil(x+r*wide));i++){const q=((i+.5-x)/wide)**2+(j+.5-y)**2;if(q<r*r){const k=1-sqrt(q)/r,o=j*W+i;glow[o]=max(glow[o],k*k*power);}}
  };
  // a splinter of ice: a long kite with one bright face and one dark
  const shard=(f,x,y,r,thin,g,k=1)=>{
    const c=cos(g),s=sin(g),R=ceil(r)+1;
    for(let j=-R;j<=R;j++)for(let i=-R;i<=R;i++){const X=floor(x)+i+.5-x,Y=floor(y)+j+.5-y,u=(X*c+Y*s)/r,v=(Y*c-X*s)/(r*thin),d=abs(u)*(u>0?1:1.5)+abs(v);if(d>1)continue;put(f,floor(x)+i,floor(y)+j,(v*c-u*s*.4<0)?ICE[d<.45?7:6]:ICE[d<.6?4:3],k);}
  };
  // where a thing lands: two or three chips jump
  const chips=(f,x,y,b,way)=>{if(b<0||b>7)return;for(const [i,j] of [[-1.1,1.7],[.9,2],[way*1.9,1.1]])put(f,x+i*b,y-j*b+.26*b*b,ice(6.6-b*.4),1-b/9);};

  // ---- the crust on the floor: a disc of rime that shoots out feathers, wider and narrower once in the loop
  {
    const reach=29+6*sin(turn),cx=CX+3,cy=FEET+1.2;
    for(let y=FEET-9;y<FEET+12;y++)for(let x=floor(cx-reach*1.15);x<=cx+reach*1.15;x++){
      const dx=x+.5-cx,dy=(y+.5-cy)/.24,d=hypot(dx,dy),g=(atan2(dy,dx)/TAU+.5)*15,k=floor(g),[off,long,z]=P.spokes[k%15],len=reach*long,far=abs(g-k-.5-off)/15*TAU*d*(.35+.65*abs(dx)/(d+.01));
      const barb=(len-d)*.3*(1-wrap(d/6.5+z,1)*.8),core=reach*.52*(1+.24*(grain(x*7+P.u,y*21)-.5)),sheet=d<core,feather=d<len&&far<barb&&barb>.8;if(!sheet&&!feather)continue;
      const lit=grain(x*17+P.u,y*41),wink=sin(turn*2+lit*40)>.93&&lit>.4;
      put(back,x,y,wink?ICE[7]:feather&&far<.8?ICE[7]:sheet?ice(5.2+(lit-.5)*3-dy/reach*1.7):ICE[far>barb-1?4:5],sheet?.92:clamp((len-d)/5+.35,0,1)*.95);
    }
  }

  // ---- the shiver: the cold outline of the body jumps from one side to the other, wide at first
  if(jolt){
    const far=5.4*(1-a/8.5);
    for(let y=0;y<TALL;y++){
      const j=y>>1,l=L(j),e=E(j);
      for(let i=1;i<=round(far);i++){put(back,CX+(jolt>0?e+i:l-i),TOP+y,i===round(far)?ICE[6]:ICE[4],i===round(far)?.95:.42);}
      if(far>2.6&&y&2)put(back,CX+(jolt>0?l-round(far*.7):e+round(far*.7)),TOP+y,ICE[4],.7);
    }
  }

  // ---- the chill on the body: a thin blue film, a rim of rime that thickens until the next shiver; the face stays free
  const cover=smooth(3,28,a),dx=CX+(jolt>0?1:jolt<0?-1:0);
  for(let y=0;y<TALL;y++)for(let x=L(y>>1);x<=E(y>>1);x++){
    const deep=DEEP[y*48+x+24],face=FACE(x,y),lit=!within(x-1,y)||!within(x,y-1),dim=!within(x+1,y);
    put(front,CX+x,TOP+y,ICE[lit||y<14?4:3],face?.08:.24+.08*shock);
    if(face)continue;
    const g=grain(x*9+P.u+beat*70,y*9),r=g-.36-deep*.115+.24*cover+(y>58?.012*(y-58):0);
    if(r>0)put(front,CX+x,TOP+y,ICE[r>.2?6:5],r>.2?.55:.32);
    if(lit)put(front,CX+x,TOP+y,ICE[6],.78);else if(dim)put(front,CX+x,TOP+y,ICE[4],.6);
  }

  // ---- the ferns: this beat's grow; what the shiver has left of the last ones melts
  const grown=1.12*smooth(4,29,a);
  for(const f of P.ferns[beat])for(const c of f.cells)if(c.u<grown){
    const tip=c.u>grown-.13&&a<29;put(front,dx+c.x+1,TOP+c.y+1,ICE[2],.3);
  }
  for(const f of P.ferns[beat])for(const c of f.cells)if(c.u<grown)put(front,dx+c.x,TOP+c.y,c.u>grown-.1&&a<29||!c.part?ICE[7]:ICE[c.part>1?5:6]);
  const old=P.ferns[1-beat];
  if(a<9)for(const f of old)for(const c of f.cells)if(c.u<.12)put(front,dx+c.x,TOP+c.y,ICE[6],1-a/9);
  // the pieces they broke into
  for(const f of old)for(const p of f.parts){
    const b=max(0,a+.4-p.late);let x=p.x+p.vx*b,y=p.y+p.vy*b+.115*b*b;const floorY=ground(p.x)-TOP;if(b>25)continue;
    if(y>floorY){chips(front,CX+x,TOP+floorY,(y-floorY)/(p.vy+.23*b),p.vx>0?1:-1);continue;}
    const c=cos(p.spin*b),s=sin(p.spin*b),left=1-b/27;
    // worn away from its tips inwards
    for(const e of p.cells){const X=e.x-p.x,Y=e.y-p.y;if(b>4&&hypot(X,Y)>p.big*(1.5-b*.055))continue;put(front,(b?CX:dx)+x+X*c-Y*s+.5,TOP+y+X*s+Y*c+.5,!e.part?ICE[7]:ICE[e.part>1?4:5],min(1,left*1.7));}
  }
  for(const s of P.shards){
    if(s.beat!==beat)continue;const b=a-s.late;if(b<0)continue;const x=CX+s.x+s.vx*b,y=TOP+s.y+s.vy*b+.17*b*b,f=ground(s.x);
    if(y<f)shard(front,x,y,s.r,s.thin,s.a+s.spin*b);else chips(front,x,f,(y-f)/(s.vy+.34*b),s.vx>0?1:-1);
  }

  // ---- snow that lies on head and shoulders: half of it goes with every shiver, the rest is made up again
  for(const [from,to,thick] of LEDGES)for(let x=from-1;x<=to+1;x++){
    let y=0;while(y<30&&!within(clamp(x,from,to),y))y++;
    const v=(x-from+.5)/(to-from+1),h=thick*(.42+.58*smooth(5,28,a))*sqrt(max(0,1-(2*v-1)**2))*(.82+.36*grain(x*23+P.u,beat*50+9))+.35;
    for(let i=0;i<=round(h);i++)put(front,dx+x,TOP+y-i,i===0?ICE[4]:v>.72&&i<h-1?ICE[5]:i>=round(h)-1?ICE[7]:ICE[6]);
  }
  for(const p of P.powder)for(const b of [t-p.beat*BEAT,t-p.beat*BEAT+LOOP]){
    if(b<0||b>=p.life)continue;const e=(1-exp(-.2*b))/.2,x=CX+p.x+p.vx*e+1.6*sin(b*.21+p.ph)*smooth(4,14,b),y=TOP+p.y+p.vy*e+p.fall*(b-e),k=1-smooth(.6,1,b/p.life);if(y>FEET+2)continue;
    put(front,x,y,ICE[7],k);if(p.big&&b<p.life*.7){put(front,x+1,y,ICE[6],k);put(front,x,y+1,ICE[5],k);put(front,x+1,y+1,ICE[4],k*.8);}else put(front,x,y+1,ICE[4],k*.6);
  }

  // ---- icicles: ringed, dark on the far side. A drop swells at the tip, lets go, and is ice again where it lands
  const long=HANGS.map(([,,len,snap],i)=>{const s=snap<0?99:wrap(t-snap*BEAT-3,LOOP);return snap<0?len*(.8+.2*sin(turn+i*2)):len*(.16+.84*smooth(2,46,s));});
  const cone=(x,y,len,from=0)=>{for(let j=floor(from);j<len;j++){const v=j/len,w=max(.5,1.9*(1-v)**.8),bump=wrap(j,4)===2?.45:0;for(let i=floor(-w-bump);i<=w;i++)put(front,x+i,y+j,i<=-w+.4&&w>1?ICE[4]:i>w-1&&w>.8?ICE[3]:v>.7||i<0?ICE[7]:ICE[wrap(j,4)===2?5:6]);}};
  HANGS.forEach(([x,y,len,snap],i)=>{
    const sx=dx+x;cone(sx,TOP+y,long[i]);shine(sx,TOP+y+long[i]*.7,9,.34);
    if(snap<0)return;
    // it cracks at the root, drops point first and bursts
    const b=wrap(t-snap*BEAT-3,LOOP),y1=TOP+y+.5*.62*b*b,f=ground(x),hit=sqrt(2*(f-TOP-y-len)/.62);
    if(b<hit)cone(CX+x,y1,len,1);else{const s=b-hit;if(s<10)for(let k=0;k<7;k++){const vx=(k-3)*.62,vy=1.5+wrap(k*.618,1)*1.5,X=CX+x+vx*s,Y=f-vy*s+.21*s*s;if(Y<f+1)shard(front,X,Y,2.4-k%3*.5,.55,k*1.3+s*.3,1-smooth(6,10,s));}if(s<5)shine(CX+x,f,16,.8*(1-s/5),1.5);}
  });
  for(const [i,at] of DRIPS){
    const [hx,hy]=HANGS[i],b=wrap(t-at,LOOP),x=CX+hx,tip=TOP+hy+long[i],G=11,f=ground(hx),fall=.42;
    if(b<G){const r=.5+1.25*(b/G);for(let j=floor(-r);j<=r+1;j++)for(let k=floor(-r);k<=r;k++)if(hypot(k+.3,j)<=r+.2)put(front,dx+hx+k,tip+j+r*.5,j>0&&k>=0?ICE[4]:ICE[k<0?6:5]);put(front,dx+hx-1,tip,ICE[7]);continue;}
    const s=b-G,y=tip+1+.5*fall*s*s,hit=sqrt(2*(f-tip-1)/fall);
    if(s<hit){const v=min(6,1+fall*s*.7);for(let j=0;j<v+2;j++){put(front,x,y-j,ICE[j<3?7:5],1-j/(v+4));put(front,x+1,y-j,ICE[j<3?4:3],1-j/(v+2.5));if(j<3)put(front,x-1,y-j,ICE[5]);}put(front,x,y+1,ICE[4]);shine(x,y,7,.4);continue;}
    const z=s-hit;if(z<8){for(const [k,m] of [[-1.3,1.5],[-.5,2.1],[.6,1.9],[1.4,1.3]]){const X=x+k*z,Y=f-m*z+.27*z*z;if(Y<f)put(front,X,Y,ICE[z<4?7:5],1-z/10);}}
    if(z<20){const w=mix(1.5,4.4,1-exp(-z*.6)),k=1-smooth(11,20,z);for(let j=-2;j<=1;j++)for(let e=floor(-w);e<=w;e++){const d=hypot(e/w,j/(j<0?2.3:1.3));if(d<1)put(front,x+e,f+j,d>.75?ICE[j<0?5:3]:ICE[j<0&&e<0?7:5],k);}shine(x,f,8,.5*exp(-z*.3),1.4);}
  }

  // ---- the breath: pushed out after the shiver, stopped by the air, it rolls, swells, hangs and wears through
  rise.fill(0);let first=W,last=0;
  for(const s of P.puffs)for(const b of [a-s.at,a-s.at+BEAT]){
    if(b<0||b>=s.life)continue;
    const u=b/s.life,e=(1-exp(-.15*b))/.15,x=CX+11+s.v*e,y=TOP+13.5+s.spread*e*.32-s.rise*b-.006*b*b,r=s.r*(.28+.95*(1-exp(-.11*b))),c=cos(s.roll*b),d=sin(s.roll*b),worn=1.15*smooth(.2,1,u);
    for(let j=max(2,floor(y-r));j<=ceil(y+r);j++)for(let i=max(CX+8,floor(x-r*1.15));i<=min(W-3,ceil(x+r*1.15));i++){
      const p=(i+.5-x)/(r*1.15),q=(j+.5-y)/(r*.85),m=1-p*p-q*q;if(m<=0)continue;
      const g=grain(s.u+(p*c-q*d)*r*4.4,s.w+(p*d+q*c)*r*4.4),h=(sqrt(m)*1.05+(g-.6)*1.3-worn)*min(7,r),o=j*W+i;if(h>rise[o]){rise[o]=h;first=min(first,i);last=max(last,i);}
    }
  }
  for(let j=TOP-14;j<TOP+34;j++)for(let i=first;i<=last;i++){
    const o=j*W+i,h=rise[o];if(h<.45)continue;
    const e=(rise[o+W]-rise[o-W])*.3+(rise[o+1]-rise[o-1])*.12;put(front,i,j,ice(5.3+clamp(e*1.3,-1.5,1.9)),(h<1?.4:h<2.2?.7:.92)*smooth(3,16,W-1-i));
  }

  // ---- snow in the air: the far ones behind, small; the near ones turn as they sway
  for(const s of P.flakes)for(const b of [wrap(t-s.t0,LOOP),wrap(t-s.t0,LOOP)+LOOP]){
    if(b>=s.life)continue;const x=CX+s.x+s.sway*sin(b/LOOP*TAU*s.turns+s.ph),y=s.y+s.v*(s.near?1.12:.8)*b,k=smooth(0,8,b)*(1-smooth(s.life-9,s.life,b))*smooth(1,10,min(x,W-1-x));if(y>FEET+3)continue;
    if(!s.near){put(back,x,y,ICE[6],k*.9);put(back,x+1,y,ICE[4],k*.6);continue;}
    if(within(floor(x)-CX,floor(y)-TOP)&&y<TOP+16)continue;
    const way=floor(b/7+s.ph)&1;put(front,x,y,ICE[7],k);for(const [i,j] of way?[[1,0],[-1,0],[0,1],[0,-1]]:[[1,1],[-1,1],[1,-1],[-1,-1]])put(front,x+i,y+j,ICE[j>0||i>0?4:6],k*.9);
  }

  // ---- the glint on the helmet, and the cold light that leaps up with the shiver
  if(a<9){const s=round(7*(1-a/9)),x=dx-5,y=TOP+7;for(let k=s;k>0;k--)for(const [i,j] of [[k,0],[-k,0],[0,k],[0,-k]])put(front,x+i,y+j,ice(7.2-k*.55),1-k/(s+3));put(front,x,y,ICE[7]);shine(x,y,17,.75*(1-a/9));}
  shine(CX,TOP+34,56,.34+.4*shock);shine(CX+2,FEET+1,38,.3+.12*shock,1.3);
  for(let j=1;j<H-1;j++)for(let i=1;i<W-1;i++){
    const o=j*W+i,v=glow[o]&&min(1,glow[o])*smooth(0,11,min(i,W-1-i,j,H-1-j));if(v>.012)front.light[o]=round(LAMP[0]*v)|round(LAMP[1]*v)<<8|round(LAMP[2]*v)<<16;
  }
  return {back,front};
}
export function render(n,seed=4){
  const {back,front}=halves(n,seed);
  for(let o=0;o<W*H;o++){const v=front.color[o];if(v)over(back.color,o,(v|0xff000000)>>>0,(v>>>24)/255);}
  return {w:W,h:H,color:back.color,light:front.light};
}
