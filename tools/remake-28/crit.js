// A second drawing of impacts/crit-hit, twice as fine, from its own code: nothing is scaled up from the old frames.
// Kept from the original: a jagged star of fourteen spikes at the angles and lengths the seed gives them, that slams in
// white, overshoots in the second frame and turns orange and red; the long flare across it; the ring in seven parts at
// their own speeds; sparks, shards that fall and bounce, a few glints; crimson, orange, gold and white; 27 frames.
// New: the flare is the cut. It runs through the star along the blow, and the star tears along it in three jagged
// pieces that slide apart and burn out. The ring is never a smooth hoop: it is seven slashes, thick in the middle and
// pointed, and each of them splits along its length into strands that part from one another. What is heavy and what is
// light part ways: sparks shoot off at once, are stopped by the air and hang there as embers, while the shards set off
// slower, keep what they have, pass under them in long arcs and hit the floor.
import {clamp,dice,grain,keep,mix,smooth} from '../remake-1/relief-forge.js';
import {over,ramp} from '../remake-2/quiet-ink.js';

const W=432,H=272,OX=168,OY=212,LAST=27,HIGH=52,AIM=.12,{sin,cos,floor,ceil,round,min,max,abs,hypot,atan2,exp,sqrt,imul,PI}=Math,TAU=PI*2;
const FIRE=ramp('#2a0510 #5c0a1c #8a0f24 #b81a2c #e0302c #f2562a #ff7a2a #ffa032 #ffc23d #ffdd6e #fff09a #fffbe0 #ffffff'),fire=v=>FIRE[clamp(round(v),0,12)];
// the dice of the original, so that a seed keeps its star and its ring
const rolls=seed=>{let s=seed>>>0||1;return (a,b)=>{let t=s=s+0x6d2b79f5>>>0;t=imul(t^t>>>15,t|1);t^=t+imul(t^t>>>7,t|61);return a+(b-a)*((t^t>>>14)>>>0)/4294967296;};};
const angle=a=>((a+PI)%TAU+TAU)%TAU-PI;

const plan=keep(seed=>{
  const R=rolls(seed),q=dice(seed,7);
  const spikes=Array.from({length:14},(_,i)=>{
    const a=AIM+i/14*TAU+R(-.18,.18),c=cos(a-AIM),L=R(11,15)*(1+1.4*max(0,c)**3+.6*max(0,-c)**3)*(i%2?.5:1);return {a,L:L*2.5,w:R(1.8,2.5)*2*(i%2?.8:1.15)};
  });
  [...spikes].sort((a,b)=>b.L-a.L).slice(0,2).forEach(s=>s.L*=1.3);
  const arcs=Array.from({length:7},(_,i)=>{
    const a=AIM+i/7*TAU,on=max(0,cos(a-AIM)),gap=R(.55,.85),far=R(.08,.4)+.15*on;
    return {a,gap,far,w:(.48+.92*on)*q.in(.8,1.2),slide:q.in(-.012,.012)+.02*sin(a-AIM),skew:-q.in(4,13),strands:[[0,1,0],[q.in(.5,.75),q.in(.55,.8),q.in(-.12,.12)],[q.in(1.05,1.4),q.in(.3,.5),q.in(-.16,.16)]]};
  });
  // the light ones: very fast, soon stopped, then drifting up as embers
  const sparks=Array.from({length:34},(_,i)=>{
    const back=i%5===4,a=(back?AIM+PI:AIM)+(back?q.in(-.65,.65):(q()+q()-1)*1.15-.06);
    return {a,far:(back?q.in(40,84):mix(172,74,min(1,abs(angle(a-AIM))))*q.in(.6,1.08)),hold:q.in(.3,.44),t0:q.in(.4,2),streak:q.in(5,8),life:q()<.55?q.in(11,21):q.in(5,9),rise:q.in(.35,1),sway:q()*6.28,from:q.in(8,20)};
  });
  // the heavy ones
  const shards=Array.from({length:8},(_,i)=>{
    const a=AIM+[-.95,-.62,-.4,-.2,-.05,-.78,-1.4,-2.3][i]+q.in(-.09,.09),v=[7.6,9.8,11.6,12.8,10.2,8.6,6.6,5.4][i]*q.in(.94,1.06),size=[15,10.5,13,9,11.5,8,9.5,11][i];
    return {vx:cos(a)*v,vy:sin(a)*v-1.1,size,thin:q.in(.36,.5),cut:[q.in(.05,.4),q.in(.7,1.15),q.in(-.5,-.15),q.in(.6,1.05),q.in(.35,.8),q.in(.2,.7),q.in(.5,.75)],at:q()*6.28,spin:q.in(.28,.6)*(q()<.5?-1:1),roll:q()*6.28,life:q.in(20,25.6)};
  });
  const glints=Array.from({length:4},()=>{const a=q()*TAU,d=q.in(40,82);return {x:cos(a)*d,y:sin(a)*d*.7-8,t0:q.in(4,10),size:q.in(4,7)};});
  return {spikes,arcs,sparks,shards,glints,u:q()*256};
});
const FALL=.92;
const drop=(s,t)=>{
  const low=OY-s.size*.34,y0=OY-HIGH,land=(-s.vy+sqrt(s.vy*s.vy+2*FALL*(low-y0)))/FALL,u=t-land,X=k=>OX+s.vx*(1-exp(-.022*k))/.022;
  if(u<0)return {x:X(t),y:y0+s.vy*t+.5*FALL*t*t,turn:s.spin*t,land};
  const hop=(s.vy+FALL*land)*.32,air=2*hop/FALL,on=min(u,air),rest=max(0,u-air);
  return {x:X(land)+s.vx*.5*(on+2*(1-exp(-rest/2))),y:u<air?low-hop*u+.5*FALL*u*u:low,turn:s.spin*(land+on*.6),land,rest};
};

export function render(n,seed=3){
  const f={w:W,h:H,color:new Uint32Array(W*H),light:new Uint32Array(W*H)},t=floor(n);
  if(t<0||t>=LAST)return f;
  const {spikes,arcs,sparks,shards,glints,u:grains}=plan(seed),X=OX,Y=OY-HIGH,heat=new Float32Array(W*H);
  const put=(x,y,c,a=1)=>{x=floor(x);y=floor(y);if(x>1&&y>1&&x<W-2&&y<H-2&&a>.02)over(f.color,y*W+x,c,min(1,a));};

  // the glare; painted, so that a pale ground turns gold and orange, not white
  const glare=[.5,.46,.36,.26,.18,.12,.08,.045,.02][t]??0;
  if(glare)for(let j=2;j<H-2;j++)for(let i=2;i<W-2;i++){
    const d=hypot((i+.5-X-t*3)/138,(j+.5-Y)/104);if(d>=1)continue;const k=(1-d)**1.6*(1-d*d)*smooth(0,16,min(i,W-1-i,j,H-1-j))*glare;
    put(i,j,FIRE[7],k);f.light[j*W+i]=round(92*k)|round(38*k)<<8|round(6*k)<<16;
  }

  // a blade, widest near its root, out to a hair; `rough` frays its sides
  const blade=(buf,w0,h0,cx,cy,a,from,L,w,hot,cool,rough=0,salt=0)=>{
    const c=cos(a),s=sin(a),x0=cx+c*from,y0=cy+s*from,x1=cx+c*L,y1=cy+s*L,p=w+2;
    for(let j=max(2,floor(min(y0,y1)-p));j<=min(h0-3,max(y0,y1)+p);j++)for(let i=max(2,floor(min(x0,x1)-p));i<=min(w0-3,max(x0,x1)+p);i++){
      const dx=i+.5-cx,dy=j+.5-cy,u=dx*c+dy*s;if(u<from||u>L)continue;
      const k=u/L,v=dy*c-dx*s,half=max(.5,w*(1-k)**1.25*(from>0?smooth(from-1,from+w*4,u):min(1,.6+u/(w*3)))*(1+rough*(grain(u*2.6+salt*37,(v>0?90:20)+salt*11)-.55))),q=abs(v)/half;if(q>1)continue;
      const z=hot-cool*k**1.3-3*smooth(.88,1,k)-(half>1?2.8*q*q:0),o=j*w0+i;if(z>buf[o])buf[o]=z;
    }
  };

  // the ring: seven slashes. Each is a crescent; its strands start as one and part as it flies
  const u=clamp((t-.7)/11.5);
  if(t>=2&&u<1){
    const r=20+66*(1-(1-u)**3),part=smooth(.06,.75,u),thick=8.4*(1-u)**1.05+.8;
    for(const s of arcs)s.strands.forEach(([lag,size,shift],i)=>{
      const mid=s.a+s.slide*t*3+shift*part*.5,span=TAU/7*.5*(1.12-(s.gap-.2)*part)*mix(1,size,part),rr=r*(1+s.far*part)*(1+.24*cos(s.a-AIM)*(.4+.6*part))-lag*part*15,w=thick*s.w*[1,.62,.4][i]*(1-.35*smooth(.6,1,u));if(rr<8)return;
      const m=ceil(rr*span*2.6);
      for(let j=0;j<=m;j++){
        const e=2*j/m-1,a=mid+e*span,body=w*(1-abs(e)**1.7)*(.82+.36*grain(j*1.5+s.a*60,i*40+grains)),ca=cos(a),sa=sin(a),floorward=smooth(OY-2,OY-24,Y+sa*rr);if(body*floorward<.45)continue;
        for(let o=0;o<body*floorward;o+=.6){
          const x=X+ca*(rr+e*s.skew*part-o),y=Y+sa*(rr+e*s.skew*part-o),q=o/body,v=[12,11.4,10,8.6,7.6,6.6,5.8,5,4.4,3.8,3.2,2.6][min(11,t-1)]-3.4*q-1.3*i*part-2.2*abs(e)**3;
          if(part>.45&&grain(a*rr*.55+i*30,o*9+s.a*50)<(part-.45)*.75)continue;
          const k=floor(y)*W+floor(x);if(v>heat[k])heat[k]=max(1.2,v);
        }
      }
    });
  }

  // the star, drawn whole, and torn from the third frame on
  if(t<6){
    const [size,fat,hot]=[[1,1.6,14.8],[1.36,1.5,13.6],[1.24,1.35,12],[1.28,1.15,10.4],[1.3,.85,8.6],[1.32,.55,6.6]][t],S=320,C=S/2,b=new Float32Array(S*S);
    spikes.forEach((s,i)=>blade(b,S,S,C,C,s.a,0,min(C-6,s.L*size),s.w*fat*1.35,hot,[3,6.4,7,6.2,5,3.4][t],t?.6:.3,i));
    const heart=[14,17,15,13,9,6][t];
    if(heart)for(let j=-heart;j<=heart;j++)for(let i=-heart;i<=heart;i++){const d=hypot(i,j)/heart;if(d<1){const o=(C+j)*S+C+i;b[o]=max(b[o],hot+.6-3*d*d);}}
    // three pieces: over the cut, under it, and the one behind; where they were joined the edge is ragged and still hot
    const cuts=[AIM+TAU/28,AIM+TAU*6.5/14,AIM-TAU*4.5/14],ways=[[AIM-.95,1],[AIM+1.05,.45],[AIM+PI+.4,.85]],go=[0,0,4,12,20,27][t];
    for(let j=2;j<S-2;j++)for(let i=2;i<S-2;i++){
      let v=b[j*S+i];if(v<=0)continue;const x=i+.5-C,y=j+.5-C;let gx=0,gy=0;
      if(go){
        const d=hypot(x,y),saw=(d/17+grain(d*2+grains,9)*.8)%1,zig=(saw<.65?saw/.65:(1-saw)/.35)*8-4,a=angle(atan2(y,x)+zig/max(7,d)-cuts[0]),c1=angle(cuts[1]-cuts[0]),c2=angle(cuts[2]-cuts[0]),k=a>=0&&a<c1?1:a<0&&a>=c2?0:2;
        const near=min(abs(a),abs(angle(a-c1)),abs(angle(a-c2)))*d;if(near<go*.08+.5)continue;if(near<2.2+go*.05&&d<46)v+=1.8;
        gx=cos(ways[k][0])*go*ways[k][1];gy=sin(ways[k][0])*go*ways[k][1];
      }
      const px=floor(X+x+gx),py=floor(Y+y+gy);if(px<2||py<2||px>=W-2||py>=H-2)continue;const o=py*W+px;if(v>heat[o])heat[o]=max(1.2,v);
    }
  }
  // the cut: through the star and far along the blow, a short cross stroke, and then it draws in to a thread
  const cut=[0,[74,46,3.2,13],[206,112,4.6,13.4],[214,104,3.3,12.6],[196,78,2.2,11.6],[160,46,1.5,10.4],[112,18,1,8.8],[0,0,0,0]][t];
  if(cut&&cut[0]){const [L,B,w,hot]=cut,from=t>3?(t-3)*26:0;
    blade(heat,W,H,X,Y,AIM,from,L,w,hot,5.4);if(t<6)blade(heat,W,H,X,Y,AIM+PI,from*.35,B,w*.85,hot-.5,6);
    if(t<5)for(const s of [-1,1])blade(heat,W,H,X,Y,AIM+s*PI/2,from*.4,[0,30,58,44,30][t]*(s<0?1:.72),w*.7,hot-1,6.5);}

  // everything hot, with a dark crimson edge
  const burn=()=>{for(let j=2;j<H-2;j++)for(let i=2;i<W-2;i++){
    const o=j*W+i,v=heat[o];if(v>0){put(i,j,fire(max(2,v)));continue;}
    const near=max(heat[o-1],heat[o+1],heat[o-W],heat[o+W]);if(near>4.4)put(i,j,FIRE[near>10?4:near>7?3:1],t<4?.95:.8);
  }};
  // sparks: a streak while it is quick, a grain of ember when the air has stopped it
  const fly=()=>{
    for(const s of sparks){
      const age=t+.6-s.t0;if(age<=0||age>=s.life)continue;
      const k=age/s.life,at=g=>{const d=s.from+s.far*(1-exp(-s.hold*max(0,g))),late=max(0,g-5);return [X+cos(s.a)*d+sin(s.sway+late*.45)*late*.22,Y+sin(s.a)*d-s.rise*late*.62];};
      const hot=12.4-7.6*k**.8,[x,y]=at(age),[x2,y2]=at(age-1.35),long=hypot(x-x2,y-y2);
      if(long>2.4){
        const m=ceil(long*1.2);let px=-1,py=-1;
        for(let i=0;i<=m;i++){const e=i/m,[a,b]=at(age-1.35*(1-e)),ix=floor(a),iy=floor(b);if(iy>OY-4||ix===px&&iy===py)continue;px=ix;py=iy;put(ix,iy+1,FIRE[2],.5);put(ix,iy,fire(hot-5*(1-e)));}
      }else if(y<OY-4&&(k<.9||(t+floor(s.sway*9))%2)){const blink=sin(s.sway*7+t*1.9)>.2?1.4:0;put(x,y+1,FIRE[2],.55);put(x,y,fire(hot+blink));if(k<.6)put(x+(cos(s.a)<0?1:-1),y,fire(hot-2.4));}
    }
  };
  // shards: thick splinters with four faces, that turn over; still hot when they leave, dull when they lie
  const fall=()=>{
    for(const s of shards){
      const age=t-.4;if(age<=0||age>s.life)continue;
      // a broken splinter: a long point, two uneven shoulders and a snapped-off end; a ridge runs down its back
      const p=drop(s,age),k=age/s.life,a=s.at+p.turn,c=cos(a),d=sin(a),gone=smooth(.86,1,k),L=s.size*(1-.6*gone),wide=L*s.thin*(.5+.5*abs(cos(s.roll+p.turn*1.3))),[e1,w1,e2,w2,b1,b2,B]=s.cut,P=ceil(L+2),glowing=mix(10.4,3.6,smooth(.03,.55,k));
      const rim=[[L,0],[L*e1,wide*w1],[-L*B,wide*b1],[-L*B*.72,-wide*b2],[L*e2,-wide*w2]],walls=rim.map(([x,y],i)=>{const [X,Y]=rim[(i+1)%5],l=hypot(X-x,Y-y)||1;return [(Y-y)/l,(x-X)/l,x,y];});
      const inside=(x,y,g)=>{const e=x*c+y*d,v=y*c-x*d;return walls.every(([nx,ny,x0,y0])=>(e-x0)*nx+(v-y0)*ny<g);};
      // the way it has come, for as long as it flies fast
      if(p.land>age&&age<9){const q=drop(s,max(0,age-1.1));for(let i=0;i<9;i++){const e=i/9;put(mix(q.x,p.x,e),mix(q.y,p.y,e),fire(glowing-5+3*e),.25+.4*e);}}
      for(let j=-P;j<=P;j++)for(let i=-P;i<=P;i++){
        const x=i+.5,y=j+.5;if(!inside(x,y,1))continue;if(!inside(x,y,0)){put(p.x+i,p.y+j,FIRE[0],.9*(1-gone*.6));continue;}
        const e=x*c+y*d,v=y*c-x*d,end=e<-L*(B-.3),side=v>wide*.12*(1-e/L)?1:-1,nx=end?-.9:.25,ny=end?0:side,X=nx*c-ny*d,Y=nx*d+ny*c,lam=(-X*.55-Y*.8)/hypot(nx,ny);
        put(p.x+i,p.y+j,fire(glowing+(end?-1.2:0)+3.1*lam+(!inside(x,y,-1)&&lam>.35?1.8:0)));
      }
      // it strikes the floor: for one frame a short scratch of light to both sides
      const hit=age-p.land;if(hit>=0&&hit<1&&s.size>9)for(const g of [-1,1])for(let i=2;i<6;i++)put(p.x+g*(s.size*.6+i),OY-2-i*.3,fire(9.6-i));
    }
  };
  // while the star stands they come out from behind it
  if(t<4){fall();fly();burn();}else{burn();fly();fall();}

  for(const g of glints){const age=t-g.t0;if(age<0||age>5)continue;const L=g.size*sin((age+.6)/5.8*PI);
    for(let i=0;i<=L;i++)for(const [x,y] of [[i,0],[-i,0],[0,i],[0,-i]])put(X+g.x+x,Y+g.y+y,fire(12-i*1.5));}
  return f;
}
