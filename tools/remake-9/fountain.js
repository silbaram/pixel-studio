// A second drawing of water/fountain, twice as fine, from its own code: nothing is scaled up from the old frames.
// Where the arcs go, how high the jet stands and the size of the basin are the original's, number for number. The basin
// is cut stone: a coping with a rounded lip, a wall set back under it with a wave carved into every block, and a foot.
// The water stands a hand below the lip, so the wet inside of the far wall is seen. Every arc is one thread of water that
// travels: it leaves the crown whole, swells and narrows, is pinched into drops, and it is those very drops that land,
// each at its own time, and send out the ring and the flecks. 60 frames, then all of it stands where it stood.
import {clamp,dice,glow,grain,keep,mix,smooth} from '../remake-1/relief-forge.js';
import {dot,over,ramp} from '../remake-2/quiet-ink.js';
import {rand} from '../../upstream/src/core/math.js';

const W=240,H=208,OX=120,OY=192,T=60,TAU=Math.PI*2,{sin,cos,floor,min,max,abs,sqrt,hypot,atan2,asin}=Math;
const SY=.34,RX=72,IN=58.5,RIM=20,LEVEL=13,JET=108,NECK=32,G=1200,ARCS=12,BY=RX*SY,TOP=OY-BY-RIM,SEA=OY-BY-LEVEL,CROWN=OY-BY-JET,K=9,FALL=30;
const STONE=ramp('#141219 #1c1923 #272431 #34303f #403b4d #4f4a5e #5f596f #746e83 #8a8498 #a29eb2'),WET=ramp('#0f1220 #161d2e #1f2a40 #2b3b56 #3b5170 #54708f #86a9c4 #c4e4f4');
const SEAS=ramp('#0d1f44 #123063 #17427c #1b5596 #236ab0 #2a7fc4 #45a9e3 #86d3f5 #cdf1ff'),C=ramp('#0a1630 #123063 #1b5596 #2a7fc4 #45a9e3 #86d3f5 #cdf1ff #ffffff');
const BLUE=[58,150,214],PALE=[150,205,235];
// One wave of the carving, 18 cells long; it runs on into the next.
const WAVE=['......#####.......','....##.....##.....','...#...###...#....','..#...#...#...#...','.#....#..##....#..','#......##.......##'];
const carved=(u,v)=>v>=0&&v<6&&WAVE[v][((u%18)+18)%18]==='#';
const pick=(set,v)=>set[clamp(floor(v*set.length),0,set.length-1)];

// The stone does not move, so it is cut once: `far` lies behind the water, `near` in front of it.
const stone=(()=>{
  const far=new Uint32Array(W*H),near=new Uint32Array(W*H),deep=new Uint8Array(W*H),R2=RX-1.1;
  for(let j=0;j<H;j++)for(let i=0;i<W;i++){
    const x=i+.5-OX,y=j+.5-TOP,at=j*W+i,d=hypot(x,y/SY),a=atan2(y/SY,x),n=(grain(i*2.3+11,j*3.1+7)-.5)*.13+(grain(i*7.1,j*7.7+90)>.93?-.09:0);
    if(d<=RX){
      const lit=-cos(a)*.65-sin(a)*.45;
      if(d<=IN){
        // Inside: wet wall down to the water, darkest under the lip; its right side is turned to the light.
        const w=hypot(x,(j+.5-SEA)/SY);
        if(w<=IN){deep[at]=1;continue;}
        const top=y+sqrt(max(0,IN*IN-x*x))*SY,v=.24-lit*.16+n*1.4+(top<1.6?-.16:0)+(grain(i*4.7+40,j*.5)-.5)*.2;
        far[at]=pick(WET,v);continue;
      }
      // The coping: both edges are rounded, a line runs round it, and it is laid from twenty stones.
      const e=(d-IN)/(RX-IN),part=((a/TAU*20+.3)%1+1)%1,joint=min(part,1-part)*TAU*RX/20<.55,line=abs(e-.3)<.055;
      let v=.56+lit*.2+n;
      if(e>.84)v+=lit*.2+.05;else if(e<.13)v-=lit*.16+.02;
      if(line)v-=.17;else if(abs(e-.41)<.05)v+=.07;
      if(joint)v-=.2;
      const wet=smooth(.75,-.1,e+(grain(i*2.1+70,j*4.3+20)-.5)*1.5);
      (y>0?near:far)[at]=wet>.5&&!joint?pick(WET,v*.8+.02):pick(STONE,v);
      continue;
    }
    if(y<0||abs(x)>=RX)continue;
    const row=y-sqrt(1-(x/RX)**2)*BY,r=floor(row);
    if(row<0||row>RIM)continue;
    const back=r>=5&&r<16;
    if(back&&abs(x)>R2)continue;
    const s=x/(back?R2:RX),u=asin(clamp(s,-1,1))*RX,L=.5-s*.27-max(0,s)*.1-max(0,-s-.72)*.35;
    let v=L+n;
    if(r<5){const q=((u+18)/36%1+1)%1;v+=r===0?.2:r===1?.1:r===4?-.2:0;if(min(q,1-q)*36<.6)v-=.2;}
    else if(back){
      // Shade under the coping, then the blocks, each with two waves cut into it: the lower side of a cut is lit.
      const q=(u/36%1+1)%1,f=floor(u),k=r-8;
      v-=r===5?.3:r===6?.2:.05;
      if(min(q,1-q)*36<.6)v-=.24;else if(q*36<1.6)v+=.07;
      if(abs(s)<.93){if(carved(f,k))v-=.21;else if(carved(f-1,k-1)||carved(f,k-1))v+=.13;}
      if(r===15)v-=.22;
    }else{const q=((u+9)/24%1+1)%1;v+=r===16?.17:r===19?-.24:0;if(min(q,1-q)*24<.6&&r>16)v-=.18;}
    // Where it keeps running over, the wall has stayed wet.
    const run=grain(u*3.1+15,row*.35+60)>.8-(r<5?.03:0);
    near[at]=run?pick(WET,v*.86):pick(STONE,v);
  }
  return {far,near,deep};
})();

const plan=keep(seed=>{
  const roll=dice(seed,77),arcs=Array.from({length:ARCS},(_,i)=>{
    const a=(i+.5)/ARCS*TAU+rand(i,seed)*.25,vr=2*(38+14*rand(i,seed+1)),vh=2*(30+26*rand(i,seed+2)),life=(vh+sqrt(vh*vh+2*G*(JET-LEVEL)))/G,lead=roll();
    return {ca:cos(a),sa:sin(a),vr,vh,life,lead,drops:Array.from({length:K*2},()=>({size:roll.in(.5,1.15),off:roll.in(-.16,.16)}))};
  });
  // When each drop meets the water, and what it throws up.
  const falls=arcs.flatMap(q=>q.drops.map((d,j)=>{
    const r=q.vr*q.life;
    return {x:OX+q.ca*r,y:SEA+q.sa*r*SY,size:d.size,back:q.sa<0,at:FALL*(1+q.lead-(j+.5+d.off)/K)%T,
      bits:Array.from({length:d.size>1?3:d.size>.88?1:0},()=>({vx:roll.in(-.85,.85),vy:roll.in(1.1,2.1),c:4+floor(roll()*3)}))};
  }));
  const mist=Array.from({length:20},()=>({at:roll()*T,life:roll.in(20,38),a:roll()*TAU,r:roll.in(5,26),v:roll.in(.2,.55),y:roll.in(-6,20)}));
  const drips=[-47,-13,22,52].map(x=>({x:x+roll.in(-4,4),at:roll()*T}));
  return {arcs,falls,mist,drips};
});
const along=(q,s)=>{const r=q.vr*s,h=JET+q.vh*s-.5*G*s*s;return [OX+q.ca*r,OY-BY+q.sa*r*SY-h];};

const NEAR=new Float32Array(W*H).fill(9),SIDE=new Float32Array(W*H),FAT=new Float32Array(W*H),FAR=new Float32Array(W*H);
// One arc. `u` is how far along its way a cell of water is, `u-n/FALL` which piece of the water it is.
function thread(out,q,n){
  const seen=[],back=q.sa<0,steps=190;
  for(let k=0;k<=steps;k++){
    const u=k/steps,[x,y]=along(q,u*q.life),m=(u-n/FALL+q.lead)*K,j=floor(m),d=q.drops[((j%(K*2))+K*2)%(K*2)],p=m-j-.5-d.off;
    const loose=smooth(.2,.62,u),half=mix(.66,.2,smooth(.36,.92,u))*mix(1,d.size,loose),body=mix(2.2,.9,smooth(0,.4,u));
    // Swollen parts draw the water out of the narrow ones; behind a drop hangs its thread till that breaks too.
    const lump=abs(p)<half?sqrt(1-(p/half)**2)*mix(1.05,1.45*d.size,loose):0,tail=p<0&&p>-.5?.62*(1+p/.5)*loose:0,r=body*max(lump,1-smooth(.2,.66,u)*1.05,tail);
    if(r<.36)continue;
    const R=r+.3;
    for(let b=floor(y-R);b<=y+R;b++)for(let a=floor(x-R);a<=x+R;a++){
      if(a<0||b<0||a>=W||b>=H)continue;
      const X=a+.5-x,Y=b+.5-y,e=hypot(X,Y)/R,i=b*W+a;
      if(e>1||e>=NEAR[i])continue;
      if(NEAR[i]>8)seen.push(i);
      NEAR[i]=e;SIDE[i]=(-X*.8-Y*.45)/R;FAT[i]=r;FAR[i]=u;
    }
  }
  // Seen through in the middle, bright on the side of the light, a dark line on the other.
  for(const i of seen){
    const s=SIDE[i],u=FAR[i],thin=FAT[i]<.8,shift=back?-1:0;let c,a=1;
    if(thin){c=u<.45?5:4;a=.9;}else if(s>.4)c=u<.28||FAT[i]>1.42?7:u<.6?6:5;else if(s<-.36){c=u<.5?3:2;a=.95;}else{c=u<.4?5:4;a=.78;}
    over(out.color,i,C[max(1,c+shift)],back?a*.86:a);NEAR[i]=9;
  }
}

const slope=new Float32Array(W*H);
function sea(out,falls,n){
  const ph=n/T*TAU;
  for(const f of falls){
    const age=((n-f.at)%T+T)%T,life=15+13*f.size;
    if(age>=life||f.size<.74)continue;
    const r=1.5+age*.86,e=(1-age/life)**1.4*f.size*1.3,R=r+4;
    for(let y=max(0,floor(f.y-R*SY));y<=min(H-1,f.y+R*SY);y++)for(let x=max(0,floor(f.x-R));x<=min(W-1,f.x+R);x++){
      const X=x+.5-f.x,Y=(y+.5-f.y)/SY,d=hypot(X,Y),p=d-r;
      if(p>4||p<-6)continue;
      slope[y*W+x]+=e*((.75+.35*(Y*.8-X*.4)/(d+.5))*Math.exp(-p*p/1.9)-.55*Math.exp(-((p+3)**2)/3.4));
    }
  }
  for(let y=floor(SEA-IN*SY);y<SEA+IN*SY;y++)for(let x=floor(OX-IN);x<OX+IN;x++){
    const i=y*W+x;
    if(!stone.deep[i]){slope[i]=0;continue;}
    const X=x+.5-OX,Y=(y+.5-SEA)/(IN*SY),d=(X/IN)**2+Y*Y;
    // Sky in the far part, the shade of the lip along the left and the front, and light swimming over the floor.
    const u=X*.125+1.5*sin(y*.32+ph),w=y*.37+1.5*sin(X*.075-ph*2),net=max(0,1-abs(sin(u)+sin(w))*2.5)*(1-d);
    let v=.2+.36*smooth(-.35,-.92,Y+.05*sin(X*.16+ph*2))-.1*smooth(.62,1,d)*(X<0||Y>0?1:0)+.03*sin(y*.5+X*.05-ph*2)+(net>.4?.12:0)+slope[i]*.62;
    // The jet stands on its own broken image.
    const m=(y-SEA)/12,q=abs(X-2.4*sin(y*1.1-ph*4)*m);
    if(m>.25&&m<1.4&&q<3.4*(1.2-m*.6)&&sin(y*2.1+ph*3)>-.35)v+=.2*(1.5-m);
    out.color[i]=pick(SEAS,v);slope[i]=0;
  }
}

export function render(n,seed=3){
  n=((floor(n)%T)+T)%T;
  const out={w:W,h:H,color:new Uint32Array(W*H),light:new Uint32Array(W*H)},S=plan(seed),ph=n/T*TAU,ink=out.color;
  ink.set(stone.far);
  // Light off the water plays on the wet wall behind it.
  for(let x=-56;x<=56;x++){const y=SEA-sqrt(1-(x/IN)**2)*IN*SY,g=sin(x*.21+ph)+sin(x*.13-ph*2);if(g>1.05)dot(out,OX+x,y-2-(g>1.5?1:0),WET[5]);dot(out,OX+x,y,g>.2?C[5]:C[4],.8);}
  sea(out,S.falls,n);
  const splash=back=>{for(const f of S.falls){
    if(f.back!==back)continue;
    const age=((n-f.at)%T+T)%T;
    if(age<4&&f.size>.8){const h=[2,4,3,1][floor(age)]*f.size;for(let k=0;k<h;k++)dot(out,f.x,f.y-1-k,k>h-1.5?C[7]:C[5],.95);if(age<2){dot(out,f.x-1,f.y,C[6]);dot(out,f.x+1,f.y,C[6]);}}
    for(const b of f.bits){const h=b.vy*age-.115*age*age;if(age>0&&h>0)dot(out,f.x+b.vx*age,f.y-1-h,C[max(3,b.c+(back?-1:1)-(age>11?1:0))]);}
  }};
  splash(true);
  for(const q of S.arcs)if(q.sa<0)thread(out,q,n);
  // The spout: a turned stem with a cup on it, always under a film of water.
  const lip=OY-BY-NECK;
  for(let y=floor(lip-2);y<=SEA+2;y++)for(let x=-8;x<8;x++){
    const X=x+.5,r=y-lip,w=r<0?6.6*sqrt(max(0,1-(r/2.4)**2)):r<3?6.9:r<5?5:r<13?3.7:r<16?5.2:6.2,s=X/w;
    if(abs(s)>1||y>SEA+1.8*sqrt(1-s*s))continue;
    const film=grain(x*31+3,r*3-n*256/T*2)>.76;
    dot(out,OX+x,y,film&&r>4?C[s<.3?5:4]:pick(WET,.52-s*.34+(r===3||r===13?-.2:0)+(r===0||r===13?.14:0)));
  }
  // The jet: streaks that go up with the water and slow down with it.
  const rise=sqrt(2*G*(JET-NECK));
  for(let y=floor(CROWN);y<lip;y++){
    const h=lip-y,v=h/(JET-NECK),t=(rise-sqrt(max(0,rise*rise-2*G*h)))/G,run=t*256-n*256/T,sway=sin(ph*2+v*5)*1.1*v,w=2.5+1.7*v*v+(grain(20,run*1)-.5)*1.5;
    for(let x=floor(-w-1);x<=w+1;x++){
      const s=(x+.5-sway)/w;
      if(abs(s)>1)continue;
      const g=grain(x*21+60,run*1.0),e=grain(x*37+130,run*2);
      if(s<-.6)dot(out,OX+x,y,C[g>.72?7:g>.25?6:5]);else if(s>.6)dot(out,OX+x,y,C[g>.6?4:3],.95);
      else dot(out,OX+x,y,C[g>.8||s<.1&&e>.74?7:g>.6?6:g>.3?5:4],g<.3?.8:.95);
    }
  }
  // Where it turns over: heads of water that roll outward and down into the arcs.
  for(let y=-7;y<=8;y++)for(let x=-11;x<=11;x++){
    const r=hypot(x+.5,(y+.5)*1.5),a=atan2(y*1.5,x),g=grain(a*20.37+128,r*5-n*256/T),e=r/(8.3+1.5*(g-.5)*2);
    if(e>1||y>4&&abs(x)<3)continue;
    const L=-x*.045-y*.09+(g-.5)*1.1;
    if(y>2&&g<.45)continue;
    dot(out,OX+x,CROWN+y,L>.42?C[7]:L>.12?C[6]:L>-.26?C[5]:C[4],L>.02?1:.9);
  }
  for(const q of S.arcs)if(q.sa>=0)thread(out,q,n);
  splash(false);
  for(let i=0;i<ink.length;i++)if(stone.near[i])ink[i]=stone.near[i];
  // A drop now and then creeps from under the coping, hangs, and lets go.
  for(const d of S.drips){
    const age=((n-d.at)%T+T)%T,y=TOP+sqrt(1-(d.x/RX)**2)*BY+4.5,fall=max(0,age-34),h=.3*fall*fall;
    if(age>8&&h<15){dot(out,OX+d.x,y+h,C[5]);if(age>20)dot(out,OX+d.x,y+1+h,C[6]);if(fall>2)dot(out,OX+d.x,y-1+h,C[3]);}
    else if(h>=15&&fall<12)for(const k of [-1,1])dot(out,OX+d.x+k*(fall-6),y+15-max(0,2-abs(fall-9)),C[4]);
  }
  for(const m of S.mist){
    const age=((n-m.at)%T+T)%T,k=age/m.life;
    if(k>=1)continue;
    dot(out,OX+cos(m.a)*(m.r+m.v*age),CROWN+m.y+sin(m.a)*3+.012*age*age,C[k<.3?6:k<.65?5:4],k>.8?.6:.95);
  }
  glow(out,OX,CROWN,40,BLUE,.32+.04*sin(ph*4));glow(out,OX,CROWN-1,13,PALE,.1);
  for(let k=0;k<4;k++)glow(out,OX,lip-10-k*17,24,BLUE,.11);
  glow(out,OX,SEA-4,88,BLUE,.26+.03*sin(ph*2),.46);
  return out;
}
