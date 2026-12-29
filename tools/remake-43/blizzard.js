// A second drawing of weather/blizzard, twice as fine, from its own code: nothing is scaled up from the old frames.
// Kept from the original: snow driven almost flat from left to right at three depths, gusts that roll through and carry pale
// sheets of it, snow streaming low off the drifts, grains skipping along the crest; the steel blues, the pace; two hundred
// and forty frames that join.
// New: nothing runs on rails. Every flake, grain and wisp has a weight and is pushed by the air at its own place, so a gust is
// a body that is seen to arrive, to pass and to leave: the fine snow is off with it at once, the heavy flakes are slow to get
// going and, when it lets go, shoot on, slow down, begin to sink and show their shape again. The sheets are the fine snow
// itself, thick where the gust is. On the ground the gust tears powder off each crest, throws it up, and it comes down behind.
import {clamp,dice,grain,keep,smooth} from '../remake-1/relief-forge.js';
import {over,ramp} from '../remake-2/quiet-ink.js';

const W=640,H=360,LOOP=240,{sin,cos,floor,ceil,round,min,max,abs,sqrt,PI}=Math,TAU=PI*2;
const wrap=(v,m)=>((v%m)+m)%m;
const INK=ramp('#182035 #27324d #3e4d6e #506287 #64779c #8093b6 #9cb0d0 #bacae3 #d8e4f6 #ffffff');

// ---- the drift: long backs that rise with the wind and break off steeply behind a sharp lip
const lips=[[.0119,7,.3],[.0263,6.5,2.2],[.061,2,4]];
const bank=x=>335-lips.reduce((s,[k,h,p])=>{const u=wrap(x*k+p,TAU)/TAU;return s+h*(u<.84?(u/.84)**1.6:smooth(1,.84,u));},0)+4;
const crests=[];for(let x=-60;x<W;x++)if(bank(x)<bank(x-1)&&bank(x)<=bank(x+1)&&bank(x+16)-bank(x)>2)crests.push(x);

// ---- the gale: it never dies, and two gusts in a loop, one stronger, roll over it. `far` makes a plane slower to the eye
const AIR=[0,0,0],gale=(G,x,y,t,far)=>{
  let e=0;
  for(const g of G.gusts){
    const r=wrap(t-g.at-(x-320)/(g.pace*far)-.1*(y-190)+120,LOOP)-120;if(r<-47||r>81)continue;const s=r-9*sin(y*.021+x*.004+g.a)-6*sin(y*.047-x*.011+g.b);if(s<-32||s>66)continue;
    e+=g.push*smooth(-32,2,s)*smooth(66,12,s);
  }
  let u=6.4+13.5*e,v=.25-.5*e;const low=smooth(338,270,y);u*=.62+.38*low;
  for(const w of G.waves){const c=cos(w.x*x+w.y*y-TAU*w.m*t/LOOP+w.p)*w.v*(.5+e);u+=w.y*w.n*c;v-=w.x*w.n*c*(.25+.75*low);}
  AIR[0]=u*far;AIR[1]=v*far;AIR[2]=e;return AIR;
};

// ---- the way of one thing in the air: x y, a frame each; it ends on the snow or beyond the right side
const drive=(G,g)=>{
  const way=[];let x=g.x,y=g.y,[ux,uy]=gale(G,x,y,g.born,g.far);if(g.start){ux=g.start[0];uy=g.start[1];}let down=0;
  for(let a=0;a<g.most;a++){
    way.push(x,y);if(x>W+50||down&&(!g.L||++down>8))break;if(down){ux*=.6;x+=ux;y=bank(x)+g.deep+down*.3;continue;}
    const [wu,wv]=gale(G,x,y,g.born+a,g.far);ux+=(wu*g.sail-ux)/g.slow;uy+=(wv+g.fall-uy)/(g.slow*.7);x+=ux;y+=uy;
    if(y>=bank(x)+g.deep){y=bank(x)+g.deep;down=1;}
  }
  return {g,born:g.born,life:way.length/2,down:!!down,way:Float32Array.from(way)};
};

const plan=keep(seed=>{
  const q=dice(seed*17,5),G={gusts:[0,1].map(b=>({at:(b?186:70)+q.in(-7,7),pace:q.in(13,15),push:b?q.in(.62,.74):q.in(.95,1.08),a:q()*TAU,b:q()*TAU})),
    waves:[[360,1.5,3],[210,1.25,5],[120,.8,8]].map(([l,v,m])=>{const w=q.in(.5,1.15)*(q()<.5?-1:1),k=TAU/(l*q.in(.85,1.15));return {x:cos(w)*k,y:sin(w)*k,n:1/k,v,m,p:q()*TAU};})};
  // Starts are spread evenly in time and along the windward side and the top. More come in while a gust is passing there.
  const spread=(n,salt,far,make)=>{
    const o=dice(seed*17+salt,1),t0=o(),y0=o(),out=[];
    for(let i=0;out.length<n&&i<n*6;i++){
      const z=dice(seed*17+salt,10+i),born=floor((t0+i*.7548777)%1*LOOP),p=(y0+i*.5698403)%1,side=z()<.74,x=side?-46:p*700-60,y=side?-30+p*372:-14;
      if(z()>.34+.66*gale(G,max(x,0),max(y,0),born,far)[2])continue;out.push(drive(G,make(z,born,x,y,far)));
    }
    return out;
  };
  const far=spread(1700,1,.55,(z,born,x,y,far)=>({born,x,y,far,deep:0,most:200,fall:z.in(.5,1),sail:z.in(.8,1.1),slow:z.in(4,8),kind:z()}));
  const mid=spread(1150,2,.78,(z,born,x,y,far)=>({born,x,y,far,deep:z.in(0,8),most:200,fall:z.in(.9,1.7),sail:z.in(.8,1.1),slow:z.in(7,13),kind:z()}));
  const near=spread(270,3,1.05,(z,born,x,y,far)=>{const L=z.in(3,5.6);return {born,x,y,far,L,deep:z.in(4,16),most:200,fall:z.in(1.5,2.3)+L*.2,sail:z.in(.85,1.1),slow:6+L*z.in(2.4,4),kind:floor(z()*3),turn:z.in(.1,.3)*(z()<.5?-1:1),at:z()*TAU};});
  // the sheets: wisps of dust, each a crowd of grains that set out together and are drawn apart by the wind
  const dust=[];{const o=dice(seed*17+4,1),t0=o(),y0=o();for(let i=0;dust.length<330&&i<3600;i++){const z=dice(seed*17+4,10+i),born=floor((t0+i*.7548777)%1*LOOP),y=-14+(y0+i*.5698403)%1*345,x=z.in(-160,600),e=gale(G,x,y,born,.86)[2];if(z()>1.3*e-.16)continue;const soft=x>-90,n=26;
    dust.push({...drive(G,{born,x,y,far:.86,deep:0,most:soft?z.in(40,62):130,fall:.35,sail:z.in(.92,1.06),slow:z.in(2.5,5)}),soft,front:z()<.45,veil:z()<.5,wide:z.in(2,6),bend:z.in(1.5,6),turn:z.in(.02,.045),bits:Float32Array.from({length:n*3},(_,i)=>i%3===0?z.in(-1,1)+z.in(-1,1):i%3===1?z.in(-1,1)*z():z())});}}
  // the ground: powder torn off the lips, and grains that hop along the backs
  const plume=[];{const o=dice(seed*17+5,1);for(let i=0;plume.length<2300&&i<16000;i++){const z=dice(seed*17+5,10+i),born=floor(o()*LOOP),lip=z()<.6,x=lip?crests[floor(z()*crests.length)]+z.in(-14,4):z.in(-60,W),e=gale(G,x,bank(x)-4,born,1)[2];if(z()>1.2*e-.04)continue;
    const up=(lip?z.in(1,7)*z.in(.5,1):z.in(.8,2.6))*(.5+.6*e);plume.push(drive(G,{born,x,y:bank(x)-1,far:1,deep:0,most:140,fall:z.in(.35,1),sail:z.in(.6,.95),slow:z.in(7,15),start:[z.in(1,5),-up],kind:z()}));}}
  return {G,far,mid,near,dust,plume};
});

export function render(n,seed=9){
  const f={w:W,h:H,color:new Uint32Array(W*H),light:new Uint32Array(W*H)},t=wrap(floor(n),LOOP),P=plan(seed);
  const dot=(x,y,c,a=1)=>{x=floor(x);y=floor(y);if(x>=0&&y>=0&&x<W&&y<H&&a>.03)over(f.color,y*W+x,INK[c],a);};
  const shine=(x,y,r,power)=>{
    for(let j=max(0,floor(y-r));j<=min(H-1,ceil(y+r));j++)for(let i=max(0,floor(x-r));i<=min(W-1,ceil(x+r));i++){const q=(i+.5-x)**2+(j+.5-y)**2;if(q<r*r){const k=(1-sqrt(q)/r)**2*power,o=j*W+i,l=f.light[o];f.light[o]=max(l&255,round(18*k))|max(l>>8&255,round(23*k))<<8|max(l>>16,round(32*k))<<16;}}
  };
  const each=(list,put)=>{for(const s of list)for(let a=wrap(t-s.born,LOOP);a<s.life;a+=LOOP){const o=a*2,w=s.way,b=min(o+2,w.length-2),c=max(0,b-2);put(s,w[o],w[o+1],w[b]-w[c],w[b+1]-w[c+1],a);}};
  // a trail that is as long as the thing is fast, bright at its head
  const trail=(x,y,vx,vy,long,ink,a,fat)=>{const v=sqrt(vx*vx+vy*vy)||1,n=max(1,round(long)),dx=vx/v,dy=vy/v;for(let i=n;i>=0;i--){const k=i/n;dot(x-dx*i,y-dy*i,ink[k<.22?0:k<.6?1:2],a*(1-.72*k));if(fat&&k<.5)dot(x-dx*i,y-dy*i+1,ink[2],a*.8*(1-k));}};
  const air=s=>min(1,s);

  each(P.far,(s,x,y,vx,vy,a)=>{const v=abs(vx);trail(x,y,vx,vy,1+v*.42,s.g.kind<.6?[5,4,3]:[6,4,3],air((s.life-a)/6)*.9,false);});
  // a wisp: its grains lie along its way, close when it is slow, long drawn when it is fast
  const wisps=front=>each(P.dust,(s,x,y,vx,vy,a)=>{
    if(s.front!==front)return;const v=abs(vx),k=(s.soft?smooth(0,16,a):1)*smooth(0,18,s.life-a)*smooth(4,13,v),l=sqrt(vx*vx+vy*vy)||1,dx=vx/l,dy=vy/l,far=16+v*3;if(k<.05||x<-140)return;
    const at=(u,w)=>{const c=s.bend*sin(u*s.turn+s.wide+a*.05);return [x+dx*u-dy*(w+c),y+dy*u+dx*(w+c)];};
    // a veil of the finest dust, densest along its middle, then the grains
    if(s.veil){
      const R=far*1.7,T=s.wide*1.7+2.5;
      for(let X=max(0,ceil(x-R*dx));X<=min(W-1,x+R*dx);X++){const u=(X-x)/dx,Y=at(u,0)[1],h=T*(1-(u/R)**2)*(.75+.25*sin(u*.07+s.bend*4)),g=grain(u*.22+s.wide*40,a*.25+s.bend*30),low=bank(X)-1;for(let j=-floor(h);j<=h;j++)if(Y+j<low)dot(X,Y+j,5,k*.34*(1-abs(j)/(h+1))*(.35+1.1*g));}
    }
    for(let b=0;b<s.bits.length;b+=3){const p=s.bits[b],q=s.bits[b+1],r=s.bits[b+2],[X,Y]=at(p*far,q*s.wide*1.8),m=2+floor(r*r*v*.5);if(Y>bank(X)-1)continue;for(let i=0;i<m;i++)dot(X-dx*i,Y-dy*i,r>.8?8:r>.45?7:6,k*(.85-.6*i/m)*(r>.25?1:.6));}
  });
  wisps(false);
  each(P.mid,(s,x,y,vx,vy,a)=>{const v=abs(vx),k=s.g.kind;trail(x,y,vx,vy,1+v*.8,k<.5?[8,6,4]:[7,5,3],air((s.life-a)/3),false);if(v<9){dot(x+1,y,6);dot(x,y+1,k<.5?5:4);dot(x+1,y+1,2,.6);}});

  // ---- the drift, with bands of loose snow that creep over it while the wind is on it
  const creep=wrap(256*4*t/LOOP,256);
  for(let x=0;x<W;x++){
    const h=bank(x),s=(bank(x+3)-bank(x-3))/6,e=min(1.2,gale(P.G,x,h-3,t,1)[2]);
    for(let y=ceil(h);y<H;y++){
      const d=y-h,g=grain(x*.4,y*2.1)-.5,snake=smooth(.6,.8,grain(x*.4-creep+y*.6,y*5.2+30))*e*smooth(15,2,d);
      dot(x,y,clamp(round(d<1?(s>.25?7:9):7.9-4.6*max(0,s)-d*.17-(d<2.4?0:.5)+1.3*g+2.2*snake),2,d<1?9:8));
    }
  }
  each(P.plume,(s,x,y,vx,vy,a)=>{const v=sqrt(vx*vx+vy*vy),k=s.g.kind,q=smooth(0,2,a+1)*min(1,(s.life-a)/5);trail(x,y,vx,vy,v*(k<.4?.8:.5),k<.3?[9,7,5]:k<.7?[8,6,5]:[6,5,4],q*(k<.7?.95:.6),false);});
  wisps(true);

  // ---- a near flake: a lump with a shaded underside; in a gust it stretches into a stroke, in a lull it is a flake again
  each(P.near,(s,x,y,vx,vy,a)=>{
    const g=s.g,v=sqrt(vx*vx+vy*vy)||1,long=v*1.2,L=g.L*(1-.35*smooth(10,20,v))*(s.down?min(1,(s.life-a)/8):1);if(L<.8)return;trail(x,y,vx,vy,long,[9,7,4],.95,true);
    const turn=g.at+a*g.turn,X=floor(x),Y=floor(y),R=ceil(L);
    for(let j=-R;j<=R;j++)for(let i=-R;i<=R;i++){const w=Math.atan2(j,i)-turn,r=L*.5*(1+.28*cos(w*(3+g.kind))+.12*cos(w*2+g.at));if(i*i+j*j>r*r+.3)continue;dot(X+i,Y+j,j+i*.5>r*.45?5:j>0?7:9);}
    if(v<11)dot(X+1,Y+round(L*.5)+1,2,.45);
    shine(x,y,8,.5+.35*smooth(8,18,v));
  });
  return f;
}
