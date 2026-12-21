import {createFrame,painterFor} from '../../upstream/src/core/fx.js';
import {flare,hex,rng,sparkle} from '../../upstream/src/core/index.js';
import {VOLT,zigzag,bend,stroke,trace,bowed,crackle} from '../../upstream/src/fx/lightning/_lib.js';
import {width,height,tau} from '../style-scenes/brush.js';
import {validSeed} from '../../src/core/seed.js';
import {descriptor,standalone} from './combinations/forms.js';
import {render} from './combinations/render.js';

const C=VOLT.map(hex);
const {pivot,frames}=descriptor('burst','electric');
const polar=(a,r)=>[Math.cos(a)*r,Math.sin(a)*r*.86];
const primary=[.81,1,.73,.46];
const echoes={5:[.82,.47],9:[.56,.41]};

// Reserve space for the outer glow, including unusually long seeded forks.
function envelope(x,y){
  const k=61/Math.max(61,Math.hypot(x,y/.86));
  return [x*k,y*k];
}

// Fork from an actual bend in the trunk. Freeze the whole tree before
// painting so a weaker pulse can retrace a subset without a new impact.
function makeChannel(seed,i,angle,radius,echo){
  const R=rng(seed,712,i);
  const tip=polar(angle,radius);
  const bolt=zigzag(R,0,0,...tip,.22,.61);
  const trunk=bolt.paths[0].pts;
  const root=trunk[Math.floor(R.range(.33,.63)*trunk.length)];
  const end=polar(angle+R.sign()*R.range(.34,.69),radius*R.range(.74,1.1));
  const fork=zigzag(R,...root,...end,.2,.58,.55);
  const {paths}=bend({paths:[...bolt.paths,...fork.paths]},envelope);
  // Only a fork rooted on the remaining trunk can still carry current.
  const [stem,...forks]=paths;
  const roots=forks.map(({pts})=>stem.pts.findIndex(([x,y])=>x===pts[0][0]&&y===pts[0][1]));
  return {paths,tip,echo,life:R.int(11,15),roots};
}

function geometry(seed,heading){
  const R=rng(seed,711),turn=R.range(0,tau);
  const layout=[[55,5],[36,0],[48,9],[57,5],[32,0],[44,9]];
  const channels=layout.map(([r,echo],i)=>{
    let a=turn+tau*i/layout.length+R.range(-.29,.29);
    if(heading!==undefined){
      // In the projectile study only, let the approaching charge fork
      // sideways at contact. Keep the same tree for both restrikes.
      const delta=Math.atan2(Math.sin(a-heading),Math.cos(a-heading));
      a+=(delta<0?-1:1)*1.1*(1-Math.abs(delta)/Math.PI)**1.35;
    }
    return makeChannel(seed,i,a,r+R.range(-3,3),echo);
  });
  // Streaks leave the contact only once. A few shorter sparks break off
  // at the outer bends after the charge has reached them.
  const sparks=Array.from({length:30},(_,i)=>{
    const S=rng(seed,713,i),a=S.range(0,tau);
    const outer=i<channels.length;
    const [x,y]=outer?channels[i].tip:[0,0];
    const [dx,dy]=polar(outer?Math.atan2(y,x)+S.range(-.8,.8):a,outer?S.range(5,12):S.range(24,63));
    return {x,y,dx,dy,birth:outer?2:S.int(0,1),duration:outer?S.int(9,14):S.int(11,21),
      fall:Math.min(S.range(3,10),67-y-dy)};
  });
  const bridges=[0,2,4].map((i,j)=>{
    const a=channels[i].paths[0].pts,b=channels[i+1].paths[0].pts;
    const p=a[Math.floor(a.length*R.range(.64,.94))],q=b[Math.floor(b.length*R.range(.64,.94))];
    const bolt=bowed(R,...p,...q,-R.range(6,11),.28,0);
    return {pts:bend(bolt,envelope).paths[0].pts,delay:j%2};
  });
  const charged=sparks.filter((_,i)=>i<24&&i%2===0);
  return {channels,sparks,charged,bridges};
}

function scatter(p,sparks,n,bright=false){
  for(const {x,y,dx,dy,birth,duration,fall} of sparks){
    const t=(n-birth+1)/duration;
    if(t<=0||t>=1)continue;
    const at=u=>[x+dx*(1-(1-u)**3),y+dy*(1-(1-u)**3)+fall*u*u];
    const head=at(t);
    if(bright){
      if(t>=.78)continue;
      p.line(...at(Math.max(0,t-1.5/duration)),...head,C[t<.5?5:4]);
      if(t<.6)p.px(head[0]+1,head[1],C[5]);
      p.px(...head,C[t<.5?7:5]);
      p.glow(...head,6,C[4],.42*(1-t));
      continue;
    }
    p.line(...at(Math.max(0,t-1.07/duration)),...head,C[t<.3?5:t<.6?4:3]);
    p.px(...head,C[t<.24?7:t<.48?6:t<.78?4:3]);
    p.glow(...head,6,C[4],.35*(1-t)**2);
  }
}

// Run a short arc towards the neighbouring stroke, leaving the gap open.
function crossArcs(p,bridges,n){
  for(const {pts,delay} of bridges){
    const t=n-delay;
    if(t<1||t>7)continue;
    const a=Math.floor(pts.length*Math.max(0,(t-3)*.14));
    const b=Math.ceil(pts.length*Math.min(.8,t*.23));
    if(t<=4)crackle(p,{paths:[{pts:pts.slice(a,b),w:1}]},[0,.26,.44,.29,.2][t],C,.48);
    else trace(p,pts,C[t===5?4:3],1,a,b-1);
  }
}

// A separate comparison for outward motion. The arcs never close into a disc.
function shockRing(p,n){
  const r=[0,12,24,34,40][n];
  if(!r)return;
  const arcs=[[.2,.62],[1.33,.46],[2.67,.86],[3.85,.51],[5.13,.57]];
  for(const [i,[start,span]] of arcs.entries()){
    const pts=Array.from({length:13},(_,j)=>polar(start+span*j/12,r*(1+.045*Math.sin(j*8+i))));
    trace(p,pts,C[n<=2?5:n===3?4:3]);
    p.glow(...pts[5],r*.27,C[4],.27);
  }
}

// Round two holds the contact and withdraws from the tips. The two longest
// paths cool at different rates so the late silhouette stays asymmetric.
function residual(p,{paths,tip,roots,echo,life},index,n){
  const main=echo===5;
  const until=main?19:echo===9?18:Math.min(18,life+4);
  if(n>=until)return 0;
  const trunk=paths[0].pts;
  const reach=main
    ?Math.min((19-n)/5,1-Math.max(0,n-8)*(index===0?.06:.079))
    :Math.min(1,(18-n)/4,(echo===9?.61:.39)+.5*Math.max(0,(12-n)/6));
  const to=Math.ceil((trunk.length-1)*reach);
  if(main){
    const [dx,dy]=Math.abs(tip[0])>Math.abs(tip[1])?[0,1]:[1,0];
    trace(p,trunk.map(([x,y])=>[x+dx,y+dy]),C[n<14?3:2],1,0,to);
  }
  const lit=n<11||(n<=16&&echo!==0);
  trace(p,trunk,C[n<7?5:lit?4:3],1,0,to);
  p.glow(...trunk[to],main?10:7,C[4],.42*reach);
  function branch(i,tone,fraction){
    if(roots[i]<0||roots[i]>to)return;
    const pts=paths[i+1].pts;
    trace(p,pts,C[tone],1,0,Math.ceil((pts.length-1)*fraction));
  }
  if(n<=15){
    for(let i=0;i<Math.min(roots.length,main?3:1);i++)branch(i,n<7?4:3,(16-n)/13);
  }
  // Light a short part of an existing path for two frames at a time.
  if(!main&&n>=9&&n<=16&&(index+n)%4<2){
    trace(p,trunk,C[n<13?5:4],1,Math.max(0,to-3),to);
    p.glow(...trunk[to],8,C[4],.31);
  }
  if(main&&n>=7&&n<=16){
    const phase=Math.floor((n+index)/2);
    const pos=1+(phase*7+index)%Math.max(1,to-4);
    trace(p,trunk,C[n<13?6:5],1,pos,Math.min(to,pos+4));
    p.glow(...trunk[pos+1],n<13?11:8,C[4],n<13?.55:.36);
    branch(phase%roots.length,n<14?4:3,reach);
  }
  return to;
}

function draw({channels,sparks,charged,bridges},n,{restrike=true,second=false,ring=false}={}){
  const f=createFrame(width,height);
  const p=painterFor(f).place(pivot.x,pivot.y);
  const cooling=second&&n>=primary.length;
  scatter(p,cooling?charged:sparks,n);
  if(cooling)scatter(p,charged,n,true);
  if(ring)shockRing(p,n);
  crossArcs(p,bridges,n);
  const active=[];
  let power=primary[n];
  for(const [index,channel] of channels.entries()){
    const {paths,tip,echo,life}=channel;
    const trunk=paths[0].pts;
    if(n===0){
      active.push({w:1,pts:trunk.slice(0,Math.ceil(trunk.length*.56))});
    }else if(n<primary.length){
      active.push(...paths);
      if(n<3)sparkle(p,...tip,n===1?2:1,C[6],C[4],.42/n);
    }else{
      let from=0,to=trunk.length-1;
      if(cooling){
        to=residual(p,channel,index,n);
        if(!to)continue;
      }else{
        if(n>=life)continue;
        const fade=Math.max(0,(n-6)/(life-6));
        from=Math.floor(to*fade);
        trace(p,trunk,C[n<7?5:n<10?4:3],1,from);
        p.glow(...tip,10,C[4],.44*(1-fade));
        if(n<9)for(const q of paths.slice(1))trace(p,q.pts,C[n<6?4:3],1,0,Math.ceil((q.pts.length-1)*(9-n)/6));
      }
      const pulse=echoes[echo]?.[n-echo];
      if(restrike&&pulse){
        power=pulse;
        active.push({w:1,pts:trunk.slice(from,to+1)});
        if(echo===5)active.push(...paths.slice(1));
      }
    }
  }
  // The rays sit behind the bolt so a pale ray cannot erase a white bend.
  const radius=[6,8,5,3,1][n];
  if(radius)flare(p,0,0,radius*3,.84,C);
  if(active.length){
    stroke(p,{paths:active},power,C,n===1?1.02:n<4?.86:.73,
      {light:n===1?.215:n<4?.17:.24,core:n===1?.72:0});
  }
  // No second flare at the origin on a restrike.
  if(radius){
    p.circle(0,0,radius,C[6]);
    p.circle(0,0,radius*.72,C[7]);
    p.glow(0,0,radius*4.8,C[4],[1.1,1.23,.87,.48,.23][n]);
  }
  if(n>=4&&n<11)p.glow(0,0,24,C[3],.5*(11-n)/7);
  if(cooling&&n>=7&&n<=19){
    const life=(20-n)/13;
    p.glow(0,0,6+10*life,C[4],.27+.38*life);
    p.circle(0,0,1.15+2*life,C[n<10?6:n<16?5:n<19?4:3]);
  }
  return f;
}

export function electricBurstStudy(seed,initialAxis='burst',heading){
  if(!validSeed(seed))throw RangeError('Invalid electric burst seed');
  const tree=geometry(seed,heading);
  const cache=new Map();
  function sampleAt(n){
    if(!Number.isInteger(n)||n<0||n>=frames)throw RangeError('Outside electric burst study');
    if(!cache.has(n))cache.set(n,{});
    return cache.get(n);
  }
  // The selected airborne impact is round two with the broken ring.
  // Preserve the ring-free version for the original pair of comparisons.
  function reference(n){
    const sample=sampleAt(n);
    if(n>=1&&n<=4)return sample.ring??=draw(tree,n,{second:true,ring:true});
    return sample.second??=draw(tree,n,{second:true});
  }
  function read(n,axis=initialAxis,isolate=false){
    if(!['burst','burst2'].includes(axis))throw RangeError('Outside electric burst study');
    const sample=sampleAt(n);
    if(axis==='burst2'){
      const second=sample.second??=draw(tree,n,{second:true});
      if(isolate)return [second,reference(n)];
      return [sample.full??=draw(tree,n),second];
    }
    const left=isolate?(sample.single??=draw(tree,n,{restrike:false}))
      :(sample.base??=render(standalone('burst','electric',seed,n)));
    return [left,sample.full??=draw(tree,n)];
  }
  return {length:frames,read,reference};
}
