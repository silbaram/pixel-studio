import {mkdir,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {particleCatalog,particleHarvestReport,createParticleLabDocument,createParticleLabEmitter,createParticleLabProject,serializeParticleLabDocument} from '../src/effects/particle-lab.js';
import {particleCompositionExamples,createParticleComposition} from '../src/effects/particle-compositions.js';
import {renderProject,compileProject} from '../src/core/runtime.js';
import {encodePNG} from './png.mjs';
import {exportParticleRecipe} from '../src/core/particle-recipe.js';
const base=new URL('../artifacts/particle-preview/',import.meta.url);
await mkdir(base,{recursive:true});
for(const d of ['examples','materials','frames','profiles'])await mkdir(new URL(d+'/',base),{recursive:true});
const checks=[];
for(const example of particleCompositionExamples){const doc=createParticleComposition(example.id),project=createParticleLabProject(doc),compiled=compileProject(project),stats=[];
 await writeFile(new URL('examples/'+example.id+'.particles.json',base),serializeParticleLabDocument(doc));
 await writeFile(new URL('examples/'+example.id+'.vfx.json',base),JSON.stringify(project,null,2));
 const {recipe,handoff}=exportParticleRecipe(doc);await writeFile(new URL('examples/'+example.id+'.skill.json',base),JSON.stringify(recipe,null,2));await writeFile(new URL('examples/'+example.id+'.handoff.json',base),JSON.stringify(handoff,null,2));
 for(let i=0;i<96;i++){const t=i/24,result=renderProject(project,t,{compiled,background:'#111625'});if(t<project.duration)stats.push({t,clipped:result.stats.clipped,edge:result.stats.edgePixels,pixels:result.stats.colorPixels+result.stats.lightPixels});await writeFile(new URL(`frames/${example.id}-${String(i).padStart(3,'0')}.png`,base),encodePNG(result.width,result.height,result.rgba));}
 const frame=renderProject(project,Math.min(.5,project.duration/2),{compiled});await writeFile(new URL('examples/'+example.id+'.png',base),encodePNG(frame.width,frame.height,frame.rgba));
 checks.push({id:example.id,duration:project.duration,frames:stats.length,nonblankFrames:stats.filter(s=>s.pixels>0).length,clippedFrames:stats.filter(s=>s.clipped).length,maxEdgePixels:Math.max(...stats.map(s=>s.edge)),sha256:createHash('sha256').update(project.source).digest('hex')});
}
for(const preset of particleCatalog){const doc=createParticleLabDocument();doc.width=doc.height=256;doc.fps=20;doc.emitters=[createParticleLabEmitter(preset.id)];const p=createParticleLabProject(doc),c=compileProject(p);const samples=[.12,.28,.5,.8,1.15].filter(t=>t<p.duration).map(t=>({t,result:renderProject(p,t,{compiled:c})}));samples.sort((a,b)=>(b.result.stats.colorPixels+b.result.stats.lightPixels)-(a.result.stats.colorPixels+a.result.stats.lightPixels));const sample=samples[0];if(!sample)throw Error(preset.id+' missing sample');await writeFile(new URL('profiles/'+preset.id+'.png',base),encodePNG(256,256,sample.result.rgba));if(preset.origin.type==='material')await writeFile(new URL('materials/'+preset.kind+'.png',base),encodePNG(256,256,sample.result.rgba));}
await writeFile(new URL('showcase-report.json',base),JSON.stringify({examples:checks,materialCount:particleCatalog.filter(p=>p.origin.type==='material').length,profileCount:particleCatalog.length,harvest:particleHarvestReport},null,2));
await writeFile(new URL('catalog.json',base),JSON.stringify(particleCatalog.map(p=>({id:p.id,label:p.label,category:p.category,kind:p.kind,originType:p.origin.type,source:p.origin.path,observedSpawns:p.origin.observedSpawnCount})),null,2));
console.log(JSON.stringify({examples:checks,profiles:particleCatalog.length},null,2));
