// A second drawing of scifi/glitch, twice as fine, from its own code: nothing is scaled up from the old frames.
// Kept from the original: the picture of someone breaks up in three bursts (frames 9 to 16, 33 to 37 and 51 to 62: hard, slight,
// hardest), red and cyan come apart, rows tear sideways and smear, blocks and dead pixels are left hanging, and it snaps back
// clean; a faint bar rolls down between them. The colours, the places, the strengths; seventy-two frames, round and round.
// New: nothing is thrown at random over the body. A spike comes in from one side and strikes a row; from there a front runs up
// and down, and only what it has passed is torn: strips are pushed away from the blow, hold, swing back a little too far and
// close. Red is late and cyan is early, so they part most where the strips move most, and inside the body the channels part by
// a cell or two. A row that slips just before a burst shows where it will strike. What is knocked off flies at its own speed,
// slows down and goes out after the picture has healed.
// The one who breaks up is drawn here, once, in their own colours, and between bursts they are cell for cell the stock figure.
// `halves` gives the figure with its two ghosts, and what lies in front of it, apart; `render` puts the one over the other.
import {clamp,dice,hex,keep,smooth} from '../remake-1/relief-forge.js';
import {over,ramp} from '../remake-2/quiet-ink.js';

const W=176,H=128,LOOP=72,CX=88,FEET=108,TALL=76,TOP=32,{cos,floor,ceil,round,min,max,abs,sign,sqrt,exp}=Math;
const HUE=ramp('#14101f #3b1f5c #ff2e63 #ff7aa8 #2ef2ff #b4fbff #ffffff');
const wrap=(v,m)=>((v%m)+m)%m;
const blend=(a,b,k)=>{const c=s=>round((a>>>s&255)*(1-k)+(b>>>s&255)*k);return (0xff000000|c(16)<<16|c(8)<<8|c(0))>>>0;};
// the two ghosts: the figure's own light and shade, told in red and in cyan
const LATE=[blend(HUE[1],HUE[2],.42),blend(HUE[1],HUE[2],.68),blend(HUE[1],HUE[2],.88),HUE[2],blend(HUE[2],HUE[3],.45),HUE[3]];
const EARLY=[blend(HUE[1],HUE[4],.42),blend(HUE[1],HUE[4],.66),blend(HUE[1],HUE[4],.85),HUE[4],blend(HUE[4],HUE[5],.5),HUE[5]];
// the stock figure, row by row: how far in it begins, then its colours; these are its own and follow no palette
const COAT={k:'#0e0c14',A:'#e4e6ec',B:'#b6b9c3',C:'#868995',D:'#5c5e6a',F:'#4b4d58',G:'#34353f',J:'#2a2b33',m:'#f53cd1'},SHADE={k:0,J:1,G:1,F:2,D:2,C:3,B:4,m:4,A:5};
const BODY='lkkk kkAABk jkAAABJk jkABBJJk jkBBBJCDk jkBCJDDDk jkkJJJDk hkkkkABBJCkk gkAABCJBCCCkDk gkABBCJCCCmDkDk gkBBCDDJCDDDkDk gkABCDJDDDDDkk fkAABDkDDDDJkk fkABCDkDDJJGkk fkABCkJJJGGGkk ekJJCDkFFFGGGk ekAJJDkJJJGGGk ekJCJJkABBJGGk fkJCCkBBCDJJJk fkCCCJBBCDJJDk fkCCCDJCCDkJDDk gkCDDJBCDkDDDk hkDJJJCDkDDDkk hkJBCJCDkDDDkk hkBDJBCDkCDDkk ikJJBCDkCDDk ikBBBCDkCCDDk ikBBBCDkCCDDk jkBBCDkJDDDk ikBJJJJkCJJJk ikBBCCDkCCDDk ikBBCDDkCDDk ikBBCDkCCDDk ikBCCDkCCDDk ikBCDDkCDDDk hkJBCJkkkDJkkkk hkAJJAAAAkCCCCCk ikkkkkkkkkkkkk'.split(' ').map(r=>({at:2*(r.charCodeAt(0)-97)-24,ink:[...r.slice(1)].map(c=>hex(COAT[c])),tone:[...r.slice(1)].map(c=>SHADE[c])}));
const cell=(r,x)=>{const i=(x-r.at)>>1;return x>=r.at&&i<r.ink.length?i:-1;};

// the bursts: from, to, how hard; and the blows in them: when after the start, about which row, how hard, how far it reaches, how fast it runs
const BURSTS=[[9,16,.8],[33,37,.5],[51,62,1]],BLOWS=[[[0,27,1,34,11],[3,54,.6,20,9]],[[0,56,1,17,8]],[[0,20,.8,34,12],[3.6,45,1,64,15],[7.4,63,.6,26,11]]];
// a strip that is struck: pushed, held, swung back past its place, still
const push=g=>g<0?0:g<1.3?1:exp(-(g-1.3)/1.7)*cos((g-1.3)*.95);

const plan=keep(seed=>{
  const q=dice(seed,227),first=q()<.5?-1:1;
  return BURSTS.map(([from,to,k],b)=>{
    const blows=BLOWS[b].map(([at,y,power,reach,speed],i)=>({at:from+at,y:clamp(2*round((y+q.in(-6,6))/2),16,68),way:(i+b&1?-1:1)*first,power:power*k,reach,speed,long:q.in(26,38)}));
    const give=new Float32Array(TALL);
    for(let y=0,far=0;y<TALL;){const h=2*floor(q.in(1,5.4)),v=q()<.24?0:q()<.74?q.in(.5,1):-q.in(.25,.6),g=abs(v-far)<.2?v*.35:v;for(let j=0;j<h&&y<TALL;j++,y++)give[y]=g*(y<16?.3:1);far=g;}
    const bits=[],junk=[];
    blows.forEach(w=>{
      for(let i=0;i<round(15*w.power);i++){const y=clamp(w.y+q.in(-1,1)*w.reach*.9,1,TALL-3),side=q()<.72?w.way:-w.way;bits.push({at:w.at+abs(y-w.y)/w.speed+q.in(0,1.6),y,side,in_:q.in(0,8),v:q.in(1.2,8.5),drag:q.in(.16,.34),up:q.in(-.1,.8),life:q.in(5,15),fat:q()<.45?2:q()<.5?3:1,ink:[6,2,4,3][floor(q()*4)],ph:floor(q()*4)});}
      for(let i=0;i<round(5*w.power);i++){const y=clamp(w.y+q.in(-1,1)*w.reach*.7,2,TALL-6),side=q()<.7?w.way:-w.way;junk.push({at:w.at+abs(y-w.y)/w.speed+q.in(0,1.2),y:2*floor(y/2),side,out:q.in(-7,8),wide:floor(q.in(5,19)),tall:floor(q.in(2,5)),v:q.in(1,5),life:q.in(2.4,5.6),net:q()<.42,ink:[6,2,4,5,3][floor(q()*5)]});}
    });
    return {from,to,k,blows,give,bits,junk,slip:{at:from-5+floor(q()*2),y:blows[0].y,by:-2*blows[0].way}};
  });
});

export function halves(n,seed=7){
  const t=wrap(floor(n),LOOP),make=()=>({w:W,h:H,color:new Uint32Array(W*H),light:new Uint32Array(W*H)}),back=make(),front=make(),P=plan(seed),warm=new Float32Array(W*H),cold=new Float32Array(W*H);
  const put=(f,x,y,c,k=1)=>{x=floor(x);y=floor(y);const e=min(x,W-1-x,y,H-1-y);if(e<2)return;k=min(1,k)*(e<12?smooth(1,12,e):1);if(k>.03)over(f.color,y*W+x,c,k);};
  const shine=(buf,x,y,r,power,tall=1)=>{
    for(let j=max(1,floor(y-r*tall));j<=min(H-2,ceil(y+r*tall));j++)for(let i=max(1,floor(x-r));i<=min(W-2,ceil(x+r));i++){const q=(i+.5-x)**2+((j+.5-y)/tall)**2;if(q<r*r){const v=power*(1-sqrt(q)/r)**1.7,o=j*W+i;if(v>buf[o])buf[o]=v;}}
  };
  const now=P.find(b=>t>=b.from&&t<=b.to);

  // what the blows have done to every row by now: how far it is pushed, how far its colours are apart, how fresh the front is on it
  const state=time=>{
    const by=new Float32Array(TALL),apart=new Float32Array(TALL),fresh=new Float32Array(TALL).fill(99);
    if(now){const heal=1-smooth(now.to-1.6,now.to+1,time);
      for(const w of now.blows)for(let y=0;y<TALL;y++){
        const d=abs(y-w.y),g=time-w.at-d/w.speed;if(g<0)continue;
        const near=exp(-((d/w.reach)**2));
        by[y]+=13*w.power*w.way*now.give[y]*near*push(g)*heal;
        apart[y]+=8.4*w.power*w.way*(.42+.58*near)*exp(-g/3.6)*heal;
        if(near>.2&&w.power>.7&&g<fresh[y])fresh[y]=g;
      }}
    return {by,apart,fresh};
  };
  const is=state(t),was=state(t-1),slip=P.find(b=>t===b.slip.at||t===b.slip.at+1);
  // the hardest blow also shakes the picture's hold: it jumps up and comes back
  const jolt=now?.k===1?round(6*max(0,push(t-now.blows[1].at-.4))*(1-smooth(4,6,t-now.blows[1].at))):0;
  const bar=wrap(t/LOOP*2*(TALL+24),TALL+24)-12;

  // the figure, once: first its two ghosts, then itself
  for(let y=0;y<TALL;y++){
    const r=BODY[y>>1],Y=TOP+y-jolt,far=round(is.apart[y]),dx=round(is.by[y])+(slip&&abs(y-slip.slip.y)<2?slip.slip.by:0),late=round(was.by[y]*.8)-far,early=round(is.by[y]*1.25)+far,len=r.ink.length*2;
    if(late!==dx||early!==dx){
      for(let i=0;i<len;i++)put(back,CX+r.at+i+late,Y,LATE[r.tone[i>>1]]);
      for(let i=0;i<len;i++)put(back,CX+r.at+i+early,Y,EARLY[r.tone[i>>1]]);
    }
  }
  for(let y=0;y<TALL;y++){
    const r=BODY[y>>1],Y=TOP+y-jolt,g=is.fresh[y],k=now?now.k:0,dx=round(is.by[y])+(slip&&abs(y-slip.slip.y)<2?slip.slip.by:0),in_=clamp(round(is.apart[y]*.3),-2,2),near=abs(y-bar),len=r.ink.length*2;
    // just behind the front every other row is missing for a moment
    if(k===1&&g>.9&&g<1.9&&(y>>1)%2&&y>15)continue;
    for(let i=0;i<len;i++){
      const x=r.at+i,o=i>>1;let c=r.ink[o];
      if(k>.6&&g<.36&&y>15)c=r.tone[o]>2?HUE[5]:HUE[1];
      else{
        if(in_){const a=cell(r,x+in_),b=cell(r,x-in_),p=r.ink[a<0?o:a],q=r.ink[b<0?o:b];c=blend(c,(0xff000000|(q&0xffff00)|(p&255))>>>0,.68);}
        const pull=abs(is.by[y]);if(pull>5)c=blend(c,is.by[y]>0?HUE[4]:HUE[2],.1+.016*pull);
        if(near<2.2)c=blend(c,HUE[5],near<1?.36:.17);
      }
      put(back,CX+x+dx,Y,c);
    }
  }
  if(jolt>0)for(let y=0;y<jolt;y++){const r=BODY[y>>1];for(let i=0;i<r.ink.length*2;i++)if(i+y&1)put(back,CX+r.at+i,FEET-jolt+y,blend(r.ink[i>>1],HUE[1],.5));}

  // rows that move smear out behind them, in runs that get shorter
  if(now)for(let y=0;y<TALL;y+=2){
    const v=is.by[y]-was.by[y],d=is.by[y];if(abs(v)<4)continue;
    const r=BODY[y>>1],s=sign(v),edge=CX+round(d)+(s>0?r.at-1:r.at+r.ink.length*2),L=min(30,abs(v)*1.5+wrap(y*7,11));
    for(let i=0;i<L;i++){const u=i/L;if(u>.35&&wrap(i+y*3,7)>5-u*4)continue;for(let j=0;j<(u<.5?2:1);j++)put(front,edge-s*i,TOP+y+j-jolt,(s>0?LATE:EARLY)[u<.25?5:u<.6?3:1],1-u*.45);}
  }
  for(const b of P){
    // the spike that does it: in from one side, white in the middle, its colours a row apart; then it breaks up
    for(const w of b.blows){
      const g=t-w.at;if(g<-.7||g>=3)continue;
      const u=max(0,g)/3,r=BODY[w.y>>1],hit=CX+(w.way>0?r.at:r.at+r.ink.length*2),L=w.long*(.55+.45*w.power)*(1-u*.35),inn=(22+20*w.power)*(u<.2?1:.55-.3*u),y=TOP+w.y;
      for(let i=-round(L);i<inn;i++){
        const a=i<0?-i/L:i/inn,x=hit+w.way*i-w.way*round(u*9);if(u>.2&&wrap(i*5+w.y,9)>7-u*5)continue;
        put(front,x+w.way,y-1,HUE[4],(1-a)*(1-u*.5));put(front,x-w.way,y+2,HUE[2],(1-a)*(1-u*.5));
        put(front,x,y,u<.5?HUE[6]:HUE[5],1-a*a);if(a<.72&&u<.5)put(front,x,y+1,HUE[6],1-a);
      }
      if(g<1.4){shine(cold,CX,TOP+36,52,.42*w.power*(1-max(0,g)*.55),1.1);shine(cold,hit,y,24,.5*w.power*(1-max(0,g)*.5));}
    }
    // blocks of wrong signal beside the torn strips: they jump, then thin out
    for(const p of b.junk){
      const g=wrap(t-p.at,LOOP);if(g>=p.life)continue;
      const r=BODY[p.y>>1],x=CX+(p.side>0?r.at+r.ink.length*2:r.at)+p.side*(p.out+p.v*floor(g)),u=g/p.life,h=u>.66?1:p.tall,w=round(p.wide*(1-u*.35));
      for(let j=0;j<h;j++)for(let i=0;i<w;i++){const net=p.net||u>.5;if(net&&(i>>1)+j&1){if(!(u>.5))put(front,x+p.side*i,TOP+p.y+j,HUE[0],.9);continue;}put(front,x+p.side*i,TOP+p.y+j,j===h-1&&h>2?blend(HUE[p.ink],HUE[1],.3):HUE[p.ink]);}
    }
    // dead pixels: each at its own speed, slowed down, then blinking where it hangs until it goes out
    for(const p of b.bits){
      const g=wrap(t-p.at,LOOP);if(g>=p.life)continue;
      const u=g/p.life;if(u>.5&&(floor(g)+p.ph)%3===0)continue;
      const r=BODY[clamp(p.y>>1,0,37)],d=p.v*(1-exp(-g*p.drag))/p.drag,v=p.v*exp(-g*p.drag),x=CX+(p.side>0?r.at+r.ink.length*2-p.in_:r.at+p.in_)+p.side*d,y=TOP+p.y-p.up*g,ink=u<.2?HUE[6]:u<.72?HUE[p.ink]:blend(HUE[p.ink],HUE[1],.45),w=max(1,round((u>.75?1:p.fat)+v*.45)),h=u>.75?1:min(2,p.fat);
      for(let j=0;j<h;j++)for(let i=0;i<w;i++)put(front,x-p.side*i,y+j,i>=p.fat?blend(ink,HUE[1],.4):ink);
    }
  }
  if(now){let s=0;for(let y=0;y<TALL;y++)s+=is.apart[y]/TALL;const a=min(1,abs(s)/4);shine(warm,CX-s*5,70,38,.24*a*now.k,1.25);shine(cold,CX+s*5,70,38,.26*a*now.k,1.25);}
  if(bar>-6&&bar<TALL+6)for(let j=-8;j<=8;j++)for(let i=-32;i<=32;i++){const y=round(TOP+bar+j),o=y*W+CX+i,v=.15*(1-abs(j)/9)**1.6*(1-smooth(20,33,abs(i)));if(v>cold[o])cold[o]=v;}

  // red and cold light; where both fall they are kept from adding up to white on a pale ground
  for(let o=0;o<warm.length;o++){
    if(warm[o]<=.01&&cold[o]<=.01)continue;
    const x=o%W,y=o/W|0,e=smooth(0,14,min(x,W-1-x,y,H-1-y)),a=min(1,warm[o])*e,b=min(1,cold[o])*e,add=s=>(HUE[2]>>>s&255)*a*.8+(HUE[4]>>>s&255)*b*.42;
    const R=round(add(0)),G=round(add(8)),B=round(add(16));
    front.light[o]=R|min(G,R>22?16:255)<<8|B<<16;
  }
  return {back,front};
}

export function render(n,seed=7){
  const {back,front}=halves(n,seed),o=back.color;
  for(let i=0;i<o.length;i++){const v=front.color[i];if(v)over(o,i,(v|0xff000000)>>>0,(v>>>24)/255);}
  return {w:W,h:H,color:o,light:front.light};
}
