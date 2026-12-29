// A toadstool that pushes up, gathers glowing dust under its gills, cowers, and bursts: not into balls of smoke
// but into down. Loose tufts with air between them roll up and open, large and small spores part from them, and
// all of it slackens, streams and settles past the cap to the floor. Drawn for twice the density of cells.
// 96 frames of a thirtieth of a second. Where a thing is depends on the frame alone, so any frame can be asked for.
import {clamp,dice,glow,grain,keep,mix,smooth} from '../remake-1/relief-forge.js';
import {dot,line,over,ramp} from '../remake-2/quiet-ink.js';
import {soften} from '../remake-3/vapor-ink.js';

const W=424,H=264,OX=212,OY=236,T=96,TAU=Math.PI*2,{sin,cos,floor,ceil,max,min,abs,PI,sqrt,exp,hypot,round}=Math;
const K=ramp('#06141c #0c2a34 #11484e #17706a #22a08a #4cd0a8 #a8f4d0 #f0fff6');
const CAP=ramp('#1a0c1e #2a1029 #3a1438 #4e1a43 #62204e #782a58 #8e3462 #a5436c #bc5276 #d26e86 #e88a96 #f6b3b4'),STEM=ramp('#2a2230 #423848 #5a4e5e #7a6e7b #9a8e98 #b9adb4 #d8ccd0 #f6eeee');
const GROW=9.6,PUFF=24,SINK=64.5,GILL=[34,160,138],MINT=[76,208,168],PALE=[168,244,208];
const back=(x,s)=>x<=0?0:x>=1?1:1+(s+1)*(x-1)**3+s*(x-1)**2;

const setup=keep(seed=>{
  const R=dice(seed,71),tufts=[],spores=[],dust=[],pull=[],crumbs=[],stars=[],spots=[],k=R()*256;
  // Tufts: shoved up and out from under the cap, each its own way; a few low ones roll along the floor.
  for(let i=0;i<30;i++){const low=i>=25,side=i%2?1:-1,turn=low?0:((i*7%25+R.in(-.4,.4))/24-.5)*2.3,a=-PI/2+turn,v=low?0:mix(2.2,10.4,R()**.8)*(1-.34*abs(turn));tufts.push({low,x:low?side*R.in(12,24):R.in(-22,22),y:low?-9:-42+R.in(-6,6),vx:low?side*R.in(2,4.6):cos(a)*v*1.3,vy:low?-R.in(.1,.7):sin(a)*v-.5,at:PUFF+R.in(0,2.2),size:low?R.in(11,17):R.in(13,25),rise:R.in(.55,1.3),sink:R.in(.22,.85),wear:low?R.in(38,46):R.in(52,68),end:low?R.in(56,66):R.in(80,93),u:R()*256,v:R()*256,sway:R()*TAU});}
  // Spores: a few large and downy, more of middling size, a crowd of grains. Heavier ones fly farther and fall sooner.
  for(let i=0;i<520;i++){const kind=i<11?2:i<74?1:0,low=!kind&&i%7===0,a=-PI/2+(R()+R()-1)*(kind?1.75:1.62),v=(kind===2?R.in(4.4,9):kind?R.in(3.4,10.5):R.in(1.2,9.4));spores.push({kind,x:R.in(-24,24),y:-40+R.in(-3,3),vx:cos(a)*v*1.25+(low?R.in(-3,3):0),vy:low?-R.in(.3,2):sin(a)*v,at:PUFF+R.in(0,kind?1.6:5),slow:kind===2?R.in(.085,.11):R.in(.09,.15),fall:kind===2?R.in(.5,.95):kind?R.in(.4,.85):R.in(.22,.72),sway:R()*TAU,wide:R.in(2,7),rate:R.in(.07,.15),end:kind?R.in(72,94):R.in(52,94),tone:R()<.2?7:R()<.6?6:5,r:kind===2?R.in(1.8,3.5):0,spin:R.in(-.08,.08)});}
  for(let i=0;i<40;i++){const a=PI*R.in(1.03,1.97),far=R.in(44,84);pull.push({a,far,at:R.in(GROW,PUFF-7),life:R.in(6,9.5),turn:R.in(-.7,.7),c:R()<.5?6:5});}
  for(let i=0;i<20;i++){const late=i>=12;crumbs.push({x:R.in(-9,9),vx:R.in(-3,3),vy:-R.in(1.6,4.6)*(late?.6:1),at:late?SINK+R.in(2,11):R.in(0,2.5),c:R()<.5?2:4,fat:R()<.4});}
  for(let i=0;i<9;i++)stars.push({x:R.in(-66,66),y:-R.in(34,116),at:R.in(PUFF+3,82),life:R.in(6,10),l:R.in(2,4)});
  for(const [x,y,r] of [[-.52,.42,.15],[-.12,.7,.19],[.42,.5,.16],[.05,.24,.12],[-.8,.12,.1],[.72,.16,.1],[-.3,.12,.07],[.24,.86,.08],[.5,.13,.06]])spots.push([x+R.in(-.04,.04),y+R.in(-.04,.04),r*R.in(.88,1.12),R()*256]);
  return {k,tufts,spores,dust,pull,crumbs,stars,spots,lean:R.in(-1.6,1.6)};
});

const charge=n=>smooth(GROW,PUFF-3,n);
// How wide and how tall it stands: it fills and trembles, cowers for three frames, is flung open, and rings out.
const stance=n=>{
  if(n<PUFF){const k=charge(n),j=sin(n*2.33)*.035*k,c=smooth(PUFF-4,PUFF-.6,n);return [1+.2*k+j+.1*c,1+.16*k-j-.42*c];}
  const e=n-PUFF,s=exp(-e*.17)*cos(e*.8);return [1+.2*s,1-.3*s+.34*exp(-((e-3)**2)/3)];
};
function toadstool(f,S,n,shine){
  const g=back(clamp(n/GROW),1.7)*(1-clamp((n-SINK)/13.5)**2.4),under=clamp((n-SINK)/13.5)**2.4*40;
  if(g<.06)return null;
  const [sx,sy]=stance(n),tall=34*g*(1+.3*(sy-1)),cw=35*sx*g,ch=27*sy*g,lip=8*g*(2-sy*.9),top=OY+under-tall,lean=S.lean*g+(n<PUFF?0:1.4*sin((n-PUFF)*.8)*exp(-(n-PUFF)*.12)),px=(x,y,c)=>{if(y<OY)dot(f,x,y,c);};
  // Under the cap: gills, each a fold that runs in to the stem; the far ones lie lower. They hold the light.
  const cx=OX+lean,cy=top;
  for(let y=floor(cy-lip);y<=cy+lip;y++)for(let x=floor(cx-cw);x<=cx+cw;x++){
    const u=(x+.5-cx)/(cw*.97),v=(y+.5-cy)/lip,d=u*u+v*v;
    if(d>=1)continue;
    const a=Math.atan2(v,u),r=sqrt(d),fold=mix(.42,abs((a/TAU*34+.3*grain(a*30,r*20)+100)%1-.5)*2,smooth(.24,.62,r)),deep=clamp(1.15-r)*.5+(v<-.1?.18:0),lit=fold*.62+.2-deep+.12*(r>.86);
    const s=lit+shine*(.62*fold+.26-.3*(1-r));
    px(x,y,shine>.06&&s>.5?K[s>1.12?7:s>.88?6:s>.66?5:4]:shine>.3&&fold<.5?K[r<.34?1:r<.5?2:3]:lit>.62?STEM[5]:lit>.42?STEM[4]:lit>.22?STEM[3]:lit>.08?CAP[3]:CAP[1]);
  }
  // Stem: round, with long fibres, thicker at its foot, shaded by the cap.
  for(let y=floor(top);y<min(OY,OY+under+1);y++){
    const q=clamp((y-top)/tall),half=(5.2+3.6*q**2.2+.8*(1-q)**3)*g,mid=OX+lean*(1-q)**2;
    for(let x=ceil(mid-half-.5);x+.5<mid+half;x++){
      const u=(x+.5-mid)/half,v=.86-.52*(u+.25)**2-.3*max(0,u)-.42*exp(-q*tall/7)+(grain(u*22+S.k,y*.55)-.5)*.3;
      px(x,y,shine>.1&&q<.3&&abs(u)<.9&&v+.3*shine>.62?K[v>.62?6:5]:STEM[clamp(floor(v*8),0,7)]);
    }
  }
  // Its skirt: a torn frill with folds.
  const ry=top+tall*.34;
  for(let x=-10;x<=10;x++){const u=x/10,w=10.4*g;if(abs(x)>w)continue;const fold=grain(x*13+S.k,9),drop=(3.4+2.2*fold)*g*sqrt(1-.55*u*u);for(let j=0;j<drop;j++)px(OX+lean*.5+x,ry+j+1.6*u*u,STEM[j<1?7:clamp(floor(6.4-j*.7-(x%3===0?2:0)-u*1.3),1,7)]);}
  // The cap: a dome whose near lip arches over the gills. Light comes from the upper left; warts stand up from it.
  for(let y=floor(cy-ch-2);y<=cy+1;y++)for(let x=floor(cx-cw-1);x<=cx+cw+1;x++){
    const u=(x+.5-cx)/cw,rim=cy-lip*sqrt(max(0,1-u*u))*.93,h=(cy-(y+.5))/ch,wave=.012*sin(u*19+S.k),d=u*u*(1-.12*h)+max(0,h)**2.15;
    if(d>=1+wave||y+.5>rim+1.6)continue;
    const nz=sqrt(max(0,1-min(1,d))),low=(rim-y)/3.2;
    let v=.42-.44*u+.36*h*(1-.35*max(0,u))+.2*nz-.16*(1-nz)**3+(grain(u*52+S.k,h*46)-.5)*.13;
    // Faint furrows down to the lip, a dark fold over it, then the lip itself, thick and lit.
    v+=(grain(u*(150-60*h)+S.k,h*12)-.5)*.16*smooth(.55,.05,h);
    if(low<1.1)v=u<.45?.66-.35*abs(u+.25):.3;else if(low<1.9)v-=.17;
    let c=CAP[clamp(floor(v*11.4),1,11)];
    if(d>.965&&u>.1)c=CAP[1];else if(d>.95&&u<-.05&&h>.2)c=CAP[11];
    for(const [X,Y,r,q] of S.spots){
      const s=sqrt(max(.12,1-X*X-Y*Y*.8)),ex=(u-X)*cw/(35*g)/(r*(.55+.45*s)),ey=(h-Y)*ch/(35*g)/(r*(.5+.4*s)),e=ex*ex+ey*ey+(grain(ex*24+q,ey*24)-.5)*.5;
      if(e<1)c=STEM[clamp(floor(7.3-1.9*(ex*.8-ey*.7+.5)-(X>.4?1:0)),3,7)];else if(e<1.75&&ex*.7-ey>0.1)c=CAP[clamp(floor(v*11.4)-3,1,8)];
    }
    if(shine>.2&&low<2&&low>.4&&abs(u)<.9)c=low<1.1?K[shine>.7?6:5]:c;
    px(x,y,c);
  }
  return {cx,cy,cw,ch,lip,g};
}

export function render(n,seed){
  n=floor(n);
  const out={w:W,h:H,color:new Uint32Array(W*H),light:new Uint32Array(W*H)};
  if(n<=0||n>=T-1)return out;
  const S=setup(seed),t=n-PUFF,load=charge(n),shine=t<0?load*(.8+.2*sin(n*(.67+load))):max(0,1-t/20);
  // Where a thing thrown out at `at` is after a while: thrust dies in the air, then the air carries it, then it sinks.
  const drift=(x,y,s)=>[1.6*sin(y*.045+s*.05+S.k)+.8*sin(x*.06-s*.07),.7*sin(x*.05+s*.04+S.k)];
  // 1. Down: tufts of thread and gap gathered in one sheet, then laid in thin steps. Never a ball, never a wall.
  if(t>0){
    const fluff=new Float32Array(W*H),light=new Float32Array(W*H);
    for(const p of S.tufts){
      const s=n-p.at,worn=smooth(p.wear,p.end,n);
      if(s<=0||worn>=1)continue;
      const go=(1-exp(-s*.105))/.105,late=max(0,s-16),x=OX+p.x+p.vx*go+3*sin(p.sway+s*.06)*min(1,s/14),y=min(OY-3,OY+p.y+p.vy*go-p.rise*min(s,24)+p.sink*late*(1+late*.012)),b=p.size*(.34+.86*(1-exp(-s/9)))+.1*late,ry=b*(p.low?.5:.86+.012*late);
      for(let j=max(0,floor(y-ry));j<=min(OY-1,y+ry);j++)for(let i=max(0,floor(x-b));i<=min(W-1,x+b);i++){
        const X=(i+.5-x)/b,Y=(j+.5-y)/ry,near=1-X*X-Y*Y;
        if(near<=0)continue;
        const c=i-x,d=j-y,bend=grain(c*.9+p.u,d*.9+p.v+s*.25)-.5,g=grain(c*1.5+p.u+bend*52,d*1.35+p.v+bend*36),thread=1-abs(grain(c*3.1+p.v+bend*60,d*2.7+p.u)*2-1),powder=grain(i*13.7+p.u,j*11.3+s*3);
        // Soft heads of down with real holes between them, a few hairs, and the powder they are made of.
        const q=clamp((near-.4*(1-g))*1.7)*(1.12*smooth(.33,.96,g)+.26*thread**4)*(.62+.62*powder)-worn*(1.05-.3*g)-.22*(1-smooth(0,.45,near));
        if(q<=0)continue;
        const at=j*W+i;light[at]=max(light[at],q*(.62-.42*Y-.24*X+.3*exp(-s/7)));fluff[at]=max(fluff[at],q)+.24*min(fluff[at],q);
      }
    }
    const pale=.86+.14*exp(-t/12);
    for(let i=0;i<fluff.length;i++){const v=fluff[i];if(v<=.12)continue;const l=light[i]/min(1,v)*pale+.18*v;over(out.color,i,K[l>1.02?6:l>.68?5:l>.44?4:3],v>.86?.6:v>.64?.44:v>.42?.29:v>.24?.17:.08);}
  }
  // 2. Dust gathers to the gills from behind the cap while it fills.
  if(t<0)for(const p of S.pull){
    const s=(n-p.at)/p.life;
    if(s<=0||s>=1)continue;
    const at=s=>{const a=p.a+p.turn*s*s,r=p.far*(1-s**1.8);return [OX+cos(a)*r*1.05,OY-37+sin(a)*r*.8];},[x,y]=at(s),[X,Y]=at(max(0,s-.04-.07*s));
    line(out,X,Y,x,y,k=>[K[k<.5?p.c-2:p.c],1]);if(s>.5)glow(out,x,y,7,MINT,.3);
  }
  // 3. The toadstool stands before the down that is behind it.
  const M=toadstool(out,S,n,shine);
  // 4. The spores, over it: grains by the hundred, some on short threads of air, and a few large ones with down on them.
  if(t>0)for(const p of S.spores){
    const s=n-p.at;
    if(s<=0||n>=p.end)continue;
    const place=s=>{const go=(1-exp(-s*p.slow))/p.slow,calm=1-exp(-s/16);let x=p.x+p.vx*go,y=p.y+p.vy*go+p.fall*max(0,s-7)*calm*(1+.006*s);const [dx,dy]=drift(x,y,s);x+=(dx*4+p.wide*sin(p.sway+s*p.rate))*calm;y+=dy*4*calm;return [OX+x,OY+y];};
    let roofed=false,[x,y]=place(s);
    const left=(p.end-n)/12,down=y>OY-2;
    if(M&&down===false&&abs(x-M.cx)<M.cw*.9&&s>14&&p.kind<2){const u=(x-M.cx)/M.cw,roof=M.cy-M.ch*sqrt(max(0,1-u*u))**.93;if(y>roof&&y<M.cy&&p.fall>.35)y=roof,roofed=true;}
    if(down)y=OY-1-(p.sway*7%1>.7?1:0);
    const c=left<.35?p.tone-3:left<.8?p.tone-2:s>26&&p.tone>5&&!p.kind?p.tone-1:p.tone;
    if(p.kind===2){
      // A large spore: a small round body, lit above, in a ring of fine hairs.
      const r=p.r*min(1,s/3+.4)*(left<1?max(.35,left):1),yy=min(y,OY-r-1),spin=p.sway+s*p.spin;
      for(let i=0;i<9;i++){const a=spin+i/9*TAU,l=r+2+2.2*(i%3===0);for(let q=r;q<l;q++)dot(out,x+cos(a)*q,yy+sin(a)*q,K[4],q<r+1.4?.6:.34);}
      for(let j=-ceil(r);j<=r;j++)for(let i=-ceil(r);i<=r;i++){const d=(i*i+j*j)/(r*r+.3);if(d<1){const v=.55-(i*.5+j*.75)/r*.55+(1-d)*.2;dot(out,x+i,yy+j,K[v>1?7:v>.68?6:v>.36?5:v>.1?4:3]);}}
      if(left>.5)glow(out,x,yy,12,MINT,.22);continue;
    }
    if(s<9&&!down){const [X,Y]=place(max(0,s-1.1));line(out,X,Y,x,y,k=>[K[max(3,(k<.5?p.tone-2:p.tone))],1]);if(p.kind)dot(out,x+1,y,K[6]);continue;}
    dot(out,x,y,K[c]);
    if(p.kind){dot(out,x+1,y,K[max(3,c-1)]);dot(out,x,y+1,K[max(3,c-1)]);if(!down){dot(out,x-1,y,K[4],.5);dot(out,x,y-1,K[5],.6);dot(out,x+1,y+1,K[3],.7);}if(left>.6&&s%9<5)glow(out,x,y,8,MINT,.26);}
    else if(!down&&!roofed&&p.wide>4.6&&s>12){const [X,Y]=place(s-2.2);if(hypot(X-x,Y-y)<9)line(out,X,Y,x,y-1,()=>[K[max(3,c-2)],1]);}
  }
  // 5. Crumbs of earth as it comes and as it goes; the twinkle of a few that catch the light.
  for(const p of S.crumbs){const s=n-p.at,y=OY-1+p.vy*s+.3*s*s;if(s<=0||s>20||y>OY-1&&s>14)continue;const x=OX+p.x+p.vx*min(s,9);dot(out,x,min(OY-1,y),STEM[p.c]);if(p.fat)dot(out,x+1,min(OY-1,y),STEM[p.c-1]);}
  for(const p of S.stars){const s=(n-p.at)/p.life;if(s<=0||s>=1)continue;const l=p.l*sin(PI*s),x=OX+p.x,y=OY+p.y+s*3;for(let i=-floor(l);i<=l;i++){dot(out,x+i,y,K[abs(i)<1?7:6]);dot(out,x,y+i,K[abs(i)<1?7:6]);}glow(out,x,y,11,PALE,.4*sin(PI*s));}
  // 6. Light: what gathers under the cap, the burst, and a soft glow that rides in the down.
  if(M&&shine>.05){glow(out,M.cx,M.cy+3,M.cw*1.35+12,MINT,.42*shine);if(t<8)glow(out,OX,OY-3,60,GILL,.3*load*(t<0?1:1-t/8),.35);}
  if(t>=0&&t<4)glow(out,OX,OY-42,58,PALE,.6*(1-t/4)**1.4);
  if(t>=0&&t<27)glow(out,OX,OY-54-t,128,MINT,.36*(1-t/27)**2);
  if(t>2)glow(out,OX,OY-78,96,GILL,.24*smooth(2,10,t)*(1-smooth(40,64,t)));
  soften(out,24);
  return out;
}
