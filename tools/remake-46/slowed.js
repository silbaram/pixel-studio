// A second drawing of status/slowed, twice as fine, from its own code: nothing is scaled up from the old frames.
// Kept from the original: a glass clock dial behind the head of someone (who is not drawn); a heavy hand that waits, strains
// back, jumps a quarter and settles, four times in seventy-two frames; a flash and a slow ring with every jump, an outline
// that lags behind the body, a cold film over it, drops that sink and spread rings on the floor; the teal, the place, the size.
// New: the clock is two thick plates of glass, one behind the other. A jump throws the hand past its mark; the front plate is
// kicked round with it, the heavy one behind swings the other way and comes to rest last. And time itself is slowed: with each
// jump it runs for a moment, then hardly creeps. Drops gather on the lower rim and fall by that time, in gulps, and so do
// their splash and the rings on the floor.
// `halves` gives what is behind the body and what is in front of it apart; `render` puts the one over the other.
import {clamp,dice,grain,keep,mix,smooth} from '../remake-1/relief-forge.js';
import {over,ramp} from '../remake-2/quiet-ink.js';

const W=128,H=152,LOOP=72,CX=64,FEET=136,TALL=76,BEAT=18,JUMP=13,CY=66,R=38,{sin,cos,floor,ceil,round,min,max,abs,hypot,sqrt,exp,PI}=Math,TAU=PI*2;
const TEAL=ramp('#081a24 #0e3446 #165a6e #2a8a9a #52bcc4 #9ee6e0 #e2fff8 #ffffff'),teal=v=>TEAL[clamp(round(v),0,7)];
// the light it gives, taken from its own ink; little red in it, so it does not bleach a pale ground
const LAMP=[(TEAL[4]&255)*.122,(TEAL[4]>>>8&255)*.234,(TEAL[4]>>>16&255)*.235];
const wrap=(v,m)=>((v%m)+m)%m;
// the outline of the one who is slowed: first and last cell of every second row, from the head down
const BODY='lnkojpjpjqjqjphrgsgtgtgsfrfrfreqeqeqfrfrfsgshththtisititjtititisisisishuhviu',L=j=>2*(BODY.charCodeAt(j*2)-97)-24,E=j=>2*(BODY.charCodeAt(j*2+1)-97)-23;
const within=(x,y)=>{const j=y>>1;return y>=0&&j<38&&x>=L(j)&&x<=E(j);};

// how far the slowed time has gone by each frame: it runs after a jump, then creeps
const FLOW=(()=>{const rate=Array.from({length:BEAT},(_,b)=>{const s=wrap(b-JUMP-1,BEAT);return .2+3.1*(s<1?.55:exp(-(s-1)*.42));}),all=rate.reduce((a,b)=>a+b),out=[0];for(let n=0;n<LOOP;n++)out.push(out[n]+rate[n%BEAT]*BEAT/all);return out;})();
// the hand against its mark, `s` frames after the jump began: thrown past it, settling, then straining back
const hand=s=>s<3?mix(-PI/2-.17,.23,((s+1)/4)**1.35):.23*exp(-(s-3)*.3)*cos((s-3)*1.1)-.17*smooth(8,17,s)+.016*sin(s*2.7)*smooth(10,16,s);
const calm=s=>1-smooth(12,17,s),plate=s=>s<2?0:.15*exp(-(s-2)*.24)*sin((s-1.4)*.62)*calm(s),heavy=s=>s<3?0:-.13*exp(-(s-3)*.13)*sin((s-3)*.4)*calm(s);

const plan=keep(seed=>{
  const q=dice(seed,97);
  return {
    u:q()*256,
    drops:Array.from({length:7},(_,i)=>({t0:(i+q.in(-.2,.2))/7*LOOP,x:(i&1?1:-1)*q.in(21,35),swell:q.in(9,14),fall:q.in(26,34),size:q.in(2.3,3.3),beads:Array.from({length:5},(_,k)=>({x:(k-2)*q.in(1.3,2.6)+q.in(-.6,.6),up:q.in(5,11)*(1-abs(k-2)*.16)}))})),
  };
});

export function halves(n,seed=7){
  const t=wrap(floor(n),LOOP),P=plan(seed),s=wrap(t-JUMP,BEAT),turn=floor((t+BEAT-JUMP)/BEAT)*PI/2-PI/2,flash=s<2?.45+.25*s:exp(-(s-2)*.19);
  const make=()=>({w:W,h:H,color:new Uint32Array(W*H),light:new Uint32Array(W*H)}),back=make(),front=make(),glow=new Float32Array(W*H);
  const put=(f,x,y,c,a=1)=>{x=floor(x);y=floor(y);if(x>1&&y>1&&x<W-2&&y<H-2&&a>.03)over(f.color,y*W+x,c,min(1,a));};
  const shine=(x,y,r,power,wide=1)=>{
    for(let j=max(1,floor(y-r));j<=min(H-2,ceil(y+r));j++)for(let i=max(1,floor(x-r*wide));i<=min(W-2,ceil(x+r*wide));i++){const q=((i+.5-x)/wide)**2+(j+.5-y)**2;if(q<r*r){const k=1-sqrt(q)/r,o=j*W+i;glow[o]=max(glow[o],k*k*power);}}
  };
  const a1=plate(s),a2=heavy(s),knock=s===3?1:s===4?-1:0,X=CX,Y=CY+knock,BX=CX+6-14*a2,BY=CY+7;

  // ---- the heavy plate behind: dark, a little lower, seen through the front one
  for(let y=BY-R;y<=BY+R;y++)for(let x=floor(BX-R);x<=BX+R;x++){
    const dx=x+.5-BX,dy=y+.5-BY,d=hypot(dx,dy);if(d>R-1)continue;const lit=-(dx*.6+dy*.8)/max(1,d);
    if(d>R-4.5)put(back,x,y,teal(d>R-2?1:d>R-3?4.2+1.6*lit+flash:3+1.4*lit+flash*.8),.95);else put(back,x,y,TEAL[1],.42);
  }
  for(let i=0;i<12;i++){const a=i/12*TAU+a2,c=cos(a),e=sin(a);for(let r=R-(i%3?9:13);r<R-5;r++)put(back,BX+c*r,BY+e*r,TEAL[4],.9);}

  // ---- the hand: a blade, broadest near its point; `ink` paints one cell of it from how far along and how far aside it is
  const blade=(ox,oy,ang,long,fat,ink)=>{
    const c=cos(ang),e=sin(ang);
    for(let j=floor(oy-long-2);j<=oy+long+2;j++)for(let i=floor(ox-long-2);i<=ox+long+2;i++){
      const dx=i+.5-ox,dy=j+.5-oy,u=(dx*c+dy*e)/long,v=dy*c-dx*e;if(u<0||u>1)continue;
      const w=fat*(u<.62?.62+.62*u:1.005*((1-u)/.38)**.8);if(abs(v)<=w)ink(i,j,u,v/w);
    }
  };

  // ---- the front plate: thin tinted glass with a wide shine across it, and a bevelled rim
  const wave=s>=2?R*(1-exp(-(s-1)*.3)):-9;
  for(let y=floor(Y-R-1);y<=Y+R+1;y++)for(let x=X-R-1;x<=X+R+1;x++){
    const dx=x+.5-X,dy=y+.5-Y,d=hypot(dx,dy);if(d>R+1)continue;
    const lit=-(dx*.62+dy*.78)/max(1,d);
    if(d<=R-5){
      // the shine leans, and slips a little when the plate is kicked
      const g=dx*.8+dy*.6+34*a1,band=g>-17&&g<-6?.2:g>-3&&g<0?.15:0,ring=abs(d-wave)<1.6?.3*flash:0;
      put(back,x,y,teal(2.2+1.5*smooth(.1,1,lit*d/R)+flash*.9),.26+.12*flash);if(band)put(back,x,y,TEAL[5],band*(1-.4*d/R));if(ring)put(back,x,y,TEAL[6],ring);
    }else{
      // from the outside in: a dark edge, the bevel, a bright crest, the inner wall that is lit from the other side
      const v=d>R?0:d>R-1.6?3.6+2.6*lit:d>R-3.2?5+2.2*lit:d>R-4.2?2.6-1.6*lit:4-2*lit;
      put(back,x,y,teal(v+(d>R?0:flash*.9)),d>R?.95:1);
    }
  }
  // cut into it: a scratch for every minute, a notch for every hour, longer at the quarters
  for(let i=0;i<60;i++){
    const a=i/60*TAU+a1,c=cos(a),e=sin(a),big=i%15===0,hour=i%5===0;
    for(let r=R-6;r>R-(big?14:hour?10:7);r--){if(hour)put(back,X+c*r+1,Y+e*r+1,TEAL[1],.7);put(back,X+c*r,Y+e*r,big?TEAL[6]:hour?TEAL[5]:TEAL[4],hour?1:.6);if(big&&abs(c)<.5)put(back,X+c*r+1,Y+e*r,TEAL[5]);if(big&&abs(e)<.5)put(back,X+c*r,Y+e*r+1,TEAL[5]);}
  }
  // the short hand only shudders; the long one throws its shade on the plate behind
  blade(X,Y,.63+a1*1.6,17,2,(x,y,u,v)=>put(back,x,y,v<-.3?TEAL[5]:TEAL[4]));
  const ang=turn+hand(s);
  blade(X+3,Y+5,ang,R-7,2.6,(x,y)=>{if(hypot(x+.5-X,y+.5-Y)<R-5)put(back,x,y,TEAL[0],.42);});
  // where it has just been, it is still to be seen for a while
  for(let k=0;k<4;k++){const a=turn-PI/2+(k+.35)*PI/8.6,fade=s>k*.8?exp(-(s-k*.8)*.2)*(1-smooth(11,16,s)):0;if(fade>.06)blade(X,Y,a,R-7,1.8,(x,y,u,v)=>{if(u>.12&&(abs(v)>.45||u>.9))put(back,x,y,TEAL[5],.62*fade);});}
  blade(X,Y,ang,R-6,4.3,(x,y)=>put(back,x,y,TEAL[0],.9));
  blade(X,Y,ang,R-7,3,(x,y,u,v)=>put(back,x,y,u>.86?TEAL[7]:v<-.2?TEAL[7]:v<.45?TEAL[6]:TEAL[4]));

  // ---- with every jump two rings run out from the rim and are slowed down until they stand
  for(const [late,far,power] of [[2,17,1],[5,10,.65]]){
    const a=s-late;if(a<0)continue;const r=R+2+far*(1-exp(-a*.26)),k=power*(1-smooth(5,15,a));if(k<.04)continue;
    for(let i=0,m=round(r*TAU);i<m;i++){const g=i/m*TAU,w=grain(i*1.7+late*40,P.u+turn*9);if(w<.2+.5*smooth(3,13,a))continue;put(back,X+cos(g)*r,CY+sin(g)*r,teal(6-a*.22),k*(.35+.65*w));}
  }

  // ---- the body is late for itself: outlines of it stand a little behind and close up again
  const lag=s<2?0:exp(-(s-2)*.17)*calm(s);
  for(const [k,c,al] of [[9,3,.5],[4.5,5,.75]]){
    const dx=-round(1+k*lag);if(lag<.06)continue;
    for(let y=-1;y<=TALL;y++)for(let x=-24;x<=24;x++)if(!within(x,y)&&(within(x+1,y)||within(x-1,y)||within(x,y+1)||within(x,y-1)))put(back,CX+x+dx,FEET-TALL+y,TEAL[c],al*lag);else if(within(x,y)&&!within(x-dx,y))put(back,CX+x+dx,FEET-TALL+y,TEAL[c-1],.5*lag);
  }
  // the cold film over it, thin on the face, in slow bands that sink; the edge away from the front holds more of it
  for(let y=0;y<TALL;y++)for(let x=L(y>>1);x<=E(y>>1);x++){
    const g=grain(x*1.2+P.u,y*2.2-FLOW[t]*256/LOOP),head=y<16?.5:1,rim=x-L(y>>1)<2?.26:0;
    put(front,CX+x,FEET-TALL+y,g>.62?TEAL[5]:TEAL[4],(.07+.11*flash+(g>.62?.09:0)+rim*(.5+.5*flash))*head);
  }

  // ---- the drops: they gather under the rim, let go, and fall by the slowed time
  for(const d of P.drops)for(const a of [wrap(FLOW[t]-d.t0,LOOP),wrap(FLOW[t]-d.t0,LOOP)+LOOP]){
    const x=CX+d.x,y0=CY+sqrt(R*R-d.x*d.x)+2,at=a=>{const u=clamp((a-d.swell)/d.fall);return y0+(FEET-2-y0)*(.45*u+.55*u*u);};
    if(a<d.swell+d.fall){
      const y=at(a),k=smooth(0,d.swell,a),r=d.size*(.35+.65*k),v=at(a+1)-at(a),tall=1.25+min(.75,v*.42);
      for(const [b,al] of [[9,.22],[5.5,.42]])if(a-b>d.swell-3)for(let j=-3;j<3;j++)for(let i=-2;i<2;i++)if(abs(i+.5)<(j<-1?1:2))put(front,x+i+.5,at(a-b)+j,TEAL[4],al);
      for(let j=floor(y-r*tall*1.5);j<=y+r+1;j++)for(let i=floor(x-r-1);i<=x+r+1;i++){
        const q=j+.5-y,p=(i+.5-x)/r,h=q<0?1-(-q/(r*tall*1.5))**1.3:sqrt(max(0,1-(q/(r+.4))**2));if(h<=0||abs(p)>h+.25)continue;
        const e=abs(p)>h-.28;put(front,i,j,e?teal(p<0?3:2):p<-.1&&q<.2?TEAL[7]:q>r*.35?TEAL[6]:teal(4.4-p));
      }
      if(a<d.swell)put(front,x,y-r-1,TEAL[5],k);shine(x,y,10,.34*k);
    }else{
      const b=a-d.swell-d.fall;if(b>34)continue;
      // two crests go out over the floor; the far halves lie behind the feet
      for(const [late,power] of [[0,1],[6,.6]]){
        const c=b-late;if(c<0)continue;const rx=2+min(20,W/2-5-abs(d.x)-2)*(1-exp(-c*.085)),ry=rx*.27,k=power*(1-smooth(12,28,c));if(k<.04)continue;
        for(let i=0,m=ceil(rx*5);i<m;i++){const g=i/m*TAU,near=sin(g)>0;put(near?front:back,x+cos(g)*rx,FEET+1+sin(g)*ry,teal(near?6.4-c*.1:4.4-c*.06),k*(near?1:.7)*(.45+.55*abs(cos(g))));if(near&&c<14)put(front,x+cos(g)*rx,FEET+2+sin(g)*ry,TEAL[3],.6*k);}
      }
      // the splash hangs in the air
      if(b<16)for(const q of d.beads){const u=b/16,y=FEET-q.up*4*u*(1-u)*1.1,r=1-u;put(front,x+q.x*(1+2.2*u),y,TEAL[7]);if(r>.35){put(front,x+q.x*(1+2.2*u)+1,y,TEAL[5]);put(front,x+q.x*(1+2.2*u),y+1,TEAL[4]);}}
      shine(x,FEET,9+b*.5,.36*(1-b/34),1.6);
    }
  }

  // ---- light
  shine(CX,CY,58,.22+.34*flash);shine(X+cos(ang)*(R-9),Y+sin(ang)*(R-9),14,.35+.4*flash);
  if(s>=1)for(let i=0;i<40;i++){const g=i/40*TAU;shine(X+cos(g)*(R-2),Y+sin(g)*(R-2),9,.16+.5*flash);}
  for(let j=1;j<H-1;j++)for(let i=1;i<W-1;i++){
    const o=j*W+i,v=glow[o]&&min(.95,glow[o])*smooth(0,9,min(i,W-1-i,j,H-1-j));if(v>.012)front.light[o]=round(LAMP[0]*v)|round(LAMP[1]*v)<<8|round(LAMP[2]*v)<<16;
  }
  return {back,front};
}
export function render(n,seed=7){
  const {back,front}=halves(n,seed),color=back.color;
  for(let o=0;o<W*H;o++){const c=front.color[o];if(c)over(color,o,(c|0xff000000)>>>0,(c>>>24)/255);}
  return {w:W,h:H,color,light:front.light};
}
