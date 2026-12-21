import {createFrame,painterFor} from '../../upstream/src/core/fx.js';
import {width,height} from '../style-scenes/brush.js';
import {cycle,reach} from './combinations/forms.js';
import {follow,render} from './combinations/render.js';
import {fireTrailSource,firstFireStrip,fireStream,trailSparks} from './fire-trail.js';
import {drawFlowOrb,plumeMotion} from './orb-flow.js';
import {ease,fireInk,hash} from './study-paint.js';
import {withOrb} from './trail-overlay.js';

const {abs,min,max,round,cos,sin,PI,hypot}=Math;
const ink=t=>fireInk[min(8,max(0,round(t)))];
const tones=new Map(fireInk.map((c,i)=>[c>>>0,i]));

// Round the inside of a turn without moving either endpoint. Keep a width
// correction near the turn so the two sides do not bunch up in the elbow.
function bendProfile(path){
  const bends=[];
  let d=0;
  const rounded=path.map((b,i)=>{
    if(!i||i===path.length-1)return b;
    const a=path[i-1],c=path[i+1];
    const ab=hypot(b.x-a.x,b.y-a.y),bc=hypot(c.x-b.x,c.y-b.y);
    d+=ab;
    const turn=abs((b.x-a.x)*(c.y-b.y)-(b.y-a.y)*(c.x-b.x))/(ab*bc);
    if(turn<.28)return b;
    bends.push({d,turn});
    // follow() clips the wake to the first and last segment tangents.
    // Changing those could paint in front of the head or past the caster.
    if(i===1||i===path.length-2)return b;
    return {x:b.x+.32*(a.x+c.x-2*b.x),y:b.y+.32*(a.y+c.y-2*b.y)};
  });
  return {path:rounded,bends};
}

// A wide shoulder feeds a long tongue and a shorter fork. Work on the
// native grid so thin edges do not duplicate when the shoulder opens up.
function taperedStrip({seed,pivot,age},clock,finish){
  const f=createFrame(width,height);
  const p=painterFor(f).place(pivot.x,pivot.y);
  const field=fireStream(seed,clock);
  const travel=finish?.travel??Infinity;
  if(travel>=34)trailSparks(p,seed,clock);
  const leading=hash(seed,931)<.5?-1:1;
  const pulse=sin(4*PI*age/cycle+hash(seed,932)*2*PI);
  for(let d=0;d<=reach;d++){
    if(d>=travel)break;
    const t=d/reach,wind=field(d),open=ease(6,30,d);
    const fold=wind(1.7,0),tip=wind(3.5,9);
    let shoulder=1.28+.11*ease(0,12,d)-.35*ease(16,50,d);
    const radius=10.2*(1-t)**1.3+open*(1.45*fold+2*tip);
    let spine=1.65*open*fold+leading*3.6*ease(25,78,d);
    let loss=8*ease(reach-12,reach,d);
    if(finish){
      shoulder*=1+.065*pulse*(1-ease(22,48,d));
      for(const bend of finish.bends)shoulder*=1-.32*bend.turn*(1-ease(0,14,abs(d-bend.d)));
      spine-=2.8*ease(18,75,d);
      // Grow into the distance actually travelled. A compressed full strip
      // would put cold embers at the launch point before the hot body.
      loss+=12*(1-ease(0,18,travel-d));
    }
    for(let y=-20;y<=20;y++){
      const v=(y-spine)/shoulder,h=abs(v),side=y<0?-1:1;
      const grain=wind(6.8,y*.38+21);
      const roll=wind(2.8,side*5+y*.19);
      const ripple=wind(4.7,side*11+y*.25);
      const branch=side===leading?ease(25,63,d):ease(40,76,d);
      const depth=radius-h+2.65*roll+1.45*grain;
      const arm=4.5-6.1*t-abs(h-(8.1-3*t+1.5*roll-3.4*branch))+
        3.5*ripple+1.95*roll+1.4*grain-3*branch;
      const envelope=15.4-13.8*ease(10,76,d)+open*(2.7*ripple+1.75*roll+1.4*grain);
      const edge=min(max(depth,arm),envelope-abs(y-spine))-loss;
      if(edge<0)continue;
      // Put the last warm folds on the same travelling field. In particular,
      // the bright shoulder should not read as a solid stripe on the orb.
      const ridge=finish?wind(4.15,.42*y+29):0;
      const core=8.6-9.1*t-.75*h+1.1*roll+.92*grain+.68*tip+1.4*ridge;
      const skin=1.08*arm+.92*grain+.8*ripple+1.1*ridge;
      p.px(-d,y,ink(min(8.1-6.7*t,edge*1.65+.1,max(core,skin))));
    }
    if(d%6===0&&d<66)p.glow(-d,0,17-10*t,fireInk[3],.36*(1-t)*ease(0,16,travel-d));
  }
  return f;
}

// Blend only the rear contact of the composite. Keep the approved orb frames
// immutable. In flight turn the protruding tips toward the recent path while
// leaving the circular body, the front edge and its white core in place.
export function joinFlow(wake,{body,surface},path){
  const {tilt,wind,backX,backY}=plumeMotion(path);
  const bx=wind?backX:-1,by=wind?backY:0;
  const target=Math.atan2(-bx,by)-PI;
  const rotate=wind*(target+.52-tilt);
  const c=cos(rotate),s=sin(rotate);
  const out=withOrb(wake,wind?body:surface);
  for(let y=-27;y<=27;y++)for(let x=-27;x<=27;x++){
    const i=(72+y)*width+88+x;
    if(wind&&!body.color[i]){
      const j=(72+round(c*y-s*x))*width+88+round(c*x+s*y);
      if(surface.color[j]&&!body.color[j]&&!wake.color[i]){
        out.color[i]=surface.color[j];
        out.light[i]=0;
      }
    }
    const distance=x*bx+y*by;
    if(distance<=6||!wake.color[i]||!body.color[i])continue;
    const tone=tones.get(body.color[i]),flame=tones.get(wake.color[i]);
    const heat=ease(6,14,distance)*ease(10,14,hypot(x,y));
    if(flame>tone)out.color[i]=ink(tone+heat*(flame-tone)*.93);
  }
  return out;
}

const pairs={shape:['first','shape'],flow:['shape','flow'],finish:['flow','second'],compare:['first','second']};

export function secondWake(trail,clock,travel){
  const {path,bends}=bendProfile(trail.path);
  return follow(taperedStrip(trail,clock,{travel,bends}),{...trail,path,length:reach});
}

export function secondFireTrailStudy(seed=53,route='normal'){
  const {length,point,partsAt}=fireTrailSource(seed,route);
  const cache=new Map();
  // Keep the distance travelled even after the oldest path samples expire.
  // In the static study the four-pixel phase still loops every 36 frames.
  const distance=[0];
  for(let n=1;n<length;n++){
    const a=point(n-1),b=point(n);
    distance.push(distance[n-1]+(b?Math.hypot(b.x-a.x,b.y-a.y):4));
  }
  function read(n,axis='trail2',head=false,step='compare'){
    if(axis!=='trail2'||!Number.isInteger(n)||n<0||n>=length||!Object.hasOwn(pairs,step))
      throw RangeError('Outside second fire trail study');
    if(![false,'flow','original'].includes(head))throw RangeError('Unknown fire orb');
    if(!cache.has(n))cache.set(n,{heads:{}});
    const sample=cache.get(n);
    const {trail,orb}=partsAt(n);
    function paint(stage){
      if(!trail)return createFrame(width,height);
      if(stage==='first')return follow(firstFireStrip(trail),trail);
      const clock=stage==='shape'?n:distance[n]/4;
      if(stage==='second')return secondWake(trail,clock,route==='solo'?Infinity:distance[n]);
      return follow(taperedStrip(trail,clock),trail);
    }
    return pairs[step].map(stage=>{
      const bare=sample[stage]??=paint(stage);
      if(!head)return bare;
      if(sample[stage+head])return sample[stage+head];
      const path=route==='solo'?null:trail?.path??[];
      if(head==='original')return sample[stage+head]=withOrb(bare,sample.heads.original??=render(orb));
      const flow=sample.heads.flow??=drawFlowOrb(orb,path);
      return sample[stage+head]=stage==='second'&&trail?
        joinFlow(bare,flow,path):withOrb(bare,flow.surface);
    });
  }
  return {read,point,length,route};
}
