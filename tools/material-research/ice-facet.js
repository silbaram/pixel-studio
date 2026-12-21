// Third ice orb study: multi-tier asymmetric 3D convex crystal facets, crisp
// 1px bevel ridges, restrained lower-right translucent refraction, and true
// facet-by-facet directional reflection sweep. Keeps the 5-4 footprint, pivot,
// additive glow and 36-frame loop intact.
import {iceOrbStudy,icePalette} from './ice-orb.js';
import {crystalStudy} from './ice-crystal.js';
import {standalone,cycle} from './combinations/forms.js';
import {hash} from './study-paint.js';

export const peakFrame=15;
const {abs,cos,hypot,max,min,round,sin,PI}=Math;
const tau=2*PI;

function normalize(x,y,z){
  const len=hypot(x,y,z)||1;
  return [x/len,y/len,z/len];
}

// Build an asymmetric 3D convex crystal dome from intersecting cleavage planes:
// z_k(x, y) = h_k - (nx*(x-ox) + ny*(y-oy)) / nz.
// Adjacent planes meet along razor-straight 3D ridges. Deliberate value contrast
// across planes (tones 1..5) defines sharp facets without wireframe clutter,
// while tone 6 (#b1ffff) is reserved for key sunlit bevel ridges and reflections.
function buildPlanes(seed){
  const rand=k=>hash(seed,310+k)-.5;
  const rot=rand(0)*.38;
  const ox=rand(1)*2.4-1.2, oy=rand(2)*2.0-1.0;
  const cr=cos(rot),sr=sin(rot);
  const spin=(x,y)=>[x*cr-y*sr,x*sr+y*cr];

  // [nx, ny, nz, height, baseTone, caustic]
  // Diagonal asymmetric cut (no Pokéball equator, no radial pinwheel center):
  // Upper-left sunlit planes (tones 4-5) transition sharply into cool mid-flanks (tones 3-4)
  // and deep icy lower shadows (tones 1-2) with a subtle translucent lower-right caustic rim.
  const specs=[
    // Tier 1: Off-center main crystal table + two diagonal flanking core planes
    [-0.14+rand(3)*.06, -0.22+rand(4)*.06, 0.965, 11.7+rand(35)*.4, 4, 0], // 0: hero sunlit central table
    [ 0.38+rand(5)*.07, -0.20+rand(6)*.07, 0.903, 12.4+rand(36)*.4, 4, 0], // 1: upper-right angled facet
    [-0.08+rand(7)*.07,  0.40+rand(8)*.07, 0.913, 12.7+rand(37)*.4, 3, 0], // 2: lower-center refracted core facet

    // Tier 2: Asymmetric mid-crown facets (r ~ 6..12)
    [-0.64+rand(9)*.07, -0.44+rand(10)*.07, 0.629, 16.4+rand(38)*.5, 5, 0], // 3: bright top-left crown
    [ 0.04+rand(11)*.07,-0.76+rand(12)*.06, 0.648, 16.0+rand(39)*.5, 5, 0], // 4: high sunlit top facet
    [ 0.64+rand(13)*.07,-0.50+rand(14)*.07, 0.583, 16.7+rand(40)*.5, 3, 0], // 5: upper-right darker contrast bevel
    [-0.78+rand(15)*.06, 0.14+rand(16)*.07, 0.609, 16.9+rand(41)*.5, 3, 0], // 6: left-mid flank
    [ 0.78+rand(17)*.06, 0.22+rand(18)*.07, 0.586, 16.8+rand(42)*.5, 2, 0], // 7: right deep flank
    [-0.44+rand(19)*.07, 0.70+rand(20)*.06, 0.562, 16.7+rand(43)*.5, 1, 0], // 8: bottom-left darkest shadow
    [ 0.28+rand(21)*.07, 0.72+rand(22)*.06, 0.635, 16.6+rand(44)*.5, 2, 1], // 9: bottom-right shaded caustic face

    // Tier 3: Outer angular crystal bevels (r ~ 11..16)
    [-0.36+rand(23)*.06,-0.86+rand(24)*.05, 0.361, 26.8, 4, 0], // 10: top-left outer facet
    [ 0.40+rand(25)*.06,-0.84+rand(26)*.05, 0.367, 26.6, 5, 0], // 11: top-right bright wedge
    [-0.86+rand(27)*.05,-0.28+rand(28)*.06, 0.426, 24.8, 5, 0], // 12: far-left sunlit sliver
    [ 0.88+rand(29)*.05,-0.12+rand(30)*.06, 0.459, 24.0, 3, 0], // 13: far-right crisp bevel
    [-0.68+rand(31)*.06, 0.64+rand(32)*.06, 0.357, 27.0, 2, 0], // 14: lower-left shadow rim
    [ 0.64+rand(33)*.06, 0.66+rand(34)*.06, 0.394, 24.6, 3, 1], // 15: lower-right subtle refracted rim
  ];

  return specs.map(([nx0,ny0,nz0,h,baseTone,caustic],id)=>{
    const [nx1,ny1]=spin(nx0,ny0);
    const [nx,ny,nz]=normalize(nx1,ny1,nz0);
    const sweepProj=nx*0.78+ny*0.62;
    return {id,nx,ny,nz,h,ox,oy,baseTone,caustic,sweepProj};
  });
}

function buildCrystal(base,pivot,seed){
  const {w,color}=base;
  const planes=buildPlanes(seed);
  const rand=k=>hash(seed,420+k)-.5;
  const isEdge=i=>!color[i-1]||!color[i+1]||!color[i-w]||!color[i+w];
  const isInnerRim=i=>!isEdge(i)&&(isEdge(i-1)||isEdge(i+1)||isEdge(i-w)||isEdge(i+w));

  const cells=[];
  const ridgeMask=new Uint8Array(color.length); // 1=secondary ridge, 2=primary sunlit ridge
  const crackMask=new Int8Array(color.length);  // 1=dark cleavage lip, 2=bright catchlight lip
  const baseTones=new Uint8Array(color.length);

  // Two clean asymmetric internal ice fractures in dark/mid facets (away from upper ridge web)
  const c1x=round(rand(1)*2)-6, c1y=round(rand(2)*2)+5;
  const c2x=round(rand(3)*2)+6, c2y=round(rand(4)*2)+1;

  for(let i=0;i<color.length;i++){
    if(!color[i])continue;
    const x=i%w-pivot.x,y=Math.floor(i/w)-pivot.y;
    const edge=isEdge(i);
    const innerRim=isInnerRim(i);
    const r=hypot(x,y);

    let bestId=0,bestZ=Infinity,secondZ=Infinity,secondId=0;
    for(const p of planes){
      const z=p.h-(p.nx*(x-p.ox)+p.ny*(y-p.oy))/p.nz;
      if(z<bestZ){
        secondZ=bestZ;secondId=bestId;
        bestZ=z;bestId=p.id;
      }else if(z<secondZ){
        secondZ=z;secondId=p.id;
      }
    }
    const margin=secondZ-bestZ;
    const p=planes[bestId],q=planes[secondId];

    // Razor-thin 1px ridge detection (narrow margin keeps lines crisp, never doubled)
    const dotPQ=p.nx*q.nx+p.ny*q.ny+p.nz*q.nz;
    const ridgeLight=(p.nx+q.nx)*-0.46+(p.ny+q.ny)*-0.74+(p.nz+q.nz)*0.48;
    const isRidge=!edge&&dotPQ<0.92&&margin<0.38;
    if(isRidge){
      ridgeMask[i]=ridgeLight>0.26?2:1;
    }

    let tone=p.baseTone;

    // Subtle translucent depth gradient inside key planes
    if(!edge){
      const lightCoord=-(x*0.52+y*0.85)/16;
      if(p.id===0&&lightCoord>0.22&&margin>0.55)tone=5; // bright sunlit upper half of hero table
      if(p.caustic&&r>11.2&&y>3&&x>-1)tone=min(4,tone+1); // cool turquoise lower-right caustic
    }

    // Selective 1px crystal ridge catchlight: bright #b1ffff ONLY on the strongest sunlit ridges
    // (avoiding a wireframe cobweb while preserving razor-sharp ice bevels!)
    if(isRidge&&ridgeMask[i]===2){
      const topSide=p.id===0||q.id===0||p.id===3||q.id===3||p.id===4||q.id===4;
      if(topSide&&ridgeLight>0.41){
        tone=6;
      }else if(max(p.baseTone,q.baseTone)>=3){
        tone=min(5,max(p.baseTone,q.baseTone)+1);
      }
    }

    // Dual-background rim discipline (crisp on BOTH dark #101722 and bright #ece5dc):
    // Outer 1px silhouette uses vivid sky blue (tone 4/3) on the sunlit top-left and
    // deep ice shadow (tone 1/0) on the bottom-right, with a crisp 1px #b1ffff sunlit
    // inner bevel right inside the upper-left rim (mirroring original ice-spikes!).
    const rimLight=-(x*0.52+y*0.85)/max(1,r);
    if(edge){
      if(rimLight>0.52)tone=4;
      else if(rimLight>0.12)tone=3;
      else if(rimLight>-0.28)tone=2;
      else if(y>8&&x>-2)tone=0;
      else tone=1;
    }else if(innerRim){
      if(rimLight>0.56){
        tone=6;
        ridgeMask[i]=2;
      }else if(rimLight>0.26&&tone<5){
        tone=5;
      }else if(p.caustic&&y>6&&x>2&&r>13.2){
        tone=4; // restrained translucent edge bounce inside bottom-right shadow rim
      }
    }

    // Two subtle asymmetric internal cleavage cracks (dark shadow + thin bright catchlight)
    if(!edge&&!innerRim&&r<12.4){
      const dy1=y-c1y;
      if(dy1>=-3&&dy1<=4){
        const spine1=c1x+(dy1<0?round(dy1*0.6):round(dy1*-0.5));
        if(x===spine1){crackMask[i]=1;tone=max(0,tone-1);}
        else if(x===spine1+1&&dy1>=-2&&dy1<=3){crackMask[i]=2;tone=min(5,max(4,tone+2));}
      }
      const dy2=y-c2y;
      if(dy2>=-2&&dy2<=3){
        const spine2=c2x+round(dy2*-0.65);
        if(x===spine2){crackMask[i]=1;tone=max(1,tone-1);}
        else if(x===spine2-1&&dy2>=-1&&dy2<=2){crackMask[i]=2;tone=min(5,max(4,tone+2));}
      }
    }

    baseTones[i]=tone;
    cells.push({i,x,y,r,edge,innerRim,faceId:bestId,margin,tone,depth:hypot(x+5.4,y+7)});
  }

  // Fold any stray 1px isolated interior specks into neighbouring pixels (keep cracks & ridges clean)
  const raw=new Uint32Array(color.length);
  for(const cell of cells)raw[cell.i]=icePalette[cell.tone];
  for(const cell of cells){
    if(cell.edge||cell.innerRim||ridgeMask[cell.i]||crackMask[cell.i])continue;
    const c=raw[cell.i];
    const near=[raw[cell.i-1],raw[cell.i+1],raw[cell.i-w],raw[cell.i+w]];
    if(near.includes(c))continue;
    const adj=near.find((v,j)=>v&&near.indexOf(v)<j);
    if(adj!==undefined){
      cell.tone=icePalette.indexOf(adj);
      baseTones[cell.i]=cell.tone;
    }
  }

  const body=new Uint32Array(color.length);
  const purePlanes=new Uint32Array(color.length);
  const interior=[];
  for(const cell of cells){
    body[cell.i]=icePalette[cell.tone];
    const pTone=cell.edge?cell.tone:planes[cell.faceId].baseTone;
    purePlanes[cell.i]=icePalette[pTone];
    if(!cell.edge)interior.push(cell);
  }

  // Geometry control ('면의 모양'): exact same border & pigment histogram as purePlanes
  const curved=purePlanes.slice();
  const byDepth=[...interior].sort((a,b)=>b.depth-a.depth);
  const sortedPigments=interior.map(c=>planes[c.faceId].baseTone).sort((a,b)=>a-b);
  byDepth.forEach((cell,idx)=>{curved[cell.i]=icePalette[sortedPigments[idx]];});

  // Anchor frame-15 peak glint right on the sunlit upper-left ridge vertex of hero face 0
  const anchor=cells.find(c=>!c.edge&&c.faceId===0&&ridgeMask[c.i]===2&&c.y<0)
    ??cells.find(c=>!c.edge&&c.faceId===0&&ridgeMask[c.i]===2)
    ??cells.find(c=>!c.edge&&c.faceId===0)
    ??cells[0];
  const edgeSet=new Set(cells.filter(c=>c.edge).map(c=>c.i));

  return {planes,cells,ridgeMask,crackMask,baseTones,body,purePlanes,curved,anchor,edgeSet,w};
}

// Facet-by-facet directional reflection sweep + continuous subtle rim/ridge shimmer:
// - Primary unidirectional sweep (frames 3..26, peak at frame 15) illuminates each 3D
//   crystal plane according to its normal, stepping sharply across ridges.
// - Crisp 1-frame specular peak at frame 15 (~34-44 white px) decaying over frames 16-17.
// - Opposite half-cycle (frames 25..35, 0..5) keeps a gentle icy ridge glint moving
//   so there are ZERO dead static frames while keeping clear peak-vs-quiet dynamics.
function computeReflection(n,geometry,withGlint=true,moving=true){
  const {cells,planes,ridgeMask,crackMask,baseTones,anchor,edgeSet,w}=geometry;
  const changes=new Map();
  const glintChanges=new Map();

  const active=n>=3&&n<=26;
  const u=moving?(n-peakFrame)/11.5:0;
  const env=active?sin(PI*(n-2)/25):0;
  const sweepPos=u*16.5;

  // Opposite-phase micro-glint (frames 25..35 and 0..5)
  const secPhase=tau*((n+4)%cycle)/cycle;
  const secEnv=max(0,cos(secPhase));
  const secPos=moving?(((n+12)%cycle)-6)*1.35-6:0;

  for(const cell of cells){
    const {i,x,y,edge,innerRim,faceId}=cell;
    const p=planes[faceId];
    const baseTone=baseTones[i];
    let target=baseTone;

    if(active){
      const facetOffset=p.nx*5.4+p.ny*3.6;
      const diag=(x-0.55*y)+facetOffset;
      const dist=abs(diag-sweepPos);
      const width=1.15+1.45*env;

      if(!edge&&dist<width&&crackMask[i]!==1){
        const k=(1-dist/width)*env;
        if(k>0.68&&p.baseTone>=3){
          target=7;
        }else if(k>0.28){
          target=max(target,p.baseTone<=2?4:6);
        }
      }
      // Sympathetic plane-wide brightening as light hits each facet's 3D angle
      const planeAlign=abs(p.sweepProj*13.0-sweepPos);
      if(!edge&&planeAlign<2.6&&env>0.34&&p.baseTone>=2&&crackMask[i]!==1){
        target=max(target,p.baseTone>=4?6:min(5,p.baseTone+1));
      }
      // Sunlit crystal ridges & crack catchlights flash cleanly white on crossing
      if((ridgeMask[i]===2||crackMask[i]===2)&&dist<width*1.15&&env>0.28){
        target=max(target,dist<width*0.58?7:6);
      }
      if(edge&&baseTone>=4&&dist<width*0.85&&env>0.5){
        target=max(target,6);
      }
    }

    // Delicate secondary cold shimmer during quiet wrap frames (0 static frames!)
    if(secEnv>0.03){
      const ridgeCoord=x+0.45*y;
      const distSec=abs(ridgeCoord-secPos);
      if(ridgeMask[i]===2&&distSec<1.65){
        target=max(target,secEnv>0.24&&distSec<1.05?7:6);
      }else if(!edge&&innerRim&&p.caustic&&abs((x-0.5*y)-(secPos+4))<1.8&&secEnv>0.26){
        target=max(target,secEnv>0.62?7:5);
      }else if(crackMask[i]===2&&distSec<1.5&&secEnv>0.36){
        target=max(target,6);
      }
    }

    if(target!==baseTone)changes.set(i,target);
  }

  // Crisp 1-frame specular glint peak (frame 15) + 2-frame rapid decay (16, 17)
  if(withGlint&&n>=peakFrame&&n<=peakFrame+2){
    const step=n-peakFrame;
    const rad=step===0?2.7:step===1?1.7:1.0;
    const ax=anchor.x, ay=anchor.y;
    for(const cell of cells){
      const {i,x,y,edge,faceId}=cell;
      if(edge||crackMask[i]===1)continue;
      if(faceId!==0&&faceId!==3&&faceId!==4&&ridgeMask[i]!==2)continue;
      const d=hypot((x-ax)*0.95,(y-ay)*1.05);
      if(d<=rad){
        glintChanges.set(i,7);
      }else if(step===0&&d<=rad+1.2&&faceId===0){
        glintChanges.set(i,max(changes.get(i)??baseTones[i],6));
      }
    }
    // Sharp 1px crystalline glint tick right on the ridge vertex at frame 15 only
    if(step===0){
      for(const d of [0,-1,1,-w,w]){
        const j=anchor.i+d;
        if(baseTones[j]&&!edgeSet.has(j))glintChanges.set(j,7);
      }
    }
  }

  return {changes,glintChanges};
}

export function facetStudy(seed=53,first=iceOrbStudy(seed),second=crystalStudy(seed,first)){
  const {pivot}=standalone('orb','ice',seed,0);
  const geometry=buildCrystal(first.read(0).base,pivot,seed);
  const cache=new Map();

  function apply(base,source,maps){
    const color=source.slice();
    for(const map of maps)for(const [i,tone] of map)color[i]=icePalette[tone];
    return {...base,color};
  }

  function read(n){
    if(!Number.isInteger(n)||n<0||n>=cycle)throw RangeError('Invalid facet frame');
    if(cache.has(n))return cache.get(n);
    const {base,first:round1,second:round2}=second.read(n);
    const {changes:sweepMap,glintChanges}=computeReflection(n,geometry,true,true);
    const {changes:stillMap}=computeReflection(n,geometry,false,false);
    const band=apply(base,geometry.body,[sweepMap]);
    const third=apply(base,geometry.body,[sweepMap,glintChanges]);
    const still=apply(base,geometry.body,[stillMap]);
    const planes=apply(base,geometry.purePlanes,[]);
    const curved=apply(base,geometry.curved,[]);
    const sample={base,first:round1,second:round2,third,band,still,planes,curved,sweepMap,stillMap,glintChanges};
    cache.set(n,sample);
    return sample;
  }

  return {length:cycle,read,geometry};
}
