// A second drawing of weather/fireflies, twice as fine, from its own code: nothing is scaled up from the old frames.
// Kept from the original: fireflies that wander over a meadow at night, small ones far off, large ones near, each lighting
// up and going dark in a time of its own, a short trail of light, blades of grass that sway and catch the light; the greens,
// the numbers, the pace; three hundred and sixty frames that join.
// New: a firefly goes where it wants to. It darts, slows, hangs in the air, turns and darts on, sinks into the grass and
// comes out of it, and some only pass through from one side to the other. The near ones are beetles: a head with feelers, a
// shield, raised wing cases, two clear wings that beat every frame, and a lantern in three rings at the tail, carried
// low. Many swing upward while they glow. No two light up at the same distance in time. The grass stands in three rows of
// bent blades; each cell of a blade is lit by the lanterns near it, from the side they are on, and the lowest fliers part it.
import {clamp,dice,keep,mix,smooth} from '../remake-1/relief-forge.js';
import {over,ramp} from '../remake-2/quiet-ink.js';

const W=640,H=360,LOOP=360,{sin,cos,floor,ceil,round,min,max,abs,hypot,sqrt,PI}=Math,TAU=PI*2;
const GLOW=ramp('#2a3a10 #5a7a1a #9ad02a #d6ff5a #f4ffb8 #fbffe0'),SHELL=ramp('#0b0e07 #13180b #1d2710 #2a3a10 #40541a #5a7a1a'),SHIELD=ramp('#4a2a14 #7e4824'),WING=ramp('#7f9670 #c4d4ae');
const GRASS=ramp('#070f0b #0a150f #0c1a12 #102117 #13281a #18311f #1d3a24 #24462b #2b5232 #356039 #3f6e40 #55862f #74a52a #9ad02a #bce844 #d6ff5a');
const wrap=(v,m)=>((v%m)+m)%m,glide=k=>k*k*k*(k*(k*6-15)+10);

// ---- the flight: places it goes to, one after another; it is quick between them and hangs about when it is there
const where=(s,time)=>{
  const t=wrap(time,LOOP),K=s.way,n=K.length;let i=0;while(i<n-1&&K[i+1].t<=t)i++;
  const at=j=>K[s.pass?clamp(j,0,n-1):wrap(j,n)],end=i<n-1?K[i+1].t:s.pass?LOOP:K[0].t+LOOP,u=glide(clamp((t-K[i].t)/((end-K[i].t)*K[i].go),0,1)),[a,b,c,d]=[at(i-1),at(i),at(i+1),at(i+2)];
  const bend=k=>.5*(2*b[k]+(c[k]-a[k])*u+(2*a[k]-5*b[k]+4*c[k]-d[k])*u*u+(3*b[k]-a[k]-3*c[k]+d[k])*u**3),q=TAU*t/LOOP,lit=beam(s,t);
  return [bend('x')+s.hum*(sin(q*s.n1+s.p1)+.5*sin(q*s.n2+s.p2)),bend('y')+s.hum*.8*(sin(q*(s.n1+3)+s.p2)+.4*cos(q*s.n2+s.p1))-s.swing*lit[1]];
};
// it faces the place it is going to, and turns round only when it sets out for the next
const facing=(s,t)=>{const K=s.way;let i=0;while(i<K.length-1&&K[i+1].t<=t)i++;const a=K[i].x,b=(K[i+1]??(s.pass?K[i]:K[0])).x;return (b===a?K[i].x-K[i-1].x:b-a)<0?-1:1;};
// ---- the lantern: how bright, and how far through its glow, so that the upward swing goes with it
const beam=(s,time)=>{
  let best=0,arc=0;for(const e of s.beats){const a=wrap(time-e.t,LOOP);if(a>=e.len+26)continue;const v=a<e.rise?a/e.rise:a<e.rise+e.hold?1:max(0,1-(a-e.rise-e.hold)/e.fade)**1.35;best=max(best,v*e.top*(1-.09*sin(a*1.9)**2));arc=max(arc,sin(PI*clamp(a/(e.len+26),0,1))**2);}
  return [best,arc];
};

const plan=keep(seed=>{
  const flies=[[0,24],[1,16],[2,9]].flatMap(([depth,n])=>Array.from({length:n},(_,i)=>{
    const q=dice(seed*23+depth,i+1),pass=i%4===3,reach=[34,62,92][depth],stops=pass?6:5+floor(q()*4);
    const hx=((i+q.in(.1,.9))*.618+depth*.29)%1*620+10,hy=depth===2?q.in(120,286):q.in(34,292),low=()=>depth&&hy>165&&q()<.42?q.in(300,322):0;
    const dir=q()<.5?-1:1,spots=Array.from({length:stops},(_,k)=>{
      const p=pass?{x:320+dir*(k/(stops-1)*2-1)*404+(k&&k<stops-1?q.in(-40,40):0),y:clamp(hy+q.in(-56,56),24,308)}:{x:hx+q.in(-1,1)*reach*1.25,y:clamp(hy+q.in(-1,1)*reach*.8,24,308)};
      return {...p,y:(!pass||k%(stops-1))&&low()||p.y,go:q.in(.68,.96)};
    });
    // a long way takes it longer
    const gaps=spots.map((a,k)=>{const b=spots[(k+1)%stops];return pass&&k===stops-1?40:(hypot(a.x-b.x,a.y-b.y)+[14,24,34][depth])*q.in(.8,1.25);}),sum=gaps.reduce((a,b)=>a+b);let t=0;
    const way=spots.map((p,k)=>{const at=t;t+=gaps[k]/sum*LOOP;return {...p,t:at};});
    // five to eight glows a loop, never evenly spaced; some come in pairs
    const m=5+floor(q()*4),room=Array.from({length:m},()=>q.in(.55,1.6)),all=room.reduce((a,b)=>a+b);let b=q()*LOOP;
    const beats=room.flatMap(g=>{const t0=b,rise=q.in(3,7),hold=q.in(4,14),fade=q.in(16,36),top=q.in(.68,1);b+=g/all*LOOP;const e={t:t0,rise,hold,fade,top,len:rise+hold+fade};return q()<.24?[{...e,hold:2,fade:9,len:rise+11},{...e,t:t0+rise+12,top:top*.8}]:[e];});
    return {depth,pass,way,beats,hum:[1.2,2,2.8][depth],n1:7+floor(q()*8),n2:17+floor(q()*9),p1:q()*TAU,p2:q()*TAU,swing:q()<.6?[8,14,22][depth]*q.in(.7,1.2):0,size:depth===2?q.in(.94,1.14):q.in(.5,.62),wing:floor(q()*3)};
  }));
  const rows=[[158,344,[16,34],[1.6,2.4],4.4],[134,350,[20,44],[2,3.2],5.4],[96,357,[14,34],[2.8,4.4],3.6]].map(([n,y,h,w,tone],r)=>{const q=dice(seed*23,700+r);return Array.from({length:n},(_,i)=>({
    x:(i+q.in(-.2,1.2))/n*(W+16)-8,y:y+q.in(-2,2.4),h:q.in(...h)*(.8+.35*sin(i/n*9+r*2+seed)**2)+(q()<.08?12:0),w:q.in(...w),lean:q.in(-7,7),curl:q.in(-8,8),tone:tone+q.in(-1.5,.7),stir:q.in(2,4.4),at:q.in(-.5,.5),ear:q()<.08&&r<2}));});
  return {flies,rows};
});

export function render(n,seed=2){
  const f={w:W,h:H,color:new Uint32Array(W*H),light:new Uint32Array(W*H)},t=wrap(floor(n),LOOP),P=plan(seed),ph=TAU*t/LOOP;
  const put=(x,y,c,a=1)=>{x=floor(x);y=floor(y);if(x>=0&&y>=0&&x<W&&y<H&&a>.02)over(f.color,y*W+x,c,min(1,a));};
  // a wide breath of green, faint enough to stay green on a pale ground too, and a small bright heart in it
  const shine=(x,y,r,g)=>{
    const wide=min(1,1.15*g),core=r*.46;
    for(let j=max(0,floor(y-r));j<=min(H-1,ceil(y+r));j++)for(let i=max(0,floor(x-r));i<=min(W-1,ceil(x+r));i++){
      const q=(i+.5-x)**2+(j+.5-y)**2;if(q>=r*r)continue;const d=sqrt(q),k=(1-d/r)*sqrt(1-d/r)*wide,h=d<core?(1-d/core)**2*g:0,o=j*W+i,l=f.light[o];
      f.light[o]=max(l&255,round(17*k+38*h))|max(l>>8&255,round(30*k+44*h))<<8|max(l>>16,round(4*k+3*h))<<16;
    }
  };
  const flies=P.flies.map(s=>{const [x,y]=where(s,t),[g]=beam(s,t);return {s,x,y,g};}),lamps=flies.filter(a=>a.s.depth&&a.g>.06&&a.y>190);

  // a trail where it has just been, only as long as it was alight there
  const trail=a=>{
    let N=0,far=0,at=[a.x,a.y];while(N<[4,10,15][a.s.depth]){const p=where(a.s,t-N-1);far+=hypot(p[0]-at[0],p[1]-at[1]);if(far>[12,26,40][a.s.depth])break;at=p;N++;}
    for(let j=N;j>0;j--){const [g]=beam(a.s,t-j);if(g<.2)continue;const k=1-j/(N+1),[x,y]=where(a.s,t-j),[X,Y]=where(a.s,t-j+1),m=max(1,ceil(max(abs(X-x),abs(Y-y))));for(let i=0;i<m;i++){const u=mix(x,X,i/m),v=mix(y,Y,i/m);put(u,v,GLOW[k>.6?3:2],g*k*k*.62);if(a.s.depth===2&&k>.45)put(u,v+1,GLOW[1],g*k*k*.6);}}
  };
  const corona=(x,y,r,g)=>{const R=ceil(r);for(let j=-R;j<=R;j++)for(let i=-R;i<=R;i++){const d=hypot(i,j);if(d<=r)put(x+i,y+j,GLOW[d<r*.55?3:2],(d<r*.55?.3:.17)*g);}};

  // the beetle: in its own frame `a` runs from tail to head, `b` upward from its back
  const beetle=(a,x,y)=>{
    const {s,g}=a,z=s.size,[x1,y1]=where(s,min(LOOP-1,t+2)),[x0,y0]=where(s,max(0,t-2)),back=y1-y0,speed=hypot(x1-x0,back),d=facing(s,t);
    // it leans back when it hangs in the air and stretches out when it darts
    const tip=clamp(mix(.72,.16,smooth(1,9,speed))-back*.035,-.5,1),c=cos(tip),e=sin(tip),R=ceil(14*z),beat=(t+s.wing)%3,dim=s.depth===1;
    const oval=(p,q,cp,cq,rp,rq,w=0)=>{const u=p-cp,v=q-cq,k=cos(w),h=sin(w);return ((u*k+v*h)/rp)**2+((v*k-u*h)/rq)**2;};
    if(g>.3){corona(x-d*5.6*c*z,y+5.6*e*z,(dim?3.6:6.4)*(.6+.4*g),g);}
    for(let j=-R;j<=R;j++)for(let i=-R;i<=R;i++){
      const u=d*(i+.5)/z,v=-(j+.5)/z,p=u*c+v*e,q=v*c-u*e,X=x+i,Y=y+j;
      // the wings: this beat and a ghost of the one before
      const w=[1.95,2.75,3.5],now=oval(p,q,1.4+cos(w[beat])*5.8,1.6+sin(w[beat])*5.8,6,1.7,w[beat]),was=oval(p,q,1.4+cos(w[(beat+2)%3])*5.8,1.6+sin(w[(beat+2)%3])*5.8,6,1.7,w[(beat+2)%3]);
      if(now<1)put(X,Y,WING[(now>.55||g>.5)&&!dim?1:0],(dim?.26:.44)+.2*g);else if(was<1)put(X,Y,WING[0],dim?.1:.2);
      if(!dim&&oval(p,q,2.2+cos(w[beat]-.4)*5.2,1.6+sin(w[beat]-.4)*5.2,5.4,1.3,w[beat]-.4)<1)put(X,Y,WING[0],.26);
      const cover=min(oval(p,q,.2,4.6,4.6,1.15,2.2),oval(p,q,-1,3.6,4.6,1.05,2.6));if(!dim&&cover<1)put(X,Y,SHELL[cover>.6?1:cover<.3?3:2]);
      const tail=oval(p,q,-4.2,-.5,4.6,2.3,.06),chest=oval(p,q,1.4,.1,3.1,2.5),shield=oval(p,q,4.5,.2,2,2.2),head=oval(p,q,6.7,-.5,1.35,1.35);
      if(tail<1){
        if(p<-3.3){const ring=!dim&&(abs(p+5.1)<.42||abs(p+6.9)<.42);put(X,Y,g>.1?GLOW[clamp(round((tail<.5?1.6:.6)+3.5*g-(ring?1.4:0)),1,5)]:ring?SHELL[2]:GLOW[dim?0:1]);}
        else put(X,Y,SHELL[g>.4&&q<.4?4:q>.6?3:1]);
      }else if(chest<1)put(X,Y,SHELL[g>.4&&p<0?4:q>1?3:q<-1.2?0:1]);
      else if(shield<1)put(X,Y,dim?SHELL[2]:SHIELD[q>.5?1:0]);
      else if(head<1)put(X,Y,SHELL[!dim&&p>6.8&&q>-.7?4:0]);
    }
    if(!dim){
      const arm=(p0,q0,p1,q1,tone,k)=>{for(let i=0;i<=6;i++){const p=mix(p0,p1,i/6),q=mix(q0,q1,i/6);put(x+d*(p*c-q*e)*z,y-(p*e+q*c)*z,SHELL[tone],k);}};
      arm(7.2,.6,9.6,4.2+.5*sin(t*.7),4,.75);arm(7.8,-.4,11.2,.2+.6*sin(t*.7+1),4,.6);for(const k of [0,1,2])arm(3.6-k*1.9,-2,2.4-k*2.2,-4.2-.4*sin(t*.6+k),2,.85);
    }
  };
  const fly=a=>{
    const {s,x,y,g}=a;if(x<-70||x>W+70)return;trail(a);
    if(!s.depth){if(g<.05)return;put(x,y,GLOW[g>.55?4:3],g*1.5);if(g>.3)for(const [i,j] of [[1,0],[-1,0],[0,1],[0,-1]])put(x+i,y+j,GLOW[2],g*.8);shine(x,y,18,g);return;}
    beetle(a,x,y);
    if(g<.04)return;shine(x,y,s.depth===2?66:28,g);
  };

  // the meadow: a blade is a bent wedge; the wind goes over it in two long waves, and a low flier pushes it aside
  const meadow=(row,r)=>{
    for(const b of row){
      const near=lamps.filter(a=>abs(a.x-b.x)<74&&a.y>b.y-b.h-74),blown=b.stir*(sin(ph*4-b.x*.017+b.at)+.45*sin(ph*9+b.x*.034+b.at*3));let aside=0;
      for(const a of flies)if(a.s.depth===2){const dx=b.x-a.x,dy=b.y-b.h-a.y;if(abs(dx)<30&&abs(dy)<34)aside+=(dx<0?-1:1)*5*(1-abs(dx)/30)*(1-abs(dy)/34);}
      const top=b.lean+b.curl+blown+aside,h=ceil(b.h);
      for(let i=0;i<=h;i++){
        const u=i/b.h,x=b.x+b.lean*u*.8+(top-b.lean*.8)*u*u,y=b.y-i*(1-.1*u*abs(top)/b.h),half=b.w/2*(1-min(1,u)**1.7)+.24;let lit=0,side=0;
        for(const a of near){const dx=a.x-x,dy=a.y-y,d=hypot(dx,dy);if(d<72){const k=a.g*(1-d/72)**2*(a.s.depth===2?1:.62);lit+=k;side+=k*dx/(d+3);}}
        for(let c=-half;c<=half;c+=.9){
          const e=c/half,q=b.tone+3.2*u*u+(e<-.3?1:e>.4?-.9:0)+min(9.5,13*lit*(.42+.58*u))+clamp(side*5,-2.4,2.4)*e;put(x+c,y,GRASS[clamp(round(q),0,15)],r?1:.92);
        }
      }
      if(b.ear){const x=b.x+top,y=b.y-b.h;let lit=0;for(const a of near)lit+=a.g*max(0,1-hypot(a.x-x,a.y-y)/72)**2;for(let i=0;i<7;i++){const q=GRASS[clamp(round(8.4+(i&1)+11*lit),0,15)];put(x+(i&1?1.6:-1)+top*.02*i,y-i*1.5,q);put(x+top*.02*i,y-i*1.5+1,q);}}
    }
  };
  for(const a of flies)if(a.s.depth===0)fly(a);
  meadow(P.rows[0],0);
  for(const a of flies)if(a.s.depth===1)fly(a);
  meadow(P.rows[1],1);
  for(const a of flies)if(a.s.depth===2)fly(a);
  meadow(P.rows[2],2);
  return f;
}
