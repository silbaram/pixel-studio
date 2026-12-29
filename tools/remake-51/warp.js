// A second drawing of scifi/warp-out, twice as fine, from its own code: nothing is scaled up from the old frames.
// Kept from the original: light gathers on someone and a ring closes round their feet, they flash white, a glassy beam stands
// over them, they come apart from the head down and stream up it, its foot leaves the floor and it is pinched shut; stars are
// left hanging. The blues, the places, the sizes, the beats; seventy-eight frames, once.
// New: everything here is hauled up. The light climbs the outline from the feet, the beam shoots up out of the head, and the
// floor feeds it through a flared foot. The body does not crumble: it is a bundle of threads, and each is pulled out from its
// upper end, so it stretches, thins, turns about the axis with the others, and breaks into streaks when it can stretch no more.
// The beam's lower end is drawn after them as a tail, its loose ends lag behind it, and what the pull has let go of rises on
// its own speed, slows and hangs.
// Up to frame 12 the one who leaves is there (and is not drawn); from frame 13 what is left of them is light, drawn here.
// `halves` gives what is behind the body and what is in front of it apart; `render` puts the one over the other. Outside the
// seventy-eight frames there is nothing at all.
import {clamp,dice,grain,keep,mix,smooth} from '../remake-1/relief-forge.js';
import {over,ramp} from '../remake-2/quiet-ink.js';

const W=256,H=336,LAST=78,FLASH=12.6,PULL=15,LIFT=39,GONE=48.6,CX=128,FEET=256,TALL=76,TOP=180,{sin,cos,floor,ceil,round,min,max,abs,hypot,sqrt,exp,acos,PI}=Math,TAU=PI*2;
const BLUE=ramp('#0b1030 #152a63 #1d4f9e #2582d2 #36b9ee #8ae8ff #d4fbff #ffffff'),blue=v=>BLUE[clamp(round(v),0,7)];
// the light it gives, taken from its own ink; little red in it, so it does not bleach a pale ground
const LAMP=[(BLUE[4]&255)*.3,(BLUE[4]>>>8&255)*.38,(BLUE[4]>>>16&255)*.38];
const wrap=(v,m)=>((v%m)+m)%m;
// the shape that is pulled out, every second row: how far in it begins, then how light it is, from the outline up in six steps
const BODY='l000 k05540 j0555410 j0544110 j04441320 j04312220 j0011120 h00005441300 g0554314333020 g05443133342020 g04432213222020 g0543212222200 f0554202222100 f0543202211100 f0543011111100 e0113202221110 e0511201111110 e0131105441110 f0133044321110 f0333144321120 f03332133201220 g0322143202220 h0211132022200 h0143132022200 h0421432032200 i01143203220 i044432033220 i044432033220 j04432012220 i041111031110 i044332033220 i04432203220 i04432033220 i04332033220 i04322032220 h01431000210000 h051155550333330 i0000000000000'.split(' ').map(r=>({at:2*(r.charCodeAt(0)-97)-24,tone:[...r.slice(1)].map(Number)}));
const lit=(x,y)=>{const r=BODY[y>>1];return y<0||!r?-1:r.tone[(x-r.at)>>1]??-1;},on=(x,y)=>lit(x,y)>=0;
const RIM=(()=>{const a=[];for(let y=-2;y<TALL+2;y++)for(let x=-27;x<27;x++)if(!on(x,y)){let d=9;for(let j=-2;j<=2;j++)for(let i=-2;i<=2;i++)if(on(x+i,y+j))d=min(d,hypot(i,j));if(d<2.3)a.push([x,y,d]);}return a;})();
// half of the beam's width, and how high its foot is over the floor
const breadth=t=>t<PULL?0:t<LIFT?4+14*(1-(1-clamp((t-PULL)/10.5))**3):mix(18,1.2,clamp((t-LIFT)/(GONE-LIFT))**3),height=t=>t<LIFT?0:256*((t-LIFT)/(GONE-LIFT))**2;

const plan=keep(seed=>{
  const q=dice(seed,229),u=q()*256,w=q()*256,turn=q()<.5?-1:1;
  // every second cell of the body is one bead on a thread: when it is let go, and how it takes the pull
  const threads=Array.from({length:24},(_,i)=>{
    const at=q.in(0,2.2),pull=q.in(.8,1.25),thin=q.in(4,10),own=q()*TAU,beads=[];
    for(let j=0;j<38;j++){const tone=lit(2*i-24,2*j);if(tone<0)continue;beads.push({j,tone,off:PULL+j/38*14.4+at+1.6*grain(i*11+u,j*5+w),lost:q()<.34?q.in(24,90):1e3});}
    return {i,x:2*i-23,pull,thin,own,beads};
  });
  return {
    u,turn,threads,
    drawn:Array.from({length:26},(_,i)=>{const a=q()*TAU,d=q.in(54,96);return {x:cos(a)*d,y:sin(a)*d*.8,at:q.in(-3.5,0)+i*.42,dur:q.in(4.8,7.6),hot:q()<.45,to:q.in(-.25,.25)};}),
    lifts:Array.from({length:14},()=>({x:q.in(-34,34),at:q.in(3,12),v:q.in(.5,1.5),life:q.in(7,13)})),
    spray:Array.from({length:16},(_,i)=>({x:q.in(-26,26),y:-q.in(4,78),vx:q.in(-1.3,1.3),v:q.in(1.4,4.4),life:q.in(10,19),star:i%3===0,ph:q()*TAU})),
    flow:Array.from({length:30},(_,i)=>({x:mix(-1,1,(i+q())/30),ph:q(),speed:q.in(.036,.066),long:q.in(9,30),hot:q()<.35})),
    feed:Array.from({length:22},(_,i)=>({a:(i+q())/22*TAU,at:q.in(13,18),beat:q.in(6,10),r:q.in(42,64)})),
    tails:Array.from({length:7},(_,i)=>({x:(i-3)/3.2+q.in(-.12,.12),lag:q.in(.5,1.9),long:q.in(16,46),ph:q()*TAU})),
    sparks:Array.from({length:26},(_,i)=>{const a=q.in(-1.35,1.35),v=q.in(5.4,14.4);return {x:q.in(-7,7),vx:sin(a)*v,up:cos(a)*v,life:q.in(7,17),hot:q()<.4,fat:i%3===0};}),
    stars:Array.from({length:22},(_,i)=>({x:q.in(-24,24),y:-q.in(8,150),up:q.in(1.2,4.6),drag:q.in(.09,.17),vx:q.in(-.35,.35),at:LIFT+q.in(0,9),life:q.in(15,29),star:i%2===0,ph:q()*TAU})),
  };
});

export function halves(n,seed=4){
  const t=floor(n),make=()=>({w:W,h:H,color:new Uint32Array(W*H),light:new Uint32Array(W*H)}),back=make(),front=make();
  if(!(t>=0&&t<LAST))return {back,front};
  const P=plan(seed),glow=new Float32Array(W*H),since=t-FLASH,rest=t-LIFT;
  const put=(f,x,y,c,k=1)=>{x=floor(x);y=floor(y);const e=min(x,W-1-x,y,H-1-y);if(e<2)return;k=min(1,k)*(e<12?smooth(1,12,e):1);if(k>.03)over(f.color,y*W+x,c,k);};
  const shine=(x,y,r,power,wide=1)=>{
    for(let j=max(1,floor(y-r));j<=min(H-2,ceil(y+r));j++)for(let i=max(1,floor(x-r*wide));i<=min(W-2,ceil(x+r*wide));i++){const q=((i+.5-x)/wide)**2+(j+.5-y)**2;if(q<r*r){const v=power*(1-sqrt(q)/r)**1.7,o=j*W+i;if(v>glow[o])glow[o]=v;}}
  };
  const star=(x,y,s,k,ink=7)=>{const r=round(s);for(let i=-r;i<=r;i++){const c=i===0?BLUE[ink]:blue(ink-1-abs(i)/r*2),a=k*(1-abs(i)/(r+1)*.6);put(front,x+i,y,c,a);if(i)put(front,x,y+i,c,a);}if(r>1)shine(x,y,r*3,.4*k);};
  const trail=(f,x,y,X,Y,hot,k)=>{const L=max(1,ceil(max(abs(X-x),abs(Y-y))));for(let i=0;i<=L;i++)put(f,mix(x,X,i/L),mix(y,Y,i/L),blue(hot-i/L*3),k*(1-i/L*.65));};
  const w=breadth(t),foot=height(t);

  // the ring on the floor: it closes on the feet, holds while it feeds the beam, and springs open when the beam has gone
  const near=clamp((t+1)/FLASH),shut=1-(1-near)**3,fade=1-smooth(1,19,rest),R=mix(62,28,shut)+(rest>0?13*(1-exp(-rest/5)):0)+(since>0&&since<9?3*exp(-since/2.4)*cos(since*1.5):0);
  if(fade>0)for(const [r,power,ink] of [[R,.45+.55*near,1],[R*.76,.5*near,0]])for(let i=-round(r);i<=round(r);i++){
    const m=sqrt(max(0,1-(i/r)**2)),h=r*.17*m,side=max(1,round((1-m)*3.4));
    for(const s of [-1,1]){
      const a=(s<0?PI:0)+s*acos(clamp(i/r,-1,1)),run=wrap(a/TAU*6+t*.055*(ink?1:-1),1),gap=ink?run<.12+.55*(1-near):run>.42;
      if(gap||fade<1&&grain(i*5+90,s*30+t*2)>fade*1.15)continue;
      const f=s<0?back:front,y=FEET+s*h,v=(s<0?4.6:5.6)+ink*.8*near+(run>.8?1:0)-(1-fade)*2;
      for(let j=0;j<side;j++)put(f,CX+i,y-s*j,blue(v),power*fade);
      if(ink){put(f,CX+i,y+s,BLUE[2],.75*power*fade);if(!(i&3))shine(CX+i,y,7,.24*power*fade);}
    }
  }

  // before the flash: light is drawn in to them, dust lifts off the floor, and the outline is lit from the feet up
  if(since<0){
    const k=(t+1)/FLASH;
    for(const p of P.drawn){const u=(t-p.at)/p.dur;if(u<0||u>=1)continue;const go=v=>{const e=1-v*v*(.35+.65*v);return [CX+p.x*e+p.y*p.to*v*(1-v),FEET-38+p.y*e];},[x,y]=go(u),[X,Y]=go(max(0,u-.2));trail(front,x,y,X,Y,p.hot?7:6,smooth(0,.25,u));}
    for(const [x,y,d] of RIM){
      const lag=(TALL-y)/TALL*7.4,g=t-lag;if(g<-.6)continue;
      const run=wrap(y/9+t*.62+grain(x*3+P.u,40)*.7,1),hot=exp(-max(0,g)/2.6);
      if(run>.34+.56*k+hot*.4)continue;
      put(front,CX+x,TOP+y,d<1.5?blue(4.6+2.2*max(hot,k*k)+(run<.16?.8:0)):blue(2.6+k*1.6),d<1.5?1:.35+.5*k);
    }
    shine(CX,FEET-38,58,.5*k*k+.08,.8);
  }
  for(const p of P.lifts){const g=t-p.at;if(g<0||g>=p.life)continue;const y=p.v*g+.09*g*g;trail(front,CX+p.x*(1-g*.02),FEET-y,CX+p.x*(1-g*.02),FEET-y+1+g*.35,6-g/p.life*2,min(1,(1-g/p.life)*2));}

  // the beam: it shoots up out of the head, opens, stands; then its foot leaves and it is pinched to a thread
  const shot=since>=0&&t<PULL,open=shot?1.6:w;
  if(open>0&&foot<256){
    const low=shot?TOP+6:FEET-foot,high=shot?max(0,TOP-round((since+.6)/3*190)):0;
    for(let y=high;y<low;y++){
      const h=FEET-y,end=rest>0?1-(1-clamp((low-y)/mix(30,150,smooth(0,6,rest))))**2:1,tip=shot?clamp((y-high)/26):1;
      const flare=t<PULL?0:9*exp(-(h-foot)/7)*(1-smooth(0,2,rest))*smooth(0,5,t-PULL),half=max(.7,open*end*tip+flare+(rest>0?sin(h*.045-t*1.2)*.7*smooth(0,3,rest):0)),x0=floor(CX-half)-2,x1=ceil(CX+half)+2;
      for(let x=x0;x<=x1;x++){
        const d=half-abs(x+.5-CX),q=1-d/half;
        if(d<-1.5)continue;
        if(open<4.6){put(back,x,y,d<0?BLUE[4]:q<.62?BLUE[7]:BLUE[6],d<0?.5:1);continue;}
        if(d<0)put(back,x,y,BLUE[2],.5);
        else if(d<1.3)put(back,x,y,BLUE[(h+t*9)%46<7?7:6]);
        else if(d<2.6)put(back,x,y,BLUE[4],.72);
        else put(back,x,y,BLUE[4],.3+.34*q*q);
      }
    }
    // its light: as wide as it is, narrow at the foot, round at the tip
    const wide=open*2.4+14;for(let y=max(1,high-ceil(wide));y<min(H-1,low+4);y++){
      const r=min(wide,max(4,low-y+8)),up=max(0,high-y);for(let x=floor(CX-r);x<=CX+r;x++){const d=hypot(x+.5-CX,up)/r,o=y*W+x;if(d<1){const v=(shot?.5:.3)*(1-d)**1.7;if(v>glow[o])glow[o]=v;}}
    }
    // what runs up inside it, faster the higher it is
    if(open>5)for(const p of P.flow){
      const s=wrap(p.ph+t*p.speed,1),up=v=>256*max(0,v)**1.55,h=up(s),L=p.long*(.35+1.1*s),f=p.x*p.x>.5?front:back;
      if(h<foot+4)continue;
      for(let i=0;i<L;i++){const y=FEET-h+i;if(FEET-y<foot+2)break;put(f,CX+p.x*(open-3.2)*(1+.35*exp(-(h-i)/9)),y,blue((p.hot?6.6:5.4)-i/L*2),(1-i/L)*.8*smooth(0,.05,s));}
    }
  }
  // the floor feeds it: dashes that run in along the ground to the foot and turn up into it
  if(t>=13&&t<LIFT+2)for(const p of P.feed){
    const g=t-p.at;if(g<0)continue;
    const u=wrap(g/p.beat,1);if(t-u*p.beat>LIFT-3)continue;
    const go=v=>{const e=max(0,v),r=mix(p.r,15,min(1,e*1.25)**1.7),h=e>.74?((e-.74)/.26)**2*34:0;return [CX+cos(p.a+e*.5)*r,FEET+sin(p.a+e*.5)*r*.17-h];},[x,y]=go(u),[X,Y]=go(u-.17);
    trail(sin(p.a+u*.5)<0?back:front,x,y,X,Y,5+u*2,smooth(0,.2,u));
  }

  // the body from the flash on: threads of light, each pulled out from its upper end
  if(since>=0&&t<56){
    const tug=rest>0?1.7*rest*rest:0,squeeze=rest>0?sqrt(max(.06,w/18)):1;
    const where=(s,b)=>{
      const g=t-b.off,free=max(0,g),d=(g<0?1.8*exp(g/1.7):1.8+1.06*g+.62*s.pull*g*g)+tug*s.pull,far=smooth(3,96,d),r=mix(12.5,3+s.thin*.3,smooth(50,215,d))*squeeze,way=s.own+P.turn*d*.0135;
      return {g,d,x:CX+s.x*(1-far)*(1+.3*free/2.4*exp(1-free/2.4))+cos(way)*r*far,y:TOP+2*b.j-d,z:sin(way)*(far>.3?1:0)};
    };
    // a blue edge round the white, so that they keep their shape on a pale ground too
    if(since<7)for(const [x,y,d] of RIM)if(t<PULL+y/TALL*14.4)put(back,CX+x,TOP+y,BLUE[d<1.5?4:3],(1-since/7.5)*(d<1.5?1:.6));
    for(const pass of [0,1])for(const s of P.threads){
      let next=null;
      for(let i=s.beads.length-1;i>=0;i--){
        const b=s.beads[i],p=where(s,b),low=next;next=p;p.j=b.j;
        const behind=p.z<-.05;if(pass===(behind?0:1)&&(behind||p.z>=-.05)){
          const f=behind?back:front;
          if(p.d<1){
            // still whole: white in the flash, then light with the body's own shading under it, a bright rim, a rolling line
            const Y=TOP+2*b.j,X=CX+s.x-1;
            for(let v=0;v<2;v++)for(let u=0;u<2;u++){
              const x=s.x-1+u,y=2*b.j+v,edge=!on(x-1,y)||!on(x+1,y)||!on(x,y-1)||!on(x,y+1),roll=wrap(y+t*2.7,9)<1.2;
              const c=max(2.4+b.tone*.56+(roll?1.3:0)+(edge?2.6:0),0)+4.6*exp(-((since/2.1)**2))+3.4*exp(p.g/1.5);
              put(f,X+u,Y+v,blue(min(c,since<1?(b.tone>1?7:6):edge?6.4:b.tone>3?7:5.4+b.tone*.4)));
            }
            continue;
          }
          if(p.y<0||p.d>b.lost)continue;
          // a bead and the thread down to the next one: it thins as it stretches, and past a point it breaks
          const gap=low&&low.j===b.j+1?max(2,low.y-p.y):2+min(14,max(0,p.g)*.9),L=gap<8?gap:4+gap*.42,fat=gap<4.6?2:1,cool=smooth(0,190,p.d),hot=7.2*exp(-max(0,p.g)/2.2);
          const v=max(hot,6.5-cool*1.5+(b.tone-2.5)*.35)-(behind?1.3:0),dx=low&&low.j===b.j+1?(low.x-p.x)/gap:0;
          for(let i2=0;i2<L;i2++)for(let u=0;u<fat;u++)put(f,p.x-1+u+dx*i2,p.y+i2,blue(v-(gap<8?0:i2/L*2.2)),behind?.85:1);
        }
      }
    }
    if(t<34)shine(CX,FEET-30,46+40*exp(-since/3),.34+.5*exp(-since/2.6),.8);
  }
  // the flash itself: a cross of light at the heart of them, and stars thrown up off it
  if(since>=0&&since<5)star(CX,FEET-40,22*(1-since/5)+3,1-since/6);
  if(since>=0)for(const p of P.spray){const g=since;if(g>=p.life)continue;const u=g/p.life,x=CX+p.x+p.vx*g,y=FEET+p.y-p.v*(1-exp(-g*.12))/.12,tw=.6+.4*sin(g*.9+p.ph);if(p.star)star(x,y,(1-u)*4*tw+.6,min(1,(1-u)*2));else trail(front,x,y,x,y+3*(1-u)+1,7-u*2,min(1,(1-u)*2));}

  // the beam lets go of the floor: sparks thrown up that fall and hop, its loose ends trailing after it, stars left hanging
  if(rest>=0){
    for(const p of P.sparks){
      if(rest>=p.life)continue;
      const go=g=>{const s=(1-exp(-g*.09))/.09,y=p.up*s-.5*g*g*.62;return [CX+p.x+p.vx*s,FEET-1-(y>=0?y:min(7,-y*.3)*max(0,1-g/p.life))];},[x,y]=go(rest),[X,Y]=go(max(0,rest-.8)),u=rest/p.life;
      trail(front,x,y,X,Y,(p.hot?7.4:6.2)-u*2.2,min(1,(1-u)*2.4));if(p.fat&&u<.5)put(front,x+1,y,BLUE[6]);
    }
    if(rest<6)shine(CX,FEET-4,44,.75*(1-rest/6)**1.4,1.5);
    if(foot<256+90)for(const p of P.tails){
      const from=min(foot,256)+14*smooth(0,5,rest),L=max(1,from-height(max(LIFT,t-p.lag*1.3))+p.long*.4*smooth(0,4,rest));
      for(let i=0;i<L;i++){const y=FEET-from+i,u=i/L,x=CX+p.x*max(1.2,w*.62)*(1-u*.35)+sin(y*.07+p.ph+t*.8)*(.4+3*u)*min(1,w/9);if(y>FEET-1)break;put(front,x,y,blue(6.4-u*3.4),(1-u)*.95);}
    }
  }
  if(t>=GONE-1&&t<GONE+6){const u=(t-GONE+1)/7;star(CX,22,9*(1-u)+1,1-u*u);}
  for(const p of P.stars){
    const g=t-p.at;if(g<0||g>=p.life)continue;
    const u=g/p.life,x=CX+p.x+p.vx*g,y=FEET+p.y-p.up*(1-exp(-g*p.drag))/p.drag+.018*g*g,tw=.55+.45*sin(g*.8+p.ph);
    if(p.star)star(x,y,(.6+3.2*(1-u))*tw+.4,min(1,(1-u)*2.4)*smooth(-1,1.5,g),u>.6?6:7);else put(front,x,y,blue(6.6-u*2.4),min(1,(1-u)*2)*(tw>.3?1:.4));
  }

  for(let o=0;o<glow.length;o++){let v=glow[o];if(v<=.01)continue;const x=o%W,y=o/W|0;v=min(1,v)*smooth(0,14,min(x,W-1-x,y,H-1-y));if(v>.01)front.light[o]=round(LAMP[0]*v)|round(LAMP[1]*v)<<8|round(LAMP[2]*v)<<16;}
  return {back,front};
}

export function render(n,seed=4){
  const {back,front}=halves(n,seed),o=back.color;
  for(let i=0;i<o.length;i++){const v=front.color[i];if(v)over(o,i,(v|0xff000000)>>>0,(v>>>24)/255);}
  return {w:W,h:H,color:o,light:front.light};
}
