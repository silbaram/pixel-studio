// A second drawing of transitions/burn-away, twice as fine, from its own code: nothing is scaled up from the old frames.
// Kept from the original: the screen burns in from its edges behind a ragged line of embers, stands black, smoulders in the
// middle, and the black burns open from there; the flames, embers, smoke, the warm ramp, the size; ninety frames, once.
// New: the fire has to travel. It catches at a few places on the rim, runs along it, and eats inwards at the pace of what it
// burns: quick where it is dry, quick upwards, slow downwards, so it goes round slow patches and closes on them. What it is
// about to reach turns brown first. A flame stands where something is burning, grows, and dies there; it does not ride along.
// The black is char: cracks go on glowing in it, and when it burns open, pieces come off with a burning rim and are carried up.
// Hidden from frame 36 to frame 53. Outside the ninety frames there is nothing at all.
import {clamp,dice,grain,keep,mix,smooth} from '../remake-1/relief-forge.js';
import {over,ramp} from '../remake-2/quiet-ink.js';

const W=640,H=360,LAST=90,{sin,cos,floor,ceil,round,min,max,abs,hypot,sqrt,exp,PI}=Math,TAU=PI*2;
const FIRE=ramp('#4a1712 #8a1f17 #c9281f #f2561d #ff8a2a #ffc23d #ffe26b #fff3a6 #ffffff');
const COVER=ramp('#0b0a10'),SCORCH=ramp('#1a1110 #3a2216 #6b4426'),ASH=ramp('#2c2834 #433e4b #5c5664');
const LAMP=[(FIRE[4]&255)*.62,(FIRE[4]>>>8&255)*.5,5];
const NX=W/4+1,NY=H/4+1,POP=54;
const STEPS=[[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1],[1,2],[1,-2],[-1,2],[-1,-2],[2,1],[2,-1],[-2,1],[-2,-1]];

const plan=keep(seed=>{
  const q=dice(seed,367),u=q()*256,v=q()*256;
  // when the fire gets to each knot of a net, from where it was lit: always on from the knot that burns next
  const spread=(from,rim)=>{
    const T=new Float32Array(NX*NY).fill(1e9),shelf=[],set=(i,w)=>{if(w<T[i]){T[i]=w;(shelf[floor(w*4)]??=[]).push(i);}};
    for(const [x,y,w] of from)set(clamp(round(y/4),0,NY-1)*NX+clamp(round(x/4),0,NX-1),w);
    for(let b=0;b<shelf.length;b++)if(shelf[b])for(const i of shelf[b]){
      const x=i%NX,y=(i-x)/NX,dry=.42+1.25*grain(u+x*1.5,v+y*1.5)**1.3,at=x===0||y===0||x===NX-1||y===NY-1;
      if(floor(T[i]*4)===b)for(const [a,c] of STEPS){const X=x+a,Y=y+c;if(X<0||Y<0||X>=NX||Y>=NY)continue;const go=dry*(c<0?1.35:c>0?.82:1)*(rim&&at&&(X===0||Y===0||X===NX-1||Y===NY-1)?3:1);set(Y*NX+X,T[i]+hypot(a,c)/go);}
    }
    return T;
  };
  // from the net to every cell, with a torn edge, and from the way it has come to frames
  const lay=(T,when,low,high)=>{
    let top=0;for(const w of T)top=max(top,w);const out=new Float32Array(W*H);
    for(let y=0;y<H;y++){const j=y>>2,b=(y&3)/4;for(let x=0;x<W;x++){
      const i=x>>2,a=(x&3)/4,k=j*NX+i,w=mix(mix(T[k],T[k+1],a),mix(T[k+NX],T[k+NX+1],a),b);
      out[y*W+x]=clamp(when(w/top)+(grain(x*.9+v,y*.9+u)-.5)*2.4+(grain(x*3.3+u,y*3.3+v)-.5)*1.1,low,high);
    }}
    return out;
  };
  const lit=Array.from({length:9},(_,i)=>{const w=(i+q.in(.15,.85))/9*2*(W+H),late=q()*9;return w<W?[w,0,late+7]:w<W+H?[W,w-W,late]:w<2*W+H?[w-W-H,H,late*.6]:[0,w-2*W-H,late];});
  const ox=W/2+q.in(-52,52),oy=H/2+q.in(-28,12),holes=[[ox,oy,0],...[-1,1].map(s=>[ox+s*q.in(140,220),oy+q.in(-80,80),q.in(26,38)])];
  const A=lay(spread(lit,1),p=>3+32*p**.82,0,35.6),B=lay(spread(holes,0),p=>POP+24*(1-sqrt(1-min(1,p))),POP-.6,81);
  const at=(F,x,y)=>F[clamp(floor(y),0,H-1)*W+clamp(floor(x),0,W-1)],rise=(F,x,y)=>{const a=at(F,x+9,y)-at(F,x-9,y),b=at(F,x,y+9)-at(F,x,y-9);return b/(hypot(a,b)+.01);};
  const flames=[],smoke=[],embers=[],flakes=[];
  for(const [F,open] of [[A,0],[B,1]]){
    for(let y=6;y<H+8;y+=15)for(let x=6;x<W;x+=13){
      const X=x+q.in(-7,7),Y=min(H-1,y+q.in(-7,7)),up=rise(F,X,Y)*(open?-1:1),leap=q();
      flames.push({x:X,y:Y,T:at(F,X,Y),open,h:q.in(13,30)*(.85-.4*up)*(leap<.12?1.9:leap<.3?1.35:1)*(open?.8:1),w:q.in(4.5,9),ph:q()*TAU,lean:q.in(-.25,.25),s:q()*256});
    }
    for(let i=0;i<(open?16:30);i++){const x=q()*W,y=q.in(.15,1)*H;const T=at(F,x,y)+q.in(0,2);smoke.push({x,y,T,vx:q.in(-.7,.7),vy:q.in(1.6,3.2),r:q.in(9,17),life:min(q.in(13,24),88-T),u:q()*256,open});}
    for(let i=0;i<(open?110:150);i++){const x=q()*W,y=q()*H,T=at(F,x,y);embers.push({x,y,T,vx:q.in(-2.2,2.2),vy:q.in(2.6,8),wave:q.in(2,9),ph:q()*TAU,life:min(q.in(12,30),88-T),big:q()<.3});}
    if(open)for(let i=0;i<46;i++){const x=q.in(.04,.96)*W,y=q.in(.12,1)*H;const T=at(F,x,y)-1.2;flakes.push({x,y,T,r:q.in(4,11),vx:q.in(-1.8,1.8),vy:q.in(1.8,4.6),ph:q()*TAU,turn:q.in(.12,.4)*(q()<.5?-1:1),flip:q.in(.2,.5),life:min(q.in(11,20),88-T),u:q()*256});}
  }
  return {A,B,ox,oy,flames,smoke,embers,flakes,u,v};
});

export function render(n,seed=3){
  const t=floor(n),out={w:W,h:H,color:new Uint32Array(W*H),light:new Uint32Array(W*H)},ink=out.color;
  if(!(t>=0&&t<LAST))return out;
  const P=plan(seed),open=t>=45,F=open?P.B:P.A,coal=COVER[0];
  const put=(x,y,c,k=1)=>{x=floor(x);y=floor(y);if(x>=0&&y>=0&&x<W&&y<H&&k>.03)over(ink,y*W+x,c,min(1,k));};
  const glow=new Float32Array(W*H),shine=(x,y,r,power,wide=1)=>{
    for(let j=max(0,floor(y-r));j<=min(H-1,ceil(y+r));j++)for(let i=max(0,floor(x-r*wide));i<=min(W-1,ceil(x+r*wide));i++){const q=((i+.5-x)/wide)**2+(j+.5-y)**2;if(q<r*r){const v=power*(1-sqrt(q)/r)**1.7,o=j*W+i;if(v>glow[o])glow[o]=v;}}
  };

  // the screen: not yet reached, browning, burning, burnt; and the same the other way about when the black burns open
  const pace=open?.42+.5*smooth(60,74,t):.62;
  for(let i=0;i<F.length;i++){
    const a=open?F[i]-t:t-F[i];
    if(a>=16){ink[i]=coal;continue;}
    if(a<0){
      if(open){if(a>-5)glow[i]=.42*(1+a/5)**2;continue;}
      if(a>-9){glow[i]=.6*(1+a/9)**2;if(a>-5){const k=1+a/5,x=i%W,y=(i-x)/W,b=k*1.25-grain(x*1.7+P.u,y*1.7+P.v)*.6;if(b>.08)over(ink,i,SCORCH[b>.72?0:b>.4?1:2],min(.92,b*1.15));}}
      continue;
    }
    const x=i%W,y=(i-x)/W,hot=.6+.8*grain(x*1.1+P.v,y*1.1),w=a/pace/hot;
    if(w<4.4){ink[i]=FIRE[w<.55?8:w<1?7:w<1.45?6:w<1.95?5:w<2.5?4:w<3.1?3:w<3.7?2:w<4.1?1:0];glow[i]=.75*(1-w/4.6);continue;}
    // char: thin cracks that go on glowing after the fire, or begin to glow before it
    const lead=open?mix(10,5,smooth(POP,62,F[i])):11,g=1-a/lead;
    if(g>0){
      const vein=min(abs(grain(x*1.5+y*.7+P.u,y*1.5-x*.7)-.5),abs(grain(x*2.9-y+P.v,y*2.9+x)-.5)*1.5),k=g*(.55+.75*(hot-.6));
      if(vein<.012+.05*k*k){const c=clamp(floor(k*(open?7.6:6)),0,6);ink[i]=c?FIRE[c]:SCORCH[0];glow[i]=.5*k*k;continue;}
      if(open)glow[i]=.22*k*k;
    }
    ink[i]=a<7&&grain(x*4,y*4)>.62+a*.05?SCORCH[0]:coal;
  }

  // smoke that the flames send up
  for(const p of P.smoke){
    const g=t-p.T;if(g<0||g>=p.life)continue;
    const k=g/p.life,x=p.x+p.vx*g+sin(g*.2+p.u)*4,y=p.y-6-p.vy*g,r=p.r*(.6+1.1*sqrt(k));
    for(let j=-ceil(r);j<=r;j++)for(let i=-ceil(r);i<=r;i++){const d=(i*i+j*j)/r/r,f=grain(p.u+i*2.1,p.u*2+j*2.1+g*2);if(d<1&&f>d*.5+k*.62)put(x+i,y+j,ASH[clamp(round(1.2-(i+j)/r*.8+(f-.5)*1.4),0,2)],.6*(1-k*.6)*(p.open?1:.7));}
  }
  // pieces of char that come away with a burning rim, turn over and burn up as they rise
  for(const p of P.flakes){
    const g=t-p.T;if(g<0||g>=p.life)continue;
    const k=g/p.life,s=(1-exp(-g*.06))/.06,x=p.x+p.vx*s+sin(g*.25+p.ph)*5,y=p.y-p.vy*s*min(1,.3+g*.1),r=p.r*(1-k*k*.8),c=cos(p.ph+p.turn*g),q=sin(p.ph+p.turn*g),flat=.25+.75*abs(cos(g*p.flip+p.ph)),R=ceil(r*1.3);
    for(let j=-R;j<=R;j++)for(let i=-R;i<=R;i++){const X=i*c+j*q,Y=(j*c-i*q)/flat,d=hypot(X,Y)/r+(grain(p.u+X*3+80,p.u+Y*3+80)-.5)*.9;if(d<1)put(x+i,y+j,d>.8-.35*k?FIRE[clamp(round(6-k*4+(d-.9)*6),1,7)]:d>.6?SCORCH[0]:coal);}
    shine(x,y,r*2.6,.4*(1-k));
  }

  // the flames: each adds its heat, and together they are one sheet with torn tips
  const heat=new Float32Array(W*H);
  for(const p of P.flames){
    if(p.open!==+(t>=POP-3))continue;
    const g=t-p.T,k=p.open?smooth(-2.6,-.9,g)*(1-smooth(-.3,1.1,g)):smooth(-1.4,.5,g)*(1-smooth(1.6,4.4,g));if(k<.05)continue;
    const h=p.h*k*(.7+.6*grain(p.s,t*9+p.s)),foot=p.y+3;
    for(let r=0;r<h;r++){
      const e=r/h,y=floor(foot-r);if(y<0||y>=H)continue;
      const c=p.x+sin(p.ph+t*.85-r*.17)*(.6+3.4*e)+p.lean*e*e*h,w=p.w*min(1,(r+5)/8)*(1-e)**.75*(.55+.45*k);
      for(let x=max(0,ceil(c-w));x<=min(W-1,c+w);x++)heat[y*W+x]+=(1-abs(x-c)/w)*(1.3-e*.75);
    }
  }
  for(let i=0;i<heat.length;i++){
    if(heat[i]<.12)continue;
    const x=i%W,y=(i-x)/W,v=heat[i]*(.6+.75*grain(x*2.2,y*1.1+t*9));
    if(v>.2){ink[i]=FIRE[v>1.45?8:v>1.15?7:v>.9?6:v>.7?5:v>.5?4:v>.34?3:2];const l=min(.85,.25+v*.5);if(l>glow[i])glow[i]=l;}
  }

  // embers ride the hot air
  for(const p of P.embers){
    const g=t-p.T;if(g<0||g>=p.life)continue;
    const at=w=>{const s=(1-exp(-w*.05))/.05;return [p.x+p.vx*s+sin(w*.27+p.ph)*p.wave*min(1,w/8),p.y-p.vy*s];},[x,y]=at(g),[X,Y]=at(max(0,g-.7)),k=g/p.life,c=FIRE[clamp(round(7.4-k*5+sin(g*1.7+p.ph)),1,7)];
    put(x,y,c);put(X,Y,c,.7);if(p.big&&k<.6){put(x+1,y,c);put(x,y+1,c);put(x+1,y+1,c);}
  }
  // the moment it breaks through
  if(t>=POP&&t<POP+7){const k=1-(t-POP)/7;shine(P.ox,P.oy,190,.9*k);for(let i=0;i<26;i++){const a=i*2.4+P.u,s=(9+(i*7%11))*(1-exp(-(t-POP+.6)*.3))/.3;put(P.ox+cos(a)*s,P.oy+sin(a)*s*.75+(t-POP)**2*.3,FIRE[k>.5?7:5],k*1.6);put(P.ox+cos(a)*s*.93,P.oy+sin(a)*s*.7+(t-POP)**2*.28,FIRE[4],k);}}
  for(let o=0;o<glow.length;o++){const v=min(1,glow[o]);if(v>.01)out.light[o]=round(LAMP[0]*v)|round(LAMP[1]*v)<<8|round(LAMP[2]*v)<<16;}
  return out;
}
