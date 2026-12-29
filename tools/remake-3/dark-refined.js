// Darkness that draws everything in to one point, holds its breath, and bursts: a pale flash cut by a black
// star, a black globe that burns at its rim, slivers of void that rain on the floor, and dark violet smoke that
// is flung out in curling, torn plumes lit from the heart. The globe falls in on itself; the smoke opens from
// the middle, is drawn out sideways into thin streamers that let the ground through, and lifts. Drawn for twice the density of cells. 114 frames of a thirtieth of a
// second. Where a thing is depends on the frame alone, so any frame can be asked for.
import {Relief,block,chain,clamp,dice,glow,grain,hex,keep,mix,smooth,turn} from '../remake-1/relief-forge.js';
import {dot,line,over,ramp} from '../remake-2/quiet-ink.js';
import {soften} from './vapor-ink.js';
import {crowd} from './refined-air.js';

const W=560,H=496,OX=280,OY=412,T=114,UP=108,CY=OY-UP,RS=32,TAU=Math.PI*2,{sin,cos,floor,ceil,max,min,abs,PI,sqrt,round,exp,hypot,atan2}=Math;
const C=ramp('#06040b #150c26 #2a1150 #461a84 #6f2cc0 #9d5cec #cfa6ff #f6eaff'),white=hex('#ffffff');
const M={smoke:1,shard:2,edge:3},lit=ramp('#2a1150 #461a84 #6f2cc0 #9d5cec #cfa6ff #f6eaff');
const mats=[null,
  {ramp:ramp('#0e0819 #190f2c #271840 #382457 #4b336d #624784 #7f629e'),lamp:ramp('#1e0f38 #34156a #5522a0 #7a3cd0 #a873f0 #d6b4ff'),base:.18,key:.56,shade:1,rim:.12,take:1},
  {ramp:ramp('#0b0714 #1c1033 #341c5e #54308f #8152c4 #b58cee #e8d6ff'),lamp:lit,base:.2,key:.66,shade:.4,rim:.2,take:.9},
  {ramp:ramp('#0b0714 #150c26 #261547 #3d2270 #5e38a0 #9166d6 #cfa6ff'),lamp:lit,base:.2,key:.6,shade:.4,rim:.3,take:1}];

const REL=15.6,BURN=48.6,POP=55.2;
// The globe: it springs open past its size, breathes, and falls in.
const globe=n=>{
  if(n<REL)return 0;
  if(n<BURN){const k=clamp((n-REL)/4.2)-1;return RS*(1+3.4*k**3+2.4*k*k)*(1+.06*smooth(REL+9,BURN,n)+.02*sin(n*.37));}
  return n<POP?RS*1.08*(1-((n-BURN)/(POP-BURN))**2):0;
};
const seedCore=n=>{const q=n/REL;return 2*(n<REL-2?1.5+5*q*q:1)*(1+.3*exp(-((q-.5)**2)/.0055)+.4*exp(-((q-.8)**2)/.0055));};
// How hard the heart lights what is round it.
const burning=n=>n<REL?clamp(n/REL)*.7:n<BURN?1:n<POP?1.2:max(0,1-(n-POP)/10.5);
const held=(t,v,c)=>v*(1-exp(-c*t))/c;

const setup=keep(seed=>{
  // What a plume is made of: large torn masses along its way and smaller heads thrown up beside them.
  const R=dice(seed,41),masses=(many,few)=>Array.from({length:many+few},(_,i)=>{const big=i<many;return {k:big?(i+R.in(.05,.95))/many:R.in(.08,1),off:big?R.in(-.42,.42):R.in(-1.1,1.1),size:big?R.in(.72,1.12):R.in(.32,.68),long:big?R.in(1.1,1.7):R.in(1,1.3),deep:R.in(-9,9),way:R.in(-.45,.45),u:R()*256,v:R()*256,tone:R.in(-.07,.07)};}),motes=[],pulls=[],plumes=[],rolls=[],last=[],shards=[],sparks=[],embers=[],streams=[],k=R()*256;
  for(let i=0;i<92;i++)motes.push({at:R.in(-4,12.5),a:R()*TAU,far:R.in(74,172),turn:R.in(.5,1.7),life:R.in(7,13),tone:R()<.3?7:R()<.6?6:5,fat:R()<.25});
  for(let i=0;i<9;i++)pulls.push({at:R.in(0,7),a:i*2.4+R.in(-.4,.4),far:R.in(64,128),size:R.in(4.5,8.5),life:R.in(8,12),u:R()*256,v:R()*256});
  // Plumes: each leaves the rim its own way, curls to one side and frays at its end. Most go up and aside.
  for(let i=0;i<19;i++){const a=(i+R.in(-.35,.35))/19*TAU,rise=.5-.5*sin(a);plumes.push({a,far:mix(24,88,R()**1.2)*(.8+.45*rise),curl:(R()<.5?-1:1)*R.in(.35,1.15),size:R.in(12,21)*(.85+.25*rise),late:REL+R.in(.4,8),deep:R.in(-26,-4),lift:R.in(.35,1),wear:R.in(54,74),end:R.in(88,112),u:R()*256,v:R()*256,tone:R.in(-.07,.07),bits:masses(6,6)});}
  for(let i=0;i<20;i++){const side=i%2?1:-1;rolls.push({x:side*R.in(16,84),out:side*R.in(24,116),size:mix(6,14,R()**1.3),late:REL+R.in(2.5,7),z:R.in(-34,26),lift:R.in(.05,.25),wear:R.in(44,62),end:R.in(72,98),tone:R.in(-.08,.05),bits:masses(3,3)});}
  for(let i=0;i<6;i++){const side=i%2?1:-1;last.push({x:side*R.in(5,20),up:R.in(40,124),bend:side*R.in(14,46),size:R.in(8,13.5),late:POP+R.in(.3,5),wear:R.in(62,76),end:R.in(86,102),lift:R.in(.35,.8),tone:R.in(-.05,.06),bits:masses(5,5)});}
  for(let i=0;i<34;i++){
    const big=i<19,a=R()*TAU,v=big?R.in(5.4,11):R.in(8.6,14),c=big?.043:.056,x=cos(a)*22,y=UP-sin(a)*22,vx=cos(a)*v,vy=-sin(a)*v+R.in(2.6,7),size=big?R.in(9.5,15.5):R.in(4.4,7);
    let land=1;while(land<70&&y+held(land,vy,c)-.42*land*land>0)land+=.25;
    shards.push({x,y,vx,vy,c,land,size,z:R.in(-26,30),shape:block(R,size,{sides:R()<.6?3:4,long:R.in(1.5,2.4),thick:R.in(.3,.46),taper:R.in(.6,.9)}),axis:[R.in(-.6,.6),R.in(-.3,.3),1],spin:R.in(1.2,3.2)*TAU*(R()<.5?-1:1),yaw:R()*TAU,end:R.in(68,97),big});
  }
  for(let i=0;i<74;i++){const pop=i>=52,a=R()*TAU,v=R.in(8,pop?16.5:15.5);sparks.push({at:pop?POP:REL,a,vx:cos(a)*v,vy:sin(a)*v-2.8,from:pop?0:26,life:R.in(6,pop?17:20),fat:R()<.3});}
  for(let i=0;i<46;i++){const pop=i>=32,a=R()*TAU,v=R.in(1.8,pop?6:8.4);embers.push({at:pop?POP:i<24?REL:R.in(20,46),a,vx:cos(a)*v,vy:sin(a)*v-2.4,from:pop?0:28,life:R.in(26,pop?48:62),sway:R()*TAU,up:R.in(.1,.5)});}
  const D=dice(seed,43);
  for(const p of plumes){p.shed=D.in(12,50);p.high=D.in(-22,26);}
  for(let i=0;i<20;i++){const side=i%2?1:-1;streams.push({side,x:D.in(18,74),y:mix(-124,58,(i+D())/20),long:D.in(44,104),size:D.in(2.6,5.6),late:POP+D.in(1,15),pull:D.in(.35,1.05),rise:D.in(.12,.5),bow:D.in(-20,20),wear:D.in(68,84),end:D.in(90,110),u:D()*256,v:D()*256,tone:D.in(-.04,.09)});}
  return {k,streams,motes,pulls,plumes,rolls,last,shards,sparks,embers,turn:R.in(.24,.42),skew:R.in(-.07,.07)};
});

export function render(n,seed){
  n=floor(n);
  const out={w:W,h:H,color:new Uint32Array(W*H),light:new Uint32Array(W*H)};
  if(n<0||n>=T-2)return out;
  const S=setup(seed),r=globe(n),fire=burning(n),flick=.88+.12*sin(n*1.23)*sin(n*.77),after=max(0,n-POP),core=n<REL?seedCore(n):0;
  // Shock rings: out fast and ever slower. The floor cuts them, and there the widest runs on as a flat ring.
  const waves=[[0,14,RS,208,6.5,true],[.6,9,RS*.8,124,3.4,true],[2.1,18.6,RS,246,2.2,false],[POP-REL,8.5,4,80,3.6,true]].map(([late,life,r0,r1,wide,bright])=>{const q=1-(n-REL-late)/life;return q>0&&q<1?{q,r:r0+(r1-r0)*(1-q**3),wide:wide*q+.8,bright}:null;}).filter(Boolean);
  const flat=near=>{
    const w=waves.find(w=>w.bright&&w.r>UP&&w.r<=208);
    if(!w)return;
    const R=sqrt(w.r*w.r-UP*UP),m=ceil(R*7);
    for(let i=0;i<m;i++){const a=i/m*TAU,d=sin(a),g=grain(i/m*1024+S.k,20);if(d>0!==near||g<.12+.7*(1-w.q))continue;const y=OY+1+R*.16*d;dot(out,OX+R*cos(a),y,C[w.q>.5?6:5]);if(g>.5)dot(out,OX+R*.985*cos(a),y-(near?1:-1),C[4]);}
    if(near)for(const s of [-1,1])glow(out,OX+s*R,OY-4,30,[157,92,236],.4*w.q);
  };
  flat(false);
  // 1. Smoke, slivers and what is pulled in are cut into one relief and lit by the heart.
  const f=new Relief(W,H,OX,OY,.16),K=f.c,put=(x,y,z)=>[x,(UP-y)/K,z];
  for(const p of S.pulls){
    const s=(n-p.at)/p.life;
    if(s<=0||s>=1||n>=REL)continue;
    f.roll(12,k=>{const q=clamp(s*1.25-k*.3),a=p.a+1.5*q*q,far=p.far*(1-q**1.7);return [...put(cos(a)*far,sin(a)*far,-10),p.size*sin(PI*min(1,s*1.2+.05))*(1-.75*k)];},{made:M.smoke,u:p.u,v:p.v,length:50,scale:1.4,across:2,rough:.5,torn:k=>.15+.7*k});
  }
  if(n>REL){
    // `at(k)` is the way of a plume, `thick(k)` its breadth there, `wear(k)` how far it is worn through.
    // Once the heart is gone they are drawn out sideways, level, and thin.
    const drawn=smooth(1,27,after);
    const smoke=(p,at,thick,wear,tone,age,low=1e6)=>{for(const q of p.bits){
      const gone=wear(q.k),b=thick(q.k)*q.size,[x,y,z]=at(q.k),[x1,y1]=at(q.k+.06),l=hypot(x1-x,y1-y)||1,ux=(x1-x)/l,uy=(y1-y)/l,[X,Y,Z]=f.view(...put(x-uy*q.off*b*1.25,y+ux*q.off*b*1.25,z+q.deep));
      const way=atan2(uy,ux)+q.way,level=way-PI*round(way/PI),flat=low<1e6?drawn*.5:drawn;
      if(b>2)f.lump(X,Y,Z,b*q.long*(1+.5*gone+.75*flat),b*(.88-.16*min(1,gone)-.3*flat),level*(1-.72*flat),{made:M.smoke,u:q.u,v:q.v-age*.45,scale:1.15-.3*flat,across:1.3+1.5*flat,rough:.58,puff:.72,bump:2.1,fray:.8,torn:max(.1,gone),tone:tone+q.tone,floor:low});
    }};
    for(const p of S.plumes){
      const t=n-p.late,torn=1.36*smooth(p.wear,p.end,n);
      if(t<=0||torn>=1.33)continue;
      const go=1-exp(-t/8.5),grow=.36+.72*(1-exp(-t/10)),push=13*(1-exp(-after/6)),turned=p.curl<0?-1:1;
      smoke(p,k=>{const far=24+push+p.far*go*(.2+.95*k),a=p.a+p.curl*go*k*k+.0045*t*turned;
        // The top is a dome, not a table: what is far to the side hangs lower, and each plume keeps its own height.
        const x=cos(a)*far,y=sin(a)*far*.96-p.lift*(.3+.6*k)*t*(1+after*.012);return [x*(1+.0085*p.shed*drawn),y+(.0017+.0012*drawn)*x*x*(y<0?1:.15)+p.high*(y<0?go:.2),p.deep];},
        k=>p.size*grow*(.46+.66*sin(PI*clamp(.1+.8*k))**.9),
        // The heart opens first: what lies near it wears through before the ends do.
        k=>max(torn*(1.16-.3*k),after?1.32*smooth(0,27,after)*(1-k)**1.1:0)+.1+.3*k*k,p.tone-.1*smooth(0,40,after),t);
    }
    for(const p of S.rolls){
      const t=n-p.late,torn=1.36*smooth(p.wear,p.end,n);
      if(t<=0||torn>=1.33)continue;
      const go=1-exp(-t/8),b=p.size*(.4+.72*(1-exp(-t/9)));
      smoke(p,k=>[p.x+p.out*go*(.45+.62*k),UP-b*.5-p.lift*t-5*sin(PI*k),p.z],k=>b*(.6+.5*sin(PI*clamp(.12+.8*k))),k=>torn+.2+.34*k*k,p.tone,t,OY+floor(p.z*.16)+1);
    }
    for(const p of S.last){
      const t=n-p.late,torn=1.36*smooth(p.wear,p.end,n);
      if(t<=0||torn>=1.33)continue;
      const go=1-exp(-t/11),b=p.size*(.35+.7*(1-exp(-t/10)));
      smoke(p,k=>[p.x+p.bend*sin(k*2.6+t*.02)*go,-p.up*go*k-p.lift*t,-2],k=>b*(.5+.6*sin(PI*clamp(.12+.8*k))),k=>torn+.2+.5*(1-k)*smooth(0,20,t),p.tone,t);
    }
    // Streamers that the air pulls off its sides.
    for(const p of S.streams){
      const t=n-p.late,torn=1.36*smooth(p.wear,p.end,n);
      if(t<=0||torn>=1.33)continue;
      const go=1-exp(-t/9);
      f.roll(18,k=>[...put(p.side*(p.x+p.pull*t+p.long*go*k),p.y-p.rise*t+p.bow*go*k*k+5*sin(k*5+p.u)*k,6),p.size*(.4+.6*go)*sin(PI*clamp(.06+.92*k))**.7],{made:M.smoke,u:p.u,v:p.v,length:p.long,scale:.9,across:3.4,flat:.72,rough:.5,fray:1.1,torn:k=>torn+.1+.42*k,tone:()=>p.tone});
    }
    for(const p of S.shards){
      const t=n-REL,gone=smooth(p.end,p.end+9,n),s=t-p.land,share=min(1,t/p.land),hop=p.big&&s>0&&s<7?1.5*s*(1-s/7)*2.2:0;
      if(gone>=1)continue;
      const x=p.x+held(min(t,p.land+3),p.vx,p.c),y=s<0?p.y+held(t,p.vy,p.c)-.42*t*t:p.size*.12+hop;
      f.chunk(p.shape,[x,y/K,30+p.z*share],chain(turn(...p.axis,p.spin*(1-share)+(s<0?0:.12*sin(s)*exp(-s/3))),turn(0,1,0,p.yaw)),{top:M.shard,side:M.edge,tone:.02,rot:gone,ground:false});
    }
  }
  const lamps=fire>.03&&n>4?[{x:OX,y:CY,z:UP*.16+6,reach:n<REL?120:206,power:(after?.92:1.7)*fire*flick}]:[],body=new Uint32Array(W*H);
  f.paint(body,mats,lamps,[-.42,-.74,.52]);
  const thin=.9-.42*smooth(2,26,after),sheer=smooth(0,12,after),near=after?crowd(f.made,W,H,5):null;
  for(let i=0;i<body.length;i++)if(body[i])over(out.color,i,body[i],f.made[i]===M.smoke?near?thin*(1-sheer*(near[i]<.35?.62:near[i]<.55?.44:near[i]<.75?.24:.08)):.9:1);
  // 2. The charge: motes that spiral in, and broken bows of force that close round the point.
  if(n<REL){
    const q=n/REL,R=6+148*(1-q*q);
    for(const p of S.motes){
      const s=(n-p.at)/p.life;
      if(s<=0||s>=1)continue;
      const at=s=>{const a=p.a+p.turn*s*s*1.6,far=p.far*(1-s**1.9);return [OX+cos(a)*far,min(OY-5,CY+sin(a)*far)];},[x,y]=at(s),[X,Y]=at(max(0,s-.05-.09*s));
      line(out,X,Y,x,y,k=>[C[k<.5?p.tone-2:p.tone],p.fat&&k>.6?2:1]);if(p.fat)glow(out,x,y,9,[157,92,236],.45);
    }
    for(const [scale,turns,gap] of [[1,.5,.42],[.8,-.8,.62]])for(let i=0,m=ceil(R*scale*7);i<m;i++){
      const a=i/m*TAU,g=grain(i/m*768+S.k+n*turns*3,scale*90);
      if(g<gap)continue;
      const far=R*scale+(g-.7)*min(7,R*.045),y=CY+sin(a)*far;if(y>OY)continue;
      dot(out,OX+cos(a)*far,y,C[g>.86?6:q>.6?5:4]);if(g>.8)dot(out,OX+cos(a)*(far-1),CY+sin(a)*(far-1),C[4]);
    }
  }
  // 3. The burst: a ragged flash, and the rings it drives through the air.
  const fu=(n-REL)/3.6;
  if(fu>=0&&fu<1.2){
    const R=74*(1-.3*fu);
    for(let y=-90;y<=90;y++)for(let x=-90;x<90;x++){
      const d=hypot(x+.5,y+.5),a=atan2(y+.5,x+.5)/TAU+.5,g=.58*grain(a*512+S.k,n*9)+.42*grain(a*1536+40,n*13),e=d/(R*(.7+.66*g**2));
      if(e>1||fu>.55&&grain(x*2+n*7,y*2)<(fu-.5)*1.3)continue;
      dot(out,OX+x,CY+y,e<.6&&fu<.6?white:e<.8?C[fu<.35?7:6]:e<.92?C[6]:C[5]);
    }
  }
  for(const w of waves){
    const m=ceil(w.r*7);
    for(let i=0;i<m;i++){
      const a=i/m*TAU,g=grain(i/m*1280+S.k,w.wide*30+n),h=.55*grain(i/m*1536+S.k,60)+.45*grain(i/m*512+S.k,130),y0=CY+sin(a)*w.r;
      if(y0>OY+1||h<.8*(1-w.q)**1.7)continue;
      const thick=max(1,round(w.wide*(.35+h)));
      for(let j=0;j<thick;j++){const far=w.r-j,k=j/thick;dot(out,OX+cos(a)*far,CY+sin(a)*far,w.bright?(k<.3&&w.q>.35?white:k<.6?C[6]:C[5]):C[k<.4?5:4],k>.7?.7:1);}
      // A thin second skin runs a little behind it.
      if(w.bright&&g>.6){const far=w.r-thick-3-4*g;dot(out,OX+cos(a)*far,CY+sin(a)*far,C[4],.8);}
    }
    if(w.bright)for(let i=0;i<30;i++){const a=PI*.86+i/29*PI*1.28;glow(out,OX+cos(a)*w.r,CY+sin(a)*w.r,24,[157,92,236],.11*w.q);}
  }
  flat(true);
  // 4. The globe: black, with a slow turning in it and a dim edge low on the right; violet fire leans up off its rim.
  const ball=n<REL?core:r,heat=n<REL?.22+.2*n/REL:n<BURN?1:1+.5*(n-BURN)/(POP-BURN),dark=new Uint8Array(W*H);
  if(ball>1){
    const E=ceil(ball+34*heat+4);
    for(let y=-E;y<=E*.8;y++)for(let x=-E;x<=E;x++){
      const X=x+.5,Y=y+.5,d=hypot(X,Y),e=d-ball,px=OX+x,py=CY+y,i=py*W+px;
      if(e<0){
        const a=atan2(Y,X),deep=-e,g=grain((a/TAU+.5)*512+deep*4-n*1.6,deep*3+S.k);
        dark[i]=1;out.color[i]=deep<2.6&&cos(a-.8)>.45?C[deep<1.4?3:2]:ball>16&&g>.84&&deep>3?C[1]:ball>16&&hypot(X+ball*.45,Y+ball*.47)<2.2?C[3]:C[0];
        continue;
      }
      const a=atan2(Y+e*.62,X),up=max(0,-sin(a)),q=a/TAU+.5,t1=grain(q*512+n*1.1,n*6.5-e*1.1+S.k),t2=grain(q*1024-n*1.7,n*10-e*1.6+90);
      const h=heat*(2.2+(6+21*up)*(1.35*max(0,t1-.3)**1.25+.5*max(0,t2-.45))*1.45),u=e/h;
      if(e<1.7){out.color[i]=t1>.12?white:C[7];continue;}
      if(u<1)out.color[i]=u<.2?white:u<.4?C[7]:u<.62?C[6]:u<.84?C[5]:C[4];
    }
  }
  // The black star that cuts the flash: four hollow arms, no two alike, with a lit edge.
  const long=n<REL||n>REL+7.8?0:122*(1-clamp((n-REL-1.5)/6.3)**2);
  if(long>4){
    const a=S.turn+(n-REL)*.073,c=cos(a),s=sin(a),L=ceil(long),arms=[[1,0,1],[-1,0,.86],[0,1,.92],[0,-1,.78]];
    for(let y=-L;y<=min(L,UP);y++)for(let x=-L;x<=L;x++){
      const X=(x+.5)*c+(y+.5)*s,Y=(y+.5)*c-(x+.5)*s+S.skew*X,p=abs(X)/(long*(X>0?1:.86)),q=abs(Y)/(long*(Y>0?.92:.78)),v=p**.4+q**.4,i=(CY+y)*W+OX+x;
      if(v<.98){out.color[i]=C[0];dark[i]=1;}else if(v<1.03&&max(p,q)<.42&&!dark[i])dot(out,OX+x,CY+y,C[n<REL+3.5?6:5]);
    }
    // Each arm runs out in one unbroken needle: a black line with a lit side, then the light alone, ever dimmer.
    for(const [ax,ay,share] of arms){
      const end=long*share,ux=ax*c-(ay-S.skew*ax)*s,uy=ax*s+(ay-S.skew*ax)*c,wide=abs(ux)>abs(uy);
      for(let t=end*.36;t<end*1.04;t+=.5){
        const k=t/end,x=OX+ux*t,y=CY+uy*t,px=floor(x),py=floor(y),i=py*W+px;
        if(px<1||py<1||px>=W-1||py>OY)continue;
        if(k<.84){
          out.color[i]=C[0];dark[i]=1;
          for(const d of [-1,1]){const j=wide?i+d*W:i+d;if(!dark[j])out.color[j]=C[k<.58?6:d<0?6:5];}
        }else out.color[i]=C[k<.92?7:k<.98?6:5];
      }
    }
  }
  // 5. The fall: streaks race to the heart, and it goes out with a glint.
  if(n>BURN-1&&n<POP+1)for(let i=0;i<18;i++){const D=dice(seed,700+i),a=D()*TAU,far=D.in(56,112),s=(n-BURN-D.in(-1,2.4))/D.in(3.6,5);if(s<=0||s>=1)continue;const g=far*(1-s*s),b=min(far,g+7+16*s);line(out,OX+cos(a)*b,CY+sin(a)*b,OX+cos(a)*g,CY+sin(a)*g,k=>[k>.6?white:C[k>.3?6:5],1]);}
  const pu=after/6;
  if(n>=POP&&pu<1){const L=26*(1-pu);for(const [dx,dy,l] of [[1,0,1.3],[-1,0,1.1],[0,-1,1],[0,1,.8]])line(out,OX,CY,OX+dx*L*l,CY+dy*L*l,k=>[k<.5?white:C[k<.75?6:5],k<.3?2:1]);}
  // 6. Sparks and embers.
  for(const p of S.sparks){
    const t=n-p.at;
    if(t<=0||t>p.life)continue;
    const at=t=>[OX+cos(p.a)*p.from+held(t,p.vx,.075),min(OY-1,CY+sin(p.a)*p.from+held(t,p.vy,.075)+.2*t*t)],[x,y]=at(t),k=t/p.life,[X,Y]=at(max(0,t-mix(1,.35,k)));
    if(dark[floor(Y)*W+floor(X)]||dark[floor(y)*W+floor(x)])continue;
    line(out,X,Y,x,y,j=>[k<.3?white:C[clamp((k<.55?7:k<.8?6:5)-(j<.4?1:0),4,7)],p.fat&&j>.5&&k<.6?2:1]);if(p.fat&&k<.7)glow(out,x,y,9,[157,92,236],.4*(1-k));
  }
  for(const p of S.embers){
    const t=n-p.at;
    if(t<=0||t>p.life)continue;
    const k=t/p.life,x=OX+cos(p.a)*p.from+held(t,p.vx,.08)+4*sin(p.sway+t*.13)*k,y=min(OY-2,CY+sin(p.a)*p.from+held(t,p.vy,.08)-p.up*t),b=.6+.4*sin(t*.8+p.sway);
    if((1-k)*b<.08||dark[floor(y)*W+floor(x)])continue;
    const c=C[k<.3?7:k<.6?6:5];dot(out,x,y,c);if(k<.65){dot(out,x+1,y,c);dot(out,x,y+1,C[k<.3?6:5]);}glow(out,x,y,8,[157,92,236],.4*(1-k)*b);
  }
  // 7. Light: the charge, the burst, the globe's shine, the last blink. Then black takes its own light back.
  const deep=[111,44,192],pale=[207,166,255];
  if(n<REL){const q=n/REL;glow(out,OX,CY,core+30+58*q,[157,92,236],.42+.7*q);glow(out,OX,CY,120+60*q,deep,.14+.32*q);}
  for(const [at,life,reach,c,k] of [[REL,25.5,200,deep,1.25],[REL,6.6,172,[231,211,255],1.25],[POP,5.4,58,[246,234,255],.5],[POP,15,210,[157,92,236],.5]]){const q=1-(n-at)/life;if(q>0&&q<=1)glow(out,OX,CY,reach*(.55+.45*q),c,k*q*q);}
  if(r>2){glow(out,OX,CY,r+44,pale,.62*flick);glow(out,OX,CY,r+112,deep,.5*flick);}
  if(fire>0)glow(out,OX,OY-6,148,deep,.24*min(1,fire)*flick,.5);
  for(let i=0;i<dark.length;i++)if(dark[i])out.light[i]=0;
  soften(out);
  return out;
}
