// A second drawing of weather/rain, twice as fine, from its own code: nothing is scaled up from the old frames.
// Kept from the original: slanted rain at four depths, far drops that thin out in the air and near ones that glint and burst,
// thinner and thicker veils that cross the view, puddles on a wet floor; the night blues, the pace; two hundred and forty
// frames that join.
// New: a drop gains speed on its way down and is drawn as long as it is fast, so the depths differ in length, pace and weight.
// The wind leans the rain a little more here and a little less there; each drop follows the air it is in, light ones sooner.
// One landing is one story: the drop bursts into a crown, the crown throws beads, the middle springs back, every bead that
// comes down again makes a ring of its own, and all rings run through one sheet of water and cross each other in it.
import {clamp,dice,grain,keep,mix} from '../remake-1/relief-forge.js';
import {over,ramp} from '../remake-2/quiet-ink.js';

const W=640,H=360,LOOP=240,{sin,cos,floor,ceil,round,min,max,abs,sqrt,PI}=Math,TAU=PI*2;
const wrap=(v,m)=>((v%m)+m)%m;
const INK=ramp('#0e1322 #1a2440 #283a5e #3a5482 #5674a8 #84a6d6 #c0dcf8 #f2f8ff');
const WATER=ramp('#121a2e #1a2440 #21304f #283a5e #31476f #3a5482 #486495 #5674a8 #6d8dbf #84a6d6 #a2c1e7 #c0dcf8 #e4f0fd');
// a number of its own for every slot, fall and purpose
const roll=(a,b,c)=>{let h=Math.imul(a+1,0x9e3779b1)^Math.imul(b+7,0x85ebca6b)^Math.imul(c+13,0xc2b2ae35);h=Math.imul(h^h>>>15,0x2c1b3c6d);h=Math.imul(h^h>>>12,0x297a2d39);return ((h^h>>>15)>>>0)/4294967296;};

// ---- the depths, far to near: how many, falls in a loop, how much of a frame's way is drawn, where they end, how the wind
// takes them (share, and how many frames late)
const DEPTH=[
  {n:325,falls:[10,13],trail:.32,end:[180,328],give:1.25,late:0},
  {n:250,falls:[14,17],trail:.42,end:[250,336],give:1.1,late:2},
  {n:150,falls:[19,23],trail:.5,end:[338,345],give:.9,late:4,size:[.18,.42]},
  {n:58,falls:[25,29],trail:.68,end:[344,357],give:.65,late:7,size:[.6,1]},
];
// how far a drop goes sideways for each cell it falls: the wind is not the same everywhere, and its swells move through
const lean=(x,y,t,d)=>-.2-d.give*(.062*sin(x*.0083+TAU*3*(t-d.late)/LOOP+1.1)+.034*sin(x*.0171-y*.006+TAU*5*(t-d.late)/LOOP));
const veil=(x,t)=>.5+.28*sin(x*.0105+TAU*4*t/LOOP)+.22*sin(x*.0047+TAU*3*t/LOOP+2);

// ---- the wet floor: a thin film with a broken upper edge, and puddles in it. Two numbers a cell: how light, how deep
const TOP=334,ROWS=H-TOP,wave=new Float32Array(W*ROWS);
const plan=keep(seed=>{
  const q=dice(seed*11,3),tone=new Float32Array(W*ROWS),deep=new Uint8Array(W*ROWS),pools=Array.from({length:8},(_,i)=>({x:(i+q.in(.1,.9))*W/8,y:q.in(8,22),w:q.in(26,58),h:q.in(2.2,3.9),a:q()*9}));
  for(let y=0;y<ROWS;y++)for(let x=0;x<W;x++){
    const o=y*W+x,g=grain(x*.33+seed*17,y*1.9),edge=3+3.2*(grain(x*.11+seed*31,40)-.5)+1.5*sin(x*.021+seed);if(y<edge)continue;
    let in_=0;for(const p of pools){const u=(x-p.x)/p.w,v=(y-p.y)/p.h,r=sqrt(u*u+v*v)+.22*(grain(x*.16+p.a*20,y*.9+p.a*9)-.5)+.1*sin(x*.13+p.a);in_=max(in_,1-r);}
    deep[o]=in_>0?in_<.1?2:3:1;
    // a puddle holds the sky: lightest at its far side; its rim is a lit thread above and a dark one below
    tone[o]=in_>0?4.4+1.8*(1-(y-edge)/ROWS)-(in_<.1?1.4:0):1.2+.5*g+(y-edge<1?3.4:y-edge<2?-.9:0);
  }
  for(let y=1;y<ROWS-1;y++)for(let x=0;x<W;x++){const o=y*W+x;if(deep[o]>=2&&deep[o-W]<2)tone[o]=7.4;else if(deep[o]===1&&deep[o-W]>=2)tone[o]=.2;}
  return {tone,deep};
});

export function render(n,seed=4,density=1){
  const f={w:W,h:H,color:new Uint32Array(W*H),light:new Uint32Array(W*H)},t=wrap(floor(n),LOOP),P=plan(seed);
  const dot=(x,y,c,a=1)=>{x=floor(x);y=floor(y);if(x>=0&&y>=0&&x<W&&y<H&&a>.03)over(f.color,y*W+x,c,a);};
  const shine=(x,y,r,power)=>{
    for(let j=max(0,floor(y-r));j<=min(H-1,ceil(y+r));j++)for(let i=max(0,floor(x-r));i<=min(W-1,ceil(x+r));i++){const q=(i+.5-x)**2+(j+.5-y)**2;if(q<r*r){const k=(1-sqrt(q)/r)**2*power,o=j*W+i,l=f.light[o];f.light[o]=max(l&255,round(14*k))|max(l>>8&255,round(24*k))<<8|max(l>>16,round(44*k))<<16;}}
  };
  // a ring in the water, seen from low above: a crest that runs outward with a trough and a weaker crest behind it
  const ring=(x,z,age,life,wide,power)=>{
    const k=age/life;if(k<=0||k>=1)return;const r=1+wide*k**.62,a=power*(1-k)**1.4,R=r+2.2,top=z-TOP;
    for(let j=max(0,ceil(top-R*.3));j<=min(ROWS-1,floor(top+R*.3));j++)for(let i=max(0,ceil(x-R)),dy=(j-top)/.3;i<=min(W-1,floor(x+R));i++){
      const d=sqrt((i-x)**2+dy*dy)-r;if(d>2||d<-9)continue;wave[j*W+i]+=a*(max(0,1-abs(d)/2)-.75*max(0,1-abs(d+3.3)/2)+.4*max(0,1-abs(d+6.6)/2));
    }
  };

  // ---- the landings: what the drops that are down already are doing now
  const bursts=[];
  const landing=(L,i,j,x,z,age,size)=>{
    const h=c=>roll(seed*64+L*8+i*977,j,c),near=L===3,far=near?30:17,full=near&&h(1)<.12+.32*size;if(age>=far+18)return;
    ring(x,z,age,far,near?11+17*size:5+9*size,near?full?6.6:4.4:2.2);
    bursts.push([z,()=>{
      // the crown: a thin wall of water that opens, rises in points and falls back; most drops only throw up a lip
      const T=full?5+3*size:3.4,k=age/T,lie=-.12;
      if(k<1){
        const r=1+(full?1.2+4.2*size:near?2.4:1.4)*sqrt(k),up=(full?2.5+6.5*size:near?2.4:1.6)*4*k*(1-k)*(1.15-.4*k)+(k<.25?1.4:0),m=full?ceil(r*7):4;
        for(let s=0;s<m;s++){
          const w=(s+.5)/m*TAU,point=full?abs(cos(w*2.5+h(3)*3))**2:.5,tip=up*(.62+.38*point),back=sin(w)<0,X=x+cos(w)*r,Y=z+sin(w)*r*.3,wide=cos(w)*tip*.42+lie*tip;
          if(full)for(let e=0;e<tip-1;e++)dot(X+wide*(e/tip)**2,Y-e,INK[back?3:5],back?.5:.2*(1-k*.5));
          dot(X+wide,Y-tip,INK[back?4:point>.5?7:6],back?.8:1-.35*k);
        }
        if(near&&k<.6)shine(x,z-up*.5,7+5*size,.6*(1-k/.6));
      }
      // the middle springs back: a thread of water that lets go of a bead, and the bead comes down after it
      if(full&&size>.72){const s=(age-T*.8)/11;if(s>0&&s<1){
        const y=(5+5*h(4))*4*s*(1-s),stem=s<.42?y:y*max(0,1-(s-.42)*4);for(let e=0;e<stem;e++){dot(x+lie*e,z-e,INK[e<stem*.4?5:6],.9);if(e<stem*.35){dot(x+lie*e+1,z-e,INK[4],.7);dot(x+lie*e-1,z-e,INK[4],.45);}}
        dot(x+lie*y,z-y-1,INK[7]);dot(x+lie*y+1,z-y-1,INK[5]);dot(x+lie*y,z-y,INK[6]);dot(x+lie*y+1,z-y,INK[3]);
      }}
      // beads thrown out of the crown
      const beads=full?3+round(3*size):h(5)<.5?1:0;
      for(let b=0;b<beads;b++){
        const vx=(h(10+b)-.5)*(near?3.6*size:2)-.35,vy=-(near?3.2+3.6*h(20+b)*size:2.4+1.3*h(20+b)),a=age-1,y=vy*a+.42*a*a;if(a<0||y>0)continue;
        const X=x+vx*a,Y=z-1+y,s=vy+.84*a;dot(X,Y,INK[a<4?7:6]);if(near){dot(X+1,Y,INK[4],.8);dot(X-vx*.5,Y-clamp(s*.5,-2,2),INK[5],.6);}
      }
      // and a fine spray that hangs low for a moment
      if(full)for(let b=0;b<4;b++){const a=age-2-b,vx=(h(30+b)-.5)*1.5-.45,y=-(1.1+1.3*h(40+b))*a+.062*a*a;if(a>0&&y<0)dot(x+vx*a,z-2+y,INK[5],.5*(1-a/34));}
    }]);
    // where the beads and the bead of the middle come down, smaller rings start
    if(full){
      for(let b=0;b<2;b++){const vx=(h(10+b)-.5)*3.6*size-.35,vy=3.2+3.6*h(20+b)*size,a=1+vy/.42;ring(x+vx*a,z+(h(50+b)-.5)*3,age-a,13,6,2.6);}
      if(size>.72)ring(x,z,age-(5+3*size)*.8-11,17,9,3);
    }
  };

  // ---- one depth of rain: every slot falls a whole number of times in a loop, somewhere else each time
  const drops=(L,d,draw)=>{
    for(let i=0,many=round(d.n*density);i<many;i++){
      const id=seed*64+L*8+i*977,m=d.falls[0]+floor(roll(id,0,1)*(d.falls[1]-d.falls[0]+1)),span=LOOP/m,go=t/span+roll(id,0,2),k=floor(go),u=go-k;
      const of=k=>{const j=wrap(k,m),e=roll(id,j,3);return {j,e,x:-115+((i+roll(id,j,4))/many+j*.618)%1*(W+140),y:d.end[0]+e*(d.end[1]-d.end[0])};};
      const g=of(k),born=t-u*span;
      if(!draw){for(let b=1;b<6;b++){const p=of(k-b),age=(u+b-1)*span;if(age>44)break;if(L===3||roll(id,p.j,5)<.5)landing(L,i,p.j,p.x,p.y,age,mix(d.size[0],d.size[1],p.e));}continue;}
      if(L<2&&roll(id,g.j,6)>.3+.95*veil(g.x,born))continue;
      // quicker and quicker; the way is reckoned back from where it will land, through the air it will meet
      const from=-34,way=g.y-from,at=u=>from+way*u*(.7+.3*u),y=at(u),pace=way*(.7+.6*u)/span;let x=g.x,yy=y;
      for(let s=0;s<5;s++){const u1=u+(1-u)*(s+1)/5,um=u+(1-u)*(s+.5)/5,y1=at(u1),ym=at(um);x-=lean(g.x+.2*(g.y-ym),ym,t+(um-u)*span,d)*(y1-yy);yy=y1;}
      if(x<-40||x>W+40||y<-30)continue;
      draw(x,y,lean(x,y,t,d),pace*d.trail,u,g);
    }
  };
  // a drop from its tail to its head; a near one is two cells wide, lit on its left and dark on its right
  const streak=(L)=>(x,y,s,long,u)=>{
    const n=max(2,round(long)),thin=L<2?min(1,(1-u)*5):1;
    for(let i=0;i<=n;i++){
      const k=i/n,X=x-s*i,Y=y-i;
      if(L===0)dot(X,Y,INK[i?2:3],thin*(1-.5*k));
      else if(L===1)dot(X,Y,INK[k<.2?4:k<.6?3:2],thin*(1-.55*k));
      else if(L===2){dot(X,Y,INK[k<.16?6:k<.55?4:3],1-.7*k);if(k<.4)dot(X+1,Y,INK[2],.45);}
      else{dot(X,Y,INK[k<.14?7:k<.42?6:k<.7?5:4],1-.8*k*k);if(k<.66)dot(X+1,Y,INK[k<.1?6:3],.85*(1-k));if(i===0){dot(X,Y+1,INK[6]);dot(X+1,Y+1,INK[4]);}}
    }
    if(L===3)shine(x,y-3,7,.55);
  };

  drops(0,DEPTH[0],streak(0));drops(1,DEPTH[1],streak(1));
  wave.fill(0);drops(2,DEPTH[2]);drops(3,DEPTH[3]);
  for(let o=0;o<wave.length;o++){
    const d=P.deep[o];if(!d)continue;const x=o%W,y=floor(o/W),q=P.tone[o]+wave[o]*(d===1?.85:1)+(d>1?.55*sin(x*.19+y*2.1+sin(TAU*2*t/LOOP+x*.03)*2.4)*sin(TAU*3*t/LOOP+x*.052+y):0);
    over(f.color,(y+TOP)*W+x,WATER[clamp(round(q),0,12)],d===1?min(.92,.62+.12*abs(wave[o])):.94);
  }
  drops(2,DEPTH[2],streak(2));
  bursts.sort((a,b)=>a[0]-b[0]);for(const [,put] of bursts)put();
  drops(3,DEPTH[3],streak(3));
  return f;
}
