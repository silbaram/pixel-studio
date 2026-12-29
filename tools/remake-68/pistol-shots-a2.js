// moves/pistol-shots, the second drawing in style A. In the first one (../remake-67/pistol-shots-a.js, unchanged) every hit was a long
// cone lying along the line of the shot, and the third looked like a beam. Here the target bursts where it is struck: short, broader
// across the shot than along it, torn at the rim, with scraps of sackcloth thrown out of it. The three shots, their unlike weight, the
// kick, the smoke, the cases and the frames of the hits (F8, F17, F25) are those of the first drawing.
import {clamp,dice,keep,mix,smooth} from '../remake-1/relief-forge.js';
import {ramp} from '../remake-2/quiet-ink.js';
import {easel,piece,slow,soft,toss,whole,FIRE,SMOKE} from '../remake-64/style-a.js';
import {edges} from '../remake-67/edge.js';

const W=756,H=152,LAST=78,OX=222,OY=144,{sin,cos,floor,ceil,round,min,max,abs,hypot,sqrt,exp,PI}=Math,TAU=PI*2;
const BRASS=ramp('#4a2433 #955032 #e0922e #ffd566 #fff6c4');
const STRAW=ramp('#3a2a3c #5a4048 #806054 #a98662 #cfae7c #ecd6a4');
const LAMP=[255,116,18];
// frames of the shots and of the hits; the muzzle, the line of flight and the face of the target
const SHOTS=[4.2,12.6,21],FLY=3.6,MX=OX+57,MY=OY-64,FACE=OX+340,TY=OY-60,SPEED=(FACE-MX-8)/FLY;
// the three do not weigh the same: how big, the way the slug tears the target, the way the gas is thrown aside
const MASS=[.86,1.02,1.34],TEAR=[.05,-.2,.15];
// the burst of each: lumps of fire that melt into one, [along the shot, across it, size, the way its points lie, how long they are].
// One is struck low, one high, the last is split open above and below
const BURST=[
  [[-1,1,8.4,-2.5,.8],[3,-7,5,-1.9,1],[4,6,4.2,2.2,.7]],
  [[0,-3,9,-2.2,.7],[-3,8,5.6,2.4,1],[7,-10,4.6,-1.1,1.1],[8,3,4,.4,.8]],
  [[-1,0,10.6,3,.6],[1,-13,7.4,-1.9,.95],[-4,12,8,2.2,.8],[9,-6,6,-.8,1],[6,18,4.4,1.4,1.1],[-9,-6,5,-2.7,1]],
];
// where the muzzle is `a` frames after a shot: thrown up at once, let down in two steps, lowered at the end
const muzzle=(g,a)=>{const k=a<0?0:a<2.5?1:a<4.2?.36:0,d=smooth(36,50,g);return [mix(mix(MX,OX+52,k),OX+36,d),mix(mix(MY,OY-80,k),OY-26,d)];};

const plan=keep(seed=>{
  const q=dice(seed,685),lump=(r,o)=>({r,key:q()*40,spin:q()<.5?1:-1,turn:q()*TAU,flat:q.in(.76,.96),...o});
  return SHOTS.map((at,s)=>({
    at,big:MASS[s],tear:TEAR[s],
    spit:Array.from({length:[10,12,17][s]},()=>{const a=q.in(-.36,.36)*(.3+.7*q()),v=q.in(9,29);return {vx:cos(a)*v,vy:-sin(a)*v,life:q.in(3,8),at:q.in(0,.5)};}),
    // five lumps are shoved out with the shot, the rest creeps out of the barrel
    puffs:Array.from({length:11},(_,i)=>{const b=q();return i<5?lump(mix(6,12,b)*MASS[s]**.5,{late:q.in(0,.6),vx:q.in(2.4,8),vy:q.in(-.8,1),life:q.in(17,25)+b*7,curl:q.in(-.3,1)}):lump(mix(3.4,7.4,b),{late:1+(i-5)*2.1+q.in(0,1),vx:q.in(.2,1.1),vy:q.in(.45,1.15),life:q.in(15,24)+b*8,curl:q.in(-.5,1)});}),
    drops:Array.from({length:11},(_,i)=>({d:(i+q())/11,y:q.in(-1,1),fall:q.in(.02,.09),life:q.in(4,9),l:q.in(3,10)})),
    shell:{vx:-q.in(2.3,4.6),vy:q.in(7.6,10),turn:(q()<.5?-1:1)*q.in(.9,1.5),ph:q()*TAU,roll:q.in(-1,1)},
    // the floor under his back foot answers each shot
    heel:Array.from({length:[2,3,5][s]},()=>{const b=q();return lump(mix(4,8.5,b)*MASS[s]**.4,{x:q.in(-6,6),v:q.in(1,3.6)*MASS[s],up:q.in(.08,.4),life:q.in(11,17)+b*6,at:.4+q.in(0,1),flat:q.in(.6,.8),spin:1});}),
    // back out of the hole, and out at the far side
    sparks:Array.from({length:[15,17,28][s]},(_,i)=>{const b=i%3===0,a=b?PI-TEAR[s]+q.in(-.8,.8):-TEAR[s]+q.in(-.6,.6)*(.3+.7*q()),v=q.in(8,b?16:27)*MASS[s]**.4;return {vx:cos(a)*v,vy:-sin(a)*v+1.2,life:q.in(5,12),at:q.in(0,.9),far:b?0:q.in(0,26)};}),
    // scraps of the sack, large and small, most of them back towards him; the last shot tears out the heaviest
    scraps:Array.from({length:[5,7,15][s]},(_,i)=>{const b=i%3?PI+q.in(-1.25,.9):q.in(-1,.5),v=q.in(3.4,10.5)*MASS[s]**.5;return {...piece(q,1.25,.62),vx:cos(b)*v*.9,vy:-sin(b)*v*.8+q.in(1,5.5),r:(i<[1,1,4][s]?q.in(3.4,5):q.in(1.7,3.1))*MASS[s]**.4,turn:q.in(.2,.7)*(q()<.5?-1:1),life:q.in(17,31),at:q.in(0,.7)+(i%4===3?.8:0),y:q.in(-9,9)*MASS[s]};}),
    straw:Array.from({length:[8,9,15][s]},(_,i)=>{const a=i%3?-TEAR[s]+q.in(-.9,.7):PI+q.in(-.8,.8),v=q.in(3,10);return {vx:cos(a)*v,vy:-sin(a)*v*.7+q.in(1,5),life:q.in(14,26),turn:q.in(.25,.8),ph:q()*TAU,l:q.in(2,4.6),c:floor(q.in(3,6)),far:i%3?q.in(10,34):0,at:q.in(.2,1.2)};}),
    puff:Array.from({length:[5,6,9][s]},(_,i)=>{const b=q();return lump(mix(2.8,6.2,b)*MASS[s]**.5,{vx:i%2?-q.in(1.6,6):q.in(1.6,6.4),vy:q.in(-2.6,2),far:i%2?0:26,life:q.in(8,12)+b*5,at:q.in(.2,1.2)});}),
  }));
});

export function halves(n,seed=1){
  const t=floor(n),E=easel(W,H),{back,front,put,halo,trail,blaze,chunk}=E;
  if(!(t>=0&&t<LAST))return {back,front};
  const P=plan(seed),g=t+.02,own=seed%97*.37,{gash,puffs}=edges(E,W,H);
  const as=(p,a,x,y,o={})=>{const u=a/p.life;return {x,y,r:p.r*(.44+.74*(1-exp(-a*.2))+.2*u),flat:p.flat,spin:p.spin,turn:p.turn+a*.06*p.spin,key:p.key,gone:smooth(.32,1,u),a:1,shade:.04-.1*u,...o};};

  // ---- smoke. The first of a shot is shoved forward, the rest creeps out of the barrel; every later shot blows a hole through it
  const L=[],D=[];let warm=0;
  P.forEach(s=>{
    const w=g-s.at;if(w>0&&w<3)warm=max(warm,1-w/3);
    for(const p of s.puffs){
      const born=s.at+p.late,a=g-born,u=a/p.life;if(a<=0||u>=1)continue;
      const [mx,my]=muzzle(born,born-s.at),e=slow(a,.2);let x=mx+3+p.vx*e+p.curl*a*.35,y=my-p.vy*(p.late<1?e:a)-a*.16-(p.late<1?a*.2:0);
      for(const o of SHOTS)if(o>born+.5&&g>o){const w=1-exp(-(g-o)*.6),d=y-MY+2,near=exp(-(((x-MX-14)/50)**2));y+=(d<0?-1:1)*w*17*exp(-abs(d)/20)*near;x+=w*20*exp(-abs(d)/13)*near;}
      L.push(as(p,a,x,y));
    }
    for(const p of s.heel){const a=w-p.at,u=a/p.life;if(a<=0||u>=1)continue;const o=as(p,a,OX-30+p.x-p.v*slow(a,.17),0);o.y=OY+1-o.r*p.flat*.5-p.up*a;D.push(o);}
  });
  puffs(D,{f:back,low:OY+1});
  puffs(L.sort((p,q)=>p.r-q.r),{f:front,warm:warm>.05?(x,y)=>1.25*warm*clamp(1.2-hypot(x-MX-8,(y-MY)*1.2)/46):null});

  for(const [i,s] of P.entries()){
    const a=g-s.at,h=a-FLY;if(a<=0)continue;
    // ---- the slug and its line: a needle with a white head; the line is hottest next to it and breaks into drops
    const x1=MX+8+min(a,FLY)*SPEED,x0=MX+10;
    if(h<0){const y=mix(MY,TY,(x1-MX)/(FACE-MX));for(let i=0;i<38;i++){const v=i/38,e=(1-v)*2.5*s.big**.5;for(let d=-e;d<=e;d+=.7)put(front,x1-i,y+d+(MY-TY)*.1*v,FIRE[v<.2?8:v<.42?7:v<.68?5:3]);}for(let d=-5;d<=5;d++)put(front,x1-3-abs(d)*1.7,y+d,FIRE[abs(d)<3?7:5]);halo(LAMP,x1-8,y,30,.4,1.7);}
    if(a<9)for(let x=x0;x<x1-(h<0?26:4);x++){const v=(x-MX)/(FACE-MX),b=a-(x-MX-8)/SPEED,u=b/6;if(u>=1||soft(x/6+s.at*3,b*.5)<u*2.4-1.1)continue;const y=mix(MY,TY,v)+b*b*.03;put(front,x,y,FIRE[clamp(round(6.8-u*6),1,7)]);if(u<.32)put(front,x,y+1,FIRE[3]);}
    for(const p of s.drops){const x=mix(MX+30,FACE-14,p.d),b=a-(x-MX-8)/SPEED;if(b<=1||b>=p.life)continue;const u=b/p.life,y=mix(MY,TY,p.d)+p.y*b*.5+p.fall*b*b;for(let i=0;i<p.l*(1-u);i++)put(front,x+b*1.4-i,y,FIRE[clamp(round(6-u*4-i*.25),1,6)]);}

    // ---- the flash: gas that is driven out along the barrel, whole for one frame, torn off in the next, and gone. A little of it goes up
    // through the slide, towards where the gun is already kicked
    if(a<3.9){
      const f=t-ceil(s.at),[kx,ky]=muzzle(g,a);
      if(f<4)gash(front,MX+[2,17,34,50][f],MY,0,{long:[58,54,44,30][f]*s.big,back:[13,15,14,10][f],wide:[14,10,5.4,2.6][f]*s.big,key:own+i*7+1,flow:f*4,torn:[0,.3,.55,.7][f],cool:[-.3,1.3,3,4.6][f],tones:FIRE});
      if(f<2)for(const [d,l] of [[-1,[1,.8,1.1][i]],[1,[.3,.62,.8][i]]])gash(front,MX+[2,9,5][i]+(d>0?9:0)+f*5,MY+d*3,d*[1.24,.74,.98][i]*(d>0?.7:1),{long:[24,28][f]*l*s.big,back:2,wide:[6,4][f]*s.big,key:own+i*7+d+4,flow:f*4,torn:[.1,.5][f],cool:[.6,2.6][f],tones:FIRE});
      if(f<2)trail(front,kx-20,ky-3,kx-28-7*f,ky-12-7*f,1,v=>FIRE[clamp(round((f?4:6)-v*3),1,7)],3);
      halo(LAMP,MX+14,MY,f===0?62:44,f===0?.56:.3/(f+.4));halo(LAMP,MX+10,OY-3,48,f===0?.26:.09,1.6);
    }
    for(const p of s.spit){const b=a-p.at;if(b<=0||b>=p.life)continue;const u=b/p.life,at=q=>[MX+4+p.vx*q,MY-p.vy*q+.12*q*q],[x,y]=at(slow(b,.12)),[X,Y]=at(slow(max(0,b-1.1),.12));trail(front,x,y,X,Y,1,v=>FIRE[clamp(round(7-u*4.4-v*2.4),1,7)]);}

    // ---- the case: up and over the shoulder, turning; it strikes the floor, hops, rings, rolls a little and lies
    {
      const c=s.shell,[x,y,b]=toss(c.vx,c.vy,74,.95,.42,a),T1=(c.vy+sqrt(c.vy**2+2*.95*74))/.95,z=a-T1,rest=b>3?1:0,k=1-smooth(63,75,t),settle=z>0?exp(-z/5):1;
      const X=OX+40+x+(z>0?c.roll*9*(1-exp(-z/9)):0),r=rest?.32*settle*sin(z*1.9):c.ph+c.turn*(z>0?T1+z*.45:a),cx=cos(r),sy=sin(r);
      for(let i=-5;i<=5;i+=.5)for(let d=-2;d<=2;d+=.5)put(front,X+cx*i-sy*d,min(OY-1,OY-3-y+sy*i+cx*d),BRASS[i>4?0:i<-4?1:d*cx+i*sy*.2<-1?(sin(a*2.1)>.7&&!rest?4:3):d*cx<.6?2:1],k);
      if(z>0&&z<5){const fx=OX+40+c.vx*T1;for(const q of [-1,1])for(let i=1;i<6;i++)put(front,fx+q*(i+z*2.6),OY-1-i*.7-z*.8+z*z*.22,BRASS[z<1.5?4:i<4?3:2],1-z*.18);}
      if(z>0&&z<9)puffs([{x:OX+40+c.vx*T1,y:OY-2,r:3+5*(1-exp(-z*.4)),flat:.62,spin:1,turn:z*.1,key:own+i,gone:smooth(.1,1,z/9),a:1}],{f:back,low:OY+1});
    }

    // ---- the hit. The sack bursts where it is struck, whole for two frames; holes open in it and it goes out from the middle. Nothing of
    // it, no ring and no light, is seen on a frame before the slug is there
    if(h>=0&&h<32){
      const w=h,x=FACE,y=TY,f=t-ceil(s.at+FLY);
      if(f>=0&&f<7){
        const z=[.84,1.06,1.12,1.1,1.02,.9,.76][f],e=min(f,6);
        blaze(BURST[i].map(([u,v,r,b,long],j)=>({x:x+5+u*(1+e*.09),y:y+v*z*(1+e*.05)+e*e*.06,r:r*z,heat:([.96,.92,.78,.62,.5,.4,.3][f])*(j?.93:1),ux:cos(b),uy:sin(b),long:long*(f?1.15:.95),key:own+i*7+j*2.3,hole:[0,.04,.3,.62,.95,1.25,1.5][f]})),{f:front,low:OY-1,flow:w*3,cap:f<2?1:.86});
        // the hole itself, dark in the middle of the fire
        if(f>1)for(let j=-7;j<=7;j++)for(let k=-5;k<=5;k++){const d=(k/3.2)**2+(j/4.8)**2+.4*soft(k/1.8+own+i,j/1.8);if(d<s.big*(1-(f-2)*.16))put(front,x+4+k,y+j,STRAW[d<.5?0:1]);}
      }
      // the face of the sack is pressed in, and springs back as a ring that is thickest on the side the slug came from
      if(w<7)for(let j=0;j<130;j++){const b=j/130*TAU,u=w/7,r=(7+19*(1-(1-u)**2))*s.big**.6;if(soft(b*3.2+s.at,5)<u*2.3-1.05)continue;const e=(1+1.6*max(0,-cos(b)))*(1-u);for(let d=0;d<e;d+=.7)put(front,x-u*7+cos(b)*(r*.38-d),y+sin(b)*(r-d),w<2?FIRE[d<1?6:4]:STRAW[clamp(round(5-u*3.6-d),1,5)]);}
      const S=[];for(const p of s.puff){const b=w-p.at;if(b<=0||b>=p.life)continue;const e=slow(b,.2);S.push(as(p,b,x+p.far+p.vx*e,y+p.vy*e+.03*b*b));}
      if(S.length)puffs(S,{f:front,tones:STRAW,low:OY});
      for(const p of s.scraps){const b=w-p.at;if(b<=0||b>=p.life)continue;const [X,Y,c]=toss(p.vx,p.vy,60-p.y,.8,.26,b);chunk(front,p,x+X,OY-Y,p.r*min(1,(p.life-b)/5),p.turn*(c>0?10:min(b,10)),b<2.2?[FIRE[1],FIRE[3],FIRE[5],FIRE[6]]:[STRAW[1],STRAW[2],STRAW[3],STRAW[5]],{land:OY});}
      for(const p of s.sparks){const b=w-p.at;if(b<=0||b>=p.life)continue;const at=q=>[x+p.far+p.vx*q,min(OY-1,y-p.vy*q+.24*q*q)],[X,Y]=at(slow(b,.11)),[Z,V]=at(slow(max(0,b-1.4),.11)),u=b/p.life;trail(front,X,Y,Z,V,1,v=>FIRE[clamp(round(7.6-u*5-v*2.4),1,8)],u<.35?2:1);}
      for(const p of s.straw){const b=w-p.at;if(b<=0||b>=p.life)continue;const [X,Y,c]=toss(p.vx,p.vy,60,.8,.24,b),k=min(1,(p.life-b)/6),r=c>0?.12:p.ph+b*p.turn,C=cos(r)*p.l,Q=sin(r)*p.l;for(let i=-1;i<=1;i+=.3)put(front,x+p.far+X+C*i,min(OY-1,OY-2-Y+Q*i),b<2.4?FIRE[i<0?5:6]:STRAW[i<0?p.c-2:p.c],k);}
      halo(LAMP,x+4,y,42*s.big,w<1.2?.5*min(1.15,s.big):.44*exp(-(w-1.2)/2));halo(LAMP,x,OY-3,30,.16*exp(-w/3),1.5);
    }
  }
  E.develop(40);
  return {back,front};
}
export const render=(n,seed=1)=>whole(halves(n,seed));
