// The end of dark-refined.js drawn anew. Up to frame 62 it is that picture, cell for cell. From there on its
// smoke is no longer drawn out into level scratches: every lump sets out from where frame 62 left it, with the
// speed it had, and is caught by a few slow eddies that roll it over, trail it into curls and let it go, the
// heart first. The slivers, sparks and light are still those of dark-refined.js. Any frame can be asked for.
import {Relief,clamp,dice,grain,keep,mix,smooth} from '../remake-1/relief-forge.js';
import {over,ramp} from '../remake-2/quiet-ink.js';
import {crowd} from './refined-air.js';
import {render as before} from './dark-refined.js';

const W=560,H=496,OX=280,OY=412,T=114,UP=108,CY=OY-UP,LEFT=62,TAU=Math.PI*2,{sin,cos,floor,max,min,PI,round,exp,hypot,atan2}=Math;
const REL=15.6,POP=55.2,FAINT=[1,1,.8,.6,.42]; // four kinds of smoke, alike but for how much shows through
const dull=ramp('#0e0819 #190f2c #271840 #382457 #4b336d #624784 #7f629e'),lamp=ramp('#1e0f38 #34156a #5522a0 #7a3cd0 #a873f0 #d6b4ff');

// The smoke of dark-refined.js: the same throws of the same dice, so that each lump is known by its place.
const cast=seed=>{
  const R=dice(seed,41),D=dice(seed,43),plumes=[],rolls=[],last=[],streams=[];
  const masses=(many,few)=>Array.from({length:many+few},(_,i)=>{const big=i<many;return {k:big?(i+R.in(.05,.95))/many:R.in(.08,1),off:big?R.in(-.42,.42):R.in(-1.1,1.1),size:big?R.in(.72,1.12):R.in(.32,.68),long:big?R.in(1.1,1.7):R.in(1,1.3),deep:R.in(-9,9),way:R.in(-.45,.45),u:R()*256,v:R()*256,tone:R.in(-.07,.07)};});
  R();
  for(let i=0;i<92;i++){for(let j=0;j<5;j++)R();if(R()>=.3)R();R();}
  for(let i=0;i<9*7;i++)R();
  for(let i=0;i<19;i++){const a=(i+R.in(-.35,.35))/19*TAU,rise=.5-.5*sin(a);plumes.push({a,far:mix(24,88,R()**1.2)*(.8+.45*rise),curl:(R()<.5?-1:1)*R.in(.35,1.15),size:R.in(12,21)*(.85+.25*rise),late:REL+R.in(.4,8),deep:R.in(-26,-4),lift:R.in(.35,1),wear:R.in(54,74),end:R.in(88,112),u:R()*256,v:R()*256,tone:R.in(-.07,.07),bits:masses(6,6)});}
  for(let i=0;i<20;i++){const side=i%2?1:-1;rolls.push({x:side*R.in(16,84),out:side*R.in(24,116),size:mix(6,14,R()**1.3),late:REL+R.in(2.5,7),z:R.in(-34,26),lift:R.in(.05,.25),wear:R.in(44,62),end:R.in(72,98),tone:R.in(-.08,.05),bits:masses(3,3)});}
  for(let i=0;i<6;i++){const side=i%2?1:-1;last.push({x:side*R.in(5,20),up:R.in(40,124),bend:side*R.in(14,46),size:R.in(8,13.5),late:POP+R.in(.3,5),wear:R.in(62,76),end:R.in(86,102),lift:R.in(.35,.8),tone:R.in(-.05,.06),bits:masses(5,5)});}
  for(const p of plumes){p.shed=D.in(12,50);p.high=D.in(-22,26);}
  for(let i=0;i<20;i++){const side=i%2?1:-1;streams.push({side,x:D.in(18,74),y:mix(-124,58,(i+D())/20),long:D.in(44,104),size:D.in(2.6,5.6),late:POP+D.in(1,15),pull:D.in(.35,1.05),rise:D.in(.12,.5),bow:D.in(-20,20),wear:D.in(68,84),end:D.in(90,110),u:D()*256,v:D()*256,tone:D.in(-.04,.09)});}
  return {plumes,rolls,last,streams};
};
// How each kind goes on its way: `at(k)` where it is, `thick(k)` its breadth, `wear(k)` how far it is worn through.
const ways={
  plumes(p,n){
    const t=n-p.late,after=n-POP,drawn=smooth(1,27,after),go=1-exp(-t/8.5),grow=.36+.72*(1-exp(-t/10)),push=13*(1-exp(-after/6)),turned=p.curl<0?-1:1,torn=1.36*smooth(p.wear,p.end,n);
    return {at:k=>{const far=24+push+p.far*go*(.2+.95*k),a=p.a+p.curl*go*k*k+.0045*t*turned,x=cos(a)*far,y=sin(a)*far*.96-p.lift*(.3+.6*k)*t*(1+after*.012);return [x*(1+.0085*p.shed*drawn),y+(.0017+.0012*drawn)*x*x*(y<0?1:.15)+p.high*(y<0?go:.2),p.deep];},
      thick:k=>p.size*grow*(.46+.66*sin(PI*clamp(.1+.8*k))**.9),wear:k=>max(torn*(1.16-.3*k),1.32*smooth(0,27,after)*(1-k)**1.1)+.1+.3*k*k,tone:p.tone-.1*smooth(0,40,after),t,share:1};
  },
  rolls(p,n){
    const t=n-p.late,go=1-exp(-t/8),b=p.size*(.4+.72*(1-exp(-t/9))),torn=1.36*smooth(p.wear,p.end,n);
    return {at:k=>[p.x+p.out*go*(.45+.62*k),UP-b*.5-p.lift*t-5*sin(PI*k),p.z],thick:k=>b*(.6+.5*sin(PI*clamp(.12+.8*k))),wear:k=>torn+.2+.34*k*k,tone:p.tone,t,share:.5,low:OY+floor(p.z*.16)+1};
  },
  last(p,n){
    const t=n-p.late,go=1-exp(-t/11),b=p.size*(.35+.7*(1-exp(-t/10))),torn=1.36*smooth(p.wear,p.end,n);
    return {at:k=>[p.x+p.bend*sin(k*2.6+t*.02)*go,-p.up*go*k-p.lift*t,-2],thick:k=>b*(.5+.6*sin(PI*clamp(.12+.8*k))),wear:k=>torn+.2+.5*(1-k)*smooth(0,20,t),tone:p.tone,t,share:1};
  },
};
const bench=new Relief(1,1,OX,OY,.16),view=(x,y,z)=>bench.view(x,(UP-y)/bench.c,z);
// Where dark-refined.js puts a lump, and how it lies there.
const pose=(q,w,n)=>{
  const b=w.thick(q.k)*q.size,[x,y,z]=w.at(q.k),[x1,y1]=w.at(q.k+.06),l=hypot(x1-x,y1-y)||1,ux=(x1-x)/l,uy=(y1-y)/l,[X,Y,Z]=view(x-uy*q.off*b*1.25,y+ux*q.off*b*1.25,z+q.deep);
  const way=atan2(uy,ux)+q.way,level=way-PI*round(way/PI),flat=smooth(1,27,n-POP)*w.share;
  return {X,Y,Z,flat,way:level*(1-.72*flat)};
};
const setup=keep(seed=>{
  const S=cast(seed),D=dice(seed,47),lumps=[],eddies=[],hollow=D()*256;
  // Eddies: air goes up through the middle and rolls over to both sides, but no two are alike and one in four turns back.
  for(let i=0;i<9;i++){const side=i%2?1:-1;eddies.push({x:side*D.in(24,104),y:mix(-142,46,(i+D())/9),reach:D.in(24,46),spin:side*(D()<.25?-1:1)*D.in(.085,.15),vx:side*D.in(.1,.5),vy:-D.in(.2,.6)});}
  for(const kind of ['plumes','rolls','last'])for(const p of S[kind]){
    if(p.late>=LEFT-1)continue;
    const w0=ways[kind](p,LEFT-1),w1=ways[kind](p,LEFT);
    for(const q of p.bits){
      const a=pose(q,w0,LEFT-1),b=pose(q,w1,LEFT),path=[[b.X,b.Y,b.way]],vx=b.X-a.X,vy=b.Y-a.Y,rise=D.in(.12,.5)*(kind==='rolls'?.5:1);
      let [x,y,way]=path[0];
      for(let t=1;t<T-LEFT;t++){
        const slow=exp(-t/10),blow=smooth(0,9,t)*exp(-t/44)*smooth(OY-6,OY-64,y);
        let dx=vx*slow,dy=vy*slow-rise*(1-slow),turn=0;
        for(const e of eddies){const X=x-OX-e.x-e.vx*t,Y=y-CY-e.y-e.vy*t,s=e.spin*blow*exp(-(X*X+Y*Y)/(e.reach*e.reach*1.6));dx-=Y*s;dy+=X*s;turn+=s;}
        x+=dx;y+=dy;way+=turn;
        // It turns to lie along its way, so that the lumps of one eddy close into a curl.
        const b=path[max(0,t-4)],go=hypot(x-b[0],y-b[1]);
        if(go>1){const off=atan2(y-b[1],x-b[0])-way;way+=.13*smooth(1,8,go)*smooth(1,8,t)*(off-PI*round(off/PI));}
        path.push([x,y,way]);
      }
      // The heart goes first, and whole patches go before their neighbours: gaps open between the curls.
      const near=kind==='rolls'?0:exp(-((b.X-OX)**2+(b.Y-CY)**2)/2600),patch=smooth(.4,.85,grain(b.X*.95+hollow,b.Y*.95+hollow*.6));
      lumps.push({kind,p,q,early:.5*near+.62*patch,Z:b.Z,flat:b.flat,worn:w1.wear(q.k),path});
    }
  }
  return {lumps,streams:S.streams.filter(p=>p.late<LEFT)};
});

export function render(n,seed){
  n=floor(n);
  const old=before(n,seed);
  if(n<=LEFT||n>=T-2)return old;
  const S=setup(seed),t=n-LEFT,after=n-POP,f=new Relief(W,H,OX,OY,.16),out={w:W,h:H,color:new Uint32Array(W*H),light:old.light},now=new Map();
  for(const m of S.lumps){
    const {p,q}=m;
    let w=now.get(p);if(!w)now.set(p,w=ways[m.kind](p,n));
    const gone=w.wear(q.k)+m.early*(.6*smooth(1,18,t)+.4*smooth(12,34,t))-.12*smooth(8,22,t)*(1-m.early),b=w.thick(q.k)*q.size,held=m.worn+.3*(gone-m.worn),flat=m.flat*exp(-t/12),slim=1-.5*smooth(3,26,t),young=1.1*(1-smooth(1,11,t)),faint=1+min(3,floor(4*smooth(.42,1.2,gone)));
    if(gone>=1.33||b<=2)continue;
    // The lump, and behind it the curl it leaves on its way: ever smaller, ever more torn.
    for(let j=0;j<6;j++){
      const back=j*(2.7+.05*t)*smooth(0,10,t),i=max(0,t-back),i0=floor(i),i1=min(i0+1,t),k=i-i0,A=m.path[i0],B=m.path[i1],s=1-.13*j;
      if(j&&(gone+.07*j+young>=1.33||hypot(m.path[t][0]-A[0],m.path[t][1]-A[1])<2*j))break;
      f.lump(mix(A[0],B[0],k),mix(A[1],B[1],k),m.Z-j*1.5,b*s*mix(q.long,1.12,smooth(2,18,t))*(1+.5*held+.75*flat),b*s*slim*(.88-.16*min(1,held)-.3*flat),mix(A[2],B[2],k),{made:faint,u:q.u+j*23,v:q.v-w.t*.45,scale:1.15-.3*flat,across:1.3+1.5*flat,rough:.58,puff:.72,bump:2.1,fray:.8,torn:max(.1,gone+(j?.07*j+young:0)),tone:w.tone+q.tone,floor:w.low??1e6});
    }
  }
  // The few level streamers that were already out come apart where they are.
  for(const p of S.streams){
    const s=min(n,LEFT+2)-p.late,go=1-exp(-s/9),torn=1.36*smooth(LEFT,LEFT+8,n);
    if(torn>=1.33)continue;
    f.roll(18,k=>[p.side*(p.x+p.pull*s+p.long*go*k),(UP-p.y+p.rise*(n-p.late)-p.bow*go*k*k-5*sin(k*5+p.u)*k)/f.c,6,p.size*(.4+.6*go)*sin(PI*clamp(.06+.92*k))**.7],{made:3,u:p.u,v:p.v,length:p.long,scale:.9,across:3.4,flat:.72,rough:.5,fray:1.1,torn:k=>torn+.1+.42*k,tone:()=>p.tone});
  }
  // As it thins it takes a little more of the light, so that its roundness is still seen.
  const fire=max(0,1-after/10.5),flick=.88+.12*sin(n*1.23)*sin(n*.77),body=new Uint32Array(W*H),more=smooth(0,14,t),smoke={ramp:dull,lamp,base:.18+.05*more,key:.56+.1*more,shade:1-.35*more,rim:.12-.05*more,take:1};
  f.paint(body,[null,smoke,smoke,smoke,smoke],fire>.03?[{x:OX,y:CY,z:UP*.16+6,reach:206,power:.92*fire*flick}]:[],[-.42,-.74,.52]);
  const thin=.9-.42*smooth(2,26,after),sheer=smooth(0,12,after),near=crowd(f.made,W,H,5);
  for(let i=0;i<body.length;i++){
    if(body[i])over(out.color,i,body[i],thin*mix(1,FAINT[f.made[i]],smooth(0,9,t))*(1-sheer*(near[i]<.35?.62:near[i]<.55?.44:near[i]<.75?.24:.08)));
    // What is solid in the old picture is no smoke: slivers, sparks and embers stay in front.
    if(old.color[i]>>>24===255)out.color[i]=old.color[i];
  }
  return out;
}
