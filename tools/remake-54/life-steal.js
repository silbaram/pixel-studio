// A second drawing of shadow/life-steal, twice as fine, from its own code: nothing is scaled up from the old frames.
// Kept from the original: the target on the right is struck and bleeds; seven red orbs burst out of it, slow down and hang
// round its head, then one after the other they whip home to the caster's heart, faster and faster, with long tails, and the
// caster is flooded with crimson that ebbs away; drops fall and stain the floor; the reds, the places, the times; sixty-six
// frames, once.
// New: it is blood and behaves like it. An orb wobbles after it is torn off, and the thread it still hangs by sags, thins and
// parts. When it is pulled it is drawn out into a drop, and the tail it leaves breaks up into beads that shrink, as a thread
// of anything wet does. At the heart it is swallowed: a ring closes in, the heart beats once, and a red light goes up behind
// the caster and sinks again.
// The caster and the target are not drawn, and since the caster moves, nothing here is cut to their shape. `halves` gives what
// is behind them and what is in front of them apart; `render` puts the one over the other. Outside the sixty-six frames there
// is nothing at all.
import {clamp,dice,grain,keep,mix,smooth} from '../remake-1/relief-forge.js';
import {over,ramp} from '../remake-2/quiet-ink.js';

const W=368,H=200,LAST=66,TX=280,TY=136,HX=74,HY=144,FLOOR=184,{sin,cos,floor,ceil,round,min,max,abs,hypot,sqrt,exp,atan2,PI}=Math,TAU=PI*2;
const RED=ramp('#14040a #3a0a14 #6a101c #a01824 #d42a30 #ff5a50 #ff9a8a #ffe6de'),red=v=>RED[clamp(round(v),0,7)];
// the light it gives, taken from its own ink; little green and blue in it, so it does not bleach a pale ground
const LAMP=[(RED[5]&255)*.6,(RED[5]>>>8&255)*.2,(RED[5]>>>16&255)*.2];

const plan=keep(seed=>{
  const q=dice(seed,347);
  // every orb is flown once: thrown out, held back by the air, then called home
  const orbs=Array.from({length:7},(_,i)=>{
    const a=-PI/2+(i-3)*.4+q.in(-.12,.12),v=q.in(6.7,11.3),home=10.8+i*1.5+q.in(0,1.2),way=[[TX,TY]];let x=TX,y=TY,vx=cos(a)*v+.67,vy=sin(a)*v;
    for(let k=1;k<300;k++){
      const g=k/4;if(g<home){vx-=vx*.167/4;vy-=vy*.167/4;}
      else{const dx=HX-x,dy=HY-y,d=hypot(dx,dy);if(d<9)break;const pull=5.78*min(1,(g-home)*.1);vx+=(dx/d*pull-vx*.0733)/4;vy+=(dy/d*pull-vy*.0733)/4;}
      x+=vx/4;y+=vy/4;way.push([x,y]);
    }
    const at=w=>{const k=clamp(w*4,0,way.length-1),e=min(way.length-2,floor(k)),f=k-e,p=way[e],r=way[e+1];return [p[0]+(r[0]-p[0])*f,p[1]+(r[1]-p[1])*f];};
    return {way,home,at,done:(way.length-1)/4,r:q.in(3.6,5),ph:q()*TAU,beat:q.in(.9,1.25),snap:home-q.in(1.2,3.6),bead:q.in(7,10),u:q()*256,rise:Array.from({length:4},()=>({x:q.in(-20,20),y:q.in(-34,18),vx:q.in(-.5,.5),up:q.in(1,2.4),life:q.in(16,30),ph:q()*TAU}))};
  });
  return {
    orbs,
    drops:Array.from({length:18},(_,i)=>({x:q.in(-6,6),y:q.in(-6,6),vx:q.in(-2.7,6),vy:q.in(-9.3,-1.3),r:q()<.4?2.4:1.5})),
    sparks:Array.from({length:16},()=>{const a=q()*TAU,v=q.in(5.3,11.3);return {vx:cos(a)*v,vy:sin(a)*v,life:q.in(4,10)};}),
    u:q()*256,
  };
});

export function halves(n,seed=11){
  const t=floor(n),make=()=>({w:W,h:H,color:new Uint32Array(W*H),light:new Uint32Array(W*H)}),back=make(),front=make();
  if(!(t>=0&&t<LAST))return {back,front};
  const P=plan(seed);
  const put=(f,x,y,c,k=1)=>{x=floor(x);y=floor(y);const e=min(x,W-1-x,y,H-1-y);if(e<2)return;k=min(1,k)*(e<12?smooth(1,12,e):1);if(k>.03)over(f.color,y*W+x,c,k);};
  const glow=new Float32Array(W*H),shine=(x,y,r,power,wide=1)=>{
    for(let j=max(1,floor(y-r));j<=min(H-2,ceil(y+r));j++)for(let i=max(1,floor(x-r*wide));i<=min(W-2,ceil(x+r*wide));i++){const q=((i+.5-x)/wide)**2+(j+.5-y)**2;if(q<r*r){const v=power*(1-sqrt(q)/r)**1.7,o=j*W+i;if(v>glow[o])glow[o]=v;}}
  };
  const star=(f,x,y,s,k,a,b)=>{const r=round(s);for(let i=-r;i<=r;i++){const c=abs(i)*2<=r?a:b,q=k*(1-abs(i)/(r+1)*.55);put(f,x+i,y,c,q);if(i)put(f,x,y+i,c,q);}};
  const trail=(f,x,y,X,Y,k,ink)=>{const L=max(1,ceil(max(abs(X-x),abs(Y-y))));for(let i=0;i<=L;i++)put(f,mix(x,X,i/L),mix(y,Y,i/L),ink(i/L),k*(1-i/L*.6));};
  const blob=(f,x,y,rx,ry,c,s,v,k=1)=>{const R=ceil(max(rx,ry)+2);for(let j=-R;j<=R;j++)for(let i=-R;i<=R;i++){const X=floor(x)+i+.5-x,Y=floor(y)+j+.5-y,a=X*c+Y*s,b=Y*c-X*s,ry2=a<0?ry*max(.12,1+a/rx*.75):ry,e=hypot(a/rx,b/ry2);if(e>1+1.3/min(rx,ry2+.6))continue;put(f,x+i,y+j,e>1?RED[1]:e>.8?RED[3]:hypot(a-rx*.2,b+ry*.35)<ry*.34?RED[7]:red(v+1-e-(Y>ry*.35?1:0)),e>1?.8*k:k);}};

  // the wound: a dark bloom that spreads and thins, and drops that fall from it and stain the floor
  const heal=1-smooth(3,27,t);
  if(heal>0){const r=12+t*.67;for(let j=-ceil(r);j<=r;j++)for(let i=-ceil(r);i<=r;i++){const d=hypot(i,j)/r,f=grain(P.u+i*2,40+j*2);if(d<1&&f>d*.55+(1-heal)*.5)put(front,TX+i,TY+j,RED[d<.45?3:2],.62*heal);}shine(TX,TY,60,.4*heal);}
  for(const p of P.drops){
    const down=FLOOR-2-TY-p.y,g=.62,land=(-p.vy+sqrt(p.vy*p.vy+2*g*down))/g,x=TX+p.x+p.vx*min(t,land);if(x>W-6)continue;
    if(t<land){const y=TY+p.y+p.vy*t+.5*g*t*t,v=p.vy+g*t,l=hypot(p.vx,v)||1;blob(front,x,y,p.r*(1+min(1.4,l*.12)),p.r,p.vx/l,v/l,5);}
    else{const u=(t-land)/24;if(u<1){const r=p.r*(1.4+1.8*min(1,(t-land)/3));for(let i=-ceil(r);i<=r;i++)for(let j=0;j<2;j++)if(abs(i)+j*2<=r)put(back,x+i,FLOOR-2+j,RED[j?2:3],(1-u)*1.4);if(t-land<3)for(const s of [-1,1])put(front,x+s*(2+(t-land)*2),FLOOR-3-(t-land)*(3-(t-land))*1.2,RED[5]);}}
  }
  // the blow itself
  if(t<4){star(front,TX,TY,20*(1-t/4)+2,1,RED[7],RED[5]);const r=11*(1-t/4);for(let j=-12;j<=12;j++)for(let i=-12;i<=12;i++){const d=hypot(i,j)*(1+.12*sin(atan2(j,i)*6+t));if(d<r)put(front,TX+i,TY+j,d<r*.5?RED[7]:d<r*.8?RED[6]:RED[5]);}shine(TX,TY,108-t*12,[.95,.75,.5,.3][t]);}
  if(t<8.4){const u=t/8.4,r=8+32*(1-(1-u)**3),w=max(1,4*(1-u));for(let j=-44;j<=44;j++)for(let i=-44;i<=44;i++){const e=abs(hypot(i,j)-r);if(e<w/2+.6&&grain(atan2(j,i)*24+P.u,u*9)>(u-.4)*1.5)put(front,TX+i,TY+j,red(u<.35?7:5.6-u*2),1.15-u);}}
  for(const p of P.sparks){if(t>=p.life)continue;const go=v=>{const s=(1-exp(-v*.08))/.08;return [TX+p.vx*s,min(FLOOR-2,TY+p.vy*s+.3*v*v)];},[x,y]=go(t),[X,Y]=go(max(0,t-.8)),u=t/p.life;trail(front,x,y,X,Y,min(1,(1-u)*2),v=>red(7-u*2.4-v*2.6));}

  // the red light behind the caster: every orb that comes home feeds it, and it sinks by itself
  let flood=0,beat=0;for(const b of P.orbs){const g=t-b.done;if(g>=0){flood=min(1.5,flood+.45*exp(-g*.075));beat=max(beat,exp(-g/2.2));}}
  flood=min(1,flood)*(1-smooth(47,62,t));
  if(flood>.03){
    for(let y=FLOOR-132;y<FLOOR;y++)for(let x=HX-44;x<HX+44;x++){
      const Y=(y-(HY-4))/(y<HY?64:44),X=(x+.5-HX)/(31+4*beat),lick=grain(x*2.6+P.u,y*1.2+t*7),d=hypot(X,Y)+(lick-.5)*(y<HY?.62:.3);
      if(d>1)continue;const k=(1-d);put(back,x,y,red(1.9+k*3+flood*.8),min(.72,k*1.5)*flood);
    }
    shine(HX,HY-4,66,.62*flood+.25*beat,.72);
    for(const b of P.orbs)for(const p of b.rise){const g=t-b.done;if(g<0||g>=p.life)continue;const u=g/p.life,x=HX+p.x+p.vx*g+2*sin(g*.3+p.ph),y=HY+p.y-p.up*g;trail(front,x,y,x,y+2+2*(1-u),min(1,(1-u)*1.8),v=>red(6.4-u*3-v*2));}
  }

  // the orbs
  for(const b of P.orbs){
    // the thread each still hangs by: it sags, thins, and parts in the middle
    if(t<b.snap+3){
      const [x,y]=b.at(t),cut=max(0,(t-b.snap)/3),long=hypot(x-TX,y-TY),n2=ceil(long*1.6);
      for(let i=0;i<=n2;i++){const u=i/n2;if(cut&&abs(u-.5)<cut*.5)continue;const sag=4*u*(1-u)*(3+t*.5)*(1-cut),w=(1-t/(b.snap+4))*2.6*(.35+abs(u-.5)*1.5);for(let j=-w;j<=w;j++)put(front,mix(TX,x,u)+j*.6,mix(TY,y,u)+sag+j*.6,red(3.6-abs(j)*.6),.95);}
    }
    // the tail: a thread that draws itself together into beads
    const end=min(t,b.done);
    if(t>b.home)for(let i=max(0,floor((t-13)*4));i<end*4-1&&i<b.way.length-1;i++){
      const [x1,y1]=b.way[i],[x2,y2]=b.way[i+1],l=hypot(x2-x1,y2-y1);if(l<.5)continue;
      for(let e=0;e<l;e+=.8){const age=t-(i+e/l)/4,u=age/13;if(u>=1||u<0)continue;const s=(x1+(x2-x1)*e/l)/b.bead*TAU+b.ph,bead=smooth(.15,.6,u)*cos(s),w=b.r*.62*(1-u)**.75*(1+1.05*bead)-smooth(.3,1,u)*.8;if(w<.2)continue;const x=x1+(x2-x1)*e/l,y=y1+(y2-y1)*e/l+.02*age*age;for(let d=-w;d<=w;d+=.8)put(front,x-(y2-y1)/l*d,y+(x2-x1)/l*d,red(6.6-u*5.2-abs(d)/w*1.5+(d<-w*.3?.6:0)),1.1-u*.35);}
      if(!(i&7))shine(x1,y1,13,.26*(1-(t-i/4)/13));
    }
    if(t>=b.done||t<1)continue;
    const [x,y]=b.at(t),[X,Y]=b.at(max(0,t-.3)),v=hypot(x-X,y-Y)/.3,pull=smooth(1.5,14,v)*(t>b.home?1:.5),wob=t<b.home+2?.24*exp(-t/9)*cos(t*b.beat+b.ph):0,c=v>.6?(x-X)/.3/v:1,s=v>.6?(y-Y)/.3/v:0,bob=t<b.home?sin(t*.5+b.ph)*.8:0;
    blob(front,x,y+bob,b.r*(1+wob+pull*1.5),b.r*(1-wob-pull*.22),c,s,5);
    shine(x,y,20,.42);
  }
  // the heart: a ring that closes on it, a knot of light, a few drops that splash
  for(const b of P.orbs){
    const g=t-b.done;if(g<0||g>=8)continue;
    const u=g/8,r=25*(1-u)**1.6+3;for(let j=-28;j<=28;j++)for(let i=-28;i<=28;i++){const e=abs(hypot(i,j*1.12)-r);if(e<1.5*(1-u)+.7&&grain(atan2(j,i)*22+b.u,g*9)>u*.5)put(front,HX+i,HY+j,red(5+u*2),.4+.55*u);}
    if(g<5){const k=1-g/5,q=3+5*k;for(let j=-9;j<=9;j++)for(let i=-9;i<=9;i++){const d=hypot(i,j)*(1+.14*sin(atan2(j,i)*5+b.ph));if(d<q)put(front,HX+i,HY+j,red(d<q*.45?7:d<q*.75?6:5),.55+.4*k);}star(front,HX,HY,12*k+1,k,RED[7],RED[6]);shine(HX,HY,60,.75*k);}
  }
  for(let o=0;o<glow.length;o++){let v=glow[o];if(v<=.01)continue;const x=o%W,y=o/W|0;v=min(1,v)*smooth(0,14,min(x,W-1-x,y,H-1-y));if(v>.01)front.light[o]=round(LAMP[0]*v)|round(LAMP[1]*v)<<8|round(LAMP[2]*v)<<16;}
  return {back,front};
}

export function render(n,seed=11){
  const {back,front}=halves(n,seed),o=back.color;
  for(let i=0;i<o.length;i++){const v=front.color[i];if(v)over(o,i,(v|0xff000000)>>>0,(v>>>24)/255);}
  return {w:W,h:H,color:o,light:front.light};
}
