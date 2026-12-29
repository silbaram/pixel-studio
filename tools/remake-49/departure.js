// A second drawing of arcane/blink-out, twice as fine, from its own code: nothing is scaled up from the old frames.
// Kept from the original: light rushes to the chest of someone (who is not drawn) and fills them while their outline
// crackles; after frame nine only their light is left, it is squeezed to a line, the line to a point, the point bursts;
// embers thrown to both sides and up, a ring over the floor, a violet ghost where they stood; the violets, the places, the
// sizes; forty-eight frames, once.
// New: it is a blow and its recoil. The light comes in straight, not in a spiral; the body is wrung thin ever faster and
// leaves the outlines it had behind; the burst springs back to their full shape, split all over, and its pieces go on, each
// by its own weight: splinters fly far, fall and skid, embers are thrown in an arc, dust is stopped at once by the air and
// hangs. The ghost has a hole blown in its chest that eats it.
// Its other half is arrival.js. `halves` gives what is behind the body and what is in front of it apart; the body itself is
// there up to frame 9. `render` puts the one over the other. Outside the forty-eight frames there is nothing at all.
import {clamp,dice,grain,keep,mix,smooth} from '../remake-1/relief-forge.js';
import {over,ramp} from '../remake-2/quiet-ink.js';

const W=272,H=192,LAST=48,GONE=10,POP=15.6,CX=136,FEET=160,TALL=76,TOP=84,MY=126,{sin,cos,floor,ceil,round,min,max,abs,hypot,sqrt,exp,acos,PI}=Math,TAU=PI*2;
const ARC=ramp('#140a26 #2b1252 #481c88 #6b2cc0 #9a48ec #c684ff #ecc8ff #ffffff'),arc=v=>ARC[clamp(round(v),0,7)];
// the light it gives, taken from its own ink; little green in it, so it does not bleach a pale ground
const LAMP=[(ARC[4]&255)*.36,(ARC[4]>>>8&255)*.2,(ARC[4]>>>16&255)*.36];
const wrap=(v,m)=>((v%m)+m)%m,BODY='l111 k13331 j1333311 j1333111 j13331221 j13212221 j1111121 h11113331211 g1333213222121 g13332122222121 g13322212222121 g1332212222211 f1333212222111 f1332212211111 f1332111111111 e1112212221111 e1311211111111 e1121113331111 f1122133221111 f1222133221121 f12222122211221 g1222132212221 h1211122122211 h1132122122211 h1321322122211 i11132212221 i133322122221 i133322122221 j13322112221 i131111121111 i133222122221 i13322212221 i13322122221 i13222122221 i13222122221 h11321111211111 h131133331222221 i1111111111111'.split(' ').map(r=>({at:2*(r.charCodeAt(0)-97)-24,tone:[...r.slice(1)].map(Number)}));
const lit=(x,y)=>{const r=BODY[y>>1];return y<0||!r?0:r.tone[(x-r.at)>>1]??0;};
// its outline, walked from the left foot over the head to the right foot, with the way out of it
const RIM=(()=>{const a=[],b=[];for(let y=0;y<TALL;y++){const r=BODY[y>>1];a.unshift([r.at-1,y,-1,0]);b.push([r.at+r.tone.length*2,y,1,0]);}return [...a,...[-1,0,1,2].map(x=>[x,-1,0,-1]),...b];})();

// how wide, how high and how white the body of light is from frame 10 on
const WRUNG=[[1,1,.9],[.84,1.03,1],[.5,1.09,1.4],[.17,1.16,1.8]];

const plan=keep(seed=>{
  const q=dice(seed,173);
  // the body cut into pieces, each cell given to the nearest of forty-six long crooked splinters
  const pieces=Array.from({length:46},(_,i)=>{const y=(i+q())/46*TALL,r=BODY[min(37,floor(y/2))],a=q.in(-.8,.8)+(q()<.6?PI/2:0);return {x:q.in(r.at,r.at+r.tone.length*2),y,c:cos(a),s:sin(a),cells:[]};}),own=new Map();
  for(let y=0;y<TALL;y++)for(let x=-24;x<24;x++){if(!lit(x,y))continue;let best=0,near=1e9;pieces.forEach((p,i)=>{const u=x-p.x,v=y-p.y,d=((u*p.c+v*p.s)/2.5)**2+(v*p.c-u*p.s)**2;if(d<near){near=d;best=i;}});own.set(y*64+x,best);}
  for(const [o,i] of own){const y=o+24>>6,x=o-y*64;pieces[i].cells.push({x,y,tone:lit(x,y),edge:own.get(o-1)!==i||own.get(o-64)!==i?1:own.get(o+1)!==i||own.get(o+64)!==i?-1:0});}
  return {
    u:q()*256,
    pieces:pieces.filter(p=>p.cells.length>3).map(({cells})=>{const m=cells.length,x=cells.reduce((a,c)=>a+c.x,0)/m,y=cells.reduce((a,c)=>a+c.y,0)/m,side=x+q.in(-6,6)>1?1:-1;return {cells:new Map(cells.map(c=>[c.y*64+c.x,c])),x:x+.5,y:y+.5,vx:side*(3+12.5*q()**1.3),vy:(y-38)*.07-q.in(0,3),spin:q.in(-.2,.2),life:q.in(10,20),big:max(...cells.map(c=>hypot(c.x-x,c.y-y)))};}),
    // straight in from all sides, none out of the floor
    rush:Array.from({length:26},(_,i)=>{const a=PI*.09-(i*7%26+q())/26*PI*1.18;return {a,d:q.in(62,104),t1:1.4+(i+q())/26*9,dur:q.in(4.5,6.5),far:i%3===0,fat:q()<.4,tx:q.in(-5,5),ty:q.in(-9,9)};}),
    inward:Array.from({length:20},(_,i)=>({side:i&1?1:-1,y:TOP+4+(i+q())/20*70,at:q.in(9.4,12.2),x:q.in(34,62),long:q.in(8,20)})),
    dust:Array.from({length:60},(_,i)=>({side:i&1?1:-1,y:q.in(-36,30),v:q.in(3.5,12.5),up:q.in(-1.2,2.6),drag:q.in(.24,.36),lift:q.in(.12,.5),sway:q.in(.8,2.6),ph:q()*TAU,life:q.in(15,30),fat:q()<.4})),
    embers:Array.from({length:46},(_,i)=>({side:i&1?1:-1,y:q.in(-36,20),v:q.in(3.2,10.5),up:q.in(.8,4.6),life:q.in(15,30),big:q()<.45,ph:q()*9})),
    splinters:Array.from({length:18},(_,i)=>({side:i&1?1:-1,y:q.in(-26,20),v:q.in(9,18),up:q.in(-.6,3.6),life:q.in(9,16),deep:q.in(-3,7)})),
    stars:Array.from({length:11},()=>({x:q.in(-46,46),y:q.in(-52,18),at:q.in(18,33),life:q.in(10,14.6),up:q.in(.1,.4)})),
  };
});

export function halves(n,seed=11){
  const t=floor(n),make=()=>({w:W,h:H,color:new Uint32Array(W*H),light:new Uint32Array(W*H)}),back=make(),front=make();
  if(!(t>=0&&t<LAST))return {back,front};
  const P=plan(seed),glow=new Float32Array(W*H);
  const put=(f,x,y,c,k=1)=>{x=floor(x);y=floor(y);const e=min(x,W-1-x,y,H-1-y);if(e<2)return;k=min(1,k)*(e<12?smooth(1,12,e):1);if(k>.03)over(f.color,y*W+x,c,k);};
  const shine=(x,y,r,power,wide=1)=>{
    for(let j=max(1,floor(y-r));j<=min(H-2,ceil(y+r));j++)for(let i=max(1,floor(x-r*wide));i<=min(W-2,ceil(x+r*wide));i++){const q=((i+.5-x)/wide)**2+(j+.5-y)**2;if(q<r*r){const k=1-sqrt(q)/r,o=j*W+i;glow[o]=max(glow[o],k*k*power);}}
  };
  const star=(f,x,y,s,k=1)=>{for(let i=ceil(s);i>0;i--)for(const [a,b] of [[i,0],[-i,0],[0,i],[0,-i]])put(f,x+a,y+b,arc(7.2-i*.9),k*(1-i/(s+1.6)));put(f,x,y,ARC[7],k);};

  // ---- light rushes in, ever faster, on straight ways to the chest
  for(const s of P.rush){
    const at=t=>{const u=clamp((t-s.t1+s.dur)/s.dur);return s.d*(1-u**2.3)+3;},u=(t-s.t1+s.dur)/s.dur;if(u<0||u>=1)continue;
    const d=at(t),m=min(26,max(3,(at(t-1)-d)*1.25)),f=s.far?back:front,c=cos(s.a),e=sin(s.a),x0=CX+s.tx,y0=MY-6+s.ty,k=smooth(0,.2,u);
    for(let i=0;i<m;i++){const v=i/m,x=x0+c*(d+i),y=y0+e*(d+i);if(y>FEET+2)break;put(f,x,y,arc(7.4-5*v),k*(1-.75*v));if(s.fat&&v<.5)put(f,x,y+1,arc(5.2-4*v),k*(1-v));}
    shine(x0+c*d,y0+e*d,9,.4*k);
  }

  // ---- it fills them from the chest outwards, until nothing of them is left to see
  if(t<GONE){
    const u=t/9,R=5+70*u**1.7;
    for(let y=0;y<TALL;y++){const r=BODY[y>>1];for(let x=r.at;x<r.at+r.tone.length*2;x++){
      const v=lit(x,y),d=hypot(x*1.1,y-36)+9*(grain(x*7+P.u,y*7-t*9)-.5)-R,rim=!lit(x-1,y)||!lit(x+1,y)||!lit(x,y-1);
      if(d<0){const k=clamp(-d/16);put(front,CX+x,TOP+y,d>-2.5&&t<8?ARC[7]:arc(3+v*.95+1.3*u*k+(rim?1.5:0)),mix(.34,.93,u**1.2)*(.55+.45*k)+(d>-2.5?.25:0));}
      else if(rim)put(front,CX+x,TOP+y,ARC[4],.25+.6*u);
    }}
    for(const [x,y,i,j] of RIM){put(back,CX+x,TOP+y,ARC[t<5?3:4],.2+.75*u);if(t>4)put(back,CX+x+i,TOP+y+j,ARC[2],.7*u);}
    shine(CX,MY-6,18+R,.3+.5*u*u);
  }
  // the crackle on the outline, dealt anew every second frame, more of it all the time
  if(t>0&&t<13){
    const s=t+1>>1,q=dice(seed*89+s,179),many=1+round(t*.55);
    for(let c=0;c<many;c++){
      const m=floor(q.in(8,20)),at=floor(q.in(0,RIM.length-m)),out=q.in(2,6),wide=t<GONE?1:WRUNG[t-GONE][0];let px,py;
      for(let i=0;i<=m;i+=2){const [x,y,a,b]=RIM[at+i],d=1.5+out*sin(PI*i/m)*q.in(0,1.25),X=CX+x*wide+a*d,Y=TOP+y+b*d+q.in(-1,1);if(i){const l=max(1,ceil(max(abs(X-px),abs(Y-py))));for(let e=0;e<=l;e++){const x=mix(px,X,e/l),y=mix(py,Y,e/l);put(front,x+(a||1),y,ARC[3],.6);put(front,x,y,ARC[i>m*.3&&i<m*.7?7:5]);}}px=X;py=Y;}
      shine(px,py,10,.4);
    }
  }

  // ---- only their light is left. It is wrung thin, and the outlines it has had stay behind for a moment
  const shape=(sx,sy)=>(x,y)=>lit(floor((x+.5-CX)/sx),floor(TALL/2+(y+.5-MY+4)/sy));
  const echo=(sx,sy,c,k)=>{const on=shape(sx,sy);for(let y=floor(MY-4-38*sy);y<=MY-4+38*sy;y++)for(let x=floor(CX-18*sx)-1;x<=CX+21*sx+1;x++)if(on(x,y)&&(!on(x-1,y)||!on(x+1,y)||!on(x,y-1)))put(back,x,y,c,k);};
  if(t>=GONE&&t<14){
    const i=t-GONE,[sx,sy,heat]=WRUNG[i],on=shape(sx,sy);
    for(let e=1;e<=i;e++){const [a,b]=WRUNG[i-e];echo(a,b,ARC[e<2?4:e<3?3:2],.95-.22*e);if(a-sx>.25)echo((a+sx)/2,(b+sy)/2,ARC[5],.6);}
    for(let y=floor(MY-4-38*sy)-1;y<=MY-3+38*sy;y++)for(let x=floor(CX-18*sx)-2;x<=CX+21*sx+2;x++){
      const v=on(x,y),l=on(x-1,y),r=on(x+1,y),a=on(x,y-1),b=on(x,y+1);if(!v){if(l||r||a||b)put(front,x,y,ARC[3],.85);continue;}
      put(front,x,y,!l||!r||!a?ARC[7]:arc(3.1+v*.95+heat+.5*(1-abs(y-MY)/40)));
    }
    shine(CX,MY,[72,66,58,50][i],[.75,.8,.85,.95][i]);
  }
  for(const d of P.inward){const b=t-d.at;if(b<0||b>4)continue;const x=max(6,d.x*(1-(b/4)**1.7));for(let i=0;i<d.long;i++)put(front,CX+d.side*(x+i),d.y,arc(6.6-4.4*i/d.long),(1-i/d.long)*smooth(-.6,1,b));}
  if(t===14||t===15){
    const tall=t===14?37:9,fat=t===14?1.6:4.2,cy=MY-3;
    if(t===14)echo(.17,1.16,ARC[4],.7);
    for(let y=floor(cy-tall);y<=cy+tall;y++){const w=fat*sqrt(max(0,1-((y+.5-cy)/tall)**2))+.3;for(let x=floor(CX-w-2);x<=CX+w+2;x++){const d=abs(x+.5-CX)-w;if(d<2)put(front,x,y,d<-.9?ARC[7]:d<0?ARC[6]:d<1?ARC[4]:ARC[2],d<0?1:d<1?.85:.5);}}
    // what is pulled in from above and below, late
    if(t===15)for(const s of [-1,1])for(let i=0;i<24;i++)put(front,CX,cy+s*(tall+i),arc(6-i*.2),.95-i*.038);
    shine(CX,cy,t===14?44:30,1);
  }

  const b=t-POP;
  if(b>0){
    // ---- the ghost: their shape in deep violet. The blow has gone through the chest, and the hole grows
    if(t<38){
      const k=b/22,hole=1+50*k**1.25,part=1+.32*(1-exp(-b*.12));
      for(let y=TOP-3;y<FEET;y++)for(let x=CX-32;x<CX+36;x++){
        const slip=(grain(y*11+P.u,40)-.5)*16*k,u=floor((x+.5-CX-slip)/part),v=lit(u,y-TOP);if(!v)continue;
        const g=grain(x*8+P.u,y*8+t),d=hypot(x-CX,(y-MY+4)*.8)-hole+13*(g-.5);if(d<0||g<k*1.25-.35)continue;
        put(back,x,y,d<1.6?arc(5.4-2.4*k):arc(1.5+v*.85-.9*k),(d<1.6?.85:.72)*(1-smooth(.45,1,k)));
      }
    }
    // ---- the recoil: the shape springs back to its full size, in splits, and its pieces fly apart
    for(const s of P.pieces){
      if(b>s.life)continue;const k=b/s.life,e=(1-exp(-.19*b))/.19,x=CX+s.x+s.vx*e,y=min(FEET+3,TOP+s.y+s.vy*e+.09*b*b),c=cos(s.spin*b),d=sin(s.spin*b),small=1-.72*k**1.3,R=ceil(s.big*small)+1;
      for(let j=-R;j<=R;j++)for(let i=-R;i<=R;i++){
        const X=floor(x)+i,Y=floor(y)+j,u=(X+.5-x)/small,v=(Y+.5-y)/small,p=s.cells.get(floor(s.y+v*c-u*d)*64+floor(s.x+u*c+v*d));if(!p)continue;
        put(front,X,Y,p.edge>0?arc(7-2.4*k):p.edge<0?arc(3.8-1.4*k):arc(5.8-2.6*k+.4*p.tone-.4),1-smooth(.8,1,k));
      }
      if(k<.5)shine(x,y,12,.35*(1-k));
    }
    // the flash of it: short, jagged, wide rather than high
    if(t<20){
      const i=t-16,m=[30,50,40,20][i],q=dice(seed*83+t,181);
      for(let r=0;r<11;r++){const g=r/11*TAU+q.in(-.2,.2),long=m*q.in(.4,1)*(.45+.55*abs(cos(g))),fat=[2.8,2.2,1.4,.8][i];for(let d=i*7;d<long;d+=.5){const w=fat*(1-d/long),x=CX+cos(g)*d,y=MY-3+sin(g)*d*.8;for(let e=-w;e<=w;e++)put(front,x-sin(g)*e,y+cos(g)*e,arc(7-3*d/long-i*.4),1-.6*d/long);}}
      const l=[34,72,60,40][i];for(let x=8;x<l;x++)for(const s of [-1,1]){if(x>l*.65&&x&1)continue;put(front,CX+s*x,MY-3,arc(7.2-3.6*x/l),1-x/l*.8);if(x<l*.4)put(front,CX+s*x,MY-2,arc(5.6-3*x/l),.8);}
    }
    if(t<25)star(front,CX,MY-3,11*(1-b/10),1-b/13);
    // ---- the ring over the floor: thin and fast, soon in pieces
    if(b<16){
      const k=b/16,R=10+72*(1-exp(-b*.24)),q=x=>sqrt(max(0,1-(x/R)**2))*R*.2;
      for(const way of [-1,1])for(let i=-ceil(R);i<=R;i++){
        const g=way*acos(clamp(i/R,-1,1)),torn=grain(g*120+P.u,90);if(torn<smooth(.12,1,k)*1.02)continue;
        const y=FEET+.5+way*q(i+.5),steep=min(9,abs(q(i)-q(i+1))),f=way>0?front:back;for(let j=0;j<=steep+(k<.35?1:0);j++)put(f,CX+1+i,y-way*j,arc((j?5.6:7)-2.8*k),1-.55*k);put(f,CX+1+i,y+1,ARC[3],.8*(1-k));
      }
    }
    // ---- three weights. Dust: thrown hard, stopped by the air, left hanging, and it rises
    for(const s of P.dust){
      if(b>s.life)continue;const k=b/s.life,e=(1-exp(-s.drag*b))/s.drag,v=exp(-s.drag*b),x=CX+s.side*(7+s.v*e)+s.sway*sin(b*.22+s.ph)*(1-v),y=MY-3+s.y*min(1,.35+b*.22)-s.up*e-s.lift*b*(1-v),a=1-smooth(.55,1,k),m=min(b*1.2,s.v*v*.8);if(b<2)continue;
      for(let i=0;i<=m;i++)put(front,x-s.side*i,y,arc(7-3.6*k-3*i/(m+1)),a*(1-.7*i/(m+1)));put(front,x,y+1,arc(4.4-2.6*k),a*.8);if(s.fat&&k<.6){put(front,x+1,y,arc(6-3.6*k),a);put(front,x+1,y+1,arc(4-2.6*k),a*.8);}
    }
    // embers: they keep what they were given, go up, over, and down
    for(const s of P.embers){
      if(b>s.life)continue;const at=b=>{const e=(1-exp(-.075*b))/.075;return [CX+s.side*(1+s.v*e),MY-3+s.y*min(1,.3+b*.25)-s.up*e+.085*b*b];},[x,y]=at(b);if(y>FEET+4)continue;
      const k=b/s.life,[X,Y]=at(max(0,b-1.1)),m=max(1,hypot(x-X,y-Y)),a=(1-smooth(.7,1,k))*(k>.5&&wrap(b*.31+s.ph,1)<.3?.45:1);
      for(let i=0;i<=m;i++)put(front,mix(x,X,i/m),mix(y,Y,i/m),arc(6.9-2.9*k-3.4*i/m),a*(1-.75*i/m));if(s.big){put(front,x+1,y,arc(6-3*k),a);put(front,x,y+1,arc(4.8-2.4*k),a);put(front,x+1,y+1,arc(3.6-2*k),a);}
      if(k<.7)shine(x,y,7,.34*a);
    }
    // splinters: far and fast, down on the floor, and on along it
    for(const s of P.splinters){
      if(b>s.life)continue;const fly=b=>{const e=(1-exp(-.13*b))/.13,y=MY-3+s.y*.5-s.up*b+.24*b*b,f=FEET+1+s.deep;return [CX+s.side*(3+s.v*e*.72),min(y,f)];},k=b/s.life,[x,y]=fly(b),[X,Y]=fly(max(.1,b-1.3)),m=max(1,hypot(x-X,y-Y)),a=1-smooth(.6,1,k);
      for(let i=0;i<=m;i++){const v=i/m;put(front,mix(x,X,v),mix(y,Y,v),arc(7.2-4.4*v-1.6*k),a*(1-.6*v));if(v<.45)put(front,mix(x,X,v),mix(y,Y,v)+1,arc(5-3*v-1.4*k),a);}shine(x,y,9,.4*a);
    }
    for(const s of P.stars){const e=t-s.at;if(e<0||e>s.life)continue;star(front,CX+s.x,MY+s.y-s.up*e,3*sin(PI*e/s.life),sin(PI*e/s.life));}
    shine(CX,MY-3,92,exp(-b*.24),1.25);shine(CX,FEET,60,.7*exp(-b*.2),1.6);
  }
  for(let j=1;j<H-1;j++)for(let i=1;i<W-1;i++){
    const o=j*W+i,v=glow[o]&&min(1,glow[o])*smooth(0,14,min(i,W-1-i,j,H-1-j));if(v>.012)front.light[o]=round(LAMP[0]*v)|round(LAMP[1]*v)<<8|round(LAMP[2]*v)<<16;
  }
  return {back,front};
}
export function render(n,seed=11){
  const {back,front}=halves(n,seed);
  for(let o=0;o<W*H;o++){const v=front.color[o];if(v)over(back.color,o,(v|0xff000000)>>>0,(v>>>24)/255);}
  return {w:W,h:H,color:back.color,light:front.light};
}
