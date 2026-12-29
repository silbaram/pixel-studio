// Implosion, second take. render(n,seed) gives one of 50 frames, 416 by 368 cells, centred on 208,184.
// What falls in is not a disc any more but a whirl of torn violet streams in three depths, with clear air between
// them, winding around a small black pit. Rings of pressure close in and bend the streams they pass. Then one still
// point, and at frame 31 a thin cross and four cushions of pressure throw everything out as two waves.
// Every light shape carries its own dark edge, so that it is read on a pale ground as well as on a dark one.
import {clamp,mix,smooth,dice,grain,keep} from '../remake-1/relief-forge.js';
import {dot,over,ramp} from '../remake-2/quiet-ink.js';

const {PI,cos,sin,sqrt,hypot,abs,min,max,floor,ceil,round,atan2,exp,log}=Math,TAU=PI*2;
const W=416,H=368,X=208,Y=184,CRUSH=24,BREAK=30.6;
const C=ramp('#05040a #0c0718 #160d2b #22143f #321e60 #452a85 #5d3aab #7650d0 #9168ea #ab88f8 #c4a8ff #dccbff #f0e6ff #ffffff');
const ROCK=ramp('#15112a #2c2446 #463a68 #6a5c90 #9886bc #d2c4f4');
const pick=v=>C[v<0?0:v>13?13:floor(v)];
// Where every cell lies as seen from the centre.
const FAR=new Float32Array(W*H),WAY=new Float32Array(W*H);
for(let y=0,i=0;y<H;y++)for(let x=0;x<W;x++,i++){FAR[i]=hypot(x+.5-X,y+.5-Y);WAY[i]=atan2(y+.5-Y,x+.5-X);}
const around=a=>a-TAU*round(a/TAU);

const plan=keep(seed=>{
  const roll=dice(seed,1832),at=roll()*TAU,arms=[];
  // Streams, the near ones first: how wide, how far out they begin, how tightly they wind, how near they are.
  const lay=(count,wide,reach,wind,near,born)=>{for(let i=0;i<count;i++)arms.push({a:at+near[0]*3+TAU*(i+roll.in(-.24,.24))/count,w:roll.in(...wide),reach:roll.in(...reach),wind:roll.in(...wind),z:roll.in(...near),born:roll.in(...born),u:roll()*256,v:roll()*256});};
  lay(4,[2.2,3.8],[1,1.24],[1.45,1.8],[.92,1.05],[-7,3]);
  lay(6,[8.5,12],[1,1.17],[1.2,1.45],[.64,.88],[-11,-3]);
  lay(15,[.8,1.5],[.62,1.26],[1.2,1.7],[.5,.66],[-9,6]);
  lay(5,[14,19],[.92,1.04],[1,1.2],[.2,.42],[-12,-5]);
  const darts=Array.from({length:46},(_,i)=>({born:-1+17.5*(i/46)**.75,life:roll.in(4.2,7),a:roll()*TAU,r:roll.in(80,164),bend:roll.in(.25,.8)}));
  const grit=Array.from({length:54},(_,i)=>{const born=roll.in(-1,12);return {born,big:i%3===0,end:roll.in(born+9,23.4),r:roll.in(84,166),size:i%3===0?roll.in(3,5.4):roll.in(.7,1.5),a:roll()*TAU,spin:roll.in(.6,1.7),flip:roll.in(-.7,.7),long:roll.in(.42,.78)};});
  const sparks=Array.from({length:34},(_,i)=>({a:TAU*(i+roll.in(-.45,.45))/34,drag:roll.in(.06,.16),speed:roll.in(9,21),life:roll.in(6,14.5),star:i%3===0,p:roll()*TAU}));
  const needles=Array.from({length:22},(_,i)=>({a:TAU*(i+roll.in(-.45,.45))/22,far:roll.in(.6,1.1),long:roll.in(.55,1.25)}));
  const plumes=Array.from({length:32},(_,i)=>{const a=TAU*(i+roll.in(-.4,.4))/32,z=i%2?roll.in(.55,1):roll.in(.1,.4),o=abs(around(a*4-PI))/PI;return {a:a+.3,z,w:roll.in(.045,.1)*(1.35-.4*z),far:roll.in(.72,1.14)*(.62+.38*smooth(1,.45,o)),u:roll()*256,v:roll()*256};}).sort((a,b)=>b.z-a.z);
  return {arms,darts,grit,sparks,needles,plumes,p:roll()*TAU,u:roll()*256,v:roll()*256};
});

// Light that stays on what is drawn. Clear air takes hardly any, so a pale ground is not burnt white.
function gleam(f,x,y,reach,[r,g,b],power,air=.16){
  for(let j=max(0,floor(y-reach));j<=min(H-1,y+reach);j++)for(let i=max(0,floor(x-reach));i<=min(W-1,x+reach);i++){
    const d=hypot(i+.5-x,j+.5-y)/reach;if(d>=1)continue;
    const at=j*W+i,k=(1-d)**2*power*mix(air,1,(f.color[at]>>>24)/255),o=f.light[at];
    f.light[at]=min(255,(o&255)+floor(r*k))|min(255,(o>>>8&255)+floor(g*k))<<8|min(255,(o>>>16&255)+floor(b*k))<<16;
  }
}
function blob(f,x,y,r,c,a=1){for(let j=floor(y-r);j<=y+r;j++)for(let i=floor(x-r);i<=x+r;i++)if((i+.5-x)**2+(j+.5-y)**2<=r*r)dot(f,i,j,c,a);}

// A ring of pressure: a dark hairline, a bright crest, then a body that thins out in strands. It is no closed hoop:
// it swells and gives out along its way, and as `gap` grows only short arcs are left. `way` 1 runs out, -1 runs in.
function wave(f,r,{way=1,lobes=3,p=0,gap=.3,thick=6,hot=11,u=0,v=0,echo=0}){
  if(gap>=1||r<2)return;
  const lim=min(182,r+thick*3+22),low=max(0,r-thick*3-22),y0=max(1,floor(Y-lim)),y1=min(H-2,Y+lim),x0=max(1,floor(X-lim)),x1=min(W-2,X+lim);
  for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){
    const i=y*W+x,d=FAR[i];if(d<low||d>lim)continue;
    const z=way*(r-d);if(z<-1.4||z>thick*2+20)continue;
    const a=WAY[i],cx=cos(a),sy=sin(a);
    const q=.52+.2*cos(lobes*(a-p))+.1*cos((lobes+1)*a+p*2.3)+(grain(cx*46+u,sy*46+v)-.5)*.42,k=(q-gap)/(1-gap);
    if(k>0){
      const th=1.3+(thick-1.3)*sqrt(k);
      if(z<0){if(z>-1.25)over(f.color,i,C[3],.55+.35*min(1,k*4));continue;}
      if(z<1.1+.9*k){over(f.color,i,pick(hot-1.6+2.6*k));continue;}
      if(z<th){
        const h=z/th,s=grain(cx*52+u+z*13,sy*52+v+z*8);
        if(h>.3&&s<(h-.3)*1.35)continue;
        over(f.color,i,pick(hot-2.4-4.6*h+(s-.5)*2.2),1-.3*h);continue;
      }
    }
    // Ripples that lag behind it.
    for(let m=1;m<=echo;m++){
      const e=z-thick*.75-5.5*m-m*m*.8,g=grain(cx*58+u+m*71,sy*58+v+m*37)-gap*.62-m*.1;
      if(abs(e)<.75&&g>.22){over(f.color,i,C[g>.5?8:6],.95);break;}
    }
  }
}

// A thin tapering stroke with a dark lower edge, from its head (x,y) back by (dx,dy).
function needle(f,x,y,dx,dy,head,tail,wide=1){
  const l=hypot(dx,dy);if(l<1)return;
  const u=dx/l,v=dy/l;
  const side=u>0?1:-1;
  for(let i=0;i<l*.5;i+=.7)dot(f,x+u*i-v*wide*side,y+v*i+u*wide*side,C[4],.7);
  for(let i=ceil(l);i>=0;i-=.7)dot(f,x+u*i,y+v*i,pick(mix(head,tail,min(1,i/l*1.25))),i/l>.75?.65:1);
}

function gather(f,n,S){
  const k=clamp(n/CRUSH),out=134-128*k**3,small=out/134,pit=max(6.5,(9+24*smooth(-.05,.42,k))*min(1,small*1.35)),flow=.45*k+2.3*k*k,rings=[];
  for(let i=0;i<4;i++){const u=(n-5.1*i)/min(10.2,CRUSH-5.1*i);if(u>0&&u<1)rings.push([2*((70-8*i)*(1-u*u)+2),u,i]);}

  // 1. The streams. Along each, tables over the distance say where its middle lies and how wide it is.
  const last=ceil(out*1.27+8)*2,bent=new Float32Array(last+1),push=new Float32Array(last+1);
  for(let i=0;i<=last;i++){
    let d=i/2;
    // Refraction: a ring that closes in shifts what is seen through it.
    for(const [r,u] of rings){const x=(d-r)/6;if(abs(x)<3){const e=exp(-x*x);bent[i]+=9*u*x*e;push[i]+=2.2*u*e;}}
    bent[i]+=d;
  }
  const arms=S.arms.map(s=>{
    const t=clamp((n-s.born)/14.5),tip=mix(out*s.reach,pit*(s.z>.5?.72:1),t**1.5),start=out*s.reach,wind=s.wind*(1+.35*k),m=sqrt(1+wind*wind),mid=new Float32Array(last+1),half=new Float32Array(last+1);
    for(let i=0;i<=last;i++){
      const d=max(1.5,bent[i]),x=d/start;
      mid[i]=s.a+(.5*k+1.9*k**2.4)*(.7+.5*s.z)+wind*log(out*1.2/d)+.5*(pit/max(d,pit*.6))**2;
      half[i]=x>=1||d<tip?0:s.w*small**.72*smooth(1,.74,x)*(.3+.7*sqrt(x))*smooth(tip-1,tip+8+12*small,d);
    }
    return {...s,mid,half,m,wind};
  });
  const R=out*1.26+4,y0=max(1,floor(Y-R)),y1=min(H-2,Y+R),x0=max(1,floor(X-R)),x1=min(W-2,X+R);
  for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){
    const i=y*W+x,d=FAR[i];if(d>R)continue;
    const a=WAY[i],b=min(last,round(d*2)),cx=(x+.5-X)/d,sy=(y+.5-Y)/d;
    let shade=0,done=false;
    // The pit: a black ball whose dark reaches out in tongues between the streams.
    const tongue=d<pit*2?max(0,cos(5*(a-S.p-.5*k-2.2*k*k-1.5*log(pit*2/d))))**1.5:0,dark=d<pit||tongue>(d-pit)/(pit*.95);
    for(const s of arms){
      if(d<pit*.72||dark&&d<pit&&s.z<.5)continue;
      const hw=s.half[b];if(hw<.35)continue;
      const c=-around(a-s.mid[b])*d/s.m,v=c/hw;
      if(v<-1||c>hw+4.5)continue;
      if(v>1){if(c<hw+1.15){over(f.color,i,C[2],.86);done=true;break;}shade+=1.5;continue;}
      const l=log(out*1.2/max(2,d)),g=grain((l-flow)*58+s.u,c*(hw<4?5:3.4)+s.v);
      // The outer side is drawn out into strands, and a few rifts run through the middle.
      if(hw<1.6?g<.34:g<smooth(-.05,-1.05,v)*1.02||v<.55&&g<.13+.08*(1-s.z))continue;
      // Rolled up like a sheet: its inner lip stands towards us and takes the light of the core.
      const N=(v-.1)*.95,nx=(-s.wind*cx+sy)/s.m*N,ny=(-s.wind*sy-cx)/s.m*N,lit=-nx*.52-ny*.62+sqrt(max(0,1-N*N))*.58,lip=(1-v)*hw<1.25+.5*small;
      let q=2.1+4.4*lit+(s.z-.62)*4.4+(g-.5)*3.2+push[b]+3.1*k*exp(-(d-pit)/(12+30*small))+(lip?2.6+1.3*k:0)-shade;
      if(hw<1.7)q+=1.2;
      if(d<pit*1.25&&s.z<.9)q-=4.5*smooth(pit*1.25,pit*.8,d);
      over(f.color,i,pick(max(2,min(q,lip?12.4:9.6))),v<-.4?.86:1);done=true;break;
    }
    // Light bent round the pit: a thin crescent that turns with the streams.
    if(!done&&abs(d-pit-.6)<.5+.9*max(0,cos(a-S.p-3*k))){const e=.55+.45*cos(a-S.p-3*k);if(e>.12){over(f.color,i,pick(5.5+5.5*e));continue;}}
    if(!done&&dark){
      const e=d/pit,vein=grain(a*24+S.u+l3(d)*30,l3(d)*40-flow*50+S.v);
      over(f.color,i,e<1?pick(vein>.74&&e>.45?3+2*(e-.45):e>.72?1.6:0):C[vein>.6?3:2],e<1?1:.9);
    }
  }

  // 2. The edge of the sphere and the four rings that close in after it.
  wave(f,out+2,{way:-1,lobes:3,p:S.p+1.1*k+1.6*k**3,gap:mix(.5,.24,k),thick:(3+3.4*k)*small**.4,hot:9.4+1.8*k,u:S.u,v:S.v});
  for(const [r,u,i] of rings)wave(f,r,{way:-1,lobes:2,p:S.p+i*2+1.2*u*u,gap:mix(.58,.12,u),thick:2.6+5.4*u,hot:9.4+3*u,u:S.u+i*53,v:S.v+i*29});

  // 3. Grit and shards on their way round and in, each with the path it has just flown.
  for(const q of S.grit){
    const t=(n-q.born)/(q.end-q.born);if(t<=0||t>=1)continue;
    const at=t=>{const d=q.r*(1-t**3),a=q.a+q.spin*t*t*2;return [X+cos(a)*d,Y+sin(a)*d];},[x,y]=at(t),[px,py]=at(max(0,t-.05-.09*t)),come=smooth(0,.12,t);
    if(come<.4)continue;
    needle(f,x,y,px-x,py-y,q.big?6:9,4,q.big?1.5:1);
    if(!q.big){dot(f,x,y,C[11]);if(q.size>1.1)dot(f,x+1,y,C[8]);continue;}
    const size=max(1.4,q.size*(1-.55*t**4)),c=cos(q.flip*(n-q.born)),s=sin(q.flip*(n-q.born)),m=ceil(size+1.5);
    for(let j=-m;j<=m;j++)for(let i=-m;i<=m;i++){
      const a=(i*c+j*s)/size,b=(j*c-i*s)/(size*q.long),e=max(abs(a)*.86+abs(b)*.5,abs(b)*.9+a*.42);
      if(e>1+1.1/size)continue;
      dot(f,x+i,y+j,e>1?ROCK[0]:ROCK[a+b<-.55?5:b*c+a*s<-.1?4:b-a>.35?1:a>.3?2:3]);
    }
  }
  for(const q of S.darts){
    const t=(n-q.born)/q.life;if(t<=0||t>=1)continue;
    const at=t=>{const d=q.r*(1-t*t)+pit*.6,a=q.a+q.bend*t*t;return [X+cos(a)*d,Y+sin(a)*d];},[x,y]=at(t),[px,py]=at(max(0,t-.24));
    needle(f,x,y,px-x,py-y,12.6,6);
  }
  return {k,pit};
}
const l3=d=>log(134/max(1.5,d));

// The seed in the pit, white and hard. In the stillness there is nothing but it, held in a tight ring.
function seedling(f,n,k,pit){
  const still=n>=CRUSH,beat=sin(n*2),x=X+(still?round(beat):0),r=still?3+.5*beat:2.3+17*(1-k)*k;
  if(still){
    const q=(n-CRUSH)/(BREAK-CRUSH),hold=11.5-3.2*q;
    blob(f,x,Y,7.2,C[3],.85);blob(f,x,Y,6.4,C[0]);
    // Three arcs strain around it and draw closer.
    for(let i=0;i<96;i++){const a=i/96*TAU,w=around(a*3-q*2.4-1)/3,o=abs(w)*3/PI;if(o<.62){const u=cos(a)*hold,v=sin(a)*hold;dot(f,x+u*1.1,Y+v*1.1,C[4],.8);dot(f,x+u,Y+v,C[o<.3?10:8]);}}
  }else blob(f,x,Y,min(pit*.8,r+3.4),C[0]);
  blob(f,x,Y,r+1.3,C[7]);blob(f,x,Y,r+.4,C[10]);blob(f,x-.3,Y-.3,r*.78,C[13]);
  if(!still)for(let i=0;i<4;i++){const a=k*1.2+i*PI/2,l=r*2.1;for(let d=r;d<l+r;d++)dot(f,x+cos(a)*d,Y+sin(a)*d,pick(mix(12,7,(d-r)/l)));}
  gleam(f,x,Y,still?30:24+30*k,[140,96,255],still?.42+.1*beat:.4+.2*k,still?.3:.12);
}

// One blade of the cross: white along its spine, violet to its edges, drawn in to a point.
function blade(f,a,from,long,wide,hot){
  if(long<=from+1)return;
  const c=cos(a),s=sin(a),m=ceil(long+2);
  for(let j=max(-m,1-Y);j<=min(m,H-2-Y);j++)for(let i=-m;i<=m;i++){
    const p=(i+.5)*c+(j+.5)*s,q=abs((j+.5)*c-(i+.5)*s);if(p<from-1||p>long+1.5)continue;
    const h=clamp((p-from)/(long-from)),e=wide*(1-h)**1.35*min(1,.45+(p-from)/5)+.35;
    if(q<e*.42+.12)over(f.color,(Y+j)*W+X+i,pick(hot-2.2*h));
    else if(q<e)over(f.color,(Y+j)*W+X+i,pick(hot-3.4-2.4*h));
    else if(q<e+1.15)over(f.color,(Y+j)*W+X+i,C[3],.9);
  }
}

function release(f,n,S){
  const t=n-BREAK,q=clamp(t/15),run=k=>1-(1-clamp(k))**3;
  const outer=8+148*run(q),inner=4+80*run(q*1.4),end=smooth(.48,1.2,t/15);

  // 1. The push. The streams that were wound up spring open: pointed plumes, bent the other way round, driven out ahead
  // of the first wave and overtaken by it. Along the blades of the cross they are held short.
  const P=[0,84,122,144,156,163,167],b=min(5.99,t+.6),far=mix(P[floor(b)],P[floor(b)+1],b%1),base=t<1?9:outer+1+3.4*(t-1);
  if(t<5.4){
    const R=min(176,far*1.17),lean=.42-.05*t;
    for(let y=floor(Y-R);y<=Y+R;y++)for(let x=floor(X-R);x<=X+R;x++){
      const i=y*W+x,d=FAR[i];if(d>R||d<base)continue;
      const a=WAY[i]+lean*d/far;
      let shade=0;
      for(const s of S.plumes){
        const w=around(a-s.a),tip=min(174,far*s.far);if(abs(w)>.4||d>tip+2||tip-base<9+4*t)continue;
        const q=clamp((d-base)/(tip-base)),hw=s.w*far*(1-q)**.85*min(1,.55+q*2.4)*(1-.1*t),c=w*d,v=c/max(.4,hw);
        if(abs(c)>hw+1.1){if(c>0&&c<hw+4)shade+=1.2;continue;}
        const g=grain(d*.55-n*9+s.u,c*4+s.v);
        if(g<.06+.09*t+.42*(1-q)*smooth(.1,1,abs(v))*min(1,hw/2.5)+(t<1?0:1.1*max(0,.45-q)))continue;
        if(abs(c)>hw){over(f.color,i,C[2],.86);break;}
        const N=v*.9,cx=(x+.5-X)/d,sy=(y+.5-Y)/d,lit=(sy*.52-cx*.62)*N*.9+sqrt(1-N*N)*.6;
        over(f.color,i,pick(min(12.4,3+4.2*lit+(s.z-.5)*4+(g-.5)*3+3.6*q*q+(t<1?2.2*(1-q):0)+(v<-1+1.5/max(1.5,hw)?2.4:0)-shade)));break;
      }
    }
    for(const s of S.needles){const r1=min(172,far*(.62+.62*s.far)+5*t),l=(t<1?30:t<2?52:44-13*(t-2))*s.long**2,a=s.a-lean*.8;if(l>4)needle(f,X+cos(a)*r1,Y+sin(a)*r1,-cos(a)*l,-sin(a)*l,10.4-t*.6,5);}
  }

  // 2. The two waves with their ripples. They wear away in pieces instead of paling.
  wave(f,inner,{lobes:2,p:S.p+1.7,gap:mix(.16,1,smooth(.42,1.08,t/15)),thick:max(2,7.5*(1-q)+1),hot:11.4-1.6*q,u:S.u+90,v:S.v+17,echo:t>3?2:0});
  if(outer<172)wave(f,outer,{lobes:3,p:S.p,gap:mix(.08,1,end),thick:max(3.2,14*(1-q)+2),hot:12.6-2.8*q,u:S.u,v:S.v,echo:t>2?3:0});

  // 3. Sparks: short needles with a hard head, some of them small stars.
  for(const s of S.sparks){
    if(t>=s.life)continue;
    const age=t/s.life,b=1-smooth(.4,1,age),d=min(s.speed,166*s.drag/(1-exp(-s.drag*s.life)))*(1-exp(-s.drag*t))/s.drag,u=cos(s.a),v=sin(s.a),x=X+d*u,y=Y+d*v,l=min(d*.8,s.speed*1.1)*b;
    if(d<9)continue;
    needle(f,x,y,-u*l,-v*l,11.5,5.5);
    if(s.star&&t>1&&b>.25){const m=round((2.4+1.6*cos(s.p+t))*b);for(let i=-m-1;i<=m+1;i++){const c=abs(i)>m?C[4]:C[abs(i)<2?12:9];dot(f,x+i,y,c,abs(i)>m?.6:1);dot(f,x,y+i,c,abs(i)>m?.6:1);}}
    dot(f,x,y,C[b>.4?13:11]);
  }

  // 4. The cross. Its blades leave the middle open, where the shell of the pit still stands around the point; then they
  // come loose from it and shoot away, thinner from frame to frame.
  if(t<4){
    const g=1-t/5.2,from=[7,9,46,93][floor(t)],long=from+[107,86,60,36][floor(t)];
    for(let i=0;i<4;i++)if(t<2)blade(f,i*PI/2,t<1?7:4,t<1?39:26,3*g*g+.3,12.4);
    for(let i=0;i<4;i++)blade(f,i*PI/2+PI/4,from,long,7.4*g**1.6+.4,13.4);
    if(t<1){blob(f,X,Y,8.2,C[2]);blob(f,X,Y,7,C[0]);}
    blob(f,X,Y,4.6*g+.6,C[8]);blob(f,X,Y,3.6*g,C[13]);if(t>1)for(const [i,j] of [[1,0],[0,1],[-1,0],[0,-1]])for(let d=2;d<11*g;d++)dot(f,X+i*d,Y+j*d,C[d<5*g?12:8]);
  }
  gleam(f,X,Y,150,[120,84,255],.42*(1-smooth(0,8,t)),.24);
}

export function render(n,seed=2){
  const f={w:W,h:H,color:new Uint32Array(W*H),light:new Uint32Array(W*H)};
  if(!(n>=0&&n<50))return f;
  const S=plan(seed);
  if(n>=BREAK)release(f,n,S);
  else if(n>=CRUSH)seedling(f,n,1,7);
  else{const {k,pit}=gather(f,n,S);seedling(f,n,k,pit);}
  return f;
}
