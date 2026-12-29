// A second drawing of fire/spirit-flame, twice as fine, from its own code: nothing is scaled up from the old frames.
// Kept are its cold mint colours, its tall thin shape, the dark hollow heart, the wave that climbs it twice in a loop
// and the slow bob. New is what it is made of: one body of rising grain, whose rim is bright only where it is stretched
// thin and whose top is torn into shreds, a wick that wavers in the hollow, and thin see-through tongues that lick up
// its sides, fork, let go and are eaten away. Light sparks are carried off, heavy ones climb a little and sink back.
// 90 frames; every clock in here turns a whole number of times in them.
import {clamp,dice,glow,grain,keep,mix,smooth} from '../remake-1/relief-forge.js';
import {dot,ramp} from '../remake-2/quiet-ink.js';

const W=160,H=248,OX=80,OY=188,T=90,TAU=Math.PI*2,{sin,floor,ceil,min,max,abs,sqrt,exp}=Math,WIDE=15.5,TALL=88,STEP=256/T;
const C=ramp('#040a16 #08203a #0b3a52 #0f5e6e #16908e #2cc4b4 #7ef0dc #c8fff2 #ffffff'),MID=ramp('#0a2a44 #0d4a60 #13777e #21aaa0 #55dac8 #a4f8e6'),TEAL=[44,196,180],PALE=[126,240,220];

const plan=keep(seed=>{
  const roll=dice(seed,310),a=()=>roll()*TAU;
  const sway=[a(),a(),a(),a()],off=[roll()*256,roll()*256,roll()*256,roll()*256];
  // Tongues: where on the side they start, how they lean out, and how the second half of a forked one parts from it.
  const tongues=Array.from({length:11},(_,i)=>({at:(i+roll.in(-.3,.3))*T/11,side:i%2?1:-1,low:roll.in(2,34),life:roll.in(30,46),long:roll.in(28,50),out:roll.in(3,9),curl:roll.in(2.2,4.8),p:a(),w:roll.in(2,3.3),fork:roll()<.6?roll.in(5,10):0,front:roll()<.45,u:roll()*256}));
  const wisps=Array.from({length:9},(_,i)=>({at:(i+roll())*T/9,x:roll.in(-9,9),y:roll.in(.72,1.1),life:roll.in(34,54),r:roll.in(4,7),v:roll.in(.55,1),p:a(),u:roll()*256,w:roll()*256}));
  const sparks=Array.from({length:24},(_,i)=>{const heavy=i%4===0;return {at:roll()*T,heavy,x:roll.in(-13,13),y:roll.in(8,heavy?34:70),vx:roll.in(-.35,.35)*(heavy?1.7:1),vy:heavy?roll.in(1,1.6):roll.in(.75,1.5),life:heavy?roll.in(34,50):roll.in(26,54),p:a(),wide:roll.in(2,5)};});
  return {sway,off,tongues,wisps,sparks};
});

export function render(n,seed=7){
  n=((floor(n)%T)+T)%T;
  const out={w:W,h:H,color:new Uint32Array(W*H),light:new Uint32Array(W*H)},S=plan(seed),ph=n/T*TAU,[a0,a1,a2,a3]=S.sway,[o0,o1,o2,o3]=S.off,up=n*STEP;
  const base=OY+3*sin(ph),tall=TALL*(.94+.035*sin(ph*2+a0)+.03*sin(ph*3+a1)),lean=7*sin(ph+a2)*.7+3*sin(ph*2+a3);
  // The line the flame hangs on: a wave that climbs, growing with the height.
  const mid=(r,k=0)=>{const v=clamp(r/tall,0,1.5),q=v*v/(1+.35*v*v);return (sin(r*.12-ph*2+k)*4.6+sin(r*.055-ph+k*.5)*6.6+lean)*q;};
  const girth=r=>WIDE*(r<11?clamp(1-((11-r)/15)**2)**.85:clamp(1-(r-11)/(tall*1.2-11))**1.18);

  // 1. Breath: hardly there, drawn long by the way it goes, and gone before the edge.
  for(const p of S.wisps){
    const age=((n-p.at)%T+T)%T,k=age/p.life;
    if(k>=1)continue;
    const r=p.y*tall+p.v*age,x=OX+mid(r)*.8+p.x+sin(age*.09+p.p)*(2+5*k),y=base-r,rx=p.r*(.75+.8*k),ry=p.r*(1.7+1.2*k),a=.34*smooth(0,.2,k)*(1-k);
    for(let j=floor(y-ry);j<=y+ry;j++)for(let i=floor(x-rx-2);i<=x+rx+2;i++){
      const Y=(j+.5-y)/ry,X=(i+.5-x+sin(j*.16+p.p+age*.1)*2.2)/rx,d=X*X+Y*Y+(grain(i*3+p.u,j*1.7+age*1.6+p.w)-.5)*1.7+k*.75;
      if(d<.85&&j>=0)dot(out,i,j,MID[d<.3?2:1],d<.3?a:a*.6);
    }
  }
  const tongue=t=>{
    const age=((n-t.at)%T+T)%T,k=age/t.life;
    if(k>=1)return;
    // It licks up from the side, lets go at the root, and what flies on is eaten from its edges.
    const len=t.long*smooth(0,.45,k),root=t.low+k*k*52,gone=smooth(.42,1,k),low=max(0,root);
    for(const f of t.fork?[0,1]:[0])for(let r=f?low+len*.42:low;r<low+len;r+=.5){
      const q=(r-low)/max(1,len),s=girth(min(r,tall))*(.92-.25*q),bend=t.side*(s+t.out*(1-(1-q)**2)*(.5+k))+t.curl*sin(q*5.2-age*.19+t.p)*sqrt(q)-(f?t.side*t.fork*((q-.42)/.58)**1.2:0);
      const x=OX+mid(r,t.side*.6*q)+bend,w=t.w*(f?.75:1)*min(1,q*5+(1-gone)*.6)*(1-q)**.7*(1-.45*gone),y=floor(base-r);
      if(w<.35||r>tall*1.35)continue;
      for(let i=floor(x-w);i<=x+w;i++){
        const e=(i+.5-x)/w,g=grain(i*7+t.u,r*2.2-up*2);
        if(abs(e)>1||g<gone*1.05-.12*(1-abs(e)))continue;
        const edge=e*t.side>.25||w<1.1;
        dot(out,i,y,edge?C[g>.62&&q<.75?7:6]:C[q<.4?4:5],edge?.9-.35*gone:.42);
      }
    }
  };
  for(const t of S.tongues)if(!t.front)tongue(t);

  // 2. The body. Every cell asks how far it is from the rim, after the rising grain has pushed it aside.
  const top=min(OY-6,ceil(tall*1.2));
  for(let r=-3;r<=top;r++){
    const y=floor(base-r),v=max(0,r)/tall,c=mid(r),w=girth(r),torn=smooth(.42,1.2,v);
    if(w<.3||y<0||y>=H)continue;
    const wick=c*.96+sin(r*.15-ph*3)*2.7*(1-v)+sin(r*.071-ph*2+a1)*1.8,thick=3.6*clamp(1-r/(tall*.6))**.8*clamp((r-1)/8);
    for(let x=floor(OX+c-w-14);x<=OX+c+w+14;x++){
      const g=grain((x-c*.7)*3.1+o0,r*1.35-up),h=grain((x-c*.7)*6.5+o1,r*2.5-up*2),X=x+.5-OX-c+(g-.5)*(2+9*v**1.2)+(h-.5)*(1+4*v);
      const d=w-abs(X)+torn*(3-w*.25)-torn*13*grain((x-c)*4.6+o2,r*1.05-up);
      if(d<=0)continue;
      // Rim: thin and glassy, brighter where the grain is drawn tight. Inside, two veils hang in the hollow.
      const veil=max(0,1-abs(sin(X*.36+1.5*sin(r*.075-ph*2)+g*2.6))*2.3)*smooth(0,.25,v)*(1-.4*v),rim=exp(-d/(1.35+1.5*h)),far=x+.5-OX-wick,near=exp(-(far*far)/(26+60*(1-v)))*clamp(1-v*1.15);
      const heat=.1+.86*rim*(.55+.75*h)*mix(.05+1.25*g,1,smooth(4,26,r))+.42*veil*(.4+h)+.42*near+.2*smooth(.55,1.05,v)*(1-.4*torn);
      let k=clamp(floor(heat*8.4),1,7);
      if(k===7&&h<.45)k=6;
      dot(out,x,y,C[k],clamp(.6+.55*heat-.34*torn,.38,1));
    }
    // The wick: a pale thread, thick at the foot, that breaks up as it climbs, and a second one wound about it.
    if(r<1)continue;
    for(let x=floor(OX+wick-thick-1);x<=OX+wick+thick+1;x++){
      const e=abs(x+.5-OX-wick)/(thick+(grain(x*7+o3,r*2.4-up*2)-.5)*2.2);
      if(e<0||e>1)continue;
      dot(out,x,y,C[e<.42&&thick>2?8:e<.75?7:6],e<.75?.95:.75);
    }
    if(v>.12&&v<.8&&grain(o3,r*2.1-up*2)>.36)dot(out,OX+c*.96-(wick-c*.96)*1.35,y,C[v<.45?7:6],.92*(1-.4*v));
  }
  for(const t of S.tongues)if(t.front)tongue(t);

  // 3. Sparks of two weights.
  for(const p of S.sparks){
    const age=((n-p.at)%T+T)%T,k=age/p.life;
    if(k>=1)continue;
    const r=p.y+(p.heavy?p.vy*age-.034*age*age:p.vy*age+.006*age*age),x=OX+mid(min(r,tall*1.2))*(p.heavy?.4:.9)+p.x+p.vx*age+(p.heavy?0:sin(age*.13+p.p)*p.wide*k),y=base-r,tw=.5+.5*sin(age*.47+p.p);
    if(y<6||y>H-6||k*.8+tw*.35>1)continue;
    if(p.heavy){dot(out,x,y,C[k<.35?8:k<.7?7:5]);dot(out,x+1,y,C[k<.35?7:k<.7?6:4]);dot(out,x,y+1,C[k<.7?6:4]);dot(out,x+1,y+1,C[k<.7?5:3]);if(k<.5)dot(out,x,y+(r>p.y&&p.vy-.068*age>0?2:-1),C[4],.8);}
    else{dot(out,x,y,C[k<.3?8:k<.6?6:4],k>.75?.7:1);if(tw>.8&&k<.55)for(const [i,j] of [[1,0],[-1,0],[0,1],[0,-1]])dot(out,x+i,y+j,C[5],.7);}
    glow(out,x,y,8,TEAL,.16*(1-k));
  }
  // 4. Cold light, low, so that the hollow stays dark.
  const breath=.92+.08*sin(ph*2+a0);
  glow(out,OX+mid(tall*.3)*.5,base-36,74,TEAL,.27*breath,1.05);glow(out,OX,base-9,20,PALE,.13+.03*sin(ph*4));
  for(const v of [.25,.5,.75])glow(out,OX+mid(tall*v),base-tall*v,24,TEAL,.1*breath);
  return out;
}
