// A storm that has come down: a huge lopsided cloud winds round a deep empty eye, torn sheets of cloud
// pass over each other on the way down to the ground, lightning wakes one side of it, and what it has
// ripped out of the ground is carried up round it. Drawn from nothing for twice the density of cells.
// 60 frames of a thirtieth of a second go round without a seam: all that turns makes whole turns in a
// round (the great arms half a one, for they come in two), and all that is born dies within one.
import {Relief,block,chain,clamp,dice,glow,grain,hex,keep,mix,smooth,turn} from './relief-forge.js';

const W=392,H=336,OX=196,OY=304,T=60,TAU=Math.PI*2,{sin,cos,floor,max,min,abs,PI,sqrt,round}=Math;
const ramp=list=>list.split(' ').map(hex),cloud=ramp('#0c0920 #161136 #231b50 #33286d #473a8a #6152a5 #8274c0 #a99fdb #d3cdf2 #f6f4ff');
const flash=ramp('#1a1a4e #2b3a92 #3d62cc #5d95ee #93c8fb #cfeeff #ffffff');
const M={cloud:1,sheet:2,eye:3,dust:4,rock:5,soil:6,wood:7};
const mats=[null,
  {ramp:cloud,lamp:flash,base:.12,key:.68,shade:1.7,rim:.12},
  {ramp:cloud.slice(0,9),lamp:flash,base:.12,key:.66,shade:1.3,rim:.12},
  {ramp:cloud.slice(0,6),lamp:flash,base:.1,key:.45,shade:.6,rim:0,take:.8},
  {ramp:ramp('#171028 #2a1c39 #433046 #624852 #85665f #aa8a74 #cfb393 #efdcbc'),lamp:ramp('#33213f #4b4a86 #6c86cc #a8cdf2 #e6f7ff'),base:.13,key:.6,shade:1,rim:.12,take:.7},
  {ramp:ramp('#110c1e #221a33 #3a2f49 #5a4b60 #82707a #b2a099 #e2d5c2'),lamp:flash,base:.24,key:.66,shade:.5,rim:.16},
  {ramp:ramp('#180f1c #2f1c26 #4e3130 #76503c #946a46 #ba905c #dcb880'),lamp:flash,base:.24,key:.66,shade:.5,rim:.16},
  {ramp:ramp('#1a0f18 #38201f #5f3826 #8d5a32 #bd8846 #e6bd74'),lamp:flash,base:.24,key:.7,shade:.5,rim:.16}];

// The funnel: how wide it is at a height from 0 to 1, and where its middle hangs at a moment.
const TOP=222,wide=h=>9+20*h+16*h*h+27*h**5;
const sway=(h,t,k)=>(16*sin(TAU*t-h*3.4+k)*(1-h)**.8*(.35+h)+9*sin(h*4.6+k*1.7)*(1-h*.4)*smooth(0,.25,h))*1.05-8*(1-h);

const setup=keep(seed=>{
  const R=dice(seed,1),lean=R.in(2.3,3.3),k=R.in(0,TAU),arms=[],coils=[],dust=[],wisps=[],debris=[],streaks=[],grit=[];
  // The rolls of the great cloud, for one half of the sky: a mighty arm, the collar round the eye, a roll that
  // lies on top, a dark shelf below, and torn ends that fly off. The other half has the same ones.
  for(const [from,sweep,r0,r1,size,lift,tone,torn] of [[0,2.7,80,146,37,0,0,.3],[.9,3.5,60,86,15,3,.03,.12],[1.8,2.3,84,132,20,15,.05,.35],[2.5,2.5,74,156,18,-20,-.12,.45],[.3,1.5,136,174,8,9,.04,.75],[2.1,1.2,148,176,6,-3,0,.8]])
    arms.push({a:from+R.in(-.2,.2),sweep:sweep*R.in(.92,1.08),r0:r0+R.in(-3,3),r1:r1+R.in(-6,6),size:size*R.in(.92,1.1),lift,tone,torn,u:R()*256,v:R()*256,g:R()*256,
      heads:Array.from({length:round(sweep*size*.34)},()=>({s:R()**.8,way:R.in(-.5,2.6),size:R.in(.28,.62),u:R()*256,v:R()*256,tone:R.in(-.05,.07)}))});
  // Rolls that wind up round the funnel: thick ones close to it, thin torn ones that pass over them.
  for(let i=0;i<11;i++){const outer=i>6,h=outer?R.in(.1,.62):(i+R.in(0,.6))/7*.72;coils.push({outer,a:i*2.4+R.in(-.4,.4),h,rise:outer?R.in(.12,.22):R.in(.17,.27),sweep:R.in(outer?3.2:4.4,outer?5:6.4),turns:outer?1:2,size:outer?R.in(.15,.23):R.in(.3,.42),out:outer?R.in(1.3,1.6):R.in(.86,1),u:R()*256,v:R()*256,tone:R.in(-.07,.07)});}
  for(let i=0;i<78;i++){const far=R()**1.15;dust.push({p:R(),a:R()*TAU,r:mix(12,84,far),turn:R.in(1.4,2.6)*(1-far*.45),size:mix(3.5,13,R()**1.6)*(1-.35*far),up:R.in(.3,1)*(1-far*.7),u:R()*256,v:R()*256,tone:R.in(-.1,.09),long:R.in(1.2,1.9)});}
  for(let i=0;i<9;i++)wisps.push({a:i*2.4+R.in(-.4,.4),sweep:R.in(1.1,2.3),r:R.in(34,74),size:R.in(2.4,5.2),y:R.in(1,7),u:R()*256,v:R()*256});
  for(let i=0;i<30;i++){
    const big=i<6,kind=R()<.42?'rock':R()<.6?'soil':'wood',size=big?R.in(8,12):R.in(3.2,6.6);
    debris.push({p:R(),a:R()*TAU,turn:R.in(1.35,2.3),r:R.in(16,44),high:big?R.in(70,150):R.in(100,205),kind,axis:[R.in(-1,1),R.in(-1,1),R.in(-1,1)],spin:R.in(1,2.6)*TAU*(R()<.5?-1:1),at:R()*TAU,
      size,shape:kind==='wood'?block(R,size*.62,{sides:4,long:R.in(2.2,3),thick:.7,taper:1}):block(R,size,{thick:R.in(.7,1.15)})});
  }
  for(let i=0;i<22;i++)streaks.push({h:.05+.93*((i+R.in(-.3,.3))/22),a:R()*TAU,turns:R()<.35?3:2,long:R.in(.9,2.5),out:R.in(1.06,1.34),rise:R.in(4,13),thick:R()<.3?2.6:R.in(.8,1.7),cold:R()<.3});
  for(let i=0;i<9;i++)streaks.push({ring:R.in(92,172),h:1+R.in(-.09,.05),a:R()*TAU,turns:1,long:R.in(.5,1.2),rise:R.in(-3,4),thick:R.in(.8,1.7)});
  for(let i=0;i<120;i++)grit.push({p:R(),a:R()*TAU,r:R.in(26,126),turn:R.in(1.2,2.4),y:R.in(0,22)**1.3*.5,size:R()<.25?2:1});
  // Lightning: when, on which side, and the way it takes along the funnel. The way does not change while it burns.
  const bolts=[[R.in(7,12),R.in(.35,1.15),.93,R.in(.3,.42)],[R.in(33,40),R.in(1.9,2.7),.98,R.in(.5,.62)]].map(([at,a,from,to],b)=>{
    const way=[],n=30,D=dice(seed,40+b);
    for(let i=0;i<=n;i++){const s=i/n;way.push({h:mix(from,to,s),a:a+(i%3?D.in(-.09,.09):D.in(-.26,.26))*(i?1:0)-.55*s,out:mix(1.75,1.16,s**.6)+D.in(-.07,.07)});}
    const twigs=[8,14,20].map(i=>{let p=way[i];const d=D()<.5?-1:1;return [p,...Array.from({length:4},()=>p={h:p.h-D.in(.01,.05),a:p.a+d*D.in(.1,.26),out:p.out+D.in(.02,.12)})];});
    return {at:round(at),way,twigs};
  });
  return {lean,k,arms,coils,dust,wisps,debris,streaks,grit,bolts,deepFlash:round(R.in(20,25)),flashAt:R.in(3.5,5)};
});

export function render(n,seed){
  n=((n%T)+T)%T;
  const S=setup(seed),t=n/T,f=new Relief(W,H,OX,OY,.4),out={w:W,h:H,color:new Uint32Array(W*H),light:new Uint32Array(W*H)},{c:K,s:tilt}=f;
  const mid=h=>sway(h,t,S.k),place=(a,h,out)=>{const r=wide(min(1,h))*out;return [mid(min(1,h))+r*cos(a),h*TOP,r*sin(a)];};
  // Angles run so that the near side goes from left to right.
  // 1. The great cloud, heavier and farther out on one side of the sky. Heads of cloud boil up out of its rolls.
  for(const twin of [0,PI])for(const p of S.arms){
    const at=s=>{
      const a=p.a+twin-p.sweep*s-PI*t-S.k,side=.5+.5*cos(a-S.lean),near=.5+.5*sin(a),swell=.5+.9*grain(p.g+s*p.sweep*34,p.v);
      const r=mix(p.r0,p.r1,s**1.15)*(.88+.16*side)*(1-.13*near)+6,size=p.size*smooth(-.12,.16,s)*(1-.85*s**1.7)*swell*(.52+.66*side)*(1-.42*near);
      const Z=r*sin(a);
      // It never rises out of the picture.
      return [mid(1)+r*cos(a),min(TOP+p.lift*(.4+.9*side)-22*near*near+3*(1-near)+size*.3+5*side,(OY-10+Z*tilt-size*1.6)/K),Z,size,a];
    };
    const wear=s=>max(smooth(.5,1.05,s),1-smooth(0,.12,s))*p.torn+.1;
    f.roll(round(p.sweep*20),s=>at(s).slice(0,4),{made:M.cloud,u:p.u,v:p.v,length:p.sweep*120,scale:1.25,across:1.35,rough:.42,puff:.9,bump:2.7,torn:wear,tone:()=>p.tone});
    for(const q of p.heads){
      const [X,Y,Z,size,a]=at(q.s),R=size*q.size,l=Math.hypot(sin(a),cos(a)*tilt),off=size*.62*cos(q.way),[x,y,z]=f.view(X+off*cos(a),Y+size*.55*sin(q.way),Z+off*sin(a));
      if(R>3)f.lump(x,y,z+size*.25,R*(1+.5*l),R,Math.atan2(-cos(a)*tilt,sin(a)),{made:M.cloud,u:q.u,v:q.v,scale:1.7,across:1.2,rough:.4,puff:.8,bump:2.3,torn:wear(q.s)*1.1,tone:p.tone+q.tone});
    }
  }
  // 2. The funnel: a dark core, whose far wall shows through the eye, and the rolls that wind up round it.
  for(let y=30;y<OY+6;y++)for(const side of [1,-1]){
    const about=clamp((OY-y)/K/TOP),reach=wide(min(1,about+.12))*.92+9,m=mid(about),x0=max(0,floor(OX+m-reach)),x1=min(W-1,round(OX+m+reach));
    for(let x=x0;x<=x1;x++){
      // Where the line of sight meets the wall is found by coming closer to it a few times.
      let h=about,Z=0,u=0;
      for(let i=0;i<4;i++){const r=wide(clamp(h))*.92;u=(x+.5-OX-mid(clamp(h)))/r;Z=side*r*sqrt(max(0,1-u*u));h=(OY-y-.5+Z*tilt)/K/TOP;}
      if(h<0||h>1||abs(u)>=1)continue;
      const inside=side<0,at=y*W+x,z=Z*K+h*TOP*tilt;
      if(z<=f.z[at])continue;
      const a=Math.atan2(sqrt(1-u*u)*side,u),q=(a/TAU+2*t)*256,warp=grain(q,h*150+S.k*40),warp2=grain(q*2+60,h*330),fibre=grain(q,h*1300);
      const phase=2*(a/TAU+2*t)-(h*10+(warp-.5)*.95),e=phase-floor(phase),roll=(.5-e)*2;
      const tone=(fibre-.5)*.36+(e>.87?-.28:e<.2&&e>.08&&fibre>.4?.2:0)+(warp2-.5)*.14-(inside?.75*(1-h)**.6-.1:.16)-.05-.1*(1-smooth(0,.2,h));
      f.put(at,z,u*(inside?-1:1),-roll*(inside?.4:1),sqrt(1-u*u)*(inside?.7:1)+.15,inside?M.eye:M.sheet,tone);
    }
  }
  for(const p of S.coils)f.roll(round(p.sweep*(p.outer?16:13)),s=>{
    const a=p.a-p.sweep*s-p.turns*TAU*t,h=p.h+p.rise*s,w=wide(min(1,h)),swell=.7+.6*grain(p.v+s*70,p.u);
    return [...place(a,h,p.out),w*p.size*sin(PI*clamp(s*.94+.05))**.6*swell+(p.outer?.6:1.2)];
  },{made:M.sheet,u:p.u,v:p.v,length:p.sweep*70,scale:1.5,across:2.4,rough:.34,puff:p.outer?.3:.6,bump:1.8,torn:s=>(p.outer?.35:.08)+.5*abs(s*2-1)**3,tone:s=>p.tone+.1*s});
  // 3. Dust that is dragged over the ground, in and up: puffs that are born as wisps and torn to wisps again.
  // It stays well above the lower end of the picture.
  const foot=mid(0),squeeze=a=>1-.42*(.5+.5*sin(a))**2;
  for(const p of S.wisps)f.roll(round(p.sweep*13),s=>{const a=p.a+p.sweep*s-TAU*t,r=(p.r*(1+.5*s))*squeeze(a);return [foot+r*cos(a),p.y,r*sin(a),p.size*sin(PI*clamp(1-s*.9))**.7];},
    {made:M.dust,u:p.u,v:p.v,length:p.sweep*p.r,scale:1.6,across:2,rough:.5,torn:s=>.3+.6*s,tone:s=>.02-.1*s});
  for(const p of S.dust){
    const age=(t+p.p)%1,a=p.a-p.turn*TAU*age*.62,r=(mix(p.r,p.r*.5+9,age**1.4)+6)*squeeze(a),grow=smooth(0,.25,age)*(1-.3*smooth(.6,1,age)),size=p.size*(.35+.8*grow),Y=size*.45+p.up*46*age**1.3,dx=sin(a),dy=cos(a)*tilt;
    const [x,y,z]=f.view(foot+r*cos(a),Y,r*sin(a));
    f.lump(x,y,z,size*(1+(p.long-1)*Math.hypot(dx,dy)),size*.8,Math.atan2(-dy,dx),{made:M.dust,tone:p.tone+.05*p.up,u:p.u+age*18,v:p.v,torn:max(1-smooth(0,.25,age),smooth(.45,1,age))*1.34,rough:.42,scale:2,across:1.2,puff:.8,bump:1.6,floor:min(H-9,floor(OY+r*sin(a)*tilt+2))});
  }
  // 4. What it has torn out of the ground, turning over as it is swallowed.
  for(const p of S.debris){
    const age=(t+p.p)%1,h=p.high*age**1.25/TOP,a=p.a-p.turn*TAU*age,grow=smooth(0,.1,age)*(1-smooth(.88,1,age)),r=wide(min(1,h))*1.25+p.r*(1-.45*age),pos=[mid(min(1,h))+r*cos(a),6+h*TOP,r*sin(a)];
    if(grow<.15)continue;
    f.chunk(p.shape,pos,chain(turn(0,1,0,p.at-a),turn(...p.axis,p.at+p.spin*age)),{top:M[p.kind],side:M[p.kind],size:grow,tone:-.04});
  }
  // 5. Lightning lights only what is near it: a stroke along the funnel, a second one, and one deep in the cloud.
  const lamps=[],beat=[.7,1,.35,.9,.5,.24,.1],sparks=[];
  for(const b of S.bolts){
    const i=(n-b.at+T)%T;if(i>=beat.length)continue;
    const power=beat[i],to=p=>f.view(...place(-p.a,p.h,p.out));sparks.push({power,i,ways:[b.way.map(to),...i<5?b.twigs.map(w=>w.map(to)):[]]});
    for(const k of [0,8,16,24]){const [x,y,z]=to(b.way[k]);lamps.push({x,y,z:z+16,reach:k?52:92,power:(k?.75:1.15)*power});}
  }
  const deep=[.35,.8,.45,1,.6,.3,.12][(n-S.deepFlash+T)%T]??0;
  if(deep){const [x,y,z]=f.view(mid(1)+100*cos(S.flashAt),TOP+16,100*sin(S.flashAt));lamps.push({x,y,z:z+8,reach:86,power:1.05*deep});glow(out,x,y,74,[70,96,255],.42*deep,.7);}
  f.paint(out.color,mats,lamps);
  // 6. The wind itself: sharp lines that run ahead, thin out behind and pass behind the funnel.
  const tint=[cloud[9],cloud[8],cloud[7],cloud[6],cloud[5]],cold=ramp('#ffffff #c9efff #86c4f4 #5a86d8 #4152a8');
  for(const p of S.streaks){
    const head=p.a-p.turns*TAU*t,steps=ceilOf(p.long*(p.ring??wide(p.h)*p.out)*1.3);
    for(let i=0;i<=steps;i++){
      const s=i/steps,a=head+p.long*s,Y=p.h*TOP-p.rise*s,r=p.ring?p.ring*(1+.06*s):wide(min(1,p.h))*p.out,X=mid(min(1,p.h))+r*cos(a),[x,y,z]=f.view(X,Y,r*sin(a)),thick=p.thick*(1-s)**.7*min(1,i/5+.3),px=floor(x);
      for(let k=0;k<max(1,round(thick));k++){
        const py=floor(y)+k,at=py*W+px;
        if(px<0||px>=W||py<0||py>=H||z+4<f.z[at])continue;
        out.color[at]=(p.cold?cold:tint)[min(4,floor(s*4.2)+(k&&k===round(thick)-1?1:0)+(sin(a)<0?1:0))];
      }
    }
  }
  const dustTone=mats[M.dust].ramp;
  for(const p of S.grit){
    const age=(t+p.p)%1,a=p.a-p.turn*TAU*age*.5,r=mix(p.r,p.r*.45+8,age),[x,y,z]=f.view(mid(0)+r*cos(a),p.y*age*2,r*sin(a)*squeeze(a)),px=floor(x),py=min(H-9,floor(y));
    if(age<.04||age>.93)continue;
    for(let k=0;k<(p.size>1?3:2)+(abs(sin(a))>.5?2:0);k++){const X=px+(sin(a)>0?-k:k),at=py*W+X;if(X<0||X>=W||py>=H||py<0||z+2<f.z[at])continue;out.color[at]=dustTone[k?3:p.size>1?6:5];if(p.size>1&&!k&&py+1<H)out.color[at+W]=dustTone[2];}
  }
  // The strokes last, over all: a white heart, a blue skin, and light round them.
  for(const {power,i,ways} of sparks)ways.forEach((way,w)=>{
    const fat=w?0:power>.8?2:power>.4?1:0,core=power>.45?hex('#ffffff'):hex('#bfe6ff'),skin=hex(power>.45?'#79bdff':'#5a6cf0');
    for(let j=0;j+1<way.length;j++){
      const [x0,y0]=way[j],[x1,y1]=way[j+1],n=ceilOf(max(abs(x1-x0),abs(y1-y0)));
      for(let k=0;k<n;k++){
        const x=floor(mix(x0,x1,k/n)),y=floor(mix(y0,y1,k/n)),dot=(X,Y,c,soft)=>{if(X>=0&&Y>=0&&X<W&&Y<H&&!(soft&&out.color[Y*W+X]===hex('#ffffff')))out.color[Y*W+X]=c;};
        if(w&&j>=5-i)continue;
        for(let d=-1-fat;d<=1+fat+(fat?1:0);d++)dot(x+d,y,skin,true);
        for(let d=0;d<=fat;d++)dot(x+d,y,core);
      }
      if(j%(w?2:4)===0)glow(out,x0,y0,w?16:30,[90,120,255],(w?.16:.3)*power);
    }
    if(!w)glow(out,way[0][0],way[0][1],62,[92,110,255],.5*power,.75);
  });
  return out;
}
const ceilOf=v=>Math.max(1,Math.ceil(v));
