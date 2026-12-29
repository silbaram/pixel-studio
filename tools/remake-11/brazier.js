// A second drawing of fire/brazier, twice as fine, from its own code: nothing is scaled up from the old frames.
// Bowl, tripod and fire keep their size, and the eleven tongues stand where the original has them. The bowl is cast
// iron with a thick lip, a ridge and rivets, and one looks into it: a wet black heap of separate coals, each cracked,
// glowing in the cracks and in the gaps. The tongues come up out of those gaps, thin at the foot so that the coals stay
// in sight, run together into one roaring body and part again at their tips, where the rising grain tears pieces off.
// Light sparks are carried up and wander; heavy ones are spat out, fall past the rim and hop once on the floor.
// 90 frames; every clock turns a whole number of times in them.
import {clamp,dice,glow,grain,keep,smooth} from '../remake-1/relief-forge.js';
import {dot,over,ramp} from '../remake-2/quiet-ink.js';

const W=224,H=296,OX=112,OY=272,T=90,TAU=Math.PI*2,{sin,cos,floor,round,min,max,abs,sqrt,hypot,atan2,asin,exp,sign,PI}=Math;
const LIP=OY-50,RX=30,FLAT=.29,IN=26.5,TALL=66,STEP=256/T;
const F=ramp('#4a1712 #8a1f17 #c9281f #f2561d #ff8a2a #ffc23d #ffe26b #fff3a6 #ffffff'),COAL=ramp('#0d090c #171013 #22171a #33211f #4c3229 #6e4d3e #93705a');
const IRON=ramp('#0b0910 #13111a #1c1924 #262330 #302c3a #3e394a #4c4658 #625b70 #78708a'),WARM=ramp('#170d10 #2a1616 #43201b #663020 #8f4628 #bf6833 #e89148 #ffc070');
const FIRE=[255,138,52],GOLD=[255,196,92];
// The fire, twice the original's numbers: x, how far back it stands, share of the height, half its width.
const TONGUES=[[-14,-4,.5,4],[14.4,-4,.55,4],[-6,-5,.84,4.6],[6.6,-5,.86,4.6],[-22,0,.2,3.2],[22,0,.22,3.2],[-16.6,0,.36,4.2],[17,0,.4,4.2],[-9.4,-1,.62,5.8],[9.8,-1,.66,5.8],[0,-2,1,7.4]];
const pick=(set,v)=>set[clamp(floor(v*set.length),0,set.length-1)];

// The iron does not move, so it is cast once: how light a cell is by itself, and how much of the fire falls on it.
const cast=(()=>{
  const far={tone:new Float32Array(W*H).fill(-1),warm:new Float32Array(W*H)},near={tone:new Float32Array(W*H).fill(-1),warm:new Float32Array(W*H)};
  const rough=(x,y)=>(grain(x*6.1+13,y*6.1+40)-.5)*.13+(grain(x*17+5,y*17)>.9?-.07:0);
  const put=(m,x,y,t,w)=>{const i=floor(OY+y)*W+floor(OX+x);m.tone[i]=clamp(t+rough(x,y),0,1);m.warm[i]=w;};
  // A round bar along `at(k)`, `r(k)` thick.
  const bar=(m,at,r,warm,steps=160)=>{
    const near=new Map();
    for(let k=0;k<=steps;k++){
      const u=k/steps,[x,y]=at(u),w=r(u);
      for(let j=floor(y-w);j<=y+w;j++)for(let i=floor(x-w);i<=x+w;i++){const X=i+.5-x,Y=j+.5-y,e=hypot(X,Y)/(w+.2),key=(j+400)*1000+i+400;if(e<=1&&!(near.get(key)?.[0]<=e))near.set(key,[e,X/(w+.2),Y/(w+.2),u,i,j]);}
    }
    for(const [e,X,Y,u,i,j] of near.values())put(m,i,j,.3+.42*(-X*.75-Y*.5)+.2*sqrt(max(0,1-e*e))-(e>.84&&X+Y>0?.14:0),warm(u,X,Y));
  };
  const hoop=(m,back)=>bar(m,u=>{const a=PI*u+(back?PI:0);return [cos(a)*18.5,-18+sin(a)*4.6];},()=>1.25,(u,X,Y)=>back?.05:Y<0?.22:.05);
  hoop(far,true);
  // Two legs to the sides, bent out at the knee, with a curled foot; the third comes at us.
  for(const s of [-1,1])bar(far,u=>u<.86?[s*(11+13*(u/.86)**1.25+2.2*sin(u*PI)),-35+33.6*u/.86]:[s*(24+6*(u-.86)/.14),-1.4-2.6*((u-.86)/.14)**2],u=>2.6-.8*u+(u>.8?.35:0),(u,X)=>.08+.1*smooth(.7,1,u)+(X*s<-.3?.12:0));
  bar(near,u=>[.5,-34+36*u],u=>2.7-.7*u+1.5*smooth(.86,1,u),(u,X)=>.07+.08*u+(abs(X)<.35?.13:0));
  hoop(near,false);
  // The bowl, turned on a wheel: ring under ring, each only as far as the ring above does not hide it.
  const deep=v=>RX*sqrt(1-v*v*.88)-(v>.5?(v-.5)*11:0);
  for(let x=-RX;x<RX;x++){
    let last=-1e9;
    for(let k=0;k<=240;k++){
      const v=k/240,r=deep(v),X=x+.5;
      if(abs(X)>=r)continue;
      const z=sqrt(r*r-X*X)/r,y=LIP-OY+v*19+z*r*FLAT,j=floor(y);
      if(j<=last)continue;
      for(let q=max(last+1,j-3);q<=j;q++){
        const row=(v*19),band=row<3.4,ridge=abs(row-10.5)<1.1,a=X/r;
        let t=.36-a*.34+z*.1-v*.2,w=.14*(1-v);
        if(band){t+=row<1.2?.26:row>2.5?-.2:.06;w=row<1.2?.36:.16;}
        else if(row<5)t-=.18;
        if(ridge)t+=row<10.5?.13:-.12;
        const turn=asin(clamp(a,-1,1))/PI*22;
        if(row>5.2&&row<7.6&&abs(turn-floor(turn)-.5)<.2&&abs(a)<.93){t+=row<6.4?.3:.05;w+=.22;}
        if(abs(a)>.965||v>.95)t=.05;
        put(near,x,q,t,w);
      }
      last=j;
    }
  }
  // The lip behind the fire and the inside of the far wall, which the coals light.
  for(let y=-12;y<=8;y++)for(let x=-RX;x<RX;x++){
    const X=x+.5,Y=y+.5,o=hypot(X,Y/FLAT),i=hypot(X,Y/FLAT)/IN,Yw=LIP-OY+y;
    if(y<=0&&o<=RX&&i>1)put(far,x,Yw,.42-X/RX*.2,.62);
    else if(i<=1)put(far,x,Yw,.2+.1*X/RX,.5+.4*smooth(-9,0,y));
  }
  for(let x=-RX;x<RX;x++)for(let y=0;y<10;y++){const X=x+.5,o=hypot(X,(y+.5)/FLAT);if(o<=RX&&o>IN)put(near,x,LIP-OY+y,.52-X/RX*.2,o<IN+1.2?.85:.3);}
  return {far,near};
})();

const plan=keep(seed=>{
  const roll=dice(seed,811),a=()=>roll()*TAU;
  // Coals, from the back to the front; every cell knows which one it belongs to and where on it.
  const heap={id:new Uint8Array(W*H),u:new Float32Array(W*H),v:new Float32Array(W*H),d:new Float32Array(W*H)},lumps=[null];
  for(let row=0;row<5;row++){
    const w=-.8+row*.39,wide=sqrt(max(0,1-w*w)),n=max(2,round(wide*4.9));
    for(let k=0;k<n;k++){
      const u=n>1?((k+.5+roll.in(-.22,.22))/n*2-1)*wide:0,r2=u*u+w*w,x=OX+u*(IN-3),y=LIP+w*IN*FLAT-10*max(0,1-r2)-1,L={x,y,a:roll.in(5.6,7.6),b:roll.in(4.3,5.8),p:a(),q:a(),way:roll.in(-.5,.5),t:a(),hot:clamp(1.05-r2*.75+roll.in(-.2,.2)),g:roll()*200};
      const id=lumps.push(L)-1,c=cos(L.way),s=sin(L.way);
      for(let j=floor(y-9);j<=y+9;j++)for(let i=floor(x-10);i<=x+10;i++){
        const X=(i+.5-x)*c+(j+.5-y)*s,Y=(j+.5-y)*c-(i+.5-x)*s,th=atan2(Y/L.b,X/L.a),d=hypot(X/L.a,Y/L.b)/(1+.13*cos(3*th+L.p)+.1*cos(5*th+L.q));
        if(d>1||hypot(i+.5-OX,max(0,j+.5-LIP)/FLAT)>IN)continue;
        const at=j*W+i;heap.id[at]=id;heap.u[at]=X;heap.v[at]=Y;heap.d[at]=d;
      }
    }
  }
  const tongues=TONGUES.map(([x,y,share,wide])=>({x,y,share,wide,p:a(),q:a(),r:a(),k:2+floor(roll()*3),m:5+floor(roll()*4)}));
  const smoke=Array.from({length:9},(_,i)=>({at:(i+roll())*T/9,life:roll.in(44,64),x:roll.in(-9,9),r:roll.in(6,9),p:a(),u:roll()*256,v:roll()*256,s:roll.in(.8,1.2)}));
  const light=Array.from({length:46},()=>{const side=roll.in(-1,1);return {at:roll()*T,life:roll.in(24,56),x:side*17,y:roll.in(6,40),vx:side*roll.in(.5,2),vy:roll.in(4,8.6),p:a(),w:roll.in(.06,.11),m:roll.in(5,14),big:roll()<.14};});
  const heavy=Array.from({length:13},()=>{const side=roll()<.5?-1:1;return {at:roll()*T,x:side*roll.in(4,20),vx:side*roll.in(.35,1.25),vy:roll.in(2.2,4.1),r:roll()};});
  return {heap,lumps,tongues,smoke,light,heavy,u:roll()*256,v:roll()*256};
});

const DEEP=new Float32Array(W*H);
export function render(n,seed=8){
  n=((floor(n)%T)+T)%T;
  const out={w:W,h:H,color:new Uint32Array(W*H),light:new Uint32Array(W*H)},S=plan(seed),ph=n/T*TAU,ink=out.color,up=n*STEP;
  const fl=.8+.08*sin(ph*7+1)+.06*sin(ph*11+seed)+.06*sin(ph*4);
  const iron=m=>{for(let i=0;i<ink.length;i++)if(m.tone[i]>=0){const w=m.warm[i]*fl;ink[i]=w>.2?pick(WARM,m.tone[i]*.62+w*.62-.1):pick(IRON,m.tone[i]+w*.3);}};
  // 1. Smoke, brown, lit from below while it is still over the fire, torn open as it goes.
  for(const p of S.smoke){
    const age=((n-p.at)%T+T)%T,k=age/p.life;
    if(k>=1)continue;
    const y=LIP-56-age*1.25,x=OX+p.x+sin(age*.07+p.p)*5*k+age*.12,rx=p.r*(.8+1.25*k),ry=rx*1.15,a=.5*smooth(0,.16,k)*(1-k*.75);
    for(let j=floor(y-ry*1.3);j<=y+ry*1.3;j++)for(let i=floor(x-rx*1.3);i<=x+rx*1.3;i++){
      const X=(i+.5-x)/rx,Y=(j+.5-y)/ry,g=grain((i-x)*3.4+p.u,(j-y)*3.4+p.v+age*.5),d=X*X+Y*Y+(g-.5)*1.5+k*.95;
      if(d<.9&&i>1&&i<W-2&&j>1)dot(out,i,j,Y+(g-.5)*1.6>.3&&k<.4?0xff3d4a6e:Y*.7+X*.5-g>-.35?0xff2c2834:0xff3f3a4a,d<.45?a:a*.6);
    }
  }
  iron(cast.far);
  // 2. The heap. The coal itself is black, with ash on its upper face; heat shows in its cracks and between it and the next.
  const {id,u:U,v:V,d:D}=S.heap;
  for(let j=LIP-22;j<LIP+10;j++)for(let i=OX-30;i<OX+30;i++){
    const at=j*W+i,k=id[at];
    if(!k)continue;
    const L=S.lumps[k],x=U[at],y=V[at],d=D[at],heat=L.hot*(.72+.28*sin(ph*2+L.t))+.1*sin(ph*5+x*.5+L.p);
    const crack=abs(grain(x*4.6+L.g,y*5.6+L.g*3)-.5)*(1.6-heat*.6),top=y<-L.b*.12+x*.1,lit=.24+(top?.3:.02)-x*.03-d*.1+(grain(x*9+L.g,y*9)-.5)*.16;
    let c=pick(COAL,lit);
    if(d>.87)c=heat>.78?F[4]:heat>.52?F[3]:heat>.3?F[2]:F[0];
    else if(crack<.036)c=heat>.86?F[6]:heat>.66?F[5]:heat>.42?F[3]:F[1];
    else if(crack<.066)c=heat>.72?F[3]:heat>.45?F[1]:F[0];
    else if(!top&&heat>.7&&d>.55)c=F[1];
    ink[at]=c;
  }
  // 3. The fire: how deep a cell lies inside the tongues, which join into one body wherever they come near each other.
  const foot=LIP-1,y0=foot-98,xa=OX-44,xb=OX+44;
  for(let y=y0;y<=foot;y++)DEEP.fill(-99,y*W+xa,y*W+xb+1);
  for(const t of S.tongues){
    const tall=TALL*t.share*(.95+.13*sin(ph*t.m+t.p)+.09*sin(ph*(t.m+4)+t.q))*1.3,base=foot+t.y;
    for(let r=0;r<=tall;r++){
      const u=r/tall,q=r/TALL,y=floor(base-r),half=t.wide*(.45+.75*smooth(0,.2,u))*(1-u)**.72,c=OX+t.x*(1-.42*smooth(0,.7,u)*(1-.5*u))+(sin(r*.13-ph*t.k*2+t.p)*4.4+sin(r*.062-ph*2+t.q)*4)*q*(.4+u)+3*sin(ph+1)*q*q;
      if(y<0||half<.2)continue;
      for(let x=floor(c-half-5);x<=c+half+5;x++){
        if(x<xa||x>xb)continue;
        const at=y*W+x,a=half-abs(x+.5-c),b=DEEP[at],h=max(0,4-abs(a-b))/4;
        DEEP[at]=max(a,b)+h*h;
      }
    }
  }
  for(let y=y0;y<=foot;y++)for(let x=xa;x<=xb;x++){
    const at=y*W+x;
    if(DEEP[at]<-4)continue;
    const r=foot-y,q=r/TALL,g=grain(x*4.6+S.u,r*2.1-up*3),h=grain(x*10.5+S.v,r*4.2-up*6),tear=smooth(.38,1.25,q);
    const d=DEEP[at]+(g-.5)*(3.4+5*q)+(h-.5)*2.2-tear*5.4*grain(x*7+S.v,r*1.7-up*3);
    if(d<=0)continue;
    // Thin at the foot, over the coals; hottest low in the middle; red only where it is about to end.
    const heat=d*(1.05-.34*q)+(g-.5)*2.6+(h-.45)*1.7*(1-.4*q)-2.1*q+(r<9?-(9-r)*.24:0);
    let k=heat<-.6?2:heat<.9?3:heat<2.7?4:heat<5?5:6;
    if(heat>7.2&&h>.5)k=7;
    if(k===2&&q>.75&&h<.5)k=1;
    over(ink,at,F[k],r<15?clamp(r*.058+(k>4?.16:.04)):q>.95?.88:.97);
  }
  iron(cast.near);
  // 4. Sparks. The light ones start fast, are braked by the air and wander off, cooling.
  for(const p of S.light){
    const age=((n-p.at)%T+T)%T,k=age/p.life;
    if(k>=1)continue;
    const way=t=>{const go=(1-exp(-.075*t))/.075;return [OX+p.x+p.vx*go+p.m*(sin(t*p.w+p.p)-sin(p.p))*min(1,t*.04),LIP-p.y-p.vy*go*.95-.6*t];},[x,y]=way(age),[X,Y]=way(age+1),v=hypot(X-x,Y-y);
    if(x<5||x>W-6||y<6)continue;
    const c=k<.2?7:k<.42?6:k<.62?4:k<.82?3:2;
    if(v>2.1){const m=min(6,v*.9);for(let j=0;j<m;j++)dot(out,x-(X-x)/v*j,y-(Y-y)/v*j,F[max(1,c-floor(j*.8))],j>2?.75:1);}
    else{if(sin(age*.9+p.p)<-.72&&k>.4)continue;dot(out,x,y,F[c]);if(p.big){dot(out,x+1,y,F[c]);dot(out,x,y+1,F[c-1]);dot(out,x+1,y+1,F[max(1,c-2)]);}}
    glow(out,x,y,p.big?11:7,FIRE,.2*(1-k));
  }
  // The heavy ones are bits of coal: up, over the rim, down to the floor, one hop, and out.
  for(const p of S.heavy){
    const age=((n-p.at)%T+T)%T,g=.17,h=LIP-6-OY,land=(p.vy+sqrt(p.vy*p.vy+2*g*-h))/g,hop=p.vy*.42+.5,again=2*hop/g;
    let x=OX+p.x,y,vy;
    if(age<land){x+=p.vx*age;y=OY+h-p.vy*age+g*age*age/2;vy=-p.vy+g*age;}
    else if(age<land+again){const t=age-land;x+=p.vx*(land+t*.5);y=OY-hop*t+g*t*t/2;vy=-hop+g*t;}
    else if(age<land+again+9){x+=p.vx*(land+again*.5);y=OY;vy=0;}
    else continue;
    if(x<5||x>W-6||age>T-2)continue;
    const c=age<10?6:age<land*.6?5:age<land?4:age<land+again?3:2;
    dot(out,x,y-1,F[c]);dot(out,x+1,y-1,F[max(1,c-1)]);dot(out,x,y,F[max(1,c-1)]);dot(out,x+1,y,F[max(0,c-3)]);
    if(abs(vy)>1.6)for(let j=1;j<=min(3,abs(vy));j++)dot(out,x-p.vx/abs(vy)*j,y-1-sign(vy)*j,F[max(1,c-1-j)],.8);
    if(age>=land&&age<land+3)for(const s of [-1,1])dot(out,x+s*(2+(age-land)*1.4),y-1-(age-land),F[4]);
    glow(out,x,y,8,FIRE,.2*(c/6));
  }
  // 5. Light on the air, the iron and the floor, less than the original's, so that the fire keeps its colours.
  glow(out,OX,LIP-26,100,FIRE,.38*fl,1.05);glow(out,OX,LIP-12,44,GOLD,.17*fl);glow(out,OX,OY+1,80,FIRE,.3*fl,.2);
  return out;
}
