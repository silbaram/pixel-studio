// A second drawing of projectiles/muzzle-smg, twice as fine, from its own code: nothing is scaled up from the old frames.
// Kept from the original: twelve shots a second, each with a flash of its own shape, a white heart and a long forward spike;
// sparks and grains spat forward, wisps that pile up and drift back over the gun, brass thrown up and back that bounces on the
// floor; the three sets of colours, the places, the sizes; thirty frames, round and round.
// New: the flash is gas with a push behind it. It bursts out of the muzzle, and half a beat later it has let go of it, a cooler
// hollow tongue on its way forward. Every shot shoves the smoke of the shots before it, so the cloud moves in the rhythm of the
// gun, and the nearest smoke is lit from inside. A case is a small tube that turns end over end, dull and bright, rings on the
// floor, hops lower and lower and rolls out.
// `halves` gives the smoke behind and the rest in front; `render` puts the one over the other. No gun is drawn.
import {clamp,dice,grain,keep,mix,smooth} from '../remake-1/relief-forge.js';
import {over,ramp} from '../remake-2/quiet-ink.js';

const W=224,H=144,LOOP=30,SHOTS=12,BEAT=2.5,MX=112,MY=80,FLOOR=132,{sin,cos,floor,ceil,round,min,max,abs,hypot,sqrt,exp,PI}=Math,TAU=PI*2;
const FIRE=ramp('#4a1712 #8a1f17 #c9281f #f2561d #ff8a2a #ffc23d #ffe26b #fff3a6 #ffffff'),fire=v=>FIRE[clamp(round(v),0,8)];
const BRASS=ramp('#4a2e10 #8c5c1c #d9a441 #ffe39a');
const SMOKE=ramp('#26222e #3b3644 #544e5e #6f6979 #8c8596 #aca5b5 #cbc4d2');
// the light it gives, taken from its own ink; hardly any blue, so it does not bleach a pale ground
const LAMP=[(FIRE[4]&255)*.6,(FIRE[4]>>>8&255)*.5,(FIRE[4]>>>16&255)*.1];
const wrap=(v,m)=>((v%m)+m)%m;

const plan=keep(seed=>{
  const q=dice(seed,313);
  return Array.from({length:SHOTS},(_,s)=>{
    const size=q.in(.92,1.2),lobe=(a,long,wide,off=0)=>({a,c:cos(a),s:sin(a),long:long*size,wide:wide*size,off});
    const lobes=[lobe(q.in(-.07,.07),q.in(13,18),q.in(5.6,6.8)),lobe(q.in(-.06,.06),q.in(28,43),q.in(3,3.9),3)];
    for(const k of [-1,1]){if(q()<.88)lobes.push(lobe(k*q.in(.34,.8),q.in(13,23),q.in(2.4,3.3),q.in(1,3)));if(q()<.7)lobes.push(lobe(k*q.in(1.15,1.7),q.in(8,15),q.in(2,2.7),q.in(0,2)));if(q()<.7)lobes.push(lobe(k*q.in(2,2.7),q.in(5,10),2.1));}
    return {
      lobes,u:q()*256,
      puffs:Array.from({length:3},(_,j)=>{const port=j===2;return {port,wait:j*.9,life:q.in(45,66),vx:port?q.in(-12,6):q.in(45,100)*(1-j*.4),vy:port?-q.in(14,26):-q.in(4,16),back:q.in(3,7),lift:q.in(9,16),ph:q()*TAU,r:q.in(4.2,9.4),u:q()*256,v:q()*256};}),
      brass:{vx:-q.in(1.2,3.2),vy:-q.in(5.7,9),turn:(q()<.5?-1:1)*q.in(.62,1),a:q()*TAU},
      sparks:Array.from({length:6},(_,j)=>{const slow=j>3,a=q.in(-.3,.3),v=q.in(11.4,25)*(slow?.5:1);return {vx:cos(a)*v,vy:sin(a)*v,life:q.in(1.8,5)*(slow?1.9:1),slow};}),
    };
  });
});
// where a case is after `g` frames: it falls, hops at less than half its speed, and at last slides and lies
const fall=({vx,vy,turn,a},g)=>{
  let x=MX-14,y=MY-2,from=0,rang=99;const pull=1.889,down=FLOOR-3;
  for(let k=0;k<6;k++){
    const T=(-vy+sqrt(max(0,vy*vy+2*pull*(down-y))))/pull,u=g-from;
    if(u<T)return {x:x+vx*u,y:y+vy*u+.5*pull*u*u,a:a+turn*u,flat:false,rang};
    x+=vx*T;a+=turn*T;from+=T;rang=g-from;const hit=vy+pull*T;y=down;
    if(hit*.42<3){const u2=g-from,s=(1-exp(-u2*.2))/.2;return {x:x+vx*.6*s,y:down,a:round(a/PI)*PI+.12*exp(-u2/2)*cos(u2*2),flat:true,rang};}
    vy=-hit*.42;vx*=.55;turn*=.6;
  }
  return {x,y:down,a:0,flat:true,rang};
};

export function halves(n,seed=6){
  const t=wrap(floor(n),LOOP),make=()=>({w:W,h:H,color:new Uint32Array(W*H),light:new Uint32Array(W*H)}),back=make(),front=make();
  const put=(f,x,y,c,k=1)=>{x=floor(x);y=floor(y);const e=min(x,W-1-x,y,H-1-y);if(e<2)return;k=min(1,k)*(e<12?smooth(1,12,e):1);if(k>.03)over(f.color,y*W+x,c,k);};
  const glow=new Float32Array(W*H),shine=(x,y,r,power,wide=1)=>{
    for(let j=max(1,floor(y-r));j<=min(H-2,ceil(y+r));j++)for(let i=max(1,floor(x-r*wide));i<=min(W-2,ceil(x+r*wide));i++){const q=((i+.5-x)/wide)**2+(j+.5-y)**2;if(q<r*r){const v=power*(1-sqrt(q)/r)**1.7,o=j*W+i;if(v>glow[o])glow[o]=v;}}
  };
  const trail=(f,x,y,X,Y,k,ink)=>{const L=max(1,ceil(max(abs(X-x),abs(Y-y))));for(let i=0;i<=L;i++)put(f,mix(x,X,i/L),mix(y,Y,i/L),ink(i/L),k*(1-i/L*.6));};
  const P=plan(seed),shots=(life,run)=>P.forEach((p,s)=>{for(let g=wrap(t-s*BEAT,LOOP);g<life;g+=LOOP)run(p,g,s);});

  // the smoke: thick and thin is gathered first, then lit from above and, near the muzzle, by the shot
  const thick=new Float32Array(W*H);let pop=0;
  shots(6,(p,g)=>pop=max(pop,exp(-g/1.1)));
  shots(67,(p,g)=>{for(const w of p.puffs){
    const a=g-w.wait;if(a<0||a>=w.life)continue;
    const s=a/30,u=a/w.life;let shove=0;if(!w.port)for(let k=1;k<6;k++){const b=g-k*BEAT;if(b>0)shove+=6*.6**k*(1-exp(-b/1.5));}
    const x=(w.port?MX-14:MX+6)+2*(w.vx*(1-exp(-3.2*s))/3.2-w.back*s*s+sin(s*2.1+w.ph)*s*2.5)+shove,y=(w.port?MY-4:MY)+2*(w.vy*(1-exp(-2.4*s))/2.4-.5*w.lift*s*s),r=(w.port?2.4:3)+w.r*(1-exp(-1.5*s)),k=min(1,a/2.4)*(1-u)**1.3*(w.port?.62:.92)*smooth(4,26,y-r);
    if(k<.02)continue;
    for(let j=-ceil(r*1.2);j<=r*1.2;j++)for(let i=-ceil(r*1.2);i<=r*1.2;i++){
      const X=floor(x+i),Y=floor(y+j);if(X<2||X>W-3||Y<2||Y>H-3)continue;
      const f=grain(w.u+i*2.1-a*.5,w.v+j*2.1+a*.9),d=(i*i+j*j)/(r*r)*(1+(f-.5)*(.7+u*1.3));if(d>=1)continue;
      const o=Y*W+X,h=sqrt(1-d);thick[o]+=k*h*1.05;
    }
  }});
  for(let y=3;y<H-3;y++)for(let x=3;x<W-3;x++){
    const o=y*W+x,a=thick[o];if(a<.09)continue;
    const rough=grain(x*1.7+t*(256/LOOP),y*1.7+t*(256/LOOP))-.5,lift=clamp(.46+(thick[o+W*3]-thick[o-W*3])*.42+(thick[o+3]-thick[o-3])*.24+rough*.34),near=hypot((x-MX-10)*.7,y-MY),warm=pop*(exp(-near/11)*1.5+(lift-.5)*.12+rough*.16)*(near<34?1:0),k=min(.8,round((1-exp(-a*1.25))*8)/8);
    if(k<=0)continue;
    put(back,x,y,warm>.66?FIRE[5]:warm>.46?FIRE[4]:warm>.32?FIRE[3]:warm>.2?FIRE[1]:warm>.13?FIRE[0]:SMOKE[clamp(round(1.1+lift*4.6-(a<.3?.6:0)),0,6)],k);
  }

  // the brass
  shots(LOOP,(p,g)=>{
    const c=fall(p.brass,g),ca=cos(c.a),sa=sin(c.a),k=clamp((LOOP-g)/6),shine_=c.flat?.35:abs(sin(c.a*1.5+1));
    for(let j=-6;j<=6;j++)for(let i=-6;i<=6;i++){
      const u=i*ca+j*sa,v=j*ca-i*sa;if(abs(u)>4.1||abs(v)>2.3)continue;
      const rim=abs(u)>3.2||abs(v)>1.4;
      put(front,c.x+i,c.y+j,rim?BRASS[0]:u<-2.2?BRASS[1]:v<-.5?(shine_>.72?FIRE[8]:BRASS[3]):v>.7?BRASS[1]:BRASS[2],(rim?.85:1)*k);
    }
    if(c.rang<2.2){const u=c.rang/2.2;for(const s of [-1,1])trail(front,c.x+s*(3+u*6),FLOOR-3-u*4,c.x+s*(2+u*3),FLOOR-2,1-u,v=>v<.5?BRASS[3]:BRASS[2]);shine(c.x,c.y,9,.3*(1-u));}
  });

  // sparks and grains, dropping as they slow
  shots(12,(p,g)=>{for(const s of p.sparks){
    if(g>=s.life)continue;
    const at=v=>{const e=(1-exp(-v*.073))/.073;return [MX+6+s.vx*e,MY+s.vy*e+.47*v*v];},[x,y]=at(g),[X,Y]=at(max(0,g-(s.slow?.35:.8))),u=g/s.life;
    trail(front,x,y,X,Y,min(1,(1-u)*2.2),v=>fire(7.6-u*3-v*3));if(s.slow&&u<.6)put(front,x,y+1,fire(4));
  }});

  // the flash: out of the muzzle, then off it
  shots(2,(p,g)=>{
    const hot=g<1,grow=hot?1+.1*g:.74-.2*(g-1),off=hot?g*3:8+(g-1)*9,R=ceil(54*grow+8);
    for(let j=-26;j<=26;j++)for(let i=-14;i<=R;i++){
      const x=i-off*.9,y=j;let m=-9,core=-9;
      for(const l of p.lobes){
        const u=((x-l.off)*l.c+y*l.s)/(l.long*grow),v=y*l.c-(x-l.off)*l.s;if(u<-.12||u>1.02)continue;
        const w=l.wide*(hot?1:.82)*(u<.16?.62+2.4*max(0,u):1-((u-.16)/.86)**1.25)+(grain(p.u+u*20-g*7,v*2.4+l.a*30)-.5)*2.3*min(1,u*3),d=w-abs(v);
        if(d>m)m=d;if(u<(hot?.62:.4))core=max(core,d-w*.45);
      }
      const ball=(hot?4.6:2.6)-hypot(x-1,y);if(ball>m)m=ball;core=max(core,ball-1.4);
      if(m<-1)continue;
      const heat=m<0?1:hot?core>0?8:m>1.6?7:m>.8?5.6:3.8:core>.5?6.4:m>1.3?4.6:m>.7?3.4:2.4;
      put(front,MX+i,MY+j,fire(heat),m<0?.75:1);
    }
  });
  shots(4,(p,g)=>{const k=exp(-(g+.24)/.9);shine(MX+10,MY,54,.85*k);shine(MX+8,FLOOR,26,.2*k,1.6);});
  for(let o=0;o<glow.length;o++){let v=glow[o];if(v<=.01)continue;const x=o%W,y=o/W|0;v=min(1,v)*smooth(0,14,min(x,W-1-x,y,H-1-y));if(v>.01)front.light[o]=round(LAMP[0]*v)|round(LAMP[1]*v)<<8|round(LAMP[2]*v)<<16;}
  return {back,front};
}

export function render(n,seed=6){
  const {back,front}=halves(n,seed),o=back.color;
  for(let i=0;i<o.length;i++){const v=front.color[i];if(v)over(o,i,(v|0xff000000)>>>0,(v>>>24)/255);}
  return {w:W,h:H,color:o,light:front.light};
}
