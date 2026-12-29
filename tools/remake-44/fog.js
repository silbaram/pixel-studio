// A second drawing of weather/fog, twice as fine, from its own code: nothing is scaled up from the old frames.
// Kept from the original: banks of moonlit violet fog at three depths, low over the ground, sliding past each other, with lit
// crests and wisps in front; the violets, the slow pace; three hundred and sixty frames that join.
// New: the fog is water mist that has weight. It gathers into knots: mist lying in loose tatters is wound up into a roll that
// leans over the way it creeps, thickens and sinks, then unwinds and is let go. The far ones creep one way, the near ones the
// other. Between them only a thin sheet is dragged along the floor. It is thick at the floor alone and thin above it, open
// between the knots, and never one grey slab, so what stands in it can be seen.
import {clamp,dice,grain,keep,mix,smooth} from '../remake-1/relief-forge.js';
import {over,ramp} from '../remake-2/quiet-ink.js';

const W=640,H=360,LOOP=360,{sin,cos,floor,ceil,round,min,max,sqrt,PI}=Math,TAU=PI*2;
const wrap=(v,m)=>((v%m)+m)%m;
const INK=ramp('#363250 #423d60 #4f4a6c #5e597c #6d688b #7f7a9c #918cab #a7a2c0 #bdb8d4 #d4cfe6 #ece8f6');

// ---- far to near: how many knots, cells a frame, the floor they lie on, how high and wide they heap, how dense, their inks
const BANKS=[
  {n:7,v:[.2,.34],foot:[318,328],high:[66,96],wide:[150,230],dense:.42,low:2.8,top:7,sheet:[300,338]},
  {n:7,v:[-.6,-.42],foot:[334,344],high:[54,80],wide:[160,240],dense:.5,low:3.2,top:8.6,sheet:[318,356]},
  {n:6,v:[-1.2,-.92],foot:[354,366],high:[42,62],wide:[180,270],dense:.52,low:3.6,top:9.8,sheet:[336,392]},
];
const plan=keep(seed=>BANKS.map((B,j)=>{
  const o=dice(seed*23,j),t0=o(),x0=o();
  return Array.from({length:B.n},(_,i)=>{
    const q=dice(seed*23+j,10+i),v=q.in(...B.v),life=q.in(290,350);
    // evenly spread over the time and over the way, with room outside the view on the side they come from
    return {born:floor(wrap((t0+i/B.n+q.in(-.03,.03))*LOOP,LOOP)),life,v,wide:q.in(...B.wide)/2,high:q.in(...B.high),dir:v<0?-1:1,x:-40+((x0+i*.618)%1)*(W+80)-v*life*.5,y:q.in(...B.foot),
      wind:q.in(2.6,3.8),lean:q.in(.25,.5),a:q()*256,b:q()*256};
  });
}));

// ---- the mist of one bank is gathered in cells of two by two. The tray is wider than the view by all that a cell may look aside
const PULL=[26,9],TEAR=[5,4],SIDE=[3,7],PAD=ceil(((PULL[0]+TEAR[0])/2+SIDE[0])/2)+2,TOP=212,GW=W/2+PAD*2,GH=ceil((H-TOP+(PULL[1]+TEAR[1])/2)/2)+2,mist=new Float32Array(GW*GH);
const COS=new Float32Array(65),SIN=new Float32Array(65);

export function render(n,seed=5){
  const f={w:W,h:H,color:new Uint32Array(W*H),light:new Uint32Array(W*H)},t=wrap(floor(n),LOOP),P=plan(seed),turn=TAU*t/LOOP;
  BANKS.forEach((B,j)=>{
    const go=P[j].reduce((s,g)=>s+g.v,0)/B.n,ride=256*round(go*LOOP*.62/256)*t/LOOP,rx=26*cos(turn+j*2),ry=26*sin(turn+j*2);
    // ---- the thin sheet on the floor, dragged along in streaks, with holes in it. By the end of the loop it has gone over into
    // what lies a whole loop behind it, so that it joins
    const [s0,s1]=B.sheet,sm=(s0+s1)/2,old=cos(turn/4),next=sin(turn/4),streak=(x,y,k)=>grain((x-go*k)*.31+j*90,y*.9+ry)*1.3+grain((x-go*k)*.62,y*2.3+rx)*.5-.9;
    for(let k=0;k<GH;k++){
      const y=TOP+k*2,e=1-((y-sm)/(s1-sm))**2,o=k*GW;if(e<=0){mist.fill(0,o,o+GW);continue;}
      for(let i=0;i<GW;i++){const x=(i-PAD)*2;mist[o+i]=e*max(0,streak(x,y,t)*old+streak(x,y,t-LOOP)*next+.22)*.9;}
    }
    for(const g of P[j]){
      const age=wrap(t-g.born,LOOP);if(age>=g.life)continue;
      const c=age/g.life,X=g.x+g.v*age,near=smooth(0,.5,c)*smooth(1,.5,c),all=smooth(0,90,age)*smooth(g.life,g.life-100,age);
      // drawn together and heaped up until the middle of its life, then it sinks and spreads
      const rx2=g.wide*mix(1.3,.88,near),ry2=g.high*mix(.42,.62,near),cy=g.y-ry2*.72,wind=g.dir*g.wind*(c*1.5-.1);
      if(X<-rx2*1.5-PAD*2||X>W+rx2*1.5+PAD*2)continue;
      for(let e=0;e<65;e++){const r=e/64,w=wind*(1-r)*(1-r)*2.2+g.dir*c*1.1;COS[e]=cos(w);SIN[e]=sin(w);}
      const k0=max(0,floor((cy-ry2-TOP)/2)),k1=min(GH-1,ceil((cy+ry2-TOP)/2)),tear=mix(1.25,.55,near);
      for(let k=k0;k<=k1;k++){
        // under its middle it is pressed flat on the floor; above it leans over the way it goes
        const y=TOP+k*2,v0=(y-cy)/ry2,v=v0>0?v0*1.15:v0,mid=X+g.dir*g.lean*rx2*(v<0?v*v*.7:-.35*v),half=rx2*sqrt(max(0,1-v*v))*(v>0?1+.35*v:1),o=k*GW+PAD;
        for(let i=max(-PAD,ceil((mid-half)/2)),i1=min(GW-PAD-1,floor((mid+half)/2));i<=i1;i++){
          const u=(i*2-mid)/rx2,r2=u*u+v*v;if(r2>=1)continue;
          const e=64*sqrt(r2)|0,p=u*COS[e]-v*SIN[e],w=u*SIN[e]+v*COS[e],s=grain(p*26+g.a,w*58+g.b)*.72+grain(p*60+g.b,w*120+g.a)*.28;
          const m=(1-r2)*1.5-tear*(1-s)*1.25+.08;if(m>0)mist[o+i]+=m*all*mix(.75,1,near);
        }
      }
    }
    // ---- drawn cell by cell: looked up a little aside, so that its edges fray
    const at=(x,y)=>{const u=x/2+PAD,v=(y-TOP)/2,i=floor(u),k=floor(v);if(k<0||k>=GH-1)return 0;const a=u-i,b=v-k,o=k*GW+i;return (mist[o]*(1-a)+mist[o+1]*a)*(1-b)+(mist[o+GW]*(1-a)+mist[o+GW+1]*a)*b;};
    for(let y=TOP;y<H;y++){
      const low=smooth(262,342,y);
      for(let x=0;x<W;x++){
        const o0=((y-TOP)>>1)*GW+(x>>1)+PAD;if(mist[o0]+mist[o0-6]+mist[o0+6]+mist[max(0,o0-GW*3)]+mist[min(mist.length-1,o0+GW*3)]<=.03)continue;
        const g1=grain(x*.62-ride+rx,y*.8+ry+j*70)-.5,g2=grain((x*.62-ride)*3-ry,y*2.4+rx+j*40)-.5,X=x+g1*PULL[0]+g2*TEAR[0],Y=y+g1*PULL[1]+g2*TEAR[1],m=at(X,Y);if(m<.03)continue;
        // lit softly where it is thicker than what is over it; the rest is only more or less of it
        const d=1-1/(1+m*m*1.2+m*.7),crest=clamp((m-at(X+SIDE[0],Y-SIDE[1]))*1.1),q=B.low+(B.top-B.low)*(.1+.6*d+.4*crest)+.4*g2,a=B.dense*d*mix(.62,1.2,low)*(1+.35*crest),n=min(.58,floor(a*26+.5+.4*g2)/26);
        if(n<=.02)continue;over(f.color,y*W+x,INK[clamp(round(q),0,10)],n);
        if(crest>.1){const k=crest*d*(.6+.3*j),l=f.light[y*W+x];f.light[y*W+x]=max(l&255,round(11*k))|max(l>>8&255,round(9*k))<<8|max(l>>16,round(20*k))<<16;}
      }
    }
  });
  return f;
}
