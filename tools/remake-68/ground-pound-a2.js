// moves/ground-pound, the second draft in style A. Its smoke is the one of the confirmed drawing (../remake-59/ground-pound.js, unchanged):
// a soft grainy bank that the wave leaves behind and a tall violet stem, dense where many puffs meet and thin at the rim. The curls of
// the first draft (../remake-67/ground-pound-a.js, unchanged) looked like lumps of stone among the stones. All the rest is of that
// draft: the pressed floor, the lifted plates, the stones and the frames (lands F19, target F23, back F32).
import {clamp,dice,grain,keep,mix,smooth} from '../remake-1/relief-forge.js';
import {ramp} from '../remake-2/quiet-ink.js';
import {easel,piece,slow,soft,split,toss,whole,FIRE,SMOKE} from '../remake-64/style-a.js';
import {block} from '../remake-65/strike.js';
import {edges} from '../remake-67/edge.js';

const W=608,H=408,LAST=115,OX=304,OY=336,{sin,cos,floor,ceil,round,min,max,abs,hypot,sqrt,exp,PI}=Math,TAU=PI*2;
const STONE=ramp('#201e32 #302c45 #4a4163 #6e6681 #9a90ab');
// the smoke, and the smoke that the blow lights up
const DUST=ramp('#4a4160 #6a5e85 #8b80a2 #b0a6c0'),GLOW=ramp('#e8893a #ffc764');
const LAMP=[255,118,18];
// frames: he leaves the floor, he lands, the wave is at the target, the air comes back past it
const UP=.9,LAND=18.6,PASS=4.2,BACK=13.2,REACH=160,FLAT=.17;
// The floor is pressed down for a moment before it goes: the ring hardly moves in the first frame and then runs.
const front_=h=>{const e=max(0,h-.5);return 18+(REACH-18)*(1-exp(-e/2.4))/(1-exp(-(PASS-.5)/2.4))*(h>PASS?1+.16*(1-exp(-(h-PASS)/7)):1);};
// how high his feet are
const high=g=>g<UP?0:g<7.8?20+100*(1-(1-(g-UP)/6.9)**2):g<12.6?mix(120,124,smooth(7.8,12.6,g)):g<LAND?124-116*((g-12.6)/5.85)**2:0;

const plan=keep(seed=>{
  const q=dice(seed,683),cloud=o=>({...o,u:q()*256,v2:q()*256});
  return {
    leap:Array.from({length:26},(_,i)=>cloud({s:i&1?1:-1,x:q.in(2,14),v:q.in(1.4,6.4),up:q.in(.1,1),r:q.in(11,18),life:q.in(11,20),at:UP+q.in(-.2,.8)})),
    pull:Array.from({length:14},()=>({x:q.in(-24,24),k:q.in(.3,.96),life:q.in(7,14),at:UP+q.in(0,3.2),long:q.in(12,38)})),
    dive:Array.from({length:18},()=>({x:q.in(-26,26),lag:q.in(66,104),long:q.in(26,96),at:q.in(13.2,15.6),fat:q()<.3?2:1})),
    flee:Array.from({length:16},(_,i)=>cloud({s:i&1?1:-1,x:q.in(8,24),v:q.in(2.5,9),at:q.in(15.6,17.4),r:q.in(8,13),up:q.in(.1,.5),life:q.in(9,15)})),
    cracks:Array.from({length:10},(_,i)=>split(q,(i+q.in(.2,.8))/10*TAU,q.in(56,140)*(i%3?1:1.2),.5)),
    // the floor that the wave lifts: plates side by side round the ring, of unlike breadth and height, each with a broken upper edge
    plates:(()=>{const L=[];let a=q()*.2;while(a<TAU){const d=q.in(.05,.13)+.17*q()**2;L.push({a:a+d/2,half:d*q.in(.4,.62),tall:q.in(.38,.86)+.5*q()**2.2,lean:q.in(.1,.9),skew:q.in(-9,9),out:q.in(-.09,.05),late:q.in(-.5,2.4),top:Array.from({length:5},(_,i)=>q.in(.5,1.1)*(i===0||i===4?.8:1)),foot:q.in(-3,3),fall:q.in(.8,1.3)});a+=d*q.in(.72,1.12);}return L;})(),
    // small stuff that runs in front of the wave and hides its foot
    spill:Array.from({length:40},(_,i)=>({...piece(q,1.3,.7),a:(i+q())/40*TAU,k:q.in(.93,1.1),r:q.in(1.8,4.6),hop:q.in(2,12),turn:q.in(-.5,.5),life:q.in(17,34)})),
    slabs:Array.from({length:9},(_,i)=>{const a=(i+q.in(.1,.9))/9*TAU;return {a,d:q.in(27,42),w:q.in(8,15),lift:q.in(9,21),tip:q.in(.5,1.1),life:q.in(12,19),at:q.in(.9,2.1)};}),
    // the bank that the wave leaves, and the stem where the air runs together. The floor is pressed down first, so both come a little later
    bank:Array.from({length:46},(_,i)=>cloud({a:(i+q())/46*TAU,k:q.in(.62,1.02),r:q.in(15,27),up:q.in(.05,.5),life:q.in(38,70),at:q.in(.7,2.4)})),
    stem:Array.from({length:24},(_,i)=>cloud({x:q.in(-16,16),v:q.in(-1,1),up:q.in(4,11)*(i<14?1:.45),r:q.in(17,29),life:q.in(50,74),at:q.in(1,6)+(i<14?0:4)})),
    suck:Array.from({length:30},(_,i)=>({s:i&1?1:-1,x:q.in(168,226),v:q.in(9,17),y:q.in(2,22),at:q.in(8.6,14.5),long:q.in(16,44),life:q.in(9,15)})),
    rocks:Array.from({length:19},(_,i)=>{const big=i<5,r=big?q.in(6.5,10):q.in(2.2,5),a=q.in(-.6,.6),v=big?q.in(8,11):q.in(11,21)*(1.1-r*.045);return {...(big?block(q):piece(q,1.15,.9)),vx:sin(a)*v*(big?.9:1),vy:cos(a)*v,x:q.in(-16,16),r,turn:q.in(-.5,.5)*(big?.3:1),at:big?q.in(1.4,2.4):q.in(.4,1.4),life:q.in(66,88)};}),
    grit:Array.from({length:64},()=>{const u=q.in(-1,1),v=q.in(6,21)*(1-.35*abs(u));return {vx:sin(u*.75)*v,vy:cos(u*.75)*v,x:u*14,life:q.in(36,84),c:floor(q.in(1,5)),at:q.in(.4,2)};}),
    sparks:Array.from({length:54},(_,i)=>{const low=i<20,s=q()<.5?-1:1,a=low?(s>0?q.in(.05,.5):PI-q.in(.05,.5)):PI/2+q.in(-1.1,1.1),v=low?q.in(12,28):q.in(13,31);return {vx:cos(a)*v,vy:sin(a)*v,life:low?q.in(6,14):q.in(8,19),at:q.in(.5,1.8)};}),
    dash:Array.from({length:18},()=>{const v=q.in(4,14),a=q.in(.05,1.75);return {...piece(q,1.3,.8),vx:cos(a)*v,vy:sin(a)*v+1,r:mix(1.8,6,q()**2),turn:q.in(-.5,.5),at:q.in(0,.8),life:q.in(20,34)};}),
    glows:Array.from({length:22},()=>({a:q()*TAU,d:q.in(12,84),life:q.in(24,60),ph:q()*9})),
  };
});

export function halves(n,seed=1){
  const t=floor(n),E=easel(W,H),{back,front,put,halo,trail,poly,chunk,seam}=E;
  if(!(t>=0&&t<LAST))return {back,front};
  const P=plan(seed),g=t+.2,h=g-LAND,own=seed%97*.37,fade=1-smooth(84,95,h),{gash}=edges(E,W,H),rear=[],near=[];
  // a cloud: puffs [x, y, radius, how far gone, two numbers for its grain] add up, so that it is thick where many meet and thins at the rim
  const smoke=(L,ink)=>{
    let a=W,b=0,c=H,d=0;for(const p of L)if(p[2]>=.8&&p[3]<1){a=min(a,p[0]-p[2]);b=max(b,p[0]+p[2]);c=min(c,p[1]-p[2]);d=max(d,p[1]+p[2]);}
    a=max(1,floor(a)-2);b=min(W-2,ceil(b)+2);c=max(1,floor(c)-2);d=min(H-2,ceil(d)+2);if(b<=a||d<=c)return;
    const w=b-a+1,Z=new Float32Array(w*(d-c+1)),D=new Float32Array(Z.length);
    for(const [x,y,r,thin,u,v] of L){
      if(r<.8||thin>=1)continue;
      const s=max(.9,20/r);
      for(let j=max(c+1,floor(y-r));j<=min(d-1,y+r);j++)for(let i=max(a+1,floor(x-r));i<=min(b-1,x+r);i++){
        const X=i+.5-x,Y=j+.5-y,e=(X*X+Y*Y)/r/r;if(e>=1)continue;
        const f=grain(X*s+u,Y*s+v),m=(1-e)*(.35+1.2*f)-thin*1.05;if(m<=0)continue;
        const o=(j-c)*w+i-a;D[o]+=m;Z[o]=max(Z[o],(1-e)*r*(.55+.7*f));
      }
    }
    for(let j=c+1;j<d;j++)for(let i=a+1;i<b;i++){
      const o=(j-c)*w+i-a,m=D[o];if(m<.09)continue;
      const p=Z[o+1]-Z[o-1],e=Z[o+w]-Z[o-w];ink(i,j,(.45*p+.72*e+1.9)/sqrt(p*p+e*e+12),m<.2?.2:m<.36?.4:m<.6?.62:.82);
    }
  };
  const puff=(L,x,y,r,p,a,thin=1.12)=>{const u=a/p.life;if(a>=0&&u<1)L.push([x,y,r*(.58+.8*sqrt(u)),max(0,u*thin-.1),p.u+a*.35,p.v2]);};

  // ---- the leap: dust kicked out under him, threads of air drawn up after his feet
  for(const p of P.leap){const a=g-p.at;puff(rear,OX+p.s*(p.x+p.v*slow(a,.16)),OY-4-p.up*slow(a,.1),p.r,p,a);}
  for(const p of P.pull){const a=g-p.at;if(a<=0||a>=p.life)continue;const u=a/p.life,y=OY-high(g)*p.k*(1-.12*u),x=OX+p.x*(1-.35*u);for(let i=0;i<p.long*(1-u*.5);i++)put(back,x+sin((i+a*3)*.12+p.x)*1.6,min(OY-1,y+i),SMOKE[i<4?6:i<p.long*.4?4:3],(1-u)*(1-i/p.long));}
  // ---- the fall: lines hang above him, a bow of pressed air runs before his feet, and the floor feels it before he is there
  if(h<2.4)for(const p of P.dive){const a=g-p.at;if(a<=0)continue;const y=OY-high(min(g,LAND))-p.lag,l=p.long*min(1,a/3),k=h>0?1-h/2.4:1;for(let i=0;i<l;i++)for(let d=0;d<p.fat;d++)put(back,OX+p.x*(1-.2*i/l)+d,y-i,a>2.4?FIRE[i<l*.22?6:i<l*.45?5:i<l*.7?3:2]:SMOKE[4],k*(1-i/l));}
  if(g>14.5&&h<0){const k=smooth(14.5,18,g),y=OY-high(g)+9;for(let i=-30;i<=30;i+=.6){const e=1-(i/30)**2,b=y-(i*i)/30*(.9+.5*k);for(let d=0;d<3.6*e*k;d++)put(front,OX+i,b-d,FIRE[d<1?7:d<2?5:3],k*(.3+e));}halo(LAMP,OX,y-8,36,.42*k);}
  for(const p of P.flee){const a=g-p.at;puff(rear,OX+p.s*(p.x+p.v*slow(a,.12)),OY-3-p.up*a,p.r,p,a);}

  if(h>0){
    const heat=clamp(1-h/22)**1.4,fr=front_(h),sink=h<2.4?1:exp(-(h-2.4)/7);
    // the dent. It is deepest at once and stays; its floor lies in the dark, its far lip catches the light
    for(let j=-9;j<=11;j++)for(let i=-39;i<=39;i++){const d=(i/36)**2+(j/8.8)**2,w=.22*soft(i/6+own,j/3);if(d+w>1.1)continue;const e=heat*(1.3-d)-.1*w;put(back,OX+i,OY+1+j,e>.14?FIRE[clamp(round(e*7.2-(d>.7?1:0)),0,7)]:STONE[d<.55?0:d<.86?1:j<0?2:4],fade);}
    for(const c of P.cracks)seam(back,c,OX,OY+1,.2,26,h,24,FIRE.slice(0,8),STONE[0],STONE[3],fade,(x,y,e)=>halo(LAMP,x,y,14,.26*e));
    for(const p of P.glows){const u=(h-3)/p.life;if(u<0||u>=1)continue;const f=(1-u)*(.6+.4*sin(h*.77+p.ph)),x=OX+cos(p.a)*p.d,y=OY+2+sin(p.a)*p.d*.2;if(f>.12){put(back,x,y,FIRE[f>.55?6:f>.3?4:2]);if(f>.4){put(back,x+1,y,FIRE[3]);halo(LAMP,x,y,8,.24*f);}}}

    // the wave. The floor is lifted in plates that lean outwards, glowing where they were torn off and stone above; behind it they drop
    const u=clamp((h-.3)/17);
    if(u<1&&h>.3){
      const tall=h<1.4?16+26*(h-.3):82*(1-u)**1.5+2,hot=clamp(1.14-h/8.4);
      const draw=(p,f)=>{
        const c=cos(p.a),s=sin(p.a),v=clamp((h-p.late*.6)/(15*p.fall)),r=fr*(1+p.out)-4*max(0,p.late),up=tall*p.tall*(s>0?.72:.66+.34*abs(c))*smooth(-.2,1.5,h-.5-p.late*.5)*(1-smooth(.62,1,v));if(up<2)return;
        const at=(a,o,z)=>[OX+cos(a)*(r+o),OY+1+sin(a)*(r+o)*FLAT-z],Q=[at(p.a-p.half,0,-p.foot)],n=p.top.length;
        for(let i=0;i<n;i++){const [x,y]=at(p.a-p.half+2*p.half*i/(n-1),up*p.lean*.55,up*p.top[i]);Q.push([x+p.skew*up/40,y]);}Q.push(at(p.a+p.half,0,p.foot));
        const lit=c<-.25?1:c>.5?-1:0,base=OY+1+s*r*FLAT;
        poly(f,Q,(x,y)=>{const z=(base-y)/up,e=hot*1.2-z*(.86+.9*clamp(h/4))-.05*p.late+.2*soft(x/5,y/4+h);if(e>.12)return FIRE[clamp(floor(e*7.6),1,7)];return STONE[clamp((z>.74?3:z>.4?2:1)+lit+(soft(x/4+p.a*9,y/6)>.45?-1:0),0,4)];});
        // the broken edge on top takes the light
        for(let i=1;i<n;i++){const [x,y]=Q[i],[X,Y]=Q[i+1],m=ceil(max(abs(X-x),abs(Y-y),1));for(let j=0;j<=m;j++)if(X-x>-.5&&(y>=Y||j%5))put(f,mix(x,X,j/m),mix(y,Y,j/m),hot>.85?FIRE[4]:hot>.62?FIRE[2]:STONE[4]);}
      };
      const S=[...P.plates].sort((a,b)=>sin(a.a)-sin(b.a));
      for(const p of S)draw(p,sin(p.a)<0?back:front);
      for(const p of P.spill){const a=h-.8;if(a<=0||a>=p.life)continue;const s=sin(p.a),w=min(a,15),y=abs(p.hop*sin(PI*min(1,w/5)))*(1-w/22);chunk(s<0?back:front,p,OX+cos(p.a)*front_(h)*p.k,OY+2+s*front_(h)*p.k*FLAT-y,p.r*min(1,(p.life-a)/7),p.turn*w,a<2.6?[FIRE[1],FIRE[2],FIRE[4],FIRE[5]]:STONE,{k:fade});}
      for(const s of [-1,1])halo(LAMP,OX+s*fr,OY-8,40,.5*(1-u)**2.4);
      halo(LAMP,OX,OY+fr*FLAT,30,.3*(1-u)**2,2.4);
    }
    // the air comes back: thin low streams run in again past the target, slowly at first
    for(const p of P.suck){const a=h-p.at;if(a<=0||a>=p.life)continue;const w=a/p.life,x=p.x-p.v*(a*a/(a+3)),l=p.long*sin(PI*w);if(x<24)continue;for(let i=0;i<l;i++)put(p.y<9?front:back,OX+p.s*(x+i),OY-2-p.y*(1+.4*w)-(i/12)**2*.6,SMOKE[i<l*.25?7:i<l*.5?5:4],min(1,(1-w)*1.8*(1-i/l)));}

    // the cloud: a low bank that the wave leaves behind, drawn in when the air returns, and a stem that rises where the air runs together
    for(const p of P.bank){const a=h-p.at;if(a<=0)continue;const r=front_(h-.6)*p.k*(1-.3*smooth(8,22,a)),s=sin(p.a);puff(s<.25?rear:near,OX+cos(p.a)*r,OY+s*r*FLAT-p.r*.55-p.up*a,p.r*(s<.25?1:.72),p,a);}
    for(const p of P.stem){const a=h-p.at;if(a<=0)continue;const e=slow(a,.062);puff(rear,OX+p.x*(1+a*.012)+p.v*e*(.4+a*.012),OY-14-p.up*e,p.r*(1+a*.006),p,a,1.2);}
  }
  const warm=h>0?exp(-h/6):0,dust=f=>(x,y,l,m)=>{if(y>OY+38)return;const hot=warm*clamp(1.15-hypot(x-OX,(y-OY)*1.3)/130)-(l>.6?.18:0);put(f,x,y,hot>.3?GLOW[hot>.62?1:0]:DUST[l>.76?3:l>.5?2:l>.16?1:0],m*(f===front?.8:1));};
  if(rear.length)smoke(rear,dust(back));
  if(near.length)smoke(near,dust(front));

  if(h>0){
    // slabs of the floor tip up round the dent and fall back into it
    for(const p of P.slabs){const w=(h-p.at)/p.life;if(w<=0||w>=1)continue;const l=sin(PI*w**.6),x=OX+cos(p.a)*p.d*(1+.3*w),y=OY+2+sin(p.a)*p.d*.3-p.lift*l,b=p.tip*l*(cos(p.a)<0?-1:1),X=cos(b)*p.w,Y=sin(b)*p.w;poly(sin(p.a)<0?back:front,[[x-X,y-Y],[x+X,y+Y],[x+X*.8,y+Y+6+4*l],[x-X*.7,y-Y+5+4*l]],(i,j)=>{const v=j-y-(i-x)*Y/X;return v<2?(h<5?FIRE[5]:STONE[4]):v<4?STONE[2]:h<8?FIRE[1]:STONE[1];});}
    for(const p of P.grit){const a=h-p.at;if(a<=0||a>=p.life)continue;const [x,y]=toss(p.vx,p.vy,0,.9,.32,a),k=min(1,(p.life-a)/9)*fade,X=OX+p.x+x;put(front,X,OY-1-y,a<4?FIRE[5]:STONE[p.c],k);if(p.c>2)put(front,X+1,OY-1-y,a<4?FIRE[3]:STONE[p.c-1],k);}
    for(const p of P.rocks){const a=h-p.at;if(a<=0||a>=p.life)continue;const [x,y,b]=toss(p.vx,p.vy,2,.95,.28,a),k=min(1,(p.life-a)/9)*fade,T=a<2.6?[FIRE[1],FIRE[2],FIRE[4],FIRE[6]]:a<3.6?[FIRE[1],FIRE[2],STONE[2],STONE[4]]:a<5.5?[FIRE[1],STONE[1],STONE[2],STONE[4]]:STONE;chunk(front,p,OX+p.x+x,OY-y-p.r*.6,p.r,p.turn*(b>2?26:min(a,26)),T,{k,land:OY+(p.r>6?3:1)});}
    // the blow itself: it goes flat, both ways along the floor, and stands for two frames while the floor is pressed down
    if(h<6){
      const k=floor(h),go=max(0,h-1.8);
      gash(front,OX,OY+1,0,{long:[84,112,104,92,76,56][k],back:[84,112,104,92,76,56][k],wide:[12,15,9,5.6,3.6,2.4][k],key:own+3,flow:h*2,torn:clamp(go*.15),cool:max(0,h-1)*.7,tones:FIRE,low:OY+9});
      if(k<5)for(const [a,l,w] of [[-1.34,1,1],[-1.86,.72,.8]])gash(front,OX+cos(a)*8,OY-1,a,{long:[30,62,66,60,46][k]*l,back:4,wide:[10,13,8,5,3.2][k]*w,key:own+7+a,flow:h*3,torn:.1+clamp(go*.2),cool:max(0,h-1)*.8,tones:FIRE,low:OY+3});
    }
    // the wave runs against the target: it breaks there, on the frame of the hit
    const e=h-PASS;
    if(e>0){
      const k=floor(e),x=OX+REACH-8;
      if(k<6)gash(front,x-6,OY-4,-.2,{long:[46,60,58,48,36,22][k],back:[20,22,18,12,8,4][k],wide:[10,13,9,5.6,3.6,2.4][k],key:own+21,flow:e*3,torn:.36+clamp((e-1)*.15),cool:.4+max(0,e-1)*.75,tones:FIRE,low:OY+4});
      for(const p of P.dash){const b=e-p.at;if(b<=0||b>=p.life)continue;const [X,Y,c]=toss(p.vx,p.vy,0,.8,.28,b);chunk(front,p,x+X,OY-Y-p.r*.5,p.r*min(1,(p.life-b)/6),p.turn*(c>1?12:min(b,12)),b<3?[FIRE[1],FIRE[2],FIRE[4],FIRE[6]]:STONE,{land:OY+1,k:fade});}
      halo(LAMP,x+6,OY-14,46,.46*exp(-e/3.4));
    }
    for(const p of P.sparks){const a=h-p.at;if(a<=0||a>=p.life)continue;const at=s=>[OX+p.vx*s,min(OY-1,OY-3-p.vy*s+.44*s*s)],[x,y]=at(slow(a,.06)),[X,Y]=at(slow(max(0,a-1.5),.06)),w=a/p.life;trail(front,x,y,X,Y,1,v=>FIRE[clamp(round(7-w*4-v*2),1,7)],w<.4?2:1);}
    halo(LAMP,OX,OY-20,120,h<2?.54:.5*exp(-(h-2)/5));halo(LAMP,OX,OY,66,.42*clamp(1-h/22)**1.4,1.7);
  }
  E.develop(40);
  return {back,front};
}
export const render=(n,seed=1)=>whole(halves(n,seed));
