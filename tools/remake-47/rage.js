// A second drawing of status/rage, twice as fine, from its own code: nothing is scaled up from the old frames.
// Kept from the original: a lub and a dub in thirty-six frames; an anger mark at the temple of someone (who is not drawn),
// steam that jets off both sides of the head, jagged lines round it, burning eyes under angry brows, a body that judders,
// cracks under the feet that glow with the stamp and cool, embers and grit; the reds, the places, the sizes.
// New: one force goes through all of it. Between the beats a flush climbs from the chest into the head and the mark swells;
// it bursts, the steam is let out hot beside it, and the blow runs down the edges of the body into the floor, where the
// cracks are torn open from the feet outwards and throw up what lies on them. The second beat does it again, weaker.
// `halves` gives what is behind the body and what is in front of it apart; `render` puts the one over the other.
import {clamp,dice,grain,keep,mix,smooth} from '../remake-1/relief-forge.js';
import {over,ramp} from '../remake-2/quiet-ink.js';

const W=160,H=160,LOOP=36,CX=80,FEET=140,TALL=76,TOP=64,LUB=1,DUB=9,DOWN=4,{sin,cos,floor,ceil,round,min,max,abs,hypot,sqrt,exp,PI}=Math,TAU=PI*2;
const RED=ramp('#1a0208 #4a0612 #8a0c1c #c81828 #ff3040 #ff7a7a #ffc8c8 #ffffff'),red=v=>RED[clamp(round(v),0,7)];
const HEAT=ramp('#5a0a0a #c8281a #ff7a2a #ffd27a'),heat=v=>HEAT[clamp(round(v),0,3)];
const STEAM=ramp('#6e5863 #a18c98 #cdbdc7 #f2e8ee #ffffff'),steam=v=>STEAM[clamp(round(v),0,4)];
// the light it gives, taken from its own ink; little green in it, so it does not bleach a pale ground
const LAMP=[(RED[4]&255)*.4,(RED[4]>>>8&255)*.34,(RED[4]>>>16&255)*.26];
const wrap=(v,m)=>((v%m)+m)%m;
// the outline of the one who rages: first and last cell of every second row, from the head down
const BODY='lnkojpjpjqjqjphrgsgtgtgsfrfrfreqeqeqfrfrfsgshththtisititjtititisisisishuhviu',L=j=>2*(BODY.charCodeAt(j*2)-97)-24,E=j=>2*(BODY.charCodeAt(j*2+1)-97)-23;
const within=(x,y)=>{const j=y>>1;return y>=0&&j<38&&x>=L(j)&&x<=E(j);};
// how far every cell is from the body; heat climbs, so above it the way counts for less
const NEAR=(()=>{const out=new Float32Array(W*H).fill(99);for(let y=20;y<FEET+4;y++)for(let x=30;x<130;x++){let d=99;for(let j=0;j<38;j++){const a=x-CX,dx=max(L(j)-a,0,a-E(j)),dy=TOP+j*2+.5-y;d=min(d,hypot(dx,dy*(dy>0?.5:1.3)));}out[y*W+x]=d;}return out;})();

const since=(t,at)=>wrap(t-at+3,LOOP)-3;
const blow=s=>s<0?0:s<1?.8+.2*s:exp(-(s-1)*.34);
const spring=s=>s<0?0:s<1?.75+.25*s:exp(-(s-1)*.24)*cos((s-1)*.95);

const plan=keep(seed=>{
  const q=dice(seed,107);
  const jag=(x0,y0,x1,y1,part)=>{let p=[[x0,y0],[x1,y1]],off=hypot(x1-x0,y1-y0)*part;while(hypot(p[1][0]-p[0][0],p[1][1]-p[0][1])>4){const o=[p[0]];for(let i=1;i<p.length;i++){const [ax,ay]=p[i-1],[bx,by]=p[i],l=hypot(bx-ax,by-ay)||1,v=(q()<.5?-1:1)*q.in(.4,1)*off;o.push([(ax+bx)/2-(by-ay)/l*v,(ay+by)/2+(bx-ax)/l*v],p[i]);}p=o;off*=.5;}return p;};
  // the cracks, worked out on the flat floor and then seen aslant: for every cell the nearest one, how far along it is, how wide
  const far=new Float32Array(W*H).fill(99),along=new Float32Array(W*H),wide=new Float32Array(W*H),tips=[];
  const tear=(p,from,to,fat)=>{
    for(let i=1;i<p.length;i++){
      const [ax,ay]=p[i-1],[bx,by]=p[i],dx=bx-ax,dy=by-ay,m=dx*dx+dy*dy||1;
      for(let y=floor(FEET+2+min(ay,by)*.36-4);y<=FEET+2+max(ay,by)*.36+4;y++)for(let x=floor(CX+min(ax,bx)-5);x<=CX+max(ax,bx)+5;x++){
        if(x<3||x>W-4||y<3||y>H-4)continue;const px=x+.5-CX-ax,py=(y+.5-FEET-2)/.36-ay,k=clamp((px*dx+py*dy)/m),d=hypot(px-dx*k,(py-dy*k)*.6),u=mix(from,to,(i-1+k)/(p.length-1)),w=fat*(1-u)**.7,o=y*W+x;
        if(d-w<far[o]-wide[o]){far[o]=d;along[o]=u;wide[o]=w;}
      }
    }
  };
  for(const [foot,ways] of [[-4,[2.75,3.6,1.95,4.4]],[13,[.3,-.42,1.1,-1.35]]])for(const w of ways){
    const a=w+q.in(-.16,.16),l=q.in(22,36)*(abs(cos(a))>.6?1:.72),p=jag(foot,0,foot+cos(a)*l*1.1,sin(a)*l*.95,.15);tear(p,0,1,1.9);tips.push(p);
    for(let k=0;k<2;k++){const i=floor(p.length*(.3+.28*k+q.in(0,.12))),[x,y]=p[i],b=a+(k?-1:1)*q.in(.6,1.1),m=l*q.in(.25,.42);tear(jag(x,y,x+cos(b)*m,y+sin(b)*m,.16),i/p.length+.1,1,1.6);}
  }
  const on=()=>{const p=tips[floor(q()*tips.length)],[x,y]=p[floor(q.in(.05,.6)*p.length)];return {x:CX+x,y:FEET+2+y*.36};};
  return {
    u:q()*256,far,along,wide,
    puffs:[[LUB,1,15],[DUB,.7,10]].flatMap(([at,k,m])=>[-1,1].flatMap(side=>Array.from({length:m},(_,i)=>({at:at+.6+i*.23,side,a:side*(.68+q.in(-.3,.3)),v:q.in(6.6,9.4)*k*(1-.55*(.35*i/m+.65*q())),r:q.in(4.6,8.4)*(.72+.28*k),life:q.in(9,16)*(.75+.25*k),u:q()*256,curl:q.in(-.5,.5)})))),
    rays:[[LUB,8,15],[DUB,6,10]].flatMap(([at,m,l])=>Array.from({length:m},(_,i)=>({at,a:-PI/2+(at===LUB?((i+.5+q.in(-.12,.12))/m-.5)*4.5:(i&1?1:-1)*(1.2+(i>>1)*.5+q.in(-.07,.07))),l:l*q.in(.8,1.15),z:q.in(1.5,2.4)*(i&1?1:-1)}))),
    embers:Array.from({length:14},(_,i)=>({...on(),at:(i%3===2?DUB:LUB)+DOWN+q.in(0,3),up:q.in(1.7,3.4),life:q.in(14,26),sway:q.in(.8,2.2),ph:q()*TAU,big:i%3===0})),
    chips:Array.from({length:12},(_,i)=>{const p=on();return {...p,at:(i%4===3?DUB:LUB)+DOWN+q.in(0,.8),vx:(p.x-CX-4)*.05+q.in(-1,1),vy:q.in(2.6,6)*(i%4===3?.7:1),size:i%3,hot:i&1};}),
  };
});

const deep=new Float32Array(W*H),slope=new Float32Array(W*H),aged=new Float32Array(W*H);
export function halves(n,seed=6){
  const t=wrap(floor(n),LOOP),P=plan(seed),a=since(t,LUB),b=since(t,DUB),now=max(blow(a),.65*blow(b));
  // what builds up from one beat to the next
  const press=smooth(15,LOOP-1,wrap(t-LUB,LOOP))*.95+(a>0&&a<DUB-LUB?.55*smooth(3,8,a):0),ground=max(blow(a-DOWN),.6*blow(b-DOWN)),warm=max(a>=DOWN?exp(-(a-DOWN)*.085):0,b>=DOWN?.8*exp(-(b-DOWN)*.085):0,.16);
  const make=()=>({w:W,h:H,color:new Uint32Array(W*H),light:new Uint32Array(W*H)}),back=make(),front=make(),glow=new Float32Array(W*H);
  const put=(f,x,y,c,k=1)=>{x=floor(x);y=floor(y);if(x>1&&y>1&&x<W-2&&y<H-2&&k>.03)over(f.color,y*W+x,c,min(1,k));};
  const shine=(x,y,r,power,wide=1)=>{
    for(let j=max(1,floor(y-r));j<=min(H-2,ceil(y+r));j++)for(let i=max(1,floor(x-r*wide));i<=min(W-2,ceil(x+r*wide));i++){const q=((i+.5-x)/wide)**2+(j+.5-y)**2;if(q<r*r){const k=1-sqrt(q)/r,o=j*W+i;glow[o]=max(glow[o],k*k*power);}}
  };
  const beside=(x,y)=>within(floor(x)-CX,floor(y)-TOP)&&y<TOP+18?back:front;

  // ---- behind the body: heat that licks up along it, dark, and brighter with each beat
  for(let y=20;y<FEET-3;y++)for(let x=30;x<130;x++){
    const d=NEAR[y*W+x];if(d>14||within(x-CX,y-TOP))continue;
    const g=grain(x*6.5+P.u+9*sin(y*.13+t/LOOP*TAU),y*2.1+t*256/LOOP),v=g-d/(6.5+5*now+4.5*press)*.75-.41+.08*now+.05*press;if(v<0)continue;
    put(back,x,y,v>.27&&now>.3?RED[3]:v>.15?RED[2]:RED[1],v>.05?.85:.5);
  }
  // and the body judders: its outline stands beside it for a moment, now on this side, now on that
  for(const [s,k] of [[a,1],[b,.7]])if(s>=0&&s<4){
    const dx=(s&1?-1:1)*(s<2?3:2),dy=s<1?-1:0;
    for(let y=0;y<=TALL;y++)for(let x=-25;x<=25;x++)if(within(x,y)&&!within(x+dx,y+dy))put(back,CX+x+dx,TOP+y+dy,RED[s<2?4:3],k*(1-s*.2));
  }

  // ---- the floor: torn open from the feet outwards, then it cools and closes, but never wholly
  for(let y=FEET-14;y<H-3;y++)for(let x=20;x<W-20;x++){
    const o=y*W+x,d=P.far[o];if(d>90)continue;const u=P.along[o];
    const open=(s,k)=>s<DOWN?0:k*smooth(-.05,.2,(s-DOWN+1)*.3-u)*exp(-max(0,s-DOWN-u*3)*.1),w=max(open(a,1),open(b,.72)),fat=P.wide[o]*(.3+.7*w);
    if(u>.62+.4*w)continue;const v=fat-d;if(v<-1.1)continue;
    if(v<0)put(back,x,y,P.far[o-W]<d?RED[0]:w>.5?HEAT[1]:RED[1],w>.12?.95:.7);else put(back,x,y,heat(.5+1.9*w*(1-u*.5)+.9*min(1.5,v)*w+.6*(grain(x*9,y*17+P.u)-.5)));
  }

  // ---- jagged lines flash out round the head
  for(const r of P.rays){
    const s=since(t,r.at);if(s<0||s>5)continue;const k=s/6,c=cos(r.a),e=sin(r.a),from=(abs(r.a+.85)<.4?37:29)+13*(1-(1-k)**2),pts=[0,.42,.5,1].map((h,i)=>{const d=from+h*r.l*(1.15-.5*k),z=[0,1,-1,0][i]*r.z;return [CX+2+c*d-e*z,TOP+24+e*d+c*z];});
    const far=1.9*(1-k*.7);
    for(let j=floor(min(...pts.map(p=>p[1]))-3);j<=max(...pts.map(p=>p[1]))+3;j++)for(let i=floor(min(...pts.map(p=>p[0]))-3);i<=max(...pts.map(p=>p[0]))+3;i++){
      let v=-9,u=0;for(let h=1;h<4;h++){const [ax,ay]=pts[h-1],[bx,by]=pts[h],dx=bx-ax,dy=by-ay,q=clamp(((i+.5-ax)*dx+(j+.5-ay)*dy)/(dx*dx+dy*dy)),g=(h-1+q)/3,z=far*(g<.4?.45+1.4*g:1.6*(1-g))-hypot(i+.5-ax-dx*q,j+.5-ay-dy*q);if(z>v){v=z;u=g;}}
      if(v>0)put(back,i,j,red(4+2.4*u+(v>1.1?1:0)-k));else if(v>-1&&k<.7)put(back,i,j,RED[1],.85);
    }
    shine(CX+2+c*(from+5),TOP+24+e*(from+5),10,.5*(1-k));
  }

  // ---- the steam: puffs that burst out hot, are stopped by the air and torn; one skin over all of them, one light on it
  deep.fill(0);const old=1.7*max(0,min(a<0?99:a,b<0?99:b)-1.5);
  for(const p of P.puffs){
    const s=wrap(t-p.at,LOOP);if(s>=p.life)continue;const k=s/p.life,far=p.v*(1-exp(-s*.24))/.24,r=p.r*(.32+.68*(1-exp(-s*.42)));
    const x=CX+(p.side<0?-7:9)+sin(p.a+p.curl*k*k)*far,y=TOP+(p.side<0?9:6)-cos(p.a+p.curl*k*k)*far-.35*s;
    for(let j=floor(y-r-1);j<=y+r+1;j++)for(let i=floor(x-r-1);i<=x+r+1;i++){
      if(i<3||j<3||i>W-4||j>H-4)continue;const dx=(i+.5-x)/r,dy=(j+.5-y)/r,g=grain(i*5+p.u,j*5+s*4),q=1-dx*dx-dy*dy-(1-g)*(.35+.5*k)-.95*smooth(.45,1,k);if(q<=0)continue;
      const z=sqrt(q)*r+1,o=j*W+i;if(z>deep[o]){deep[o]=z;slope[o]=-.62*dx-.72*dy;aged[o]=k+(g-.5)*.12;}
    }
  }
  for(let y=4;y<H-4;y++)for(let x=4;x<W-4;x++){
    const o=y*W+x,z=deep[o];if(!z)continue;const k=aged[o],hot=k<.36?hypot(x-CX-(x<CX+1?-7:9),y-TOP-(x<CX+1?9:6))+11*(grain(x*8,y*8+t*13)-.5)+k*16+old:99,low=!deep[o+1]||!deep[o+W],lit=2.55+1.75*slope[o]+.9*(grain(x*7,y*7+t*9)-.5)-(k<.12?0:low?1.1:!deep[o-1]||!deep[o-W]?.4:0);
    put(beside(x,y),x,y,hot<4?HEAT[2]:hot<9?HEAT[3]:steam(lit+(hot<16?1:0)-.4*max(0,k-.5)),1-.68*smooth(.38,1,k));
  }
  for(const side of [-1,1])shine(CX+1+side*15,TOP-3,19,.6*max(blow(a-2),.65*blow(b-2)));

  // ---- the blow in the body: a flush that climbs to the head, thin on the face, and with the beat a hot edge that runs down
  for(let y=0;y<TALL;y++)for(let x=L(y>>1);x<=E(y>>1);x++){
    const rim=!within(x-2,y)||!within(x+2,y)||!within(x,y-2),head=y<16?.55:1,up=smooth(-9,5,y-mix(40,-4,press))*(1-smooth(22,46,y));
    let k=.1*head+press*up*(rim?.55:.24)*head+now*(1-y/90)*(rim?.42:.17)*head;put(front,CX+x,TOP+y,RED[4],k);
    k=0;for(const [s,p] of [[a,1],[b,.65]])if(s>=0&&s<=DOWN)k=max(k,p*(1-abs(y-(s+.4)/DOWN*TALL)/15));
    if(k>0)put(front,CX+x,TOP+y,rim?heat(1.3+2.2*k):RED[4],(rim?1.1:.36)*k*(y<16?.5:1));
    const low=(y-TALL+26)/26;if(low>0&&(rim||!within(x+1,y)))put(front,CX+x,TOP+y,heat(.9+1.7*ground),low*(.22+.7*ground));
  }

  // ---- what the stamp throws up: grit that falls back, embers that are carried off
  for(const c of P.chips){
    const s=wrap(t-c.at,LOOP),y=c.y-c.vy*s+.46*s*s,x=c.x+c.vx*s;if(s>22||y>c.y+1)continue;const spin=(floor(s/2)+c.size)&1;
    for(let j=0;j<=c.size;j++)for(let i=0;i<=c.size;i++)if(c.size<2||(i-1)*(j-1)===0||spin&&i===j)put(front,x+i,y+j,j===c.size&&c.hot&&s<9?HEAT[2]:j||i?RED[1]:RED[2]);
  }
  for(const e of P.embers){
    const s=wrap(t-e.at,LOOP);if(s>=e.life)continue;const k=s/e.life,x=e.x+e.sway*sin(s*.32+e.ph)*(.4+k*1.6),y=e.y-e.up*(1-exp(-s*.09))/.09*.8-.5*s,v=3.4-3.6*k;if(k>.75&&s&1)continue;
    put(beside(x,y),x,y,heat(v));if(e.big&&k<.7){put(beside(x+1,y),x+1,y,heat(v-.6));put(beside(x,y+1),x,y+1,heat(v-1));}if(k<.4)put(beside(x,y+2),x,y+2,heat(v-1.6),.8);shine(x,y,7,.5*(1-k));
  }

  // ---- the eyes: white-hot under brows that are drawn down to the middle, and they smoulder upwards
  for(const [x,m] of [[26,1],[30,-1]]){
    const X=CX-24+x;for(let j=0;j<3;j++)for(let i=0;i<2;i++)if(j<2||i>0===m<0)put(front,X+i,TOP+6+j,j<1?(i>0===m>0?RED[0]:RED[6]):j<2?RED[7]:RED[5]);
    for(let i=-1;i<3;i++)put(front,X+i,TOP+(m>0?4+(i>0):4+(i<1)),RED[0]);
    shine(X+1,TOP+8,11,.55+.4*now);
  }

  // ---- the mark: four round veins with a cross between them; it swells with the pressure, bursts big, and springs back
  const full=4.7+1.1*press+2.6*max(spring(a),b<0?-1:.62*spring(b),-.25)*(a>=0?1:0),mx=CX+18+(press>.6?(t&1)*.8:0),my=TOP+5-now;
  {
    const m=ceil(full*1.5)+2,N=2*m+1,seen=new Float32Array(N*N),at=(i,j)=>i<0||j<0||i>=N||j>=N?0:seen[j*N+i],ox=floor(mx)-m,oy=floor(my)-m;
    for(let j=0;j<N;j++)for(let i=0;i<N;i++){const x=abs(i-m+.01)/full,y=abs(j-m+.01)/full,d=x>1.22||y>1.22?min(hypot(x-1.22,y-.42),hypot(x-.42,y-1.22)):abs(hypot(x-1.22,y-1.22)-.8);seen[j*N+i]=max(0,.27-d);}
    for(let j=0;j<N;j++)for(let i=0;i<N;i++){
      const v=at(i,j);if(v){const l=at(i+1,j+1)-at(i-1,j-1);put(front,ox+i,oy+j,red(4+(l>.03?1:l<-.03?-1:0)+(v>.15?.6:0)+1.2*now));}
      else if(at(i-1,j)||at(i+1,j)||at(i,j-1)||at(i,j+1))put(front,ox+i,oy+j,now>.75?RED[1]:RED[0]);
    }
  }
  shine(mx,my,24,.4+.6*now+.2*press);

  shine(CX,TOP+20,56,.14+.5*now);shine(CX+4,FEET+2,44,.24*warm+.6*ground,1.35);
  for(let j=1;j<H-1;j++)for(let i=1;i<W-1;i++){
    const o=j*W+i,v=glow[o]&&min(1,glow[o])*smooth(0,12,min(i,W-1-i,j,H-1-j));if(v>.012)front.light[o]=round(LAMP[0]*v)|round(LAMP[1]*v)<<8|round(LAMP[2]*v)<<16;
  }
  return {back,front};
}
export function render(n,seed=6){
  const {back,front}=halves(n,seed);
  for(let o=0;o<W*H;o++){const v=front.color[o];if(v)over(back.color,o,(v|0xff000000)>>>0,(v>>>24)/255);}
  return {w:W,h:H,color:back.color,light:front.light};
}
