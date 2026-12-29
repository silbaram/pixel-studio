// A second drawing of melee/dagger-flurry, twice as fine, from its own code: nothing is scaled up from the old frames.
// Kept from the original: six small cuts, one every 0.055 seconds, at their old places and slants, each going the other
// way than the one before; the shape the seed gives them; then one wide flat cut across the front from left to right that
// glints and bursts at its end; violet and white; 29 frames, nothing outside of them.
// New: every cut stays a cut. It has an edge as thin as a dagger's, a point ahead of it and a hair behind, and a dark line
// of its own that parts it from the older ones, which have already sunk into violet when the next one falls. The last cut
// weighs more: a broad body of streaks with two afterimages above it, that dips under its own force and frays slowly.
import {clamp,dice,grain,keep,mix,smooth} from '../remake-1/relief-forge.js';
import {over,ramp} from '../remake-2/quiet-ink.js';

const W=296,H=208,OX=72,OY=172,LAST=29,{sin,cos,floor,ceil,round,min,max,abs,hypot,exp,atan2,sqrt,imul,PI}=Math,TAU=PI*2;
const VIO=ramp('#1b1630 #282049 #372b66 #493788 #5d47a6 #7359c4 #8d72de #a78eee #c4b2f8 #dbcffc #efe9ff #f8f5ff #ffffff'),vio=v=>VIO[clamp(round(v),0,12)];
// the dice of the original, so that a seed keeps the size, the slant and the length of its six cuts
const rolls=seed=>{let s=seed>>>0||1;return (a,b)=>{let t=s=s+0x6d2b79f5>>>0;t=imul(t^t>>>15,t|1);t^=t+imul(t^t>>>7,t|61);return a+(b-a)*((t^t>>>14)>>>0)/4294967296;};};

// a swing: a circle seen at a slant, its inner side raised by `k`. `at` gives a point on it; `on` the radius and the way
// made at a cell; `fine` how many cells one step inward is worth there
const swing=s=>{
  const {x,y,R,sy,k=0,rot,a0,dir}=s,c=cos(rot),n=sin(rot);
  const at=(r,u)=>{const a=a0+dir*u,p=cos(a)*r,q=sin(a)*r*sy-k*(R-r);return [x+p*c-q*n,y+p*n+q*c];};
  const on=(i,j)=>{
    const dx=i-x,dy=j-y,p=dx*c+dy*n,m=dy*c-dx*n+k*R,A=sy*sy-k*k,B=m*k,r=(-B+sqrt(B*B+A*(p*p*sy*sy+m*m)))/A;
    return [r,((dir*(atan2((m-k*r)/sy,p)-a0)+.5)%TAU+TAU)%TAU-.5];
  };
  const fine=u=>{const a=a0+dir*u;return (sy+k*sin(a))/hypot(sin(a),cos(a)*sy);};
  const box=[1e9,1e9,-1e9,-1e9];
  for(let i=0;i<=24;i++)for(const r of [R+2,R-s.wide-2]){const [X,Y]=at(r,s.span*i/24);box[0]=min(box[0],X);box[1]=min(box[1],Y);box[2]=max(box[2],X);box[3]=max(box[3],Y);}
  return {...s,at,on,fine,box:[max(2,floor(box[0])-2),max(2,floor(box[1])-2),min(W-3,ceil(box[2])+2),min(H-3,ceil(box[3])+2)]};
};
const EVERY=1.65,PLACES=[[21,-27,-.5,1],[33,-16,.9,-1],[26,-38,2.4,1],[37,-30,-1.8,-1],[19,-17,.2,1],[30,-24,1.4,-1]],BIG=6*EVERY+1.2;
const swell=(v,top,tip)=>v<=0||v>=1?0:v<top?smooth(-.1,top,v)**1.4*min(1,v/.06):((1-v)/(1-top))**tip;

const broad=v=>v<=0||v>=1?0:v**1.05*(1-v)**.62*2.02;

const plan=keep(seed=>{
  const g=rolls(seed),q=dice(seed,8);
  const small=PLACES.map(([x,y,rot,dir],i)=>{const R=2*g(12,15),sy=g(.55,.75),a0=g(-2.8,-2.2),span=g(2.3,2.8);return swing({x:OX+x*2,y:OY+y*2,R:R+1,sy,rot,a0,dir,span:span*1.04,wide:2*g(5.2,6.4),t0:i*EVERY-.35,i});});
  const last={x:OX+48,y:OY-52,R:61,sy:.36,k:.24,rot:.12,a0:3.02,dir:-1};
  const big=swing({...last,span:2.8,wide:50,t0:BIG-.35,i:6}),echo=[swing({...last,y:last.y-5,R:50,a0:2.86,rot:.07,span:2.42,wide:16,t0:BIG+.9,i:7}),swing({...last,x:last.x+3,y:last.y-13,R:45,a0:2.72,rot:.16,span:2.05,wide:6,t0:BIG+1.8,i:8})];
  const end=s=>{const [x,y]=s.at(s.R-s.wide*.12,s.span),[x2,y2]=s.at(s.R-s.wide*.12,s.span-.05);return {x,y,way:atan2(y-y2,x-x2)};};
  const chip=(s,from,n)=>Array.from({length:n},()=>{const u=s.span*q.in(from,.98),[x,y]=s.at(s.R+1,u),[x2,y2]=s.at(s.R+1,u+.04),out=s.dir>0?-1:1;return {x,y,a:atan2(y2-y,x2-x)+out*q.in(.1,.75),far:q.in(12,s===big?48:28),hold:q.in(.2,.36),t0:s.t0+1.1+q.in(0,s===big?2.4:.8),life:s===big?q.in(6,13):q.in(3.5,7),long:q.in(4,s===big?13:9),beat:q.in(.5,1),at:q()*6.28};});
  return {u:q()*256,small,big,echo,end:end(big),
    chips:[...small.flatMap(s=>chip(s,.45,3)),...chip(big,.3,11)],
    sparks:Array.from({length:13},()=>({a:q.in(-.3,1.15),far:q.in(34,88),hold:q.in(.26,.4),t0:BIG+1.3+q.in(0,.8),life:q.in(4.5,10),long:q.in(8,20),fat:q()<.5})),
    glints:Array.from({length:3},(_,i)=>({x:big.x+[-34,30,-2][i]+q.in(-7,7),y:big.y+[4,-12,20][i]+q.in(-4,4),t0:BIG+5+i*2+q.in(0,1.2),life:q.in(3.2,5),size:q.in(5.5,8)-i*.6}))};
});

export function render(n,seed=12){
  const f={w:W,h:H,color:new Uint32Array(W*H),light:new Uint32Array(W*H)},t=floor(n);
  if(t<0||t>=LAST)return f;
  const P=plan(seed),glow=new Float32Array(W*H),lit=[W,H,0,0],mine=new Uint8Array(W*H);
  const put=(x,y,c,a=1)=>{x=floor(x);y=floor(y);if(x>1&&y>1&&x<W-2&&y<H-2&&a>.02)over(f.color,y*W+x,c,min(1,a));};
  const shine=(x,y,reach,power)=>{
    const x0=max(1,floor(x-reach)),x1=min(W-2,ceil(x+reach)),y0=max(1,floor(y-reach)),y1=min(H-2,ceil(y+reach));
    lit[0]=min(lit[0],x0);lit[1]=min(lit[1],y0);lit[2]=max(lit[2],x1);lit[3]=max(lit[3],y1);
    for(let j=y0;j<=y1;j++)for(let i=x0;i<=x1;i++){const d=(i+.5-x)**2+(j+.5-y)**2;if(d<reach*reach){const k=1-sqrt(d)/reach,v=k*k*power,o=j*W+i;if(v>glow[o])glow[o]=v;}}
  };
  // what has just been drawn gets a dark line of its own, over whatever lies below it
  let cells=[],id=0;
  const start=()=>{cells=[];id++;},cell=(x,y,v)=>{x=floor(x);y=floor(y);if(x<2||y<2||x>W-3||y>H-3)return;const o=y*W+x;f.color[o]=vio(v);if(mine[o]!==id){mine[o]=id;cells.push(o);}};
  const finish=(c,a)=>{for(const o of cells)for(const p of [o-1,o+1,o-W,o+W])if(mine[p]!==id&&p%W>1&&p%W<W-2&&p>=2*W&&p<(H-2)*W){mine[p]=id;over(f.color,p,c,a);}};
  const ahead=(s,head,L,fat,v,dip=0)=>{for(let i=-5;i<=L;i+=.6){const k=max(0,i)/L,h=fat*(1-k)**1.4;for(let d=0;d<=h;d+=.6){const [x,y]=s.at(s.R-.6-d/max(.3,s.fine(head)),head+i/s.R);cell(x,y+dip,v-4.6*k-d*.5);}}};
  const needle=(x,y,a,L,fat,v,fall)=>{const c=cos(a),e=sin(a),steep=abs(e)>abs(c);for(let i=0;i<=L;i+=.7){const k=i/L,h=round(fat*(1-k)**1.5);for(let z=-h;z<=h;z++)cell(x+c*i+(steep?z:0),y+e*i+(steep?0:z),v-fall*k-(z?1.2:0));}};

  // one cut. `pace`: how long it takes to run through, when the edge lets go and when all is gone, how thin the edge is
  const stroke=(s,{run,go,end,razor,top,tip,bright,cool,open},dip=0)=>{
    const age=t-s.t0;if(age<=.15||age>=end)return 0;
    const head=s.span*(1-(1-min(1,age/run))**3),edge=s.span*smooth(go,end*.86,age),gone=smooth(go*1.1,end,age),big=s.i===6,short=big?min(1,head/2.4)**1.3:min(1,head/1.9),[x0,y0,x1,y1]=s.box;
    for(let j=y0;j<=y1;j++)for(let i=x0;i<=x1;i++){
      const [r,u]=s.on(i+.5,j+.5-dip);if(r>s.R+1.5||r<s.R-s.wide-1||u<0||u>head)continue;
      const depth=(s.R-r)*s.fine(u);
      if(razor&&u>edge){
        const v=(u-edge)/(head-edge),b=razor*swell(v,.76,.7)*(1-.1*max(0,age-2));
        if(depth>=-.5&&depth<max(.8,b)){cell(i,j,12.6-cool*max(0,age-run-.6)*.8-(depth>b*.66?1.6:0)-(v<.35?(1-v/.35)*3.6:0));continue;}
      }
      const w=max(razor?1:1.5/max(.35,s.fine(u)),s.wide*short*(big?broad(u/head):swell(u/head,top,tip))),d=(s.R-r)/w;if(d<0||d>1)continue;
      const thread=grain(d*(big?90:42)+P.u+s.i*37,u*(big?17:11)+s.i*50),tail=s.span*(gone*1.3-.45*(thread-.25)*smooth(0,.3,gone));if(u<=tail||big&&d>.5+.75*thread)continue;
      const torn=thread<open*smooth(big?.3:0,1,d)*smooth(-.4,3.5,age)+.42*gone;
      if(torn&&!(big&&d<.8-gone&&thread>.42*gone))continue;
      cell(i,j,torn?3.4-2*d:bright-(big?6.4:5.6)*d**.8+(thread-.5)*(big?4.6:3.4)-cool*max(0,age-run)-(razor&&depth<razor*swell(u/head,.76,.7)+1.4&&age<4?2:0));
    }
    return head;
  };
  const QUICK={run:1.25,go:1.7,end:6.6,razor:2.7,top:.7,tip:.62,bright:9.6,cool:1.05,open:.5};
  for(const s of P.small){
    const age=t-s.t0;if(age<=.15||age>=6.6)continue;
    start();const head=stroke(s,QUICK);
    // a point ahead of the cut, longest while it is on its way
    const g=age<.9?.8:age<1.9?1:age<2.9?.5:0;
    if(g)ahead(s,head,15*g,2*g,12.6);
    finish(VIO[0],age<4?.92:.6);
  }

  // the last cut: it dips under its own force and swings back
  const age=t-BIG+.35,dip=age>0?3.4*exp(-age/2.6)*sin(min(PI,age*.95)):0;
  P.echo.forEach((s,i)=>{start();stroke(s,{run:2,go:[4.6,6][i],end:[11.5,12.5][i],razor:0,top:.6,tip:.9,bright:[6.2,7][i],cool:.3,open:.42},dip);});
  if(age>.15&&age<13){
    start();const head=stroke(P.big,{run:1.9,go:3.2,end:13,razor:4.6,top:.66,tip:.5,bright:10.8,cool:.42,open:.4},dip);
    const g=[.5,.85,1,.66,.4,.22][floor(age)]??0;
    if(g){
      const [x,y]=P.big.at(P.big.R-3,head),[x2,y2]=P.big.at(P.big.R-3,head-.05),a=atan2(y-y2,x-x2);
      if(age<1.6)ahead(P.big,head,26,3,12.8,dip);
      for(const [o,L,fat] of age<1.6?[]:[[0,44,2.4],[PI,26,2.4],[PI/2,17,1.6],[-PI/2,20,1.6]])needle(x,y+dip,a+o,L*g,fat*g+.3,13-(age>4?1.6:0),5);
    }
    finish(VIO[0],age<8?.92:.6);
  }

  // slivers off the edges, each on a straight way of its own, that shorten and turn out of sight
  for(const s of P.chips){
    const age=t-s.t0;if(age<0||age>=s.life)continue;
    const k=age/s.life,d=2+s.far*(1-exp(-s.hold*age)),c=cos(s.a),e=sin(s.a),face=abs(cos(s.at+age*s.beat)),L=s.long*(1-k)**.7*(.4+.6*face);
    if(face>.24)for(let i=0;i<=L;i++)put(s.x+c*(d-i),min(OY-3,s.y+e*(d-i)),vio(mix(11.6,5.4,k)*(.62+.38*face)-i/L*3.4));
  }
  // needles flung on from the end of the last cut
  for(const s of P.sparks){
    const age=t+.5-s.t0;if(age<=0||age>=s.life)continue;
    const {x:X,y:Y,way}=P.end,k=age/s.life,d=s.far*(1-exp(-s.hold*age)),d0=s.far*(1-exp(-s.hold*max(0,age-.9))),c=cos(way+s.a),e=sin(way+s.a),L=max(1.5,min(d,s.long*(1-k)**.8+(d-d0)*.4)),steep=abs(e)>abs(c);
    for(let i=0;i<=L;i++){const m=i/L,x=X+c*(d-i+5),y=min(OY-3,Y+e*(d-i+5)-k*2);put(x,y,vio(12.6-5.4*k-5*m));if(s.fat&&k<.5&&m>.1&&m<.6)put(x+(steep?1:0),y+(steep?0:1),vio(8.8-4*k-3*m));}
  }
  for(const g of P.glints){
    const k=(t-g.t0)/g.life;if(k<0||k>=1)continue;const L=g.size*sin(PI*min(1,k*1.15+.12));
    for(const [a,b,m] of [[.35,-.94,1],[-.35,.94,.8],[.94,.35,.55],[-.94,-.35,.5]])for(let i=0;i<=L*m;i++)put(g.x+a*i,g.y+b*i,vio(12.4-6.4*i/L/m-2.5*k));
  }

  // the light: violet, in spots along what is moving
  for(const s of P.small){const age=t-s.t0;if(age>.15&&age<5){const head=s.span*(1-(1-min(1,age/1.25))**3),p=.62*exp(-max(0,age-1)/1.5);for(let u=head;u>=s.span*.3;u-=.55)shine(...s.at(s.R-4,u),21,p*(.45+.55*u/s.span));}}
  if(age>.15&&age<11){
    const s=P.big,head=s.span*(1-(1-min(1,age/1.9))**3),p=exp(-max(0,age-2)/3);
    for(let u=head;u>=.3;u-=.3){const [x,y]=s.at(s.R-6,u);shine(x,y+dip,28,p*.62*(.3+.7*u/s.span));}
    const [x,y]=s.at(s.R-4,head);shine(x,y+dip,age<1.4?44:64,p);
  }
  for(let j=lit[1];j<=lit[3];j++)for(let i=lit[0];i<=lit[2];i++){
    const o=j*W+i,v=glow[o]&&min(1,glow[o])*smooth(0,12,min(i,W-1-i,j,H-1-j));if(v>.012)f.light[o]=round(38*v)|round(10*v)<<8|round(84*v)<<16;
  }
  return f;
}
