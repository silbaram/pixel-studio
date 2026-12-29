// A blow that breaks the ground: the crust bursts open, its slabs are flung up, turn over and fall, or are
// left standing round a white-hot hole; cracks run out from it, a wall of dust races over the ground ahead
// of everything, stones rain down, and then it all cools, crumbles and is gone. Drawn from nothing for
// twice the density of cells. 96 frames of a thirtieth of a second; the blow lands on frame 0 and the
// last frames are empty. Where a thing is depends on the frame alone, so any frame can be asked for.
import {Relief,block,chain,clamp,dice,glow,grain,hex,keep,mix,smooth,turn} from './relief-forge.js';

const W=576,H=416,OX=288,OY=328,T=96,TAU=Math.PI*2,G=1.5,{sin,cos,floor,max,min,abs,PI,round,exp,hypot}=Math;
const ramp=list=>list.split(' ').map(hex);
const heat=ramp('#1c0c12 #3a0f14 #6e1717 #ad2a14 #e6500f #ff8420 #ffb93c #ffe486 #fffbe6'),glowing=ramp('#241019 #571a1b #96301a #d9591c #ff9433 #ffcf74 #fff2c8');
const M={crust:1,side:2,under:3,soil:4,dust:5,heat:6,fire:7,wall:8,stone:9};
const mats=[null,
  {ramp:ramp('#1b1420 #30242f #46363f #5f4a4b #7b6259 #9a7e6a #bb9c7d #dbc19a'),lamp:glowing,base:.14,key:.68,shade:.9,rim:.16,take:.8},
  {ramp:ramp('#120d19 #221926 #372935 #523e44 #725854 #957667 #bb9a80'),lamp:glowing,base:.17,key:.6,shade:.8,rim:.14,take:1.1},
  {ramp:ramp('#0e0a15 #1b131f #2d2029 #443134 #5e4641'),lamp:glowing,base:.2,key:.5,shade:.6,rim:.1,take:1.3},
  {ramp:ramp('#150e18 #281a22 #42292a #633f35 #885a43 #ae7d57 #d3a878'),lamp:glowing,base:.17,key:.64,shade:1,rim:.12,take:.9},
  {ramp:ramp('#251c2b #3b2e3b #57454c #77615f #997f74 #bba08a #d9c3a5 #f2e4ca'),lamp:ramp('#3a1f2b #6d3431 #a85538 #de8548 #ffbb70 #ffe5b0'),base:.13,key:.68,shade:1.1,rim:.1,take:.75},
  {ramp:heat,lamp:heat,base:0,key:0,shade:0,rim:0,take:0},
  {ramp:heat,lamp:heat,base:0,key:.34,shade:.3,rim:0,take:0},
  {ramp:ramp('#0f0a14 #1d131b #332023 #54302a #864528 #c4662a #f39a3e'),lamp:heat,base:0,key:0,shade:0,rim:0,take:0},
  {ramp:ramp('#17111d #2b212c #453640 #655051 #897066 #ad937d #d6bd9b #f3e3c0'),lamp:glowing,base:.2,key:.68,shade:.6,rim:.16,take:.9}];

// The near side of all that lies on the ground is drawn in a little, for there the picture ends sooner.
const squeeze=a=>1-.3*(.5+.5*sin(a))**2;
// A thing thrown up at `up` from height 0 and forward at `out`: how high and how far it is after t frames,
// and what share of its flight is over. It bounces once and slides a little.
const flight=(t,up,out)=>{
  const land=2*up/G,again=.24*up,hop=2*again/G;
  if(t<land)return [up*t-G*t*t/2,out*t,t/land,false];
  const s=t-land;
  return s<hop?[again*s-G*s*s/2,out*land+out*.42*s,1+.1*s/hop,false]:[0,out*land+out*.42*hop+out*1.2*(1-exp(-(s-hop)/3)),1.1,true];
};

const setup=keep(seed=>{
  const R=dice(seed,2),slabs=[],stones=[],rubble=[],dust=[],jets=[],embers=[],cracks=[];
  const start=R()*TAU;
  // The crust breaks along uneven rings: the slabs of the innermost fly, those of the next are left standing, the rest heave.
  for(const [ring,r0,r1,count] of [[0,20,62,7],[1,60,108,10],[2,106,158,13]]){
    const cut=Array.from({length:count},(_,i)=>start*(ring+1)+(i+R.in(-.26,.26))/count*TAU);
    for(let i=0;i<count;i++){
      const a0=cut[i]+.035,a1=(cut[i+1]??cut[0]+TAU)-.035,am=(a0+a1)/2,in0=r0+R.in(-7,7),out=r1+R.in(-13,ring===2?26:11);
      if(ring===2&&R()<.16)continue;
      const raw=[[a0,in0+R.in(0,6)],[mix(a0,a1,R.in(.35,.65)),in0-R.in(0,7)],[a1,in0+R.in(0,6)],[a1-R.in(0,.08),mix(in0,out,.6)],[mix(a0,a1,R.in(.6,.85)),out+R.in(-5,7)],[mix(a0,a1,R.in(.15,.4)),out+R.in(-7,5)],[a0+R.in(0,.08),mix(in0,out,.55)]].map(([a,r])=>[r*cos(a),r*sin(a)]);
      const cx=raw.reduce((k,p)=>k+p[0],0)/raw.length,cz=raw.reduce((k,p)=>k+p[1],0)/raw.length,near=.5+.5*sin(am);
      slabs.push({ring,a:Math.atan2(cz,cx),r:hypot(cx,cz),half:(out-in0)/2,late:hypot(cx,cz)/34-.6+R.in(-.4,.5),tone:R.in(-.06,.06),
        shape:{points:raw.map(([x,z])=>[x-cx,z-cz]),thick:R.in(...[[15,23],[17,26],[13,20]][ring]),taper:R.in(.78,.92),u:R()*256,v:R()*256},
        up:R.in(18,27),out:R.in(2.6,5.4)*(1-.3*near),flips:R()<.7?1:2,lean:ring===1?R.in(.62,1.2)*(1-.42*near):R.in(.12,.36),skew:R.in(-.3,.3),end:R.in(64,72)+(ring===2?-5:4)});
    }
  }
  for(let i=0;i<96;i++){
    const big=i<24,a=i*2.4+R.in(-.4,.4),size=big?mix(6,15,R()**1.7):mix(1.5,4.6,R()**1.5),up=big?R.in(11,23):R.in(9,27),reach=R.in(big?70:60,big?215:245);
    stones.push({a,r:R.in(8,46),size,up,out:(reach-30)/(2*up/G)*.9,late:R.in(0,big?1.6:3),shape:block(R,size,{thick:R.in(.7,1.2),...big?{}:{sides:4}}),axis:[R.in(-1,1),R.in(-.6,.6),R.in(-1,1)],spin:R.in(.7,1.9)*TAU*(R()<.5?-1:1),at:R()*TAU,soil:R()<.4,end:R.in(60,84),tone:R.in(-.06,.06)});
  }
  for(let i=0;i<72;i++){const r=mix(66,196,R()**1.25);rubble.push({a:R()*TAU,r,late:r/34+R.in(0,1.4),size:mix(2,7.5,R()**2)*(1-(r-66)/260),shape:block(R,1,{}),turn:R()*TAU,tip:R.in(-.6,.6),hop:R.in(2,6),end:R.in(58,82),tone:R.in(-.1,.08),soil:R()<.55});}
  // Heavy dust, most of it behind the hole and at its sides, each mass with a few heads.
  for(let i=0;i<30;i++){
    const far=i<19,a=far?-PI*R.in(.04,.96):R.in(-.5,PI+.5),low=!far,size=low?R.in(12,20):R.in(21,38);
    dust.push({a,r:R.in(26,80),size,out:R.in(48,low?128:104),up:low?R.in(4,16):mix(20,150,R()**1.25)*(1-.72*abs(cos(a))**1.4),late:R.in(0,3.5),u:R()*256,v:R()*256,tone:R.in(-.08,.06),wear:R.in(15,27),end:R.in(54,80),drift:R.in(-6,16),
      heads:Array.from({length:4},()=>({x:R.in(-.85,.85),y:R.in(-.1,.85),z:R.in(0,.6),size:R.in(.34,.62),u:R()*256,v:R()*256,tone:R.in(-.04,.08)}))});
  }
  for(let i=0;i<19;i++){const a=i*2.4+R.in(-.3,.3);jets.push({a,out:R.in(2.4,8.5),up:R.in(17,33)*(1-.4*(.5+.5*sin(a))),size:R.in(7,14),r:R.in(8,30),u:R()*256,v:R()*256,late:R.in(0,1.4),soil:R()<.7});}
  for(let i=0;i<84;i++)embers.push({a:R()*TAU,r:R.in(4,60),out:R.in(8,150),up:R.in(30,215)*R()**.6,late:i<50?R.in(0,3):R.in(6,40),life:R.in(16,44),slow:R.in(6,13),sway:R()*TAU,size:R()<.3?2:1,fall:R.in(.02,.1)});
  // Cracks: jagged, narrowing, with side cracks that leave at a sharp angle.
  const crack=(x,z,way,length,wide,from,deep)=>{
    const n=max(3,round(length/15)),line=[[x,z,wide]];
    for(let i=1;i<=n;i++){
      const s=i/n,bend=way+R.in(-.62,.62),step=length/n*R.in(.75,1.25);
      x+=cos(bend)*step;z+=sin(bend)*step;line.push([x,z,wide*(1-s)**.8*R.in(.7,1.2)+.5]);
      if(!deep&&i>1&&i<n&&R()<.5)crack(x,z,way+(R()<.5?-1:1)*R.in(.55,1.05),length*R.in(.2,.42)*(1.2-s),wide*(1-s)*.75+1,from+(1-from)*s*.8,true);
    }
    cracks.push({line,from,deep});
  };
  for(let i=0;i<13;i++){const a=start+(i+R.in(-.3,.3))/13*TAU,q=squeeze(a);crack(34*cos(a),34*sin(a),a,R.in(110,218)*q-20,R.in(6,11.5),0,false);}
  return {slabs,stones,rubble,dust,jets,embers,cracks,k:R()*256,ring:R()*256};
});

export function render(n,seed){
  const out={w:W,h:H,color:new Uint32Array(W*H),light:new Uint32Array(W*H)};
  n=floor(n);
  if(n<0||n>=T-2)return out;
  const S=setup(seed),f=new Relief(W,H,OX,OY,.42),{s:tilt,c:K}=f,ground=[0,-K,tilt];
  // How hot the hole is: white at the blow, orange for a long while, then a dark red that goes out.
  const hot=clamp(1.06-.022*n-.10*smooth(0,7,n)-.25*smooth(50,78,n)),power=hot*1.35*(n<3?1.25:1);
  // 1. The open ground: hole and cracks. First how far inside an opening each cell is, then what is seen in it.
  const open=new Float32Array(W*H).fill(-99),shut=smooth(50,88,n),run=1-.72*exp(-n/2.6);
  const cut=(x0,x1,y0,y1,far)=>{for(let y=max(0,floor(y0));y<=min(H-9,y1);y++)for(let x=max(0,floor(x0));x<=min(W-1,x1);x++){const v=far(x+.5-OX,(y+.5-OY)/tilt),i=y*W+x;if(v>open[i])open[i]=v;}};
  cut(OX-96,OX+96,OY-41,OY+41,(X,Z)=>{const a=Math.atan2(Z,X),r=hypot(X,Z);return (63+26*(grain((a/TAU+1)*256,S.k)-.5)+9*(grain((a/TAU+1)*1024,S.k+90)-.5))*min(1,.62+n*.16)*(1-shut*1.05)-r;});
  for(const {line,from} of S.cracks)for(let i=0;i+1<line.length;i++){
    const at=from+(1-from)*i/(line.length-1),grown=clamp((run-at)*7),wane=1-smooth(.1,.85,shut*(1.05+at*.8));
    if(grown<=0||wane<=0)continue;
    const [ax,az,aw]=line[i],[bx,bz,bw]=line[i+1],ex=ax+(bx-ax)*grown,ez=az+(bz-az)*grown,dx=ex-ax,dz=ez-az,q=dx*dx+dz*dz||1,m=max(aw,bw)+2;
    cut(OX+min(ax,ex)-m,OX+max(ax,ex)+m,OY+(min(az,ez)-m)*tilt,OY+(max(az,ez)+m)*tilt,(X,Z)=>{const k=clamp(((X-ax)*dx+(Z-az)*dz)/q);return (mix(aw,bw,k*grown)+2.6*(grain(X*3+S.k,Z*3)-.5))*wane-hypot(X-ax-dx*k,Z-az-dz*k);});
  }
  for(let y=1;y<H-8;y++)for(let x=1;x<W-1;x++){
    const i=y*W+x,v=open[i],X=x+.5-OX,Z=(y+.5-OY)/tilt;
    if(v<=-3.2*(1-shut))continue;
    const g=grain(X*2+S.k,Z*2),z=Z*K-1;
    if(v<=0){
      // The lip: broken earth, light where it faces the light.
      const low=open[i-W]>0,up=y+1<H&&open[i+W]>0;
      if(v>-1.6?g>.2:g>.66)f.put(i,z,...ground,up?M.wall:M.soil,(low?.06:up?.1:-.12)+(g-.5)*.34-.2*shut);
      continue;
    }
    let edge=0;const depth=v<2.4?1:1+min(10,v*.42);
    while(edge<depth&&y-edge>0&&open[i-edge*W]>0)edge++;
    if(edge<depth){f.put(i,z-3,...ground,M.wall,.1+edge/depth*(.34+.5*hot)+(nearestGrain(X,y)-.5)*.24-(1-hot)*.12);continue;}
    // Far down it glows, brightest in the middle; a dark skin forms on it, breaks and grows as it cools.
    const skin=grain(X*1.7+30+n*.25,Z*1.7+S.k),seam=abs(skin*2-1),crust=smooth(.16,.5,seam)*smooth(2,34,n);
    f.put(i,z-6,...ground,M.heat,clamp(hot*(.68+.36*smooth(0,20,v))+.10*(1-seam)-crust*(.3+.24*(1-hot))+.16*(1-smooth(1,8,n)),.02+.19*(1-hot)*(.35+seam*.4+(g-.5)),.999));
  }
  const lamps=[],lamp=(X,Y,Z,reach,p)=>{const [x,y,z]=f.view(X,Y,Z);if(p>.04)lamps.push({x,y,z,reach,power:p});};
  lamp(0,2,0,150+50*exp(-n/5),power*1.15);lamp(-26,14,-18,86,power*.55);lamp(30,12,10,80,power*.5);
  for(const {line,deep} of S.cracks)if(!deep&&n>2){const [x,z]=line[min(2,line.length-1)];lamp(x,3,z,48,.75*hot*(1-shut));}
  // 2. Slabs of crust.
  for(const p of S.slabs){
    const t=n-p.late;
    if(t<=0)continue;
    const gone=smooth(p.end,p.end+22,n),ca=cos(p.a),sa=sin(p.a),th=p.shape.thick;
    if(gone>=1)continue;
    let r=p.r,Y,angle;
    if(p.ring===0){
      const [y,far,share]=flight(t,p.up,p.out);
      r+=far;angle=p.flips*PI*min(1,share)+(p.skew*.7)*smooth(.8,1.1,share);Y=y+mix(-th/2,th*.42,smooth(0,.4,share));
    }else{
      // Thrown open past its rest, then it drops back on its edge.
      const k=t/7,rise=1-exp(-k*2.1)*cos(k*2.5);
      angle=p.lean*rise;Y=-th/2+sin(angle)*p.half*.86+(p.ring===2?5:9)*rise*exp(-t/9)*1.6;r+=p.half*(1-cos(angle))*.8+7*rise;
    }
    if(p.ring===0)r*=mix(1,squeeze(p.a),clamp((r-60)/80));
    f.chunk(p.shape,[r*ca,Y-gone*(p.ring===1?p.half*1.1:th*1.1),r*sa],chain(turn(sa,0,-ca,angle),turn(0,1,0,p.skew*(p.ring?.35*smooth(0,8,t):min(1,t/20)))),{top:M.crust,side:M.side,under:M.under,tone:p.tone,rot:gone*.8});
  }
  // 3. Stones on their way up and down, and rubble that is shaken loose where the blow passes.
  for(const p of S.stones){
    const t=n-p.late,gone=smooth(p.end-8,p.end+7,n);
    if(t<=0||gone>=1)continue;
    const [y,far,share]=flight(t,p.up,p.out),r=(p.r+far)*mix(1,squeeze(p.a),clamp((far)/90)),made=p.soil?M.soil:M.stone;
    f.chunk(p.shape,[r*cos(p.a),y+p.size*.4-gone*p.size,r*sin(p.a)],turn(...p.axis,p.at+p.spin*share),{top:made,side:made,tone:p.tone,rot:gone*.7,size:1});
  }
  for(const p of S.rubble){
    const t=n-p.late,gone=smooth(p.end-8,p.end+6,n);
    if(t<=0||gone>=1)continue;
    const y=max(0,p.hop*t-G*t*t/2*.8),r=(p.r+min(t,9)*.8)*squeeze(p.a),made=p.soil?M.soil:M.stone;
    f.chunk(p.shape,[r*cos(p.a),y+p.size*(.3-gone),r*sin(p.a)],chain(turn(0,1,0,p.turn),turn(1,0,.4,p.tip+t*.2*(t<8?1:0)+(t<8?0:1.6))),{top:made,side:made,size:p.size,tone:p.tone});
  }
  // 4. Earth that is squirted up: the tip of a jet is its fastest part, so each bends over as it falls.
  for(const p of S.jets){
    const t=n-p.late;
    if(t<=-.6||t>16)continue;
    const q=max(.7,t+.7),worn=smooth(2.5,14,t);
    f.roll(26,k=>{const v=.1+.9*k,Y=p.up*v*q-G*q*q/2*.92,r=p.r+p.out*v*q,size=p.size*(1-.72*k)*min(1.15,.55+q*.2);return [r*cos(p.a),max(-6,Y),r*sin(p.a)*squeeze(p.a),Y<-5?0:size];},
      {made:p.soil?M.soil:M.dust,u:p.u,v:p.v,length:120,scale:1.5,across:2.2,rough:.55,bump:2.2,torn:k=>worn*1.36+.95*k*smooth(1.5,6,t),tone:k=>.03-.1*k});
  }
  // 5. The blow itself: a flat burst of fire that is swallowed by the dust.
  if(n<9)for(let i=0;i<26;i++){
    const D=dice(seed,300+i),a=i*2.4+D.in(-.3,.3),far=D()**.7,r=(10+far*66*(1-exp(-(n+1.1)/2.2)))*1,size=(17-7*far)*(1+.12*n)*(1-smooth(5,9.5,n)*.5),Y=size*.35+(1-far)*(16+n*6);
    const [x,y,z]=f.view(r*cos(a),Y,r*sin(a)*squeeze(a));
    f.lump(x,y,z,size*1.35,size*.85,Math.atan2(sin(a)*tilt,cos(a)),{made:M.fire,u:D()*256,v:D()*256+n*5,scale:1.9,across:1.2,rough:.5,puff:.6,bump:1.6,tone:.74-.075*n-.22*far,torn:smooth(1.5,9,n+far*2)*1.3});
  }
  // 6. The wave: a wall of dust that hugs the ground, thrown up by a sharp front, left behind and torn.
  const front=30+212*(1-exp(-(n+.35)/6.2)),worn=smooth(7,27,n);
  if(worn<1)for(const [lag,big,high,k] of [[0,1,1,0],[.17,.8,1.5,40]])f.roll(150,s=>{
    const a=s*TAU-PI/2,g=grain(s*768+S.ring+k,k),R=(front*(1-lag)+13*(g-.5))*squeeze(a),size=(4.5+13.5*(1-exp(-n/4.5)))*big*(.42+1.05*g)*(1-.3*(.5+.5*sin(a)))*(1-.3*worn);
    return [R*cos(a),size*.45*high+n*.35*g,R*sin(a),size];
  },{made:M.dust,u:S.ring,v:k*3+n*1.3,length:1024,scale:1.35,across:1.3,rough:.48,puff:.85,bump:2.4,floor:H-9,torn:s=>max(0,worn*1.4+.5*(grain(s*512+k,77+k)-.55)*smooth(0,9,n)),tone:()=>-.02});
  // 7. The great dust: thrown out fast, held by the air, it swells, hangs, and is eaten away from its rim.
  for(const p of S.dust){
    const t=n-p.late;
    if(t<=0||n>p.end+8)continue;
    const go=1-exp(-t/5),size=p.size*(.34+.78*(1-exp(-t/7))+.0035*t),torn=smooth(p.wear,p.end+6,n)*1.34;
    if(torn>=1.33)continue;
    const r=p.r+p.out*go,X=r*cos(p.a)+p.drift*t/40,Z=r*sin(p.a)*squeeze(p.a),Y=size*.42+p.up*go+t*.16,[x,y,z]=f.view(X,Y,Z),low=min(H-9,floor(OY+Z*tilt+3));
    f.lump(x,y,z,size*1.12,size*.86,-.15,{made:M.dust,u:p.u,v:p.v-t*.5,scale:.8,across:1.15,rough:.42,puff:.9,bump:2.3,torn,fray:.75,tone:p.tone,floor:low});
    for(const q of p.heads){
      const R=size*q.size;
      f.lump(x+q.x*size,y-q.y*size*.8,z+q.z*size,R*1.1,R*.9,-.1,{made:M.dust,u:q.u,v:q.v-t*.5,scale:1.25,across:1.15,rough:.4,puff:.8,bump:1.7,fray:.9,torn:torn*1.12,tone:p.tone+q.tone,floor:low});
    }
  }
  f.paint(out.color,mats,lamps);
  // 8. The front of the wave is a bright broken line for a few frames.
  if(n<10){
    const R=front+9,strength=1-n/10,steps=1500;
    for(let i=0;i<steps;i++){
      const a=i/steps*TAU,g=grain(i/steps*1024+S.ring,130+n*6);
      if(g>.16+.72*strength)continue;
      const [x,y]=f.view((R+3*(g-.5))*cos(a)*1,1,R*sin(a)*squeeze(a)),px=floor(x),py=floor(y);
      if(px<1||py<1||px>=W-1||py>=H-8||R*sin(a)*K+4<f.z[py*W+px])continue;
      for(let k=0;k<(strength>.55&&g<.4?2:1);k++)out.color[(py-k)*W+px]=mats[M.dust].ramp[g<.3*strength?7:6];
      if(strength>.5&&g<.3){const v=round(120*strength);out.light[py*W+px]=v|round(v*.7)<<8|round(v*.4)<<16;}
    }
  }
  // 9. Embers, and the light that all this heat throws.
  for(const p of S.embers){
    const t=n-p.late;
    if(t<=0||t>=p.life)continue;
    const go=1-exp(-t/p.slow),s=t/p.life,r=p.r+p.out*go,[x,y,z]=f.view(r*cos(p.a)+5*sin(p.sway+t*.21)*s,3+p.up*go-p.fall*t*t*.5,r*sin(p.a)*squeeze(p.a)),px=floor(x),py=floor(y);
    if(px<2||py<2||px>=W-2||py>=H-9||z+14<f.z[py*W+px])continue;
    const c=heat[s<.3?8:s<.5?7:s<.7?6:s<.86?5:4],tail=heat[s<.4?6:4],long=t<9?3:t<16?1:0,dx=cos(p.a),up=t<9?1:0;
    for(let k=1;k<=long;k++)out.color[(py+k*up)*W+floor(x-dx*k)]=tail;
    out.color[py*W+px]=c;if(p.size>1&&s<.7){out.color[py*W+px+1]=c;out.color[(py+1)*W+px]=c;out.color[(py+1)*W+px+1]=tail;}
    glow(out,x,y,p.size>1?9:6,[255,120,34],.4*(1-s));
  }
  const flash=n<5?[1,.8,.5,.28,.12][n]:0;
  glow(out,OX,OY-6,165+n*6>230?230:165+n*6,[255,122,44],.42*hot*(1-shut),.42);
  if(flash){glow(out,OX,OY-14,215,[255,196,120],.95*flash,.44);glow(out,OX,OY-20,96,[255,240,200],flash,.62);}
  return out;
}
const nearestGrain=(x,y)=>grain(floor(x)*3.3,floor(y)*1.1);
