// A slender funnel of wind: a long column that snakes on a narrow foot, thin veils and silver lines that wind
// round it and let the far side show through, a few rolled rings of cloud that ride round on top, leaves that
// are carried up, a little dust on the floor. Once a round it flickers inside the rings.
// Drawn for twice the density of cells. 60 frames of a thirtieth of a second go round without a seam: all that
// turns makes whole turns in a round, and all that is born dies within one.
import {block,chain,turn,Relief,clamp,dice,glow,grain,hex,keep,mix,smooth} from '../remake-1/relief-forge.js';
import {dot,leaf,line,over,ramp} from './quiet-ink.js';

const W=392,H=336,OX=196,OY=304,T=60,TILT=.28,TAU=Math.PI*2,{sin,cos,floor,ceil,max,min,abs,PI,sqrt,round}=Math;
const silver=ramp('#141221 #231f33 #36314a #4d4762 #68617d #8a839e #b3adc4 #d0cbdf #f1eff8');
const dusty=ramp('#1f1b23 #322b35 #4b424a #685d62 #8a7e7f #afa49f #d3cac0'),earth=ramp('#2a2018 #4e3e2e #76624a #a08a6a #cbb894 #e6d9b8');
const amber=ramp('#4a200c #a8541c #e8962e #ffd27a'),green=ramp('#123818 #2f7a2a #6cb83a #c8f070'),white=hex('#ffffff');
const M={ring:1,eye:2,dust:3};
// The little stones take longer than the leaves to lift. At the outside
// of the vortex the lift falls away, and they coast out and drop back.
const slate=ramp('#171420 #2c2531 #433a44 #625460 #88767c #af9987 #d5c2ab');
const rocks=keep(seed=>{
  const rnd=dice(seed,35);
  return Array.from({length:5},(_,i)=>{
    const size=[8.8,4.8,5.5,7.1,3.6][i];
    return {shape:block(rnd,size,{long:rnd.in(1.04,1.25),thick:rnd.in(.75,1.1)}),
      size,phase:(i+rnd.in(-.14,.14))/5,angle:(i*.382+rnd.in(-.06,.06))*TAU,
      turns:rnd.in(1.1,1.45),outer:rnd.in(44,63),radius:rnd.in(20,34),
      high:145-8.2*size+rnd.in(-12,8),phi:rnd()*TAU,spin:rnd.in(1,1.75)*TAU*(i%2?1:-1),
      axis:[rnd.in(-1,1),rnd.in(.4,1),rnd.in(-1,1)]};
  });
});
function carryStones(S,t,mid,K,f,near){
  for(const p of S){
    const k=(t+p.phase)%1;
    const appear=smooth(0,.095,k)*(1-smooth(.9,1,k));
    if(appear<.1)continue;
    const rise=clamp((k-.12)/.88),u=rise<.62?smooth(0,.62,rise):1-((rise-.62)/.38)**2;
    const h=p.high*u, angle=p.angle+TAU*p.turns*(k-.45*max(k-.76,0)**2/.24);
    const d=sin(angle);
    if((d>0)!==!!near)continue;
    const r=mix(p.outer,p.radius,smooth(.03,.49,k))+19*smooth(.76,1,k);
    const pos=[mid(h/FH)+r*cos(angle),h/K+p.size*.7,r*d];
    f.chunk(p.shape,pos,chain(turn(0,1,0,angle),turn(...p.axis,p.phi+p.spin*k)),
       {top:4,side:4,tone:.065*d,size:appear,ground:false});
  }
}

const mats=[null,
  {ramp:silver,lamp:ramp('#4d4762 #7f7899 #b9b3d0 #e6e3f4 #ffffff'),base:.25,key:.58,shade:.8,rim:.16},
  {ramp:silver.slice(0,4),base:.05,key:.3,shade:.4,rim:0,take:.5},
  {ramp:earth.slice(0,5),lamp:earth,base:.36,key:.36,shade:.25,rim:0,take:0},
  {ramp:slate,base:.31,key:.62,shade:.5,rim:.13,take:.3}];

const FH=224;
const setup=keep(seed=>{
  const R=dice(seed,11),rings=[],veils=[],lines=[],flying=[],dust=[],scuffs=[],grit=[];
  for(let i=0;i<13;i++){
    const far=((i*5)%13+R.in(.1,.9))/13,r=mix(38,111,far**.8);
    rings.push({r,turns:far>.55&&R()<.6?1:2,head:R()*TAU,span:R.in(1.7,3.2),size:R.in(3.3,5.6)+(far>.3&&far<.8?1.2:0),y:R.in(-6,6)-(1-r/111)*11,lean:R.in(0,.05),at:R()*TAU,u:R()*256,v:R()*256,tone:R.in(-.06,.06)});
  }
  for(let i=0;i<9;i++)veils.push({u:(i+R.in(.15,.85))/9*.86+.05,turns:R()<.5?2:3,head:R()*TAU,span:R.in(1.8,3.1),out:R.in(1.08,1.24),thick:R.in(3.5,6.5),rise:R.in(4,13),v:R()*256});
  for(let i=0;i<50;i++)lines.push({u:(i+R.in(.1,.9))/50*.95,turns:2+floor(R()*3),head:R()*TAU,span:R.in(.7,2.1),out:R.in(1,1.1),level:R(),rise:R.in(0,5)});
  for(let i=0;i<21;i++){
    const kind=i%7===3?'twig':i%7===6?'stone':'leaf';
    flying.push({kind,p:(i+R.in(0,.8))/21,a:R()*TAU,turns:R.in(2,3.1),slide:R.in(.13,.26),far:R.in(54,88),out:R.in(4,14),long:R.in(12,17.5),wide:R.in(3.3,4.8),way:R()*TAU,spin:R.in(-7,7),roll:R()*TAU,flips:R.in(5,11),tones:R()<.55?amber:green});
  }
  for(let i=0;i<26;i++)dust.push({p:R(),a:R()*TAU,turns:R.in(1.1,2),r:R.in(28,54),up:R.in(5,28),size:R.in(5,9.5),u:R()*256,v:R()*256,tone:R.in(-.1,.1)});
  for(let i=0;i<7;i++)scuffs.push({r:R.in(24,58),head:R()*TAU,span:R.in(.5,1.15),wide:R()<.4?2:1});
  for(let i=0;i<14;i++)grit.push({p:R(),times:R()<.5?3:4,a:R()*TAU,out:R.in(18,46),up:R.in(14,34),tone:R()<.5?3:4});
  // The spark in the rings: a crooked way, bent anew at every scale.
  const D=dice(seed,12),bend=(a,b,much)=>{if(much<1.2)return [a];const m=[(a[0]+b[0])/2+D.in(-.5,.5)*much,(a[1]+b[1])/2+D.in(-1,1)*much*.8];return [...bend(a,m,much*.55),...bend(m,b,much*.55)];};
  const spark=[...bend([-30,8],[27,-5],9),[27,-5]];
  return {rings,veils,lines,flying,dust,scuffs,grit,spark,k:R()*256};
});
// How strongly the rings are lit from inside.
const flicker={36:.35,37:1,38:.55,41:.6,42:.25};

export function render(n,seed,stones=true){
  n=((floor(n)%T)+T)%T;
  const S=setup(seed),t=n/T,ph=TAU*t,out={w:W,h:H,color:new Uint32Array(W*H),light:new Uint32Array(W*H)},flash=flicker[n]??0;
  // The middle of the column at height u from 0 to 1, and how wide it is there.
  const mid=u=>17*sin(ph-2.6*u)*(.2+.8*u)+6*sin(2*ph+1.3-4.5*u)*u,wide=u=>6+37*u**1.5+31*smooth(.76,1,u)**2;
  const top=mid(1),foot=mid(0);
  const relief=[new Relief(W,H,OX,OY,TILT),new Relief(W,H,OX,OY,TILT)],K=relief[0].c;
  // 1. Rings of cloud: rolled bands, thick in the middle and drawn out to a tail; the far halves first.
  for(const [near,f] of relief.entries()){
    for(const p of S.rings)f.roll(round(p.span*p.r/5)+4,s=>{
      const a=p.head+p.turns*ph-p.span*s,on=near?sin(a)>-.08:sin(a)<.08;
      return [top+p.r*cos(a),FH/K+4+p.y+p.r*p.lean*sin(a+p.at-p.turns*ph)+2*s,p.r*sin(a),on?p.size*sin(PI*clamp((1-s)**.62*.97+.02))**.8+.5:0];
    },{made:M.ring,u:p.u,v:p.v,length:p.span*p.r*.8,flat:.66,scale:.8,across:3.4,rough:.2,bump:1.7,deep:.8,torn:s=>.75*smooth(.6,1,s),tone:s=>p.tone-.1*s-(near?0:.13)});
    if(stones)carryStones(rocks(seed),t,mid,K,f,near);
    for(const p of S.dust){
      const k=(t+p.p)%1,a=p.a+p.turns*TAU*k;
      if(sin(a)>0!==!!near)continue;
      const r=8+k*p.r,size=p.size*(.55+.7*k),[x,y,z]=f.view(foot+r*cos(a),size*.4+k*p.up,r*sin(a));
      f.lump(x,y,z,size*1.6,size*.85,-cos(a)*.2,{made:M.dust,u:p.u+k*20,v:p.v,scale:1.7,across:1.7,rough:.55,puff:.5,bump:1.6,torn:.16+max(.8*(1-smooth(0,.12,k)),1.18*smooth(.25,1,k)),fray:1.3,tone:p.tone-(near?0:.14),floor:floor(OY+r*sin(a)*TILT+2)});
    }
  }
  const [back,front]=relief,lamps=flash?[0,1].map(i=>{const [x,y,z]=back.view(top-20+42*i,FH/K+6,i?18:-20);return {x,y,z:z+8,reach:62,power:1.1*flash};}):[];
  // The hollow in the middle of the rings: dark, with the turns of its wall just seen.
  for(let y=-17;y<=17;y++)for(let x=-72;x<=72;x++){
    const d=x*x/5184+y*y/300;
    if(d>=1)continue;
    const a=Math.atan2(y*4,x),g=grain((a/TAU+1+2*t)*256,sqrt(d)*190+S.k),px=floor(OX+top+x),py=OY-FH-3+y,i=py*W+px,z=-90;
    if(d>.8&&g<.5||z<back.z[i])continue;
    back.put(i,z,0,0,1,M.eye,(sqrt(d)-.55)*.5+(g>.72?.26:0));
  }
  const ahead=new Uint32Array(W*H);
  back.paint(out.color,mats,lamps);front.paint(ahead,mats,lamps);
  // Dust and the hollow are thin enough to see through.
  for(const [f,buf] of [[back,out.color],[front,ahead]])for(let i=0;i<buf.length;i++)if(buf[i]&&f.made[i]!==M.ring&&f.made[i]!==4)buf[i]=(buf[i]&0xffffff|(f.made[i]===M.dust?0x8c000000:0xc0000000))>>>0;
  // 2. What is carried up, once behind the column and once before it.
  const carried=near=>{
    for(const p of S.flying){
      if(stones && p.kind==='stone')continue;
      const k=(t+p.p)%1,q=clamp((k-p.slide)/(1-p.slide)),u=mix(.03,.97,q**.85),a=p.a+p.turns*TAU*k,d=sin(a);
      if(d>0!==near)continue;
      const fling=smooth(.78,1,q),r=mix(min(138,wide(u)*(1.12+fling*1.1)+p.out),p.far,1-smooth(0,p.slide,k)),size=smooth(0,.07,k)*(1-smooth(.9,1,k));
      const x=OX+mid(u)+r*cos(a),y=OY-max(4,u*FH-r*TILT*d+fling*16),way=p.way+p.spin*k*2;
      if(size<.3)continue;
      if(p.kind==='leaf')leaf(out,x,y,p.long*size,p.wide*(.6+.4*size),way,p.roll+p.flips*k*2,near?p.tones:[p.tones[0],p.tones[0],p.tones[1],p.tones[2]]);
      else if(p.kind==='twig'){const c=cos(way)*5*size,s=sin(way)*5*size;line(out,x-c,y-s,x+c,y+s,j=>[amber[near?j>.7?2:1:0],j<.6?2:1]);line(out,x,y,x+s*.6-c*.2,y-c*.6-s*.2,()=>[amber[near?1:0],1]);}
      else for(let j=-2;j<=2;j++)for(let i=-2;i<=2;i++)if(i*i+j*j<6)dot(out,x+i,y+j,silver[(i+j<-1?7:i+j<2?5:2)-(near?0:2)]);

    }
  };
  // 3. Thin lines of wind, bright where they lead and worn away behind.
  const winds=near=>{
    for(const p of S.lines){
      const r=wide(p.u)*p.out+1,head=p.head+p.turns*ph,step=.6/max(4,r);
      for(let s=p.span;s>=0;s-=step){
        const a=head-s,d=sin(a);
        if(d>0!==near)continue;
        const k=s/p.span,u=p.u-p.rise/FH*k,x=OX+mid(u)+r*cos(a),y=OY-u*FH+r*TILT*d,lit=cos(a)<.25;
        if(k>.55&&grain(s*r*1.5,p.u*9000)<(k-.55)*2)continue;
        const c=(p.level<.2?3:k<.14&&p.level>.55?8:k<.45?lit?7:6:lit?6:4)-(near?0:2);
        dot(out,x,y,p.u<.16&&c<8?dusty[clamp(c-1,1,6)]:silver[c],k>.75?.6:1);
        if(p.level>.72&&k<.5)dot(out,x,y+1,silver[max(2,c-2)],.85);
      }
      const d=sin(head);
      if(near&&p.level>.64&&d>0){const x=OX+mid(p.u)+r*cos(head),y=OY-p.u*FH+r*TILT*d;dot(out,x,y,white);dot(out,x+(cos(head)>0?1:-1),y,white);glow(out,x,y,9,[179,173,196],.3);}
    }
  };
  // 4. Broad veils that hang a little off the column: a clear upper edge, the rest thin enough to see through.
  const veils=near=>{
    for(const p of S.veils)for(let x=-130;x<=130;x++){
      const r=wide(p.u)*p.out+3,c=(x+.5)/r;
      if(abs(c)>=1)continue;
      const d=(near?1:-1)*sqrt(1-c*c),a=Math.atan2(d,c),s=((p.head+p.turns*ph-a)%TAU+TAU)%TAU/p.span;
      if(s>1)continue;
      const u=p.u-p.rise/FH*s,h=p.thick*sin(PI*clamp((1-s)**.6*.97+.02))*(.8+.4*grain(s*200,p.v)),px=OX+mid(u)+x,y=OY-u*FH+r*TILT*d,lit=c<.2;
      for(let j=0;j<h;j++){
        const g=grain(s*130+p.v,j*46+p.v),e=j/h;
        if(j&&g<.22+.4*s)continue;
        dot(out,px,y+j,silver[(j<1?lit?7:6:e<.5?5:4)-(near?0:2)],j<1?.95:e<.55?.62:.4);
      }
    }
  };
  carried(false);winds(false);veils(false);
  // 5. The column: two windings of haze over each other, dense in their bands and open between them.
  for(let y=OY-FH+4;y<=OY+2;y++){
    const guess=clamp((OY-y)/FH),reach=wide(min(1,guess+.09))+8,m=mid(guess);
    for(let x=max(0,floor(OX+m-reach));x<=min(W-1,ceil(OX+m+reach));x++){
      let u=guess,c=0,Z=0;
      for(let i=0;i<4;i++){const r=wide(clamp(u));c=(x+.5-OX-mid(clamp(u)))/r;Z=r*sqrt(max(0,1-c*c));u=(OY-y-.5+Z*TILT)/FH;}
      if(u<0||u>.985||abs(c)>=1)continue;
      const a=Math.atan2(sqrt(1-c*c),c)/TAU,q=(a-2*t)*256,fine=grain((a-3*t)*256,2700*u**.75+S.k),wave=grain(q,u*240+S.k*2);
      const phase=2*(a-2*t)+u*9+(wave-.5)*.7,e=phase-floor(phase),dense=e<.6;
      if(abs(c)>.88&&fine<.5||!dense&&fine<.2)continue;
      const v=.44-c*.27+(dense?(.3-e)*.42:-.1)+(fine-.5)*.46-(abs(c)>.8?.08:0),low=u+(fine-.5)*.2+(wave-.5)*.08,tones=low<.05?earth:low<.17?dusty:silver;
      const i=clamp(floor(v*8.4),1,tones===silver?7:tones.length-1);
      over(out.color,y*W+x,tones[i],(dense?fine>.72?.9:.72:.4)*(u<.03?.7:1));
    }
  }
  veils(true);winds(true);
  for(let i=0;i<ahead.length;i++)if(ahead[i])over(out.color,i,(ahead[i]|0xff000000)>>>0,(ahead[i]>>>24)/255);
  // 6. The floor: lines swept round it and grit that hops.
  for(const p of S.scuffs)for(let s=0;s<p.span;s+=.6/p.r){
    const a=p.head+3*ph-s,k=s/p.span;
    if(k>.5&&grain(s*p.r*2,p.r*40)<k-.4)continue;
    for(let j=0;j<(k<.4?p.wide:1);j++)dot(out,OX+foot+p.r*cos(a),OY+2+p.r*.2*sin(a)+j,earth[k<.35?4:k<.7?3:2]);
  }
  for(const p of S.grit){
    const k=(t*p.times+p.p)%1,x=OX+foot+cos(p.a)*(8+p.out*k),y=OY+3*sin(p.a)-p.up*4*k*(1-k);
    dot(out,x,y,earth[p.tone]);if(k<.7)dot(out,x,y+1,earth[p.tone-2]);
  }
  carried(true);
  // 7. A faint shine on the column, and the flicker in the rings.
  for(let i=1;i<9;i++)glow(out,OX+mid(i/9),OY-FH*i/9,46,[138,131,158],.07);
  if(flash){
    const at=([x,y])=>[OX+top+x,OY-FH-6+y];
    for(let i=0;i+1<S.spark.length;i++){const [x0,y0]=at(S.spark[i]),[x1,y1]=at(S.spark[i+1]);line(out,x0,y0,x1,y1,()=>[flash>.5?white:silver[8],flash>.8&&i%4<2?2:1]);}
    glow(out,OX+top,OY-FH-4,96,[206,200,240],.42*flash,.55);
  }
  return out;
}
