// Drive the spatial study with the original growth, stagger, reflection and
// cut events. A camera change only redraws the current simulation state.
import {createFx,createFrame,clearFrame} from '../../upstream/src/core/fx.js';
import {fit,rand,rng,smooth,sparkle,P,WHITE} from '../../upstream/src/core/index.js';
import {validSeed} from '../../src/core/seed.js';
import * as source from './ice-probe-source.js';
import {fps,frames,studySeed} from './ice-analysis.js';
import {icePalette} from './ice-orb.js';
import {blade} from './ice-spike-fourth.js';
import {fifthWave} from './ice-spike-fifth.js';
import {shape,drawCrystal,CrystalPanes,contactShade,pointTaper,pointForDisplay} from './ice-crystal-mesh.js';
import {effectView} from './effect-view.js';

export const spikeStage={width:320,height:208,x:48,y:120};
const {min,max,abs,hypot,round}=Math;

// Each parent blade and every one of its sections uses the same local
// coordinates. U measures width, V runs from the foot to the point.
function solid(q,b,s,profile){
  const length=hypot(s.tx-s.x,s.ty);
  q.nx=-s.ty/length;
  q.ny=(s.tx-s.x)/length;
  const local=(x,y)=>[x*q.nx+y*q.ny,x*q.ny-y*q.nx];
  const [x,y]=local(q.x-s.x,q.y);
  const pts=q.pts?q.pts.map(([a,b])=>{
    const [u,v]=local(a,b);
    return [u+x,v+y];
  }):[[-b.w/2,0],[0,length],[b.w/2,0]];
  const width=b.w/2,offset=-b.w*.12,slope=profile.reach*s.g/length;
  shape(q,pts,{x,y},{width,offset,length,root:profile.root,slope,shoulder:profile.shoulder});
  if(profile.taper){
    // Store a second depth for drawing only. Both cuts and intact blades
    // use the original blade coordinates so their seams still meet.
    q.pointOffsets=q.mesh.vertices.map(([,,z,u,v,side])=>{
      const remaining=max(0,1-v/length);
      const half=max(0,width*remaining-.5*abs(u-offset*remaining));
      return [0,0,slope*(v-y)+side*half-z];
    });
  }
  return length;
}

// The side connecting the front and rear faces gains visible area from
// above. Track the glint in the same root-to-point coordinates as the face.
function topFacet(p,poly,ice,dim,lit,cap,glint,v,v1,length,taper){
  const [[x,y],[x1,y1],[,back1],[,back]]=poly;
  if(abs(x1-x)<1e-6)return;
  p.poly(poly,(px,py)=>{
    const k=(px-x)/(x1-x);
    const front=y+k*(y1-y),far=back+k*(back1-back);
    const z=(py-far)/max(.001,front-far);
    const u=(v+k*(v1-v))/length;
    const light=lit>.24;
    let tone=light?(cap?5:4):(cap?3:2);
    if(z<.13)tone=light?2:1;
    else if(z<.39-.12*u)tone=light?3:2;
    else if(z>.82)tone=light?6:4;
    if(light&&taper>0){
      // One narrow ridge converging on the tip, with a darker near face.
      const d=(z-.46)*(front-far);
      const overhead=d<-.5?(z<.15?3:5):d<.45?(u>.77?7:6):z>.77?2:3;
      tone=round(tone+(overhead-tone)*taper);
    }
    if(glint>=0){
      const distance=abs((u-glint)*length+2*(z-.5));
      if(distance<fifthWave.lit[0]&&light)tone=7;
      else if(distance<fifthWave.lit[1])tone=max(tone,light?6:5);
    }
    return ice[tone-dim];
  });
}

// Interpolate blade coordinates over the visible faces. The fifth paint
// still owns the two planes, the width of the flash and the white tip.
function standingPaint(ice,b,length,white,glint,elevation,taper){
  const dim=Number(b.back);
  const onRidge=([,,,s,v])=>abs(s+b.w*.12*(1-v/length))<1e-5;
  const tilt=elevation??0;
  return (p,poly,local,lit)=>{
    const [[x,y],[x1,y1],[x2,y2]]=poly;
    const [[,,,s,v,side,cap],[,,,s1,v1],[,,,s2,v2]]=local;
    const dx=x1-x,dy=y1-y,ex=x2-x,ey=y2-y,det=dx*ey-dy*ex;
    if(elevation!==undefined&&side!==local[2][5]){
      if(white)p.poly(poly,WHITE);
      else topFacet(p,poly,ice,dim,lit,cap,glint,v,v1,length,taper);
      return;
    }
    // Narrow closing faces have no area in blade coordinates.
    if(abs((s1-s)*(v2-v)-(s2-s)*(v1-v))<.001||abs(det)<.001){
      p.poly(poly,white?WHITE:ice[lit>.3?4-dim:1]);
      return;
    }
    // At grazing angles keep the shaft darker than its upper facets. The
    // reflected band still travels in blade space, with a wider core on
    // facets turned toward the light and a shorter echo on the reverse.
    const colors=tilt?ice.map((color,i)=>{
      if(i===0||i===7)return color;
      if(cap)return ice[min(6,i+(lit>.35&&tilt>.25?1:0))];
      return ice[max(1,i-(i>=4&&lit<.48?1:0))];
    }):ice;
    const gain=1+tilt*(cap?.58:.26)*(lit+.4);
    const wave=glint>=0&&tilt?{
      lit:fifthWave.lit.map(k=>k*gain),inner:fifthWave.inner.map(k=>k*gain),
      far:fifthWave.far.map(k=>k*gain),tip:true
    }:fifthWave;
    const reflection=glint<0?glint:glint-(side<0?.08:0)*tilt;
    p.poly(poly,white?WHITE:(px,py)=>{
      const a=((px-x)*ey-(py-y)*ex)/det,d=(dx*(py-y)-dy*(px-x))/det;
      const u=min(1,max(0,(v+a*(v1-v)+d*(v2-v))/length));
      const across=s+a*(s1-s)+d*(s2-s);
      const span=b.w*(1-u),half=span/2+.35;
      const right=b.jag>=0&&u>b.jag?span*.275+.35:half;
      if(across>right)return ice[1];
      return blade(colors,wave,u,across,half,right,-span*.12,length,b.jag,dim,reflection);
    });
    // Keep subpixel tips connected to the front ridge at steep angles.
    for(let i=0;i<poly.length;i++){
      const j=(i+1)%poly.length;
      if(!onRidge(local[i])||!onRidge(local[j]))continue;
      const [base,tip]=local[i][4]<local[j][4]?[poly[i],poly[j]]:[poly[j],poly[i]];
      const [tx,ty]=tip;
      const ux=tx-base[0],uy=ty-base[1];
      p.line(base[0],base[1],tx,ty,white?WHITE:ice[6-dim]);
      if(elevation===undefined||cap){
        const end=cap?.25:.1;
        p.line(tx-ux*end,ty-uy*end,tx,ty,white?WHITE:ice[7-dim]);
      }
    }
  };
}

function drawFrost(p,world,t,view){
  const {C,front,reachedAt,REACH,START,MELT}=world;
  const fr=front(t);
  for(let x=-3;x<=min(fr,REACH+6);x++){
    const age=t-reachedAt(max(0,x)),fade=1-smooth(MELT+x/REACH*.35,MELT+x/REACH*.35+.6,t);
    if(age<0||fade<=0)continue;
    const head=fr-x<3&&fr<REACH,grow=smooth(0,.3,age);
    const spread=view.ground((4+rand(x,11)*4)*grow*(1-x/REACH*.25));
    for(let y=-round(spread);y<=round(spread);y++){
      const z=y/(view.ground(1)||1);
      const ratio=abs(y)/max(1,spread);
      const frost=rand(x,round(z),7);
      const seam=abs(z+1.6*Math.sin(.26*x)+.5*Math.sin(.63*x))<.65;
      const tone=seam?(head||rand(x,17)>.78?7:6):frost<.04?5:ratio<.55?3:2;
      const alpha=seam?1-.4*view.ground(1):(.5-.34*ratio);
      p.blend(x,y,C[tone],fade*alpha);
    }
    const h=rand(x,17);
    if(h<.45)for(let j=1;j<=round(grow*(1+rand(x,5)*2.6));j++)
      p.dot(x,view.y(j,0),C[5],fade*(1-view.ground(1)));
  }
  if(fr<REACH&&t>START){
    p.glow(fr,view.y(2,0),16,C[6],.6);
    p.glow(fr,view.y(1,0),7,WHITE,.6);
  }
  const k=(1-smooth(MELT,MELT+.9,t))*smooth(START,START+.3,t);
  for(let i=0;i<6;i++)p.glow(fr*(i+.5)/6,view.y(3,0),26,C[4],.15*k);
}

function spatialStudy(seed,ice,revision){
  const profiles=new Map(),random=rng(seed,418);
  let world;
  function bind(state){
    world=state;
    const {clusters,panes,bits,ps}=state;
    for(const c of clusters)for(const b of c.blades){
      const root=b.main?random.range(-1,1):b.back?-5:5;
      if(revision===1){
        const slope=b.main?random.range(-.72,-.43):b.back?random.range(-.53,-.29):random.range(.94,1.36);
        profiles.set(b,{root,reach:b.h*slope});
      }else{
        // Keep the tallest point nearly upright. The shorter blades fan out
        // in depth without cancelling the foreshortening of the main blade.
        const slope=b.main?random.range(-.035,.035):b.back?random.range(-.29,-.14):random.range(.24,.5);
        const shoulder={at:b.main?.67:.62,slant:b.back?-.1:.1};
        const foot=b.main?root:b.back?-max(4,b.w*.86):max(4,b.w*1.05);
        profiles.set(b,{root:foot,reach:b.h*slope,shoulder,taper:revision===3});
      }
    }
    // Secondary chips and vapour inherit the actual contact vertex.
    for(const event of ['onLand','onCrumble']){
      const emit=panes[event];
      panes[event]=(q,x,y,speed)=>{
        const [px,,pz]=panes.corners(q).reduce((a,b)=>a[1]>b[1]?a:b);
        const i=bits.list.length,j=ps.list.length;
        if(event==='onLand')emit(q,px,y,speed);
        else emit({...q,x:px});
        for(const child of [...bits.list.slice(i),...ps.list.slice(j)])child.z=pz;
      };
    }
  }
  function attach(q,b,u){
    const {root,reach}=profiles.get(b);
    q.z=root+reach*u;
  }
  function fragment(q,b,s){
    const profile=profiles.get(b);
    // Start flush with the standing face. Transfer the source tilt to spin.
    q.vf+=q.f*2;
    q.f=0;
    q.small=b.w<8;
    solid(q,b,s,profile);
    q.vz=random.range(-68,68)+profile.reach*.7;
  }
  function step(dt){
    for(const system of [world.panes,world.ps,world.bits,world.lights]){
      for(const q of system.list){
        q.z??=random.range(-3,3);
        q.vz??=system===world.lights||q.k===P.STAR?0:random.range(-52,52);
        q.vz*=1-(q.rest?10:2.4)*dt;
        q.z+=q.vz*dt;
      }
    }
  }
  function draw(p,t,{view,probe}){
    const {clusters,pose,ps,bits,panes,lights,C,SHATTER,TREMBLE,SHIMMER,FLASH}=world;
    const owners=probe==='owners',body=probe==='body'||owners,broken=t>=SHATTER;
    const taper=revision===3?pointTaper(view.angle,t,SHATTER):0;
    const order=(a,b)=>view.near(-a.y,a.z)-view.near(-b.y,b.z);
    // Contacts may emit particles after the depth integration for this step.
    const project=q=>({...q,y:view.y(-q.y,q.z),vy:view.y(-q.vy,q.vz??0)});
    const particles=Object.create(ps),grains=Object.create(bits);
    const items=[...panes.list];
    if(!body){
      drawFrost(p,world,t,view);
      particles.list=[...ps.list].sort(order).map(project);
      particles.draw(p,'back');
      contactShade(p,panes,view,0,ice);
      items.push(...bits.list);
    }
    for(const c of clusters){
      if(t<c.t0)continue;
      const tip=profiles.get(c.main);
      if(!body&&t>=FLASH&&t<SHATTER+.1){
        sparkle(p,c.x+c.main.lean,view.y(c.H,tip.root+tip.reach),
          6*max(0,1-(t-FLASH)/.16),C[6],C[4],.4);
      }
      if(broken)continue;
      const jx=t>=TREMBLE&&t<FLASH?((Math.floor(t*40)+round(c.x))%2?1:0):0;
      const gl=(t-SHIMMER-c.q*.34)/.2;
      const glint=probe!=='glint'&&gl>=0&&gl<=1?gl:-1;
      for(const b of c.blades){
        const s=pose(c,b);
        if(s.g<=0||s.ty> -1)continue;
        s.x+=jx;s.tx+=jx;
        const q={x:s.x+(s.tx-s.x)/3,y:s.ty/3,a:0,f:0,life:1};
        const profile=profiles.get(b);
        const length=solid(q,b,s,profile);
        // Growth also flashes briefly. Only the pre-shatter warning
        // exposes the underlying material to the comparison probe.
        const white=s.white&&!(probe==='facets'&&t>=FLASH);
        q.paint=standingPaint(ice,b,length,white,glint,profile.shoulder?view.ground(1):undefined,taper);
        q.tip=view.project(s.tx,-s.ty,profile.root+profile.reach*s.g);
        q.tipColor=white?WHITE:ice[b.back?6:7];
        if(!body){
          const w=round(b.w*.56);
          const z=view.ground(profile.root);
          const r=max(1,round(view.ground(w*.8)));
          for(let i=-w;i<=w;i++)for(let j=-r;j<=r;j++){
            const a=1-(i/w)**2-(j/r)**2;
            if(a>0)p.blend(s.x+i,z+j,ice[0],a*.58);
          }
        }
        items.push(q);
      }
      if(!body){
        const pop=max(0,1-(t-c.t0)/.15);
        p.glow(c.x+c.main.lean*.4,view.y(c.H*.45,tip.root+tip.reach*.45),c.H*.9+10,C[4],
          (.16+.42*pop+(t>=FLASH?.4:0))*(.85+.15*Math.sin(t*3+c.x)));
        if(pop>0)p.glow(c.x,view.y(2,0),14,WHITE,.55*pop);
      }
    }
    let bladeId=0;
    for(const q of items.sort(order)){
      if(q.mesh){
        if(owners&&q.tip){
          // A separate flat pass records which blade is in front.
          const id=0xff000000|++bladeId;
          q.paint=(pen,polygon)=>pen.poly(polygon,id);
          q.tipColor=id;
        }
        drawCrystal(p,panes,pointForDisplay(q,taper),view,0,round(t*fps),true,ice,q.paint);
        if(q.tip)p.dot(q.tip[0],q.tip[1],q.tipColor);
      }else{
        grains.list=[project(q)];
        grains.draw(p);
      }
    }
    if(body)return;
    particles.draw(p,'front');
    const glows=Object.create(lights);
    glows.list=lights.list.map(q=>({...q,y:view.y(-q.y,q.z)}));
    glows.draw(p);
  }
  return {Panes:CrystalPanes,bind,fragment,attach,step,draw};
}

export function spikeView(seed=studySeed,matchPalette=false,revision=3){
  if(!validSeed(seed))throw RangeError('Invalid spike seed');
  if(![1,2,3].includes(revision))throw RangeError('Invalid spike view revision');
  const ice=matchPalette?fit(source.meta.options.palette,8):icePalette;
  const {width,height,x,y}=spikeStage;
  const frame=createFrame(width,height,-x,-y);
  let fx,at;
  return (n,angle=45,probe='control')=>{
    if(!Number.isInteger(n)||n<0||n>=frames||!['control','body','glint','facets','owners'].includes(probe))
      throw RangeError('Invalid spike comparison');
    const view=effectView(angle);
    if(!fx||n<at){
      fx=createFx(source,{seed,spatial:spatialStudy(seed,ice,revision)});
      at=0;
    }
    while(at<n){fx.update(1/fps);at++}
    Object.assign(fx.options,{view,probe});
    fx.draw(clearFrame(frame));
    if(probe==='body')frame.light.fill(0);
    return frame;
  };
}
