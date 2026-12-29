// A second drawing of status/poisoned, twice as fine, from its own code: nothing is scaled up from the old frames.
// Kept from the original: green sickness that rolls up someone (who is not drawn) in two waves, dark veins that creep out from
// a wound at the hip, a wobble twice in forty-eight frames, and with it a ring over the floor and three blisters that swell
// and burst; toxic sweat that gathers, falls and hisses; the greens, the places, the sizes.
// New: the poison is thick. A drop hangs on a string that stretches, thins and snaps, lands as a dome and sinks slowly into
// froth; blisters swell for a long time, tremble and burst in one frame, one after the other, and the small ones answer them;
// the ring is a roll of slime that tears into beads. The veins are pumped full from the wound and dry out from it, never
// backwards, and a vapour that sways hangs behind the body.
// `halves` gives what is behind the body and what is in front of it apart; `render` puts the one over the other.
import {clamp,dice,grain,keep,mix,smooth} from '../remake-1/relief-forge.js';
import {over,ramp} from '../remake-2/quiet-ink.js';

const W=144,H=128,LOOP=48,TICK=24,CX=72,FEET=108,TALL=76,TOP=32,{sin,cos,floor,ceil,round,min,max,abs,hypot,sqrt,exp,atan2,PI}=Math,TAU=PI*2;
const VENOM=ramp('#0e1d14 #173320 #23552e #318232 #55b92f #8eea3f #cfff63 #f6ffc2'),venom=v=>VENOM[clamp(round(v),0,7)];
const VEIN=ramp('#170d20 #2c1a3a #4b2f60');
// the light it gives, taken from its own ink; little red and blue in it, so it does not bleach a pale ground
const LAMP=[(VENOM[4]&255)*.19,(VENOM[4]>>>8&255)*.36,(VENOM[4]>>>16&255)*.12];
const wrap=(v,m)=>((v%m)+m)%m;
// the outline of the one who is poisoned: first and last cell of every second row, from the head down
const BODY='lnkojpjpjqjqjphrgsgtgtgsfrfrfreqeqeqfrfrfsgshththtisititjtititisisisishuhviu',L=j=>2*(BODY.charCodeAt(j*2)-97)-24,E=j=>2*(BODY.charCodeAt(j*2+1)-97)-23;
const within=(x,y)=>{const j=y>>1;return y>=0&&j<38&&x>=L(j)&&x<=E(j);};
// how far every cell is from the body; vapour climbs, so above it the way counts for less
const NEAR=(()=>{const out=new Float32Array(W*H).fill(99);for(let y=0;y<FEET+4;y++)for(let x=0;x<W;x++){let d=99;for(let j=0;j<38;j++){const a=x-CX,dx=max(L(j)-a,0,a-E(j)),dy=TOP+j*2+.5-y;d=min(d,hypot(dx,dy*(dy>0?.6:1.3)));}out[y*W+x]=d;}return out;})();
const WOUND=[14,46];
// where the sweat gathers: the brow, the hand, the elbow, the wound
const SWEAT=[[9,12,0],[-12,44,9],[15,23,15],[14,52,4]];

const plan=keep(seed=>{
  const q=dice(seed,127);
  // the veins: for every cell of the body the nearest one, how far it is from the wound along it, and how thick it is there
  const far=new Float32Array(48*TALL).fill(99),along=new Float32Array(48*TALL);
  const creep=(x,y,a,from,len,fat,deep)=>{
    const m=ceil(len),free=(x,y)=>within(floor(x)-2,floor(y))&&within(floor(x)+2,floor(y))&&y>20&&y<TALL-5,way=q()<.5?-.5:.5;
    for(let s=1;s<=m;s++){
      a+=q.in(-.38,.38);for(let k=0;k<6&&s>2&&!free(x+cos(a)*2,y+sin(a)*2);k++)a+=way;x+=cos(a);y+=sin(a);if(s>2&&!free(x,y))break;
      const u=from+s/42,w=fat*(1-.75*s/m);
      for(let j=floor(y-2);j<=y+2;j++)for(let i=floor(x-2);i<=x+2;i++){if(!within(i,j))continue;const o=j*48+i+24,d=hypot(i+.5-x,j+.5-y)-w;if(d<far[o]){far[o]=d;along[o]=u;}}
      if(deep<2&&s>4&&s<m-5&&q()<.11)creep(x,y,a+(q()<.5?-1:1)*q.in(.7,1.2),u,(m-s)*q.in(.6,.9),w*.8,deep+1);
    }
  };
  for(let i=0;i<4;i++)creep(WOUND[0]-1,WOUND[1],PI+[-1.15,-.35,.4,1.2][i]+q.in(-.15,.15),0,q.in(27,38),.85,0);
  const skin=(lo,hi)=>{for(let k=0;k<60;k++){const y=floor(q.in(lo,hi)),x=floor(q.in(-14,15));if(within(x-3,y)&&within(x+3,y))return [x,y];}return [0,40];};
  return {
    u:q()*256,far,along,
    // three blisters to every beat, high, middle and low, that burst one after the other
    blisters:[0,1].flatMap(k=>[[18,32],[34,52],[54,70]].map(([lo,hi],i)=>{const [x,y]=skin(lo,hi);return {x,y,at:k*TICK+[0,1.5,.5][(i+k)%3],burst:[9,14,11.5][(i+k)%3],r:q.in(3,4.3),ph:q()*TAU,bits:Array.from({length:7},(_,j)=>({a:-PI/2+(j-3)*.52+q.in(-.2,.2),v:q.in(1.3,2.7)}))};})),
    // small ones all over it: short lives, at no fixed beat
    froth:Array.from({length:20},(_,i)=>{const [x,y]=skin(16,72);return {x,y,at:(i+q())/20*LOOP,life:q.in(7,13),r:q.in(1.1,2)};}),
    drops:SWEAT.flatMap(([x,y,late],i)=>[0,1].map(k=>({x:x+q.in(-1,1),y,at:k*TICK+late+q.in(-1,1),r:q.in(2.3,3.1),fizz:Array.from({length:5},()=>({x:q.in(-6,6),at:q.in(2,17),r:q.in(.9,1.9)}))}))),
  };
});

export function halves(n,seed=5){
  const t=wrap(floor(n),LOOP),P=plan(seed),turn=t/LOOP*TAU,a=t%TICK,beat=exp(-a*.2),shake=a<6?sin((a+.6)/6.6*PI):0;
  const make=()=>({w:W,h:H,color:new Uint32Array(W*H),light:new Uint32Array(W*H)}),back=make(),front=make(),glow=new Float32Array(W*H);
  const put=(f,x,y,c,k=1)=>{x=floor(x);y=floor(y);if(x>1&&y>1&&x<W-2&&y<H-2&&k>.03)over(f.color,y*W+x,c,min(1,k));};
  const shine=(x,y,r,power,wide=1)=>{
    for(let j=max(1,floor(y-r));j<=min(H-2,ceil(y+r));j++)for(let i=max(1,floor(x-r*wide));i<=min(W-2,ceil(x+r*wide));i++){const q=((i+.5-x)/wide)**2+(j+.5-y)**2;if(q<r*r){const k=1-sqrt(q)/r,o=j*W+i;glow[o]=max(glow[o],k*k*power);}}
  };
  // a ball of slime, `tall` times as high as wide: dark rim, light shining through at the bottom, a wet spot at the top
  const ball=(f,x,y,r,tall=1,flat=0)=>{
    if(r<1.15){put(f,x,y,VENOM[5]);if(r>.7){put(f,x,y+1,VENOM[3]);put(f,x-1,y,VENOM[3],.8);}return;}
    for(let j=floor(y-r*tall-1);j<=y+r*tall+1;j++)for(let i=floor(x-r-1);i<=x+r+1;i++){
      const dx=(i+.5-x)/r,dy=(j+.5-y)/r/tall,d=hypot(dx,dy);if(d>1.02||flat&&dy>flat)continue;
      const lit=-.6*dx-.7*dy,thru=max(0,.45*dx+.8*dy);put(f,i,j,d>1-1.05/r?venom(lit>.35?3:2):lit>.42&&d<.78&&hypot(dx+.36,dy+.42)<.27+.12/r?VENOM[7]:venom(3.6+1.1*lit+2.2*thru*thru*2));
    }
  };

  // ---- the vapour behind the body: it clings to it, climbs, and sways the more the farther out it is
  for(let y=6;y<FEET+4;y++)for(let x=CX-52;x<CX+54;x++){
    const d=NEAR[y*W+x];if(d>25||within(x-CX,y-TOP))continue;
    const X=x+(2+d*.32)*sin(turn+y*.075)+3*sin(turn*2-y*.15),g=grain(X*3.1+P.u,y*2.67+t*256/LOOP),e=grain(X*6.4+80,y*5.33+t*512/LOOP),v=.62*g+.42*e-.33-d/(30+12*beat);if(v<=0)continue;
    const lit=grain(X*3.1+P.u-5,y*2.67+t*256/LOOP-6)-g;put(back,x,y,venom(3.1-d*.05+clamp(-lit*5,-1,1.4)),(v<.05?.2:v<.13?.34:v<.22?.46:.56)*smooth(4,16,y));
  }

  // ---- the wobble: the body's outline stands beside it and ripples, all the time a little, on the beat a lot
  for(const [k,c,m] of [[1,4,.75],[-.7,3,.5]])for(let y=0;y<TALL;y++){
    const j=y>>1,off=k*(2.4*sin(turn)*(1-y/TALL)+1.4*sin(y*.13+turn*2)+shake*3*sin(y*.21+a*1.1));
    for(const [e,s] of [[L(j),-1],[E(j),1]]){const x=e+off;if(s*off>.4)for(let i=0;i<=round(abs(off));i++)put(back,CX+x-s*i,TOP+y,i?VENOM[c-1]:VENOM[c],(i?.45:1)*m);}
  }

  // ---- the ring over the floor: a roll of slime, lit on its far side, that tears into beads
  {
    const k=(a+.5)/17,R=9+46*sqrt(k),fat=mix(3.4,1.5,k);
    if(k<1)for(let y=floor(FEET-R*.24-4);y<=FEET+R*.24+4;y++)for(let x=floor(CX-R-4);x<=CX+R+5;x++){
      const dx=x+.5-CX-2,dy=(y+.5-FEET-.5)/.24,d=hypot(dx,dy),g=atan2(dy,dx),e=(d-R)*mix(.29,1,abs(cos(g))**1.5),h=fat*(1.3-2*k*grain(g*46+300,P.u+floor(t/TICK)*50))-abs(e);if(h<=0)continue;
      put(y<FEET?back:front,x,y,h<.75?VENOM[e>0?2:3]:venom(4.6-e*.8+(h>1.8?.6:0)-1.3*k),1-.35*k);if(((x+y)&7)===0)shine(x,y,7,.45*(1-k));
    }
  }

  // ---- the body: two waves of sickness roll up it, each with a wet crest and a long thin tail; thinner on the face
  for(let y=0;y<TALL;y++)for(let x=L(y>>1);x<=E(y>>1);x++){
    const u=wrap(y/TALL*1.6+t/LOOP*2+.045*sin(x*.3+turn*2)+.1*(grain(x*4+P.u,y*1.4)-.5),1),face=y<15?.6:1,edge=!within(x-1,y)||!within(x+1,y)||!within(x,y-1),tail=(1-u)**1.7;
    if(u<.034)put(front,CX+x,TOP+y,VENOM[6],.8*face);else if(u<.075)put(front,CX+x,TOP+y,VENOM[5],.72*face);
    else put(front,CX+x,TOP+y,VENOM[u>.94?2:u<.3?4:3],(u>.94?.42:.13+.42*tail+(edge?.22:0)+.12*beat)*face);
  }

  // ---- the veins: pumped full from the wound, a green pulse running in them, then dry from the wound outwards
  const full=1.12*smooth(0,27,t),dry=1.12*smooth(27,47,t);
  for(let y=18;y<TALL;y++)for(let x=L(y>>1);x<=E(y>>1);x++){
    const o=y*48+x+24,d=P.far[o],u=P.along[o];if(d>.55||u>full||u<dry)continue;
    const run=wrap(t/12-u*1.3,1);put(front,CX+x,TOP+y,u>full-.07?VENOM[5]:run<.13?VENOM[d<-.2?5:3]:VEIN[d<-.35?0:d<.12?1:2],d>.12?.55:.92);
  }
  {
    const x=CX+WOUND[0],y=TOP+WOUND[1],p=.5+.5*sin(turn*4);
    for(const [i,j,c] of [[0,-2,2],[-1,-1,2],[0,-1,5],[-2,0,1],[-1,0,6],[0,0,7],[-1,1,5],[0,1,6],[-2,1,2],[0,2,3],[-1,2,2]])put(front,x+i,y+j,venom(c+(c>4?p-.5:0)));shine(x,y,11,.4+.25*p);
  }

  // ---- blisters. Slow to swell; they tremble, and are gone in one frame
  const pop=(x,y,r,s,bits)=>{
    if(s<1.6)for(let i=0;i<14;i++){const g=i/14*TAU,d=r+.8+s*1.6;put(front,x+cos(g)*d,y+sin(g)*d,VENOM[i&1?7:6]);}
    for(const b of bits){const m=(1-exp(-s*.16))/.16,X=x+cos(b.a)*(r+b.v*m),Y=y+sin(b.a)*(r+b.v*m)+.1*s*s,k=s/10;if(k<1){put(front,X,Y,venom(6.4-3*k));if(k<.6){put(front,X+1,Y,venom(5-3*k));put(front,X,Y+1,venom(4-2*k));}}}
    // what is left of the skin draws together
    if(s<9)for(let i=0;i<18;i++){const g=i/18*TAU,d=r*(1-s/10);put(front,x+cos(g)*d,y+sin(g)*d*.8,venom(sin(g)>0?4.4-s*.2:2),1-s/10);}
    shine(x,y,14,.8*exp(-s*.4));
  };
  for(const b of P.blisters){
    const s=wrap(t-b.at,LOOP),x=CX+b.x,y=TOP+b.y;
    if(s<b.burst){const k=s/b.burst,r=b.r*(.18+.82*k**.6)*(k>.8?1.08+.07*(floor(s)&1?1:-1):1);ball(front,x+(k>.8?(floor(s)&1)-.5:0),y-r*.35,r,1+.06*sin(s*1.4+b.ph));shine(x,y,8+r,.42*k);}
    else if(s<b.burst+10)pop(x,y-b.r*.35,b.r,s-b.burst,b.bits);
  }
  for(const b of P.froth){
    const s=wrap(t-b.at,LOOP),x=CX+b.x,y=TOP+b.y;if(s>b.life+3)continue;
    if(s<b.life)ball(front,x,y,b.r*sqrt(s/b.life));else{const d=b.r+(s-b.life)*.9;for(const [i,j] of [[1,0],[-1,0],[0,-1],[.7,-.7],[-.7,-.7]])put(front,x+i*d,y+j*d,venom(6-(s-b.life)*1.1));}
  }

  // ---- the sweat: it gathers, hangs on a string, lets go of it, and lies on the floor in a dome that froths and sinks
  for(const d of P.drops){
    const s=wrap(t-d.at,LOOP),x=CX+d.x,y0=TOP+d.y,GATHER=10,down=b=>.16*b*b+(b>7?.34*(b-7)**2:0),ground=FEET+2+wrap(d.x,3)*.7;
    let land=GATHER;while(y0+d.r+down(land-GATHER)<ground)land+=.25;
    if(s<GATHER){const k=s/GATHER,r=d.r*(.35+.65*k);ball(front,x,y0+r*.7*k,r,1+.3*k);}
    else if(s<land){
      const b=s-GATHER,y=y0+d.r*.7+down(b),snap=b-8.5;
      // the string is thinnest in the middle; when it snaps, one end is drawn up and the other goes with the drop
      const long=y-y0;for(let i=0;i<long;i++){const v=i/long;if(snap>0&&v>.42-snap*.14&&v<.62+snap*.12)continue;const w=v<.24||v>.8||b<2.5;put(front,x,y0+i,VENOM[w?6:5]);if(w||b<5)put(front,x+1,y0+i,VENOM[w?4:3]);if(w)put(front,x-1,y0+i,VENOM[3]);if(v<.1&&b<9)put(front,x+2,y0+i,VENOM[2]);}
      if(snap>0&&snap<5)ball(front,x,y0+long*.52,1);
      ball(front,x,y,d.r*(b<2?1:.94),1.25+.05*min(5,b));shine(x,y,9,.4);
    }else{
      const b=s-land;if(b>23)continue;const k=b/23,w=mix(d.r*1.1,8.5,1-exp(-b*.2)),h=max(.6,mix(d.r*1.5,1.1,1-exp(-b*.28))*(1-.6*smooth(.6,1,k))),al=1-smooth(.68,1,k);
      for(let j=floor(ground-h*2-1);j<=ground+w*.28+1;j++)for(let i=floor(x-w-1);i<=x+w+1;i++){
        const dx=(i+.5-x)/w,dy=j+.5<ground?(j+.5-ground)/(h*1.5):(j+.5-ground)/max(1,w*.26),q=hypot(dx,dy)+.2*(grain(i*13+P.u,j*17)-.5);if(q>1)continue;
        put(front,i,j,q>.82?VENOM[dy>0?2:3]:dy<-.25&&dx<.15&&q>.45&&q<.72?VENOM[k<.4?7:6]:venom(4.7-1.5*dx*.6-dy*.6-1.4*k),al);
      }
      for(const f of d.fizz){const c=b-f.at;if(c<0||c>7)continue;const X=x+f.x*w/8.5,Y=ground-h*.6;if(c<5)ball(front,X,Y-c*.25,f.r*sqrt(c/5),1);else for(const i of [-1,0,1])put(front,X+i*(1+(c-5)*.9),Y-2-(i?0:1)-(c-5),VENOM[6]);}
      // the hiss of it: a thread of vapour
      if(b>1)for(let i=0;i<9;i++){const v=i/9,Y=ground-3-v*17*min(1,b/9),X=x+sin(v*5+b*.32+d.r*9)*(1+3*v);put(front,X,Y,venom(4.8-2*v),(1-v)*.75*(1-k));put(front,X+1,Y,venom(3.6-1.5*v),(1-v)*.5*(1-k));}
      shine(x,ground-1,13,.55*(1-k),1.3);
    }
  }

  shine(CX,TOP+34,54,.2+.32*beat);shine(CX+2,FEET+1,40,.2+.25*beat,1.4);
  for(let j=1;j<H-1;j++)for(let i=1;i<W-1;i++){
    const o=j*W+i,v=glow[o]&&min(1,glow[o])*smooth(0,10,min(i,W-1-i,j,H-1-j));if(v>.012)front.light[o]=round(LAMP[0]*v)|round(LAMP[1]*v)<<8|round(LAMP[2]*v)<<16;
  }
  return {back,front};
}
export function render(n,seed=5){
  const {back,front}=halves(n,seed);
  for(let o=0;o<W*H;o++){const v=front.color[o];if(v)over(back.color,o,(v|0xff000000)>>>0,(v>>>24)/255);}
  return {w:W,h:H,color:back.color,light:front.light};
}
