// A second drawing of spawn/respawn-beam, twice as fine, from its own code: nothing is scaled up from the old frames.
// Kept from the original: a guide line drops to a mark on the floor, a straight pillar of mint light slams onto it, a bar
// climbs from the feet and writes someone in row by row, white-hot rows cool to their colours, the pillar thins and lifts;
// sparks along the floor, rings, stars that rise in the light; the mints, the places, the sizes; seventy-five frames, once.
// New: the pillar is a thing with weight. It falls as a lance, its foot splays on the floor and throws up a crest and dust,
// and the blow runs back up through it. The bar is a hoop round the body; bits come in from the wall of light to the row
// that is being written, and every row has its own heat, so white, mint and deep green follow each other up the body.
// The one who comes back (who is not drawn) is there from frame 42. Until then what has been written is light in the shape of
// them, and it thins from the feet up once they stand in it.
// `halves` gives what is behind the body and what is in front of it apart; `render` puts the one over the other. Outside the
// seventy-five frames there is nothing at all.
import {clamp,dice,grain,keep,mix,smooth} from '../remake-1/relief-forge.js';
import {over,ramp} from '../remake-2/quiet-ink.js';

const W=256,H=300,LAST=75,HERE=42,HIT=9.6,WRITE=12,SPAN=28.5,LIFT=44.1,CX=128,FEET=272,TALL=76,TOP=196,WIDE=30,{sin,cos,floor,ceil,round,min,max,abs,hypot,sqrt,exp,acos,PI}=Math,TAU=PI*2;
const MINT=ramp('#061e1b #0c3e36 #136a5a #1f9c80 #45d1a8 #a8f5d8 #ffffff'),mint=v=>MINT[clamp(round(v),0,6)];
// the light it gives, taken from its own ink; little red in it, so it does not bleach a pale ground
const LAMP=[(MINT[4]&255)*.29,(MINT[4]>>>8&255)*.38,(MINT[4]>>>16&255)*.38];
const wrap=(v,m)=>((v%m)+m)%m;
// the shape that is written, every second row: how far in it begins, then how light it is, from the outline up in six steps
const BODY='l000 k05540 j0555410 j0544110 j04441320 j04312220 j0011120 h00005441300 g0554314333020 g05443133342020 g04432213222020 g0543212222200 f0554202222100 f0543202211100 f0543011111100 e0113202221110 e0511201111110 e0131105441110 f0133044321110 f0333144321120 f03332133201220 g0322143202220 h0211132022200 h0143132022200 h0421432032200 i01143203220 i044432033220 i044432033220 j04432012220 i041111031110 i044332033220 i04432203220 i04432033220 i04332033220 i04322032220 h01431000210000 h051155550333330 i0000000000000'.split(' ').map(r=>({at:2*(r.charCodeAt(0)-97)-24,tone:[...r.slice(1)].map(Number)}));
const lit=(x,y)=>{const r=BODY[y>>1];return y<0||!r?-1:r.tone[(x-r.at)>>1]??-1;},on=(x,y)=>lit(x,y)>=0;
const RIM=(()=>{const a=[];for(let y=0;y<TALL;y++){const r=BODY[y>>1];a.push([r.at-1,y,-1],[r.at+r.tone.length*2,y,1]);}for(let x=-1;x<3;x++)a.push([x,-1,0]);return a;})();
// the bar: how far up it is, and when it wrote a row
const climb=t=>(.5-.5*cos(PI*clamp((t-WRITE)/SPAN)))*(TALL+4),wrote=y=>WRITE+SPAN*acos(1-2*clamp((TALL-y)/(TALL+4)))/PI;

const plan=keep(seed=>{
  const q=dice(seed,191);
  return {
    u:q()*256,
    lines:Float32Array.from({length:TALL>>1},()=>q()),
    drawn:Array.from({length:18},(_,i)=>({side:i&1?1:-1,d:q.in(40,84),t1:1.5+i*.48+q.in(0,.6),dur:q.in(4.5,7),y:q.in(-3,5)})),
    sparks:Array.from({length:46},(_,i)=>({side:i&1?1:-1,x:q.in(0,14),v:q.in(3.4,9.6),up:q.in(1,9)*q.in(.4,1),life:q.in(9,22),fat:q()<.4,deep:q.in(-3,6)})),
    dust:Array.from({length:14},(_,i)=>({side:i&1?1:-1,x:q.in(12,26),v:q.in(2.2,6),up:q.in(.1,.5),r:q.in(6,11),life:q.in(15,25),u:q()*256,w:q()*256})),
    bits:Array.from({length:64},(_,i)=>{const y=floor((1-(i+q())/64)*TALL),r=BODY[clamp(y>>1,0,37)],side=q()<.5?-1:1;return {y,side,x:side<0?r.at+q.in(0,8):r.at+r.tone.length*2-q.in(0,8),up:q.in(2,16),dur:q.in(4,7)};}),
    spits:Array.from({length:34},(_,i)=>({side:i&1?1:-1,at:WRITE+.6+(i+q())/34*27,x:q.in(14,30),v:q.in(2.8,9),up:q.in(-.6,3.6),life:q.in(5,11)})),
    motes:Array.from({length:44},(_,i)=>({x:q.in(-39,39),y:q.in(2,150),up:q.in(1.6,5),at:10+(i+q())/44*40,life:q.in(12,26),star:i%4===0,ph:q()*TAU})),
    ends:Array.from({length:18},(_,i)=>{const [x,y,s]=RIM[floor(q()*RIM.length)];return {x,y,vx:s*q.in(.2,1.5),up:q.in(.6,2.4),at:41+q.in(0,3),life:q.in(13,29),star:i%3===0,ph:q()*TAU};}),
  };
});
const rise=new Float32Array(W*H);

export function halves(n,seed=12){
  const t=floor(n),make=()=>({w:W,h:H,color:new Uint32Array(W*H),light:new Uint32Array(W*H)}),back=make(),front=make();
  if(!(t>=0&&t<LAST))return {back,front};
  const P=plan(seed),glow=new Float32Array(W*H),b=t-HIT;
  const put=(f,x,y,c,k=1)=>{x=floor(x);y=floor(y);const e=min(x,W-1-x,y,H-1-y);if(e<2)return;k=min(1,k)*(e<12?smooth(1,12,e):1);if(k>.03)over(f.color,y*W+x,c,k);};
  const shine=(x,y,r,power,wide=1)=>{
    for(let j=max(1,floor(y-r));j<=min(H-2,ceil(y+r));j++)for(let i=max(1,floor(x-r*wide));i<=min(W-2,ceil(x+r*wide));i++){const q=((i+.5-x)/wide)**2+(j+.5-y)**2;if(q<r*r){const k=1-sqrt(q)/r,o=j*W+i;glow[o]=max(glow[o],k*k*power);}}
  };
  const star=(f,x,y,s,k=1)=>{for(let i=ceil(s);i>0;i--)for(const [a,b] of [[i,0],[-i,0],[0,i],[0,-i]])put(f,x+a,y+b,mint(6.2-i*.8),k*(1-i/(s+1.6)));put(f,x,y,MINT[6],k);};
  // a streak from where a thing is to where it was
  const trail=(f,x,y,X,Y,hot,k,fat)=>{const m=max(1,ceil(hypot(x-X,y-Y)));for(let i=0;i<=m;i++){const v=i/m;put(f,mix(x,X,v),mix(y,Y,v),mint(hot-3.4*v),k*(1-.7*v));if(fat&&v<.5)put(f,mix(x,X,v),mix(y,Y,v)+1,mint(hot-2.2-3*v),k*(1-v));}};
  // one half of a ring on the floor, column by column: `tall` gives its height, `torn` where it is broken
  const ring=(R,squash,half,draw)=>{const bow=x=>sqrt(max(0,1-(x/R)**2))*R*squash,way=half?1:-1;for(let i=-ceil(R);i<=R;i++)draw(CX+i,FEET+1+way*bow(i+.5),min(9,abs(bow(i)-bow(i+1))),way*acos(clamp(i/R,-1,1)),half?front:back,way);};

  // ---- the guide: dashes that run down a line, a mark that closes on the spot, light drawn in along the floor
  if(b<0){
    const k=smooth(-1,6,t),R=32-15*smooth(0,9,t);
    for(let y=4;y<FEET;y++){const run=wrap(y-t*11,12);if(run>7)continue;const v=(.25+.75*y/FEET)*k*smooth(4,60,y);put(back,CX,y,run>4?MINT[6]:MINT[5],v);put(back,CX-1,y,MINT[3],v*.6);put(back,CX+1,y,MINT[3],v*.6);}
    for(const half of [0,1])ring(R,.2,half,(x,y,s,g,f,way)=>{if(abs(sin(g*2+t*.3))<.35)return;for(let j=0;j<=s;j++)put(f,x,y-way*j,MINT[5],.9*k);put(f,x,y+1,MINT[2],.7*k);});
    shine(CX,FEET,34,.6*k,1.5);
  }
  for(const s of P.drawn){
    const at=t=>s.d*(1-clamp((t-s.t1+s.dur)/s.dur)**2)+4,u=(t-s.t1+s.dur)/s.dur;if(u<0||u>=1||t>10)continue;
    trail(s.y<0?back:front,CX+s.side*at(t),FEET+s.y,CX+s.side*min(s.d,at(t-1.3)),FEET+s.y,6.2,smooth(0,.25,u),1);
  }

  // ---- the pillar: how wide it is at every height, then its walls, its core and the light that streams down in it
  const lift=t>LIFT?320*((t-LIFT)/12)**3:0,wide=t<8?0:b<0?18:t<LIFT?WIDE*(1+.42*exp(-b*.33))*(.975+.025*sin(t*1.9)):WIDE*max(0,1-(t-LIFT)/10)**2.4;
  if(wide>.35){
    const foot=b<0?FEET*(t===8?.27:.7):FEET+1-lift,splay=b<0?0:24*exp(-b*.3),wave=FEET-10-b*25,core=b<0?.8:.82*(1-smooth(1,5.5,b)),stream=t<LIFT?-34*t:-34*44+46*(t-44),calm=smooth(WRITE-2,WRITE+4,t)*(1-smooth(41,45,t));
    for(let y=2;y<=foot+7;y++){
      const up=foot-y,tip=b<0?sqrt(clamp((up+1)/34)):1,w=(wide+splay*exp(-max(0,up)/6)+(b>0?2.2*exp(-(((y-wave)/10)**2))*exp(-b*.12):0))*tip;if(w<=0)continue;
      const veil=smooth(3,58,y),hit=b>0?exp(-(((y-wave)/12)**2))*exp(-b*.12):0;
      for(let x=floor(CX-w-3);x<=CX+w+3;x++){
        const dx=x+.5-CX,d=abs(dx)-w,q=abs(dx)/w;
        // its lower end is round, as it stands on the floor
        if(up<0&&(b<0||-up>sqrt(max(0,1-q*q))*7))continue;
        if(d>0){put(back,x,y,MINT[d<1?3:2],(d<1?.6:.28)*veil*min(1,wide/6));continue;}
        const g=grain((dx/w*WIDE+40)*6.1+P.u,y*.55+stream),spark=grain(P.u+(dx<0?9:70),y*2.6+stream*1.5);
        if(d>-(w>7?2.6:1)){put(back,x,y,spark>.62||hit>.5?MINT[6]:MINT[5],veil);continue;}
        if(d>-3.8&&w>9){put(back,x,y,MINT[4],.75*veil);continue;}
        if(q<core){put(back,x,y,mint(3.3+2.4*g+1.4*(core-q)),veil*(.75+.25*g));continue;}
        const a=(.1+.2*q*q+(g>.8?.42:g>.66?.2:0)*(1-.45*calm)+.5*hit)*veil;put(back,x,y,MINT[g>.8||hit>.4?5:g>.4?4:3],a);
      }
    }
    // its light hugs it
    for(let y=8;y<min(H-2,foot+4);y++){const v=.42*smooth(10,90,y)*smooth(foot+4,foot-(b<0?44:10),y)*min(1,wide/14)*(1+exp(-max(0,b)*.3)*(b>0?.9:0));for(let x=floor(CX-wide-20);x<=CX+wide+20;x++){const d=max(0,abs(x+.5-CX)-wide),o=y*W+x,k=v*(1-d/21)**2;if(d<21&&k>glow[o])glow[o]=k;}}
    if(b<0){shine(CX,foot-6,34,1);for(const s of [-1,1])for(let i=0;i<70;i++)put(back,CX+s*(24+i*.05),foot-34-i,mint(5-3*i/70),.8*(1-i/70)*smooth(4,50,foot-34-i));}
  }

  // ---- the blow: a hot patch on the floor, a crest that runs out, a thin ring after it
  if(b>0){
    const hot=exp(-b*.075),R=34+14*(1-exp(-b*.2));
    if(t<60)for(let y=FEET-9;y<FEET+12;y++)for(let x=CX-R|0;x<=CX+R;x++){
      const d=hypot((x+.5-CX)/R,(y+.5-FEET-1)/(R*.2)),g=grain(x*6+P.u,y*20);if(d>1||g<d*.75+.5*smooth(8,46,b)-.12)continue;put(back,x,y,mint(1.2+4.4*hot*(1.15-d)+g),(.25+.7*hot)*(1-smooth(40,50,b)));
    }
    for(const half of [0,1]){
      const k=b/17;if(k<1){const R=22+72*(1-exp(-b*.19));ring(R,.2,half,(x,y,s,g,f,way)=>{
        const swell=grain(g*50+P.u,b*2.4+9),torn=grain(g*115+P.u,60);if(torn<smooth(.4,1.05,k))return;const h=max(1,(3+19*swell*swell)*(1-k)**1.9*min(1,.5+b*.5))+(half?0:s);
        for(let j=half?-s:0;j<h;j++){const v=max(0,j/h);put(f,x+Math.sign(x-CX)*v*4*abs(cos(g)),y-j,v>.72||h<2.2?mint(6.4-2.4*k):mint(4.3-2*v-2*k+(j<1?1:0)),(1-.5*k)*(h>2.2?.45+.5*abs(v-.4):1));}
        put(f,x,y+1+(half?s:0),MINT[2],.7*(1-k));
      });}
      const m=(b-3)/15;if(m>0&&m<1)ring(20+48*(1-(1-m)**2.4),.2,half,(x,y,s,g,f,way)=>{if(grain(g*130+P.u,120)<smooth(.2,1,m))return;for(let j=0;j<=s;j++)put(f,x,y-way*j,mint(6-2.6*m),1-.5*m);});
    }
    shine(CX,FEET-4,min(86,40+b*9),1.05*exp(-b*.12),1.3);shine(CX,FEET-60,96,.8*exp(-b*.22));
    // dust: the only heavy thing here. It rolls out low, swells, and is worn through
    rise.fill(0);
    for(const s of P.dust){
      if(b>s.life)continue;const u=b/s.life,x=CX+s.side*(s.x+s.v*(1-exp(-.16*b))/.16),r=s.r*(.35+.85*(1-exp(-.14*b))),y=FEET+2-r*.55-s.up*b,worn=1.1*smooth(.2,1,u),roll=s.side*b*.07,c=cos(roll),d=sin(roll);
      for(let j=max(2,floor(y-r));j<=min(FEET+5,ceil(y+r));j++)for(let i=max(2,floor(x-r*1.4));i<=min(W-3,ceil(x+r*1.4));i++){
        const p=(i+.5-x)/(r*1.4),q=(j+.5-y)/(r*.8),m=1-p*p-q*q;if(m<=0)continue;const g=grain(s.u+(p*c-q*d)*r*4,s.w+(p*d+q*c)*r*4),h=(sqrt(m)*1.05+(g-.6)*1.3-worn)*min(8,r),o=j*W+i;if(h>rise[o])rise[o]=h;
      }
    }
    if(b<25)for(let j=FEET-34;j<FEET+6;j++)for(let i=8;i<W-8;i++){const o=j*W+i,h=rise[o];if(h<.6)continue;const e=(rise[o+W]-rise[o-W])*.26,near=(i-CX>0?rise[o-1]-rise[o+1]:rise[o+1]-rise[o-1])*.16;put(back,i,j,mint(1.7+clamp(e-near,-1.2,1.7)+1.3*hot),h<1.6?.45:.82);}
    for(const s of P.sparks){
      if(b>s.life)continue;const fall=.42,at=b=>{const e=(1-exp(-.055*b))/.055,T=2*s.up/fall,f=FEET+s.deep;let y=s.up*b-.5*fall*b*b;if(b>T){const c=b-T,u=s.up*.42;y=max(0,u*c-.5*fall*c*c);}return [CX+s.side*(s.x+s.v*e),f-y];},[x,y]=at(b),[X,Y]=at(max(.1,b-1.2)),k=b/s.life;
      trail(front,x,y,X,Y,6.4-2.2*k,1-smooth(.65,1,k),s.fat);if(k<.6)shine(x,y,8,.4*(1-k));
    }
  }

  // ---- what is written: a row lands white, and cools through mint to a deep green; then it lets the one within it through
  const heat=y=>{const a=t-wrote(y);return a<0?-1:4.9*exp(-a*.17)+(a<9?.9*(P.lines[y>>1]-.4):0);},at=climb(t),bar=FEET-at;
  if(t>=WRITE&&t<HERE+13)for(let y=0;y<TALL;y++){
    const h=heat(y);if(h<0)continue;
    const a=t-wrote(y),r=BODY[y>>1],slip=a<3.2&&P.lines[y>>1]>.62?(P.lines[y>>1]>.8?1:-1)*round(5-a*1.4):0,thin=t<HERE?1:.95*clamp(1-(t-HERE-(1-y/TALL)*6)/6);if(thin<=0)continue;
    for(let x=r.at;x<r.at+r.tone.length*2;x++){
      const v=lit(x,y),rim=!on(x-1,y)||!on(x+1,y)||!on(x,y-1),c=[.3,1,1.8,2.7,3.5,4.2][v]+h*(v?1:.8);put(front,CX+x+slip,TOP+y,mint(rim&&a>2?max(c,min(4.8,1.6+h*1.4+(t>=40?1.6*exp(-(t-40)*.25):0))):c),thin);
    }
    if(a<2)for(const s of [r.at-1,r.at+r.tone.length*2])put(front,CX+s+slip,TOP+y,MINT[4],.7);
  }
  // bits come in from the wall of light to the row that is next
  for(const s of P.bits){
    const T=wrote(s.y),u=(t-T+s.dur)/s.dur;if(u<0||u>=1)continue;const go=u=>[mix(s.side*(WIDE-2),s.x,u*u*(3-2*u)),TOP+s.y-s.up*(1-u)**1.5],[x,y]=go(u),[X,Y]=go(max(0,u-.22));
    trail(front,CX+x,y,CX+X,Y,6.4,smooth(0,.3,u),0);put(front,CX+x+1,y,MINT[5]);put(front,CX+x,y+1,MINT[4]);put(front,CX+x+1,y+1,MINT[4]);
  }
  // the bar: a hoop of light round the body, its near side in front of it
  if(t>=WRITE&&t<41){
    const w=wide+3,k=smooth(WRITE-1,WRITE+2,t);
    for(let i=-ceil(w);i<=w;i++){const e=sqrt(max(0,1-(i/w)**2))*6,edge=abs(i)/w;for(const s of [-1,1]){const f=s<0?back:front,y=bar+s*e;put(f,CX+i,y,edge>.93||s>0&&edge<.62?MINT[6]:MINT[5],k*(s<0?.75:1));put(f,CX+i,y+1,MINT[4],k*(s<0?.4:.75));if(s>0)put(f,CX+i,y+2,MINT[3],k*.35);}}
    for(let x=-26;x<27;x++)if(on(x,floor(bar-TOP)))put(front,CX+x,bar,MINT[6]);
    shine(CX,bar,46,.75*k,1.1);
  }
  for(const s of P.spits){
    const e=t-s.at;if(e<0||e>s.life)continue;const y0=FEET-climb(s.at),fly=e=>[CX+s.side*(s.x+s.v*(1-exp(-.1*e))/.1),y0-s.up*e+.17*e*e],[x,y]=fly(e),[X,Y]=fly(max(0,e-1.2)),k=e/s.life;trail(front,x,y,X,Y,6.2-2.4*k,1-smooth(.6,1,k),0);
  }

  // ---- it is done: the outline flares once, a glint at the head
  if(t>=41&&t<51){
    const k=(t-41)/10;for(const [x,y,s] of RIM){put(back,CX+x,TOP+y,mint(6.2-3*k),1-k);put(back,CX+x+s,TOP+y,MINT[3],.7*(1-k));}
    star(front,CX+9,TOP+9,13*(1-k),1-k*.6);shine(CX,TOP+38,60,.75*(1-k));shine(CX+9,TOP+9,22,.8*(1-k));
  }

  // ---- stars that rise in the light, and the last ones off the body
  for(const s of [...P.motes,...P.ends]){
    const e=t-s.at;if(e<0||e>s.life)continue;const k=e/s.life,free=s.vx!==undefined,x=CX+s.x+(free?s.vx*(1-exp(-.12*e))/.12:0)+1.6*sin(e*.25+s.ph),y=(free?TOP+s.y:FEET-s.y)-s.up*(1-exp(-.05*e))/.05,a=smooth(0,.15,k)*(1-smooth(.6,1,k));
    if(s.star)star(front,x,y,1.4+2.6*sin(PI*k),a);else{put(front,x,y,mint(6.2-2.4*k),a);put(front,x,y+1,mint(4.6-2*k),a*.8);put(front,x,y+2,mint(3.4-1.5*k),a*.5);}
    if(s.star)shine(x,y,9,.4*a);
  }
  shine(CX,FEET-34,60,.32*smooth(8,14,t)*(1-smooth(42,58,t)));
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
