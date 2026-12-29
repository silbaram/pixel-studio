// A second drawing of moves/pistol-shots, twice as fine, from its own code: nothing is scaled up from the old frames.
// Kept from the original: three aimed shots a third of a second apart; a spiky flash with a white core, a tracer that is
// at the target in four frames, a hot spark there each time, a curl of smoke and a brass case; seventy-eight frames, once.
// New: no two shots look the same, and each one meets what the last one left. Gas leaves the muzzle in a cone with a knot
// of light in it and kicks out behind, the smoke hangs where the barrel was and the next shot blows a hole through it, the
// case is thrown up over his shoulder, rings on the floor and rolls to a stop beside the others. The slug is a needle, not
// a beam: it draws a thin line that breaks into drops. The third hit is the heaviest.
// `halves` gives what lies behind the figures and what lies before them; `render` puts the one over the other.
// Outside the seventy-eight frames there is nothing at all.
import {clamp,dice,grain,keep,mix,smooth} from '../remake-1/relief-forge.js';
import {over,ramp} from '../remake-2/quiet-ink.js';

const W=756,H=152,LAST=78,OX=222,OY=144,{sin,cos,floor,ceil,round,min,max,abs,sqrt,exp,PI}=Math,TAU=PI*2;
const FIRE=ramp('#4a1712 #8a1f17 #c9281f #f2561d #ff8a2a #ffc23d #ffe26b #fff3a6 #ffffff');
const BRASS=ramp('#4a2e10 #8c5c1c #d9a441 #ffe39a');
const SMOKE=ramp('#3b3644 #544e5e #6f6979 #8c8596 #aca5b5 #cbc4d2');
const LAMP=[255,126,4];
// frames of the shots and of the hits; the muzzle, the line of flight and the face of the target
const SHOTS=[4.2,12.6,21],FLY=3.6,MX=OX+57,MY=OY-64,FACE=OX+340,TY=OY-60,SPEED=(FACE-MX-8)/FLY;
// where the muzzle is `a` frames after a shot: thrown up at once, let down in two steps, lowered at the end
const muzzle=(g,a)=>{const k=a<0?0:a<2.5?1:a<4.2?.36:0,d=smooth(36,50,g);return [mix(mix(MX,OX+52,k),OX+36,d),mix(mix(MY,OY-80,k),OY-26,d)];};

const plan=keep(seed=>{
  const q=dice(seed,602);
  return SHOTS.map((at,s)=>({
    at,big:s===2?1.3:1,
    spikes:Array.from({length:9},(_,i)=>{const a=[0,.34,-.36,.82,-.86,1.5,-1.55,2.5,-2.6][i]+q.in(-.13,.13);return {a,l:[62,38,38,25,25,20,22,17,17][i]*q.in(.72,1.25),w:[7,5.4,5.4,4.6,4.6,4,4,3.6,3.6][i]};}),
    spit:Array.from({length:13},()=>{const a=q.in(-.42,.42),v=q.in(9,27);return {vx:cos(a)*v,vy:-sin(a)*v,life:q.in(3,8),at:q.in(0,.5)};}),
    puffs:Array.from({length:17},(_,i)=>({late:i<6?q.in(0,.6):q.in(1,13),vx:i<6?q.in(2.4,7.6):q.in(.2,1.2),vy:i<6?q.in(-.8,.8):q.in(.5,1.2),r:i<6?q.in(7,12):q.in(4.5,8),life:i<6?q.in(16,27):q.in(16,30),u:q()*256,v2:q()*256,curl:q.in(-.5,1)})),
    drops:Array.from({length:14},(_,i)=>({d:(i+q())/14,y:q.in(-1,1),fall:q.in(.02,.09),life:q.in(4,10),l:q.in(3,10)})),
    shell:{vx:-q.in(2.3,4.6),vy:q.in(7.6,10),turn:(q()<.5?-1:1)*q.in(.9,1.5),ph:q()*TAU,roll:q.in(-.5,.5)},
    sparks:Array.from({length:s===2?30:20},(_,i)=>{const b=i%3===0,a=b?PI+q.in(-.9,.9):q.in(-.75,.6),v=q.in(7,b?15:25)*(s===2?1.12:1);return {vx:cos(a)*v,vy:-sin(a)*v+1.5,life:q.in(5,13),at:q.in(0,.7)};}),
    bits:Array.from({length:s===2?9:6},()=>({vx:q.in(-5,7),vy:q.in(2,8),life:q.in(14,26),turn:q.in(.3,1),c:q()<.5?4:5})),
    rays:Array.from({length:7},(_,i)=>{const a=.06+i/7*TAU+q.in(-.2,.2);return {a,l:(i===0?44:q.in(13,26))*(s===2?1.25:1),w:q.in(2.8,4.4)};}),
  }));
});

export function halves(n,seed=1){
  const t=floor(n),make=()=>({w:W,h:H,color:new Uint32Array(W*H),light:new Uint32Array(W*H)}),back=make(),front=make();
  if(!(t>=0&&t<LAST))return {back,front};
  const P=plan(seed),g=t+.02,slow=(a,k)=>(1-exp(-a*k))/k;
  const put=(f,x,y,c,k=1)=>{x=floor(x);y=floor(y);const e=min(x,W-1-x,y,H-1-y);if(e<2)return;k=min(1,k)*(e<12?smooth(1,12,e):1);if(k>.03)over(f.color,y*W+x,c,k);};
  const glow=new Float32Array(W*H),shine=(x,y,r,power,wide=1)=>{
    for(let j=max(1,floor(y-r));j<=min(H-2,ceil(y+r));j++)for(let i=max(1,floor(x-r*wide));i<=min(W-2,ceil(x+r*wide));i++){const q=((i+.5-x)/wide)**2+(j+.5-y)**2;if(q<r*r){const v=power*(1-sqrt(q)/r)**1.7,o=j*W+i;if(v>glow[o])glow[o]=v;}}
  };
  const trail=(f,x,y,X,Y,k,ink,fat=1)=>{const L=max(1,ceil(max(abs(X-x),abs(Y-y)))),up=abs(X-x)>abs(Y-y);for(let i=0;i<=L;i++){const u=i/L,c=ink(u),q=k*(1-u*.6),w=round(fat*(1-u*.7));for(let d=0;d<max(1,w);d++)put(f,mix(x,X,u)+(up?0:d),mix(y,Y,u)+(up?d:0),c,q);}};
  // a cloud: puffs [x,y,radius,how far gone,two numbers for its grain,tag] add up, so that it is thick where many meet and thins at the rim
  const smoke=(L,ink)=>{
    let a=W,b=0,c=H,d=0;for(const p of L)if(p[2]>=.8&&p[3]<1){a=min(a,p[0]-p[2]);b=max(b,p[0]+p[2]);c=min(c,p[1]-p[2]);d=max(d,p[1]+p[2]);}
    a=max(1,floor(a)-2);b=min(W-2,ceil(b)+2);c=max(1,floor(c)-2);d=min(H-2,ceil(d)+2);if(b<=a||d<=c)return;
    const w=b-a+1,Z=new Float32Array(w*(d-c+1)),D=new Float32Array(Z.length),Q=new Uint8Array(Z.length);
    for(const [x,y,r,thin,u,v,tag] of L){
      if(r<.8||thin>=1)continue;
      const s=max(.9,20/r);
      for(let j=max(c+1,floor(y-r));j<=min(d-1,y+r);j++)for(let i=max(a+1,floor(x-r));i<=min(b-1,x+r);i++){
        const X=i+.5-x,Y=j+.5-y,q=(X*X+Y*Y)/r/r;if(q>=1)continue;
        const g=grain(X*s+u,Y*s+v),m=(1-q)*(.35+1.2*g)-thin*1.05;if(m<=0)continue;
        const o=(j-c)*w+i-a,z=(1-q)*r*(.55+.7*g);D[o]+=m;if(z>Z[o]){Z[o]=z;Q[o]=tag;}
      }
    }
    for(let j=c+1;j<d;j++)for(let i=a+1;i<b;i++){
      const o=(j-c)*w+i-a,m=D[o];if(m<.09)continue;
      const p=Z[o+1]-Z[o-1],q=Z[o+w]-Z[o-w];ink(i,j,(.45*p+.72*q+1.9)/sqrt(p*p+q*q+12),m<.2?.2:m<.36?.4:m<.6?.62:.82,Q[o]);
    }
  };
  // thrown up at `vy` from `h` above the floor: how far along it is after `g` frames and how high; it bounces with what is left
  const toss=(vx,vy,h,G,b,g)=>{
    let x=0;for(let i=0;i<4;i++){const v=sqrt(vy*vy+2*G*h),T=(vy+v)/G;if(g<T)return [x+vx*g,h+vy*g-G*g*g/2,i];x+=vx*T;g-=T;vy=v*b;h=0;vx*=.55;if(vy<.35)break;}
    return [x,0,9];
  };
  // spikes with a rim, a body and a core, all from one root
  const burst=(x,y,L,k,th,skin,root=0)=>{for(const [grow,sh,c] of skin)for(const p of L){const l=p.l*k*sh,X=cos(p.a),Y=sin(p.a);for(let d=root*l;d<=l;d+=.6){const v=d/l,e=(p.w*th*min(1,.35+v*4)*(1-v)**1.1+grow);if(e<.3)continue;for(let i=-e;i<=e;i+=.6)put(front,x+X*d-Y*i,y+Y*d+X*i,FIRE[c]);}}};

  // ---- smoke. The first of a shot is shoved forward, the rest creeps out of the barrel; every later shot blows it aside
  const L=[];
  P.forEach((s,i)=>{for(const p of s.puffs){
    const born=s.at+p.late,a=g-born,u=a/p.life;if(a<=0||u>=1)continue;
    const [mx,my]=muzzle(born,born-s.at),e=slow(a,.2);let x=mx+3+p.vx*e+p.curl*a*.35,y=my-p.vy*(p.late<1?e:a)-a*.16-(p.late<1?a*.2:0);
    for(const o of SHOTS)if(o>born+.5&&g>o){const w=(1-exp(-(g-o)*.5)),d=y-MY,near=exp(-(((x-MX-14)/46)**2));y+=(d<0?-1:1)*w*13*exp(-abs(d)/18)*near;x+=w*15*exp(-abs(d)/12)*near;}
    L.push([x,y,p.r*(.55+.95*sqrt(u)),u*1.1-.04,p.u+a*.5,p.v2,a<2.4?1:0]);
  }});
  if(L.length)smoke(L,(x,y,l,m,q)=>put(front,x,y,q&&l<.75?FIRE[l>.45?5:4]:SMOKE[l>.78?5:l>.56?4:l>.3?3:l>.06?2:1],m*.92));

  for(const s of P){
    const a=g-s.at,h=a-FLY;if(a<=0)continue;
    // ---- the slug and its line: a needle with a white head; the line is hottest next to it and breaks into drops
    const x1=MX+8+min(a,FLY)*SPEED,x0=MX+10;
    if(a<FLY+.45){const y=mix(MY,TY,(x1-MX)/(FACE-MX));for(let i=0;i<34;i++){const v=i/34,e=(1-v)*2.3;for(let d=-e;d<=e;d+=.7)put(front,x1-i,y+d+(MY-TY)*.1*v,FIRE[v<.25?8:v<.5?7:v<.75?5:3]);}for(let d=-5;d<=5;d++)put(front,x1-3-abs(d)*1.5,y+d,FIRE[7],1-abs(d)*.14);shine(x1-8,y,38,.55,1.6);}
    if(a<9)for(let x=x0;x<x1-26;x++){const v=(x-MX)/(FACE-MX),b=a-(x-MX-8)/SPEED,u=b/6;if(u>=1||grain(x*.75,s.at*9+b*1.5)<u*1.25-.12)continue;const y=mix(MY,TY,v)+b*b*.03;put(front,x,y,FIRE[clamp(round(6.6-u*5),2,7)],1-u*.5);if(u<.32)put(front,x,y+1,FIRE[4],.8);}
    for(const p of s.drops){const x=mix(MX+30,FACE-14,p.d),b=a-(x-MX-8)/SPEED;if(b<=1||b>=p.life)continue;const u=b/p.life,y=mix(MY,TY,p.d)+p.y*b*.5+p.fall*b*b;for(let i=0;i<p.l*(1-u);i++)put(front,x+b*1.4-i,y,FIRE[clamp(round(6-u*4-i*.25),1,6)]);}

    // ---- the flash: a cone of gas with a knot of light in it, jets to the sides and back; one bright frame, one that tears off
    if(a<2.9){
      const f=t-ceil(s.at),[kx,ky]=muzzle(g,a),x=MX,y=MY;
      if(f===0){burst(x+1,y,s.spikes,s.big,1,[[1.6,1,2],[.2,.9,4],[-1,.74,6],[-2,.55,8]]);for(let i=0;i<40*s.big;i++){const v=i/40/s.big,e=(3+11*sin(PI*v)**.8)*(1-v*.35);for(let d=-e;d<=e;d+=.7){const m=abs(d)/e;put(front,x+i,y+d,FIRE[m<.45?8:m<.7?7:m<.88?5:3]);}}
        // up through the brake towards where the gun is already kicked
        trail(front,x-1,y-3,kx+1,ky-7,1,v=>FIRE[v<.4?7:v<.7?5:3],5);}
      else if(f<3){const o=f*15;burst(x+o*.7,y,s.spikes.slice(0,5),s.big*(f===1?1.12:1.2),f===1?.62:.26,f===1?[[1,1,2],[-.4,.8,4],[-1.3,.5,6]]:[[.5,1,1],[-.5,.7,3]],f===1?.3:.62);for(let r=0;r<2;r++)for(let i=0;i<90;i++){const b=i/90*TAU,e=(7+f*5)*(1-r*.4);if(grain(b*20,f*9+s.at)<f*.3)continue;put(front,x+22+o+r*17+cos(b)*e*.34,y+sin(b)*e,FIRE[f===1?5:3],.9);}}
      shine(x+14,y,f===0?74:46,f===0?.62:.3/f);shine(x+10,OY-3,60,f===0?.3:.1,1.6);
    }
    for(const p of s.spit){const b=a-p.at;if(b<=0||b>=p.life)continue;const u=b/p.life,at=q=>[MX+4+p.vx*q,MY-p.vy*q+.12*q*q],[x,y]=at(slow(b,.12)),[X,Y]=at(slow(max(0,b-1.1),.12));trail(front,x,y,X,Y,1,v=>FIRE[clamp(round(7-u*3.5-v*2.5),1,7)]);}

    // ---- the case: up and over the shoulder, turning; it rings on the floor, hops, and rolls out
    {const c=s.shell,[x,y,b]=toss(c.vx,c.vy,74,.95,.4,a),X=OX+40+x+(b>3?c.roll*8:0),r=b>3?0:c.ph+c.turn*a*(b?.6:1),k=1-smooth(62,75,t),cx=cos(r),sy=sin(r);
      for(let i=-4;i<=4;i+=.5)for(let d=-1.6;d<=1.6;d+=.5)put(front,X+cx*i-sy*d,min(OY-1,OY-3-y+sy*i+cx*d),BRASS[i<-3?1:d<-.7?3:d<.6?2:1],k);
      if(b===0&&a<9&&t%2===0)put(front,X,OY-5-y,BRASS[3]);
      const T1=(c.vy+sqrt(c.vy**2+2*.95*74))/.95,z=a-T1;if(z>0&&z<4)for(const q of [-1,1])for(let i=2;i<5;i++)put(front,OX+40+c.vx*T1+q*(i+z*2.2),OY-1-i*.6-z*.7,BRASS[i<4?3:2],1-z*.22);}

    // ---- the hit: it goes in with a ragged star, spits back, and shakes loose what is on the far side
    if(h>-.35&&h<30){
      const w=max(0,h),x=FACE,y=TY,f=t-ceil(s.at+FLY);
      if(f<4&&f>=0){burst(x,y,s.rays,[.9,1.2,1.3,1.3][f],[1,.62,.3,.16][f],f<2?[[1.2,1,2],[0,.86,4],[-1,.62,6]]:[[.3,1,1],[-.4,.7,3]],[0,0,.36,.6][f]);if(f<2)for(let j=-8;j<=8;j++)for(let i=-8;i<=8;i++){const d=abs(i)+abs(j);if(d<(f?6:9)*min(1.15,s.big))put(front,x+i,y+j,FIRE[d<(f?3:6)?8:6]);}}
      if(w<6)for(let i=0;i<120;i++){const b=i/120*TAU,r=(6+20*(1-(1-w/6)**2))*s.big;if(grain(b*22+s.at,5)<w*.2-.15)continue;put(front,x+cos(b)*r*.42,y+sin(b)*r,FIRE[w<1.6?6:w<3.4?4:2]);}
      for(const p of s.sparks){const b=w-p.at;if(b<=0||b>=p.life)continue;const at=q=>[x+p.vx*q,min(OY-1,y-p.vy*q+.24*q*q)],[X,Y]=at(slow(b,.11)),[Z,V]=at(slow(max(0,b-1.4),.11)),u=b/p.life;trail(front,X,Y,Z,V,1,v=>FIRE[clamp(round(8-u*4.4-v*2.4),1,8)],u<.35?2:1);}
      for(const p of s.bits){if(w>=p.life)continue;const [X,Y,b]=toss(p.vx,p.vy,60,.8,.32,w),k=min(1,(p.life-w)/6);put(front,x+X,OY-2-Y,FIRE[w<4?7:p.c],k);put(front,x+X+cos(p.turn*w)*1.5,OY-2-Y+(b>1?0:sin(p.turn*w)*1.5),FIRE[p.c-2],k);}
      shine(x-2,y,52*s.big,(w<1?.55:.5*exp(-w/2.6)));shine(x,OY-3,40,.2*exp(-w/4),1.5);
    }
  }
  for(let o=0;o<glow.length;o++){let v=glow[o];if(v<=.01)continue;const x=o%W,y=o/W|0;v=min(1,v)*smooth(0,14,min(x,W-1-x,y,H-1-y));if(v>.01)front.light[o]=round(LAMP[0]*v)|round(LAMP[1]*v)<<8|round(LAMP[2]*v)<<16;}
  return {back,front};
}

export function render(n,seed=1){
  const {back,front}=halves(n,seed),o=back.color;
  for(let i=0;i<o.length;i++){const v=front.color[i];if(v)over(o,i,(v|0xff000000)>>>0,(v>>>24)/255);}
  return {w:W,h:H,color:o,light:front.light};
}
