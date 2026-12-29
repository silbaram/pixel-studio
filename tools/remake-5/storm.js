// A storm cloud in the round: heaps of dark vapour stacked behind one another, that boil slowly, hang torn rags from
// their belly and are lit now and then from within, so that the near heaps stand black before the glow. Rain slants
// from it. Once a loop a bolt comes down where and when it always has: seven frames, forked fine as hair, and the
// wet ground answers. Drawn for twice the density of cells. A loop of 90 frames of a thirtieth of a second.
import {Relief,clamp,dice,glow,grain,hex,keep,mix,smooth} from '../remake-1/relief-forge.js';
import {dot,line,over,ramp} from '../remake-2/quiet-ink.js';
import {soften} from '../remake-3/vapor-ink.js';
// Only the dice that say where the old bolt starts, turns and lands, so that it strikes in the same place.
import {rng} from '../../upstream/src/core/math.js';
import {zigzag} from '../../upstream/src/fx/lightning/_lib.js';

const W=336,H=352,OX=168,OY=328,N=90,BASE=OY-200,TAU=Math.PI*2,{sin,cos,floor,ceil,max,min,abs,PI,round,hypot}=Math;
const C=ramp('#120a33 #2a1b78 #4630c0 #5a62f0 #58a6ff #9ed8ff #e4f6ff #ffffff'),RN=ramp('#2b3250 #46527a #6d7cab #a5b5e0'),SP=ramp('#ffffff #c8f8ff #7ff3ff #1ab8e6');
const mats=[null,{ramp:ramp('#09070f #100d1a #171326 #1f1c34 #282a48 #343a5e #434a76 #555d8c #6d75a6'),lamp:ramp('#1b182e #2a1b78 #4630c0 #5a62f0 #58a6ff #9ed8ff #e4f6ff'),base:.16,key:.52,shade:1.15,rim:.1,take:1}];
// The heaps: [x, y from the ground, how large, how near]. A tower that leans right, shoulders, a broad dark belly.
const HEAPS=[[-12,-264,34,-26],[36,-254,28,-16],[-56,-244,24,-14],[76,-236,20,-8],[2,-281,26,-34],[34,-287,20,-40],[66,-279,21,-36],[-96,-226,20,-4],[110,-220,18,-2],[-34,-230,26,6],[44,-226,25,10],[-84,-211,22,12],[-20,-209,24,24],[40,-208,22,28],[94,-208,18,14],[-124,-208,14,4],[128,-207,13,2],[-40,-270,20,-36],[98,-258,17,-26],[14,-230,38,-48],[76,-222,30,-44],[-62,-222,30,-44]];
// Discharges inside: [frame, heap, strength], and the bolt.
const FLASH=[[7,2,.8],[8,9,.55],[29,1,.75],[31,10,1],[33,3,.5],[70,0,.8],[71,4,.55],[72,5,.35]],BOLT=52,FROM=12,BK=[1,.7,.3,.95,.5,.75,.2],DIM=[1,.3,.1];

const setup=keep(seed=>{
  const R=dice(seed,91),lumps=[],rags=[],rain=[],sparks=[],puffs=[],k=R()*256;
  HEAPS.forEach(([x,y,size,z],h)=>{
    const many=5+floor(size/4.4);
    for(let i=0;i<many;i++){
      // Heads crowd the upper rim of a heap; its body lies behind and below them.
      const body=i<2,a=-PI/2+R.in(-1.75,1.75),far=body?R.in(0,.25):R.in(.42,.86),big=size*(body?R.in(.72,.86):R.in(.36,.6));
      lumps.push({h,x:x+cos(a)*far*size*1.12,y:y+sin(a)*far*size*.8,z:z+(body?-11:R.in(-2,13)),size:big,long:R.in(1,1.3),way:R.in(-.4,.4),u:R()*256,v:R()*256,at:R(),boil:!body&&R()<.55,go:R.in(1.2,3.2),tone:R.in(-.05,.05)});
    }
  });
  // The belly: low, dark, sagging in pouches.
  for(let i=0;i<17;i++){const x=mix(-128,128,(i+R.in(.2,.8))/17);lumps.push({h:-1,x,y:-201+R.in(-3,5)-abs(x)*.02,z:R.in(8,36),size:R.in(8,14.5)*(1-.0024*abs(x)),long:R.in(1.25,1.9),way:R.in(-.16,.16),u:R()*256,v:R()*256,at:R(),boil:false,go:R.in(1,2.4),tone:-.13});}
  for(let i=0;i<15;i++)rags.push({x:R.in(-118,112),y:R.in(-196,-178),long:R.in(22,52),size:R.in(2.6,5.4),at:R(),bow:R.in(-7,7),drop:R.in(-3,9),u:R()*256,v:R()*256,z:R.in(-10,40)});
  // Rain in three depths: the far is thin and pale, the near long and bright.
  for(let i=0;i<390;i++){const d=i%5===0?2:i%5<3?1:0,v=[11.4,13.4,15.6][d]*R.in(.94,1.06);rain.push({d,x:R.in(-112,128),y:-194+R.in(-6,10),v,at:R()*N,l:[6,9,12.5][d]*R.in(.8,1.2),z:[R.in(-4,1),R.in(1,8),R.in(6,15)][d],side:R()});}
  for(let i=0;i<22;i++){const a=-PI/2+R.in(-1.35,1.35),v=R.in(3.4,13);sparks.push({vx:cos(a)*v,vy:sin(a)*v,life:R.in(7,17),fat:R()<.35});}
  for(let i=0;i<9;i++)puffs.push({x:R.in(-13,13),up:R.in(.5,1.3),vx:R.in(-.45,.45),life:R.in(13,24),size:R.in(5,10),u:R()*256,v:R()*256});
  // The bolt: the old way down, broken finer; and hairs that leave it at sharp corners, each with hairs of its own.
  const b=rng(seed,5,BOLT),x0=HEAPS[FROM][0]/2+b.range(-4,4),x1=b.range(-24,24),old=zigzag(rng(seed,9,BOLT),x0,-103,x1,0,.22,.7).paths;
  const finer=(p,j)=>{let q=p.map(([x,y])=>[x*2,y*2]);for(let r=0;r<1;r++){const o=[q[0]];for(let i=1;i<q.length;i++){const [ax,ay]=q[i-1],[bx,by]=q[i],l=hypot(bx-ax,by-ay)||1,m=R.in(-j,j)*min(6,l);o.push([(ax+bx)/2-(by-ay)/l*m,(ay+by)/2+(bx-ax)/l*m],[bx,by]);}q=o;}return q;};
  const main=finer(old[0].pts,.3),hairs=old.slice(1).map(p=>({pts:finer(p.pts,.35),w:1,need:0}));
  const grow=(x,y,a,len,depth,need)=>{const pts=[[x,y]];let way=a;for(let s=0;s<len;){const l=R.in(3,8);way=a+R.in(-.75,.75);x+=cos(way)*l;y+=sin(way)*l;s+=l;if(y>-3)break;pts.push([x,y]);if(depth<2&&R()<.2)grow(x,y,a+(R()<.5?-1:1)*R.in(.4,.95),len*R.in(.25,.5),depth+1,min(1,need+.15));}hairs.push({pts,w:depth?0:1,need});};
  for(let i=0;i<7;i++){const j=floor(mix(.08,.8,(i+R())/7)*main.length),[x,y]=main[j],side=i%2?1:-1;grow(x,y,PI/2+side*R.in(.5,1.15),R.in(20,88)*(i%3?.7:1.1)*(1-.4*j/main.length),0,i%3===0?0:R.in(.4,.9));}
  return {k,lumps,rags,rain,sparks,puffs,main,hairs,x0:x0*2,x1:x1*2};
});

// A stroke of light that is seen on any ground: a dark violet sheath, a blue skin, a white heart.
function stroke(f,pts,fat,power,keep){
  const run=(r,c,a,part=1)=>{const done=new Set();for(let i=1;i<pts.length;i++){const [ax,ay]=pts[i-1],[bx,by]=pts[i],n=max(1,ceil(hypot(bx-ax,by-ay)*1.5)),q=typeof r==='function'?r(i/pts.length):r;
    for(let j=0;j<=n;j++){const x=OX+ax+(bx-ax)*j/n,y=OY+ay+(by-ay)*j/n;for(let v=-ceil(q);v<=q;v++)for(let u=-ceil(q);u<=q;u++){if(u*u+v*v>q*q+.4)continue;const X=floor(x+u),Y=floor(y+v),k=Y*W+X;if(X<0||Y<0||X>=W||Y>=H||done.has(k))continue;done.add(k);over(f.color,k,c,a);if(keep)keep[k]=part;}}}};
  if(fat>1){run(k=>(fat+4.4)*(1-.2*k),C[2],.2*power,.75);run(k=>(fat+2.3)*(1-.2*k),C[1],.55,.5);run(k=>(fat+1.2)*(1-.15*k),C[2],.95,.3);run(k=>fat*(1-.2*k),C[4],1);run(k=>max(.5,fat-1)*(1-.15*k),C[6],1);run(k=>max(0,fat-1.7),C[7],1);}
  else if(fat>0){run(1.5,C[1],.5,.45);run(.6,C[3],.95);run(0,C[power>.6?7:6],1);}
  else{run(.7,C[2],.55,.4);run(0,C[power>.6?6:5],1);}
}

export function render(n,seed){
  n=((floor(n)%N)+N)%N;
  const S=setup(seed),out={w:W,h:H,color:new Uint32Array(W*H),light:new Uint32Array(W*H)},ph=n/N,ba=n-BOLT,struck=ba>=0&&ba<BK.length?BK[ba]:0,wave=(at,m=1)=>sin((ph*m+at)*TAU);
  const lamps=[];
  // Each discharge is as it was, and leaves the vapour glowing for two frames.
  for(const [at,h,k] of FLASH){const t=n-at;if(t>=0&&t<3&&!(t&&FLASH.some(q=>q[0]===n)))lamps.push({h,k:k*DIM[t]});}
  if(struck)lamps.push({h:FROM,k:struck});else if(ba>=BK.length&&ba<BK.length+4)lamps.push({h:FROM,k:.16*(1-(ba-BK.length)/4)});
  const flash=lamps.reduce((s,l)=>max(s,l.k),0);
  // 1. Rain behind, and what it does to the ground.
  const drop=(p)=>{
    const s=((n+p.at)%N+N)%N,fall=(-p.y+p.z)/p.v,lit=flash>.45;
    if(s<fall){const x=OX+p.x-p.v*.18*s,y=OY+p.y+p.v*s,l=p.l*min(1,s/2+.3);line(out,x+l*.18,y-l,x,y,k=>[lit?C[k>.6?5:3]:RN[clamp((k>.7?3:k>.35?2:1)-(p.d?0:1),0,3)],1]);}
    else if(s<fall+5&&p.d){const q=(s-fall)/5,x=OX+p.x-p.v*.18*fall,y=OY+p.z,c=lit?C[5]:RN[q<.5?3:2];
      const R=1.5+5*q;for(let i=0;i<R*5;i++){const a=i/(R*5)*TAU;dot(out,x+R*cos(a),y+R*.24*sin(a),lit?C[3]:RN[q<.5?2:1],.9-.6*q);}
      if(q<.9)for(const [u,h] of [[-1,1],[1,.8],[p.side*1.4-.7,1.5]])dot(out,x+u*(1.4+3.4*q),y-1-h*4.4*sin(PI*min(1,q+.18)),c);
    }
  };
  for(const p of S.rain)if(p.d<2)drop(p);
  // 2. The cloud. Every lump turns its grain round a small circle, so it boils and yet comes back to where it was.
  const f=new Relief(W,H,OX,OY,.16);
  for(const p of S.lumps){
    const a=(ph+p.at)*TAU,life=(ph+p.at)%1,grow=p.boil?sin(PI*life)**.55:1+.035*wave(p.at*3),x=p.x+p.go*1.6*sin(a)+(p.boil?(life-.5)*5:0),y=p.y+p.go*cos(a)*.6-(p.boil?(life-.5)*11:0);
    if(grow<.2)continue;
    const high=clamp((-200-p.y)/96);
    f.lump(OX+x,OY+y,p.z*2-(p.boil?(1-grow)*20:0),p.size*grow*p.long,p.size*grow*.94,p.way,{made:1,u:p.u+9*cos(a),v:p.v+9*sin(a),scale:1.25,across:1.15,rough:.54,puff:.8,bump:1.9,fray:.8,torn:p.boil?.05+.55*smooth(.72,1,life):.04,tone:p.tone-.16+.4*high-(p.h<0?.02:0),floor:BASE+17});
  }
  // Rags under the belly: thin, level, frayed; they form, slide off with the wind and are gone.
  for(const p of S.rags){
    const s=(ph+p.at)%1,torn=.25+1.05*(1-sin(PI*s)**.7);
    if(torn>=1.25)continue;
    f.roll(13,k=>[p.x+(s-.5)*34+(k-.5)*p.long,(-(p.y+p.drop*k+p.bow*sin(PI*k)))/f.c,p.z,p.size*sin(PI*clamp(.06+.88*k))**.7],{made:1,u:p.u,v:p.v,length:p.long*1.4,scale:1.1,across:2.4,rough:.6,fray:1.5,torn:()=>torn,tone:()=>-.1,flat:.8});
  }
  const body=new Uint32Array(W*H);
  f.paint(body,mats,lamps.map(l=>{const [x,y,size,z]=HEAPS[l.h];return {x:OX+x,y:OY+y+4,z:z*2+(l.h===FROM?16:20),reach:size*(l.h===FROM?3.1:3.5),power:1.2*l.k,flat:1.15};}),[-.4,-.8,.44]);
  for(let i=0;i<body.length;i++)if(body[i])over(out.color,i,body[i],1);
  // The glow shows most in the seams, where the vapour is thin.
  for(const l of lamps){
    const [X,Y,size]=HEAPS[l.h],R=size*1.9;
    for(let y=max(1,floor(OY+Y-R));y<=min(H-2,OY+Y+R);y++)for(let x=max(1,floor(OX+X-R));x<=min(W-2,OX+X+R);x++){
      const i=y*W+x,d=hypot(x-OX-X,(y-OY-Y)*1.1)/R;if(!body[i]||d>=1)continue;
      const back=clamp((max(f.z[i-3],f.z[i+3],f.z[i-3*W]??-1e6,f.z[i+3*W]??-1e6)-f.z[i])/14),v=l.k*(1-d)**1.3*(.5+.5*back+.42*(grain(x*.9+l.h*40,y*.9)-.4)-.3*f.nz[i]);
      if(v>.2)over(out.color,i,C[v>.62?6:v>.46?5:v>.33?4:3],min(.92,.4+v));
    }
  }
  // 3. What crawls along the belly at the stronger discharges.
  for(const [at,h,k] of FLASH)if(at===n&&k>.6){
    const R=dice(seed,700+at),x=HEAPS[h][0],from=x-R.in(26,44),to=x+R.in(26,44),m=9,pts=Array.from({length:m+1},(_,i)=>[mix(from,to,i/m)+R.in(-3,3),-198+R.in(-7,9)]);
    stroke(out,pts,1,k);for(const j of [3,6]){const [a,b]=pts[j],s=R()<.5?-1:1;stroke(out,[[a,b],[a+s*R.in(4,9),b+R.in(5,9)],[a+s*R.in(9,17),b+R.in(9,20)]],0,k);}
  }
  // 4. The bolt. It keeps its own dark sheath, and the added light stays off it, so a bright sky cannot swallow it.
  const sheath=new Float32Array(W*H);
  if(struck){
    for(const h of S.hairs)if(struck>h.need)stroke(out,h.pts,h.w&&struck>.6?1:0,struck,sheath);
    stroke(out,S.main,ba===0?3.1:1.5+1.3*struck,struck,sheath);
    // Where it lands: a flat burst on the wet ground, and light that runs off along it.
    const w=(9+13*struck),R=dice(seed,800+ba);
    for(let y=-5;y<=6;y++)for(let x=-ceil(w);x<=w;x++){const d=hypot(x/w,y/(w*.26)),g=grain((x+40)*6+ba*31,y*9);if(d<.45+.55*g)dot(out,OX+S.x1+x,OY+y,C[d<.3?7:d<.5?6:d<.7?4:2],d<.7?1:.7);}
    for(let i=0;i<5;i++){const s=i%2?1:-1;let x=S.x1+s*w*.6,y=R.in(-1,3);const pts=[[x,y]];for(let j=0;j<4;j++){x+=s*R.in(4,10)*struck;y=clamp(y+R.in(-3,3.4),-3,9);pts.push([x,y]);}stroke(out,pts,0,struck,null);}
  }
  // 5. After it: rings on the wet ground, a breath of steam, sparks that skip.
  const ta=((n-BOLT)%N+N)%N;
  for(const [late,far] of [[0,64],[4,46]]){const s=(ta-late)/17;if(s<=0||s>=1)continue;const R=6+far*(1-(1-s)**2),m=ceil(R*7);for(let i=0;i<m;i++){const a=i/m*TAU;if(grain(i/m*512+S.k,late*9)<.25+.65*s)continue;dot(out,OX+S.x1+R*cos(a),OY+2+R*.19*sin(a),s<.3?C[5]:s<.6?C[3]:RN[2],1-.5*s);}}
  for(const p of S.puffs){const s=(ta-2)/p.life;if(s<=0||s>=1)continue;const X=OX+S.x1+p.x+p.vx*ta,Y=OY-3-p.up*ta*(1-.3*s),r=p.size*(.5+.8*s);for(let y=floor(Y-r);y<=min(OY+2,Y+r);y++)for(let x=floor(X-r);x<=X+r;x++){const d=((x-X)/r)**2+((y-Y)/r)**2;if(d>=1)continue;const g=grain((x-X)*2.6+p.u,(y-Y)*2+p.v+ta*2),q=(1-d)*1.3*g-.95*s;if(q>.2)dot(out,x,y,q>.5?RN[3]:RN[2],q>.5?.5:.3);}}
  for(const p of S.sparks){
    if(ta>=p.life)continue;
    const land=(s)=>{let x=p.vx*s*(1-.012*s),y=p.vy*s+.5*.62*s*s,hit=-2*p.vy/.62;if(p.vy<0&&s>hit){const t=s-hit;y=min(0,.42*p.vy*t+.31*t*t);}return [OX+S.x1+x,OY-1+min(1,y)];},[x,y]=land(ta),[X,Y]=land(max(0,ta-1)),k=ta/p.life;
    line(out,X,Y,x,y,j=>[SP[clamp(floor(k*3+(j<.5?1:0)),0,3)],1]);if(p.fat&&k<.6)dot(out,x+1,y,SP[1]);glow(out,x,y,9,[26,184,230],.34*(1-k));
  }
  for(const p of S.rain)if(p.d===2)drop(p);
  // 6. Light.
  glow(out,OX,OY-244,160,[70,48,192],.05+.17*flash);
  for(const l of lamps){const [x,y,size]=HEAPS[l.h];glow(out,OX+x,OY+y,size*2.6,[88,166,255],.34*l.k);}
  if(struck){
    for(let i=2;i<S.main.length;i+=4){const [x,y]=S.main[i];glow(out,OX+x,OY+y,28+14*struck,[70,98,240],.14*struck);}
    glow(out,OX+S.x1,OY-40,150,[90,98,240],.3*struck);glow(out,OX+S.x1,OY-4,44,[158,216,255],.4*struck,.6);glow(out,OX+S.x0,BASE,130,[88,166,255],.2*struck);
    for(let i=0;i<sheath.length;i++)if(sheath[i]){const v=out.light[i],k=sheath[i]===1?0:sheath[i];out.light[i]=round((v&255)*k)|round((v>>>8&255)*k)<<8|round((v>>>16&255)*k)<<16;}
  }
  soften(out,24);
  return out;
}
