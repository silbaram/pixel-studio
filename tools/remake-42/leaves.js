// A second drawing of weather/falling-leaves, twice as fine, from its own code: nothing is scaled up from the old frames.
// Kept from the original: orange, red and gold leaves that swing down across the whole view, quick through the bottom of
// each swing and slow at its ends, turn over and show a pale back, ride a gust, and come to lie in a bed of fallen leaves;
// the three colours, the numbers, the pace; three hundred frames that join.
// New: a leaf is a thin bent sheet, not a flat stamp. It is cupped, curled and twisted, and is laid down point by point after
// it has been turned in space, so it is seen edge on, from below and folded over, with a rib, side veins and browned rims,
// all under one light. Maple, oak, beech and willow leaves fly each in their own way. Twice in a loop a gust runs across the
// view from the left: it lifts what hangs in the air, rolls it over, and ruffles the bed. What lands slides, rocks, lies
// still, and is taken in by the bed: nothing fades. Shapes are cut once, the bed once for each seed.
import {clamp,dice,grain,hex,keep,mix,smooth} from '../remake-1/relief-forge.js';
import {over,ramp} from '../remake-2/quiet-ink.js';

const W=640,H=360,LOOP=300,{sin,cos,floor,ceil,round,min,max,abs,hypot,sqrt,exp,PI}=Math,TAU=PI*2;
const wrap=(v,m)=>((v%m)+m)%m;

// ---- colours: a face and a back for each of the three kinds, near and (duller) far
const blend=(a,b,k)=>(0xff000000|[0,8,16].reduce((s,h)=>s|round(mix(a>>>h&255,b>>>h&255,k))<<h,0))>>>0;
const FACE=['#4a1d0c #6a2c10 #8a3a14 #a94e19 #c8621e #dc7d26 #f0982e #f8b450 #ffcf72 #ffe29a','#40101a #5e161e #7c1c22 #9a2326 #b8302a #d04633 #e85a3c #f47b57 #ff9a72 #ffb899','#3e300c #5c4610 #7a5c14 #997618 #b8901e #d0aa2c #e8c23a #f4d96a #fff09a #fff5bc'].map(ramp);
const PALE=['#6a5444','#8a705c','#a08874','#b49c86','#c8b49c','#d4c2aa','#e0d0b8','#e8dcc8','#efe6d6','#f4eee2'].map(hex),DUSK=hex('#2a1a20');
const inks=[.0,.1,.3,.42,.3,.2].map(d=>FACE.map((c,h)=>[c,c.map((v,i)=>blend(v,PALE[i],i?h===1?.24:.34:.1))].map(r=>Uint32Array.from(r,(v,i)=>blend(v,DUSK,i?d:d*.5)))));

// ---- the cuts: half an outline from the tip (u=1) to the foot, then the veins; u runs along the leaf, v across it
const arc=h=>Array.from({length:33},(_,i)=>{const u=1-i/16;return [u,max(0,h(u))];});
const CUTS=[
  {half:[[1,0],[.74,.09],[.7,.25],[.52,.17],[.3,.2],[.44,.42],[.68,.5],[.62,.66],[.58,.92],[.38,.76],[.2,.8],[.12,.6],[0,.38],[-.08,.56],[-.1,.76],[-.32,.94],[-.4,.68],[-.62,.6],[-.54,.36],[-.62,.16],[-.5,0]],
    main:[[-.5,0,1,0],[-.5,0,.56,.88],[-.5,0,-.3,.9]],side:[[.2,0,.66,.22],[-.05,0,.3,.16],[-.02,.4,.62,.52],[.16,.54,.22,.76],[-.4,.45,-.12,.7],[-.42,.38,-.58,.56]],foot:-.5},
  {half:arc(u=>(.3+.17*u)*sqrt(max(0,1-u*u))**.8*(1+.34*cos(u*10.4))),main:[[-1,0,.96,0]],side:[-.72,-.12,.48].map(u=>[u-.12,0,u+.16,.52]).concat([[-.42,0,-.3,.2],[.2,0,.34,.24]]),foot:-1},
  {half:arc(u=>.52*(1-abs(u)**2.3)**.78*(1.08-.24*u)*(1+.035*sin(u*52))),main:[[-1,0,1,0]],side:[-.8,-.58,-.36,-.14,.08,.3,.52].map(u=>[u,0,u+.34,.5]),foot:-1},
  {half:arc(u=>.2*(1-abs(u)**1.9)**.9*(1.1-.2*u)),main:[[-1,0,1,0]],side:[-.6,-.2,.2,.6].map(u=>[u,0,u+.3,.17]),foot:-1},
];
const away=(x,y,[a,b,c,d])=>{const p=c-a,q=d-b,k=clamp(((x-a)*p+(y-b)*q)/(p*p+q*q));return hypot(x-a-p*k,y-b-q*k);};
// points on a leaf, close enough together for its size: u, v, how far in from the rim, which vein
const strew=(cut,step)=>{
  const way=[...cut.half,...cut.half.slice(1,-1).reverse().map(([u,v])=>[u,-v])],edges=way.map((p,i)=>[...p,...way[(i+1)%way.length]]),out=[];
  for(let u=-1;u<=1;u+=step)for(let v=-1;v<=1;v+=step){
    let odd=false,d=9;for(const e of edges){if(e[0]<=u!==e[2]<=u&&v<e[1]+(e[3]-e[1])*(u-e[0])/(e[2]-e[0]))odd=!odd;d=min(d,away(u,v,e));}
    if(!odd)continue;const V=abs(v),m=min(...cut.main.map(s=>away(u,V,s))),s=min(...cut.side.map(s=>away(u,V,s)));
    out.push(u,v,min(1,d/.16),m<step*.6?1:s<step*.52?2:0);
  }
  // the stalk, a little bent
  for(let i=0;i<=.62;i+=step*.8)out.push(cut.foot-i,i*i*.34,1,3);
  return Float32Array.from(out);
};
const LEAVES=CUTS.map(c=>[.056,.036].map(s=>strew(c,s)));

// ---- one leaf: turned in space by bank, pitch and yaw, each point set down in a small tray with its depth, then inked;
// nothing of it is drawn below `cut`, where it has gone into the bed
const TRAY=72,deep=new Float32Array(TRAY*TRAY),tone=new Uint8Array(TRAY*TRAY);
const lay=(f,x,y,g,bank,pitch,yaw,plane,cut=H)=>{
  const L=g.L,half=ceil(L*1.55)+2;if(x<-half||x>f.w+half||y<-half||y>f.h+half)return 0;
  const cb=cos(bank),sb=sin(bank),cp=cos(pitch),sp=sin(pitch),cs=cos(yaw),ss=sin(yaw),r0=cb*cs-sb*cp*ss,r1=-cb*ss-sb*cp*cs,r2=sb*sp,r3=sb*cs+cb*cp*ss,r4=-sb*ss+cb*cp*cs,r5=-cb*sp,r6=sp*ss,r7=sp*cs;
  const ox=floor(x)-(TRAY>>1),oy=floor(y)-(TRAY>>1),P=LEAVES[g.kind][L>11?1:0],{cup,bend,twist}=g;let i0=TRAY,i1=0,j0=TRAY,j1=0,shone=0,seen=0;
  for(let i=0;i<P.length;i+=4){
    const u=P[i],v=P[i+1],h=cup*v*v+bend*(u*u-.3)+twist*u*v,a=floor(x+L*(r0*u+r1*v+r2*h))-ox,b=floor(y+L*(r3*u+r4*v+r5*h))-oy;if(a<1||b<1||a>TRAY-2||b>TRAY-2)continue;
    const o=b*TRAY+a,vein=P[i+3],z=r6*u+r7*v+cp*h+9+(vein===1?.09:vein===2?.05:0);if(z<=deep[o])continue;
    if(a<i0)i0=a;if(a>i1)i1=a;if(b<j0)j0=b;if(b>j1)j1=b;deep[o]=z;
    if(vein===3){tone[o]=99;continue;}
    const p=-2*bend*u-twist*v,q=-2*cup*v-twist*u,k=1/sqrt(1+p*p+q*q),nz=(r6*p+r7*q+cp)*k,back=nz<0,l=(-.42*(r0*p+r1*q+r2)-.74*(r3*p+r4*q+r5))*k+.52*nz,m=back?-l:l;
    // lit from above; turned away from the light it still lets some of it through
    let t=(m>0?3.6+4.7*m:3.4+1.5*-m)-1.7*(1-P[i+2])-(grain(u*11+g.u,v*11+g.u)>.8?1.6:0);
    if(vein)t+=back?(vein===1?2.2:1.2):vein===1?-2.6:-1.5;
    seen++;if(m>.82)shone++;tone[o]=1+(back?20:0)+clamp(round(t),1,9);
  }
  if(!seen)return 0;
  const C=inks[plane][g.hue],rim=C[0][0],stalk=C[0][2],cell=(a,b,c,k)=>{const X=ox+a,Y=oy+b;if(X>=0&&Y>=0&&X<f.w&&Y<f.h&&Y<=cut)over(f.color,Y*f.w+X,c,k);};
  for(let b=j0-1;b<=j1+1;b++)for(let a=i0-1;a<=i1+1;a++){
    const o=b*TRAY+a,q=tone[o];
    if(q)cell(a,b,q===99?stalk:q>20?C[1][q-21]:C[0][q-1],1);
    else{const n=tone[o-1],e=tone[o+1],s=tone[o-TRAY],w=tone[o+TRAY];if(n&&n<99||e&&e<99||s&&s<99||w&&w<99)cell(a,b,rim,plane===2?.7:.9);}
  }
  for(let b=j0;b<=j1;b++){tone.fill(0,b*TRAY+i0,b*TRAY+i1+1);deep.fill(0,b*TRAY+i0,b*TRAY+i1+1);}
  return shone/seen;
};
// how a leaf is made: what kind, how large, which colour, how dry
const grow=(q,L)=>{const k=q();return {kind:k<.32?0:k<.52?1:k<.84?2:3,hue:floor(q()*3),L,cup:q.in(.12,.62)*(q()<.8?1:-1),bend:q.in(-.42,.5),twist:q.in(-.4,.4),u:q()*200};};

// ---- the wind: a steady breeze and two gusts, each a front that runs over the view from the left
const GUSTS=[[58,38,168],[206,46,112]],FRONT=15;
const blow=t=>GUSTS.reduce((s,[a,d,p])=>{const u=t-a;return s+p*(floor(u/LOOP)+smooth(0,d,wrap(u,LOOP)));},0);
const roll=t=>GUSTS.reduce((s,[a,d])=>{const u=t-a-3;return s+floor(u/LOOP)+smooth(0,d+10,wrap(u,LOOP));},0);
const swell=t=>GUSTS.reduce((s,[a,d,p])=>{const u=wrap(t-a,LOOP)/(d*1.5);return s+(u<1?sin(PI*u)**2*p/168:0);},0);
// how far it has sunk: quick through the bottom of a swing, slow at its ends
const sunk=v=>{const k=floor((v+PI/2)/PI);return 2*k+1+sin(v-k*PI);};

const plan=keep(seed=>{
  // near ones are large, few and quick; far ones small, many and slow. Each slot sends a new leaf two or three times a loop
  const falls=[2,1,0].flatMap(plane=>Array.from({length:[15,34,42][plane]},(_,i)=>{
    const many=plane?2:3,n=[15,34,42][plane],s=dice(seed*19+plane,i+1),t0=s();
    return {plane,many,t0,trips:Array.from({length:many},(_,j)=>{
      const q=dice(seed*19+plane,1000+i*7+j),g=grow(q,[q.in(14,18.5),q.in(10.4,13.4),q.in(7.4,9.8)][plane]),light=g.kind===3,span=LOOP/many,air=span*q.in(.68,.8);
      return {...g,air,span,x:-300+(((i+j*.41+t0*.8)*.618)%1)*960,w:q.in(.055,.092),at:q()*TAU,amp:[34,26,17][plane]*q.in(.6,1.25)*(light?.6:1),
        pitch:q()*TAU,reel:light||q()<.2?q.in(.13,.2)*(q()<.5?-1:1):q.in(.008,.03)*(q()<.5?-1:1),nod:q.in(.5,1.1),yaw:q()*TAU,spin:q.in(-.035,.035),turns:q()<.3?2:1,lift:[52,40,24][plane]*q.in(.6,1.2),wind:[1.1,.92,.62][plane],drift:q.in(.25,.6),lie:q.in(-2,2)+[342,333,326][plane],slide:q.in(.5,1)};
    })};
  }));
  // the bed, three rows deep; what lands goes in between them
  const rows=[332,340,349].map((y,r)=>{
    const f={w:W,h:46,color:new Uint32Array(W*46)},q=dice(seed*19,300+r);
    for(let k=0;k<2;k++)for(let i=0;i<54;i++){const x=(i+q.in(-.3,1.3))/54*(W+40)-20,mound=2.6*sin(x*.021+r*2+seed)+1.8*sin(x*.047+seed*3);lay(f,x,y-314+(k?2.4:-1.4)-mound*(r===2?.5:1)+q.in(-2,2),grow(q,q.in(8.4,12.6)),q.in(-.24,.24),(q()<.7?1:-1)*q.in(1.02,1.24)+(q()<.3?PI:0),q()*TAU,3+r);}
    return f.color;
  });
  const q=dice(seed*19,310),stir=Array.from({length:22},(_,i)=>({...grow(q,q.in(9,12.6)),x:(i+q.in(.1,.9))/22*W,y:q.in(330,341),bank:q.in(-.2,.2),pitch:q.in(1.02,1.2),yaw:q()*TAU,much:q.in(.4,1),beat:q.in(.5,.9)}));
  return {falls,rows,stir};
});

export function render(n,seed=8){
  const f={w:W,h:H,color:new Uint32Array(W*H),light:new Uint32Array(W*H)},t=wrap(floor(n),LOOP),P=plan(seed);
  const shine=(x,y,r,power)=>{
    for(let j=max(0,floor(y-r));j<=min(H-1,ceil(y+r));j++)for(let i=max(0,floor(x-r));i<=min(W-1,ceil(x+r));i++){const q=(i+.5-x)**2+(j+.5-y)**2;if(q<r*r){const k=(1-sqrt(q)/r)**2*power,o=j*W+i,l=f.light[o];f.light[o]=max(l&255,round(50*k))|max(l>>8&255,round(18*k))<<8|round(k)<<16;}}
  };
  const fall=s=>{
    const u=t/LOOP*s.many+s.t0,k=floor(u),g=s.trips[wrap(k,s.many)],age=(u-k)*g.span,a=min(age,g.air),rest=age-g.air,born=t-age-(g.x+60)/FRONT,top=-34;
    const swing=v=>g.w*v+g.at,depth=v=>.34*v+1.05*(sunk(swing(v))-sunk(g.at))/g.w;
    const X=v=>g.x+g.drift*v+g.amp*(sin(swing(v))-sin(g.at))+(blow(born+v)-blow(born))*g.wind;
    let x=X(a),y=top+(g.lie-top)*depth(a)/depth(g.air)-g.lift*swell(born+a)*smooth(0,20,a)*smooth(0,26,g.air-a);
    let bank=.72*cos(swing(a)),pitch=g.pitch+g.reel*a+g.nod*sin(swing(a)+.9)+TAU*g.turns*(roll(born+a)-roll(born)),yaw=g.yaw+g.spin*a;
    // it settles on its flat side: the nearest way to lie, face up or face down
    const flat=smooth(16,0,g.air-a);
    if(flat){const half=round(pitch/PI),lying=half*PI+(pitch>half*PI?1.12:-1.12);pitch=mix(pitch,lying,flat);bank*=1-flat*.86;}
    if(rest>0){
      const still=exp(-rest/5),go=clamp(X(g.air)-X(g.air-1),-5,5);x+=go*5*g.slide*(1-still);bank+=.3*still*sin(rest*.85);pitch+=.26*still*sin(rest*.95);
      y-=2.4*still*abs(sin(rest*.6));y+=31*smooth(.34,1,rest/(g.span-g.air));
    }
    const lit=lay(f,x,y,g,bank,pitch,yaw,s.plane,rest>0?g.lie+7:H);if(lit>.35&&s.plane<2&&rest<=0)shine(x,y,g.L*1.7,.42*lit);
  };
  const bed=r=>{const row=P.rows[r],from=314*W;for(let o=0;o<row.length;o++){const c=row[o];if(c)c>>>24===255?f.color[from+o]=c:over(f.color,from+o,(c|0xff000000)>>>0,(c>>>24)/255);}};
  for(const s of P.falls)if(s.plane===2)fall(s);
  bed(0);
  // leaves of the bed that the gust gets under
  for(const s of P.stir){const k=swell(t-(s.x+60)/FRONT)*s.much,r=sin(t*s.beat)*.3;lay(f,s.x+3*k*(1+r),s.y-4*k,s,s.bank-.3*k*(1+r),s.pitch-.75*k*(1+r),s.yaw,4);}
  for(const s of P.falls)if(s.plane===1)fall(s);
  bed(1);
  for(const s of P.falls)if(s.plane===0)fall(s);
  bed(2);
  return f;
}
