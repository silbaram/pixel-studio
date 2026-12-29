// A second drawing of critters/flying-skull, twice as fine, from its own code: nothing is scaled up from the old frames.
// Kept from the original: the cracked bone skull that bobs over a warm floor in 72 frames, the two bursts of chatter and
// the wide gape with its breath of fire, burning eyes, the fire on its crown, puffs, embers, smoke, sparks that skip on
// the floor, the colours, and a loop that other seeds enter elsewhere.
// New: the skull is a solid. Brow, cheekbones, sockets, nose and teeth are cut in the round, it turns a little as it
// sways, and the jaw is a bone of its own that swings on its hinges below the ears. The eyes burn deep in the sockets.
// Things have their own weight: flame leaps and tears off, embers wander, sparks fall and bounce, smoke swells slowly
// and is lit from below.
import {clamp,dice,grain,keep,mix,smooth} from '../remake-1/relief-forge.js';
import {dot,over,ramp} from '../remake-2/quiet-ink.js';

const W=192,H=264,OX=96,OY=240,T=72,HIGH=80,{sin,cos,floor,ceil,round,min,max,abs,sqrt,hypot,exp,imul,PI}=Math,TAU=PI*2;
const FIRE=ramp('#4a1712 #8a1f17 #c9281f #f2561d #ff8a2a #ffa632 #ffc23d #ffd253 #ffe26b #fff3a6 #fffbe0'),BONE=ramp('#1a1114 #2b1c1e #3e2b2a #553e37 #6b5144 #856a55 #9e8467 #b69e7d #cdb892 #dfcea9 #efe2bf #f8efd6 #fffaea');
const WARM=ramp('#4a2418 #7a3c1e #ab5f2c #d58a42 #f0b05c #fcd084 #ffe6a8 #fff6d2'),SMOKE=ramp('#241c26 #352a35 #483b46 #5e4e58 #78646a #96786f #bd8a66'),VOID=ramp('#120a0c #2a1210 #5a2014 #a03a18 #e0702a');
const wrap=(t,n=T)=>((t%n)+n)%n,pick=(set,v)=>set[clamp(floor(v),0,set.length-1)];
// Slow noise that closes after the loop: `beats` changes a loop, from -1 to 1.
const chance=(a,b)=>{let h=imul(a|0,0x9e3779b1)^imul(b|0,0x85ebca6b);h^=h>>>15;h=imul(h,0x2c1b3c6d);h^=h>>>12;h=imul(h,0x297a2d39);h^=h>>>15;return (h>>>0)/4294967296;};
const wave=(t,beats,key)=>{const x=wrap(t)/T*beats,i=floor(x),f=x-i,u=f*f*(3-2*f);return mix(chance(i%beats,key),chance((i+1)%beats,key),u)*2-1;};

const place=t=>{const a=t/T*TAU;return [6*sin(a),HIGH-6*sin(2*a+.5)];};
// The jaw of the original: chatter in two bursts, a gape at the end of the second. In cells at the front teeth.
const burst=(t,a,b)=>{t=wrap(t);return t<=a||t>=b?0:sqrt(sin(PI*(t-a)/(b-a)));};
const jaw=t=>max(4.8*max(0,sin(t/T*TAU*22))*max(burst(t,4.5,22.5),burst(t,39,58.5)),6.8*burst(t,58.5,69));
const flicker=t=>.74+.16*wave(t,18,1)+.1*wave(t,46,2);

const plan=keep(seed=>{
  const roll=dice(seed,2222),tongues=[];
  for(let i=0;i<11;i++){const x=(i-5)*4;tongues.push({x,long:27+26*(1-(x/23)**2),wide:roll.in(4.4,6),key:seed*131+i*7,row:i*23+roll()*20});}
  for(const s of [-1,1])tongues.push({x:s*21.5,long:21,wide:3.8,key:seed*131+90+s*5,row:140+s*30,side:1});
  const front=Array.from({length:5},(_,i)=>({x:(i-2)*5.4+roll.in(-1,1),long:roll.in(9,15),wide:roll.in(2.6,3.6),key:seed*131+200+i*9,row:roll()*250}));
  return {shift:(((seed-1)*.618%1)+1)%1*T,tongues,front,u:roll()*200,v:roll()*200,
    smoke:Array.from({length:15},(_,i)=>({born:(i+roll())*T/15,life:roll.in(51,75),x:roll.in(-12,12),y:roll.in(46,62),vx:roll.in(-.33,.33),vy:roll.in(1.05,1.65),r:roll.in(5.6,8.8),p:roll()*TAU})),
    puffs:Array.from({length:30},()=>({born:roll()*T,life:roll.in(6,12),x:roll.in(-17,17),y:roll.in(8,24),vx:roll.in(-.4,.4),vy:roll.in(1.2,2.3),r:roll.in(2,4.2),u:roll()*250})),
    embers:Array.from({length:24},()=>({born:roll()*T,life:roll.in(30,72),x:roll.in(-22,22),y:roll.in(12,48),vx:roll.in(-1.45,1.45),vy:roll.in(1.6,4.6),p:roll()*TAU,big:roll()<.3})),
    sparks:Array.from({length:5},(_,i)=>({born:(i+roll())*T/5,life:roll.in(27,42),x:roll.in(-12,12),y:roll.in(20,36),vx:roll.in(-1.85,1.85),vy:roll.in(3.3,7.3)})),
    breath:Array.from({length:9},(_,i)=>({born:59.4+i*.9,life:roll.in(8,14),x:roll.in(-6,6),vx:roll.in(-1.4,1.4),vy:roll.in(2.6,4.9),r:roll.in(2.3,4),u:roll()*250}))};
});

// The bone, as a distance to its surface. Axes of the head: x to the right, y up, z to us; `ax` is |x|, both sides are alike.
const ell=(x,y,z,a,b,c)=>{const k=sqrt(x*x/(a*a)+y*y/(b*b)+z*z/(c*c)),l=sqrt(x*x/(a*a*a*a)+y*y/(b*b*b*b)+z*z/(c*c*c*c));return l<1e-6?-min(a,b,c):k*(k-1)/l;};
const rod=(x,y,z,ax,ay,az,bx,by,bz,r)=>{const dx=bx-ax,dy=by-ay,dz=bz-az,u=clamp(((x-ax)*dx+(y-ay)*dy+(z-az)*dz)/(dx*dx+dy*dy+dz*dz)),a=x-ax-dx*u,b=y-ay-dy*u,c=z-az-dz*u;return sqrt(a*a+b*b+c*c)-r;};
const join=(a,b,k)=>{const h=max(0,k-abs(a-b))/k;return min(a,b)-h*h*k*.25;},cut=(a,b,k)=>-join(-a,b,k);
const socket=(x,y,z)=>ell(x-9.8,(y-5.2)-(x-9.8)*.3,z-17,6.6,5.9,11),nose=(x,y,z)=>rod(x,y,z,2,-5.2,17,.4,-.6,17.5,2.1);
// Teeth stand on an arch, seen from below as part of an ellipse.
const arch=(x,z,a,b)=>abs(hypot(x/a,(z-2)/b)-1)*min(a,b);
const HX=16.2,HY=-1.5,HZ=-1;
function bone(x,y,z,c,s){
  const ax=abs(x);
  let d=ell(ax,y-13,z+4,21.5,20.5,21.5);
  d=join(d,ell(ax,y+4.5,z-5,12.8,10,11),6);
  d=join(d,rod(ax,y,z,3,8.6,17,15.6,15,10,3.2),4);
  d=join(d,rod(ax,y,z,8,-2.6,14.6,18.6,1.4,3,2.7),3);
  d=cut(d,ell(ax-25,y-5,z-6,5.6,8,9),4);
  d=cut(d,ell(ax-15.5,y+10.5,z-11,4.6,6.4,7),3);
  d=cut(d,socket(ax,y,z),1.4);d=cut(d,nose(ax,y,z),1);
  if(y<-7&&z>0)d=min(d,max(arch(x,z,11,12.8)-1.5,abs(y+12.2)-2.9)*.85);
  // The jaw, turned on its hinge.
  const Y=y-HY,Z=z-HZ,yy=HY+Y*c+Z*s,zz=HZ+Z*c-Y*s;
  let j=rod(ax,yy,zz,HX,HY-1,HZ,14.2,-18,2.5,2.3);
  j=join(j,rod(ax,yy,zz,14.2,-18.5,2.5,5,-22.8,12.2,2.9),2);j=join(j,rod(ax,yy,zz,0,-23.4,12.8,5,-22.8,12.2,3.7),2);
  if(yy>-22&&zz>1)j=min(j,max(arch(x,zz,10.2,12)-1.4,abs(yy+17.6)-2.9)*.85);
  return min(d,j);
}
const lower=(x,y,z,c,s)=>{const Y=y-HY,Z=z-HZ;return [HY+Y*c+Z*s,HZ+Z*c-Y*s];};
// Cracks: one long break from the crown down to the brow with its branches, a short one across from it, one in the
// cheek. Points on the front of the skull (x, y); how deep they lie is found once, by walking in from the front.
const CRACKS=[[[5,33],[8,29],[6.5,26],[11,23],[9.5,20],[13,17],[12.5,14]],[[11,23],[15,22],[16.5,18.5]],[[6.5,26],[3.5,23.5],[4,21.5]],[[-12,28],[-14,24],[-12.5,21.5],[-14.5,18.5]],[[-17.5,3.5],[-15.8,.5],[-17,-2.5]]].map(line=>{
  const list=[];for(let i=1;i<line.length;i++)for(let e=0;e<16;e++){const x=mix(line[i-1][0],line[i][0],e/16),y=mix(line[i-1][1],line[i][1],e/16);let z=26;for(let n=0;n<60&&z>-10;n++){const d=bone(x,y,z,1,0);if(d<.05)break;z-=max(.05,d*.8);}list.push([x,y,z]);}
  return list;
});

const DAY=[-.44,.58,.685];
function skull(f,t,S,cx,cy,kind){
  const a=t/T*TAU,open=jaw(t),swing=Math.asin(clamp((open*1.35+(open>.3?.5:0))/15,0,.75)),c=cos(swing),s=sin(swing),gape=burst(t,58.5,69),k=flicker(t);
  const yaw=.24*sin(a+.7),nod=.05*sin(2*a+1.2)+.1*gape,roll=-.05*sin(a),cw=cos(yaw),sw=sin(yaw),cn=cos(nod),sn=sin(nod),cr=cos(roll),sr=sin(roll);
  // From the screen into the head and, for normals, back again.
  const into=(x,y,z)=>{const X=x*cr+y*sr,Y=y*cr-x*sr,Y2=Y*cn+z*sn,Z2=z*cn-Y*sn;return [X*cw-Z2*sw,Y2,Z2*cw+X*sw];},out=(x,y,z)=>{const X=x*cw+z*sw,Z=z*cw-x*sw,Y=y*cn-Z*sn,Z2=Z*cn+y*sn;return [X*cr-Y*sr,Y*cr+X*sr,Z2];};
  const rx=into(1,0,0),ry=into(0,1,0),rz=into(0,0,1),deep=new Float32Array(W*H).fill(-99);
  for(let j=-39;j<38;j++)for(let i=-27;i<27;i++){
    const px=i+.5,py=-j-.5;let z=26,hit=false;const o=(cy+j)*W+cx+i;
    const bx=rx[0]*px+ry[0]*py,by=rx[1]*px+ry[1]*py,bz=rx[2]*px+ry[2]*py;
    for(let n=0;n<26;n++){const d=bone(bx+rz[0]*z,by+rz[1]*z,bz+rz[2]*z,c,s);if(d<.12){hit=true;break;}z-=max(.18,d*.92);if(z<-24)break;}
    const x=bx+rz[0]*z,y=by+rz[1]*z,zz=bz+rz[2]*z;
    if(!hit){
      // Behind the open teeth lies the throat, black, with fire far down in it.
      if(abs(px)<11.5&&py<-9&&py>-19-open*1.1){const e=clamp((-py-13-open*.35)/7);f.color[o]=pick(VOID,.2+4.4*gape*(1-(px/11)**2)*(.35+.65*e)+(open>1&&py<-16-open*.7?1.1:0));kind[o]=2;}
      continue;
    }
    deep[o]=z;
    const e=.45,g=bone(x,y,zz,c,s);let nx=bone(x+e,y,zz,c,s)-g,ny=bone(x,y+e,zz,c,s)-g,nz=bone(x,y,zz+e,c,s)-g;const l=hypot(nx,ny,nz)||1;nx/=l;ny/=l;nz/=l;
    const N=out(nx,ny,nz),day=max(0,N[0]*DAY[0]+N[1]*DAY[1]+N[2]*DAY[2]),ax=abs(x),ao=clamp(bone(x+nx*3.4,y+ny*3.4,zz+nz*3.4,c,s)/3.4),[jy,jz]=lower(x,y,zz,c,s);
    const isJaw=jy<-14&&bone(x,y,zz,c,s)<.3&&(y<-15.2||jy<-15.2)&&zz<jz+30&&y<-14.8,eye=socket(ax,y,zz),nas=nose(ax,y,zz);
    // Hollows first.
    if(eye<.55&&zz<17){const low=clamp((4.6-y)/5);f.color[o]=pick(VOID,.1+2.9*low*low*(.6+.6*k)+(eye>.15&&low>.5?.9:0));kind[o]=3;continue;}
    if(nas<.55){f.color[o]=VOID[y<-6?1:0];kind[o]=3;continue;}
    const up=max(0,N[1])*smooth(16,31,y)+.35*smooth(8,30,y)*max(0,abs(N[0])-.4),eyeglow=max(0,1-hypot(ax-9.8,y-1.5)/7)*clamp(-N[1]*.3+.75)*(y<4?1:0);
    let v=1.5+9.4*day*(.45+.55*ao)+1.3*ao+(grain(x*5+S.u,y*5+S.v)-.5)*.9,warm=up*1.15*k+eyeglow*.42+(gape*max(0,1-hypot(px,py+17)/11))*.8;
    // Teeth: each a little cushion, dark seams between them.
    const upper=y<-9.6&&y>-15.6&&zz>5&&arch(x,zz,11,12.8)<2.1&&!isJaw,under=jy>-20.8&&jy<-14.4&&jz>5&&arch(x,jz,10.2,12)<2.1&&(isJaw||y<-15);
    if(upper||under){const turn=Math.atan2(x,(upper?zz:jz)-2)/(upper?.31:.33)+(under?.5:0),m=abs(turn-round(turn));v+=m>.36?-4.2:1.5-3*m;if(upper?y>-10.7:jy<-19.6)v-=1.6;if(upper?y<-14.3:jy>-15.6)v-=2.4;warm*=.7;}
    else if(isJaw)v-=.7;
    f.color[o]=warm>.34?pick(WARM,.4+.62*v*(.75+.25*k)+1.7*min(1,warm)):pick(BONE,v+warm*2);kind[o]=1;
  }
  // Cracks: a dark thread with a lit lip; where the long one gapes, the fire inside shines through.
  for(const [q,list] of CRACKS.entries()){
    const cells=[];
    for(const [x,y,z] of list){const p=out(x,y,z),X=cx+floor(p[0]),Y=cy+floor(-p[1]),m=cells.length,l=cells[m-1],e=cells[m-2];if(l&&l[0]===X&&l[1]===Y)continue;if(e&&abs(e[0]-X)<2&&abs(e[1]-Y)<2)cells.pop();cells.push([X,Y,p[2]]);}
    const mine=new Set(cells.map(c=>c[1]*W+c[0])),free=o=>kind[o]===1&&!mine.has(o);
    for(const [i,[X,Y,z]] of cells.entries()){
      const o=Y*W+X;if(kind[o]!==1||deep[o]-z>1.6)continue;const u=i/cells.length,wide=q===0&&u>.2&&u<.62;
      if(q<4&&free(o-1))f.color[o-1]=BONE[wide?11:10];if(wide&&free(o+1))f.color[o+1]=BONE[2];f.color[o]=wide&&u>.26&&u<.56?FIRE[k>.84?6:k>.66?4:3]:BONE[1];
    }
  }
  // Edges: a dark line round it, red-brown where the fire stands behind; bone in front of bone gets a line as well.
  for(let j=-40;j<39;j++)for(let i=-28;i<28;i++){
    const y=cy+j,x=cx+i,o=y*W+x;
    if(!kind[o]){if(kind[o-1]||kind[o+1]||kind[o-W]||kind[o+W])over(f.color,o,kind[o+W]&&j<-4?FIRE[0]:BONE[0],.95);}
    else if(kind[o]===1&&(deep[o-W]-deep[o]>4.5||deep[o-1]-deep[o]>5.5||deep[o+1]-deep[o]>5.5)&&deep[o]>-90)f.color[o]=BONE[1];
  }
  return {open,gape,k,at:(x,y,z)=>{const p=out(x,y,z);return [cx+p[0],cy-p[1]];}};
}

// Fire of many tongues in one body: every tongue has its own height, its own leap and lick; between them it is darker.
function blaze(f,t,list,root,pull,tall,mask){
  const rows=list.map(q=>{
    const leap=max(0,wave(t,6,q.key+3)-.3)*.75,h=q.long*(1+.25*wave(t,8,q.key)+leap)*tall,[x,y]=root(q),lick=3.4*wave(t,5,q.key+7);return {q,h,x,y,lick};
  }),x0=floor(min(...rows.map(r=>r.x))-22),x1=ceil(max(...rows.map(r=>r.x))+22),y1=ceil(max(...rows.map(r=>r.y))),y0=floor(min(...rows.map(r=>r.y-r.h))-2);
  for(let y=max(4,y0);y<=y1;y++)for(let x=max(2,x0);x<=min(W-3,x1);x++){
    let best=-1;
    for(const {q,h,x:rx,y:ry,lick} of rows){
      const up=ry-y;if(up<0||up>h)continue;
      const u=up/h,mid=rx-q.x*.34*u+lick*u*u+pull(up)+1.7*u*sin(up*.21-t/T*TAU*9+q.key),bite=grain(up*4.4-t*256*5/T+q.row*3,q.row*7)-.5;
      const half=q.wide*(1-u)**.8*min(1,(up+3)/6)*(1+.95*bite*smooth(.05,.5,u));if(half<.45)continue;
      const e=abs(x+.5-mid)/half;if(e>=1)continue;
      best=max(best,2.7+8.4*(1-e)**.62*(1-.62*u)-2.1*u*u+bite*1.1-(q.side?max(0,6-up)*.8:0));
    }
    if(best<0)continue;const o=y*W+x;if(mask&&!mask(x,y))continue;f.color[o]=pick(FIRE,best);
  }
}
function puff(f,x,y,r,k,u,down=0){
  for(let j=floor(y-r*2);j<=y+r*2;j++)for(let i=floor(x-r-1);i<=x+r+1;i++){
    if(i<2||j<2||i>W-3||j>H-3)continue;const a=(i+.5-x)/r,b=(j+.5-y)/r,d=hypot(a,(b<0)!==(down>0)?b*.62:b)+(grain(i*12+u,j*12+u)-.5)*.75;if(d>=.95)continue;
    dot(f,i,j,pick(FIRE,(d<.38?10.5:d<.68?7.6:4.4)-6.4*(1-k)**1.2),min(1,k*3.5));
  }
}
// Smoke: slow lumps run together into one cloud, pale above, lit red from the fire below.
function reek(f,t,S){
  const list=[];for(const p of S.smoke){const age=wrap(t-p.born),lap=age+T<p.life?[age,age+T]:[age];for(const q of lap){if(q>=p.life)continue;const u=q/p.life,[x,y]=place(t-q),go=(1-exp(-q*.04))/.04;list.push([OX+x+p.x*(1-.3*u)+p.vx*go+6*sin(q*.043+p.p)*u,OY-y-p.y-p.vy*go*.9-q*.12,p.r*(.55+.75*u**.6),min(1,q/7)*(1-u)**.8]);}}
  if(!list.length)return;
  const x0=max(3,floor(min(...list.map(p=>p[0]-p[2]*1.5)))),x1=min(W-4,ceil(max(...list.map(p=>p[0]+p[2]*1.5)))),y0=max(4,floor(min(...list.map(p=>p[1]-p[2]*1.5)))),y1=ceil(max(...list.map(p=>p[1]+p[2]*1.5))),fire=OY-place(t)[1]-62;
  for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){
    let m=0,gx=0,gy=0,thick=0;
    for(const [a,b,r,k] of list){const dx=(x+.5-a)/r,dy=(y+.5-b)/r,d=dx*dx+dy*dy;if(d>2)continue;const w=(1-d/2)**2;m+=w;gx+=dx*w;gy+=dy*w;thick+=w*k;}
    if(m<.04)continue;const h=grain(x*5.5+S.u,(y+t*256/T)*5.5)-.5,body=m+h*.55;if(body<.34)continue;
    const k=thick/m,l=hypot(gx,gy)+.25*m||1,day=(-gx*.45-gy*.75)/l,glow=smooth(44,0,fire-y)*max(0,gy/l+.3+h*1.1+.3*sin(x*.45+y*.3));
    over(f.color,y*W+x,glow>.42?SMOKE[6]:glow>.22?SMOKE[5]:pick(SMOKE,2.1+2.3*day+h*1.2),min(.86,k*1.15)*(body<.46?.6:1)*smooth(4,30,y));
  }
}
function gleam(f,x,y,rx,ry,[a,b,c],k,air,solid){
  for(let j=max(2,floor(y-ry));j<=min(H-3,y+ry);j++)for(let i=max(2,floor(x-rx));i<=min(W-3,x+rx);i++){
    const d=hypot((i+.5-x)/rx,(j+.5-y)/ry);if(d>=1)continue;const o=j*W+i,q=(1-d*d)**2*k*mix(air,solid,(f.color[o]>>>24)/255)*min(1,min(i,W-1-i,j,H-1-j)/14),l=f.light[o];
    f.light[o]=min(255,(l&255)+round(a*q))|min(255,(l>>>8&255)+round(b*q))<<8|min(255,(l>>>16&255)+round(c*q))<<16;
  }
}

export function render(n,seed=1){
  const S=plan(seed),f={w:W,h:H,color:new Uint32Array(W*H),light:new Uint32Array(W*H)},t=wrap(floor(n)+S.shift),[px,py]=place(t),cx=OX+round(px),cy=OY-round(py),kind=new Uint8Array(W*H),k=flicker(t);
  // The floor: warm light broken at the rim, and a soft shadow.
  for(let j=-10;j<=11;j++)for(let i=-68;i<=68;i++){const d=hypot(i/66,(j+.5)/9.6),h=grain(i*4+S.u,j*17+S.v);if(d<1&&h>d*1.5-.5)dot(f,cx+i,OY+j,FIRE[d<.45?4:3],(.2-.14*d)*(.6+.5*k));}
  for(let j=-4;j<=4;j++)for(let i=-20;i<=20;i++){const d=hypot((i+.5)/19,(j+.5)/3.5);if(d<1)dot(f,cx+i,OY+j,BONE[0],d<.62?.6:.34);}
  reek(f,t,S);
  // The fire leans away from its way, the tips later than the roots.
  const pull=up=>{const q=up*.11;return (place(t-q)[0]-px)*1.5;},vy=place(t)[1]-place(t-1)[1],tall=1-clamp(vy*.09,-.3,.2),top=x=>13+20.5*sqrt(max(0,1-(x/22)**2));
  // Flame puffs that tear off the crown.
  for(const p of S.puffs){const age=wrap(t-p.born);if(age>=p.life)continue;const u=1-age/p.life,[x,y]=place(t-age),go=(1-exp(-age*.107))/.107,X=OX+x+p.x+p.vx*go,Y=OY-y-top(p.x)-p.y-p.vy*go-.045*age*age;puff(f,X,Y,p.r*(.55+.45*min(1,age/3))*(.4+.6*u),u,p.u);}
  blaze(f,t,S.tongues,q=>[cx+q.x,cy-(q.side?10:top(q.x)-7)],pull,tall);
  const head=skull(f,t,S,cx,cy,kind);
  // The eyes: small flames deep in the sockets, licking up over the brow.
  for(const s of [-1,1]){
    const [x,y]=head.at(s*9.8,3.2,9),fl=.75+.25*wave(t,30,40+s),h=round(5.4+2.6*fl+2*head.gape);
    for(let j=0;j<h;j++){const u=j/h,w=(j<2?1.6+j*.5:2.7*(1-u)**.75)+.3,m=x+s*.2+1.3*u*sin(j*.9-t*1.7+s);for(let i=-3;i<=3;i++){const e=abs(i+.5-(m-floor(m)))/w;if(e<1){const X=floor(m)+i,Y=round(y)+2-j;if(kind[Y*W+X])dot(f,X,Y,pick(FIRE,(u<.45?10.8:u<.7?8:5.4)-3.6*e*e));}}}
  }
  // The breath at the gape: it is thrown down out of the mouth and turns up again.
  for(const p of S.breath){const age=wrap(t-p.born);if(age>=p.life)continue;const u=1-age/p.life,[x,y]=place(p.born),go=(1-exp(-age*.117))/.117;puff(f,OX+x+p.x+p.vx*go,OY-y+21+p.vy*go-.05*age*age,p.r*(.4+.75*min(1,age/4))*(.45+.55*u),u,p.u,1);}
  // Short flames over the front of the crown.
  blaze(f,t,S.front,q=>[cx+q.x,cy-top(q.x)+5],up=>pull(up)*.6,tall,(x,y)=>y<cy-17);

  // Embers are light: they wander and cool.
  for(const p of S.embers){
    const age=wrap(t-p.born);if(age>=p.life)continue;const u=1-age/p.life,[x0,y0]=place(t-age),go=(1-exp(-age*.053))/.053,x=OX+x0+p.x+p.vx*go*.8+8*sin(age*.077+p.p)*min(1,age/30),y=OY-y0-p.y-14-p.vy*go*.85-age*.1;
    if(y<5||x<5||x>W-6)continue;const a=min(1,u*4,age/2);if(sin(age*.8+p.p)<-.75&&u<.7)continue;dot(f,x,y,FIRE[u>.6?9:u>.35?6:3],a);if(p.big&&u>.25){dot(f,x+1,y,FIRE[u>.6?6:3],a);dot(f,x,y+1,FIRE[u>.6?5:2],a);}if(u>.45)gleam(f,x,y,6,6,[255,170,70],.28*u,.3,.3);
  }
  // Sparks are heavy: thrown up, they fall in an arc, strike the floor and skip.
  // They pass behind the skull, so that nothing scratches the face.
  for(const p of S.sparks){
    const go=q=>{let [x,y]=place(t-wrap(t-p.born)),v=p.vy,h=y+p.y,X=OX+x+p.x,vx=p.vx,left=q;const G=.956;for(let b=0;b<4;b++){const hit=(v+sqrt(v*v+2*G*max(0,h-1)))/G;if(left<hit)return [X+vx*left,OY-(h+v*left-.5*G*left*left)];left-=hit;X+=vx*hit;v=(G*hit-v)*.42;h=1;vx*=.6;if(v<.7)break;}return [X,OY-1];};
    const age=wrap(t-p.born);if(age>=p.life)continue;const u=1-age/p.life;
    for(let i=16;i>=0;i--){if(age-i*.07<0)continue;const [x,y]=go(age-i*.07);if(x<4||x>W-5||kind[floor(y)*W+floor(x)])continue;dot(f,x,y,FIRE[i<3?(u>.35?9:6):i<8?5:3],min(1,u*5)*(1-i*.045));}
    const [x,y]=go(age);if(u>.3&&x>8&&x<W-8&&!kind[floor(y)*W+floor(x)])gleam(f,x,y,7,7,[255,180,80],.3,.35,.4);
  }
  // Light: warm and close, little of it in the air, so that a pale ground keeps its colour.
  gleam(f,cx,cy-42,92,98,[156,80,20],.44*k,.6,.16);gleam(f,cx,cy-40,44,50,[220,128,40],.24*k,.42,.1);
  for(const s of [-1,1]){const [x,y]=head.at(s*9.8,3,15);gleam(f,x,y,11,11,[255,160,50],.42*(.8+.2*k),0,.8);}
  if(head.open>.5)gleam(f,cx,cy+17+head.open*.5,14+head.open,10+head.open,[255,140,40],.09*head.open+.3*head.gape,.25,.8);
  gleam(f,cx,OY,74,20,[190,98,30],.22*k,.35,.8);
  return f;
}
