// Offline audit only. Use the checked-in pixelfx implementation, including the actor
// defaults and the native 120 Hz simulation steps. No user projects are executed.
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {posix} from 'node:path';
import {upstreamInventory} from '../../src/effects/upstream-inventory.js';
import {upstreamBundles} from '../../src/effects/upstream-bundles.js';
import {particleHarvestReport} from '../../src/effects/particle-lab-data.js';
import {P,B,Particles,Bits,Lights,Blazes} from '../../upstream/src/core/sim.js';
import {createFx,createFrame,clearFrame} from '../../upstream/src/core/fx.js';

export const root=new URL('../../upstream/',import.meta.url);
const raw=path=>readFileSync(new URL(path,root),'utf8');
export const {repository,commit,files}=JSON.parse(raw('SHA256-MANIFEST.json'));
const bundles=new Map(upstreamBundles.map(b=>[b.provenance.path,b]));
const previous=new Map(particleHarvestReport.coverage.map(item=>[item.path,item]));
const symbols=new Map();

// One shared symbol is identified by BOTH module and name. For example, the
// fire and lightning libraries both export "spark" with different draw code.
function helperIndex(path){
  if(!symbols.has(path)){
    const lines=raw(path).split('\n');
    const index={};
    for(const [i,line] of lines.entries()){
      const m=/^export (class|function|const) (\w+)/.exec(line);
      if(m)index[m[2]]={line:i+1,type:m[1]};
      // Some modules export aliases, multiple constants or a name list.
      if(line.startsWith('export const ')){
        for(const [,name] of line.matchAll(/,\s*([A-Z][A-Z0-9_]*)\s*=/g))index[name]={line:i+1,type:'const'};
      }
    }
    symbols.set(path,index);
  }
  return symbols.get(path);
}

export function inspectSource(item){
  const {id,sourcePath,sourceUrl,name,description,category,adapterId,actorMetadata,defaults,size,origin,duration,fps,loop}=item;
  if(!/^[a-z0-9-]+\/[a-z0-9-]+$/.test(id)||sourcePath!=='src/fx/'+id+'.js'||
     sourceUrl!==repository+'/blob/'+commit+'/'+sourcePath)throw Error('Unknown source path: '+id);
  const bytes=readFileSync(new URL(sourcePath,root));
  const sha256=createHash('sha256').update(bytes).digest('hex');
  // The survey keeps which originals were connected when it was made. What was connected since has the same pinned source and no other entry here.
  const connected=bundles.get(sourcePath),bundle=adapterId?connected:undefined;
  if((bundle?.id??null)!==adapterId || (connected && (connected.provenance.commit!==commit ||
      connected.provenance.hashes[sourcePath]!==sha256)) || (files[sourcePath]&&files[sourcePath]!==sha256))
    throw Error('Source/adapter mismatch: '+id);
  const text=bytes.toString('utf8');
  const helpers=[],children=[],core=[],painter={},local=[];
  const lines=text.replace(/\/\*[\s\S]*?\*\//g,block=>block.replace(/[^\n]/g,' '))
    .split('\n').map(line=>line.replace(/\/\/.*$/,''));
  for(const [i,line] of lines.entries()){
    const match=/^import (.+?) from "([^"]+)";/.exec(line);
    if(match){
      const path=posix.join(posix.dirname(sourcePath),match[2]);
      if(match[1].startsWith('* as ')){
        children.push(path.slice('src/fx/'.length,-3));
        continue;
      }
      for(const symbol of match[1].slice(1,-1).split(',')){
        const [name,alias=name]=symbol.trim().split(/\s+as\s+/);
        if(!name)continue;
        if(path==='src/core/index.js'){core.push(name);continue;}
        if(!path.endsWith('/_lib.js'))throw Error('Unhandled library: '+path);
        const refs=new RegExp('\\b'+alias+'\\b');
        const first=lines.findIndex((l,j)=>j!==i&&refs.test(l));
        helpers.push({path,name,...helperIndex(path)[name],use:first<0?null:first+1});
      }
    }else if(line.startsWith('import '))throw Error('Unhandled import in '+id);
    const fn=/^(?:export )?function (\w+)\(/.exec(line);
    if(fn&&!['draw','drawBack','create'].includes(fn[1]))local.push({name:fn[1],line:i+1});
    for(const [,method] of line.matchAll(/\bp0?\.(\w+)\s*\(/g))painter[method]??=i+1;
  }
  const mode=children.length?'chain':/^export function create\(/m.test(text)?'simulation':'draw';
  const harvest=previous.get(sourcePath);
  return {id,name,description,category,sourcePath,sourceUrl,sha256,hashSource:bundle?'bundle':files[sourcePath]?'manifest':'snapshot',
    adapterId,actor:actorMetadata,mode,children,helpers,core,local,painter,options:Object.keys(defaults),
    size,origin,duration,fps,loop,harvest:harvest?{status:harvest.status,kinds:harvest.kinds}:null};
}

export function inventory(){
  const items=upstreamInventory.map(inspectSource);
  const ids=new Set(items.map(r=>r.id));
  if(ids.size!==items.length)throw Error('Duplicate original ID');
  for(const item of items)for(const child of item.children)if(!ids.has(child))throw Error('Unknown child: '+child);
  return items;
}

export function frameFor(meta){
  return createFrame(...meta.size,-meta.origin[0],-meta.origin[1]);
}
export const frameCount=meta=>Math.ceil(meta.duration*meta.fps-1e-9);

export function measure(frame){
  let ink=0,lit=0,visible=0,energy=0;
  for(let i=0;i<frame.color.length;i++){
    const alpha=frame.color[i]>>>24, rgb=frame.light[i]&0xffffff;
    if(!alpha&&!rgb)continue;
    if(alpha)ink++;
    if(rgb)lit++;
    visible++;
    energy+=alpha+Math.max(rgb&255,(rgb>>>8)&255,(rgb>>>16)&255);
  }
  return {ink,lit,visible,energy};
}

const kinds=table=>Object.fromEntries(Object.entries(table).map(([k,v])=>[v,k.toLowerCase()]));
const particle=kinds(P),bit=kinds(B);

// These synchronous hooks count actual native emission requests, including
// secondary smoke and children of a chain. They never replace a draw method.
export function observeSpawns(fn){
  const calls={};
  const hooks=[
    [Particles.prototype,'spawn',k=>particle[k]],
    [Bits.prototype,'add',b=>bit[b.kind??0]],
    [Lights.prototype,'add',()=> 'light'],
    [Blazes.prototype,'add',()=> 'blaze']
  ];
  const restore=[];
  try{
    for(const [obj,key,identify] of hooks){
      const original=obj[key];
      restore.push(()=>{obj[key]=original;});
      obj[key]=function(...args){
        const kind=identify(args[0]);
        if(!kind)throw Error('Unrecognized spawn in '+key);
        calls[kind]=(calls[kind]??0)+1;
        return original.apply(this,args);
      };
    }
    fn();
  }finally{for(const reset of restore)reset();}
  return calls;
}

export async function survey(item){
  const mod=await import(new URL(item.sourcePath,root));
  const meta=mod.meta;
  for(const key of ['size','origin','duration','fps','loop']){
    if(JSON.stringify(item[key])!==JSON.stringify(meta[key]))throw Error(item.id+' stale '+key);
  }
  const frame=frameFor(meta);
  const stats={frames:frameCount(meta),visible:0,ink:0,light:0,peak:0,first:null,last:null};
  let best=-1,sample;
  stats.spawns=observeSpawns(()=>{
    const instance=createFx(mod);
    for(let i=0;i<stats.frames;i++){
      if(i)instance.update(1/meta.fps);
      instance.draw(clearFrame(frame));
      const m=measure(frame);
      if(m.visible){stats.visible++;stats.first??=i;stats.last=i;}
      if(m.ink)stats.ink++;
      if(m.lit)stats.light++;
      if(m.energy>best){best=m.energy;stats.peak=i;sample=structuredClone(frame);}
    }
  });
  stats.kinds=Object.keys(stats.spawns).filter(k=>!['light','blaze'].includes(k));
  return {stats,sample};
}
