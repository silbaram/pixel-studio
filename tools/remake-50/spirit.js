// A second drawing of spawn/soul-rise, twice as fine, from its own code: nothing is scaled up from the old frames.
// Kept from the original: the outline of someone (who is not drawn, but stands there throughout) flares, a pale copy of them
// tears loose with a ring over the floor and lifts out; its legs melt into a rippling wisp, it sheds motes, thins from below
// and goes out as light, while the body under it is left dimmed until the end; the blues, the places, the sizes; ninety-six
// frames, once.
// New: it floats. It clings at first: threads of light still hold it to the body, stretch and part one by one. Then it rises
// as a thing lighter than air does, slowly, faster, and hangs; what the shoulders do the hips do later and the tail later
// still, so that every sway runs down it like a wave. The legs flow together into three ribbons that cross and part and
// reach down to the body as long as they can. In the end the light leaves it from the tail up, and what rose goes on rising.
// `halves` gives what is behind the body and what is in front of it apart; `render` puts the one over the other. Outside the
// ninety-six frames there is nothing at all.
import {clamp,dice,grain,hex,keep,mix,smooth} from '../remake-1/relief-forge.js';
import {over,ramp} from '../remake-2/quiet-ink.js';

const W=192,H=280,LAST=96,LEAVE=10.5,TOPPED=61.5,DONE=76.5,CX=96,FEET=252,TALL=76,TOP=176,HIP=46,{sin,cos,floor,ceil,round,min,max,abs,sqrt,exp,acos,PI}=Math,TAU=PI*2;
const SOUL=ramp('#101a33 #1f3563 #35609e #5c96d4 #94c8f0 #d2f0ff #ffffff'),soul=v=>SOUL[clamp(round(v),0,6)],SHADE=hex('#0c0f1e');
// the light it gives, taken from its own ink; little red in it, so it does not bleach a pale ground
const LAMP=[(SOUL[3]&255)*.15,(SOUL[3]>>>8&255)*.34,(SOUL[3]>>>16&255)*.42];
const wrap=(v,m)=>((v%m)+m)%m;
const BODY='l000 k05540 j0555410 j0544110 j04441320 j04312220 j0011120 h00005441300 g0554314333020 g05443133342020 g04432213222020 g0543212222200 f0554202222100 f0543202211100 f0543011111100 e0113202221110 e0511201111110 e0131105441110 f0133044321110 f0333144321120 f03332133201220 g0322143202220 h0211132022200 h0143132022200 h0421432032200 i01143203220 i044432033220 i044432033220 j04432012220 i041111031110 i044332033220 i04432203220 i04432033220 i04332033220 i04322032220 h01431000210000 h051155550333330 i0000000000000'.split(' ').map(r=>({at:2*(r.charCodeAt(0)-97)-24,tone:[...r.slice(1)].map(Number)}));
const lit=(x,y)=>{const r=BODY[y>>1];return y<0||!r?-1:r.tone[(x-r.at)>>1]??-1;},on=(x,y)=>lit(x,y)>=0;
const RIM=(()=>{const a=[];for(let y=0;y<TALL;y++){const r=BODY[y>>1];a.push([r.at-1,y,-1],[r.at+r.tone.length*2,y,1]);}for(let x=-1;x<3;x++)a.push([x,-1,0]);return a;})();
const LEFT=Float32Array.from({length:TALL},(_,y)=>BODY[y>>1].at),RIGHT=Float32Array.from({length:TALL},(_,y)=>BODY[y>>1].at+BODY[y>>1].tone.length*2);
// how far it has risen, and how it leans: every part of it does what the head did a while ago
const ease=k=>.5-.5*cos(PI*clamp(k)),risen=t=>100*ease((t-LEAVE)/(TOPPED-LEAVE))**1.12+(t>TOPPED?(t-TOPPED)*.35:0)+2.2*sin(t*.16)*smooth(30,50,t);
const sway=(t,s)=>(4.6*sin(t*.105-s*2.7+.4)+1.6*sin(t*.23-s*5.5))*smooth(LEAVE,LEAVE+17,t)*(.55+.75*s);
const melted=t=>smooth(13,38,t),thinned=t=>smooth(54,DONE+3,t),high=t=>FEET-TALL*(1+.2*ease((t-LEAVE)/51))-risen(t);
// how high the part `s` of it is at a moment; nothing of it hangs lower than the floor
const at=t=>{
  const m=melted(t),tall=TALL*(1+.2*ease((t-LEAVE)/51)),raw=s=>high(t-max(0,s-.62)*14*m)+tall*min(s,1)+max(0,s-1)*TALL*.95,hip=raw(.62),low=raw(1+.62*m),k=low>FEET-1?(FEET-1-hip)/(low-hip):1;
  return s=>s<.62?raw(s):hip+(raw(s)-hip)*k;
};

const plan=keep(seed=>{
  const q=dice(seed,227);
  return {
    u:q()*256,
    threads:[[-14,42],[-9,18],[1,2],[12,18],[14,46],[-7,64],[11,66],[3,30]].map(([x,y])=>({x:x+q.in(-1.5,1.5),y:y+q.in(-2,2),snap:q.in(23,39),bow:q.in(-5,5),ph:q()*TAU})),
    burst:Array.from({length:20},()=>{const [x,y,s]=RIM[floor(q()*RIM.length)];return {x,y,vx:s*q.in(.3,2.2),up:q.in(1,3.6),life:q.in(12,24),star:q()<.4,ph:q()*TAU};}),
    // shed from its edge at `at`, `s` down along it; they are lighter still, and gather speed
    motes:Array.from({length:64},(_,i)=>{const at=15+(i+q())/64*58;return {at,s:q()**.8*1.3,side:q()<.5?-1:1,out:q.in(0,3),vx:q.in(-.4,.4),up:q.in(.5,1.6),life:min(94-at,q.in(15,30)),star:i%5===0,ph:q()*TAU,fat:q()<.4};}),
    // what is left when it thins: each goes when the light leaves its height
    ash:Array.from({length:120},()=>{const s=q()*1.55;return {s,v:q.in(-1,1),late:q.in(-1,3),up:q.in(.5,2.2),vx:q.in(-.5,.5),ph:q()*TAU,life:q.in(12,24),fat:q()<.35,star:q()<.1};}),
  };
});

export function halves(n,seed=27){
  const t=floor(n),make=()=>({w:W,h:H,color:new Uint32Array(W*H),light:new Uint32Array(W*H)}),back=make(),front=make();
  if(!(t>=0&&t<LAST))return {back,front};
  const P=plan(seed),glow=new Float32Array(W*H),b=t-LEAVE;
  const put=(f,x,y,c,k=1)=>{x=floor(x);y=floor(y);const e=min(x,W-1-x,y,H-1-y);if(e<2)return;k=min(1,k)*(e<12?smooth(1,12,e):1);if(k>.03)over(f.color,y*W+x,c,k);};
  const shine=(x,y,r,power,wide=1)=>{
    for(let j=max(1,floor(y-r));j<=min(H-2,ceil(y+r));j++)for(let i=max(1,floor(x-r*wide));i<=min(W-2,ceil(x+r*wide));i++){const q=((i+.5-x)/wide)**2+(j+.5-y)**2;if(q<r*r){const k=1-sqrt(q)/r,o=j*W+i;glow[o]=max(glow[o],k*k*power);}}
  };
  const star=(f,x,y,s,k=1)=>{for(let i=ceil(s);i>0;i--)for(const [a,b] of [[i,0],[-i,0],[0,i],[0,-i]])put(f,x+a,y+b,soul(6.2-i*.75),k*(1-i/(s+1.6)));put(f,x,y,SOUL[6],k);};

  // ---- where it is. `s` runs from the crown, 0, over the soles, 1, to the end of the tail
  const melt=melted(t),tall=1+.2*ease(b/51),long=.62*melt;
  // the crown leads; the end of the tail is still where the feet were a moment ago
  const place=at(t);
  const spine=s=>sway(t-s*4,s)+(s>.6?(s-.6)*7*melt*sin(t*.33-s*7.2):0);
  // the light leaves it from the tail up
  const end=1+long,left=s=>end*(1-thinned(t)*1.2)+.12-s;

  // ---- the outline flares, and what is about to leave shows on the body
  if(t<LEAVE+10){
    const k=t<LEAVE?(t+1)/LEAVE:1-b/10;
    for(const [x,y,s] of RIM){const f=wrap(sin(x*12.9+y*78.2+floor(t/2)*37.7)*437.5,1);if(f<.3+.8*k){put(back,CX+x,TOP+y,soul(3.6+2.6*k-(f>.7?1:0)),.4+.6*k);if(f<.55*k)put(back,CX+x+s,TOP+y-(s?0:1),SOUL[3],.6*k);}}
    if(t<LEAVE)for(let y=0;y<TALL;y++)for(let x=LEFT[y];x<RIGHT[y];x++){const v=lit(x,y),up=grain(x*6+P.u,y*3.2+t*13),edge=!on(x-1,y)||!on(x+1,y)||!on(x,y-1);if(v>=0)put(front,CX+x,TOP+y,soul((v<1?2:2.4+v*.55)+(edge?1.6:0)+(up>.72?1:0)),k**1.7*(edge?.85:up>.72?.7:.42));}
    shine(CX,TOP+38,54,.75*k);
  }
  // the body is left dimmed, and comes back when it is over
  const dim=.48*smooth(LEAVE,28,t)*(1-smooth(DONE,93,t));
  if(dim>.02)for(let y=0;y<TALL;y++)for(let x=LEFT[y];x<RIGHT[y];x++)put(front,CX+x,TOP+y,SHADE,dim);

  // ---- it tears loose: a ring over the floor, a burst off the outline
  if(b>0){
    const k=b/17;if(k<1){const R=12+56*(1-(1-k)**2.5),bow=x=>sqrt(max(0,1-(x/R)**2))*R*.18;for(const way of [-1,1])for(let i=-ceil(R);i<=R;i++){
      const g=way*acos(clamp(i/R,-1,1)),torn=grain(g*110+P.u,70);if(torn<smooth(.2,1.02,k))continue;const y=FEET+way*bow(i+.5),steep=min(9,abs(bow(i)-bow(i+1))),f=way<0?back:front,h=steep+(way<0?(2+6*grain(g*60,b*2))*(1-k)**2:0);
      for(let j=0;j<=h;j++)put(f,CX+i,way<0?y+steep-j:y-j,soul(6-2.4*k-(j>steep?1.7*(j-steep)/(h-steep+1):0)),1-.55*k);put(f,CX+i,y+1+(way<0?steep:0),SOUL[1],.8*(1-k));
    }}
    for(const s of P.burst){if(b>s.life)continue;const k=b/s.life,x=CX+s.x+s.vx*(1-exp(-.12*b))/.12,y=TOP+s.y-s.up*(1-exp(-.08*b))/.08,a=1-smooth(.55,1,k);if(s.star)star(front,x,y,1+2.6*sin(PI*k),a);else{put(front,x,y,soul(6-2.4*k),a);put(front,x,y+1,soul(4.4-2*k),a*.8);}}
    shine(CX,TOP+36,96,.95*exp(-b*.13));shine(CX,FEET,56,.5*(1-smooth(20,55,t)),1.4);
  }

  // ---- the threads that still hold it: from the place on the body to the same place on it, thinner the longer, then parted
  if(b>2)for(const h of P.threads){
    if(t>h.snap+9)continue;
    const s=h.y/TALL,x1=CX+h.x*(1-.25*melt)+spine(s),y1=place(s),x0=CX+h.x,y0=TOP+h.y,gap=y0-y1,cut=max(0,t-h.snap);if(gap<3)continue;
    const m=ceil(gap);for(let i=0;i<=m;i++){
      const v=i/m;if(cut&&abs(v-.5)<cut*.062)continue;const thinned=sin(PI*v),x=mix(x0,x1,v)+h.bow*thinned*(1+cut*.12)*cos(t*.16+h.ph)+sin(v*9+t*.3+h.ph)*cut*.35*thinned,k=(1-cut/9)*(.95-.4*thinned);
      put(front,x,mix(y0,y1,v),soul(5.6-1.6*thinned),k);if(v<.18||v>.82)put(front,x+1,mix(y0,y1,v),SOUL[3],k*.8);
    }
  }

  // ---- the soul itself, row by row down its own length; every row is asked how wide it is there and where its middle lies
  if(b>0&&t<DONE+4){
    const fresh=exp(-b*.3),born=smooth(-1.4,1,b),rows=[];
    const reach=ceil(TALL*(tall+long*1.6)+30);
    for(let e=0;e<=reach*1.3;e++){const s=e/reach*(end+.02);if(s>end)break;rows.push([s,place(s),spine(s)]);}
    let i0=0;const y0=floor(rows[0][1]),y1=ceil(rows.at(-1)[1]);
    for(let y=y0;y<=y1;y++){
      while(i0<rows.length-2&&rows[i0+1][1]<y+.5)i0++;
      const [sa,ya,xa]=rows[i0],[sb,yb,xb]=rows[i0+1]??rows[i0],f=clamp((y+.5-ya)/max(.01,yb-ya)),s=mix(sa,sb,f),mid=CX+mix(xa,xb,f),row=min(TALL-1,floor(s*TALL)),below=smooth(HIP/TALL-.06,1.05,s),drop=clamp((s*TALL-HIP)/(end*TALL-HIP));
      // the ribbons: three of them, that cross and part
      const ribs=[0,1,2].map(i=>{const p=t*.2-s*(6.2+i*.9)+i*2.1;return {x:sin(p)*(5.5*(1-drop)**.6+1.2)*melt*below*1.15,w:(5.4-i*.7)*(1-drop)**.75+.35,z:cos(p)};});
      const slim=1-.12*(tall-1)*4*.6,part=melt*smooth(HIP/TALL-.1,HIP/TALL+.42,s),l=mix(LEFT[row]*slim,-8*(1-drop),part),r=mix(RIGHT[row]*slim,8*(1-drop),part),rest=left(s);
      for(let x=floor(mid-24);x<=mid+24;x++){
        const dx=x+.5-mid,flow=grain(dx*5.2+P.u,s*230+t*7.5),fray=grain(dx*7+31,s*330+t*9);
        if(rest+.2*(fray-.5)<0)continue;
        let v=-1,rim=99,z=0;
        if(part<.98&&dx>=l&&dx<r){rim=min(dx-l,r-dx);const u=floor(dx/slim*(part>0?mix(1,(RIGHT[row]-LEFT[row])/max(4,r-l),part):1));v=s<1?max(0,lit(u,row)):1;if(lit(u-1,row)<0||lit(u+1,row)<0||row===0)rim=min(rim,.5);}
        for(const c of ribs){const d=c.w*(1+.5*(1-part))-abs(dx-c.x);if(part>.12&&d>0&&(v<0||d<rim+9)){if(v<0||c.z>z){rim=v<0||part>.6?d:min(rim,d);z=c.z;v=max(v,2.4);}}}
        if(v<0)continue;
        const veil=smooth(0,.3,rest),face=s<.2&&v<1.5&&dx>-3,edge=rim<1.2,tail=1-.42*drop;
        const c=edge?5.3+.9*fresh+(s<.3?.4:0)-1.7*drop*part:(face?1.3:2+v*.52)+(flow>.72?.5+.4*part:flow<.26?-.4-.3*part:0)+1.7*fresh+.5*z*part-.4*drop;
        put(front,x,y,soul(c),born*mix(.35,1,veil)*(edge?.96*tail:(face?.8:.66)*tail));
        // a second line of light within the edge, to lit it from its rim inwards
        if(!edge&&rim<2.6)put(front,x,y,SOUL[4],born*.4*tail);
      }
    }
    // two sparks where the eyes were
    const ey=place(.105),ex=CX+spine(.105);if(left(.105)>0)for(const i of [3,7]){put(front,ex+i,ey,SOUL[5],born);put(front,ex+i,ey+1,SOUL[4],born*.8);}
    const mid=place(.42),k=born*(1-thinned(t)*.8);shine(CX+spine(.4),mid,62,.8*k);shine(CX+spine(.15),place(.12),34,.7*k);shine(CX+spine(1),place(1),40,.45*k*melt);
  }

  // ---- motes: light that comes off it and is quicker than it
  for(const m of P.motes){
    const e=t-m.at;if(e<0||e>m.life)continue;const T=m.at,s=min(m.s,1+.6*melted(T)),row=min(TALL-1,floor(s*TALL)),wide=s<.62?(m.side<0?LEFT[row]:RIGHT[row]):m.side*6;
    const x=CX+wide+m.side*m.out+sway(T-s*4,s)+m.vx*e+1.8*sin(e*.22+m.ph)*smooth(0,8,e),y=at(T)(s)-m.up*e-.022*e*e,k=e/m.life,a=smooth(0,.12,k)*(1-smooth(.6,1,k));
    if(m.star)star(front,x,y,1.2+2.4*sin(PI*k),a);else{put(front,x,y,soul(6-2.2*k),a);put(front,x,y+1,soul(4.6-2*k),a*.85);if(m.fat){put(front,x+1,y,soul(5-2*k),a);put(front,x+1,y+1,soul(3.4-1.6*k),a*.8);}}
    if(m.star||m.fat)shine(x,y,9,.36*a);
  }
  for(const m of P.ash){
    // the moment the light left this height
    const s=m.s,want=clamp((1-(s-.12)/1.62)/1.2);let T=54;while(T<DONE+3&&thinned(T)<want)T+=.5;const e=t-T-m.late;if(e<0||e>m.life)continue;
    const k=e/m.life,row=min(TALL-1,floor(s*TALL)),wide=s<.62?mix(LEFT[row],RIGHT[row],m.v*.5+.5):m.v*8,x=CX+wide+sway(T-s*4,s)+m.vx*e+2.2*sin(e*.2+m.ph)*smooth(0,9,e),y=at(T)(s)-m.up*e-.03*e*e,a=1-smooth(.5,1,k);
    if(m.star)star(front,x,y,1+2.6*sin(PI*k),a);else{put(front,x,y,soul(6-2.7*k),a);put(front,x,y+1,soul(4.4-2.4*k),a*.85);if(m.fat&&k<.7)put(front,x+1,y,soul(5-2.4*k),a);}
    if(m.fat)shine(x,y,8,.3*a);
  }
  // ---- after it: where it hung the air keeps its light a little
  if(t>66){const k=smooth(66,76,t)*(1-smooth(76,95,t));shine(CX+sway(t,.3),high(76)+26-(t-76)*.6,58,.6*k);}

  for(let j=1;j<H-1;j++)for(let i=1;i<W-1;i++){
    const o=j*W+i,v=glow[o]&&min(1,glow[o])*smooth(0,14,min(i,W-1-i,j,H-1-j));if(v>.012)front.light[o]=round(LAMP[0]*v)|round(LAMP[1]*v)<<8|round(LAMP[2]*v)<<16;
  }
  return {back,front};
}
export function render(n,seed=27){
  const {back,front}=halves(n,seed);
  for(let o=0;o<W*H;o++){const v=front.color[o];if(v)over(back.color,o,(v|0xff000000)>>>0,(v>>>24)/255);}
  return {w:W,h:H,color:back.color,light:front.light};
}
