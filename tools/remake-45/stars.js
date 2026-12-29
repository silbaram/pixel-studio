// A second drawing of weather/shooting-stars, twice as fine, from its own code: nothing is scaled up from the old frames.
// Kept from the original: seven meteors with their moments, places, ways and lengths, the two great ones that flare and break up,
// white heads with gold and rose behind them, violet trains that twist and fade; the faint band of the Milky Way and its
// twinkling stars; three hundred frames that join. There is no night painted behind them.
// New: three kinds of matter that behave unlike each other. The head is a drop of molten stone, slowed by the air it pushes
// before it, never stopped. What it sheds is sparks: they still have its speed, run on beside it and are left behind the sooner
// the lighter they are. Its glowing gas has no weight: it stays where it was made, swells, is pulled apart by winds that differ
// with the height, and goes from gold to rose to violet as it cools. When a great one bursts, heavy pieces fly on, light ones
// fan out and brake, dust hangs glittering.
import {clamp,dice,grain,keep,mix,smooth} from '../remake-1/relief-forge.js';
import {over,ramp} from '../remake-2/quiet-ink.js';

const W=640,H=360,LOOP=300,{sin,cos,floor,ceil,round,min,max,abs,sqrt,exp,PI}=Math,TAU=PI*2;
const wrap=(v,m)=>((v%m)+m)%m;
const FIRE=ramp('#2a1748 #3a1e5a #5a2c74 #7a3a8a #ad4d82 #e0607a #f08472 #ffa86a #ffc789 #ffe6a8 #fff3d4 #ffffff'),SKY=ramp('#2a2a4a #4c4c7c #8e8ec4 #dcdcff #ffffff');
const fire=v=>FIRE[clamp(round(v),0,11)];

// ---- when each one lights, where, which way, how far it burns, for how long, how big; the great ones burst
const METEORS=[
  {at:15,x:440,y:20,a:2.45,long:286,life:16.5,s:.6},
  {at:57,x:240,y:8,a:2.2,long:308,life:21,s:.8},
  {at:102,x:620,y:60,a:2.62,long:270,life:13.5,s:.5},
  {at:138,x:592,y:6,a:2.48,long:452,life:31.5,s:1.4,burst:1},
  {at:201,x:140,y:24,a:2.05,long:240,life:18,s:.7},
  {at:237,x:360,y:40,a:2.5,long:280,life:15,s:.6},
  {at:276,x:300,y:8,a:2.28,long:368,life:24,s:1,burst:1},
].map((m,i)=>{const T=m.life*1.1,full=m.long/(1-exp(-m.life/T));return {...m,i,T,full,cx:cos(m.a),cy:sin(m.a),bang:m.life*.84,train:46+22*m.s};});
// the air slows it all the way; how far it has come and how fast it is
const way=(m,a)=>m.full*(1-exp(-a/m.T)),pace=(m,a)=>m.full/m.T*exp(-a/m.T);

const plan=keep(seed=>{
  const q=dice(seed*37,3),color=new Uint32Array(W*H),light=new Uint32Array(W*H),u=q()*256;
  // ---- the band of the Milky Way: dust and its dark lane, faint, and the small stars in it
  const band=(x,y)=>{const d=(y-140+.32*(x-320))/74,w=1-d*d;if(w<=0)return 0;const c=grain(x*.55+u,y*.8+x*.18+u),l=grain(x*.9+u+80,y*1.5+x*.3)*.6+.4*grain(x*2.3,y*2.6+u);return clamp(w*w*(.25+1.25*smooth(.3,.8,c))-.9*smooth(.5,.25,abs(d+.12)+.5*(l-.3)));};
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){const k=floor(band(x,y)*7+.35*grain(x*3.1+90,y*3.1))/7;if(k<=0)continue;const o=y*W+x;color[o]=(round(255*.17*k)<<24|SKY[1]&0xffffff)>>>0;light[o]=round(5*k)|round(5*k)<<8|round(13*k)<<16;}
  for(let i=0;i<5200;i++){const x=floor(q()*W),y=floor(q()*H),r=q(),v=q();if(r<band(x+.5,y+.5)*.42)over(color,y*W+x,SKY[v<.75?1:2],.35+.6*v);}
  const stars=Array.from({length:240},()=>({x:floor(q()*W),y:floor(q()*(H-6)),r:q(),go:1+floor(q()*4),p:q()*TAU}));
  // ---- what each meteor sheds: sparks with their own weight, and when it bursts, its pieces and its puff
  const shed=METEORS.map(m=>{
    const N=round(46+90*m.s),sparks=Array.from({length:N},(_,k)=>({e:m.life*(m.burst?.9:1)*(k+q())/N,go:q.in(.3,.92),side:(q()+q()-1)*(.9+1.3*m.s),slow:q.in(1.6,5.4),life:q.in(5,11)+8*q()**3*m.s,hot:q.in(8.4,11),fat:q()<.2*m.s?1:0}));
    if(!m.burst)return {sparks,pieces:[],dust:[],puff:[]};
    const pieces=[.62,.5,.36,.3,.24,.2,.17].slice(0,m.s>1.2?7:5).map((w,k)=>({w,turn:(k%2?1:-1)*q.in(.05,.13)*(1+k*.42),go:q.in(.72,1)*(1-.05*k),slow:5+17*w,life:round(13+34*w+q.in(0,5)),p:q()*99}));
    const dust=Array.from({length:round(40*m.s)},()=>{const a=q()*TAU,v=q.in(.6,4.6)*sqrt(m.s);return {vx:cos(a)*v,vy:sin(a)*v,go:q.in(.05,.6),slow:q.in(3,9),life:q.in(12,44),late:q.in(0,3),p:q()*TAU,spin:q.in(.35,.9),hot:q.in(7.5,10.5)};});
    const puff=Array.from({length:64},()=>{const a=q()*TAU,r=sqrt(q())*(9+10*m.s);return {x:cos(a)*r,y:sin(a)*r*.85,go:q.in(6,22)*m.s,k:q.in(.25,.6),r:q.in(1.6,3.6)*sqrt(m.s)};});
    return {sparks,pieces,dust,puff};
  });
  return {color,light,stars,shed,u};
});

const gas=new Float32Array(W*H),heat=new Float32Array(W*H);

export function render(n,seed=4){
  const f={w:W,h:H,color:new Uint32Array(W*H),light:new Uint32Array(W*H)},t=wrap(floor(n),LOOP),P=plan(seed),turn=TAU*t/LOOP;
  f.color.set(P.color);f.light.set(P.light);
  const add=(o,r,g,b)=>{const l=f.light[o];f.light[o]=min(60,(l&255)+round(r))|min(48,(l>>8&255)+round(g))<<8|min(34,(l>>16)+round(b))<<16;};
  const put=(x,y,c,a)=>{x=floor(x);y=floor(y);if(x>=0&&y>=0&&x<W&&y<H&&a>.02)over(f.color,y*W+x,c,min(1,a));};
  const shine=(x,y,r,k)=>{for(let j=max(0,ceil(y-r));j<=min(H-1,y+r);j++)for(let i=max(0,ceil(x-r));i<=min(W-1,x+r);i++){const d=1-sqrt((i-x)**2+(j-y)**2)/r;if(d>0){const v=floor(k*d*d*12+.5)/12;if(v>0)add(j*W+i,54*v,30*v,4*v);}}};
  // ---- the stars
  for(const s of P.stars){
    const o=s.y*W+s.x,tw=.5+.5*sin(s.go*turn+s.p);
    if(s.r<.6){over(f.color,o,SKY[2],.3+.5*tw);continue;}
    over(f.color,o,s.r<.8?SKY[3]:SKY[4],.8+.2*tw);if(s.r<.9||s.x<5||s.y<5||s.x>W-6||s.y>H-6)continue;
    const arm=s.r>.965?1+round(2.6*tw):1;for(let k=1;k<=arm;k++)for(const d of [k,-k,k*W,-k*W]){over(f.color,o+d,SKY[k===1?3:2],(1-k/(arm+1))*(.4+.45*tw));add(o+d,5,5,14);}
    if(s.r>.965)for(const d of [W+1,W-1,1-W,-1-W]){over(f.color,o+d,SKY[2],.35*tw);add(o+d,5,5,14);}
  }
  // ---- glowing gas is gathered in one tray: how much of it, and how hot
  let x0=W,x1=0,y0=H,y1=0;
  const puffOf=(x,y,r,k,T)=>{
    if(k<.01)return;const i0=max(0,ceil(x-r)),i1=min(W-1,floor(x+r)),j0=max(0,ceil(y-r)),j1=min(H-1,floor(y+r));if(i0>i1||j0>j1)return;x0=min(x0,i0);x1=max(x1,i1);y0=min(y0,j0);y1=max(y1,j1);
    for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){const d=1-((i-x)**2+(j-y)**2)/(r*r);if(d>0){const v=k*d*d,o=j*W+i;gas[o]+=v;heat[o]+=v*T;}}
  };
  // winds up there: they take hold slowly, differ from place to place and most of all with the height
  const blown=(x,y,g)=>{const w=g*g/(g+16);return [x+w*(.62*(grain(x*.8+P.u,y*.9)-.5)+.9*(grain(P.u+30,y*.75)-.45)),y+w*.5*(grain(x*.8,y*.9+P.u+99)-.5)];};
  const seen=[];
  for(const m of METEORS)for(const age of [wrap(t-m.at,LOOP)]){
    if(age>m.life+m.train+30)continue;const S=P.shed[m.i],to=min(age,m.life+4);
    seen.push([m,age,S]);
    // the train: every place it has passed keeps its gas
    const end=way(m,to);
    for(let d=0;d<end;d+=1.6){
      const e=-m.T*Math.log(1-d/m.full),g=age-e,left=1-g/m.train;if(left<=0)continue;
      const u=e/m.life,load=smooth(0,.16,u)*smooth(1.2,.8,u)*(m.burst?.7+.6*smooth(.4,.84,u):1),bead=mix(1,2.1*smooth(.3,.72,grain(d*1.1+m.i*70,30+m.i*19)),smooth(4,30,g)*.85);
      const [x,y]=blown(m.x+m.cx*d,m.y+m.cy*d,g),r=(.9+.26*g**.72)*(.8+.45*m.s);puffOf(x,y,r+.4,load*bead*left**1.2*(.5+.55*m.s)*2.1/(r+.4),4.1+6.6*exp(-g/3.4)-2.9*(1-left));
    }
    const b=age-m.bang;if(!m.burst||b<0)continue;
    const c=way(m,m.bang),bx=m.x+m.cx*c,by=m.y+m.cy*c,V=pace(m,m.bang),left=1-b/62;
    if(left>0)for(const p of S.puff){const k=1-exp(-(b+.6)/3.2),run=V*4.5*(1-exp(-b/5));const [x,y]=blown(bx+p.x*k+m.cx*run,by+p.y*k+m.cy*run,b);puffOf(x,y,p.r*(1+.28*sqrt(b)),p.k*left**1.6*.62,3.4+7.4*exp(-b/p.go*2)-2.2*(1-left));}
  }
  for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){
    const o=y*W+x,g=gas[o];if(!g)continue;const T=heat[o]/g,raw=grain(x*2.6+t*.4,y*2.6)*.62+.38*grain(x*6.1,y*6.1-t*.7),cool=smooth(8,3.4,T),a=floor(clamp(1.3*g/(.45+g)-cool*(.8*raw-.1))*mix(.95,.85,cool)*16+.5)/16;gas[o]=heat[o]=0;if(a<=0)continue;
    over(f.color,o,fire(T),a);const k=a*smooth(2,9,T);if(k>.05)add(o,34*k,14*k,3*k);
  }
  // ---- sparks, pieces and heads: things that have weight
  for(const [m,age,S] of seen){
    for(const s of S.sparks){
      const g=age-s.e;if(g<0||g>s.life)continue;
      const d=way(m,s.e),V=pace(m,s.e),at=z=>{const k=s.slow*(1-exp(-z/s.slow)),l=d+V*s.go*k;return [m.x+m.cx*l-m.cy*s.side*k,m.y+m.cy*l+m.cx*s.side*k+.012*z*z];};
      const [ax,ay]=at(max(0,g-.8)),[x,y]=at(g),z=ceil(max(abs(x-ax),abs(y-ay)))+1,old=g/s.life;
      for(let k=0;k<=z;k++){const w=k/z,c=fire(s.hot-6.6*old-1.6*(1-w)),X=ax+(x-ax)*w,Y=ay+(y-ay)*w;put(X,Y,c,(1-old**3)*(.35+.65*w));if(s.fat&&old<.6)put(X,Y+1,c,.7*w);}
    }
    // the head: molten, blunt before, drawn out behind; it burns down, it does not halt
    const b=age-m.bang,lit=m.burst?smooth(0,4,age)*(b<0?.72+.28*smooth(-9,0,b):exp(-b/2)):smooth(0,3.5,age)*smooth(m.life*1.28,m.life*.7,age);
    if(lit>.04){
      const d=way(m,age),hx=m.x+m.cx*d,hy=m.y+m.cy*d,r=(1.1+1.75*m.s)*(.55+.45*lit),L=r*(3+pace(m,age)*.26),R=ceil(L+2);
      for(let j=-R;j<=R;j++)for(let i=-R;i<=R;i++){
        const al=(i+.5)*m.cx+(j+.5)*m.cy,ac=abs((j+.5)*m.cx-(i+.5)*m.cy),back=-al/L,wide=al>0?r*sqrt(max(0,1-(al/(r*1.05))**2)):r*max(0,1-back)**.8*(1+.35*(grain(al*5+age*37,m.i*40+(i*m.cy>j*m.cx?9:60))-.5)*min(1,back*4));
        if(ac>wide||back>1)continue;put(hx+i,hy+j,fire(3.4+7.9*lit-(al<0?4.6*back:0)-2.6*(ac/(wide+.01))**2),lit*2.2*(al<0?1-back*.7:1));
      }
      shine(hx,hy,14+17*m.s,.95*lit);shine(hx-m.cx*L,hy-m.cy*L,10+10*m.s,.35*lit);
      // air pressed together before it
      if(m.s>.9&&b<0)for(let k=-9;k<=9;k++){const a=m.a+k*.13,q=r+2.6+.02*k*k;put(hx+cos(a)*q,hy+sin(a)*q,FIRE[9],.5*lit*(1-abs(k)/10));}
    }
    if(!m.burst||b<0)continue;
    const c=way(m,m.bang),bx=m.x+m.cx*c,by=m.y+m.cy*c,V=pace(m,m.bang);
    // the burst: a ragged clot of white fire that is gone in a few frames
    if(b<7){const k=exp(-b/2.4),r=(5+7*m.s)*(.55+.45*smooth(0,2.5,b)),gx=bx+m.cx*V*.5*min(b,4),gy=by+m.cy*V*.5*min(b,4);for(let j=-20;j<=20;j++)for(let i=-20;i<=20;i++){const e=sqrt(i*i+j*j)/r+.95*(grain(i*4+b*9+90,j*4+m.i*50)-.5);if(e<1)put(gx+i,gy+j,fire(5.5+6.6*k*(1.25-e)),k*1.7*(1.3-e));}}
    if(b<22)shine(bx+m.cx*V*.5*min(b,6),by+m.cy*V*.5*min(b,6),44+34*m.s,.95*exp(-b/6.5));
    for(const p of S.pieces){
      if(b>p.life+6)continue;const A=m.a+p.turn,cx=cos(A),cy=sin(A),at=z=>{const k=V*p.go*p.slow*(1-exp(-z/p.slow));return [bx+cx*k,by+cy*k+.02*z*z];},hot=smooth(p.life+6,p.life*.45,b),r=(.9+2.7*p.w)*sqrt(m.s)*(.4+.6*hot),z=min(b,3+p.slow*.45);
      // the piece, and its own short train drawn out behind it along the way it has come
      const [x,y]=at(b),[bx1,by1]=at(b-z),back=sqrt((x-bx1)**2+(y-by1)**2)+.01,ux=(x-bx1)/back,uy=(y-by1)/back,R=ceil(max(r,back))+1;
      for(let j=-R;j<=R;j++)for(let i=-R;i<=R;i++){
        const al=(i+.5)*ux+(j+.5)*uy,ac=abs((j+.5)*ux-(i+.5)*uy),v=al>0?0:-al/back,w=al>0?sqrt(max(0,r*r-al*al)):r*(1-v)**.7;if(v>=1||al>r||ac>max(.55,w))continue;
        put(x+i,y+j,fire(5+6.6*hot*(.8+.2*sin(b*1.7+p.p))-5.4*v-1.3*(ac/r)**2),min(1,hot*2)*(1-v)**.8);
      }
      shine(x,y,7+15*p.w,.7*hot);
    }
    for(const s of S.dust){
      const g=b-s.late;if(g<0||g>s.life)continue;const k=s.slow*(1-exp(-g/s.slow)),old=g/s.life,x=bx+(s.vx+m.cx*V*s.go)*k+.05*g,y=by+(s.vy+m.cy*V*s.go)*k+.006*g*g,tw=g<4?1:.35+.65*max(0,sin(g*s.spin+s.p))**2,a=(1-old**2)*tw,h=s.hot-5*old+1.4*tw;
      put(x,y,fire(h),a*1.2);if(tw>.8&&old<.75&&s.p<1.4&&g>3){const c=fire(h-3);put(x+1,y,c,a*.6);put(x-1,y,c,a*.6);put(x,y+1,c,a*.6);put(x,y-1,c,a*.6);}
    }
  }
  return f;
}
