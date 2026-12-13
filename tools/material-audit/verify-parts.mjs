import {clearFrame,createFx} from '../../upstream/src/core/fx.js';
import {createParts,createPart,materialFrame,materialSources} from '../../src/effects/material-parts/index.js';
import {root,frameCount,measure} from './survey.mjs';

const changes={
  'lightning/lightning-strike':{sparks:['#edf7ff','#38efb2','#12c3bd','#b90dec']},
  'explosions/big-explosion':{stone:'#73642a'},
  'fire/fireball':{radius:7,speed:93},
  'ice/ice-lance':{length:30},
  'impacts/hit-spark':{aim:-0.25,height:27}
};
const compare=(a,b,context)=>{
  for(const key of ['color','light']){
    if(!Buffer.from(a[key].buffer).equals(Buffer.from(b[key].buffer)))throw Error(context+' '+key+' mismatch');
  }
};

export async function verifyParts(source){
  const {id,meta,parts}=source;
  const original=await import(new URL('src/fx/'+id+'.js',root));
  const frames=frameCount(meta);
  const variants=[{},{seed:72},{seed:103,palette:['#23344b','#007c8d','#3affac','#fffef3'],...changes[id]}];
  const layers=parts.map(({key})=>({key,windows:[],peak:0,visible:0,exact:0}));
  const peaks=parts.map(()=>-1);
  const reference=materialFrame(id),mix=materialFrame(id),part=materialFrame(id);
  let exact=0;
  for(const [v,params] of variants.entries()){
    const ref=createFx(original,params),fx=createParts(id,params);
    const singles=parts.map(p=>p.solo?createPart(id,p.key,params):null);
    for(let i=0;i<frames;i++){
      if(i)for(const instance of [ref,fx,...singles])instance?.update(1/meta.fps);
      const context=id+' variant '+v+' frame '+i;
      ref.draw(clearFrame(reference));
      for(const [j,entry] of layers.entries()){
        const single=singles[j];
        if(v&&!single)continue;
        fx.select([entry.key]);
        fx.draw(clearFrame(mix));
        if(single){
          single.draw(clearFrame(part));
          compare(mix,part,context+' '+entry.key);
          entry.exact++;
        }
        if(!v){
          const {visible,energy}=measure(mix);
          if(visible){
            entry.visible++;
            const last=entry.windows.at(-1);
            if(last&&last[1]===i-1)last[1]=i;
            else entry.windows.push([i,i]);
            if(energy>peaks[j]){entry.peak=i;peaks[j]=energy;}
          }
        }
      }
      // Check both the empty selection and restoration after changing every
      // part on the same live state. Recompose in source order on both planes.
      fx.select([]);
      fx.draw(clearFrame(mix));
      compare(mix,clearFrame(part),context+' muted');
      fx.select();
      fx.draw(clearFrame(mix),'back');
      fx.draw(mix,'front');
      compare(reference,mix,context+' restored');
      exact++;
    }
  }
  for(const layer of layers)if(!layer.visible)throw Error('Empty material '+id+'#'+layer.key);
  const peak=layers.reduce((best,l,i)=>peaks[i]>best.value?{value:peaks[i],frame:l.peak}:best,{value:-1}).frame;
  return {frames,variants,exact,peak,layers};
}

export async function verifyAll(sources=materialSources){
  const results={};
  for(const source of sources)results[source.id]=await verifyParts(source);
  return results;
}
