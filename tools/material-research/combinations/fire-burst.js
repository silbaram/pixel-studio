import {smooth} from '../../style-scenes/brush.js';
import {impactFlash,impactRing,impactSmoke} from '../../style-scenes/fire.js';
import {renderDrawing} from './render.js';
import {heat} from './fire-study.js';
import {embers} from './fire-embers.js';

// Screen space at peak expansion. Each jet has a shoulder, an outward
// direction, a length and a different release time. Negative Y is up.
// x, y, radius, angle from vertical, length, end
const jets=[
  [-3,1,16,-.18,8,17], [-14,1,9,-1.06,15,15],[12,0,12,.93,12,16],
  [-10,-8,8,-.62,12,17],[1,-10,10,.15,19,20],[16,-5,6,.51,8,17]
];

// Shade only cells inside the shared silhouette. Read as nested flames at 1x:
// a warm rim, one bright tongue inside each jet, a single white-hot core and a
// red seam where a front tongue crosses the one behind it. Every term is
// smooth in space and moves with its jet, so no cell flickers on its own.
function flameInk({edge,shade,base,mid,lit,hot,spark},{
  f,grow,split,cool,r,wave,depth,hole,seam,across,along,turn
}){
  const {sin,min,max,abs}=Math;
  const tip=max(0,along);

  // Rim to body. Tips stay red; the body settles on orange-yellow.
  let heat=2.5+3.1*min(1,depth/3.5)-2.4*tip**1.5+.55*wave;

  // One inner tongue per jet, bending with the jet and thinning to its tip.
  const sway=.2*sin(turn+3.6*along-.42*f);
  const inner=max(0,1-abs(across-sway)/(.5-.3*tip));
  if(along>-.55)heat+=1.9*inner*(1-.7*tip);
  // A thin streak rides the inner tongue: the fine light line along the flow.
  if(along>-.35&&along<.7&&abs(across-sway)<.13)heat+=1.3;

  // The burst stays one mass: a small white core joins the shoulders until it
  // splits. It backs away from a burn hole so the hole keeps a red lip.
  heat+=5.2*max(0,1-(r-1.6*wave)/(4+5*grow))*(1-split)*min(1,max(0,hole-1)/3);

  // A front tongue drawn over a back tongue leaves a red contour, and a burn
  // hole keeps a red lip instead of a bright ring.
  if(seam&&r>6||hole<2.2)heat=min(heat,3.2);

  // Cool from the top of the scale down: white goes first, red stays longest.
  heat-=3.4*cool;
  heat=min(heat,11-9*cool);

  if(heat<.6)return edge;
  if(heat<1.9)return shade;
  if(heat<3.4)return base;
  if(heat<5.1)return mid;
  if(heat<6.9)return lit;
  if(heat<9)return hot;
  return spark;
}

function flame(g,f,version){
  const tongues=version!=='round';
  if(f<1||f>=20)return;
  const {edge,shade,base,mid,lit,hot,spark}=g.roles;
  const grow=1-(1-Math.min(1,f/7))**2;
  const rise=Math.max(0,f-5);
  const split=smooth((f-6)/11);
  const cool=smooth((f-6)/14);
  const caps=jets.flatMap(([x,y,r,angle,tip,end],i)=>{
    if(f>=end)return [];
    const phase=g.rand(i,17)*6.28;
    const age=smooth((f-7)/(end-6));
    const radius=r*grow*(1-age*.9);
    const cx=x*(grow+split*.33)+split*3*Math.sin(phase+f*.32);
    const cy=y*grow-rise*(.8+.38*g.rand(i,15))-split*(y<0?6:0);
    const length=tip*grow*(1-age*.74)*(.81+.2*Math.sin(f*.62+phase));
    const tilt=angle*(1-split*.7);
    return [{cx,cy,radius,phase,length,dx:Math.sin(tilt),dy:-Math.cos(tilt)}];
  });
  const offset=g.rand(3,18)*6.28;
  g.fill(-50,-62,50,32,(x,y)=>{
    const drift=y+f*1.78;
    const bend=x+2*Math.sin(.26*drift+.19*x+offset);
    const wave=Math.sin(.38*bend+.18*drift)+.6*Math.sin(.31*drift-.22*x+offset);
    let body=-Infinity,round=false,across,along,turn,front=0,inset=0,behind=false;
    for(const {cx,cy,radius,phase,length,dx,dy} of caps){
      const h=(x-cx)*dx+(y-cy)*dy;
      if(!tongues&&(x-cx)**2+(y-cy)**2<=radius**2)round=true;
      const v=h/(radius+(h>0?length:0));
      if(Math.abs(v)>1)continue;
      const t=Math.max(0,v);
      const hook=length*.39*Math.sin(phase+5*t-f*.47)*t;
      const width=radius*(1-.88*t*length/(radius*.34+length));
      const u=((y-cy)*dx-(x-cx)*dy-hook)/Math.max(.7,width);
      const d=(1-Math.hypot(u,v))*radius;
      if(d<0)continue;
      // Ink bookkeeping only. Coverage still depends on body alone.
      inset=Math.max(inset,d);
      if(d+3.25*t>body){
        if(body>=0)behind=true;
        body=d+3.25*t;
        front=d;
        across=u;
        along=v;
        turn=phase;
      }else behind=true;
    }
    // The round control crops the tips without changing the shared interior.
    if(body<0||(!tongues&&!round))return 0;
    // Burn holes outwards from the centre. The moving rims cool last.
    const liftY=y+rise*.8;
    const r=Math.hypot(bend*.9,liftY);
    const hole=(f-9)*2.65-r+wave*2.4-Math.max(0,-y-11)*.36;
    if(hole>0)return 0;
    if(version!=='flat')return flameInk(g.roles,{
      f,grow,split,cool,r,wave,depth:Math.min(inset,-hole),hole:-hole,seam:behind&&front<1.1&&inset>1.6,
      across,along,turn
    });

    // Original broad bands retained for the left-hand style comparison.
    const shell=10.5*grow-Math.abs(r-10*split)*.27;
    const depth=Math.min(body*1.45+.4,shell+wave*1.5+body*.25,-hole+1.4);
    const energy=depth+wave*1.42+1.18-3*cool;
    if(energy<.2)return edge;
    if(energy<1.4)return shade;
    if(energy<3)return base;
    if(energy<5.6)return mid;
    if(energy<8)return lit;
    if(energy<13.3)return hot;
    return spark;
  });
}

export const comparisons={
  style:{label:'이전 A 실험',titles:['이전 작화','이전 A 시안'],pair:['flat','flame']},
  body:{label:'불덩어리',titles:['기존 열기','독립 불꽃'],pair:['heated','flame']},
  edge:{label:'불꽃 외곽',titles:['둥근 외곽','갈라지는 외곽'],pair:['round','flame']},
  timing:{label:'연기 시점',titles:['연기 5번 시작','연기 10번 시작'],pair:['flame','later']}
};

export function structureFrame(part,version,layer='all'){
  if(part?.shape!=='burst'||part.material!=='fire'||!['heated','flat','round','flame','later'].includes(version)
    ||!['all','fire','smoke','particles','flash'].includes(layer))throw Error('Unknown fire burst sample');
  return renderDrawing(part,(g,{age:f})=>{
    const show=name=>layer==='all'||layer===name;
    const previous=version==='heated';
    if(show('flash'))impactRing(g,f);
    // Reveal the existing cloud later without retiming or truncating its final puff.
    if(show('smoke'))impactSmoke(previous?heat(g,f):g,f,version==='later'?smooth((f-9)/5):1);
    if(show('particles'))embers(g,f);
    if(show('flash'))impactFlash(g,f,true);
    // The opaque flame hides the dim tail ends until sparks clear its rim.
    if(show('fire')&&!previous)flame(g,f,version);
  });
}
