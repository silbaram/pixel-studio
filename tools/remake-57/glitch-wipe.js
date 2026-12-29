// A second drawing of transitions/glitch-wipe, twice as fine, from its own code: nothing is scaled up from the old frames.
// Kept from the original: torn bands of black stutter across the screen, freeze and jerk back, their edges split into magenta
// and cyan, slivers of data fly off; then they tear on through; the bands, the beats, the colours; fifty-four frames, once.
// New: the bands move the way a bad signal does. A band hangs, and while it hangs the blocks of its next piece come in one by
// one; then all of it is taken in one jump, too far, and it falls back a little. The jump leaves a smear between the old place
// and the new one, and the farther it was the farther the colours come apart; they close up again while it waits. The edges
// are steps of whole blocks. Leaving, the same thing eats the black.
// Hidden from frame 24 to frame 33. Outside the fifty-four frames there is nothing at all.
import {clamp,dice,grain,keep,mix} from '../remake-1/relief-forge.js';
import {over,ramp} from '../remake-2/quiet-ink.js';

const W=640,H=360,LAST=54,{floor,round,min,max,abs,exp}=Math;
const DATA=ramp('#041418 #08303a #0c5260 #108088 #18b4b0 #4ce8d8 #b4fff0 #ffffff'),SPLIT=ramp('#4a0c26 #ff2d6f #ff9abb'),COVER=ramp('#0b0a10');
const LAMPS=[[4,(DATA[5]>>>8&255)*.36,(DATA[5]>>>16&255)*.34],[(SPLIT[1]&255)*.42,(SPLIT[1]>>>8&255)*.2,(SPLIT[1]>>>16&255)*.2]];
const BLOCK=16,ROW=8,ALL=W+4*BLOCK;
const roll=(a,b,c)=>{let h=Math.imul(a+101,374761393)^Math.imul(b+57,668265263)^Math.imul(c+13,1274126177);h=Math.imul(h^h>>>13,1274126177);h=Math.imul(h^h>>>15,2246822519);return ((h^h>>>14)>>>0)/4294967296;};

const plan=keep(seed=>{
  const q=dice(seed,397),u=q()*256,bands=[];
  // the stops of a band: when it jumps, and where to
  const stops=(from,to)=>{
    const jumps=[],n=3+floor(q()*3);let p=0;const cut=Array.from({length:n},()=>q.in(.35,1.5)),sum=cut.reduce((a,b)=>a+b);
    cut.forEach((c,i)=>{p+=c/sum;jumps.push({at:round(mix(from,to,(i+q.in(0,.4))/(n-.75))),to:i===n-1?ALL:round(p*W/BLOCK)*BLOCK});});
    for(let i=1;i<n;i++)jumps[i].at=max(jumps[i].at,jumps[i-1].at+2);
    return jumps;
  };
  for(let y=0,i=0;y<H;i++){
    const r=q(),tall=min(H-y,ROW*(r<.4?1+floor(q()*2):r<.85?3+floor(q()*2):5+floor(q()*4)));
    const a=clamp(.5+1.5*(grain(y*.45+u,9)-.5)*.7+q.in(-.14,.14)),b=clamp(.5+1.5*(grain(y*.45+u,99)-.5)*.7+q.in(-.14,.14));
    const fit=(l,last)=>{const late=l.at(-1).at-last;if(late>0)for(const s of l)s.at-=late;return l;};
    bands.push({i,y,tall,way:q()<.8?1:-1,in:fit(stops(1+a*10,13.4+a*11),23),out:fit(stops(37+b*4,43+b*7),50)});y+=tall;
  }
  return {bands};
});

export function render(n,seed=1){
  const t=floor(n),out={w:W,h:H,color:new Uint32Array(W*H),light:new Uint32Array(W*H)},ink=out.color;
  if(!(t>=0&&t<LAST))return out;
  const P=plan(seed),black=COVER[0],glow=[new Float32Array(W*H),new Float32Array(W*H)],INKS=[DATA[7],DATA[6],DATA[5],SPLIT[1]];
  const put=(x,y,c,k=1)=>{x=floor(x);y=floor(y);if(x>=0&&y>=0&&x<W&&y<H&&k>.03)over(ink,y*W+x,c,min(1,k));};
  const halo=(x,y,r,which,k)=>{for(let d=-r;d<=r;d++){const X=floor(x)+d;if(X<0||X>=W||y<0||y>=H)continue;const v=k*(1-abs(d)/(r+1))**1.6,o=y*W+X;if(v>glow[which][o])glow[which][o]=v;}};
  const leaving=t>=29;
  if(t>=24&&t<34)ink.fill(black);
  for(const b of P.bands){
    const L=leaving?b.out:b.in;let k=-1;while(k+1<L.length&&L[k+1].at<=t)k++;
    const done=k===L.length-1,first=L[0].at,from=k<=0?-2*BLOCK:L[k-1].to,to=k<0?-2*BLOCK:L[k].to,g=k<0?9:t-L[k].at,next=done?null:L[k+1],wait=k<0?t-(first-3):g,span=next?next.at-(k<0?first-3:L[k].at):1;
    const jump=to-from,place=to+(k<0||done?0:g<1?BLOCK:g<2?-BLOCK/2:0),apart=4+(k<0?0:min(34,jump*.2)*exp(-g*.75));
    // `s` runs the way the band runs
    const at=s=>b.way>0?s:W-1-s,cell=(s,y,c,a=1)=>put(at(s),y,c,a);
    for(let r=0;r<b.tall;r+=ROW){
      const step=v=>k<0||done&&g>1?0:(floor(roll(b.i,r,v*7+seed)*4)-1.5<0?0:floor(roll(b.i,r,v*7+3+seed)*3)-1)*BLOCK,e=place+step(k+(leaving?50:0)),old=from+step(k-1+(leaving?50:0));
      for(let y=b.y+r;y<min(H,b.y+r+ROW);y++){
        const a=clamp(leaving?e:0,0,W),z=clamp(leaving?W:e,0,W);
        if(z>a){const l=b.way>0?a:W-z;ink.fill(black,y*W+l,y*W+l+z-a);}
        // the smear of the jump: stretched rows of colour, longest at once, gone two frames later
        if(g<3&&jump>0){
          const line=y>>1,h=roll(line,b.i,k*11+seed),c=h<.16?DATA[7]:h<.32?DATA[5]:h<.46?SPLIT[1]:h<.58?DATA[3]:h<.66?SPLIT[0]:0,reach=(e-old)*[1,.55,.2][g]*(.35+.65*roll(line,k,5));
          if(c)for(let s=max(0,e-reach);s<min(W,e);s++)if(!(floor(s/6)%5===g))cell(s,y,c);
          if(leaving&&!c&&g<2&&line&1)for(let s=max(0,e-reach*.8);s<min(W,e);s++)cell(s,y,black);
        }
        if(k<0&&wait<0||e<=0||e>=W+20||done&&g>2)continue;
        // the torn edge: white, magenta on the open side, cyan in the black
        const o=leaving?-1:1;for(let d=0;d<3;d++){cell(e-(leaving?0:1)+d*-o,y,DATA[d<2?7:6]);}
        for(let d=0;d<4;d++){cell(e+o*(apart+d),y,SPLIT[d<3?1:2],.92);cell(e-o*(apart+3+d),y,DATA[d<2?5:4]);}
        halo(at(e),y,9,0,.5);halo(at(e+o*(apart+2)),y,13,1,.75);halo(at(e-o*(apart+5)),y,13,0,.7);
      }
      // the blocks of the next piece, one by one, while the band hangs
      if(next&&wait>=0)for(let s=max(0,floor(to/BLOCK)*BLOCK);s<min(W,next.to+BLOCK);s+=BLOCK){
        const d=(s-to)/max(BLOCK,next.to-to),h=roll(s,b.y+r,k+seed*3)*.8+d*.35,ripe=(wait+1)/(span+.6);if(h>ripe||h>.96)continue;
        const young=h>ripe-.8/(span+.6),c=roll(s,r,b.i)<.3?SPLIT[1]:DATA[5];
        for(let y=0;y<ROW&&b.y+r+y<H;y++)for(let x=0;x<BLOCK;x++){
          const X=at(s+x),Y=b.y+r+y,rim=x===0||y===0||x===BLOCK-1||y===ROW-1;if(X<0||X>=W)continue;
          if(leaving)ink[Y*W+X]=rim&&young?c:young&&(x+y&3)===0?DATA[3]:0;else ink[Y*W+X]=rim?(young?c:DATA[1]):young&&(x+y&3)===0?DATA[2]:black;
          if(rim&&young){const w=c===DATA[5]?0:1;glow[w][Y*W+X]=max(glow[w][Y*W+X],.45);}
        }
      }
    }
    // slivers of data shot off by the jump
    if(k>=0&&g<4&&t<52)for(let i=0;i<5;i++){
      const y=b.y+floor(roll(b.i,i,k*5+seed)*b.tall),v=roll(b.i,i,k*5+1)*38+22,len=(10+roll(b.i,i,k*5+2)**2*110)*(1-g*.2),back=roll(b.i,i,k*5+3)<.35?-1:1,s=place+back*(12+v*(g+.5)),c=INKS[floor(roll(b.i,i,k*5+4)*4)];
      for(let x=0;x<len;x++){cell(s+back*x,y,c);if(i&1)cell(s+back*x,y+1,c);if(x%3===0)halo(at(s+back*x),y,3,c===SPLIT[1]?1:0,.5);}
    }
  }
  // black: the signal still spits now and then, and holds for two frames
  if(t>=23&&t<34)for(let i=0;i<7;i++){
    const f=floor(t/2),y=floor(roll(i,f,seed+90)*H/2)*2,x=roll(i,f,seed+91)*W,len=8+roll(i,f,seed+92)**2*90;if(roll(i,f,seed+93)>.55)continue;
    for(let s=0;s<len;s++)if(floor(s/BLOCK)%3!==1){put(x+s,y,i%3?DATA[3]:SPLIT[1]);put(x+s,y+1,i%3?DATA[2]:SPLIT[0]);}
  }
  for(let o=0;o<W*H;o++){const a=min(1,glow[0][o]),b=min(1,glow[1][o]);if(a+b>.01)out.light[o]=min(255,round(LAMPS[0][0]*a+LAMPS[1][0]*b))|min(255,round(LAMPS[0][1]*a+LAMPS[1][1]*b))<<8|min(255,round(LAMPS[0][2]*a+LAMPS[1][2]*b))<<16;}
  return out;
}
