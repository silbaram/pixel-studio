// A second drawing of status/burning, twice as fine, from its own code: nothing is scaled up from the old frames.
// Kept from the original: someone (who is not drawn) burns at the back of the head, at both hips and the shoulder; twice in
// thirty-six frames it flares, the body flashes, scorch marks eat into the clothes and cool; sparks and thin smoke are carried
// off to the left, a warm light on the floor; the colours, the places, the sizes.
// New: the flames are one hot stream. Every spot of the outline lets go of hot air that climbs, thins and cools, so tongues
// join, split and tear off. A flare starts at the hot spots, runs along the outline to the arms and legs, shoots up and sinks
// back. What it throws off moves by its weight: heavy sparks fly their own arc and fall, light embers follow the draught, and
// the smoke comes late, is braked at once and swells.
// `halves` gives what is behind the body and what is in front of it apart; `render` puts the one over the other.
import {clamp,dice,grain,keep,smooth} from '../remake-1/relief-forge.js';
import {over,ramp} from '../remake-2/quiet-ink.js';

const W=144,H=160,LOOP=36,TICK=18,CX=72,FEET=140,TALL=76,TOP=64,{sin,cos,floor,ceil,round,min,max,abs,hypot,sqrt,exp,PI}=Math,TAU=PI*2;
const FIRE=ramp('#4a1712 #8a1f17 #c9281f #f2561d #ff8a2a #ffc23d #ffe26b #fff3a6 #ffffff'),fire=v=>FIRE[clamp(round(v),0,8)];
const CHAR=ramp('#120c0a #2a1a14 #4a2c1c');
const SMOKE=ramp('#2b2732 #423d4c #5b5566 #7f788b #aaa3b4'),smoke=v=>SMOKE[clamp(round(v),0,4)];
// the light it gives, taken from its own ink; hardly any blue in it, so it does not bleach a pale ground
const LAMP=[(FIRE[4]&255)*.42,(FIRE[4]>>>8&255)*.27,(FIRE[4]>>>16&255)*.12];
const wrap=(v,m)=>((v%m)+m)%m;
// the outline of the one who burns: first and last cell of every second row, from the head down
const BODY='lnkojpjpjqjqjphrgsgtgtgsfrfrfreqeqeqfrfrfsgshththtisititjtititisisisishuhviu',L=j=>2*(BODY.charCodeAt(j*2)-97)-24,E=j=>2*(BODY.charCodeAt(j*2+1)-97)-23;
const within=(x,y)=>{const j=y>>1;return y>=0&&j<38&&x>=L(j)&&x<=E(j);};

// where it burns, from the head down: place, how strongly between the flares, how many frames later a flare gets there, how
// strongly it takes, and whether that is before the body
const SPOTS=[
  [-4,3,1,0,1,0],[0,0,.75,1,.9,0],[-6,9,.35,1.5,.8,0],[4,1,0,2.5,.55,0],
  [-11,17,.42,1,.85,0],[-14,26,0,3,.75,0],[-16,33,.2,3,.7,0],[-13,43,.25,1,.7,0],
  [13,18,.3,2,.7,0],[14,24,0,3,.6,0],[12,38,0,2.5,.6,0],
  [-11,48,.85,0,.9,1],[-6,51,.3,1,.6,1],[2,50,.22,2,.5,1],[8,49,.4,1,.6,1],[14,49,1,0,1,1],[15,56,.35,1.5,.8,0],
  [-8,60,.12,3,.75,0],[-8,70,0,4.5,.6,0],[14,64,.1,3,.7,0],[15,72,0,5,.55,0],[3,64,0,3.5,.42,1],
];
const flare=u=>{u=wrap(u,TICK);return u<1?.55+.45*u:exp(-(u-1)*.25);};

const plan=keep(seed=>{
  const q=dice(seed,113),lively=Array.from({length:SPOTS.length},()=>[q()*TAU,q()*TAU]);
  const hot=[0,1,4,11,15,15,11,0],from=i=>{const [x,y,,,,z]=SPOTS[hot[i%hot.length]];return {x:x+q.in(-3,3),y:y-q.in(1,5),z};};
  return {
    u:q()*256,
    // a breath of hot air from every spot in every frame
    airs:SPOTS.flatMap(([x,y,base,late,take,z],i)=>Array.from({length:LOOP},(_,at)=>{const s=base*(.72+.2*sin(at/LOOP*TAU*3+lively[i][0])+.13*sin(at/LOOP*TAU*5+lively[i][1]))+take*flare(at-late)*(.85+.3*q());return {at,z,s,x:x+q.in(-2.2,2.2),y:y+q.in(-1,2),life:4.5+8.5*s*q.in(.8,1.15),up:q.in(1.5,2)+.75*s,r:2.3+2.5*s,ph:q()*TAU,side:q.in(-.22,.22)};})).filter(p=>p.s>.14),
    embers:Array.from({length:24},(_,i)=>({...from(i),at:(i+q())/24*LOOP,vx:q.in(-1.1,.5),up:q.in(1.7,3.7),life:q.in(15,28),ph:q()*TAU,sway:q.in(1,3),big:i%4===0})),
    sparks:[0,1].flatMap(k=>Array.from({length:17},(_,i)=>{const a=-PI/2+q.in(-1.15,1.15),v=q.in(3.2,6.6);return {...from(i),at:k*TICK+q.in(0,2.4),vx:cos(a)*v,vy:sin(a)*v,life:q.in(9,17),big:i%4===0};})),
    // smoke all the time, most of it five frames after a flare
    puffs:[[-5,-13,1,1],[-15,24,2,.62],[15,26,2,.55]].flatMap(([x,y,step,k],j)=>Array.from({length:LOOP/step},(_,i)=>{const at=i*step+q.in(-.4,.4),s=k*(.4+.75*flare(at-5));return {at,x:x+q.in(-1.8,1.8)+3*sin(at/LOOP*TAU*2+j*2),y:y-9*flare(at-4)+q.in(-2,2),up:q.in(18,25)+(j?9:0),life:q.in(22,33)*(.75+.25*k),r:q.in(3.6,5.2)*(.7+.3*k),lean:q.in(.85,1.15),s};})),
    burns:[[[-1,48,9.5],[9,54,7.5]],[[3,60,9],[-9,40,7.5]]].map(k=>k.map(([x,y,r])=>({x:x+q.in(-3,3),y:y+q.in(-3,3),r:r*q.in(.9,1.15),u:q()*256}))),
  };
});

const hot=[0,1].map(()=>new Float32Array(W*H)),thick=new Float32Array(W*H),young=new Float32Array(W*H);
export function halves(n,seed=3){
  const t=wrap(floor(n),LOOP),P=plan(seed),a=t%TICK,tick=floor(t/TICK),now=flare(a);
  const make=()=>({w:W,h:H,color:new Uint32Array(W*H),light:new Uint32Array(W*H)}),back=make(),front=make(),glow=new Float32Array(W*H);
  const put=(f,x,y,c,k=1)=>{x=floor(x);y=floor(y);if(x>1&&y>1&&x<W-2&&y<H-2&&k>.03)over(f.color,y*W+x,c,min(1,k));};
  const shine=(x,y,r,power,wide=1)=>{
    for(let j=max(1,floor(y-r));j<=min(H-2,ceil(y+r));j++)for(let i=max(1,floor(x-r*wide));i<=min(W-2,ceil(x+r*wide));i++){const q=((i+.5-x)/wide)**2+(j+.5-y)**2;if(q<r*r){const k=1-sqrt(q)/r,o=j*W+i;glow[o]=max(glow[o],k*k*power);}}
  };
  const beside=(x,y,z=1)=>!z||y<TOP+18&&within(floor(x)-CX,floor(y)-TOP)?back:front;
  const rim=(x,y)=>min(1,min(x,W-1-x,y)/14);

  // ---- the smoke: late, slow, wide; still warm from below while it is young
  thick.fill(0);young.fill(0);
  for(const p of P.puffs){
    const s=wrap(t-p.at,LOOP);if(s>=p.life)continue;const k=s/p.life,x=CX+p.x-(.16*s+.011*s*s)*p.lean,y=TOP+p.y-p.up*(1-exp(-s*.085))-.34*s,r=p.r*(.6+1*smooth(0,.8,k)),d=smooth(0,.16,k)*(1-smooth(.35,1,k))*p.s;
    for(let j=max(3,floor(y-r));j<=min(H-4,y+r);j++)for(let i=max(3,floor(x-r));i<=min(W-4,x+r);i++){const q=1-((i+.5-x)**2+(j+.5-y)**2)/r/r;if(q>0){const o=j*W+i,v=q*q*d;thick[o]+=v;young[o]+=v*(1-k);}}
  }
  for(let y=3;y<H-3;y++)for(let x=3;x<W-3;x++){
    const o=y*W+x,d=thick[o];if(d<.05)continue;
    const g=grain(x*3+P.u+9*sin(y*.08+t/LOOP*TAU),y*4+t*256/LOOP),e=grain(x*8+14*sin(y*.1),y*7.1+t*256/LOOP+P.u),v=min(1.1,d)*(.3+.65*g+.75*e)-.17;if(v<=0)continue;
    const fresh=young[o]/d,lit=(thick[o+W+1]+thick[o+1]+thick[o+W]-thick[o-W-1]-thick[o-1]-thick[o-W])*1.1+e-.5;
    put(back,x,y,fresh>.72&&lit<-.12?FIRE[fresh>.82?1:0]:smoke(1.9+clamp(lit,-1,1.4)+.5*fresh),(v<.1?.24:v<.24?.4:v<.45?.54:.64)*rim(x,y));
  }

  // ---- the flames: every breath of air adds its heat, and grain that climbs with it tears the edge into tongues
  hot[0].fill(0);hot[1].fill(0);
  for(const p of P.airs){
    const s=wrap(t-p.at,LOOP);if(s>=p.life)continue;const k=s/p.life,x=CX+p.x+p.side*s-.02*s*s+sin(s*.55+p.ph)*1.2*k,y=TOP+p.y-p.up*s-.055*s*s,r=p.r*(1-.62*k)*(s<1?.8:1)*(p.z?.8:1),v=(1-k)**.8*(.42+.3*p.s),B=hot[p.z];
    for(let j=max(3,floor(y-r*1.3));j<=min(H-4,y+r*1.3);j++)for(let i=max(3,floor(x-r));i<=min(W-4,x+r);i++){const q=1-((i+.5-x)/r)**2-((j+.5-y)/r/1.3)**2;if(q>0)B[j*W+i]+=q*v;}
  }
  for(let i=0;i<SPOTS.length;i++){const [x,y,base,late,take]=SPOTS[i],s=base*.55+take*.8*flare(t-late);if(s>.08)shine(CX+x,TOP+y-4,11+11*s,.75*s);}

  // ---- the body: lit by what burns on it, and at each flare for a moment all of it glows, its edge the most
  const flash=exp(-a*.42);
  for(let y=0;y<TALL;y++)for(let x=L(y>>1);x<=E(y>>1);x++){
    const edge=!within(x-1,y)||!within(x+1,y)||!within(x,y-1),near=edge||!within(x-3,y)||!within(x+3,y),face=y<15?.6:1,g=min(1,glow[(TOP+y)*W+CX+x]);
    put(front,CX+x,TOP+y,edge&&(g>.45||flash>.6)?FIRE[flash>.6?6:5]:FIRE[4],((edge?.75:near?.34:.16)*g+(edge?.8:.42)*flash)*face);
  }
  // scorch: it eats outwards from two places, creeping up, its edge alight; then the edge goes out and the cloth is seen again
  for(const b of P.burns[tick]){
    const R=b.r*(1-exp(-(a+.6)*.3)),out=smooth(8,17,a);
    for(let y=floor(b.y-16);y<b.y+14;y++)for(let x=floor(b.x-14);x<b.x+15;x++){
      if(!within(x,y)||y<20)continue;const g=grain(x*4.6+b.u,y*4.6+b.u),d=hypot(x+.5-b.x,(y+.5-b.y+a*.22)*.85)+8*(g-.5);if(d>R)continue;
      const e=R-d,vein=abs(grain(x*5+b.u+90,y*4+a*1.2)-.5);if(out>.98)continue;
      if(e<1.5&&a<13)put(front,CX+x,TOP+y,fire(6.2-a*.34-e*.9),.95*(1-out));else put(front,CX+x,TOP+y,vein<.03&&e>2.5&&a<11?fire(4-a*.24):CHAR[e<3?2:g>.42?1:0],.82*(1-out));
    }
  }

  // ---- the flames are inked: a dark rim, red, orange, yellow, and a pale heart only where they are thickest
  for(const z of [0,1]){
    const B=hot[z],f=z?front:back;
    for(let y=3;y<H-3;y++)for(let x=3;x<W-3;x++){
      const o=y*W+x,h=B[o];if(h<.12)continue;
      const g=grain(x*6.2+P.u+z*70+5*sin(y*.2+t/LOOP*TAU*2),y*3.56+t*256/LOOP),v=h*(.62+.55*g)-.34+.3*(g-.5)-.6*(1-smooth(4,20,y));if(v<=0)continue;
      put(f,x,y,fire(v<.1?1:1.9+v*(z?2.7:2.35)),v<.1?.8:1);
    }
  }

  // ---- light embers: they go where the draught goes
  for(const p of P.embers){
    const s=wrap(t-p.at,LOOP);if(s>=p.life)continue;const k=s/p.life,x=CX+p.x+p.vx*(1-exp(-s*.12))*6-.3*s-.006*s*s+p.sway*sin(s*.36+p.ph)*k*1.6,y=TOP+p.y-p.up*(1-exp(-s*.05))/.05*.82-.35*s,v=7.4-5*k;if(k>.72&&(floor(s)&1))continue;
    const f=beside(x,y,p.z),c=rim(x,y);put(f,x,y,fire(v),c);if(p.big&&k<.75){put(f,x+1,y,fire(v-1),c);put(f,x,y+1,fire(v-1.6),c);}if(k<.35)put(f,x+.4,y+2,fire(v-2.4),.8*c);shine(x,y,7,.55*(1-k)*c);
  }
  // heavy sparks: thrown at the flare, they keep their way, bend down and go out
  for(const p of P.sparks){
    const s=wrap(t-p.at,LOOP);if(s>=p.life)continue;const at=s=>{const m=(1-exp(-s*.09))/.09;return [CX+p.x+p.vx*m,TOP+p.y+p.vy*m+.13*s*s];},k=s/p.life,[x,y]=at(s),v=8-5.2*k;if(y>FEET+4)continue;
    for(let i=4;i>=0;i--){const [X,Y]=at(max(0,s-i*.3)),c=rim(X,Y);put(beside(X,Y),X,Y,fire(v-i*.9),(1-i*.2)*c);if(p.big&&i<2)put(beside(X+1,Y),X+1,Y,fire(v-1-i),(1-i*.2)*c);}
    shine(x,y,8,.6*(1-k)*rim(x,y));
  }

  shine(CX,TOP+38,58,.16+.34*now);shine(CX,FEET+2,44,.3+.4*now,1.35);
  for(let j=1;j<H-1;j++)for(let i=1;i<W-1;i++){
    const o=j*W+i,v=glow[o]&&min(1,glow[o])*smooth(0,12,min(i,W-1-i,j,H-1-j));if(v>.012)front.light[o]=round(LAMP[0]*v)|round(LAMP[1]*v)<<8|round(LAMP[2]*v)<<16;
  }
  return {back,front};
}
export function render(n,seed=3){
  const {back,front}=halves(n,seed);
  for(let o=0;o<W*H;o++){const v=front.color[o];if(v)over(back.color,o,(v|0xff000000)>>>0,(v>>>24)/255);}
  return {w:W,h:H,color:back.color,light:front.light};
}
