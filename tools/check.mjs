import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {spawnSync} from 'node:child_process';
import {PRESETS,createProject,compileProject,renderProject,buildAtlas,frameSchedule,createFerrumBundle} from '../src/core/index.js';
const args=process.argv.slice(2),arg=(flag,fallback)=>args.includes(flag)?args[args.indexOf(flag)+1]:fallback;
if(arg('--project')&&!args.includes('--trust-source'))throw new Error('Review source before passing --project with --trust-source. Node execution is not sandboxed.');
if(!arg('--project')){const test=spawnSync(process.execPath,['--test','tests/runtime.test.mjs','tests/worker.test.mjs','tests/events.test.mjs','tests/delivery.test.mjs','tests/animation.test.mjs','tests/composition.test.mjs','tests/candidate.test.mjs','tests/contact.test.mjs','tests/recipe.test.mjs','tests/recipe-cues.test.mjs','tests/particle-modules.test.mjs','tests/skeleton.test.mjs'],{stdio:'inherit',cwd:new URL('..',import.meta.url)});if(test.status!==0)process.exit(test.status??1);}
const projects=arg('--project')?[JSON.parse(await readFile(arg('--project'),'utf8'))]:PRESETS.map(p=>createProject(p.id));
const report={schema:'vfx-studio/qa@1',runtime:process.version,checks:[],limitations:['Metrics and repeatability do not replace visual review.','Browser behavior, Ferrum runtime rendering and true additive integration require separate evidence.']};
let failed=false;
for(const project of projects){
 const compiled=compileProject(project),schedule=frameSchedule(project),frames=[];let stable=true,clipped=0,nonempty=0;
 for(const {time} of schedule){const a=renderProject(project,time,{compiled}),b=renderProject(project,time),ha=createHash('sha256').update(a.rgba).digest('hex'),hb=createHash('sha256').update(b.rgba).digest('hex');if(ha!==hb)stable=false;if(a.stats.clipped)clipped++;if(a.stats.bounds)nonempty++;frames.push({time,sha256:ha,bounds:a.stats.bounds});}
 const atlas=buildAtlas(project),ferrum=createFerrumBundle(atlas),ok=stable&&clipped===0&&nonempty>0;
 report.checks.push({project:project.id,passed:ok,sourceSha256:createHash('sha256').update(project.source).digest('hex'),deterministic:stable,clippedFrames:clipped,nonemptyFrames:nonempty,frameCount:frames.length,durationMs:atlas.metadata.frames.reduce((n,f)=>n+f.duration,0),atlas:{width:atlas.width,height:atlas.height,rgbaBytes:atlas.rgba.byteLength},ferrumClipFrames:ferrum.components.visual.animationSet.clips[0].frames.length,frames});
 if(!ok)failed=true;
}
const path=arg('--out','artifacts/qa-report.json');await mkdir(new URL('../artifacts',import.meta.url),{recursive:true});await writeFile(path,JSON.stringify(report,null,2));console.log(JSON.stringify({passed:!failed,report:path,checks:report.checks.map(({frames,...rest})=>rest)},null,2));if(failed)process.exit(1);
