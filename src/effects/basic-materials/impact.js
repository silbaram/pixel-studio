// Shock wave, shards, ground ring and beam: what a blow throws out. Each starts at its hottest, slows down in the air and breaks up from one
// side. None of them is thinned out all at once.
import {BRUSHES} from '../assembly/generated/kit.js';
import {TAU,clamp,grain,mix,smooth} from './bench.js';

const {piece}=BRUSHES,{abs,atan2,ceil,cos,floor,hypot,max,min,round,sin,sqrt,PI}=Math;
const wrap=a=>a-TAU*floor(a/TAU+.5);

// ---- shock wave
// Every cell near a ring asks how far it is from the front; `ink` answers with a step of colour or with less than nothing.
function around(x,R,inside,outside,ink){
  const M=ceil(R+outside)+1,far=(R+outside)**2,near=max(0,R-inside)**2;
  for(let j=-M;j<=M;j++)for(let i=-M;i<=M;i++){
    const d2=(i+.5)**2+(j+.5)**2;if(d2>far||d2<near)continue;
    const e=ink(R-sqrt(d2),atan2(j+.5,i+.5),i,j);if(e>=0)x.put(x.X+i,x.Y+j,e);
  }
}
// The light of a front lies on both of its sides, more of it behind.
function gleamOf(x,R,power,wide){
  if(power<=.02)return;
  const {f:{light},W,H,X,Y,lamp}=x,M=ceil(R+wide);
  for(let j=max(1-Y,-M);j<=min(H-2-Y,M);j++)for(let i=max(1-X,-M);i<=min(W-2-X,M);i++){
    const d=R-hypot(i+.5,j+.5),q=d>0?d/wide/1.5:-d/wide;if(q>=1)continue;
    const v=ceil(power*(1-q)**1.8*18-.4)/18*smooth(0,12,min(i+X,W-1-i-X,j+Y,H-1-j-Y)),o=(j+Y)*W+i+X;if(v<=0)continue;
    const c=light[o],m=s=>max(c>>>8*s&255,round(lamp[s]*v));light[o]=m(0)|m(1)<<8|m(2)<<16;
  }
}
const HX=[0,1,2,3,4,5].map(n=>cos((n+.5)*PI/3)),HY=[0,1,2,3,4,5].map(n=>sin((n+.5)*PI/3));
const front=q=>1-(1-min(1,q*1.06+.05))**3.1;
export const waves=[
  // two rings, the second one later, thinner and darker; what the first one leaves behind lies as wisps between them
  x=>{
    const {o,q}=x,R0=o.radius*2,w=o.width*2,side=x.roll(0)()*TAU;
    for(const j of [1,0]){
      const u=j?clamp((q-.1)/.9):q;if(j&&q<.1)continue;
      const R=max(3,R0*front(u)*(j?.7:1)),h=max(1.5,w*(1.55-1.15*u)*(j?.62:1)),part=(u-.36-j*.06)*1.75;
      around(x,R,h*2.6+3,2.5,(d,a)=>{
        const n=grain(a*31+90*j,u*46+20*j),fine=grain(a*92+7,d*2.2+u*70),bias=.5+.5*cos(a-side-j*2);
        if(part>0&&n*.72+fine*.28<part*(.62+.62*bias))return -1;
        const t=h*(.55+.8*n),k=d/t;
        if(d<0)return fine>.72&&d>-2.4+u?6-u*3:-1;
        if(k<=1)return clamp(8.6-k*4.2-u*4.4-j*1.5+(fine-.5)*1.8+(k<.3?.8:0),.4,8);
        // threads that hang behind the front
        const hair=grain(a*340+j*40,9+d*.12);return hair>.83+.13*(k-1)&&u<.8?clamp(4.4-k*1.1-u*3-j,0,8):-1;
      });
      if(!j)gleamOf(x,R,.5*(1-u)**1.4,10+w);
    }
    if(q<.13)x.blob(x.X,x.Y,R0*(.2-q),q<.05?8:6);
  },
  // a six-sided front with a bright knot at every corner; it opens in the middle of its sides, not all at the same time
  x=>{
    const {o,q,X,Y}=x,R0=o.radius*2,w=o.width*2,r=x.roll(1),late=Array.from({length:12},()=>r());
    for(const j of [1,0]){
      const u=j?clamp((q-.12)/.88):q;if(j&&q<.12)continue;
      const R=max(4,R0*front(u)*(j?.68:1)),A=R*sqrt(3)/2,h=max(1.6,w*(1.35-.95*u)*(j?.6:1)),M=ceil(R)+3,inner=max(0,A-h*2.6-3)**2;
      for(let b=-M;b<=M;b++)for(let a=-M;a<=M;a++){
        const X0=a+.5,Y0=b+.5;if(X0*X0+Y0*Y0<inner)continue;let best=-1e9,side=0;
        for(let n=0;n<6;n++){const v=X0*HX[n]+Y0*HY[n];if(v>best){best=v;side=n;}}
        const d=A-best;if(d<-1||d>h*2.6+3)continue;
        const s=(-X0*HY[side]+Y0*HX[side])/(R*.5),l=abs(s),fine=grain(s*26+side*37,d*2.6+u*60);
        const open=(u-.3-.22*late[side+j*6])*1.75;if(open>0&&l+(fine-.5)*.3<open)continue;
        // the sides are bevelled: those towards the light are paler
        const lit=-.5*HX[side]-.74*HY[side],t=h*(.72+.55*l*l),k=d/t;
        if(d<0){if(l>.8&&u<.7)x.put(X+a,Y+b,5-u*2);continue;}
        if(k<=1)x.put(X+a,Y+b,clamp(6.2+lit*1.5-(k>.34?1.6+k*1.6:-1.2)-u*3.4-j*1.4+l**4*1.4+(fine-.5)*1.1,.3,8));
      }
      for(let n=0;n<6;n++){const a=n*PI/3,late2=1-u*(.86+.24*late[n]);if(late2<=.05)continue;
        const c=cos(a)*R,s=sin(a)*R,l=(h*1.5+2)*late2;
        x.b.poly(x.f,[[X+c+cos(a)*l*1.5,Y+s+sin(a)*l*1.5],[X+c-sin(a)*l*.62,Y+s+cos(a)*l*.62],[X+c-cos(a)*l*2.1,Y+s-sin(a)*l*2.1],[X+c+sin(a)*l*.62,Y+s-cos(a)*l*.62]],()=>x.ink(6.4-u*2.4-j*1.4));
        x.blob(X+c,Y+s,l*.34,8-u*1.8-j*1.6);
      }
      if(!j)gleamOf(x,R*.93,.46*(1-u)**1.4,9+w);
    }
    if(q<.13)x.blob(X,Y,R0*(.18-q),q<.05?8:6);
  },
  // curved blades that chase each other: broad and white where they lead, drawn out thin behind; the inner set runs the other way
  x=>{
    const {o,q}=x,R0=o.radius*2,w=o.width*2;
    for(const j of [1,0]){
      const u=j?clamp((q-.08)/.92):q;if(j&&q<.08)continue;
      const R=max(4,R0*front(u)*(j?.66:1)),N=j?3:4,spin=(j?-1:1)*(.3+2.5*(1-(1-u)**2)),long=(j?1.5:1.42)*(1-.42*u),h=max(1.6,w*(2-1.45*u)*(j?.6:1));
      around(x,R,h*1.6+2,h*.5+2.5,(d,a)=>{
        let best=-1;
        for(let n=0;n<N;n++){
          const lead=spin+(n+(n%2)*.14)*TAU/N,back=wrap(lead-a)*(j?-1:1),v=(back<-.09?back+TAU:back)/long;if(v<-.07||v>1)continue;
          const fine=grain(v*34+n*31,d*3+u*50),fat=h*(v<.12?sqrt(max(0,(v+.07)/.19)):((1-v)/.88)**1.15),off=d-h*.32+v*h*.55,k=abs(off)/max(.7,fat*.62);
          if(k>1||u>.42&&fine<(u-.42)*1.5*(.35+v))continue;
          best=max(best,clamp(8.4-v*3.7-u*3-j*1.6-(off>0?k*3.4:k*1.5)+(fine-.5)*1.4,.3,8));
        }
        return best;
      });
      // what flies off the points
      if(u<.92)for(let n=0;n<N*2;n++){const r=x.roll(n+j*20,2),lead=spin+(floor(n/2)+(floor(n/2)%2)*.14)*TAU/N,a=lead+(j?-1:1)*(.08+.34*u*r()),d=R+(.5+r())*w*(1+u*2.4);if(u>r())x.thread([[x.X+cos(a-.05)*d,x.Y+sin(a-.05)*d],[x.X+cos(a)*(d+3),x.Y+sin(a)*(d+3)]],()=>.4,v=>7.4-u*4-(1-v)*2-j);}
      if(!j)gleamOf(x,R,.46*(1-u)**1.4,10+w);
    }
    if(q<.13)x.blob(x.X,x.Y,R0*(.18-q),q<.05?8:6);
  }
];

// ---- shards
// All of them share the ways of the old ones: how they are spread, how they slow down and how they fall.
function flights(x,draw){
  const {o,q,X,Y}=x,start=(360-o.direction-o.spread/2)*PI/180;
  for(let i=0;i<o.count;i++){
    const r=x.roll(i),turn=r(),far=r(),weight=r(),life=.74+.26*r(),a=start+(i+turn)*TAU/o.count*(o.spread/360),reach=o.range*2*(.34+.66*far);
    const at=t=>{const b=a-o.twist*t*PI/180,d=reach*(1-(1-t)**3);return [X+cos(b)*d,Y+sin(b)*d+t*t*o.gravity*2];};
    const u=q/life;if(u>=1)continue;
    draw({i,r,q,u,at,a,weight,big:i%5===0?1:i%5<3?.6:.32,size:o.size/100,X:at(q)[0],Y:at(q)[1]});
  }
}
export const shardKinds=[
  // jets of sparks: a few heavy ones that burn long, many thin ones; each leaves the bent way it came
  x=>{
    const {o}=x;
    flights(x,({q,u,at,big,size,X,Y,r,i})=>{
      const back=(.2+.15*big)*(1-q*.3),P=Array.from({length:15},(_,k)=>at(max(0,q-back*(1-k/14))));
      const fat=(1.3+4.4*big)*size*(1-u)**.5,cool=u**1.6*4.7;
      x.thread(P,v=>v<.86?fat*(v/.86)**1.35:fat*sqrt(max(0,1-((v-.86)/.16)**2)),(v,s)=>clamp(1.2+v*6.6-cool-abs(s+.22)*(1.2+big*1.5),0,8));
      if(fat>1.6&&u<.6){x.blob(X,Y,fat*.55,8-u*2);}
      // a splinter comes off the heavy ones half way
      if(big===1&&u>.3){const t=(u-.3)/.7,[a,b]=at(q*.86),side=r()<.5?-1:1;x.thread([[a,b],[a+(X-a)*.7+side*(Y-b)*.6*t,b+(Y-b)*.7-side*(X-a)*.6*t+t*5]],()=>.5,v=>6.5-u*4-(1-v)*3);}
      if(o.glow&&(big===1||i%3===0))x.halo(X,Y,(7+11*big*size)*(1-u*.4),.55*o.glow*(1-u));
    });
  },
  // splinters of ice that keep their thickness while they turn over; before they are gone they fall to crumbs
  x=>{
    const {o,b,f,tones}=x,faces=tones.slice(0,8);
    flights(x,({q,u,at,big,size,X,Y,r,i,a})=>{
      const P=piece(x.roll(i,7),1.5+.5*r(),.8),s=(3+8.6*big)*size*(1-.3*u),turn=(i%2?-1:1)*(1.5+3.2*r())*(1-(1-q)**2)*2.2,crack=.6+.25*r();
      if(u<crack){
        const [c,d]=at(max(0,q-.09-.05*big));if(u<.7)x.thread([[c,d],[X,Y]],v=>v*s*.16,v=>.6+v*3.4-u*2);
        b.chunk(f,P,X,Y,s,turn,faces,{rim:s>4?tones[8]:0});
        if(big===1&&sin(u*19+i)>.86)x.glint(X-s*.3,Y-s*.4,s*1.1,8,5);
      }else{
        const t=(u-crack)/(1-crack);
        for(let k=0;k<3+2*(big===1);k++){const e=a+k*2.2+i,m=s*(.6-.07*k)*(1-t*.85);if(m<.6)continue;const c=X+cos(e)*s*(.4+t*1.5),d=Y+sin(e)*s*(.4+t*1.3)+t*t*7;
          if(m<2)x.blob(c,d,.6,6-t*3);else b.chunk(f,piece(x.roll(i,11+k),1.1,.9),c,d,m,turn*1.4+k,faces,{});}
      }
      if(o.glow&&(big===1||i%3===0))x.halo(X,Y,(7+10*big*size)*(1-u*.4),.5*o.glow*(1-u));
    });
  },
  // stars of unlike size that light up one after another on their way and go out one after another
  x=>{
    const {o,b,f}=x;
    flights(x,({q,u,at,big,size,X,Y,r,i})=>{
      const beat=.5+.5*sin(q*(17+9*r())+i*2.4),s=(3+10*big)*size*(1-u)**.45*(.6+.4*beat);
      const [c,d]=at(max(0,q-.13));x.thread([[c,d],[X,Y]],()=>.4,v=>v*4.6-u*2.4);
      if(s<2.2){x.blob(X,Y,s*.45,7.5-u*4);}
      else{
        const w=s*.26,l=s*1.32,side=s*.92,e=6-u*2.6;
        b.poly(f,[[X-side,Y],[X-w,Y-w],[X,Y-l],[X+w,Y-w],[X+side,Y],[X+w,Y+w],[X,Y+l],[X-w,Y+w]],(m,n)=>x.ink(n>Y+.2*(X-m)?e-2:e));
        x.blob(X,Y,w*1.15,8-u);if(beat>.8&&big===1)for(let k=1;k<s*.7;k++)for(const [m,n] of [[1,1],[-1,1],[1,-1],[-1,-1]])if(k>w)x.put(X+m*k,Y+n*k,5-u*2);
      }
      if(o.glow&&(big>.5||i%3===0))x.halo(X,Y,(7+10*big*size)*(1-u*.4),.6*o.glow*(1-u)*(.5+.5*beat));
    });
  }
];

// Light on one cell: the strongest counts.
function shed({f:{light},W,H,lamp},a,b,v){
  const e=min(a,W-1-a,b,H-1-b);if(e<1)return;v=ceil(v*24-.5)/24*(e<14?e/14:1);if(v<=0)return;
  const o=b*W+a,c=light[o],m=n=>max(c>>>8*n&255,round(lamp[n]*v));light[o]=m(0)|m(1)<<8|m(2)<<16;
}

// ---- ground ring. A band on the floor, seen at a slant: broader in front, with threads that lag behind it. The halves are cut out of the
// finished picture, so that both together are the whole ring.
function ring(x,half){
  const {o,q,X,Y,f,W,H}=x,gap=o.spacing/100,span=1-gap*(o.count-1),flat=o.aspect/100;
  for(let j=o.count-1;j>=0;j--){
    const u=(q-gap*j)/span;if(u<0||u>=1)continue;
    const inward=o.expansion==='안쪽으로'||o.expansion==='퍼졌다 모이기'&&u>.5,travel=o.expansion==='안쪽으로'?1-u:o.expansion==='퍼졌다 모이기'?1-abs(2*u-1):u;
    const reach=o.radius*2*(1-.1*j),start=min(16,reach*.2),rx=reach-(reach-start)*(1-travel)**o.ease,ry=max(3,rx*flat),w=max(2.2,o.width*2*(1.12-.9*u)*(1-.16*j));
    const side=x.roll(j,5)()*TAU,part=(u-.42)*1.72,back=(w*2.4+rx*.05)*(inward?.62:1),wide=9+w,power=o.glow*(1-u),M=ceil(rx+max(inward?back:3,wide)),N=ceil(ry+max(inward?back:3,wide)+1);
    for(let b=-N;b<=N;b++)for(let a=-M;a<=M;a++){
      const px=a+.5,py=b+.5,rho=hypot(px/rx,py/ry),away=hypot(px,py),m=away/(rho||1e-6),nx=px/rx,ny=py/ry,deep=abs(ny)/(rho||1);
      // cells of the floor count for more where it is seen at a slant
      const d=(inward?-1:1)*(m-away);
      if(d>max(back,wide)+1||d<-wide)continue;
      if(power>0&&abs(d)<wide)shed(x,X+a,Y+b,.42*power*(1-abs(d)/wide)**1.8);
      const t=atan2(ny,nx),slant=mix(1,.4+.6*flat,deep**1.5)*(1+.24*ny/(rho||1));
      if(d>back*slant+1||d<-2.6)continue;
      const n=grain(t*31+j*60,u*40+j*9),fine=grain(t*94+j*17,d/slant*1.7+u*50),h=max(1.25,w*slant*(.52+.86*n)),k=d/h;
      if(part>0&&n*.7+fine*.3<part*(.6+.62*(.5+.5*cos(t-side))))continue;
      const flash=max(0,cos(t*2-u*6+j))**14+max(0,cos(t*3+u*5-j*.7))**20;
      let e=-1;
      if(d<0)e=fine>.74&&d>-2.4*slant-.4?6.2-u*3:-1;
      else if(k<=1)e=k<.24?7.7-u*3.3+flash:k<.62?5.6-k*1.6-u*2.6+flash*2+(fine-.5)*2.2:3.4-k*1.4-u*2.2+(fine-.5)*1.8+flash;
      else if(u<.86&&grain(t*140+j*31,20+d*.24/slant)>.74+.2*(d/slant-h/slant)/back)e=3.8-1.1*(k-1)-u*3;
      if(u<.1&&e>0)e+=1.6-u*10;
      if(e>=0)x.put(X+a,Y+b,clamp(e-j*.7,0,8));
    }
    if(power>0)for(const k of [-1,1])x.halo(X+k*rx*.97,Y,min(44,rx*.62),.72*power);
  }
  if(half)x.after=()=>{for(const plane of [f.color,f.light])plane.fill(0,half==='front'?0:W*Y,half==='front'?W*Y:W*H);};
}
export const rings=[x=>ring(x),x=>ring(x,'front'),x=>ring(x,'back')];

// ---- beam
function beam(x,kind){
  const {o,q,T,X,Y}=x,L=o.length*2,p=T*o.speed,release=clamp((q-.72)/.28),tail=o.ending==='끝으로 수축'?release**2:0,thin=o.ending==='서서히 사라짐'?release:0;
  const head=1-(1-min(1,q*5*o.speed))**2,bend=min(64,L*.22),twist=min(38,L*.1),strand=1/sqrt(o.count),from=L*(tail-.5),to=L*(head-.5);
  const ways=Array.from({length:o.count},(_,i)=>{
    const lane=i-(o.count-1)/2,a=TAU*i/o.count;
    return {i,a,y:u=>sin(PI*clamp(u))*((kind===2?twist*sin(TAU*(2*u-p)+a):lane*min(24,L*.12)-(kind===1?bend:0))+o.wobble*2*sin(TAU*(3*u-2*p)+a)),z:u=>kind===2?.5+.5*cos(TAU*(2*u-p)+a):1};
  });
  const draw=(way,near)=>{
    const {i,y:path,z}=way;
    for(let s=floor(from);s<to;s++){
      const u=clamp((s+.5)/L+.5),deep=z(u);if(deep>=.5!==near)continue;
      const y=path(u),slope=(path(u+1/L)-path(u-1/L))/2,r0=(o.startWidth+(o.endWidth-o.startWidth)*u)*strand*(.6+.4*deep);
      // bursts of power run down the beam; between them it is slimmer
      const beat=max(0,cos(TAU*(2.2*u-p*2.1)+i*1.3))**6,ends=min(1,.5+.5*smooth(0,.05,min(u-tail,head-u))),g1=grain(s*.7-p*330+i*40,30),g2=grain(s*.7-p*330+i*40,140);
      const r=max(1,r0*(.86+.36*beat)*ends*(1-thin)**.7),long=sqrt(1+slope*slope),M=r*long*1.5+3;
      if(thin>0&&grain(s*1.1-p*90,i*50+9)<thin*1.25-.12)continue;
      for(let d=-ceil(M);d<=M;d++){
        const e=d/long,w=r*(.74+.5*(e<0?g1:g2)),k=abs(e)/w;
        if(k<1){
          const core=.3+.24*beat-thin*.4,hair=grain(s*.8-p*520+i*30,e*30/r+80)-.5;
          const h=k<core?8.2-k:k<core+.2?6.6-(k-core)*4+hair:5.2-(k-core)*4.6+hair*2.6;
          x.put(X+s,Y+y+d,clamp(h-(deep<.5?2.2:0)-thin*3-(k>.86?.8:0),0,8));
        }else if(k<1.5+.4*beat){
          // threads that come loose from its skin
          const loose=grain(s*.55-p*260+(e<0?60:0)+i*20,e*9/r+50);if(loose>.76+(k-1)*.3)x.put(X+s,Y+y+d,clamp(3.6-(k-1)*3-thin*2-(deep<.5?1.4:0),0,8));
        }
      }
      if(o.glow&&(s&7)===0&&(!thin||thin<.9))x.halo(X+s,Y+y,(12+r*1.9),.62*o.glow*(1-thin)*(.62+.38*beat)*(deep<.5?.6:1));
    }
  };
  if(q>=1)return;
  if(kind===2){for(const w of ways)draw(w,false);for(const w of ways)draw(w,true);}else for(const w of ways){draw(w,true);}
  // sparks that are carried along beside it
  for(const {i,y:path} of ways)for(let j=0;j<9;j++){
    const r=x.roll(j+i*10,4),u=(j*.382+p*(.75+.3*r())+i*.19)%1,off=(j%2?1:-1)*(o.startWidth*strand*1.1+5+r()*13)*sin(PI*u);if(u<tail+.02||u>head||thin>.7)continue;
    const l=(8+14*r())*sin(PI*u);x.thread([-1,-.5,0].map(k=>{const v=u+k*l/L;return [X+L*(v-.5),Y+path(v)+off*(1+k*.1)];}),v=>v>.75&&j%4===0?1.1:.4,v=>2+v*5.4-thin*3);
  }
  // the places where it leaves and arrives
  const showStart=o.caps!=='끝만'&&o.caps!=='숨김',showEnd=o.caps!=='시작만'&&o.caps!=='숨김',turn=(o.raySpeed??0)*T*PI/180,beat=.92+.08*cos(TAU*p*3);
  const cap=(a,b,size,out)=>{
    const h=size*2*beat*(1-thin*.8);if(h<2)return;
    for(let i=0;i<8;i++){const long=i%2?.72:1.18,e=turn+i*TAU/8+.2*(i%2),l=h*long*(1+.22*sin(p*31+i*2.3))*1.5;x.needle(a,b,e,h*.3,min(l,40),h*.12+.5,{hot:7.4,cool:3});}
    for(let j=-ceil(h);j<=h;j++)for(let i=-ceil(h);i<=h;i++){const n=grain(i*2.4+90-out*p*160,j*2.4+40),d=hypot(i+.5,j+.5)/(h*(.72+.24*n));if(d<1)x.put(a+i,b+j,d<.5?8:d<.68?7:d<.84?5:n>.5?3.4:2.2);}
    if(out>0)for(let i=0;i<7;i++){const r=x.roll(i,9),v=(p*(2.2+r())+r())%1,e=r.in(-1.35,1.35),l=h*(.8+v*2.1);x.thread([[a+cos(e)*l*.82,b+sin(e)*l*.82],[a+cos(e)*l,b+sin(e)*l]],()=>v<.4?.8:.4,k=>7-v*5-(1-k)*2);}
    if(o.glow)x.halo(a,b,h*2.5+8,.7*o.glow*(1-thin));
  };
  const span=o.count>1&&(tail>0||head<1)?ways:[ways[0]];
  if(showStart)for(const w of tail>0?span:[ways[0]])cap(X+from,Y+(tail>0?w.y(tail):0),(3+o.startWidth*.53)*(tail>0?strand:1),0);
  if(showEnd)for(const w of head<1?span:[ways[0]])cap(X+to,Y+(head<1?w.y(head):0),(3+o.endWidth*.53)*(head<1?strand:1),1);
}
export const beams=[0,1,2].map(kind=>x=>beam(x,kind));
