// A second drawing of transitions/blinds, twice as fine, from its own code: nothing is scaled up from the old frames.
// Kept from the original: twelve slats, seen edge-on, tilt shut from the top down with a lit upper rim and a glint that runs
// along it, warm light squeezes through the gaps with dust in it, all is black, and they tilt open again; the beats, the woods,
// the size; sixty frames, once.
// New: it is a blind that hangs. It drops: the bottom rail falls and every slat stays behind at its own height, jolting on its
// cords. The slats are bowed boards with a grain; they swing past shut, rattle and lie still. Light gets through as rays that
// grow stronger the narrower the gap is. At the end the rail is pulled up and gathers the slats as it comes.
// Hidden from frame 18 to frame 35. Outside the sixty frames there is nothing at all.
import {clamp,dice,grain,keep,smooth} from '../remake-1/relief-forge.js';
import {over,ramp} from '../remake-2/quiet-ink.js';

const W=640,H=360,LAST=60,SLATS=12,TALL=H/SLATS,{sin,cos,floor,ceil,round,min,max,abs,sqrt,exp,PI}=Math,TAU=PI*2;
const WOOD=ramp('#1a120c #33241a #5a4030 #8a6848 #c09a6a #e8cc98 #fff0cc #ffffff'),COVER=ramp('#0b0a10');
const LAMP=[(WOOD[5]&255)*.5,(WOOD[5]>>>8&255)*.42,5];
const CORDS=[92,320,548],DOWN=2.4,LAG=1.14,TURN=12.6,UP=30.6,LAG2=.9,TURN2=12;

const tilt=(i,t)=>{
  if(t<UP+i*LAG2){const g=t-DOWN-i*LAG,u=clamp(g/TURN),v=u-1;return PI/2*(1+2.6*v**3+1.6*v*v)+(g>TURN?.1*sin((g-TURN)*1.3)*exp(-(g-TURN)*.32):0);}
  const u=clamp((t-UP-i*LAG2)/TURN2);return PI/2*(1-(u<.5?4*u**3:1-(2-2*u)**3/2))-(u===1?.07*sin((t-UP-i*LAG2-TURN2)*1.4)*exp(-(t-UP-i*LAG2-TURN2)*.3):0);
};
// the rail, and where a slat hangs: at its own height, or on the heap that lies on the rail
const rail=t=>t<13?H*(max(0,t)/12)**1.6:H+30-430*clamp((t-49.6)/8.8)**1.9;
const hang=(i,t)=>{const y=(i+.5)*TALL,r=rail(t)-(SLATS-1-i)*4-8,came=12*((y+8+(SLATS-1-i)*4)/H)**.625;return t<30?r<y?r:y+4*sin((t-came)*1.25)*exp(-(t-came)*.42)*(1-smooth(0,6,t-came)):min(r,y);};
const plan=keep(seed=>{
  const q=dice(seed,389);
  return {
    dust:Array.from({length:150},()=>({x:q()*W,y:q()*H,at:q.in(1,50),life:q.in(9,20),vx:q.in(-.8,.8),vy:q.in(.2,.8),ph:q()*TAU,big:q()<.3})),
    board:Array.from({length:SLATS},()=>({u:q()*256,v:q()*256,run:q.in(-1.6,1.6)})),u:q()*256,
  };
});

export function render(n,seed=1){
  const t=floor(n),out={w:W,h:H,color:new Uint32Array(W*H),light:new Uint32Array(W*H)},ink=out.color;
  if(!(t>=0&&t<LAST))return out;
  const P=plan(seed),black=COVER[0],end=rail(t);
  const put=(x,y,c,k=1)=>{x=floor(x);y=floor(y);if(x>=0&&y>=0&&x<W&&y<H&&k>.03)over(ink,y*W+x,c,min(1,k));};
  const glow=new Float32Array(W*H),shine=(x,y,r,power,wide=1)=>{
    for(let j=max(0,floor(y-r));j<=min(H-1,ceil(y+r));j++)for(let i=max(0,floor(x-r*wide));i<=min(W-1,ceil(x+r*wide));i++){const q=((i+.5-x)/wide)**2+(j+.5-y)**2;if(q<r*r){const v=power*(1-sqrt(q)/r)**1.7,o=j*W+i;if(v>glow[o])glow[o]=v;}}
  };
  const row=(y,a,b,c)=>{a=max(0,ceil(a-.5));b=min(W,ceil(b-.5));if(y>=0&&y<H&&b>a)ink.fill(c,y*W+a,y*W+b);};
  // a turning star of light: four long rays that taper, four short ones
  const glint=(x,y,L,a,A,B,k=1)=>{
    if(L<1.5)return;
    for(let r=0;r<8;r++){const q=r&1,l=q?L*.4:L,c=cos(a+r*TAU/8),s=sin(a+r*TAU/8);for(let d=0;d<=l;d+=.7){const u=d/l,w=(q?.9:1.9)*(1-u)*min(1,L/12);for(let e=-w;e<=w;e+=.7)put(x+c*d-s*e,y+s*d+c*e,u<.45?A:B,k*(1-u*.4));}}
    shine(x,y,6+L*1.5,.8*k);
  };
  const slats=Array.from({length:SLATS},(_,i)=>{const a=tilt(i,t),h=max(2.4,31.6*abs(sin(a))),y=hang(i,t);return {i,a,h,y,top:y-h/2,low:y+h/2,lit:max(0,cos(a))};});

  // the light between them: dust turns in it, and it is strongest where it has to squeeze
  const seen=clamp(t/4)*(1-smooth(50,56,t));
  for(const s of slats){
    const next=slats[s.i+1],gap=(next?next.top:min(H,end))-s.low;if(gap<.6||s.a<.12||s.y<0)continue;
    const k=(.16+.62*(1-min(1,gap/TALL))**1.4)*min(1,s.a/.4)*seen,reach=5+9*(1-min(1,gap/TALL));
    for(let y=max(0,floor(s.low-reach));y<min(H,s.low+gap+reach);y++){
      const e=y+.5<s.low?1-(s.low-y-.5)/reach:y+.5>s.low+gap?1-(y+.5-s.low-gap)/reach:1,v=k*e*e;if(v<.02)continue;
      for(let x=0;x<W;x++){const o=y*W+x,b=v*(.72+.5*grain(x*.55+(y-s.low)*.8+P.u,s.i*31+t*.5));if(b>glow[o])glow[o]=b;}
    }
  }
  for(const p of P.dust){
    const g=t-p.at;if(g<0||g>=p.life)continue;
    const x=p.x+p.vx*g+sin(g*.3+p.ph)*2,y=p.y-p.vy*g,k=sin(g/p.life*PI)*seen,wink=p.big&&sin(g*.7+p.ph)>.1;
    if(y>end||slats.some(s=>y>s.top-3&&y<s.low+3))continue;put(x,y,WOOD[k>.45?7:5],k*1.7);if(wink)for(const [i,j] of [[1,0],[-1,0],[0,1],[0,-1]])put(x+i,y+j,WOOD[5],k*1.3);if(k>.3)shine(x,y,7,.35*k);
  }

  for(const s of slats){
    const {i,a,h,lit}=s,b=P.board[i],y0=max(0,ceil(s.top-.5)),y1=min(H,ceil(s.low-.5)),under=a>PI/2,edge=h<4.5;
    const quiet=(1-smooth(20,25,t))+smooth(30,33,t);
    for(let y=y0;y<y1;y++){
      const v=(y+.5-s.top)/h,r=y+.5-s.top,left=s.low-y-.5;
      if(edge){row(y,0,W,r<1.1?WOOD[6]:r<2.2?WOOD[4]:WOOD[2]);continue;}
      if(lit<.03&&quiet<=0){row(y,0,W,black);continue;}
      // bowed: the upper part looks to the light, the lower part turns away from it
      const bow=lit*(5.6-4.3*v)*(under?.3:1)+.7*lit*exp(-(((v-.26)/.1)**2));
      if(r<1.6&&!under){row(y,0,W,lit>.5?WOOD[7]:lit>.24?WOOD[6]:lit>.1?WOOD[4]:lit>.04?WOOD[2]:black);continue;}
      if(left<1.4){row(y,0,W,lit>.3?WOOD[1]:black);continue;}
      for(let x=0;x<W;x++){
        const f=grain(x*.085+b.u,v*15+b.v+sin(x*.011+b.run)*b.run*2.4),c=bow+(f-.5)*(1.1*lit+.8)+quiet*.35-.45;
        ink[y*W+x]=c<.5?black:WOOD[clamp(round(c)-(c<1.4?1:0),0,6)];
      }
    }
    if(y1>y0&&lit>.12&&!edge)for(let x=0;x<W;x++){const o=y0*W+x;glow[o]=max(glow[o],.4*lit);}
    if(edge&&y1>y0)for(let x=0;x<W;x++){const o=y0*W+x;glow[o]=max(glow[o],.2);}
  }
  // the cords the slats lie on, and the rail
  const sway=5*exp(-max(0,t-9)*.2)*smooth(1,6,t)+4*smooth(48,53,t);
  for(const c of CORDS)for(let y=0;y<min(H,end);y++){
    const s=slats[clamp(floor(y/TALL),0,SLATS-1)],l=max(s.lit,.02),x=c+sin(y*.02-t*.62+c)*sway*min(1,y/160),o=l*(y%6<3?5.6:3.6);
    if(o>.6)for(const d of [-3,3])put(x+d,y,WOOD[clamp(round(o),0,6)]);
  }
  if(end<H+12&&(t<15||t>45))for(let j=0;j<11;j++)for(let x=0;x<W;x++)put(x,end-8+j,j<1?WOOD[6]:j<2?WOOD[5]:j>9?WOOD[0]:WOOD[clamp(round(3.4-j*.22+(grain(x*.08,j*2.4+90)-.5)*2),0,5)]);
  // a star of light runs along each upper rim as the slat turns
  for(const s of slats){const u=t<UP?(t-DOWN-s.i*LAG)/TURN:(t-UP-s.i*LAG2)/TURN2;if(s.lit>.26&&u>.05&&u<.95)glint(W*(t<UP?u:1-u),s.top+.5,15*sin(PI*u),u*3,WOOD[7],WOOD[5]);}
  for(let o=0;o<glow.length;o++){const v=min(1,glow[o]);if(v>.01)out.light[o]=round(LAMP[0]*v)|round(LAMP[1]*v)<<8|round(LAMP[2]*v)<<16;}
  return out;
}
