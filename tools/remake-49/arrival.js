// A second drawing of arcane/blink-in, twice as fine, from its own code: nothing is scaled up from the old frames.
// Kept from the original: bits of light spiral in out of nowhere, a point, a line as high as a body, the line opens into a
// white silhouette, and at frame fifteen someone (who is not drawn) stands in it; the light cools off them with a crackle, a
// ring runs over the floor, sparks skim along it, stars drift up; the violets, the places, the sizes; forty-two frames, once.
// New: it is a pull that ends in a landing. The spiral is a wheel of torn arms that turns faster the smaller it gets, and is
// gone in one frame; the line stands still for a breath; the body of light opens above the floor, comes down on it, spreads
// under its own weight, and throws up a crest that runs out and tears. What light is left drains from head to feet.
// Its other half is departure.js. `halves` gives what is behind the body and what is in front of it apart; the body itself is
// there from frame 15. `render` puts the one over the other. Outside the forty-two frames there is nothing at all.
import {clamp,dice,grain,keep,mix,smooth} from '../remake-1/relief-forge.js';
import {over,ramp} from '../remake-2/quiet-ink.js';

const W=272,H=192,LAST=42,HERE=15,CX=136,FEET=160,TALL=76,TOP=84,MY=126,{sin,cos,floor,ceil,round,min,max,abs,hypot,sqrt,exp,log,tanh,atan2,PI}=Math,TAU=PI*2;
const ARC=ramp('#140a26 #2b1252 #481c88 #6b2cc0 #9a48ec #c684ff #ecc8ff #ffffff'),arc=v=>ARC[clamp(round(v),0,7)];
// the light it gives, taken from its own ink; little green in it, so it does not bleach a pale ground
const LAMP=[(ARC[4]&255)*.36,(ARC[4]>>>8&255)*.2,(ARC[4]>>>16&255)*.36];
const wrap=(v,m)=>((v%m)+m)%m;
// the one who arrives, every second row: how far in it begins, then how light it is, in three steps
const BODY='l111 k13331 j1333311 j1333111 j13331221 j13212221 j1111121 h11113331211 g1333213222121 g13332122222121 g13322212222121 g1332212222211 f1333212222111 f1332212211111 f1332111111111 e1112212221111 e1311211111111 e1121113331111 f1122133221111 f1222133221121 f12222122211221 g1222132212221 h1211122122211 h1132122122211 h1321322122211 i11132212221 i133322122221 i133322122221 j13322112221 i131111121111 i133222122221 i13322212221 i13322122221 i13222122221 i13222122221 h11321111211111 h131133331222221 i1111111111111'.split(' ').map(r=>({at:2*(r.charCodeAt(0)-97)-24,tone:[...r.slice(1)].map(Number)}));
const lit=(x,y)=>{const r=BODY[y>>1];return y<0||!r?0:r.tone[(x-r.at)>>1]??0;};
// its outline, walked from the left foot over the head to the right foot, with the way out of it
const RIM=(()=>{const a=[],b=[];for(let y=0;y<TALL;y++){const r=BODY[y>>1];a.unshift([r.at-1,y,-1,0]);b.push([r.at+r.tone.length*2,y,1,0]);}return [...a,...[-1,0,1,2].map(x=>[x,-1,0,-1]),...b];})();

const plan=keep(seed=>{
  const q=dice(seed,163);
  return {
    u:q()*256,
    bits:Array.from({length:120},(_,i)=>({a:(i%3)/3*TAU+q.in(-.75,.75),r:q.in(30,96),spin:q.in(3.2,4.4),t0:q.in(-2,2.4),t1:i%6?q.in(5.8,7.2):q.in(7.6,9.6),y:q.in(-34,30),fat:q()<.34,far:q()<.5})),
    // what the opening line throws off to both sides
    dashes:Array.from({length:22},(_,i)=>({side:i&1?1:-1,y:TOP+6+(i+q())/22*66,at:q.in(10.6,12.6),v:q.in(4,9),long:q.in(5,13)})),
    skims:Array.from({length:18},(_,i)=>({side:i&1?1:-1,v:q.in(3.6,10.5),deep:q.in(-5,9),hop:q.in(.2,1.5),at:q.in(14,15.2),life:q.in(11,21)})),
    motes:Array.from({length:32},(_,i)=>{const [x,y,nx]=RIM[floor(q.in(8,RIM.length-8))];return {x:x+nx*q.in(0,5),y,vx:nx*q.in(.2,1.3),up:q.in(.45,1.15),sway:q.in(.8,2.2),ph:q()*TAU,at:15+q.in(0,9.6),life:q.in(12,17.2),star:i%3===0};}),
  };
});

export function halves(n,seed=12){
  const t=floor(n),make=()=>({w:W,h:H,color:new Uint32Array(W*H),light:new Uint32Array(W*H)}),back=make(),front=make();
  if(!(t>=0&&t<LAST))return {back,front};
  const P=plan(seed),glow=new Float32Array(W*H);
  const put=(f,x,y,c,k=1)=>{x=floor(x);y=floor(y);const e=min(x,W-1-x,y,H-1-y);if(e<2)return;k=min(1,k)*(e<12?smooth(1,12,e):1);if(k>.03)over(f.color,y*W+x,c,k);};
  const shine=(x,y,r,power,wide=1)=>{
    for(let j=max(1,floor(y-r));j<=min(H-2,ceil(y+r));j++)for(let i=max(1,floor(x-r*wide));i<=min(W-2,ceil(x+r*wide));i++){const q=((i+.5-x)/wide)**2+(j+.5-y)**2;if(q<r*r){const k=1-sqrt(q)/r,o=j*W+i;glow[o]=max(glow[o],k*k*power);}}
  };
  const star=(f,x,y,s,k=1)=>{for(let i=ceil(s);i>0;i--)for(const [a,b] of [[i,0],[-i,0],[0,i],[0,-i]])put(f,x+a,y+b,arc(7.2-i*.9),k*(1-i/(s+1.6)));put(f,x,y,ARC[7],k);};

  // ---- the spiral: three torn arms, wound in, and the bits that ride on them. Above it is wide, towards the floor flat
  const flat=v=>.6-.24*tanh(2.2*v);
  if(t<8){
    const wind=Float32Array.from({length:104},(_,r)=>1.9*log((r+.5)/9+1)),u=t/7.3,R=100*(1-u*u),turn=2.2*u+4.6*u**3,thin=smooth(-1.5,2,t);
    for(let y=floor(MY-R*.84);y<=MY+R*.37;y++)for(let x=floor(CX-R);x<=CX+R;x++){
      const dx=x+.5-CX,Y=y+.5-MY;if(hypot(dx,Y/.84)>R)continue;let dy=Y/.6;for(let i=0;i<3;i++)dy=Y/flat(dy/hypot(dx,dy));const r=hypot(dx,dy);if(r>R||r<2)continue;
      const g=atan2(dy,dx),p=(g+wind[floor(r)]-turn)/TAU*3,v=wrap(p,1);if(v>.56)continue;const k=wrap(floor(p),3),strand=grain(r*2.1+k*70+P.u,v*34+t*3),wide=.2+.36*strand-.2*(r/R)**3;if(v>wide)continue;
      const e=v/wide,torn=grain(r*3.4-t*9+P.u,v*90+k*40);if(torn<.44-.25*e+.35*(r/R)**4)continue;
      put(back,x,y,arc(1.3+4.4*e**1.7+(torn-.5)*1.4+1.2*u),(.28+.6*e)*thin);
    }
  }
  if(t<11)for(const b of P.bits){
    const at=s=>{const u=clamp((s-b.t0)/(b.t1-b.t0)),r=b.r*(1-u**2.1),g=b.a+b.spin*(.55*u+.9*u**3),v=sin(g);return [CX+cos(g)*r,min(FEET+3,MY+v*r*flat(v)+(b.t1>7.4?b.y*smooth(.55,1,u):0))];};
    if(t<b.t0||t>=b.t1)continue;
    const f=b.far?back:front;let [X,Y]=at(t),way=0;put(f,X,Y,ARC[7]);
    for(let i=1;i<=34&&way<13;i++){const [x,y]=at(t-i*.045),d=hypot(x-X,y-Y);if(d<.8)continue;way+=d;X=x;Y=y;const v=way/14;put(f,x,y,arc(6.6-5*v),1-v*.7);if(b.fat&&v<.4)put(f,x,y+1,arc(4.6-4*v),1-v);}
  }
  if(t<8)shine(CX,MY,30+t*4,.12+.5*(t/7)**2,1.2);

  // ---- the point, then the line: a needle of light that grows from its middle and stands a little above the floor
  const needle=(cy,tall,fat)=>{for(let y=floor(cy-tall);y<=cy+tall;y++){const w=fat*sqrt(max(0,1-((y+.5-cy)/tall)**2))+.3;for(let x=floor(CX-w-2);x<=CX+w+2;x++){const d=abs(x+.5-CX)-w;if(d<2)put(front,x,y,d<-.9?ARC[7]:d<0?ARC[6]:d<1?ARC[4]:ARC[2],d<0?1:d<1?.85:.5);}}};
  if(t===6)needle(MY,3,1.6);
  if(t===7){star(front,CX,MY,15);needle(MY,6,3.4);for(let i=9;i<26;i+=2)for(const s of [-1,1])put(front,CX+s*i,MY,ARC[4],1-i/28);shine(CX,MY,44,1);}
  if(t>7&&t<11){
    const k=t-8,tall=[17,34,43][k],cy=[MY-2,MY-3,MY-4][k];needle(cy,tall,[3,2.3,1.7][k]);
    for(let i=0;i<9;i++)for(const s of [-1,1])put(front,CX,cy+s*(tall+i),arc(6-i*.5),.9-i*.1);
    if(k<2){const s=[13,7][k];for(let i=1;i<s;i++)for(const e of [-1,1])put(front,CX+e*(i+2),MY,arc(6-i*.35),1-i/s);}
    shine(CX,cy,[46,52,56][k],.8);shine(CX,FEET,30,.2+.2*k,1.5);
  }

  // ---- the line opens: a body of light, its two edges thrown apart; it is still in the air, comes down, and spreads
  const cast=(sx,sy,lift,heat)=>{
    const on=(x,y)=>lit(floor((x+.5-CX)/sx),floor(TALL-(FEET-lift-y-.5)/sy)),top=floor(FEET-lift-TALL*sy)-1;
    for(let y=top;y<=FEET-lift;y++)for(let x=floor(CX-20*sx)-1;x<=CX+21*sx+1;x++){
      const v=on(x,y),l=on(x-1,y),r=on(x+1,y),a=on(x,y-1),b=on(x,y+1);
      if(!v){if(l||r||a||b)put(front,x,y,ARC[3],.85);continue;}
      const near=!l||!r?0:!on(x-2,y)||!on(x+2,y)?1:2;put(front,x,y,near===0||!a?ARC[7]:arc((near===1?.6:0)+3.3+v*.95+heat-.018*abs(y-MY)));
    }
  };
  if(t>10&&t<HERE){
    const k=t-11;cast([.17,.52,.9,1.13][k],[1.03,1.03,1.01,.955][k],[8,7,3,0][k],[1.3,.9,.6,.5][k]);
    shine(CX,MY-4,[58,64,70,78][k],[.75,.8,.85,1][k]);shine(CX,FEET,44,.4+.15*k,1.6);
  }
  for(const d of P.dashes){
    const b=t-d.at;if(b<0||b>5)continue;const x=9+d.v*(1-exp(-b*.45))/.45,m=d.long*(1-b/6);
    for(let i=0;i<m;i++)put(front,CX+d.side*(x-i),d.y,arc(6.6-4*i/m-b*.4),(1-b/5.5)*(1-.6*i/m));
  }

  // ---- the landing: a crest of light runs out over the floor, high at first, torn in the end
  {
    const b=t-14+.5,k=b/19;
    if(b>0&&k<1)for(const part of [0,1]){
      const R=9+64*(1-exp(-b*.17)),f=part?front:back,way=part?1:-1,bow=x=>sqrt(max(0,1-(x/R)**2))*R*.2;
      // column by column, so that no cell is laid over twice
      for(let i=-ceil(R);i<=R;i++){
        const y=FEET+.5+way*bow(i+.5),steep=min(9,abs(bow(i)-bow(i+1))),g=way*Math.acos(clamp(i/R,-1,1)),wave=grain(g*52+P.u,b*2.5+9),torn=grain(g*110+P.u,60);if(torn<smooth(.35,1.05,k)*1.05)continue;
        const h=max(1,(3+15*wave*wave)*(1-k)**1.9*min(1,.55+b*.45))+(part?0:steep);
        for(let j=part?-steep:0;j<h;j++){const v=max(0,j/h);put(f,CX+1+i,y-j,v>.75||h<2.2?arc(7-2.4*k):arc(5.2-2.2*v-2.4*k+(j<1?1:0)),(1-.5*k)*(h>2.2?.5+.5*abs(v-.4):1));}
        put(f,CX+1+i,y+1+(part?steep:0),ARC[3],.7*(1-k));
      }
    }
    if(b>0)shine(CX,FEET,min(74,26+b*7),.95*exp(-b*.13),1.5);
  }
  for(const s of P.skims){
    const b=t-s.at;if(b<0||b>s.life)continue;const k=b/s.life,e=(1-exp(-.15*b))/.15,v=s.v*exp(-.15*b),x=CX+s.side*(10+s.v*e),y=FEET+s.deep*min(1,e/5)-abs(sin(b*.55))*s.hop*4*(1-k),m=1+v*1.5,f=s.deep<0?back:front;
    for(let i=0;i<m;i++)put(f,x-s.side*i,y,arc(7-4*i/m-2.4*k),(1-k*.6)*(1-.7*i/m));if(k<.7)put(f,x,y+1,ARC[3],.7);
  }

  // ---- someone stands in it: what light is left runs down them into the floor, the face is free first
  if(t>=HERE){
    const b=t-HERE,low=(b-1.5)*8;
    for(let y=0;y<TALL;y++){const r=BODY[y>>1];for(let x=r.at;x<r.at+r.tone.length*2;x++){
      const v=lit(x,y),k=clamp(1-(b-y/TALL*6.5)/6.5),rim=!lit(x-1,y)||!lit(x+1,y)||!lit(x,y-1),ahead=abs(y-low-2.5*sin(x*.35+b));
      if(k>0)put(front,CX+x,TOP+y,rim?arc(4.5+2.5*k):arc(2.6+v*.95+1.7*k),(rim?.96:.9)*k**(rim?.6:1.05));
      if(b>1&&ahead<2.2)put(front,CX+x,TOP+y,ARC[ahead<1?7:6],.8*(1-b/14));
    }}
    if(b<11)for(const [x,y,i,j] of RIM){put(back,CX+x,TOP+y,ARC[b<4?4:3],.9*(1-b/11));put(back,CX+x+i,TOP+y+j,ARC[2],.6*(1-b/11));}
    shine(CX,MY,78,.85*exp(-b*.17));
  }
  // the crackle that sticks to the outline, dealt anew every second frame
  if(t>=13&&t<29){
    const s=t>>1,q=dice(seed*97+s,167),fade=1-smooth(16,30,t),many=round(5*fade);
    for(let c=0;c<many;c++){
      const m=floor(q.in(8,20)),at=floor(q.in(0,RIM.length-m)),out=q.in(2,6);let px,py;
      for(let i=0;i<=m;i+=2){const [x,y,a,b]=RIM[at+i],d=1.5+out*sin(PI*i/m)*q.in(0,1.25),X=CX+x+a*d,Y=TOP+y+b*d+q.in(-1,1);if(i){const l=max(1,ceil(max(abs(X-px),abs(Y-py))));for(let e=0;e<=l;e++){const x=mix(px,X,e/l),y=mix(py,Y,e/l);put(front,x+(a||1),y,ARC[3],.6*fade);put(front,x,y,ARC[i>m*.3&&i<m*.7?7:5],.4+.6*fade);}}px=X;py=Y;}
      shine(px,py,10,.4*fade);
    }
  }
  // the flare across the chest as it is done
  if(t>=14&&t<20){const b=t-14,m=[46,40,30,20,12,6][b];for(let i=0;i<m;i++)for(const s of [-1,1]){if(i>m*.6&&i&1)continue;put(front,CX+s*(i+12),MY-6,arc(7-3.6*i/m),(1-i/m)*(1-b/7));}}

  // ---- light that weighs nothing rises off them
  for(const m of P.motes){
    const b=t-m.at;if(b<0||b>m.life)continue;const k=b/m.life,x=CX+m.x+m.vx*(1-exp(-b*.2))/.2+m.sway*sin(b*.3+m.ph),y=TOP+m.y-m.up*b-.012*b*b,a=smooth(0,.12,k)*(1-smooth(.7,1.04,k));
    if(m.star)star(front,x,y,1+2.2*sin(PI*min(1,k*1.15)),a);else{put(front,x,y,arc(7-3.4*k),a);put(front,x,y+1,arc(4.6-2*k),a*.8);if(k<.5)put(front,x+1,y,arc(5-2*k),a*.8);}
    shine(x,y,7,.3*a);
  }
  for(let j=1;j<H-1;j++)for(let i=1;i<W-1;i++){
    const o=j*W+i,v=glow[o]&&min(1,glow[o])*smooth(0,14,min(i,W-1-i,j,H-1-j));if(v>.012)front.light[o]=round(LAMP[0]*v)|round(LAMP[1]*v)<<8|round(LAMP[2]*v)<<16;
  }
  return {back,front};
}
export function render(n,seed=12){
  const {back,front}=halves(n,seed);
  for(let o=0;o<W*H;o++){const v=front.color[o];if(v)over(back.color,o,(v|0xff000000)>>>0,(v>>>24)/255);}
  return {w:W,h:H,color:back.color,light:front.light};
}
