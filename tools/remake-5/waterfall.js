// A river that slides out between rocks, bends over the stone lip as one thick glassy tongue and gathers speed:
// it is drawn thin, parts into strands, whitens with air and breaks into falling heads with long tails. Below it
// churns up in heaps of foam, throws spray, breathes mist, and drives rings over a dark pool. Drawn for twice the
// density of cells. A loop of 60 frames of a thirtieth of a second: every clock here turns a whole number of times.
import {Relief,block,chain,clamp,dice,glow,grain,keep,mix,smooth,turn} from '../remake-1/relief-forge.js';
import {dot,over,ramp} from '../remake-2/quiet-ink.js';
import {breathe,settle} from '../remake-3/refined-air.js';
import {soften} from '../remake-3/vapor-ink.js';

const W=288,H=272,OX=144,OY=236,T=60,LIP=OY-184,RX=112,RY=22,PY=OY+4,TAU=Math.PI*2,{sin,cos,floor,ceil,max,min,abs,PI,sqrt,exp,hypot}=Math;
const C=ramp('#0a1630 #123063 #1b5596 #2a7fc4 #45a9e3 #86d3f5 #cdf1ff #ffffff'),FOAM=ramp('#1b5596 #2a7fc4 #45a9e3 #86d3f5 #b2e5fb #dcf5ff #ffffff #ffffff');
const DRY=ramp('#141219 #221f2b #34303f #4a4558 #5a556a #6e687e #8a8498 #a7a1b2'),WET=ramp('#0f111c #191c2c #262a3e #353b54 #485573 #5f7b9c #86b4d2 #cdf1ff');
const mats=[null,{ramp:DRY,base:.2,key:.6,shade:1,rim:.16},{ramp:WET,base:.1,key:.56,shade:1,rim:.2},{ramp:FOAM,base:.4,key:.52,shade:.55,rim:.14}],SUN=[-.52,-.7,.48];
// Falling: how deep a thing is after `s` frames below the lip, and how long it takes to get so deep.
const V0=2.6,G=1.5,deep=s=>V0*s+.5*G*s*s,late=d=>(-V0+sqrt(V0*V0+2*G*max(0,d)))/G,LAND=late(180);

const setup=keep(seed=>{
  const R=dice(seed,81),strands=[],heads=[],boils=[],spray=[],air=[],rings=[],fine=[],k=R()*256;
  // Strands: [where on the lip, half as wide, how far it wanders out, how much water]. The thickest falls left of the middle.
  for(const [x,w,out,much] of [[-19,7.5,-5,.8],[-8.5,9.5,-2,1.15],[3.5,8,1.5,1],[13.5,7,4,.85],[21.5,5,9,.62],[-25,3,-10,.5]])strands.push({x:x+R.in(-1.2,1.2),w:w*R.in(.92,1.08),out:out+R.in(-1.5,1.5),much,u:R()*256,v:R()*256,sway:R.in(2.6,4.6)});
  // Heads: clots of white water that run ahead, each with its tail. Three clocks, all of which fit the loop.
  for(let i=0;i<96;i++)heads.push({s:floor(R()*6),off:R.in(-.85,.85),every:[20,20,30][i%3],at:R()*60,r:R.in(1.1,3.1),from:R.in(1.5,7),tail:R.in(1.3,3.2),c:R(),free:R()<.22?R.in(.25,1)*(R()<.5?-1:1):0});
  for(let i=0;i<40;i++){const side=i%2?1:-1,every=[20,30,30,60][i%4];boils.push({x:R.in(-27,27),out:side*R.in(5,26),up:R.in(3,15),size:R.in(4.6,9.6)*(every===60?1.12:1),every,at:R()*60,z:R.in(-16,30),long:R.in(1,1.35),u:R()*256,v:R()*256});}
  for(let i=0;i<72;i++){const every=[30,20,60][i%3],side=R()<.5?-1:1;spray.push({x:side*R.in(0,30),vx:side*R.in(.3,3.4),vy:-R.in(2.6,8.6),g:R.in(.42,.56),z:R.in(-5,16),every,at:R()*60,fat:R()<.3,ring:i%4===0});}
  for(let i=0;i<17;i++){const side=i%2?1:-1;air.push({x:side*R.in(0,34),out:side*R.in(18,64),up:R.in(16,58),size:R.in(13,24),at:R()*60,every:60,u:R()*256,v:R()*256});}
  for(let i=0;i<34;i++){const side=R()<.5?-1:1;fine.push({x:side*R.in(4,34),out:side*R.in(6,48),up:R.in(24,84),at:R()*60,every:[60,30][i%2],w:R()*TAU,c:R()<.4?7:6});}
  for(let i=0;i<9;i++)rings.push({x:(i%2?1:-1)*R.in(44,88),y:R.in(-9,13),at:R()*60,far:R.in(7,14)});
  return {k,strands,heads,boils,spray,air,fine,rings,rock:stone(seed)};
});

// The rock never moves: broken blocks piled left and right of a notch, a sill under the water, and stones at the foot.
function stone(seed){
  const R=dice(seed,83),f=new Relief(W,H,OX,OY,.16),near=new Relief(W,H,OX,OY,.16),out={color:new Uint32Array(W*H),wet:new Uint8Array(W*H),front:new Uint8Array(W*H)};
  const set=(x,y,size,z,o={})=>{const cut=[block(R,size,{sides:6+floor(R()*3),long:o.long??R.in(1,1.3),thick:o.thick??R.in(.7,1.05),taper:R.in(.55,.85)}),[x,(OY-y)/f.c,z],chain(turn(R.in(-.5,.5),R.in(-.3,.3),1,o.tip??R.in(-.75,.75)),chain(turn(1,0,R.in(-.4,.4),o.tip!==undefined?0:R.in(.1,.75)),turn(0,1,0,R()*TAU))),{top:o.wet?2:1,side:o.wet?2:1,tone:o.tone??0,ground:false}];f.chunk(...cut);if(o.near)near.chunk(...cut);};
  // Behind and under the lip.
  set(-6,LIP-3,30,-46,{long:1.5,thick:.55,tone:-.2,tip:.02});set(16,LIP+2,24,-40,{long:1.5,thick:.6,tone:-.22,tip:-.05});
  for(const [x,y,s] of [[-22,9,13],[-4,12,15],[13,10,13],[25,7,10]])set(x,LIP+y,s,-24,{wet:true,thick:.9,tone:-.16});
  // The big pile on the left, the smaller one on the right; they lean on each other and get smaller outward.
  for(const [x,y,s,z] of [[-52,-9,25,-14],[-39,-13,16,2],[-66,3,18,0],[-46,7,17,10],[-78,13,11,8],[-58,16,12,16],[-34,3,10,18],[-88,18,6,10],[-70,20,7,18]])set(x+R.in(-1.5,1.5),LIP+y,s*1.04,z,{near:z>=2});
  for(const [x,y,s,z] of [[46,-5,18,-12],[36,-8,11,2],[57,4,13,2],[43,8,13,12],[67,12,8,8],[33,4,8,18],[53,14,7,16]])set(x+R.in(-1.5,1.5),LIP+y,s*1.04,z,{near:z>=2});
  // Stones the water breaks on.
  for(const [x,y,s,z] of [[-43,1,10,14],[-53,3,6,20],[41,0,9,12],[50,3,5.5,18],[-33,6,6,30]])set(x,OY+y,s,z,{wet:true});
  f.paint(out.color,mats,[],SUN);
  // Wet where the water passes, and moss-dark cracks along the seams.
  for(let y=1;y<H-1;y++)for(let x=1;x<W-1;x++){
    const i=y*W+x;if(!f.made[i])continue;
    if(near.made[i]&&near.z[i]>=f.z[i]-.5)out.front[i]=1;
    const wet=abs(x+.5-OX)<37+5*grain(y*4,30)&&y<OY-60;if(wet)out.wet[i]=1;
    if(wet&&f.made[i]===1){const L=f.nx[i]*SUN[0]+f.ny[i]*SUN[1]+f.nz[i]*SUN[2];out.color[i]=WET[clamp(floor((.1+.56*max(0,L)+f.tone[i])*8),0,6)];}
    const g=grain(x*1.9+40,y*1.5),h=grain(x*1.9+42,y*1.5+2);
    if(abs(g-.5)<.022&&grain(x*.8,y*.8)>.5)out.color[i]=(wet?WET:DRY)[0];else if(abs(h-.5)<.02&&grain(x*.8,y*.8)>.52)out.color[i]=(wet?WET:DRY)[5];
    if(y>OY-20&&f.made[i]===2)out.wet[i]=2;
  }
  return out;
}
const turnOf=(p,n)=>{const s=((n+p.at)%p.every+p.every)%p.every;return s;};

export function render(n,seed,ledge=true){
  n=((floor(n)%T)+T)%T;
  const S=setup(seed),out={w:W,h:H,color:new Uint32Array(W*H),light:new Uint32Array(W*H)},ph=n/T,flow=n*256/60;
  // 1. The pool: see-through and dark; rings run out from the fall as real slopes, lit on the side that leans to the light.
  for(let y=ceil(PY-RY);y<PY+RY;y++)for(let x=OX-RX;x<OX+RX;x++){
    const X=x+.5-OX,Y=(y+.5-PY)/.196,r=hypot(X,Y),q=r/RX,a=Math.atan2(Y,X)/TAU+.5,rough=grain(a*512+S.k,r*.7),edge=q+.05*grain(a*768,S.k)-.03;
    if(edge>=1)continue;
    over(out.color,y*W+x,edge>.9?C[1]:C[q<.34?2:rough>.55?1:0],edge>.94?.34:edge>.86?.56:.76);
    // Four crests at a time; each is broken, and the farther out the more.
    const wave=(r+3.4*sin(a*TAU*3+S.k)+3*(rough-.5))/25-ph*4,s=wave-floor(wave),weak=smooth(.3,1,q),torn=grain(a*1024+S.k*2,r*1.6);
    if(r>26&&torn>.1+.6*weak){
      if(s<.13)over(out.color,y*W+x,C[s<.055&&weak<.55?6:weak<.7?5:4],1-.55*weak);else if(s<.24)over(out.color,y*W+x,C[3],.62-.4*weak);else if(s>.86)over(out.color,y*W+x,C[0],.42);
    }
    // The fall in the water, broken by the chop.
    if(abs(X)<33-(y-PY)*.5&&y>PY+3){const g=grain(X*1.7+S.k,(y-PY)*15-flow*2);if(g>.66+.012*(y-PY))over(out.color,y*W+x,C[g>.86?5:4],.6);}
  }
  for(const p of S.rings){const s=turnOf({at:p.at,every:60},n)/60,R=2+p.far*s,m=ceil(R*6);if(s>.75)continue;for(let i=0;i<m;i++){const a=i/m*TAU;if(grain(i/m*256+p.at*4,20)<.25+.7*s)continue;dot(out,OX+p.x+R*cos(a),PY+p.y+R*.196*sin(a),C[s<.3?5:4],.8-.6*s);}}
  // 2. Mist that hangs behind the fall.
  const mist=(front)=>{const air=new Float32Array(W*H);S.air.forEach((p,i)=>{if((i%5<2)!==front)return;const s=turnOf(p,n)/p.every,go=1-(1-s)**2;breathe(air,W,H,OX+p.x+p.out*go,OY-8-p.up*go,p.size*(.6+.9*s),p.size*(.55+.7*s),1.06*smooth(0,.16,s),p.u,p.v+s*26,smooth(.12,.98,s));});settle(out,air,[C[4],C[5],C[6]]);};
  mist(false);
  // 3. Rock.
  // Without the upper ledge, leave the stones at the foot and clear the occlusion mask.
  const rock=ledge?S.rock:{...S.rock,front:new Uint8Array(W*H)};
  if(ledge)for(let i=0;i<rock.color.length;i++)if(rock.color[i]&&rock.wet[i]!==2)out.color[i]=rock.color[i];
  // A thin film slips down the wet stone beside the notch.
  if(ledge)for(let y=LIP-8;y<LIP+34;y++)for(let x=OX-46;x<OX+46;x++){const i=y*W+x;if(rock.wet[i]!==1||!rock.color[i])continue;if(rock.front[i])continue;const g=grain(x*5.5+S.k,y*3-flow*2);if(g>.8&&grain(x*4,S.k)>.45)out.color[i]=C[g>.92?6:g>.86?5:3];}
  // 4. The water. Its thickness is gathered strand by strand, then shaded as one body.
  const x0=OX-52,w=104,h=OY-LIP+26,top=LIP-17,much=new Float32Array(w*h),pale=new Float32Array(w*h),bend=x=>LIP-1+2.2*sin(x*.12+S.k)+6*(grain(x*2.2+S.k,12)-.5)+x*x*.006;
  const middle=(p,s,d)=>p.x+(p.out*(d/180)**1.25)+p.sway*(1.7*grain(p.u+s*4.267-flow,p.v)-.85+1.1*sin(s*.52-ph*TAU*2+p.v))*smooth(2,110,d);
  for(const p of S.strands)for(let j=0;j<h;j++){
    const y=top+j+.5,d=y-LIP,s=d>0?late(d):d*.42,go=smooth(0,150,d);
    // It narrows as it speeds up, swells and thins in beats that fall with it, and frays at last.
    const beat=grain(p.v+s*4.267-flow,p.u+90),beat2=grain(p.u+s*8.533-flow*2,p.v+40),half=p.w*(d<0?1.12+.012*-d:1.1-.42*smooth(0,60,d)+.3*smooth(95,180,d))*(1+(beat-.5)*(.18+.75*go)+(beat2-.5)*.4*go)+(d<0?1.4:0),mid=d<0?p.x*(1+.007*d):middle(p,s,d);
    for(let i=max(0,floor(OX+mid-half-x0));i<=min(w-1,OX+mid+half-x0);i++){
      const u=(x0+i+.5-OX-mid)/half;if(abs(u)>=1)continue;
      const cut=grain((x0+i)*3.1+p.u,s*8.533-flow*2+p.v),t=sqrt(1-u*u)*p.much*(1-.5*go*smooth(.45,.05,cut));
      much[j*w+i]+=t*(1-.75*max(0,cut<.3?go*.9:0));pale[j*w+i]=max(pale[j*w+i],go*cut*t);
    }
  }
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){
    const m=much[j*w+i],x=x0+i,y=top+j;
    if(m<.16||y>=OY+3||rock.front[y*W+x])continue;
    const X=x+.5-OX,lip=bend(X),d=y+.5-lip,at=y*W+x;
    if(d<0){
      // On the stone: a sheet seen from just above, wrinkled along its way, darker toward the back.
      const back=-15+4*grain(X*3+S.k,70)+abs(X)*.05,v=d/back;if(d<back||(!ledge||rock.wet[at]!==1)&&abs(X)>30)continue;
      const g=grain(X*2.6+S.k+8*sin(d*.2),d*7-flow*2+30),g2=grain(X*5+9,d*11-flow*3);
      out.color[at]=C[v<.2?(g>.45?6:5):g>.8?6:g+g2*.3>.78?5:v<.6?(g>.4?4:3):g>.5?3:2];continue;
    }
    const s=late(d),L=much[j*w+max(0,i-1)]-much[j*w+min(w-1,i+1)],go=smooth(4,150,d),glass=1-smooth(3,46,d);
    // Long threads in the glass, clots further down; both ride with the water, so they stretch as it speeds up.
    const thread=grain(X*4.6+S.k+4*sin(s*.5-ph*TAU),s*4.267-flow+60),clot=grain(X*2.7+S.k*2,s*8.533-flow*2),roll=exp(-((d-3.5)**2)/16);
    const fibre=grain(X*10.5+S.k*3,s*4.267-flow+20);
    let v=.3-.5*L+.16*(m-.8)+.34*(thread-.5)+.34*(fibre-.5)*(.4+.6*go)+.6*go*(clot-.38)+.34*pale[j*w+i]*go-.2*glass*(1-roll)+.5*roll*(.45+.8*grain(X*3.4+S.k,flow+20));
    if(m<.36)v=max(v,.42+.2*go);
    const tone=clamp(floor(v*7.2+.9),1,7),thin=clamp((m-.16)*2.2+.42+.3*roll);
    over(out.color,at,C[tone],tone>=5?1:min(1,thin*(1-.12*glass)));
  }
  // 5. Heads that run ahead of the sheet, round below and drawn out behind.
  for(const q of S.heads){
    const p=S.strands[q.s],s=q.from+turnOf(q,n);
    if(s>=LAND)continue;
    const born=smooth(q.from,q.from+3,s),d=deep(s);
    const place=s=>{const d=deep(s);return [OX+middle(p,s,d)+q.off*p.w*(1-.3*smooth(0,60,d)+.25*smooth(95,180,d))+q.free*max(0,s-2),LIP+d];},[x,y]=place(s),[X,Y]=place(max(.2,s-q.tail*(.35+.65*born))),m=ceil(max(1,y-Y));
    for(let i=0;i<=m;i++){
      const k=i/m,r=q.r*born*(q.free?.6:1)*(k<.86?.22+.78*k**1.5:sqrt(max(0,1-((k-.86)/.16)**2))),cx=mix(X,x,k)+.8*sin(k*4+q.at)*(1-k),yy=Y+(y-Y)*k;
      if(yy>OY-2)break;
      for(let a=-r;a<=r;a+=1){const lit=a<-r*.15;if(rock.front[floor(yy)*W+floor(cx+a)])continue;dot(out,cx+a,yy,C[max(3,(k>.66?(lit||r<1.2?7:6):k>.3?(lit?6:5):lit?5:4)-(d<34?2:d<64?1:0))],k<.2?.4:k<.45?.7:1);}
    }
  }
  // 6. The foot: heaps of foam that well up, roll outward and sink, in one relief with the stones.
  const f=new Relief(W,H,OX,OY,.16);
  for(const p of S.boils){
    const s=turnOf(p,n)/p.every,b=p.size*sin(PI*min(1,s*1.02))**.6,go=1-(1-s)**1.7;
    if(b<1.4)continue;
    const [x,y,z]=f.view(p.x+p.out*go,b*.35+p.up*sin(PI*min(1,s*1.25))*(1-abs(p.x)/60),p.z);
    f.lump(x,y,z,b*p.long,b*.92,.2*sin(p.at),{made:3,u:p.u,v:p.v,scale:2.1,across:1.1,rough:.42,puff:.7,bump:1.7,fray:1.5,torn:.1+1.05*smooth(.42,1,s),tone:.06-.16*s,floor:ceil(PY+p.z*.17+2)});
  }
  const body=new Uint32Array(W*H);f.paint(body,mats,[],SUN);
  for(let i=0;i<body.length;i++){if(rock.wet[i]===2&&rock.color[i])out.color[i]=rock.color[i];if(body[i])out.color[i]=body[i];}
  // Foam that spreads on the pool, open like lace, and is carried off with the rings.
  for(let y=PY-10;y<PY+15;y++)for(let x=OX-76;x<OX+76;x++){
    const X=x+.5-OX,Y=(y+.5-PY)/.2,r=hypot(X,Y);if(r<20||r>76||body[y*W+x]||rock.wet[y*W+x]===2)continue;
    const a=Math.atan2(Y,X)/TAU+.5,g=grain(a*768+S.k,r*3.1-flow),lace=1-abs(g*2-1),k=(r-20)/56;
    if(lace>.66+.42*k&&r<74)over(out.color,y*W+x,C[k<.35?7:k<.65?6:5],.9-.5*k);
  }
  // 7. Spray: thrown clear, it falls back and marks the water.
  for(const p of S.spray){
    const s=turnOf(p,n),ly=OY+p.z*.2,at=s=>[OX+p.x+p.vx*s,OY-10+p.vy*s+.5*p.g*s*s],end=(-p.vy+sqrt(p.vy*p.vy+2*p.g*(ly-OY+10)))/p.g;
    if(s<end){const [x,y]=at(s),[X,Y]=at(max(0,s-.8));dot(out,X,Y,C[4],.7);dot(out,x,y,C[s<end*.5?7:6]);if(p.fat){dot(out,x+1,y,C[6]);dot(out,x,y+1,C[5]);dot(out,x+1,y+1,C[4]);}}
    else if(p.ring&&s<end+8){const q=(s-end)/8,R=1.5+6*q,[x]=at(end);for(let i=0;i<R*6;i++){const a=i/(R*6)*TAU;dot(out,x+R*cos(a),ly+R*.2*sin(a),C[q<.4?6:4],1-q*.7);}}
  }
  // 8. Mist before it, and the finest drops, which hang.
  mist(true);
  for(const p of S.fine){const s=turnOf(p,n)/p.every;if(s<.04||s>.92)continue;const go=1-(1-s)**1.6;dot(out,OX+p.x+p.out*go+2.4*sin(p.w+s*7),OY-14-p.up*go+8*s*s,C[s<.5?p.c:5],s<.6?1:.6);}
  // 9. Light: where it bends, where it lands; the same all through but for one slow swell.
  glow(out,OX,LIP+2,56,[69,169,227],.17);
  for(let i=0;i<4;i++)glow(out,OX,LIP+36+i*36,50,[69,169,227],.07);
  glow(out,OX,OY-10,76,[134,211,245],.27+.03*sin(ph*TAU*2));glow(out,OX,PY+4,100,[42,127,196],.14,.6);
  soften(out,20);
  return out;
}
