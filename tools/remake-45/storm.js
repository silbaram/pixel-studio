// A second drawing of weather/storm, twice as fine, from its own code: nothing is scaled up from the old frames.
// Kept from the original: rain at two depths under a rolling cloud deck; the leader that feels its way down, the strike and the
// second strike three tenths of a second later, the sheet lightning with its crawler on the left, the far flickers, all at their
// old moments and places; the blue-black of the clouds, violet and pale blue fire; the wet floor; three hundred frames that join.
// There is no sky painted behind it.
// New: one thing leads to the next. The discharge first creeps through the inside of the cloud, seen only as rolls that light up
// from within one after the other, until it reaches the place where it breaks out. The leader comes down in steps and tries
// several ways; light runs back up the one that touched the water. The second strike takes that same way, without the others.
// Every drop makes its ring where and when it lands; the rings tilt the water, and it is the tilted water that glints in the
// flash and breaks up the image of the bolt.
import {clamp,dice,grain,keep,mix,smooth} from '../remake-1/relief-forge.js';
import {over,ramp} from '../remake-2/quiet-ink.js';

const W=640,H=360,LOOP=300,{sin,cos,floor,ceil,round,min,max,abs,sqrt,exp,hypot,atan2,PI}=Math,TAU=PI*2;
const wrap=(v,m)=>((v%m)+m)%m;
const CLOUD=ramp('#09080f #0e0d17 #121120 #161528 #1b1a30 #212038 #262541 #2f3150 #363a5c #434c74 #4f5d8c #6376aa #7790c6 #9cb3e2 #c2d6ff #e6f0ff'),BOLT=ramp('#2a1a6e #4835c2 #6a6cff #78b8ff #c6ebff #ffffff');

// ---- when: the cloud stirs, the leader leaves it, the strike, the second strike, sheet lightning, far flickers
const STIR=58,LEAD=78,HIT=90,AGAIN=99,SHEET=192,FAR=258,FAR2=27;
const RX=444,RY=62,GX=424,GY=346,SHORE=328;
const ONE=[.7,1,.72,.86,.5,.42,.3,.22,.15],TWO=[.86,.8,.6,.66,.42,.33,.25,.18,.13,.09,.05];
const flashAt=t=>{const a=t-HIT,b=t-AGAIN;return b>=0?TWO[b]??0:a>=0?ONE[a]??0:0;};
const hump=(a,at,w)=>exp(-(((a-at)/w)**2)),blink=(a,k)=>a<-3||a>14?0:k*(hump(a,2,1.6)+.65*hump(a,6.5,2));
const sheetAt=a=>a<-4||a>34?0:min(1,.7*hump(a,2.4,1.7)+hump(a,9,3)+(a>9?.55*exp(-(a-9)/7):0));

// ---- a way for lightning: it wanders off its heading and is drawn back to the line, so that it comes in straight at its end;
// short steps, no sharp turns
function wander(q,x0,y0,x1,y1,wild,step=6){
  const pts=[[x0,y0]],main=atan2(y1-y0,x1-x0),mx=cos(main),my=sin(main);let x=x0,y=y0,off=q.in(-.4,.4),n=0,h=main+off;
  while(n++<140){
    const dx=x1-x,dy=y1-y,d=hypot(dx,dy);if(dx*mx+dy*my<step*1.4)break;
    off=clamp(off*.72+q.in(-wild,wild),-1.05,1.05)*min(1,d/34);const a=main+atan2((dy*mx-dx*my)*1.9,max(5,dx*mx+dy*my))+off,l=step*q.in(.6,1.35);h+=clamp(a-h,-.8,.8);x+=cos(h)*l;y+=sin(h)*l;pts.push([x,y]);
  }
  pts.push([x1,y1]);return pts;
}
const plan=keep(seed=>{
  const q=dice(seed*41,1),trunk=wander(q,RX,RY-10,GX,GY,.62),ways=[{pts:trunk,w:1,from:0,root:0}],N=trunk.length;
  // the ways that lead nowhere
  const fork=(pts,i,len,w,side,from,root)=>{const [ax,ay]=pts[i],[bx,by]=pts[min(pts.length-1,i+3)],a=atan2(by-ay,bx-ax)+side*q.in(.55,.95),b=wander(q,ax,ay,ax+cos(a)*len,min(ay+abs(sin(a))*len+len*.25,H-40),.7,5);ways.push({pts:b,w,from,root});return b;};
  let side=q()<.5?-1:1;
  for(const u of [.13,.24,.36,.47,.6,.73]){const i=floor((u+q.in(-.03,.03))*N),b=fork(trunk,i,q.in(62,118)*(1.1-u*.7),q.in(.42,.62),side,i,i);side=-side;if(b.length>7){const k=floor(b.length*q.in(.35,.6));fork(b,k,q.in(22,44)*(1.1-u*.6),.26,q()<.5?-1:1,i+k/.62,i);}}
  // the way the discharge comes through the cloud, from far inside, and the crawler under the deck
  const inside=wander(q,214,34,RX,RY-10,.5,9),crawl=[{pts:wander(q,18,66,272,70,.5,6),w:1,from:0}];
  for(let k=0;k<6;k++){const p=crawl[0].pts,i=floor(p.length*(.12+.14*k)),[x,y]=p[i],a=q.in(.25,.95)*(k%3===2?-1:1);crawl.push({pts:wander(q,x,y,x+cos(a)*q.in(34,70),y+sin(a)*q.in(26,52),.6,5),w:q.in(.35,.6),from:i});}
  return {
    ways,N,inside,crawl,u:q()*256,
    // rolls of cloud: each pushes down out of the deck, turns over and is drawn in again on its own clock
    rolls:Array.from({length:92},(_,i)=>{const row=i%3,big=[1,.72,.5][row];return {row,x:q.in(-140,W+140),y:[20,46,68][row]+q.in(-9,9),r:q.in(30,52)*big,flat:q.in(.62,.85),v:q.in(.8,1.1)*[1,.67,.42][row],born:floor(q()*LOOP),life:q.in(150,255),z:[40,20,0][row]+q.in(-6,6),turn:q.in(-.5,.5)};}),
    near:Array.from({length:104},(_,i)=>({m:30+floor(q()*9),p:q(),s:i*17})),far:Array.from({length:300},(_,i)=>({m:22+floor(q()*7),p:q(),s:i*13+7})),
    spray:Array.from({length:74},(_,i)=>{const a=-PI/2+q.in(-1.25,1.25),v=q.in(2.4,11.5)*(i<54?1:.72);return {late:i<54?0:AGAIN-HIT,vx:cos(a)*v,vy:sin(a)*v,slow:q.in(9,22),life:q.in(8,26)};}),
    steam:Array.from({length:26},()=>({side:q()<.5?-1:1,v:q.in(1,4.6),up:q.in(.12,.6),slow:q.in(8,18),r:q.in(3,7),late:q.in(0,11),life:q.in(24,48)})),
  };
});
// a number that belongs to one fall of one drop
const lot=(a,b)=>{let h=Math.imul(a+1,0x9e3779b1)^Math.imul(b+7,0x85ebca6b);h=Math.imul(h^h>>>15,0x2c1b3c6d);h=Math.imul(h^h>>>12,0x297a2d39);return ((h^h>>>15)>>>0)/4294967296;};

// the shape of a ring across its front
const WAVE=Float32Array.from({length:240},(_,i)=>{const q=i/50-2.7;return -q*exp(-q*q*.8)+.5*(q+1.7)*exp(-((q+1.7)**2)*1.4);});

// ---- trays: the deck in squares of two, the bolt, the tilt of the water
const DW=W/2+20,DH=66,deep=new Float32Array(DW*DH),nx=new Float32Array(DW*DH),ny=new Float32Array(DW*DH),mass=new Float32Array(DW*DH),shone=new Float32Array(DW*DH),fire=new Float32Array(W*H),tx=new Float32Array(W*(H-SHORE)),ty=new Float32Array(W*(H-SHORE));

export function render(n,seed=5){
  const f={w:W,h:H,color:new Uint32Array(W*H),light:new Uint32Array(W*H)},t=wrap(floor(n),LOOP),P=plan(seed),turn=TAU*t/LOOP;
  const flash=flashAt(t),lead=t>=LEAD&&t<HIT?(t-LEAD+1)/(HIT-LEAD):0,sheet=sheetAt(t-SHEET);
  const add=(o,r,g,b)=>{const l=f.light[o];f.light[o]=min(26,(l&255)+round(r))|min(40,(l>>8&255)+round(g))<<8|min(86,(l>>16)+round(b))<<16;};
  const put=(x,y,c,a)=>{x=floor(x);y=floor(y);if(x>=0&&y>=0&&x<W&&y<H&&a>.02)over(f.color,y*W+x,c,min(1,a));};
  // where light is, how strong, how far it reaches, and how deep in the cloud it stands
  const lamps=[],lamp=(x,y,r,k,z)=>{if(k>.015)lamps.push([x,y,r,k,z]);};
  if(t>=STIR&&t<HIT+2){
    // the discharge inside: it halts, gathers and jumps on; behind it the way dims
    const p=P.inside,go=min(1,(t-STIR)/(LEAD+1-STIR)),head=min(1,floor(go*7)/7+.143*smooth(.5,1,go*7%1));
    for(let k=0;k<5;k++){const u=max(0,head-k*.11);if(k&&!u)continue;const [x,y]=p[min(p.length-1,floor(u*p.length))],age=k*3+(go*7%1)*3;lamp(x,y,112-k*10,(1.05*exp(-age/5)+.12)*(.88+.12*sin(t*2.6+k*2))*smooth(STIR-1,STIR+5,t)*smooth(HIT+2,HIT-3,t),14);}
  }
  lamp(RX,RY-6,250,flash*.95+lead*.2,8);lamp(RX-70,RY-22,150,flash*.5,24);lamp(RX+84,RY-26,140,flash*.4,26);
  lamp(128,48,270,sheet*1.05,10);lamp(214,34,150,.8*sheetAt(t-SHEET-5),22);lamp(576,26,130,blink(t-FAR,.55),20);lamp(240,18,120,blink(t-FAR2,.42),24);

  // ---- far rain, and where its drops touch the far water
  const lean=(x,t)=>.4+.09*sin(turn*2+x*.006)+.05*sin(turn*3-x*.011+2);
  const glare=(x,y)=>{let v=0;if(flash>0)v+=flash*max(0,1-abs(x-GX-(y-GY)*-.07)/330)**1.6;if(sheet>0)v+=.5*sheet*max(0,1-hypot(x-128,(y-60)*1.1)/300);return min(1,v);};
  tx.fill(0);ty.fill(0);
  // a ring on the water: seen flat, steepest at its front, weaker as it widens
  const ring=(x,y,age,life,big)=>{
    const u=age/life;if(u>=1||u<0)return;const r=1+big*u**.7,flat=.2+.16*(y-SHORE)/32,wide=1.1+1.5*u*sqrt(big/12),k=(1-u)**1.4,e=r+wide*2,out=e*e,inn=max(0,r-wide*2.6)**2;
    for(let j=max(SHORE,ceil(y-e*flat));j<=min(H-1,y+e*flat);j++)for(let i=max(0,ceil(x-e));i<=min(W-1,x+e);i++){const dx=i+.5-x,dy=(j+.5-y)/flat,l=dx*dx+dy*dy;if(l>out||l<inn)continue;const d=sqrt(l)+.01,s=k*WAVE[((d-r)/wide+2.7)*50|0],o=(j-SHORE)*W+i;tx[o]+=s*dx/d;ty[o]+=s*dy/d;}
  };
  for(const d of P.far){
    const s=t/LOOP*d.m+d.p,k=floor(s),u=s-k,fall=j=>{const id=wrap(k-j,d.m);return [lot(d.s,id*3)*(W+190)-20,SHORE+2+lot(d.s,id*3+1)*8];};
    const [x1,y1]=fall(0),g=lean(x1,t)*.92,y=mix(64,y1,u),x=x1-g*(y1-y),L=6+3*lot(d.s,99),v=glare(x,y),c=CLOUD[clamp(round(9+4*v+lot(d.s,5)*1.6),0,15)];
    for(let i=0;i<=L;i++)put(x-g*i,y-i,c,(.2+.42*(1-i/L))*(1+.6*v)*smooth(64,104,y-i));
    const [x2,y2]=fall(1);ring(x2,y2,u*LOOP/d.m,9,4);
  }

  // ---- the deck: rolls heaped in a tray, each before the ones behind it, then looked up a little aside
  const hot=lamps.length>0;deep.fill(-99);mass.fill(0);nx.fill(0);ny.fill(0);
  for(const b of P.rolls){
    const age=wrap(t-b.born,LOOP);if(age>=b.life)continue;const u=age/b.life,g=sin(PI*u)**.7,r=b.r*(.55+.45*g),x=(b.x+b.v*(age-b.life/2))/2+8,y=(b.y-26*(1-g)+3*sin(age*.03+b.born))/2,rx=r/2*1.25,ry=r/2*b.flat;if(g<.03)continue;
    const cs=cos(b.turn+age*.004),sn=sin(b.turn+age*.004);
    for(let j=max(0,ceil(y-ry));j<=min(DH-1,y+ry);j++)for(let i=max(0,ceil(x-rx));i<=min(DW-1,x+rx);i++){
      const dx=(i-x)/rx,dy=(j-y)/ry,e=1-dx*dx-dy*dy;if(e<=0)continue;const z=sqrt(e),o=j*DW+i,d=b.z+z*r*.5-26*(1-g);mass[o]=max(mass[o],min(1,z*1.5)*smooth(0,.25,g));
      const w=clamp(.5+(d-deep[o])/7);if(w<=0)continue;deep[o]=max(deep[o],d);nx[o]+=(dx*cs-dy*sn*.3-nx[o])*w;ny[o]+=(dy*cs+dx*sn*.3-ny[o])*w;
    }
  }
  // what stands before a lamp is lit through where it is thin and stays dark where it is thick; what is behind is lit on its face
  if(hot)for(let j=0,o=0;j<DH;j++)for(let i=0;i<DW;i++,o++){
    const x=(i-8)*2,y=j*2,m=mass[o],w=min(1,m*1.6),d=m>.05?max(-14,deep[o]):-14,thin=1-w*(1-nx[o]**2-ny[o]**2);let v=0;
    for(const [lx,ly,r,k,z] of lamps){const dx=lx-x,dy=(ly-y)*1.25,e=sqrt(dx*dx+dy*dy)/r;if(e<1)v+=(1-e)*(1-e)*k*1.08*mix(.4+.95*max(0,w*(nx[o]*dx+ny[o]*dy)/(e*r+1)+.3),.1+.95*thin*thin,smooth(z-7,z+9,d));}
    shone[o]=v;
  }
  const go=256*t/LOOP,rise=12*sin(turn),sink=P.u+9*cos(turn),under=x=>70+15*exp(-(((x-400)/190)**2))+15*(grain(x*.42+P.u,rise+40)-.5)+9*(grain(x*1.5-go+P.u,90+9*cos(turn))-.5);
  for(let x=0;x<W;x++){
    const edge=under(x),down=min(122,ceil(edge+24));
    for(let y=0;y<down;y++){
      const a=grain(x*.9-go+P.u,y*1.3+rise)-.5,b=grain(x*2.9-go*2,y*3.3+sink)-.5,X=(x+a*20+b*7)/2+8,Y=max(0,(y+a*12+b*7)/2),i=clamp(floor(X),0,DW-2),j=min(DH-2,floor(Y)),fx=clamp(X-i),fy=clamp(Y-j),o=j*DW+i,p=y*W+x;
      const c0=(1-fx)*(1-fy),c1=fx*(1-fy),c2=(1-fx)*fy,c3=fx*fy,at=A=>A[o]*c0+A[o+1]*c1+A[o+DW]*c2+A[o+DW+1]*c3;
      const m=at(mass),body=max(m,smooth(edge+3,edge-9,y+b*16));if(body<.14)continue;
      // by night: round dark bellies, each with a pale lower rim, a dark crease where the next one begins
      const w=min(1,m*1.6),NY=at(ny)*w,NX=at(nx)*w,low=smooth(10,100,y),rim=smooth(.3,.95,NY)*smooth(1.02,.9,NX*NX+NY*NY);
      let q=1.5+1.7*low+3.9*rim+1.2*max(0,NY)-1.5*max(0,-NY)-1.1*(1-w)+1.3*b+1.4*a+.5*NX;
      let lk=0;if(hot){lk=min(1.1,at(shone)*(1+.5*b));q+=lk*(10+1.5*rim);}
      over(f.color,p,q>14.4?BOLT[4]:CLOUD[clamp(round(q),0,14)],body>.62?1:floor(body*9)/8*.86);if(lk>.05){const v=floor(lk*10+.5)/10;add(p,9*v,15*v,42*v);}
    }
  }

  // ---- near rain: where it lands it makes rings and crowns
  const crowns=[],near=[];
  for(const d of P.near){
    const s=t/LOOP*d.m+d.p,k=floor(s),u=s-k,T=LOOP/d.m,fall=j=>{const id=wrap(k-j,d.m);return [lot(d.s+9000,id*3)*(W+220)-30,SHORE+8+lot(d.s+9000,id*3+1)**.8*24,lot(d.s+9000,id*3+2)];};
    const [x1,y1,z]=fall(0),big=(y1-SHORE)/32,g=lean(x1,t-u*T+T),y=mix(-46,y1,u*(.93+.07*u)),x=x1-g*(y1-y),L=(15+13*z)*(.6+.5*big),v=glare(x,y);
    near.push(()=>{for(let i=0;i<=L;i++){const w=1-i/L;put(x-g*i,y-i,i<2?CLOUD[clamp(round(13+2*v),0,15)]:v>.35?BOLT[w>.5?4:3]:CLOUD[w>.55?12:10],(.16+.66*w)*(.75+.25*big+.3*v));}});
    for(let j=1;j<4;j++){const [x2,y2,z2]=fall(j),age=(u+j-1)*T,b=(y2-SHORE)/32;ring(x2,y2,age,23,8+15*b*(.7+.5*z2));if(age<8&&b>.35)crowns.push([x2,y2,age,b,z2]);}
  }
  const hit=t-HIT;if(hit>=0&&hit<46){ring(GX,GY,hit,46,120);if(hit>4)ring(GX,GY,hit-4,40,84);}if(t>=AGAIN&&t<AGAIN+44)ring(GX,GY,t-AGAIN,44,104);

  // ---- the water: the cloud above and the bolt in it, as far as the rings let them stand
  const P0=P.ways[0].pts,img=y=>{const h=2*GY-y;for(let i=P0.length-1;i>0;i--)if(P0[i-1][1]<=h)return mix(P0[i][0],P0[i-1][0],clamp((P0[i][1]-h)/((P0[i][1]-P0[i-1][1])||1)));return GX;};
  for(let y=SHORE;y<H;y++){
    const r=(y-SHORE)/(H-SHORE),cx=y>GY?img(y):GX,fade=1-abs(y-GY)/60;
    for(let x=0;x<W;x++){
      const o=(y-SHORE)*W+x,p=y*W+x,swell=grain(x*.7+go,y*4.6+rise)-.5,sx=tx[o]+swell*.35,sy=ty[o]+(grain(x*1.1-go,y*6+P.u)-.5)*.4;
      const a=smooth(0,.42,r+.2*swell)*(.62+.16*r);if(a<=.02)continue;
      let q=3.1+2.2*r+7.4*sy*(.6+.4*r)+1.6*sx+1.4*swell,k=0;
      for(const [lx,ly,lr,lk] of lamps){const d=1-abs(lx+sx*46-x)/(lr*.95);if(d>0)k+=lk*d*d*(.42+.9*max(0,-sy+.12));}
      if(flash>0){
        // light from the stem: a wide road that only tilted water carries, and the image under the foot of the bolt
        const dx=x-GX,dz=(y-GY)*4,dist=sqrt(dx*dx+dz*dz),to=-(sx*dx+sy*(y-GY)*4)/(dist+6);k+=flash*max(0,1-dist/330)*(.14+1.9*max(0,to));
        const off=abs(x+sx*17-cx)+max(0,GY-y)*7;if(off<7)k+=flash*1.35*(1-off/7)*fade;
      }
      q+=k*8.4;const c=q>14.6?BOLT[k>1.3?5:4]:CLOUD[clamp(round(q),0,15)];over(f.color,p,c,min(1,a+k*.4));if(k>.08){const v=min(1,floor(k*9+.5)/9);add(p,7*v*a,13*v*a,38*v*a);}
    }
  }

  // ---- lightning: every way is laid down as a field of heat, so that crossings and bends stay round
  let bx0=W,bx1=0,by0=H,by1=0;
  const lay=(ax,ay,bx,by,r,k)=>{
    const dx=bx-ax,dy=by-ay,l=dx*dx+dy*dy||1,R=r*3.4,i0=max(0,floor(min(ax,bx)-R)),i1=min(W-1,ceil(max(ax,bx)+R)),j0=max(0,floor(min(ay,by)-R)),j1=min(H-1,ceil(max(ay,by)+R));bx0=min(bx0,i0);bx1=max(bx1,i1);by0=min(by0,j0);by1=max(by1,j1);
    for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){const u=clamp(((i+.5-ax)*dx+(j+.5-ay)*dy)/l),ex=i+.5-ax-dx*u,ey=j+.5-ay-dy*u,d=sqrt(ex*ex+ey*ey)/r;if(d>=3.4)continue;const v=k*(d<1?1:d<2?.62-.12*(d-1):.42*(1-(d-2)/1.4)),o=j*W+i;if(v>fire[o])fire[o]=v;}
  };
  const shake=(p,i)=>.55*sin(i*2.1+t*2.3+p*3);
  if(t>=LEAD&&t<HIT){
    // it comes down in steps, tries its side ways, and the one that will touch goes ahead
    const T=(t-LEAD+1)/(HIT-LEAD),reach=P.N*(floor(T*6)/6*.72+.28*T)**1.2;
    P.ways.forEach((w,p)=>{const R=(reach-w.from)*(p?.62:1);for(let i=0;i<w.pts.length-1&&i<R;i++){const near=exp(-(R-i)/4),old=.34+.62*near;lay(...w.pts[i],...w.pts[i+1],p?.55:.8,old*(p?.72:1));}});
    // the water answers with a short thread of its own
    if(T>.72)for(let i=0;i<3+9*(T-.72);i++)lay(GX+shake(1,i),GY-i*2.6,GX+shake(1,i+1),GY-i*2.6-2.6,.55,.6);
  }else if(t>=HIT&&t<HIT+34){
    const again=t>=AGAIN,a=t-(again?AGAIN:HIT),k=flash;
    P.ways.forEach((w,p)=>{
      if(again&&p)return;const last=w.pts.length-1,sway=min(1,max(0,t-AGAIN-6)/16);
      for(let i=0;i<last;i++){
        // in its first frame the light has only run up from the water to half its height; the side ways take fire from the stem
        const up=1-i/last;let v=p?k*(1-.55*i/last)*exp(-a/3.2)*(w.w+.42):k;if(!again&&!a)v*=p?(w.root/P.N>.5?.8:0):up<.62?1:max(.25,1-(up-.62)*4);
        // afterwards the way itself glows on, breaks into beads and drifts off
        const cool=t-AGAIN-5,bead=again&&!p&&cool>0?exp(-cool/7)*(.35+.65*smooth(.4,.66,grain(i*9+P.u,40))):!again&&!p?.3:0;v=max(v,bead*.62);if(v<.06)continue;
        const [ax,ay]=w.pts[i],[bx,by]=w.pts[i+1],s=sway*sway*7,d=j=>s*(grain(j*6,P.u+9)-.3);lay(ax+d(i),ay,bx+d(i+1),by,(p?.5+.75*w.w*(1-.5*i/last):.75+1.25*v)*(again&&!p?.94:1),v);
      }
    });
  }
  const c0=t-SHEET-6;
  if(c0>=0&&c0<20)P.crawl.forEach((w,p)=>{const R=(P.crawl[0].pts.length*smooth(-1,6,c0)-w.from)*(p?.8:1);for(let i=0;i<w.pts.length-1&&i<R;i++){const v=min(1,.45+.6*exp(-(R-i)/6))*exp(-max(0,c0-5)/4.5)*(p?w.w+.2:1);if(v>.06)lay(...w.pts[i],...w.pts[i+1],p?.6:.75+.4*v,v);}});
  for(let y=by0;y<=by1;y++)for(let x=bx0;x<=bx1;x++){
    const o=y*W+x,v=fire[o];if(!v)continue;fire[o]=0;
    // it goes up into the cloud, it does not start on it
    const e=v*(y<RY+34&&t<SHEET?smooth(RY-14,RY+34,y+14*(grain(x*2,y*2)-.5)):1);if(e<.05)continue;
    over(f.color,o,BOLT[e>.8?5:e>.52?4:e>.34?3:e>.2?2:1],e>.52?1:e>.34?.85:.2+e*1.5);add(o,8*e,16*e,50*e);
  }
  // the air around the stem
  if(flash>.04){const p=P.ways[0].pts;let i=0;for(let y=RY+20;y<GY;y++){while(i<p.length-2&&p[i+1][1]<y)i++;const [ax,ay]=p[i],[bx,by]=p[i+1],cx=mix(ax,bx,clamp((y-ay)/((by-ay)||1)));for(let x=max(0,floor(cx-96));x<=min(W-1,cx+96);x++){const d=1-abs(x-cx)/96,v=floor((d*d*.55+.45*d**7)*flash*14+.5)/14;if(v>0)add(y*W+x,11*v,17*v,46*v);}}}

  // ---- in front of it all, the near rain and its crowns
  for(const draw of near)draw();
  for(const [x,y,age,b,z] of crowns){
    const v=glare(x,y),h=(2.2+5.2*b)*(.7+.5*z),u=age/8,N=b>.6?5:3,c=v>.3?BOLT[4]:CLOUD[12],e=CLOUD[v>.3?13:10];
    for(let i=0;i<N;i++){const a=(i+.5)/N*2-1,r=(1+4.4*b*u)*a,up=h*(4*u*(1-u))*(1-.45*a*a)*(.8+.4*lot(floor(x*7),i));put(x+r,y-up,c,.95*(1-u*u));if(u<.7)put(x+r*.8,y-up*.5,e,.7-u*.8);}
    if(age<2)put(x,y,CLOUD[14],.9);
  }

  // ---- where it strikes: the water is thrown up, steam is driven out along it
  if(hit>=0&&hit<62){
    for(const s of P.steam){const g=hit-s.late;if(g<0||g>s.life)continue;const u=g/s.life,x=GX+s.side*(3+s.v*s.slow*(1-exp(-g/s.slow))),y=GY-2-s.up*g,r=s.r*(.6+1.1*sqrt(u)),v=min(1,flash*1.1+.16);for(let j=-ceil(r);j<=r;j++)for(let i=-ceil(r*1.5);i<=r*1.5;i++){const d=1-(i/1.5)**2/(r*r)-j*j/(r*r)-.9*(grain((x+i)*5,(y+j)*6-hit*1.5)-.35);if(d>0)put(x+i,y+j,CLOUD[clamp(round(8+5*v-(j>0?1.5:0)),0,15)],min(.5,d*.8)*(1-u)**1.3);}}
    for(const s of P.spray){
      const g=hit-s.late;if(g<0||g>s.life)continue;const at=z=>{const k=s.slow*(1-exp(-z/s.slow));return [GX+s.vx*k,GY-2+s.vy*k+.17*z*z];},[x,y]=at(g),[ax,ay]=at(max(0,g-1));if(y>GY+5)continue;const old=g/s.life,m=ceil(max(abs(x-ax),abs(y-ay)));
      for(let i=0;i<=m;i++){const w=m?i/m:1;put(ax+(x-ax)*w,ay+(y-ay)*w,BOLT[old<.25&&w>.6?5:old<.5?4:old<.75?3:2],(.3+.7*w)*(1-old**2));}
    }
    if(flash>.1){const r=2.5+4.5*flash;for(let j=-ceil(r*.6);j<=r*.4;j++)for(let i=-ceil(r*1.5);i<=r*1.5;i++){const d=1-(i/1.5)**2/(r*r)-(j/.55)**2/(r*r)+.5*(grain(i*9+t*31,j*9)-.5);if(d>0)put(GX+i,GY+j-1,BOLT[d>.55?5:4],min(1,d*2.2));}}
  }
  return f;
}
