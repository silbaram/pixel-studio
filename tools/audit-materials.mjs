// Rebuild the static, offline report. This command never changes upstream or any editor registry.
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {deflateSync} from 'node:zlib';
import {pngParts,pngScanlines} from '../src/core/png.js';
import {composite} from '../upstream/src/core/fx.js';
import {inventory,survey,repository,commit} from './material-audit/survey.mjs';
import {proofIds,prove} from './material-audit/proof.mjs';
import {classify} from './material-audit/classify.mjs';
import {materialSources} from '../src/effects/material-parts/index.js';

const site=new URL('../docs/material-audit/',import.meta.url);
const exportsDir=new URL('../artifacts/material-audit/',import.meta.url);
function annotate(effects){
  const byId=new Map(effects.map(r=>[r.id,r]));
  let category;
  for(const line of readFileSync(new URL('material-audit/candidates.txt',import.meta.url),'utf8').trim().split(/\r?\n/)){
    if(line.startsWith('[')){category=line.slice(1,-1);continue;}
    const [key,title,words]=line.trim().split('|');
    const item=byId.get(category+'/'+key);
    if(!item||item.title)throw Error('Unknown or duplicate candidate: '+line);
    item.title=title;
    item.candidates=words?.split(',')??[];
    if(!item.children.length&&item.candidates.length<2)throw Error('Missing candidate list: '+line);
  }
  for(const row of effects){
    if(!row.title)throw Error('Missing Korean label for '+row.id);
    if(row.children.length)row.candidates=row.children.map(id=>byId.get(id).title);
  }
}

function atlas(width,height){
  const rgba=Buffer.alloc(width*height*4);
  function put(frame,x,y,w=frame.w,h=frame.h){
    const pixels=new Uint8ClampedArray(frame.w*frame.h*4);
    composite(frame,pixels);
    const k=Math.min(w/frame.w,h/frame.h);
    const dw=Math.max(1,Math.round(frame.w*k)),dh=Math.max(1,Math.round(frame.h*k));
    x+=Math.floor((w-dw)/2);
    y+=Math.floor((h-dh)/2);
    for(let j=0;j<dh;j++){
      const sy=Math.floor((j+.5)*frame.h/dh);
      for(let i=0;i<dw;i++){
        const sx=Math.floor((i+.5)*frame.w/dw);
        const at=(sy*frame.w+sx)*4;
        rgba.set(pixels.subarray(at,at+4),((y+j)*width+x+i)*4);
      }
    }
  }
  return {put,png:()=>Buffer.concat(pngParts(width,height,deflateSync(pngScanlines(width,height,rgba),{level:9})))};
}

const effects=inventory();
annotate(effects);
const counts=list=>Object.fromEntries([...new Set(list)].sort().map(key=>[key,list.filter(k=>k===key).length]));
const tile={width:160,height:96,cols:12};
const previews=atlas(tile.width*tile.cols,tile.height*Math.ceil(effects.length/tile.cols));
const output=new Map();
for(const [i,item] of effects.entries()){
  const {stats,sample}=await survey(item);
  if(!stats.visible)throw Error('Empty original: '+item.id);
  item.stats=stats;
  item.thumbnail=i;
  previews.put(sample,(i%tile.cols)*tile.width,Math.floor(i/tile.cols)*tile.height,tile.width,tile.height);
  if(proofIds.includes(item.id)){
    const [w,h]=item.size;
    const cols=12,stride=Math.ceil(stats.frames/cols);
    const frames=atlas(w*cols,h*stride*(item.candidates.length+1));
    const proof=await prove(item.id,item.candidates,(frame,layer,index)=>{
      frames.put(frame,(index%cols)*w,(layer*stride+Math.floor(index/cols))*h);
    });
    const image=item.id.split('/')[1]+'.png';
    output.set(image,frames.png());
    item.proof={...proof,cols,stride,image};
  }
}

const libraries=new Map();
for(const row of effects)for(const {path,name,type,line,use} of row.helpers){
  if(!line)throw Error('Unresolved import: '+path+' '+name);
  const id=path+'#'+name;
  if(!libraries.has(id))libraries.set(id,{id,path,name,type,line,users:[]});
  libraries.get(id).users.push({id:row.id,line:use});
}
const helpers=[...libraries.values()].sort((a,b)=>b.users.length-a.users.length||a.id.localeCompare(b.id,'en'));
const additional=effects.filter(r=>!r.adapterId&&!r.children.length&&r.stats.kinds.length);
const summary={
  total:effects.length,categories:counts(effects.map(r=>r.category)),modes:counts(effects.map(r=>r.mode)),
  connected:effects.filter(r=>r.adapterId).length,actors:effects.filter(r=>r.actor).length,
  hashEvidence:counts(effects.map(r=>r.hashSource)),
  frames:effects.reduce((n,r)=>n+r.stats.frames,0),
  visibleEffects:effects.filter(r=>r.stats.visible).length,
  withLight:effects.filter(r=>r.stats.light).length,
  withParticles:effects.filter(r=>r.stats.kinds.length).length,
  unconnectedActors:effects.filter(r=>r.actor&&!r.adapterId).length,
  additional:additional.length,additionalWithoutActor:additional.filter(r=>!r.actor).length,
  additionalPairs:additional.reduce((n,r)=>n+r.stats.kinds.length,0),
  priorHarvest:effects.filter(r=>r.harvest?.status==='harvested').length,
  proposed:effects.filter(r=>r.mode!=='chain').reduce((n,r)=>n+r.candidates.length,0),
  verified:effects.flatMap(r=>r.proof?.layers??[]).length,
  compared:effects.reduce((n,r)=>n+(r.proof?.exact??0),0),
  helperSymbols:helpers.length,sharedSymbols:helpers.filter(h=>h.users.length>1).length,
  sharedFunctions:helpers.filter(h=>h.type==='function'&&h.users.length>1).length
};
const classification=await classify(effects);
summary.splitSources=Object.fromEntries(materialSources.map(s=>[s.id,s.parts.length]));
const report={schema:'pixel-studio/original-material-audit@1',repository,commit,summary,tile,helpers,effects,classification};
output.set('previews.png',previews.png());
output.set('data.js','// Generated by node tools/audit-materials.mjs\nwindow.materialAudit = '+JSON.stringify(report)+';\n');
mkdirSync(site,{recursive:true});
for(const [path,content] of output)writeFileSync(new URL(path,site),content);
mkdirSync(exportsDir,{recursive:true});
writeFileSync(new URL('report.json',exportsDir),JSON.stringify(report,null,2)+'\n');
writeFileSync(new URL('classification.json',exportsDir),JSON.stringify({repository,commit,...classification},null,2)+'\n');
console.log(JSON.stringify({...summary,classification:classification.stats},null,2));
