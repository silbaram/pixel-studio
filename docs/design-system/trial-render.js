import {createFx,createFrame,clearFrame} from '../../upstream/src/core/fx.js';
import * as smoke from '../../upstream/src/fx/explosions/smoke-bomb.js';
import * as ice from '../../upstream/src/fx/ice/ice-spikes.js';
import * as strike from '../../upstream/src/fx/lightning/lightning-strike.js';
import * as smokeProbe from '../../tools/material-research/smoke-probe-source.js';
import * as iceProbe from '../../tools/material-research/ice-probe-source.js';
import * as strikeProbe from '../../tools/material-research/strike-probe-source.js';
import {measureFlash} from './rule-timing.js';
import {fps,materials,seeds} from './trial-cases.js';

const sources={smoke,ice,strike},probes={smoke:smokeProbe,ice:iceProbe,strike:strikeProbe};

// Only one buffer per live reader. Rebuild on a backward seek so jumping,
// playing and revisiting a frame consume the identical native random stream.
function reader(mod,seed,options={}){
  const {size,origin}=mod.meta;
  const frame=createFrame(...size,-origin[0],-origin[1]);
  let fx,index=-1;
  return (n,draw=true)=>{
    if(index<0||n<index){fx=createFx(mod,{...options,seed});index=0}
    while(index<n){fx.update(1/fps);index++}
    if(draw)fx.draw(clearFrame(frame));
    return frame;
  };
}

// Scale the existing nonzero RGB channels to a total with saturation.
// Solve the capped scale on a 256-bin histogram, then diffuse only the
// rounding remainder. Never shift the peak or introduce light outside it.
function scaleLight(light,target){
  const hist=new Uint32Array(256);
  for(const c of light){hist[c&255]++;hist[(c>>>8)&255]++;hist[(c>>>16)&255]++}
  let total=0,remaining=target;
  for(let i=1;i<=255;i++)total+=hist[i]*i;
  for(let i=255;i>0&&i*remaining>255*total;i--){
    remaining-=255*hist[i];
    total-=i*hist[i];
  }
  if(remaining>0&&!total)throw Error('Light target exceeds the active support');
  const factor=total?remaining/total:0;
  let carry=0;
  function channel(v){
    if(!v)return 0;
    const exact=Math.min(255,v*factor)+carry;
    const out=Math.round(exact);
    carry=exact-out;
    return out;
  }
  for(let i=0;i<light.length;i++){
    const c=light[i];
    light[i]=(c&0xff000000)|channel(c&255)|(channel((c>>>8)&255)<<8)|(channel((c>>>16)&255)<<16);
  }
}

function flashTrial(trial,seed){
  const {peak,end}=materials[trial.key],read=reader(sources[trial.key],seed);
  const window=[];
  for(let n=peak;n<=end;n++){
    const f=read(n);
    window.push({light:f.light.slice(),rgb:measureFlash(f).rgb});
  }
  const max=window[0],last=window.at(-1);
  const energy={first:peak,last:end,native:0,variant:0};
  for(const [i,sample] of window.entries()){
    energy.native+=sample.rgb;
    if(trial.id==='peak'){
      if(i===1||i===2)scaleLight(sample.light,max.rgb);
    }else if(i>0&&i<end-peak){
      scaleLight(sample.light,Math.round(max.rgb+(last.rgb-max.rgb)*i/(end-peak)));
    }
    energy.variant+=measureFlash({light:sample.light,color:[]}).rgb;
  }
  return {energy,draw:(n,base)=>({...base,light:window[n-peak]?.light??base.light})};
}

function experiment(trial,seed,options){
  const {key,id}=trial;
  if(trial.timing)return flashTrial(trial,seed);
  if(key==='smoke'&&id==='hold'){
    // Repaint both lobe passes around the *current* canister, without
    // delaying the fuse, pop, drifting wisps, hit or actor ordering.
    const bridge={},body=reader(smokeProbe,seed,{bridge}),scene=reader(smokeProbe,seed,{held:bridge});
    return {draw(n){
      const start=n>=84?84:n>=41?41:n;
      body(n-(n-start)%options.hold,false);
      return scene(n);
    }};
  }
  const draw=reader(probes[key],seed,options);
  if(key==='strike')return {draw:(n,base)=>({...draw(n),light:base.light})};
  return {draw};
}

export function createTrial(trial,seed=5){
  if(!seeds.includes(seed))throw RangeError('Unknown seed');
  const source=sources[trial.key],original=reader(source,seed);
  const variants=trial.options.map(({options})=>experiment(trial,seed,options));
  return {
    meta:source.meta,energy:variants[0].energy,
    read(n){
      if(!Number.isInteger(n)||n<0||n>=materials[trial.key].length)throw RangeError('Invalid frame');
      const base=original(n);
      return [base,...variants.map(v=>v.draw(n,base))];
    }
  };
}
