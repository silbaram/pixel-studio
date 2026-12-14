import {createHash} from 'node:crypto';
import {createFx,clearFrame} from '../../upstream/src/core/fx.js';
import {frameCount,frameFor} from './survey.mjs';
import {isolate} from './proof.mjs';

// Only these three hash-checked local originals enter the probe. In contrast to
// the visibility switches, standalone draws do not run the other setup blocks.
const single={
  'fire/fireball':[6],
  'ice/ice-lance':[0,1,2,3,4,5],
  'impacts/hit-spark':[2,3]
};

async function standalone(id,index,{source,url,markers,original}){
  const start=source.indexOf(markers[index]);
  // The moving highlight is computed between the fletching and the spear.
  // Exclude it here just as the full reference hoists it outside the passes.
  const end=id==='ice/ice-lance'&&index===5?source.indexOf('  const pulse = -L '):
    index+1<markers.length?source.indexOf(markers[index+1]):source.lastIndexOf('    },');
  if(start<0||end<=start)throw Error('Invalid extraction boundary: '+id+' '+index);
  const draw=source.slice(start,end);
  const imports=source.split('\n').filter(l=>l.startsWith('import ')).join('\n')
    .replace(/from "(\..+?)"/g,(_,path)=>'from "'+new URL(path,url).href+'"');
  let body;
  if(id==='fire/fireball'){
    // No head motion, flame simulation, smoke or halo.
    body=`export function draw(p,t,o){
      const D=duration,S=o.seed,V=o.speed,H=hotFirst(fit(o.palette,9));
      const SPARKS=[H[1],H[2],H[4],H[5]],EMB=[H[1],H[2],H[4],H[6]];
      ${draw}
    }`;
  }else if(id==='ice/ice-lance'){
    // None of these passes requires the spear() function or its moving pulse.
    body=`export function draw(p,t,o){
      const C=fit(o.palette,8),D=duration,S=o.seed,L=o.length,ph=t/D;
      ${draw}
    }`;
  }else{
    // The pop uses the local time only. For the afterglow retain its own
    // light list, including the original three initial emission positions.
    const lights=index===3;
    const setup=source.slice(source.indexOf('  lights.add('),source.indexOf('  // a cone of sparks'));
    body=`export function create(o){
      const C=fit(o.palette,7),X=0,Y=-o.height,A=o.aim;
      ${lights?'const lights=new Lights();'+setup:''}
      let t=0;
      return {update(dt){t+=dt;${lights?'lights.update(dt);':''}},draw(p){
        ${draw}
      }};
    }`;
  }
  const text=imports+'\nconst duration='+original.meta.duration+';\n'+body;
  const module=await import('data:text/javascript;base64,'+Buffer.from(text).toString('base64'));
  return {meta:original.meta,...module};
}

function same(a,b){
  return ['color','light'].every(k=>Buffer.from(a[k].buffer).equals(Buffer.from(b[k].buffer)));
}

// One variable at a time. An unchanged frame under a probe is not proof that
// the variable can be discarded for all palettes, times or parameter ranges.
export async function probeLayers(id){
  const input=await isolate(id);
  const {mod,lines,original:{meta},alternate}=input;
  const palette=meta.options.palette.map((_,i)=>i%2?'#10eed2':'#7132da');
  const options={seed:72,palette,...alternate};
  if(id==='impacts/hit-spark')options.height=27;
  const variants=[{},{seed:103,...alternate},...Object.entries(options).map(([k,v])=>({[k]:v}))];
  const results=[];
  for(const [index,line] of lines.entries()){
    const minimal=single[id].includes(index)?await standalone(id,index,input):null;
    const base=[],changes={},digest=createHash('sha256');
    digest.update(JSON.stringify([meta.size,meta.origin,meta.fps,meta.duration]));
    let exact=0;
    for(const [v,params] of variants.entries()){
      const fx=createFx(mod,params);
      const reduced=minimal&&createFx(minimal,params);
      const ref=frameFor(meta),solo=frameFor(meta);
      let changed=0;
      for(let i=0;i<frameCount(meta);i++){
        if(i){fx.update(1/meta.fps);reduced?.update(1/meta.fps);}
        mod.select(index);
        fx.draw(clearFrame(ref));
        if(!v){
          base.push(structuredClone(ref));
          digest.update(ref.color).update(ref.light);
        }else if(!same(ref,base[i]))changed++;
        if(reduced){
          reduced.draw(clearFrame(solo));
          if(!same(ref,solo))throw Error('Independent draw mismatch '+id+' line '+line+' case '+v+' frame '+i);
          exact++;
        }
      }
      if(v>=2)changes[Object.keys(params)[0]]=changed;
    }
    results.push({line,changes,exact,signature:digest.digest('hex')});
  }
  return {options,variants:variants.length,results};
}
