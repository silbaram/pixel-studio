// A second drawing of transitions/star-iris, twice as fine, from its own code: nothing is scaled up from the old frames.
// Kept from the original: a five-pointed opening with a gold rim spins shut on the middle of the screen, twinkles at its tips,
// goes out in a glint, and spins open again the other way from a flash; the turns, the beats, the gold, the size; sixty-six
// frames, once.
// New: the star is not stiff. Its points lag behind while it spins fast, so it whirls like a wheel of fire and straightens as
// it slows. The rim is a moulding with a ridge: one side of it lit, the other in shade, changing as it turns. What the tips
// throw off are small stars, flung along the way the tip was going. Before it opens, a star of gold swells up out of the dark,
// and it is this star that is torn open.
// Hidden from frame 26 to frame 39. Outside the sixty-six frames there is nothing at all.
import {clamp,dice,keep,smooth} from '../remake-1/relief-forge.js';
import {over,ramp} from '../remake-2/quiet-ink.js';

const W=640,H=360,LAST=66,FX=320,FY=192,{sin,cos,floor,ceil,round,min,max,abs,hypot,sqrt,exp,atan2,PI}=Math,TAU=PI*2,FIFTH=TAU/5;
const GOLD=ramp('#1e1206 #4a2c08 #86520c #c48412 #f0b424 #ffe066 #fff6c4 #ffffff'),COVER=ramp('#0b0a10');
const LAMP=[(GOLD[4]&255)*.48,(GOLD[4]>>>8&255)*.42,5];
const FAR=new Float32Array(W*H),WAY=new Float32Array(W*H);
for(let y=0;y<H;y++)for(let x=0;x<W;x++){FAR[y*W+x]=hypot(x+.5-FX,y+.5-FY);WAY[y*W+x]=atan2(y+.5-FY,x+.5-FX);}
// the side of a point, from its tip to the corner between two points: which way it faces, and how far off a cell is
const INNER=.46,EX=INNER*cos(PI/5)-1,EY=INNER*sin(PI/5),TILT=atan2(-EX,EY),EDGE=cos(TILT);
const SIDE=Float32Array.from({length:257},(_,i)=>cos(i/256*PI/5-TILT));

const CLOSE=29.4,OPEN=34.8,DONE=60,ease=u=>u<.5?4*u**3:1-(2-2*u)**3/2;
const size=t=>{if(t<CLOSE){const u=t/CLOSE;return 860*max(0,1-(u<.5?2*u*u:1-(2-2*u)**2/2))**1.3;}return t<OPEN?0:860*ease(min(1,(t-OPEN)/(DONE-OPEN)))**1.15;};
const turn=t=>t<CLOSE?-PI/2+ease(max(0,t)/CLOSE)*1.6*TAU:-PI/2-ease(clamp((t-OPEN)/(DONE-OPEN)))*1.6*TAU-(1-smooth(OPEN,OPEN+6,t))*.5;
const spin=t=>(turn(t+.5)-turn(t-.5))*(abs(t-(CLOSE+OPEN)/2)<3.4?0:1);

const plan=keep(seed=>{
  const q=dice(seed,379),off=[];
  // what the tips let go, all along the way they went
  for(let at=6;at<56;at+=.5){
    const r=size(at),w=spin(at),a=turn(at)-w*.95;if(r<8||r>420)continue;
    for(let i=0;i<5;i++){
      if(q()>.62)continue;const b=a+i*FIFTH,x=FX+cos(b)*r,y=FY+sin(b)*r,v=w*r*q.in(.2,.42),u=q.in(-1,4);if(x<-20||y<-20||x>W+20||y>H+20)continue;
      off.push({x,y,vx:-sin(b)*v+cos(b)*u,vy:cos(b)*v+sin(b)*u,at,life:min(q.in(7,17),64-at),s:q()<.45?q.in(3,6):0,ph:q()*TAU,turn:q.in(-.5,.5),ink:q()<.5?5:6});
    }
  }
  const burst=Array.from({length:38},()=>{const a=q()*TAU,v=q.in(4,17);return {x:FX,y:FY,vx:cos(a)*v,vy:sin(a)*v,at:OPEN+q.in(0,1.4),life:q.in(10,21),s:q()<.6?q.in(3,7):0,ph:q()*TAU,turn:q.in(-.5,.5),ink:q()<.5?5:6};});
  return {bits:[...off,...burst]};
});

export function render(n,seed=1){
  const t=floor(n),out={w:W,h:H,color:new Uint32Array(W*H),light:new Uint32Array(W*H)},ink=out.color;
  if(!(t>=0&&t<LAST))return out;
  const P=plan(seed),r=size(t),a0=turn(t),w0=spin(t),black=COVER[0],closed=t>=26&&t<40;
  const put=(x,y,c,k=1)=>{x=floor(x);y=floor(y);if(x>=0&&y>=0&&x<W&&y<H&&k>.03)over(ink,y*W+x,c,min(1,k));};
  const glow=new Float32Array(W*H),shine=(x,y,r,power,wide=1)=>{
    for(let j=max(0,floor(y-r));j<=min(H-1,ceil(y+r));j++)for(let i=max(0,floor(x-r*wide));i<=min(W-1,ceil(x+r*wide));i++){const q=((i+.5-x)/wide)**2+(j+.5-y)**2;if(q<r*r){const v=power*(1-sqrt(q)/r)**1.7,o=j*W+i;if(v>glow[o])glow[o]=v;}}
  };
  // a turning star of light: four long rays that taper, four short ones
  const glint=(x,y,L,a,A,B,k=1)=>{
    if(L<1.5)return;
    for(let r=0;r<8;r++){const q=r&1,l=q?L*.4:L,c=cos(a+r*TAU/8),s=sin(a+r*TAU/8);for(let d=0;d<=l;d+=.7){const u=d/l,w=(q?.9:1.9)*(1-u)*min(1,L/12);for(let e=-w;e<=w;e+=.7)put(x+c*d-s*e,y+s*d+c*e,u<.45?A:B,k*(1-u*.4));}}
    shine(x,y,6+L*1.5,.8*k);
  };

  // the star of gold that comes before the opening
  const g=t-OPEN,swell=g<=0?0:g<4?46*(1-(1-g/4)**3)*(1+.5*sin(g/4*PI)):46+4*sin(g*1.2),R=closed?0:r,rw=max(6+min(11,r*.055),EDGE*(swell-R));
  // the points lag behind by their distance from the middle
  const M=900,back=new Float32Array(M),lag=w0*.95;for(let i=0;i<M;i++)back[i]=a0-lag*min(1.7,i/max(60,r));
  const show=closed?t<OPEN?0:swell>1:1,echo=min(1,abs(w0)*3.2),wide=r*1.2+170;
  // each side of each point: how much light falls on it, and on the side of the moulding that is turned away
  const LX=atan2(-.8,-.6),near=min(1.7,max(1,r)/max(60,r)),lit=Float32Array.from({length:12},(_,i)=>cos(a0-lag*near+(i>>1)*FIFTH+(i&1?TILT:-TILT)-LX));
  for(let o=0;o<ink.length;o++){
    const d=FAR[o];if(closed&&!show){ink[o]=black;continue;}
    const x=(WAY[o]-back[d|0])/FIFTH,j=floor(x+.5),f=x-j,s=d*SIDE[abs(f)*512|0]-EDGE*R;
    if(s<=0){if(s>-40&&!closed)glow[o]=.55*(1+s/40)**2;continue;}
    if(s<rw){
      const l=lit[(j%5+5)%5*2+(f>0?1:0)],u=s/rw,ridge=.46;
      // up to the ridge the moulding faces the opening, past it the dark
      const v=u<.09?6.4:u<ridge?4.5-l*2.6:u<ridge+.08?6.2:3.4+l*2.5;ink[o]=GOLD[clamp(round(v),1,7)];
      glow[o]=.42*(1-u)+.2*max(0,l);continue;
    }
    // a groove, a thin line, and two paler ones that come after it when it spins fast
    const e=s-rw;ink[o]=e<2.5?GOLD[0]:e>5&&e<6.6&&!closed?GOLD[3]:black;
    if(echo>.12&&!closed&&e>9&&d<wide)for(const k of [1,2]){
      const y=(WAY[o]-back[d|0]+w0*.55*k)/FIFTH,z=d*SIDE[abs(y-floor(y+.5))*512|0]-EDGE*R-rw-22*k;
      if(z>0&&z<(4.4-k)*echo)ink[o]=GOLD[3-k];
    }
    if(e<30&&!closed)glow[o]=.16*(1-e/30);
  }
  // light gathers as it closes; a twinkle sits on every tip
  if(!closed&&r<290)shine(FX,FY,r*.75+18,.5*(1-r/290));
  if(!closed||swell>12){const q=closed?swell:max(r,swell);for(let i=0;i<5;i++){const b=a0-w0*.95*min(1.7,q/max(60,r))+i*FIFTH,x=FX+cos(b)*q,y=FY+sin(b)*q;if(x>3&&y>3&&x<W-3&&y<H-3)glint(x,y,(closed?7:11)+6*sin(t*.45+i*2),t*.07+i,GOLD[7],GOLD[5]);}}

  // small stars, flung off, turning over
  for(const p of P.bits){
    const w=t-p.at;if(w<0||w>=p.life)continue;
    const k=w/p.life,s=(1-exp(-w*.13))/.13,x=p.x+p.vx*s,y=p.y+p.vy*s+.06*w*w,z=p.s*(1-k*k);
    if(z<1.6){put(x,y,GOLD[k<.6?6:4]);put(x-p.vx*.12,y-p.vy*.12,GOLD[4],.8);if(k<.4){put(x+1,y,GOLD[5]);put(x,y+1,GOLD[5]);}continue;}
    const flat=.4+.6*abs(cos(w*.33+p.ph)),ph=p.ph+p.turn*w;
    for(let j=-ceil(z);j<=z;j++)for(let i=-ceil(z);i<=z;i++){const X=i/flat,q=hypot(X,j),b=(atan2(j,X)-ph)/FIFTH,m=q*SIDE[abs(b-floor(b+.5))*512|0]-EDGE*z;if(m<.35)put(x+i,y+j,GOLD[m<-z*.2?7:j<0?p.ink:4]);}
    shine(x,y,z*3,.4*(1-k));
  }
  // it goes out in a glint, and comes back in a flash
  const u=t-CLOSE;if(u>-2.6&&u<5)glint(FX,FY,36*(1-abs(u)/5.2),u*.13,GOLD[7],GOLD[5]);
  if(g>=0&&g<6){glint(FX,FY,64*(1-g/6)**1.3,.3-g*.16,GOLD[7],GOLD[5]);shine(FX,FY,200,.9*(1-g/6));}
  for(let o=0;o<glow.length;o++){const v=min(1,glow[o]);if(v>.01)out.light[o]=round(LAMP[0]*v)|round(LAMP[1]*v)<<8|round(LAMP[2]*v)<<16;}
  return out;
}
