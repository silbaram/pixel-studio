// A second drawing of transitions/shatter-wipe, twice as fine, from its own code: nothing is scaled up from the old frames.
// Kept from the original: a pane of dark glass drops over the screen, bounces and settles; a blow, cracks race out from it, a
// beat, and it bursts into tumbling pieces with lit edges that fall away; the beats, the ice blues, the size; eighty-four
// frames, once.
// New: the pane falls a little askew. One corner strikes, it rocks on to the other, and comes to rest; what is mirrored in it
// stays behind as it moves. The cracks run, stop, and run on, three times, and each time the pieces give a little. They have a
// thickness that shows as they turn; the splinters by the blow fly off fast and spinning, the big panes swing out slowly and
// drop with their whole weight, some of them past the eye.
// Hidden from frame 31 to frame 48. Outside the eighty-four frames there is nothing at all.
import {clamp,dice,keep,mix,smooth} from '../remake-1/relief-forge.js';
import {over,ramp} from '../remake-2/quiet-ink.js';

const W=640,H=360,LAST=84,{sin,cos,floor,ceil,round,min,max,abs,sign,hypot,sqrt,exp,atan2,PI}=Math,TAU=PI*2;
const GLASS=ramp('#0c1430 #162c5c #1f4f94 #2f7fcc #58b4ec #9bdcff #d8f4ff #ffffff'),COVER=ramp('#0b0a10');
const LAMP=[14,(GLASS[4]>>>8&255)*.4,(GLASS[4]>>>16&255)*.4];
const LAND=16.5,PULL=2*H/LAND/LAND,BLOW=39.6,BURST=48.6,HOPS=[];
for(let i=0,at=LAND,v=PULL*LAND*.3;i<3;i++){HOPS.push([at,v]);at+=2*v/PULL;v*=.3;}
// the lower edge of the pane: how high its lowest corner is, and how far it leans
const hop=t=>{if(t<LAND)return H-.5*PULL*t*t;for(const [at,v] of HOPS)if(t<at+2*v/PULL)return max(0,v*(t-at)-.5*PULL*(t-at)**2);return 0;};
const lean=t=>(t<LAND?.055:.055*cos((t-LAND)*.56)*exp(-(t-LAND)*.13))*(1-smooth(24,30.5,t));
const brink=(t,x)=>{const a=lean(t);return H-hop(t)-abs(a)*W/2+a*(x-W/2);};
// the cracks run in three goes, with a rest between them
const GOES=[[BLOW,0,.34],[43.4,.34,.66],[46.2,.66,1]],when=r=>{for(const [at,a,b] of GOES)if(r<=b)return at+1.5*((r-a)/(b-a))**1.4;return 48.4;};

const plan=keep(seed=>{
  const q=dice(seed,409),ix=W*q.in(.4,.6),iy=H*q.in(.36,.54),RAYS=13,RINGS=[0,17,40,74,118,176,250,345,480],FAR=430;
  const V=Array.from({length:RAYS},(_,i)=>{const a=(i+q.in(-.3,.3))/RAYS*TAU;return RINGS.map((r,j)=>{const R=r*q.in(.85,1.15),b=a+(j?q.in(-.075,.075):0);return [ix+cos(b)*R,iy+sin(b)*R];});});
  // from one knot to the next a crack is never straight
  const split=(a,b)=>{const dx=b[0]-a[0],dy=b[1]-a[1],l=hypot(dx,dy)||1,n=l>70?3:l>30?2:1,o=[a];for(let k=1;k<=n;k++){const f=(k+q.in(-.2,.2))/(n+1),e=q.in(-1,1)*min(7,l*.09);o.push([a[0]+dx*f-dy/l*e,a[1]+dy*f+dx/l*e]);}o.push(b);return o;};
  const rays=V.map(v=>v.slice(0,-1).map((a,j)=>split(a,v[j+1]))),rings=V.map((v,i)=>v.map((a,j)=>j?split(a,V[(i+1)%RAYS][j]):0));
  const whole=V.map(()=>RINGS.map((_,j)=>j<3||j===RINGS.length-1||q()<.74-.06*j)),cracks=[];
  const mark=(line,T)=>{for(let k=1;k<line.length;k++){const [a,b]=line[k-1],[c,d]=line[k],m=ceil(max(abs(c-a),abs(d-b)));for(let s=0;s<m;s++){const x=floor(mix(a,c,s/m)),y=floor(mix(b,d,s/m));if(x>=0&&y>=0&&x<W&&y<H)cracks.push([x,y,T(x,y,(k-1+s/m)/(line.length-1))]);}}};
  const own=V.map(()=>q.in(.82,1.18));
  rays.forEach((r,i)=>r.forEach(l=>mark(l,(x,y)=>when(min(1,hypot(x-ix,y-iy)/FAR*own[i])))));
  rings.forEach((r,i)=>r.forEach((l,j)=>{if(l&&j<RINGS.length-1&&whole[i][j]){const T=when(min(1,RINGS[j]/FAR*1.15))+q.in(.4,1.4);mark(l,(x,y,u)=>T+u*1.1);}}));
  const pieces=[];
  for(let i=0;i<RAYS;i++)for(let j=0,k;j<RINGS.length-1;j=k+1){
    for(k=j;!whole[i][k+1];k++);
    const i2=(i+1)%RAYS,side=r=>rays[r].slice(j,k+1).flatMap((l,m)=>m?l.slice(1):l),P=[...side(i),...rings[i][k+1].slice(1),...side(i2).reverse().slice(1)];
    if(j)P.push(...rings[i][j].slice().reverse().slice(1,-1));else P.pop();
    const xs=P.map(p=>p[0]),ys=P.map(p=>p[1]),a=min(...xs),b=max(...xs),c=min(...ys),d=max(...ys);if(b<0||d<0||a>W||c>H)continue;
    const x=(clamp(a,0,W)+clamp(b,0,W))/2,y=(clamp(c,0,H)+clamp(d,0,H))/2,far=hypot(x-ix,y-iy)||1,r=hypot(clamp(b,0,W)-clamp(a,0,W),clamp(d,0,H)-clamp(c,0,H))/2,light=30/(r+18),v=q.in(2.6,8)*(1.15-min(1,far/520))*(.55+light);
    pieces.push({at:P,own:P.map(p=>[p[0]-x,p[1]-y]),x,y,r,T:BURST+far/34.7+q.in(0,1.2),vx:(x-ix)/far*v+q.in(-1,1),vy:(y-iy)/far*v*.6-q.in(1,4.6)*(.6+light*.5),turn:q.in(-.08,.08)*(.5+light),flip:(q()<.5?-1:1)*q.in(.07,.17)*(.55+light),axis:q()*TAU,near:q()<.3?q.in(.012,.026):-q.in(.006,.018),g:q.in(1.0,1.22),give:q.in(1,3),tint:q(),mirror:q()*200,star:q()<.5});
  }
  const bits=[];
  const spray=(x,y,at,n,way,wide,a,b)=>{for(let i=0;i<n;i++){const w=way+q.in(-wide,wide),v=q.in(a,b);bits.push({x,y,at:at+q()*.6,vx:cos(w)*v,vy:sin(w)*v,life:q.in(14,27),s:q.in(2,6.5),ph:q()*TAU,turn:q.in(-.7,.7),ink:5+floor(q()*3)});}};
  HOPS.slice(0,2).forEach(([at,v],i)=>{for(let k=0;k<(i?14:46);k++){const x=q.in(8,W-8);spray(x,H-3,at+(i?0:(W-x)/W*2.4),1,-PI/2,.45,v*.35,v*1.5);}});
  spray(ix,iy,BLOW,26,-PI/2,PI,4,17);spray(ix,iy,BURST,80,-PI/2,PI,6,25);
  for(const p of pieces)spray(p.x,p.y,p.T,p.r>50?5:2,atan2(p.vy,p.vx),1.2,4,15);
  const winks=Array.from({length:26},()=>{const c=cracks[floor(q()*cracks.length)];return {x:c[0],y:c[1],at:c[2]+q.in(0,1.5),s:q.in(5,15),ph:q()*TAU};});
  return {ix,iy,cracks,pieces,bits,winks};
});

export function render(n,seed=2){
  const t=floor(n),out={w:W,h:H,color:new Uint32Array(W*H),light:new Uint32Array(W*H)},ink=out.color;
  if(!(t>=0&&t<LAST))return out;
  const P=plan(seed),black=COVER[0];
  const put=(x,y,c,k=1)=>{x=floor(x);y=floor(y);if(x>=0&&y>=0&&x<W&&y<H&&k>.03)over(ink,y*W+x,c,min(1,k));};
  const glow=new Float32Array(W*H),shine=(x,y,r,power,wide=1)=>{
    for(let j=max(0,floor(y-r));j<=min(H-1,ceil(y+r));j++)for(let i=max(0,floor(x-r*wide));i<=min(W-1,ceil(x+r*wide));i++){const q=((i+.5-x)/wide)**2+(j+.5-y)**2;if(q<r*r){const v=power*(1-sqrt(q)/r)**1.7,o=j*W+i;if(v>glow[o])glow[o]=v;}}
  };
  const trail=(x,y,X,Y,k,shade)=>{const L=max(1,ceil(max(abs(X-x),abs(Y-y))));for(let i=0;i<=L;i++)put(mix(x,X,i/L),mix(y,Y,i/L),shade(i/L),k*(1-i/L*.6));};
  // a turning star of light: four long rays that taper, four short ones
  const glint=(x,y,L,a,A,B,k=1)=>{
    if(L<1.5)return;
    for(let r=0;r<8;r++){const q=r&1,l=q?L*.4:L,c=cos(a+r*TAU/8),s=sin(a+r*TAU/8);for(let d=0;d<=l;d+=.7){const u=d/l,w=(q?.9:1.9)*(1-u)*min(1,L/12);for(let e=-w;e<=w;e+=.7)put(x+c*d-s*e,y+s*d+c*e,u<.45?A:B,k*(1-u*.4));}}
    shine(x,y,6+L*1.5,.8*k);
  };
  // fills a shape row by row; `pick` gives the colour of a cell, or 0
  const poly=(P,pick)=>{
    let a=1e9,b=-1e9;for(const p of P){a=min(a,p[1]);b=max(b,p[1]);}
    for(let y=max(0,ceil(a-.5));y<=min(H-1,floor(b-.5));y++){
      const X=[];for(let i=0,j=P.length-1;i<P.length;j=i++){const p=P[i],q=P[j];if(p[1]>y+.5!==q[1]>y+.5)X.push(p[0]+(y+.5-p[1])*(q[0]-p[0])/(q[1]-p[1]));}
      X.sort((p,q)=>p-q);for(let k=0;k+1<X.length;k+=2)for(let x=max(0,ceil(X[k]-.5));x<=min(W-1,ceil(X[k+1]-.5)-1);x++){const c=pick(x,y);if(c)ink[y*W+x]=c;}
    }
  };
  if(t<BURST){
    // the pane, and what is mirrored in it: broad slanting bands that keep their place while the glass moves
    const clear=1-smooth(29,37,t),low=brink(t,W/2),bright=1-smooth(26,34,t),run=W*min(1.2,t/24)*1.1-30;
    for(let x=0;x<W;x++){
      const b=brink(t,x),m=min(H,ceil(b-.5)),k=max(0,1-abs(x-run)/60);
      for(let y=0;y<m;y++){
        const o=y*W+x,e=b-y-.5;
        if(e<9&&bright>.04){const v=(e<1.6?6.2+k*1.5:e<3.4?5:e<5.4?3.2:e<7.6?2:.9)*(.25+.75*bright);ink[o]=v<.7?black:GLASS[clamp(round(v),0,7)];if(e<4)glow[o]=.5*bright;continue;}
        const w=x*.82+(y-low*.45)*1.0+60,s=((w%420)+420)%420;
        ink[o]=clear>.05&&(s<64||s>84&&s<94||s>106&&s<110)&&s*1.2<130*clear+20?GLASS[clear>.55&&s>84&&s<94?1:0]:black;
      }
      // it throws light on what is still to be seen under it
      if(bright>0)for(let y=max(0,m);y<min(H,m+34);y++)glow[y*W+x]=.55*bright*(1-(y-m)/34)**2*(.6+.7*k);
    }
    if(t<24&&run>0&&run<W)glint(run,brink(t,run)-1,22,t*.05,GLASS[7],GLASS[4]);
    // the corner that strikes, and the slap that runs along to the other one
    for(const [i,[at,v]] of HOPS.entries()){const g=t-at;if(g<0||g>8||i>1)continue;const x=W*(1-min(1,g/3.4));shine(x,H-4,120,(i?.4:.95)*(1-g/8),1.7);if(g<5&&!i)glint(clamp(x,14,W-14),H-6,44*(1-g/5),.2+g*.1,GLASS[7],GLASS[5]);}
    if(t>=BLOW){
      // pieces that have come loose lean a little, and take the light differently
      const give=[0,.45,1].reduce((a,b,i)=>t>=GOES[i][0]+1.4?b:a,0);
      if(give>0)for(const p of P.pieces)poly(p.at,(x,y)=>p.tint*give>.52&&hypot(x-P.ix,y-P.iy)<(give<1?230:900)?GLASS[p.tint*give>.86?1:0]:black);
      const flare=smooth(BURST-3,BURST-.4,t);
      for(const [x,y,T] of P.cracks){const a=t-T;if(a<0)continue;put(x+2,y+2,GLASS[1]);put(x+1,y+1,GLASS[a<3?4:2]);}
      for(const [x,y,T] of P.cracks){const a=t-T;if(a<0)continue;put(x,y,GLASS[flare>.4||a<1.3?7:a<4?6:a<7?5:4]);if(flare>.4||a<.9)put(x+1,y,GLASS[6]);if((x+y*3&7)===0&&(a<5||flare>0))shine(x,y,9,max(.55*(1-a/5),.6*flare));}
      const g=t-BLOW;if(g<8){glint(P.ix,P.iy,74*(1-g/8)**1.4,.3+g*.03,GLASS[7],GLASS[5]);shine(P.ix,P.iy,140,.95*(1-g/8));}
      for(const [at] of GOES.slice(1)){const h=t-at;if(h>=0&&h<4)shine(P.ix,P.iy,210,.55*(1-h/4));}
      for(const p of P.winks){const w=t-p.at;if(w>=0&&w<6)glint(p.x,p.y,p.s*sin((w+.6)/6.6*PI),p.ph+w*.1,GLASS[7],GLASS[5]);}
    }
  }else{
    for(const p of P.pieces)if(t<p.T){const v=smooth(p.T-4,p.T,t);poly(p.at,()=>p.tint>.86?GLASS[1]:p.tint>.52?GLASS[0]:black);for(let i=0,j=p.at.length-1;i<p.at.length;j=i++)trail(p.at[j][0],p.at[j][1],p.at[i][0],p.at[i][1],1,()=>GLASS[v>.6?7:v>.2?6:5]);}
    const stars=[];
    for(const p of P.pieces.filter(p=>t>=p.T).sort((a,b)=>a.near-b.near)){
      const g=t-p.T,x=p.x+p.vx*g,y=p.y+p.vy*g+p.g*g*g,big=max(.35,1+p.near*g);if(y-p.r*big-12>H)continue;
      // it turns over on an axis in its own plane, and round in the picture
      const f=p.flip*g,c=cos(f),s=sin(f),ca=cos(p.axis),sa=sin(p.axis),r=p.turn*g,cr=cos(r),sr=sin(r);
      const spot=([X,Y])=>{const u=X*ca+Y*sa,v=(Y*ca-X*sa)*c,a=u*ca-v*sa,b=u*sa+v*ca;return [x+(a*cr-b*sr)*big,y+(a*sr+b*cr)*big];};
      const pts=p.own.map(spot),nx=(sa*s)*cr+(ca*s)*sr,ny=(sa*s)*sr-(ca*s)*cr,l=abs(-.46*nx-.56*ny+.69*c),thick=clamp(3+p.r*.035,3,8)*big,dx=nx*thick*sign(c||1),dy=ny*thick*sign(c||1),edgy=abs(c)<.2;
      poly(pts.map(([a,b])=>[a+dx,b+dy]),()=>GLASS[edgy?5:l>.8?4:3]);poly(pts.map(([a,b])=>[a+dx*.5,b+dy*.5]),()=>GLASS[edgy?7:5]);
      // the face: dark, with a band of mirrored light that slides across as it turns
      const base=edgy?5:.2+2.3*l**4+(p.tint>.6?.5:0);
      poly(pts,(X,Y)=>{const w=((X-x)*.8+(Y-y)*.62)/big+f*90+p.mirror,m=((w%170)+170)%170,v=base+(m<30?1.5*l:m>42&&m<48?1.2*l:0);return v<.55?black:GLASS[clamp(round(v)-(v<1.5?1:0),0,6)];});
      for(let i=0,j=pts.length-1;i<pts.length;j=i++){const a=pts[j],b=pts[i],ex=b[0]-a[0],ey=b[1]-a[1],L=hypot(ex,ey);if(L<1)continue;const k=(-ey*.6+ex*-.8)/L*sign(c||1),lit=abs(k)*(.5+.5*l);trail(a[0],a[1],b[0],b[1],1,()=>GLASS[edgy||lit>.62?7:lit>.36?6:4]);}
      if(p.r<150)shine(x,y,min(70,p.r*1.2+14)*big,.34*l+(edgy?.3:0));
      if(p.star&&edgy&&y<H)stars.push([x,y,min(34,10+p.r*.3)]);
    }
    for(const [x,y,s] of stars)glint(x,y,s,t*.1,GLASS[7],GLASS[5]);
    const g=t-BURST;if(g<11){shine(P.ix,P.iy,290,.95*(1-g/11));if(g<5)glint(P.ix,P.iy,90*(1-g/5),.5,GLASS[7],GLASS[5]);}
  }
  // splinters: small three-cornered ones that spin and flash
  for(const p of P.bits){
    const g=t-p.at;if(g<0||g>=p.life||t>81)continue;
    const s=(1-exp(-g*.05))/.05,x=p.x+p.vx*s,y=p.y+p.vy*s+.55*g*g;if(y>H+8)continue;
    const a=p.ph+p.turn*g,f=abs(cos(a*1.7)),z=p.s*(1-(g/p.life)**3);
    if(z<2.6){put(x,y,GLASS[f>.6?7:p.ink]);put(x-p.vx*.15,y-p.vy*.15,GLASS[4],.8);continue;}
    poly([0,2.3,4].map((b,i)=>[x+cos(a+b)*z*(i?1:1.5),y+sin(a+b)*z*(.35+.65*f)]),()=>GLASS[f>.75?7:f>.4?p.ink:3]);if(f>.85)shine(x,y,10,.4);
  }
  for(let o=0;o<glow.length;o++){const v=min(1,glow[o]);if(v>.01)out.light[o]=round(LAMP[0]*v)|round(LAMP[1]*v)<<8|round(LAMP[2]*v)<<16;}
  return out;
}
