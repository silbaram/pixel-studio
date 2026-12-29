// projectiles/arrow drawn anew at twice its size: an arrow in flight that loops every 18 frames.
// Kept from the original: the canvas and where the tip is, the length, the wood, the steel, the pale upper and
// the red lower feather, two glints and six swirls of air off the feathers in a loop, and the pace of the air.
// New: a round shaft with grain, bindings and a nock; a forged broadhead with a socket, two bevels and barbs;
// three feathers of single barbs. The arrow rocks about its own axis and never leaves its place. Steel and
// wood answer at once, the feathers later and their tips last, and the wake behind them later still.
import {clamp,dice,grain,hex,keep,smooth} from '../remake-1/relief-forge.js';
import {dot,ramp} from '../remake-2/quiet-ink.js';

const W=224,H=64,TIP=186,AXIS=33,LOOP=18,TAU=Math.PI*2;
const WOOD=ramp('#24160e #3a2414 #6e4422 #8c5a30 #a8723c #d8a868 #efcb92'),STEEL=ramp('#1f2534 #2e3648 #5a6680 #7a879e #9aa6ba #dfe7f2 #ffffff');
const PALE=ramp('#5f5870 #9a93a4 #cbc5c8 #e8e2d6 #ffffff'),RED=ramp('#40101c #5c1622 #7a1f2c #b8323c #d2525a'),WIND=ramp('#c6d3f0 #a3b4de #7f8ec0 #5f6a9a');
const RIM={wood:hex('#1d120c'),steel:hex('#1f2534'),pale:hex('#3b3550'),red:hex('#2c0a14')};

const seeded=keep(seed=>{
  const q=dice(seed,30),r=q.in;
  return {
    lean:q()*TAU,slits:[r(.3,.42),r(.58,.68),r(.8,.9)],flap:q()*TAU,grain:q()*256,
    // streaks of air: when, from where, on which side, how far out
    streaks:Array.from({length:10},(_,i)=>({at:i*LOOP/10,side:i%2?1:-1,head:i%5<3,lane:r(0,3.5),pace:r(11.5,15),long:r(20,34),life:r(6,8.6)})),
    sway:Array.from({length:6},(_,i)=>({at:i*LOOP/6+r(-.4,.4),side:i%2?1:-1,off:r(2.5,6),long:r(15,24),life:r(7,9.5)}))
  };
});
const wrap=v=>((v%LOOP)+LOOP)%LOOP;

export function render(n,seed=3){
  n=wrap(Math.floor(n));
  const S=seeded(seed),color=new Uint32Array(W*H),light=new Uint32Array(W*H),f={w:W,h:H,color,light},kind=new Array(W*H);
  const roll=late=>.3*Math.sin(TAU*(n-late)/LOOP+S.lean)+.12*Math.sin(TAU*2*(n-late)/LOOP+S.lean*2);
  const put=(x,y,c,k)=>{x=Math.floor(x);y=Math.floor(y);if(x<0||y<0||x>=W||y>=H)return;color[y*W+x]=c;kind[y*W+x]=k;};

  // ---- the feathers: `angle` is where a vane stands round the shaft, up is a quarter turn
  const vane=(angle,tall,tones,k,shade)=>{
    for(let s=0;s<=1;s+=.012){
      const top=tall*Math.min(1,(s*1.7+.06)**.75);
      for(let h=0;h<=top;h+=.3){
        const e=h/tall,slit=S.slits.some((c,i)=>e>.42+.1*i&&Math.abs(s-c)<.012+.022*e*(1+Math.sin(TAU*(n/6-s)+S.flap+i)));
        if(slit)continue;
        // It gives way to the wind behind the shaft, and the outer end of each barb behind the inner one.
        const wave=TAU*(n/6-s*.9-e*.3)+S.flap+angle,a=angle+roll(1.5+3.5*e+1.5*s)*1.25+.34*e*(.35+.65*s)*Math.sin(wave);
        const x=TIP-50-s*20-h*.75-.8*e*s*Math.cos(wave),y=AXIS-Math.sin(a)*(1.6+h);
        const barb=Math.floor((s*20+h*.12)/1.4)%3===0,face=Math.cos(wave)*.5*(.3+s);
        let t=2.55+face+(e>.72?.55:e<.24?-.8:0)-(barb?.95:0)+shade;
        put(x,y,tones[clamp(Math.round(t),0,4)],k);
      }
    }
  };
  vane(Math.PI*1.13,7,RED,'red',-1.2);

  // ---- the shaft: four rows of a round stick
  for(let x=TIP-72;x<TIP-16;x++)for(let j=0;j<4;j++){
    const q=TIP-x,turned=j*13+roll(0)*4,g=grain(x*1.7+S.grain,turned),knot=grain(x*1.6+40,turned*1.6+S.grain);
    let t=[5,3.9,2.8,1.3][j]+(g-.5)*1.7-(knot>.92?1:0);
    let c=WOOD[clamp(Math.round(t),j===3?0:1,j?5:6)],k='wood';
    // rings of paint before the feathers, thread round both ends of the wood
    if(q>=44&&q<49){const w=q<46||q>47;c=(w?RED:PALE)[[4,3,2,1][j]-(w?0:1)+(w?0:j===0?1:0)];}
    if(q<24&&q>=17||q>=49&&q<51)c=WOOD[(q+j)%3===0?0:[5,4,2,1][j]];
    put(x,AXIS-2+j,c,k);
  }
  for(let q=71;q<=75;q++)for(let j=-1;j<5;j++){ // the nock, with its slot open to the back
    if(q>72&&(j===1||j===2)||(j<0||j>3)&&q<73)continue;
    put(TIP-q,AXIS-2+j,WOOD[j<1?4:j<3?2:1],'wood');
  }
  vane(Math.PI*.47,7,PALE,'pale',0);
  vane(-Math.PI*.27,7.6,RED,'red',.35);
  for(let q=50;q<=70;q++)put(TIP-q,AXIS-2,q%5?PALE[2]:PALE[1],'pale'); // the quill of the upper one

  // ---- the head. A glint runs over it from the socket to the point, twice in a loop
  const beat=n%9,shine=21-beat*4.6;
  for(let x=TIP-19;x<TIP;x++)for(let y=AXIS-8;y<AXIS+8;y++){
    const q=TIP-x-.5,v=y+.5-AXIS,b=Math.abs(v),up=v<0,wide=5.9*Math.pow(clamp(q/16),.8);
    const blade=b<wide&&q<16.6&&(q<11.5||b>(q-11.5)*.95+1.4),socket=q>5&&q<19&&b<.7+q*.1;
    if(!blade&&!socket)continue;
    let t;
    if(socket)t=[4.6,3.4,1.7][v<-.8?0:v<.8?1:2]+(q>16.5?-.9:0);
    else{
      const e=b/wide,edge=wide-b<1.7;
      t=up?(edge?5.1:3.55-e*.4):(edge?3.5:1.75+e*.5);
      t+=(grain(q*2.6+S.grain,v*5)-.5)*.9+(up?-1:1)*roll(0)*1.1;
    }
    const s=Math.abs(q+v*.55-shine);
    if(s<2.6)t+=(up?2.2:1.7)*(1-s/3.4);
    if(q<2.2)t=6;
    put(x,y,STEEL[clamp(Math.round(t),1,6)],'steel');
  }

  // a barb leaves no pinholes
  for(let k=0;k<2;k++)for(let y=1;y<H-1;y++)for(let x=TIP-84;x<TIP-48;x++){
    const i=y*W+x,by=[i-1,i+1,i-W,i+W].filter(j=>kind[j]);
    if(!kind[i]&&by.length>2){color[i]=color[by[0]];kind[i]=kind[by[0]];}
  }

  // ---- one dark cell round all of it, so that it stands on a pale ground too
  const rim=[];
  for(let y=1;y<H-1;y++)for(let x=1;x<W-1;x++){const i=y*W+x;if(kind[i])continue;const k=kind[i+W]&&kind[i-W]?0:kind[i-W]||kind[i+1]||kind[i-1]||kind[i+W];if(k)rim.push([i,RIM[k]]);}
  for(const [i,c] of rim)color[i]=c;

  // ---- the air: a streak follows the arrow's outline, lifts over the feathers and sways behind them
  const open=(x,y,c,a)=>{const i=Math.floor(y)*W+Math.floor(x);if(!color[i]||color[i]>>>24<255)dot(f,x,y,c,a);};
  const fades=x=>smooth(5,40,x);
  const path=(x,s)=>{
    const over=smooth(146,126,x)*(1-smooth(112,70,x)),behind=smooth(118,40,x);
    return AXIS-.5+s.side*(7+s.lane+over*3-behind*(2.5+s.lane*.6))+behind*3.4*Math.sin(TAU*(n/LOOP*2+x/76)+S.lean)+roll(7)*5*behind;
  };
  for(const s of S.streaks){
    const age=wrap(n-s.at);
    if(age>s.life)continue;
    const k=age/s.life,front=(s.head?TIP-14:TIP-52)-age*s.pace,long=s.long*(.45+.75*Math.min(1,k*2));
    for(let i=0;i<long;i++){
      const x=front-i,u=i/long,a=(1-smooth(.45,1,u))*(1-smooth(.55,1,k))*fades(x);
      if(a>.1)open(x,path(x,s),WIND[clamp(Math.floor(k*3+u*1.2),0,3)],a>.66?.95:a>.33?.65:.35);
    }
  }
  // What comes off the tips of the feathers keeps their flutter and carries it away, wider and slower.
  for(const s of S.sway){
    const age=wrap(n-s.at);
    if(age>s.life)continue;
    const k=age/s.life,front=TIP-73-age*9,long=s.long*(.5+.6*k);
    for(let i=0;i<long;i++){
      const x=front-i,late=(TIP-73-x)/9,far=clamp(late/9),b=(1-k)*(1-i/long*.7)*fades(x)*1.25;
      if(b>.14)open(x,AXIS+s.side*(s.off+far)+roll(5+late)*4*far+(1+2.6*far)*Math.sin(TAU*(n-late)/6+S.flap+s.side),WIND[k<.3?1:k<.62?2:3],b>.66?.95:b>.33?.65:.38);
    }
  }
  // ---- where the glint crosses the edge it flashes, for a moment
  if(beat>0&&beat<4){
    const q=clamp(shine+2,2,14),x=TIP-q,y=AXIS-5.9*Math.pow(q/16,.8),r=[0,2,3,2][beat];
    for(let i=-r;i<=r;i++){dot(f,x+i,y,i?STEEL[5]:STEEL[6]);dot(f,x,y+i,i?STEEL[5]:STEEL[6]);}
  }
  return f;
}
