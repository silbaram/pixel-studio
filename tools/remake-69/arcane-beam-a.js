// arcane/arcane-beam in style A, a draft beside the drawing that was confirmed first (../remake-53/arcane-beam.js, unchanged).
// Kept from it: the violets, the hand and the target, the twisting strands, two surges in a round that strike on frames 3 and 21;
// thirty-six frames, round and round.
// Changed is how the force is seen to travel. The beam is one stem from the hand to the skin of the target and never lets go of
// either. A surge is a knot in it: ahead of the knot the stem is thin and taut, behind it full and loose. On the frame of the strike the
// knot is pressed flat against the target, runs up and down its front, is thrown back in torn tongues, and a swelling goes some
// way back along the stem. The first one goes off upwards, the second, heavier one downwards.
// From the design system: plain steps with a dark rim, a white heart only where and when it touches, the way that stays behind it.
// There is no reference of style A for arcane light; the order of the lightning (heart first, stem last) is carried over to violet.
// `halves` gives what lies behind the figures and what lies before them; `render` puts the one over the other.
import {clamp,dice,keep,mix,smooth} from '../remake-1/relief-forge.js';
import {ramp} from '../remake-2/quiet-ink.js';
import {easel,whole} from '../remake-64/style-a.js';
import {strokes} from '../remake-65/strike.js';

const W=528,H=200,LOOP=36,HX=82,HY=120,FACE=404,L=FACE-HX,FLOOR=168,{sin,cos,floor,ceil,round,min,max,abs,hypot,sqrt,exp,atan2,PI}=Math,TAU=PI*2;
const ARC=ramp('#140a26 #2b1252 #481c88 #6b2cc0 #9a48ec #c684ff #ecc8ff #ffffff'),arc=v=>ARC[clamp(round(v),0,7)];
const LAMP=[118,34,168];
const wrap=(v,m)=>((v%m)+m)%m;
// the two surges: when they strike, how long they are on their way, how heavy they are and where their light goes off to
const SURGES=[{at:3,heavy:.92,up:1},{at:21,heavy:1.08,up:-1}],WAY=10;

const plan=keep(seed=>{
  const q=dice(seed,3301);
  return {
    own:q()*90,
    surges:SURGES.map(s=>({...s,
      // tongues that are thrown back from the skin: the way they set out, how long they are, how they bend
      tongues:[-1.92,-1.5,-2.42,-2.86,1.92,1.5,2.46,2.9].map((a,i)=>{const main=(a<0)===(s.up>0);return {a:a+q.in(-.1,.1),l:[40,31,36,22][i&3]*(main?1.12:.66)*q.in(.9,1.12),w:[6.2,5,5.4,4.2][i&3]*(main?1.1:.8),bend:(a<0?-1:1)*q.in(.5,1),late:[0,.4,.6,1.2][i&3],key:q()*60,y:(a<0?-1:1)*[9,16,4,2][i&3]};}),
      // what gets past the target, over it and under it
      past:Array.from({length:5},(_,i)=>({up:i%3===2?-s.up:s.up,x:q.in(-4,10),y:q.in(0,6),vx:q.in(5,11),l:q.in(12,24),life:q.in(4,7),late:q.in(.3,1.6)})),
      chips:Array.from({length:18},(_,i)=>{const a=PI+q.in(-1.25,1.25)-s.up*-.35,v=q.in(4,12.5);return {vx:cos(a)*v,vy:sin(a)*v-1.5,late:q.in(0,1.6),life:q.in(8,17),l:q.in(1.4,3.4),fat:i%3===0};}),
      shed:Array.from({length:9},(_,i)=>({d:mix(30,L-26,(i+q())/9),side:i&1?1:-1,out:q.in(1.4,3.4),along:q.in(2,5),life:q.in(6,11)})),
      gather:Array.from({length:9},(_,i)=>({a:PI+q.in(-1.9,1.9),far:q.in(18,34),late:q.in(-8,-3),dur:q.in(4,6),turn:q.in(-1,1)}))})),
  };
});

export function halves(n,seed=10){
  const t=wrap(floor(n),LOOP),E=easel(W,H),{back,front,put,halo,trail}=E,{lick,pour}=strokes(E,W,H),P=plan(seed),ph=t/LOOP;
  const shine=(x,y,r,p,wide=1)=>halo(LAMP,x,y,r,p,wide);
  // every surge: `d` is how far down the stem the knot is, `b` how long ago it struck, `load` how far the hand has drawn breath for it
  const S=P.surges.map(s=>{const g=wrap(t-s.at+WAY,LOOP),b=wrap(t-s.at,LOOP),r=wrap(t-s.at+WAY+8,LOOP);return {...s,b,on:g<=WAY,d:L*(g/WAY)**1.45,g,load:r<8?smooth(0,7,r):r<12?1-(r-8)/4:0};});
  const load=max(...S.map(s=>s.load)),press=S.reduce((m,s)=>max(m,s.heavy*exp(-s.b/3.6)),0),hit=S.find(s=>s.b<2);

  // ---- the stem, column by column: how thick it is and how far it hangs from the straight line
  const shape=d=>{
    let knot=0,taut=0,loose=0;
    for(const s of S){
      if(s.on){const e=d-s.d;knot=max(knot,s.heavy*(e>0?sqrt(max(0,1-(e/11)**2)):exp(e/19)));if(e>0)taut=max(taut,smooth(0,60,s.d));else loose=max(loose,exp(e/90));}
      // the swelling that runs back from the target
      if(s.b<9){const e=d-(L-8-11*s.b);knot=max(knot,.62*s.heavy*(1-s.b/9)*exp(-((e/13)**2)));}
    }
    const root=min(1,(d+7)/18),wave=sin(d*.052-ph*TAU*3)+.6*sin(d*.021+ph*TAU*2+P.own);
    return {knot,w:(7.4+.8*sin(d*.12-ph*TAU*7)-2.8*taut*(1-knot))*root+8.6*knot,y:HY+wave*1.5*min(1,d/50)*min(1,(L-d)/40)*(1-.8*taut)*(1+loose*.7),taut};
  };
  for(let d=-4;d<=L;d++){
    const x=HX+d,{knot,w,y,taut}=shape(d),flow=sin(d*.135-ph*TAU*9+1.4*sin(d*.047-ph*TAU*3+P.own)),fold=sin(d*.07-ph*TAU*5+P.own);
    // the vein lies on one side and then on the other; it breaks where nothing is under way
    const vein=fold*w*.24,thin=(knot>.5?.2:.12)*w;
    for(let j=-ceil(w);j<=ceil(w);j++){
      const v=(j+.5)/w,a=abs(v);if(a>1)continue;
      let c=a>.84?1:a>.6?2:a>.34?3:4;if(v>.1&&c>2)c--;
      if(abs(j-vein)<thin+.6)c=flow>.1||knot>.35?5:4;
      if(knot>.35){if(a<.62*knot)c=max(c,5);if(abs(j-vein*.4)<w*.3*knot)c=6;if(knot>.86&&abs(j-vein*.4)<1.6)c=7;}
      put(a>.84?back:front,x,y+j,ARC[c]);
    }
    // two strands wind round it. They lie close where it is taut and are pushed out by the knot
    for(const s of [0,PI]){
      const a=d*.074-ph*TAU*4+s+.5*sin(d*.03-ph*TAU*2),near=cos(a),out=(w+3.4-1.6*taut)*min(1,(d+4)/26)*min(1,(L+6-d)/26),yy=y+sin(a)*out,h=near>0?1.9+.9*near+knot:1.1;
      for(let j=-ceil(h);j<=ceil(h);j++){if(abs(j)>h)continue;const rim=abs(j)>h-1;put(near>0?front:back,x,yy+j,near>0?ARC[rim?2:j<=0&&near>.55?6:5]:ARC[rim?1:3]);}
    }
    if((d&7)===0)shine(x,y,w+15,.13+.22*knot);
  }

  // ---- the hand: light is drawn in, a bud fills and is emptied into the stem
  for(const s of P.surges)for(const p of s.gather){
    const g=wrap(t-(s.at-WAY+p.late),LOOP);if(g>=p.dur)continue;const go=u=>{const r=p.far*(1-u*u)+7,a=p.a+p.turn*u;return [HX+cos(a)*r,HY+sin(a)*r];},u=g/p.dur,[x,y]=go(u),[X,Y]=go(max(0,u-.24));
    trail(front,x,y,X,Y,1,v=>arc(5.6-v*3),u>.5?2:1);
  }
  const bud=8+3.4*load+.5*sin(ph*TAU*6);
  for(let j=-14;j<=14;j++)for(let i=-14;i<=14;i++){const r=hypot(i+.5,j+.5),e=r/bud;if(e>1)continue;const fold=wrap(atan2(j,i)/TAU*2+r*.085-ph*4,1);put(front,HX+i,HY+j,ARC[e>.86?1:e>.7?3:e<.26+.2*load?(load>.7&&e<.2?7:6):fold<.24?2:fold<.62?4:5]);}
  shine(HX,HY,30+12*load,.28+.2*load);

  // ---- the target. Between the strikes a small cap of light leans on its skin and parts upwards and downwards along it
  const cap=9.5+1.2*sin(ph*TAU*5)+16*press,deep=3.6+5.4*press;
  for(let j=-ceil(cap);j<=cap;j++){
    const v=j/cap,h=deep*sqrt(1-v*v)*(1+.1*sin(j*.31-ph*TAU*6+P.own)),y=HY+j+(hit?-hit.up*4*press:0),into=h*(.62+.75*press*(1+.3*sin(j*.23+P.own)));
    for(let i=-ceil(h);i<=into;i++){const e=i<0?-i/h:i/into;put(front,FACE+i,y,ARC[e>.78?(i<0?2:3):abs(v)>.72?4:e>.46?5:press>.72&&abs(v)<.42?7:6]);}
  }
  for(const s of [-1,1]){
    // the thin sheet that creeps along the skin
    const l=13+3*sin(ph*TAU*4+s)+13*press;for(let j=0;j<l;j++){const u=j/l,w=(1-u)*2.6+.4,y=HY+s*(cap*.7+j);if(y<FLOOR-72||y>FLOOR-20)continue;for(let i=0;i<w;i++)put(front,FACE+i+u*u*2,y,ARC[i<1?2:u<.45?5:4]);}
  }
  for(const s of S){
    if(s.b>=11)continue;
    for(const p of s.tongues){const b=s.b-p.late,life=6.4+p.l*.07,u=b/life;if(b<0||u>=1)continue;const grow=1-(1-min(1,(b+1.2)/3))**2;lick(FACE-2,HY+p.y*(.5+.5*grow),p.a,p.l*s.heavy*grow,p.w*(1-.4*u),{heat:1.02-.5*u,bend:p.bend*(1+u*.4),key:p.key,flow:s.b*1.4,root:smooth(.3,1,u)*.9,rags:smooth(.35,1,u)*.8,low:FLOOR-1});}
    pour(front,{cap:s.b<2?6:5,tones:ARC});
    for(const p of s.past){const b=s.b-p.late,u=b/p.life;if(b<0||u>=1)continue;const x=FACE+14+p.x+p.vx*b,y=p.up>0?FLOOR-73-p.y-b*.7:FLOOR-17+p.y*.4+b*.5;trail(p.up>0?back:front,x+p.l*(1-u*.5),y,x,y+(p.up>0?1.5:-1),1,v=>arc(5.4-u*2-v*2.6),u<.4?2:1);}
    for(const p of s.chips){const b=s.b-p.late,u=b/p.life;if(b<=0||u>=1)continue;const at=v=>{const k=(1-exp(-v*.085))/.085,y=HY-s.up*6+p.vy*k+.34*v*v;return [FACE-5+p.vx*k,y>FLOOR-2?FLOOR-2-min(7,(y-FLOOR+2)*.3)*max(0,1-u):y];},[x,y]=at(b),[X,Y]=at(max(0,b-p.l*.36));trail(front,x,y,X,Y,1,v=>arc(6.2-u*3.4-v*2.2),p.fat&&u<.5?2:1);}
    if(s.b<7)shine(FACE-3,HY-s.up*5,58*s.heavy,.5*exp(-s.b/2.4));
  }
  shine(FACE,HY,30,.26);shine(FACE-6,FLOOR-1,34+16*press,.12+.16*press,1.7);

  // ---- splinters that the knot strips off the strands on its way
  for(const s of P.surges)for(const p of s.shed){
    const pass=s.at-WAY+WAY*(p.d/L)**(1/1.45),b=wrap(t-pass,LOOP);if(b>=p.life)continue;const u=b/p.life,x=HX+p.d+p.along*b*(1-u*.4),y=HY+p.side*(11+p.out*b*(1-u*.35));
    trail(front,x,y,x-3-3*(1-u),y-p.side*1.2,1,v=>arc(5.4-u*2.8-v*1.6),u<.35?2:1);
  }
  E.develop(40);
  return {back,front};
}

export const render=(n,seed=10)=>whole(halves(n,seed));
