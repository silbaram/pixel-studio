// A second drawing of impacts/bullet-impact, twice as fine, from its own code: nothing is scaled up from the old frames.
// Kept from the original: the bullet strikes a wall on the right in the first frame, a half star open to the left with
// the spikes the seed gives it, sparks thrown back in a cone, grit dust and a wisp of smoke, chips that fall, bounce
// once and settle, a pock mark that cools to soot and fades; violet stone, white, gold, orange, red; 42 frames.
// New: the wall is broken, not only marked: a ragged bowl of bared stone with a hot hole and cracks that run from it,
// that cools from its edge inward. What comes off it has weight or has none. Dust is thin powder: it shoots out as a
// bowl, stops within a hand's breadth, hangs and thins as it rises; stones leave slower, turn over, fall in arcs, knock on the floor and
// lie; powder goes on trickling down the wall below the hole. The sparks are few, thin and the first to go.
import {Relief,block,chain,clamp,dice,grain,keep,mix,smooth,turn} from '../remake-1/relief-forge.js';
import {over,ramp} from '../remake-2/quiet-ink.js';

const W=304,H=200,OX=232,OY=168,LAST=42,HIGH=48,BACK=Math.PI-.08,{sin,cos,floor,ceil,round,min,max,abs,hypot,atan2,exp,sqrt,imul,PI}=Math,TAU=PI*2;
const FIRE=ramp('#2c0d10 #4a1712 #8a1d18 #c9281f #e23c1d #f2561d #ff8a2a #ffb545 #ffe26b #fff3a6 #ffffff'),fire=v=>FIRE[clamp(round(v),0,10)];
const STONE=ramp('#130f1b #211a30 #342b49 #483e64 #5b5079 #74698f #948aaa #b9b1c8'),SOOT=ramp('#0d0a12')[0],glowing=ramp('#4a2430 #8a3a30 #d06a34 #ffa850 #ffd98a');
const MIST=ramp('#3f3757 #5b5277 #7b7196 #9b92b0 #bbb4c8 #dcd7e2');
const MATS=[null,
  {ramp:ramp('#342d48 #494161 #61577a #7b7192 #978eaa #b4adc2 #d2ccdb'),lamp:glowing,base:.24,key:.6,shade:.5,rim:.08,take:.7},
  {ramp:ramp('#130f1b #221a31 #362c4d #4d4269 #665a86 #877ca3 #b3aac5'),lamp:glowing,base:.2,key:.7,shade:.6,rim:.2,take:.9}];
// the dice of the original, so that a seed keeps its star and its cracks
const rolls=seed=>{let s=seed>>>0||1;return (a,b)=>{let t=s=s+0x6d2b79f5>>>0;t=imul(t^t>>>15,t|1);t^=t+imul(t^t>>>7,t|61);return a+(b-a)*((t^t>>>14)>>>0)/4294967296;};};

const plan=keep(seed=>{
  const R=rolls(seed),q=dice(seed,13);
  const star=Array.from({length:9},(_,i)=>{const a=BACK+i/9*TAU+R(-.18,.18),c=cos(a-BACK),L=R(7,10.5)*(1+1.8*max(0,c)**3+.4*max(0,-c)**3),w=R(1.6,2.1);return {a,L:L*2.2*(cos(a)>.2?.25:1),w:w*2.3};});
  const first=[0,1,2].map(()=>[R(-1.2,1.2),2*R(2,4.5)+9]),cracks=[...first,[q.in(1.35,1.75),q.in(14,24)],[-q.in(1.35,1.75),q.in(12,22)]].map(([a,L])=>{
    const pts=[];let x=6+cos(a)*8,y=sin(a)*12,w=a;for(let d=0;d<L;d+=1){if(floor(d)%4===0)w=a+q.in(-.75,.75);x+=cos(w);y+=sin(w);pts.push([x,y,d/L]);}return pts;});
  // light: a bowl of dust that is stopped by the air; the last eight leave the hole late, as a thread of smoke
  const dust=Array.from({length:26},(_,i)=>{const late=i>17,a=PI+(late?q.in(-.2,.2):(i-8.5)/8.5*1.15+q.in(-.1,.1));
    return {late,a,far:late?q.in(3,7):q.in(20,56)*(1-.3*abs(a-PI)),hold:q.in(.32,.46),size:late?q.in(3,4.4):q.in(5.5,9.8),t0:late?4+(i-18)*2.3:q.in(.1,1.3),life:late?q.in(13,17):q.in(14,27),rise:late?q.in(1,1.25):q.in(.12,.46),drift:q.in(-.5,-.1),u:q()*256,v:q()*256,long:q.in(1.3,2)};});
  // heavy: stones, the largest slowest
  const stones=Array.from({length:7},(_,i)=>{const size=[9,7.2,6,5,4.4,3.8,3.4][i],a=PI+[.28,.62,.1,.85,.4,-.1,.66][i]+q.in(-.1,.1),v=[3.4,5.2,7.2,6,8.6,7.8,9.2][i]*q.in(.94,1.06);
    return {size,vx:cos(a)*v,vy:sin(a)*v,y:q.in(-7,7),z:q.in(6,18),shape:block(q,size,{long:q.in(1,1.4),thick:q.in(.7,1.05)}),axis:[q.in(-.4,.4),q.in(-.3,.3),1],at:q()*6.28,spin:q.in(.22,.5),life:q.in(35,40)};});
  const sparks=Array.from({length:13},()=>({a:BACK+(q()+q()-1)*.95,far:q.in(48,128),hold:q.in(.26,.4),t0:q.in(-.2,.9),life:q.in(3.5,8.5),from:q.in(4,12)}));
  const powder=Array.from({length:26},(_,i)=>({x:q.in(-3.4,2),t0:3+i*.85+q.in(0,1.5),pull:q.in(.16,.3),tone:q.in(4,7)}));
  return {star,cracks,dust,stones,sparks,powder,u:q()*256};
});
const FALL=.78;
const drop=(s,t)=>{
  const low=OY-s.size*.55,y0=OY-HIGH+s.y,land=(-s.vy+sqrt(s.vy*s.vy+2*FALL*(low-y0)))/FALL,u=t-land;
  if(u<0)return {x:OX-3+s.vx*t,y:y0+s.vy*t+.5*FALL*t*t,turn:s.spin*t,land};
  const hop=(s.vy+FALL*land)*.3,air=2*hop/FALL,on=min(u,air),rest=max(0,u-air);
  return {x:OX-3+s.vx*(land+.45*on+.9*(1-exp(-rest/2))),y:u<air?low-hop*u+.5*FALL*u*u:low,turn:s.spin*(land+.7*on+1.4*(1-exp(-rest/2))),land};
};

export function render(n,seed=6){
  const f={w:W,h:H,color:new Uint32Array(W*H),light:new Uint32Array(W*H)},t=floor(n);
  if(t<0||t>=LAST)return f;
  const {star,cracks,dust,stones,sparks,powder,u:grains}=plan(seed),X=OX,Y=OY-HIGH,heat=new Float32Array(W*H);
  const put=(x,y,c,a=1)=>{x=floor(x);y=floor(y);if(x>1&&y>1&&x<W-2&&y<H-2&&a>.02)over(f.color,y*W+x,c,min(1,a));};
  const hot=(x,y,v)=>{x=floor(x);y=floor(y);if(x>1&&y>1&&x<W-2&&y<H-2&&v>heat[y*W+x])heat[y*W+x]=v;};
  // painted warmth, so that a pale ground turns orange, not white
  const warm=(x,y,rx,ry,k)=>{for(let j=max(2,floor(y-ry));j<=min(H-3,y+ry);j++)for(let i=max(2,floor(x-rx));i<=min(W-3,x+rx);i++){
    const d=hypot((i+.5-x)/rx,(j+.5-y)/ry);if(d>=1)continue;const q=(1-d*d)**2*k*smooth(0,12,min(i,W-1-i,j,H-1-j));put(i,j,FIRE[6],q);
    const o=j*W+i,l=f.light[o];f.light[o]=min(255,(l&255)+round(80*q))|min(255,(l>>>8&255)+round(27*q))<<8;
  }};
  const flash=[.48,.38,.22,.12,.06,.03][t]??0;if(flash){warm(X-14,Y,66,50,flash);warm(X,Y,20,54,flash*.4);}

  // the pock mark
  const open=[.72,.95][t]??1,fade=1-smooth(LAST-13,LAST-2.5,t),cooling=11.5-t*.36;
  if(fade>0){
    for(const line of cracks)for(const [x,y,k] of line){if(k>(t+.6)/2.4)break;const v=cooling-3.2-4.2*k;put(X+x,Y+y,v>2.4?fire(v):STONE[1],fade*(1-k*.45));if(k<.5&&v<=5)put(X+x+1,Y+y+1,STONE[5],fade*.6);}
    for(let j=-20;j<=20;j++)for(let i=-8;i<=20;i++){
      const x=(i+.5-6)/9.5,y=(j+.5)/14.5,a=atan2(y,x),d=hypot(x,y)/open/(.8+.42*grain(a*22+grains,grains)+.16*(grain(i*13,j*13+grains)-.5));if(d>1.08)continue;
      // bared stone: a hollow, so the side away from the light is the bright one
      const slope=(x*.55+y*.8)*2.1+(grain(i*17+grains,j*17)-.5)*2;
      if(d>.97){put(X+i,Y+j,slope>.2?STONE[6]:STONE[0],fade*.9);continue;}
      const v=cooling+1.6-9.4*d**1.1+(grain(i*19,j*19+grains)-.5)*1.8;
      if(d<.36&&v<6.4)put(X+i,Y+j,v>3.2?fire(v-2):SOOT,fade);
      else if(v>3)put(X+i,Y+j,fire(v),fade);
      else put(X+i,Y+j,STONE[clamp(round((d<.5?1.4:3.7)+slope),1,6)],fade);
    }
    const k=clamp(1-t/26);warm(X+5,Y,22,26,.24*k**1.4);
  }
  // powder that keeps trickling down the face of the wall
  for(const p of powder){const a=t-p.t0;if(a<0)continue;const y=Y+13+p.pull*a*a+a*.8;if(y>OY-2)continue;put(X+p.x,y,STONE[floor(p.tone)],.85);if(a>3)put(X+p.x,y-1,STONE[floor(p.tone)-1],.55);}

  // dust and, late, a thread of smoke: powder, so that what is behind it shows through. All puffs are added up to one thickness, streaked the way it
  // was blown, and painted in four steps
  const thick=new Float32Array(W*H);
  for(const p of dust){
    const a=t+.5-p.t0;if(a<=0||a>=p.life)continue;
    const k=a/p.life,go=1-exp(-p.hold*a),d=4+p.far*go,b=p.size*(p.late?.45+.9*k:.4+.9*go+.45*k),fast=1-go,L=p.late?b*2.4:b*mix(1.15,p.long,fast**.5),w=p.late?-PI/2-.25*sin(p.u+a*.3):p.a,c=cos(w),s=sin(w),x=X-2+cos(p.a)*d+(p.late?1.6*sin(a*.42+t*.1)-.12*a:p.drift*a),y=Y+sin(p.a)*d*.95-p.rise*a,much=smooth(0,p.late?3:.6,a)*(1-smooth(.12,1,k))**1.15*(p.late?.62:1.15),R=ceil(L*1.3);
    for(let j=-R;j<=R;j++)for(let i=-R;i<=R;i++){
      const u=i*c+j*s,v=j*c-i*s,e=hypot(u/L,v/b),px=floor(x)+i,py=floor(y)+j;if(e>=1.25||px<2||py<2||px>X-1||py>OY-2)continue;
      const g=grain(u*mix(4,1.5,fast)+p.u,v*5+p.v)*.65+grain(px*9+t*2,py*9+p.u)*.35,z=(1-e*e)*1.1+(g-.5)*1.5-.12;if(z>0)thick[py*W+px]+=z*much;
    }
  }
  for(let j=2;j<OY-1;j++)for(let i=2;i<=X;i++){
    const z=thick[j*W+i];if(z<.16)continue;const step=z>1.1?3:z>.62?2:z>.34?1:0,lit=clamp((z-thick[(j-3)*W+i-2])*1.6,-1,1.4),near=t<6?hypot(i-X,(j-Y)*.9)/(26+t*6):2;
    put(i,j,MIST[clamp(round(1.8+step*.55+lit*1.5),0,5)],[.3,.48,.66,.82][step]);
    if(near<1)put(i,j,glowing[lit>.3?4:3],.8*(1-near)**1.3*(1-t/6)*min(1,z*1.4)); // the flash shines into it
  }

  // stones and the little they knock out of the floor, under one light
  const r=new Relief(W,H,OX,OY,.28),lamps=t<7?[{x:X-2,y:Y,z:20,reach:58,power:1.5*(1-t/7)}]:[];
  for(const s of stones){
    const a=t+.3;if(a>s.life)continue;const p=drop(s,a);
    r.chunk(s.shape,[p.x-OX,(OY-p.y)/r.c,s.z],chain(turn(...s.axis,s.at+p.turn),turn(1,.3,0,s.at)),{top:2,side:2,tone:.03,rot:smooth(s.life-7,s.life,a)*.95});
    const u=a-p.land;if(s.size>4.8&&u>0&&u<7)for(const g of [-1,1]){const b=s.size*(.4+.35*(1-exp(-u/2)));r.lump(p.x+g*s.size*(.6+1.1*(1-exp(-u/3))),OY-b*.4+s.z*.2,s.z+g*5,b*1.3,b*.75,g*u*.2,{made:1,u:g*40+s.at*30,v:9,scale:2.6,rough:.45,puff:.6,bump:1.5,torn:max(.15,smooth(.2,1,u/7)*1.34),floor:OY+5});}
  }
  r.paint(f.color,MATS,lamps);

  // the half star, pressed flat on the wall: its spikes go back the way the bullet came, two thin ones along the face
  if(t<3){
    const [size,fat,v0,cool]=[[1.1,1.35,12.4,5],[1.5,.85,10.6,6.2],[1.7,.36,7.8,4.4]][t];
    for(const s of [...star,{a:-PI/2-.05,L:27,w:2.4},{a:PI/2+.05,L:23,w:2.4}]){const L=s.L*size,w=s.w*fat,c=cos(s.a),d=sin(s.a),R=ceil(L+3);
      for(let j=-R;j<=R;j++)for(let i=-R;i<=R;i++){const e=(i+.5)*c+(j+.5)*d;if(e<0||e>L)continue;const k=e/L,h=max(.5,w*(1-k)**1.4*min(1,.6+e/12)),q=abs((j+.5)*c-(i+.5)*d)/h;if(q<=1)hot(X-1+i,Y+j,v0-cool*k**1.3-(h>1?2.4*q*q:0));}}
    const R=[10,8,4][t];for(let j=-R;j<=R;j++)for(let i=-R;i<=R*.5;i++){const d=hypot(i>0?i*2:i,j)/R;if(d<1)hot(X-1+i,Y+j,v0-2.2*d*d);}
  }
  for(let j=2;j<H-2;j++)for(let i=2;i<W-2;i++){
    const o=j*W+i,v=heat[o];if(v>0){put(i,j,fire(max(1.6,v)));continue;}
    const near=max(heat[o-1],heat[o+1],heat[o-W],heat[o+W]);if(near>4.6)put(i,j,FIRE[near>8.6?4:near>6?3:2],.9);
  }
  // sparks: few, thin, straight, and gone before the first stone is down
  for(const s of sparks){
    const a=t+.6-s.t0;if(a<=0||a>=s.life)continue;
    const k=a/s.life,at=g=>{const d=s.from+s.far*(1-exp(-s.hold*max(0,g)));return [X-2+cos(s.a)*d,Y+sin(s.a)*d+.05*g*g];},v=10.8-6.6*k**1.2;let px=-1,py=-1;
    for(let i=0;i<=34;i++){const e=i/34,[x,y]=at(a-1.4*(1-e)),ix=floor(x),iy=floor(y);if(ix===px&&iy===py||y>OY-3)continue;px=ix;py=iy;put(ix,iy+1,FIRE[1],.5);put(ix,iy,fire(v-4.6*(1-e)));}
  }
  return f;
}
