// A heavy blow on bare ground: a short flash, two thin golden crescents that race out along the floor, stones
// that are thrown up and fall in clear arcs, a few slabs of the floor that tip up round the dent, and an ashen
// cloud with air in it. Nothing burns: the cracks gleam from the blow for half a second and are dark after that.
// Drawn for twice the density of cells. 96 frames of a thirtieth of a second, the blow lands on frame 0, the
// last few are empty. Where a thing is depends on the frame alone, so any frame can be asked for.
import {Relief,block,chain,clamp,dice,glow,grain,hex,keep,mix,smooth,turn} from '../remake-1/relief-forge.js';
import {dot,line,over,ramp} from './quiet-ink.js';

const W=576,H=416,OX=288,OY=328,T=96,TILT=.3,TAU=Math.PI*2,G=1.75,{sin,cos,floor,ceil,max,min,abs,PI,round,exp,hypot}=Math;
const gold=ramp('#2a1712 #5e2c1c #a4502a #e8893a #ffc764 #fff0b4 #ffffff'),lilac=ramp('#17121f #2f2843 #4a3f69 #645690 #8d7eb2 #b7acd0');
const shine=ramp('#33263f #6b4a55 #b0764f #eaa957 #ffdc92 #fff7de');
const M={stone:1,floor:2,side:3,dust:4};
const mats=[null,
  {ramp:ramp('#15111f #251f36 #383050 #4f4470 #6a5d90 #897cae #aea3cb #d6cee6'),lamp:shine,base:.15,key:.64,shade:.6,rim:.16,take:.9},
  {ramp:ramp('#1a1524 #2b2438 #413854 #5b5072 #796d91 #998eae #bdb4ca'),lamp:shine,base:.18,key:.62,shade:.7,rim:.16,take:.7},
  {ramp:ramp('#110d18 #1e1829 #2f273f #443a59 #5c5075 #786c92'),lamp:shine,base:.17,key:.6,shade:.6,rim:.12,take:1},
  {ramp:ramp('#282335 #3a3349 #50475f #696078 #847b92 #a198ab #c1b9c7'),lamp:ramp('#3a3145 #6c5860 #a38070 #d2ab84 #f2d6a8'),base:.22,key:.58,shade:.8,rim:.1,take:.45}];

// The two fronts keep the time and the reach of the blow: out to 208 cells in 18 frames, ever slower.
const front=n=>14+194*(1-(1-clamp((n/30-.015)/.6))**3);
// Up at `up`, out at `out`: height, way, share of the flight that is over, and when it came down. One low bounce.
const thrown=(t,up,out)=>{
  const land=2*up/G,again=.27*up,hop=2*again/G,s=t-land;
  return t<land?[up*t-G*t*t/2,out*t,t/land,land]:s<hop?[again*s-G*s*s/2,out*(land+.45*s),1+.12*s/hop,land]:[0,out*(land+.45*hop+1.4*(1-exp((hop-s)/3))),1.12,land];
};

const setup=keep(seed=>{
  const R=dice(seed,21),slabs=[],stones=[],puffs=[],cracks=[],sparks=[],flakes=[],gleams=[],start=R()*TAU;
  // Slabs of the floor round the dent: thick, uneven, each tipped its own way.
  for(let i=0;i<9;i++){
    const a=start+(i+R.in(-.3,.3))/9*TAU,near=.5+.5*sin(a),size=R.in(9,18)*(i%3?1:1.25),sides=5+floor(R()*3),from=R()*TAU;
    slabs.push({a,r:R.in(25,37)+size*.5,size,late:R.in(.2,1.7),lean:R.in(.4,1)*(.55+.45*near),skew:R.in(-.6,.6),hop:R.in(3.5,8),tone:R.in(-.05,.07),end:R.in(62,72),
      shape:{points:Array.from({length:sides},(_,j)=>{const b=from+(j+R.in(-.3,.3))/sides*TAU,q=size*R.in(.76,1.14);return [cos(b)*q*1.15,sin(b)*q*.9];}),thick:R.in(8,12.5),taper:R.in(.78,.95),u:R()*256,v:R()*256}});
  }
  // Stones: three heavy ones that barely clear the dent, the rest thrown high, and small chips.
  for(let i=0;i<54;i++){
    const heavy=i<3,big=i<19,size=heavy?R.in(9,11.5):big?mix(4,8.5,R()**1.3):R.in(1.5,3),side=i%2?1:-1,up=heavy?R.in(10,15):R.in(big?13:9,big?23.5:25);
    const land=2*up/G,reach=heavy?R.in(34,88):big?R.in(26,172):R.in(14,196);
    stones.push({side,z:R.in(-26,34),size,up,out:reach/(land*1.12+2),late:R.in(0,big?1.5:2.6),shape:block(R,size,{thick:R.in(.75,1.2),...big?{}:{sides:4}}),axis:[R.in(-1,1),R.in(-.5,.5),R.in(-1,1)],spin:R.in(.7,1.7)*TAU*side,at:R()*TAU,tone:R.in(-.06,.07),end:R.in(58,80),big});
  }
  const puff=(x,z,out,up,size,late,wear,end,more)=>puffs.push({x,z,out,up,size,late,wear,end,u:R()*256,v:R()*256,tone:R.in(-.07,.07),slow:R.in(8,13),drift:R.in(-.12,.16),second:[R.in(-.75,.75),R.in(-.5,.6),R.in(.45,.7),R()*256],...more});
  // The cloud over the dent: a crooked column out of a few puffs with gaps between them, and low shoulders.
  const lean=R()<.5?-1:1;
  for(let i=0;i<10;i++){const h=(i+R.in(0,.8))/10;puff(R.in(-9,9),R.in(-14,6),lean*(8-26*h)+R.in(-17,17),mix(12,152,h),mix(18,11.5,h)*R.in(.82,1.2),R.in(.6,5),R.in(22,33),R.in(48,64));}
  for(let i=0;i<13;i++){const side=i%2?1:-1;puff(side*R.in(8,24),R.in(-20,14),side*R.in(18,82),R.in(3,34),R.in(8,14),R.in(.4,4),R.in(20,31),R.in(42,58));}
  // Dust left on the floor by the fronts as they pass.
  for(let i=0;i<34;i++){const side=i%2?1:-1,at=mix(1.2,17,((i>>1)+R())/17);puff(side*(front(at)-R.in(3,14)),R.in(-9,10),side*R.in(6,34)*(1-at/24),R.in(1,11),R.in(5,10.5)*(1-.016*at),at,at+R.in(9,16),at+R.in(27,42),{low:true});}
  const crack=(x,z,way,length,wide,from,deep)=>{
    const n=max(3,round(length/11)),way0=way,points=[[x,z,wide]];
    for(let i=1;i<=n;i++){
      const s=i/n,step=length/n*R.in(.7,1.3);
      way=way0+R.in(-.7,.7);x+=cos(way)*step;z+=sin(way)*step;points.push([x,z,wide*(1-s)**.7+.35]);
      if(!deep&&i>1&&i<n&&R()<.42)crack(x,z,way0+(R()<.5?-1:1)*R.in(.6,1.15),length*R.in(.2,.4),wide*(1-s)*.7+.4,from+(1-from)*s,true);
    }
    cracks.push({points,from});
  };
  for(let i=0;i<10;i++){const a=start+.35+(i+R.in(-.3,.3))/10*TAU;crack(17*cos(a),17*sin(a),a,R.in(40,92)*(1+.25*abs(cos(a))),R.in(2.6,4.6),0,false);}
  for(let i=0;i<46;i++){const low=i<12,a=low?(i%2?-R.in(.05,.55):PI+R.in(.05,.55)):-PI/2+R.in(-1.15,1.15),v=low?R.in(11,25):R.in(14,33);sparks.push({x:R.in(-7,7),vx:cos(a)*v,vy:sin(a)*v,life:R.in(7,low?14:19),late:low?0:R.in(0,1.5),fat:R()<.3?2:1});}
  for(let i=0;i<24;i++)flakes.push({x:R.in(-46,46),y:R.in(36,160),late:R.in(8,30),life:R.in(26,46),fall:R.in(.5,1.5),sway:R()*TAU,tone:R()<.5?4:5});
  for(let i=0;i<13;i++)gleams.push({c:floor(R()*cracks.length),k:R(),life:R.in(22,58),at:R()*TAU});
  // The flash: rays that lie along the floor, a few short ones up, none like another.
  const rays=[[.05,R.in(70,82),7],[PI-.05,R.in(66,80),7],[.44+R.in(-.1,.1),R.in(30,42),6],[PI-.4+R.in(-.1,.1),R.in(30,42),6],[PI/2+R.in(-.18,.18),R.in(42,52),6.5],[1.08+R.in(-.1,.1),R.in(20,29),5],[PI-1.1+R.in(-.1,.1),R.in(20,29),5]];
  return {slabs,stones,puffs,cracks,sparks,flakes,gleams,rays,k:R()*256};
});

export function render(n,seed){
  n=floor(n);
  const out={w:W,h:H,color:new Uint32Array(W*H),light:new Uint32Array(W*H)};
  if(n<0||n>=T-2)return out;
  const S=setup(seed),f=new Relief(W,H,OX,OY,TILT),hot=clamp(1-n/21)**1.4,run=1-exp(-(n+.6)/2),shut=smooth(66,92,n);
  const far=front(n),u=clamp((n/30-.015)/.7),race=clamp((n/30-.03)/.76);
  // 1. The ring on the floor under the fronts: a fine line, its far half behind everything.
  const ring=near=>{
    if(n<1||u>=.9)return;
    const strong=u<.55?1:(.9-u)/.35,cols=u<.35?[gold[6],gold[5],gold[4]]:u<.6?[gold[5],gold[4],gold[3]]:[gold[4],lilac[4],lilac[3]];
    for(let i=0,m=ceil(far*7);i<m;i++){
      const a=i/m*TAU,d=sin(a);
      if(d>0!==near)continue;
      const g=grain(i/m*1024+S.k,40),h=grain(i/m*2048,n*9+S.k);
      if(g<.1+.7*(1-strong)+.2*smooth(2,14,n)*abs(d))continue;
      const x=OX+(far+3)*cos(a),y=OY+1+(far+3)*.16*d,fat=round((1+2.4*(1-u)*(abs(d)+.25))*(.55+.75*g));
      for(let j=0;j<max(1,fat);j++)dot(out,x-cos(a)*j,y-(near?j:-j),j?cols[min(2,j)]:cols[h>.45?0:1]);
    }
  };
  ring(false);
  // 2. The dent and the cracks: how far inside an opening a cell is, then what is seen there.
  const open=new Float32Array(W*H).fill(-9);
  const cut=(x0,x1,z0,z1,inside)=>{for(let y=max(0,floor(OY+z0*TILT));y<=min(H-1,OY+z1*TILT);y++)for(let x=max(0,floor(OX+x0));x<=min(W-1,OX+x1);x++){const v=inside(x+.5-OX,(y+.5-OY)/TILT),i=y*W+x;if(v>open[i])open[i]=v;}};
  if(n)cut(-46,46,-46,46,(X,Z)=>(25+15*(grain((Math.atan2(Z,X)/TAU+1)*512,S.k)-.5))*min(1,.5+.2*n)*(1-1.1*shut)-hypot(X,Z));
  for(const {points,from} of S.cracks)for(let i=0;i+1<points.length;i++){
    const at=from+(1-from)*i/(points.length-1),wane=1-smooth(0,.75,shut*(1+at*.9)-.05);
    if(run*1.12<at||wane<=0)continue;
    const [ax,az,aw]=points[i],[bx,bz,bw]=points[i+1],dx=bx-ax,dz=bz-az,q=dx*dx+dz*dz||1,m=max(aw,bw)+3;
    cut(min(ax,bx)-m,max(ax,bx)+m,min(az,bz)-m,max(az,bz)+m,(X,Z)=>{const k=clamp(((X-ax)*dx+(Z-az)*dz)/q);return mix(aw,bw,k)*wane+.5*wane-hypot(X-ax-dx*k,(Z-az-dz*k)*.8);});
  }
  for(let y=1;y<H-1;y++)for(let x=1;x<W-1;x++){
    const i=y*W+x,v=open[i];
    if(v<=0){
      // The lip that faces the light, broken here and there.
      if(open[i-W]>0&&grain(x*4,y*7)>.3&&shut<.7)out.color[i]=hot>.45?gold[3]:lilac[4];
      continue;
    }
    const way=hypot(x-OX,(y-OY)/TILT),heat=(way<50?exp(-n/2.4)*1.1:hot)*1.25-way/250,g=grain(x*2.3,y*5);
    out.color[i]=heat>.62?(v>1.1?gold[6]:gold[5]):heat>.3?(v>1.1?gold[5]:gold[4]):heat>.08&&v>.7?gold[v>1.4?4:3]:open[i-W]<=0||g>.8?lilac[1]:lilac[0];
  }
  for(const p of S.gleams)if(n>4&&n<p.life){
    const [x,z]=S.cracks[p.c].points[floor(p.k*(S.cracks[p.c].points.length-1))],k=(1-n/p.life)*(.6+.4*sin(n*.77+p.at)),X=OX+x,Y=OY+z*TILT;
    dot(out,X,Y,gold[k>.5?5:k>.22?4:3]);dot(out,X+1,Y,gold[k>.5?4:3]);glow(out,X,Y,7,[255,180,80],.35*k);
  }
  // 3. Slabs: thrown open past their rest, back on their edge, and at last down into the ground.
  for(const p of S.slabs){
    const t=n-p.late,gone=smooth(p.end,p.end+20,n);
    if(t<=0||gone>=1)continue;
    const k=t/5.5,rise=1-exp(-k*1.9)*cos(k*2.4),angle=p.lean*rise,ca=cos(p.a),sa=sin(p.a),Y=-p.shape.thick/2+sin(angle)*p.size*.85+max(0,p.hop*t*.8-G*t*t/2)+1.5,r=p.r+p.size*(1-cos(angle))+6*rise;
    f.chunk(p.shape,[r*ca,Y-gone*(p.size+p.shape.thick),r*sa],chain(turn(sa,0,-ca,angle),turn(0,1,0,p.skew*smooth(0,7,t))),{top:M.floor,side:M.side,tone:p.tone,rot:gone*.6});
  }
  // 4. Stones, and the little dust they beat out of the floor.
  const beat=[];
  for(const p of S.stones){
    const t=n-p.late,gone=smooth(p.end,p.end+11,n);
    if(t<=0||gone>=1)continue;
    const [y,way,share,land]=thrown(t,p.up,p.out),X=p.side*(5+way),Z=p.z*min(1,t/9);
    f.chunk(p.shape,[X,y+p.size*(.42-1.3*gone),Z],turn(...p.axis,p.at+p.spin*share),{top:M.stone,side:M.stone,tone:p.tone});
    const s=t-land;
    if(p.big&&s>0&&s<13)beat.push([p.side*(5+p.out*land),Z,s/13,p.size,p.at*30]);
  }
  for(const [X,Z,k,size,v] of beat)for(const d of [-1,1]){const [x,y,z]=f.view(X+d*(size*.7+size*1.7*(1-(1-k)**2)),size*.35+k*3,Z),b=size*(.45+.5*k);f.lump(x,y,z,b*1.25,b*.8,0,{made:M.dust,u:v,v:v*d,scale:2,rough:.4,puff:.6,torn:smooth(.2,1,k)*1.34,floor:floor(OY+Z*TILT+1)});}
  // 5. The ashen dust: out fast, held by the air, then it hangs and is worn through from its rim.
  for(const p of S.puffs){
    const t=n-p.late,torn=1.36*smooth(p.wear,p.end,n);
    if(t<=0||torn>=1.33)continue;
    const go=1-exp(-t/p.slow),size=p.size*(.42+.72*(1-exp(-t/9))),X=p.x+p.out*go+p.drift*t,Y=size*.5+p.up*go+(p.low?.03:.12)*t,[x,y,z]=f.view(X,Y,p.z),ground=floor(OY+p.z*TILT+1);
    const [dx,dy,q,s]=p.second;
    f.lump(x,y,z-6,size*(p.low?1.3:1.08),size*(p.low?.78:.94),p.drift,{made:M.dust,u:p.u,v:p.v-t*.6,scale:1.35,across:1.15,rough:.46,puff:.8,bump:1.9,torn:max(.06,torn),fray:1,tone:p.tone,floor:ground});
    f.lump(x+dx*size,y-dy*size,z-2,size*q*1.1,size*q*.9,0,{made:M.dust,u:s,v:p.v-t*.6,scale:1.9,rough:.42,puff:.8,bump:1.8,torn:torn*1.1,fray:1.2,tone:p.tone+.05,floor:ground});
  }
  const [lx,ly,lz]=f.view(0,10,12),lamps=n<11?[{x:lx,y:ly,z:lz,reach:150,power:1.25*exp(-n/4)}]:[],solid=new Uint32Array(W*H);
  f.paint(solid,mats,lamps);
  // Dust lets a little of what lies behind it through.
  for(let i=0;i<solid.length;i++)if(solid[i])over(out.color,i,solid[i],f.made[i]===M.dust?.88:1);
  for(const p of S.flakes){const t=n-p.late;if(t>0&&t<p.life)dot(out,OX+p.x+5*sin(p.sway+t*.12),OY-max(0,p.y-p.fall*t),lilac[p.tone],t>p.life*.7?.6:1);}
  // 6. The fronts: a thin crescent each way that stands on the floor, a sharp edge ahead and torn streaks behind.
  ring(true);
  if(n>=1&&race<1){
    const h=12+56*(1-race)**.75,w=3+8*(1-race)**.9,ry=h*.8,cy=-h*.2,rx=max(4,h*.55),wear=smooth(.5,1,race);
    const cols=race<.14?[gold[6],gold[6],gold[5],gold[4]]:race<.34?[gold[6],gold[5],gold[4],gold[3]]:race<.58?[gold[5],gold[4],gold[3],lilac[4]]:[lilac[5],gold[4],lilac[4],lilac[3]];
    for(const side of [-1,1]){
      for(let y=floor(-h);y<=1;y++){
        const e=(min(y,0)+.5-cy)/ry;
        if(abs(e)>=1)continue;
        const v=1-e*e,g=grain(y*7+n*5+side*60,S.k+n*3),edge=rx*Math.sqrt(v)-rx,thick=w*v**.45*(.72+.5*g),foot=y>-5?(y+5)*1.1:0;
        if(wear>0&&grain(y*9+side*31,S.k+70)<wear*.95)continue;
        for(let q=0;q<thick+foot;q++){const k=q/(thick+foot);dot(out,OX+side*(far+edge-q)-(side<0?1:0),OY+y,cols[k<.2?0:k<.46?1:k<.76?2:3]);}
        // Streaks that the front drags behind it.
        if(g>.8&&race>.16&&race<.75&&y>-h*.75)for(let q=2;q<3+26*(g-.76)*(1-race)*2;q++)dot(out,OX+side*(far+edge-thick-q),OY+y,cols[q<6?2:3],.8);
      }
      glow(out,OX+side*far,OY-h*.3,16+h*.7,[255,199,100],.5*(1-race));
    }
  }
  // 7. Sparks off the stone, drawn out along their way.
  for(const p of S.sparks){
    const t=n-p.late;
    if(t<=0||t>p.life)continue;
    const at=t=>{const q=(1-exp(-t*.075))/.075;return [OX+p.x+p.vx*q,min(OY+1,OY-2+p.vy*q+.55*t*t)];},[x,y]=at(t),[X,Y]=at(max(0,t-mix(.75,.3,t/p.life))),k=t/p.life;
    line(out,X,Y,x,y,j=>[gold[clamp((k<.3?6:k<.55?5:k<.8?4:3)-(j<.4?1:0),2,6)],j>.45&&k<.6?p.fat:1]);
    if(p.fat>1&&k<.7)glow(out,x,y,7,[255,190,90],.35*(1-k));
  }
  // 8. The flash on contact.
  if(n<3){
    const big=[1,1.18,1.3][n],thin=[1,.72,.3][n],spike=(a,long,wide,c)=>{
      const dx=cos(a),dy=-sin(a),R=long*big;
      for(let q=0;q<R;q+=.5){const k=q/R,b=wide*thin*(1-k)**1.15;for(let s=-b;s<=b;s+=.5)dot(out,OX+dx*q-dy*s,min(OY+4,OY-2+dy*q+dx*s),c);}
    };
    if(n<2)for(const [c,k] of [[gold[4],1],[gold[5],.8],[gold[6],.56]])for(let y=-10;y<=9;y++)for(let x=-64;x<64;x++)if(hypot((x+.5)/62,(y+.5)/9.5)<k*(n?.8:1)*(.86+.2*grain(x*3+S.k,y*9)))dot(out,OX+x,OY+y,c);
    for(const [c,l,w] of [[gold[3+(n<2?1:0)],1,1],[gold[5],.84,.7],[gold[6],.64,.42]])for(const [a,long,wide] of S.rays)spike(a,long*l,wide*w,c);
  }
  const t=n/30;
  if(t<.14)glow(out,OX,OY,176,[255,240,180],.6*(1-t/.14),.1);
  if(t<.14)glow(out,OX,OY-8,100,[255,255,255],.9*(1-t/.14));
  if(t<.6)glow(out,OX,OY-24,186,[255,199,100],.6*(1-t/.6)**1.5);
  if(hot>0)glow(out,OX,OY+2,90,[255,199,100],.3*hot,.6);
  // The shine runs out before the lower end of the picture.
  if(n<20)for(let y=H-48;y<H;y++){const k=smooth(0,47,H-1-y);for(let i=y*W;i<(y+1)*W;i++){const v=out.light[i];if(v)out.light[i]=round((v&255)*k)|round((v>>>8&255)*k)<<8|round((v>>>16&255)*k)<<16;}}
  return out;
}
