// A lens of black oil that boils without heat. The skin of it is tight: it climbs into every bubble, thins as the
// bubble swells, slides off the crown and tears; the rim runs back in a ring of small horns, strands hang and let go,
// and flat rings go out over the oil. Green light lives in thin places only. Vapour goes up in threads and curls over.
// Drawn for twice the density of cells. A loop of 120 frames of a thirtieth of a second.
import {clamp,dice,glow,grain,keep,mix,smooth} from '../remake-1/relief-forge.js';
import {dot,line,over,ramp} from '../remake-2/quiet-ink.js';
import {soften} from '../remake-3/vapor-ink.js';

const W=352,H=200,OX=176,OY=172,N=120,HALF=84,BACK=11,TAU=Math.PI*2,{sin,cos,floor,ceil,max,min,abs,PI,sqrt,hypot,exp}=Math;
const C=ramp('#06070a #0c100c #141a10 #1e2814 #2e3c18 #445a1a #5a7a1c #80a622 #a6d42a #cdee50 #ecff86 #fbffd8'),SHEEN=ramp('#170f2a #2a1648 #43226c #5a2e8e #3a5490 #1e7a86 #3aa8a6 #6adccc');
const AIR=ramp('#26331a #3c5220 #587a2a #7fa63a #a4cc58 #c6e48a');

const setup=keep(seed=>{
  const R=dice(seed,111),beads=[],wisps=[],small=[];
  // Eight bubbles in a loop. They take turns over the pool, so no two swell in one place.
  const seat=[-.62,.3,-.18,.64,-.42,.08,.46,-.04];
  for(let i=0;i<8;i++){
    const swell=floor(R.in(34,50)),r=R.in(10,16.5);
    beads.push({x:(seat[i]+R.in(-.06,.06))*HALF,d:R.in(-.5,.75),r,at:floor(i*15+R.in(-4,4)),swell,tall:R.in(1.1,1.4),lean:R.in(-.12,.12),u:R()*256,v:R()*256,
      drops:Array.from({length:9},(_,k)=>({a:R.in(-1.15,1.15)+(k%2?.25:-.25),v:R.in(3.2,6.6),r:R.in(.8,2.1),w:R()*TAU})),tear:R.in(-.5,.5)});
  }
  for(let i=0;i<17;i++)wisps.push(i<8?{x:beads[i].x,at:beads[i].at+beads[i].swell+2,life:floor(R.in(64,84)),amp:R.in(5,8),rise:R.in(.68,1),long:R.in(42,58),w:R()*TAU,turn:R()<.5?-1:1,u:R()*256,big:1}
    :{x:R.in(-.8,.8)*HALF,at:floor((i-8)*13.3+R.in(-4,4)),life:floor(R.in(72,100)),amp:R.in(3.5,7),rise:R.in(.55,.85),long:R.in(30,48),w:R()*TAU,turn:R()<.5?-1:1,u:R()*256,big:.75});
  for(let i=0;i<34;i++)small.push({x:R.in(-.9,.9)*HALF,d:R.in(-.8,.8),r:R.in(1.1,2.9),at:R()*N,life:R.in(26,60)});
  return {beads,wisps,small,u:R()*256,v:R()*256,w:R()*TAU};
});
const since=(at,n)=>((n-at)%N+N)%N;
// The oil stands up from the floor in a tight lens. `top` is its far edge, `lip` its near one, both seen from a little above.
function shape(S,x,n){
  const t=n/N*TAU,u=x/(HALF+1.6*sin(t+S.w)),k=1-u*u;if(k<=0)return null;
  const e=sqrt(k),worn=(grain(S.u+x*.9,S.v)-.5)*4*e;
  const heave=e*(1.2*sin(x*.07+t*2+S.w)+.8*sin(x*.13-t*3));
  const near=OY-5+BACK*.5*e**.8+worn;
  return {e,mid:OY-5-6.5*e+heave*.5,far:OY-5-6.5*e-BACK*e**.9+heave*.6+worn*.35,near,foot:near+7*min(1,e*1.5)**.8};
}
const seatOf=(S,b,n)=>{const s=shape(S,b.x,n);return s.mid+b.d*(b.d>0?s.near-s.mid-3:s.mid-s.far-2);};
// How a bubble stands: `up` is its height, `r` its half width at the foot, `thin` how worn its film is.
function grown(b,age){const s=age/b.swell,g=smooth(0,1,s)**.8,q=1+.035*sin(age*.55)*s;return {s,r:b.r*(.25+.75*g)*q,up:b.r*g*mix(.75,b.tall,smooth(.45,1,s))/q,thin:smooth(.4,1,s)};}

function pool(out,S,n){
  const t=n/N*TAU,rings=[],swell=[];
  for(const b of S.beads){
    const age=since(b.at,n),y=seatOf(S,b,n);
    if(age<b.swell){const g=grown(b,age);swell.push({x:b.x,y:y,r:g.r,up:g.up});}
    else if(age<b.swell+30)for(let k=0;k<3;k++){const s=(age-b.swell-k*5)/22;if(s>0&&s<1)rings.push({x:b.x,y,r:b.r*.8+s**.75*(34-k*5),k:(1-s)**1.2*(1-k*.25)});}
  }
  for(let x=-HALF-2;x<=HALF+2;x++){
    const s=shape(S,x+.5,n);if(!s)continue;
    const X=OX+x;
    for(let y=floor(s.far);y<=s.foot;y++){
      const at=y*W+X,Y=y+.5,depth=clamp((Y-s.far)/max(1,s.near-s.far)),wall=Y>s.near;
      let hump=0,lean=0,wave=0,tilt=0;
      for(const b of swell){const dx=(x+.5-b.x)/b.r,dy=(Y-b.y)/(b.r*.36),d=hypot(dx,dy);if(d<2.3&&d>.7){const h=exp(-(d-1)*2.6);hump=max(hump,h);lean+=h*(dx*.55+dy*.75)/d;}}
      for(const r of rings){const far=hypot(x+.5-r.x,(Y-r.y)/.36),d=far-r.r;if(abs(d)<4.5){wave+=r.k*cos(d/4.5*PI)*(1+cos(d/4.5*PI))*.5;tilt=-((x+.5-r.x)*.6+(Y-r.y)/.36*.8)/(far||1);}}
      const drift=S.u+5*cos(t),slide=S.v+5*sin(t);
      // Black below; the skin shows only what it mirrors, in long flat bands bent by whatever swells under it.
      const flow=grain(drift+(x+lean*12)*.8+wave*3,slide+(Y+lean*5)*3.1),fine=grain(slide+x*2.2,drift+Y*6);
      let c=C[wall?(Y>s.foot-1.4?0:1):flow>.62?2:1];
      if(!wall){
        const band=flow+.05*(fine-.5)+wave*.07+hump*.04,edge=min((Y-s.far)/3,(s.near-Y)/3,1);
        if(edge>.3&&band>.54&&band<.67){const q=(band-.54)/.13;c=SHEEN[clamp(floor(q*7+(fine-.5)*.8),0,7)];}
        // Veins: thin seams where the oil has parted and the green looks out.
        const vein=abs(grain(slide*1.7+x*1.2+lean*14,drift+Y*4+lean*8)-.5),lit=.5+.5*sin(t*2+x*.05+S.w);
        if(edge>.6&&flow<.53){if(vein<.012+.012*lit)c=C[vein<.007+.006*lit?8:6];else if(vein<.05)c=C[4];else if(vein<.085)c=C[3];}
        if(hump>.3&&lean<-.12)c=C[hump>.66?9:7];else if(hump>.4&&lean>.2)c=C[0];
        // A ring is a low swell: lit on the slope that faces the light, black in the trough behind it.
        const slope=wave*(.62+.38*tilt);if(slope>.52)c=C[10];else if(slope>.32)c=C[8];else if(slope>.18)c=C[6];else if(slope>.1)c=C[4];else if(wave<-.1)c=C[0];
        // The far edge catches a thin line; the near lip is fat and round, with light caught under its shoulder.
        if(Y-s.far<1.05)c=C[flow>.5?7:5];
        if(s.near-Y<1.15)c=C[flow>.47+.1*sin(x*.09+t)?9:7];else if(s.near-Y<2.2)c=C[5];
      }else if(Y-s.near<1.1)c=C[3];else if(abs(Y-s.foot+1.7)<.6&&fine>.42)c=C[6];
      over(out.color,at,c,1);
    }
    if(s.e>.05&&s.e<.55){const y=ceil(s.foot);for(let k=0;k<2;k++)if(grain(x*5,k*40+S.u)>.35+k*.12)over(out.color,(y+k)*W+X,C[k?6:7],k?.35:.6);}
  }
  // Lips at both ends, where the lens is thinnest and the green comes through.
  for(const side of [-1,1])for(let k=0;k<9;k++){const s=shape(S,side*(HALF-3-k*1.4),n);if(s)dot(out,OX+side*(HALF-3-k*1.4),s.near-.6,C[k<4?10:9],1);}
  // Seed bubbles, a few cells wide. They come up, sit and go out.
  for(const q of S.small){
    const age=since(q.at,n),k=age/q.life;if(k>=1)continue;
    const s=shape(S,q.x,n),y=s.mid+q.d*(q.d>0?s.near-s.mid-3:s.mid-s.far-3),r=q.r*smooth(0,.4,k),R=ceil(r);
    if(r<.7)continue;
    for(let a=-R;a<=R;a++)for(let b=-R;b<=1;b++){const d=hypot(a,b*1.15);if(d<=r)dot(out,OX+q.x+a,y+b,C[d>r-1?(b>=0?6:8):4],1);}
    if(r>1.6)dot(out,OX+q.x-r*.4,y-r*.5,C[11],1);
  }
}
// A dome of film. It is dark and thick at first; as it thins, the green comes through from the foot and colours slide down it.
function dome(out,S,b,age,n){
  const g=grown(b,age),cx=OX+b.x,cy=seatOf(S,b,n),r=g.r,up=g.up,flat=r*.36,skirt=r*.42,t=n/N*TAU;if(up<1.2)return;
  for(let y=floor(cy-up)-1;y<=cy+flat+1;y++)for(let x=floor(cx-r-skirt)-1;x<=cx+r+skirt+1;x++){
    const Y=y+.5-cy,h=clamp(-Y/up),low=Y>0,X=x+.5-cx-b.lean*r*h*h;
    // The film leaves the oil in a curve, not at a corner: that is the pull of its skin.
    const half=low?r*sqrt(max(0,1-(Y/flat)**2)):r*(1-h**2.15)**.5+skirt*max(0,1-h/.24)**2.2;
    if(half<=0||abs(X)>half)continue;
    const u=X/half,edge=min(half-abs(X),(low?flat-Y:up+Y)*1.05),nx=u,ny=low?.2:-h,body=sqrt(max(0,1-u*u*.92-h*h*.6));
    const run=grain(b.u+X*2.2+6*u*h,b.v+Y*3.4-age*1.1),oil=grain(b.v+X*1.3+4*sin(h*4+age*.05),b.u+Y*4.6-age*1.5);
    // Light stands in the lower half behind the film and dies toward the crown.
    const lit=g.thin*(1.05-h*.75)*(.55+.45*body)+(run-.5)*.55;
    let c=lit>.88?8:lit>.66?7:lit>.45?6:lit>.27?5:lit>.12?4:lit>-.02?3:2,col=C[c],a=mix(1,.8,g.thin*body);
    if(oil>.56&&oil<.68&&h>.14&&edge>1.3){const q=(oil-.56)/.12;col=SHEEN[clamp(floor(1+q*6+g.thin*1.4),0,7)];a=.95;}
    if(edge<1.05){col=C[low?9:nx*-.6-ny*.7>.15?9:g.thin>.4?7:5];a=1;}else if(edge<2.1&&!low){col=C[g.thin>.55?5:3];a=1;}
    // The skirt is a thick fold of oil, bright on its shoulder.
    if(!low&&h<.13&&abs(X)>r*.95){col=C[Y>-1.4?8:5];a=1;}
    over(out.color,y*W+x,col,a);
  }
  // A window mirrored high on the left, its ghost low on the right.
  const q=clamp(r/14,.35,1.2);
  for(let k=0;k<1;k+=.06){const a=PI*(1.06+.3*k);dot(out,cx+cos(a)*r*.68,cy+sin(a)*up*.74,C[k>.2&&k<.85?11:9],1);if(r>8&&k>.25&&k<.75)dot(out,cx+cos(a)*r*.58,cy+sin(a)*up*.66,C[10],1);}
  if(r>7){dot(out,cx-r*.24,cy-up*.82,C[11],1);dot(out,cx-r*.17,cy-up*.83,C[9],1);for(let k=0;k<1;k+=.1){const a=PI*(.09+.14*k)*-1;dot(out,cx+cos(a)*r*.74,cy+sin(a)*up*.74,C[k>.2&&k<.8?9:8],.9);}}
  // Just before it goes the crown is so thin that it shows as nothing but colour, with one bright scratch where it will tear.
  if(g.s>.86){const k=(g.s-.86)/.14;for(let i=-4;i<=4;i++)if(abs(i)<=k*5)dot(out,cx+b.tear*r*.4+i*.9,cy-up*.93+abs(i)*.35+(i&1),C[11],1);}
  if(g.thin>.25)glow(out,cx,cy-up*.2,r*1.25,[166,212,42],.17*g.thin,.7);
}
// The film tears at the crown and runs back to its foot. What it cannot carry along stands up as horns and strands.
function burst(out,S,b,age,n){
  const cx=OX+b.x,cy=seatOf(S,b,n),r=b.r,up=b.r*b.tall,k=age/9;
  if(k<1){
    const open=smooth(0,1,k)**.7,high=up*(1-open)+2;
    for(const back of [true,false])for(let i=0;i<=92;i++){
      const a=i/92*PI*(back?1:-1),x=cx+cos(a)*r*(1+.22*open)*sqrt(max(.1,1-(high/up)**2*.55)),foot=cy+(back?-1:1)*abs(sin(a))*r*.33;
      const horn=max(0,sin(a*7+b.u)*.6+sin(a*4+b.v)*.55),tip=high*(back?1:.72)*(.62+.38*grain(b.u+i*1.6,b.v))+horn*5.5*(1-k*.75);
      for(let h=0;h<tip;h++){const s=h/tip,X=x+(cos(a)*3.2*k-cos(a)*r*.2*(1-open))*s,hole=grain(b.u+i*2.6,b.v+h*7+age*3);if(s>.3&&s<.94&&hole<.3+.3*k)continue;dot(out,X,foot-h,C[tip-h<1.2?(horn>.45?11:9):hole<.38+.3*k&&s>.3?8:back?4:s<.2?7:5],back?.85:1);}
    }
    glow(out,cx,cy-up*.35*(1-k),r*1.5,[205,238,80],.34*(1-k)**1.3,.8);
  }
  // A small stem of oil jumps in the middle where the hole closes, sheds a bead and sinks.
  const j=(age-4)/15;if(j>0&&j<1){const h=13*sin(PI*j)**.8;for(let y=0;y<h;y++){const w=.7+3.4*(1-y/h)**3;for(let x=-ceil(w);x<=w;x++)if(abs(x)<=w)dot(out,cx+x,cy-y,C[x<-w*.3||w<1?9:x>w*.4?2:5],1);}if(j>.3)bead(out,cx,cy-h-3-7*sin(PI*clamp((j-.3)/.7)),1.9);}
  // Drops, on threads that stretch behind them until they part.
  for(const d of b.drops){
    const at=a=>[cx+sin(d.a)*(r*.55+d.v*.62*a),cy-up*.42-cos(d.a)*d.v*.74*a+.235*a*a],[x,y]=at(age),floorY=shape(S,x-OX,n)?.mid??OY;
    if(y>floorY){const s=(y-floorY)/9;if(s<1&&age<30)for(let q=-3;q<=3;q++)dot(out,x+q*(1+s),floorY+abs(q)*.3,C[8],.8*(1-s));continue;}
    if(age<11){const [ex,ey]=at(max(0,age-3.4));line(out,ex,ey,x,y,k=>[C[k<.4?6:8],k>.75?1:0]);}
    bead(out,x,y,d.r*(1-.1*smooth(10,26,age)));
  }
}
function bead(out,x,y,r){const R=ceil(r);for(let a=-R;a<=R;a++)for(let b=-R;b<=R;b++){const d=hypot(a,b);if(d<=r+.2)dot(out,x+a,y+b,C[a+b<-r*.5?10:a+b>r*.7?4:7],1);}}
// A thread of vapour: every bit of it goes up at its own time, the top rolls over into a curl, then it frays and is gone.
function vapour(out,S,n,when){
  const field=new Float32Array(W*H),young=new Float32Array(W*H);
  for(const q of S.wisps){
    const age=since(q.at,n);if(age>q.life||q.big===1!==when)continue;
    const s=age/q.life,seat=shape(S,q.x,n),fade=smooth(0,.12,s)*(1-smooth(.55,1,s)),head=q.rise*age+6,tail=max(0,head-q.long*(.35+.65*smooth(0,.5,s)));
    for(let strand=0;strand<3;strand++){
      for(let k=0;k<=1;k+=.011){
        // Up to three parts of its length it stands and sways; the rest winds in on itself.
        const h=mix(tail,head,min(1,k/.72)),sway=q.amp*(.2+h/62)*sin(h*.075-age*.05+q.w)+(h*.05)*(grain(q.u+h*2.2-age*1.2,strand*30)-.5)*7*s+strand*(.8+h*.07)*sin(h*.1+strand*2.4+q.u)*(s+.2);
        let x=OX+q.x+sway,y=seat.mid-h;
        if(k>.72){const c=(k-.72)/.28,a=c*PI*(.55+1.25*s*q.big),R=(2.6+6*s)*q.big*(1-.25*strand);x+=q.turn*(R-R*(1-c*.6)*cos(a));y-=R*(1-c*.35)*sin(a)*.85;}
        const wear=grain(q.u+k*70+strand*50,h*1.6+age*.9),r=(.8+1.35*s+.45*sin(k*PI))*(strand?.75:1),v=fade*sin(PI*clamp(k*.95+.02))**.75*(strand?.6:1)*.86*smooth(.14+.5*s*s,.3+.5*s*s,wear);
        if(v<.05)continue;
        const g=clamp(1.1-h/66);
        for(let Y=floor(y-r);Y<=y+r;Y++)for(let X=floor(x-r);X<=x+r;X++){if(X<0||Y<0||X>=W||Y>=H)continue;const d=hypot(X+.5-x,Y+.5-y)/r;if(d<1){const m=v*(1-d*d*.7),at=Y*W+X;if(m>field[at]){field[at]=m;young[at]=g;}}}
      }
    }
  }
  for(let i=0;i<field.length;i++){const v=field[i];if(v<.12)continue;const c=clamp(floor(v*3.1+young[i]*2.6),0,5);over(out.color,i,AIR[c],clamp(.15+v*.56));}
}

export function render(n,seed){
  n=((floor(n)%N)+N)%N;
  const S=setup(seed),out={w:W,h:H,color:new Uint32Array(W*H),light:new Uint32Array(W*H)},t=n/N*TAU;
  vapour(out,S,n,false);
  pool(out,S,n);
  for(const b of [...S.beads].sort((a,b)=>a.d-b.d)){const age=since(b.at,n);if(age<b.swell)dome(out,S,b,age,n);else if(age<b.swell+32)burst(out,S,b,age-b.swell,n);}
  vapour(out,S,n,true);
  // Little light, and in few places: the lips, the thin films, a low breath over the oil.
  const beat=.85+.15*sin(t*2);
  glow(out,OX,OY-8,96,[90,122,28],.27,.42);
  for(const side of [-1,1])glow(out,OX+side*(HALF-4),OY-5,24,[166,212,42],.4*beat,.6);
  soften(out,20);
  return out;
}
