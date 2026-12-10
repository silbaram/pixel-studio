import assert from 'node:assert/strict';
import {mkdir,writeFile,readFile} from 'node:fs/promises';
import {posix} from 'node:path';
import {createProject,buildAtlas,composeProjects,renderProject,validateProject} from '../src/core/index.js';
import {buildExportPackage} from '../studio/export/export-package.js';
import {zipBlob} from '../studio/export/download.js';
import {encodePNG} from '../tools/png.mjs';
const client={atlas:async(project,options)=>buildAtlas(project,options)},pngEncoder=async atlas=>new Blob([encodePNG(atlas.width,atlas.height,atlas.rgba)],{type:'image/png'});
const project=createProject('electric-impact');project.loop=true;project.layers.sparks={x:3,y:-2,timeOffset:.05,timeScale:1.1};project.layerOrder=['flash','halo','fracture','sparks'];const original=JSON.stringify(project),progress=[];
const result=await buildExportPackage(project,{kind:'event-kit',columns:6,padding:1,client,pngEncoder,onProgress:message=>progress.push(message)});assert.equal(JSON.stringify(project),original,'Export cannot mutate workspace');assert.equal(result.summary.pngCount,9);assert.equal(progress.length,9);
const kit=JSON.parse(result.entries['event-kit.ferrum.json']);assert.deepEqual(Object.keys(kit.assets),['body','trail','impact']);
for(const [role,bundle] of Object.entries(kit.assets)){assert.ok(result.entries[bundle.texture.image],`Missing ${role} texture`);assert.equal(bundle.eventRole.role,role);assert.equal(bundle.components.visual.animationSet.clips[0].loop,role==='body');}
assert.deepEqual(JSON.parse(result.entries[`impact/${project.id}.vfx.json`]).layerOrder,project.layerOrder);
for(const [name,content] of Object.entries(result.entries))if(name.endsWith('.json')&&name.includes('.composite.'))assert.match(JSON.parse(content).meta.vfx.sourceSha256,/^[0-9a-f]{64}$/);
for (const [name,source] of Object.entries({
  'LICENSE.txt':'LICENSE','third-party/pixelfx-LICENSE.txt':'vendor/pixelfx/LICENSE',
  'third-party/pixelfx-NOTICE.md':'vendor/pixelfx/NOTICE.md','third-party/pixelfx-UPSTREAM.md':'vendor/pixelfx/UPSTREAM.md'
})) assert.equal(result.entries[name],await readFile(new URL('../'+source,import.meta.url),'utf8'));
for (const [name,text] of Object.entries(result.entries).filter(([name])=>name.endsWith('.composite.json'))){
  const notice=JSON.parse(text).meta.vfx.renderer.notice;
  assert.ok(result.entries[posix.join(posix.dirname(name),notice)],name+' renderer notice resolves');
}
assert.ok(result.entries['GAME-USE-KO.txt'].includes('pivot'));
const runtimeNames=Object.keys(result.entries).filter(name=>name.startsWith('vfx-runtime/'));assert.equal(runtimeNames.length,3);
for(const name of runtimeNames)for(const [,dependency]of result.entries[name].split('\n')[0].matchAll(/from\s*['"]([^'"]+)['"]/g))if(dependency.startsWith('.'))assert.ok(result.entries[posix.normalize(posix.join(posix.dirname(name),dependency))],`${name} dependency ${dependency} missing`);
const zip=await zipBlob(result.entries);await mkdir(new URL('../artifacts',import.meta.url),{recursive:true});await writeFile(new URL('../artifacts/ui-event-kit.zip',import.meta.url),new Uint8Array(await zip.arrayBuffer()));
const fixture=new URL('../artifacts/ui-export-fixture/',import.meta.url);for(const name of runtimeNames){const target=new URL(name,fixture);await mkdir(new URL('.',target),{recursive:true});await writeFile(target,result.entries[name]);}
const {createVfxEventRuntime}=await import(new URL('vfx-runtime/core/event-runtime.js',fixture));const runtime=createVfxEventRuntime();runtime.dispatch({eventId:'export-test',type:'shot',entityId:1,generation:1,sequence:1,origin:'gameplay',x:1,y:2});assert.equal(runtime.snapshot().bodies.length,1);
const {createFerrumVfxEventAdapter}=await import(new URL('vfx-runtime/adapters/ferrum-events.js',fixture));assert.equal(typeof createFerrumVfxEventAdapter,'function');
const atlas=await buildExportPackage(project,{kind:'atlas',pass:'light',client,pngEncoder});assert.equal(atlas.summary.pngCount,1);assert.ok(atlas.entries[`${project.id}.light.png`]);assert.ok(!atlas.entries['event-kit.ferrum.json']);
const encoded=atlas.entries[`${project.id}.light.png`];
const cachedClient={atlas:async(p,options)=>({...buildAtlas(p,options),png:new Blob()})};
const explicit=await buildExportPackage(project,{pass:'light',client:cachedClient,pngEncoder:()=>encoded,includePreview:true});
assert.equal(explicit.entries[`${project.id}.light.png`],encoded);
assert.equal(explicit.preview.png,encoded);
await assert.rejects(buildExportPackage(project,{client:{atlasPng:client.atlas}}),/did not produce a PNG/);
const single=await buildExportPackage(project,{kind:'ferrum',client,pngEncoder});assert.equal(single.summary.pngCount,3);assert.ok(single.entries[`${project.id}.ferrum.json`]);assert.ok(single.entries['vfx-runtime/adapters/ferrum-events.js']);
const collision=createProject('electric-impact');collision.id='azure-flight-body';const safe=await buildExportPackage(collision,{kind:'event-kit',client,pngEncoder});const safeKit=JSON.parse(safe.entries['event-kit.ferrum.json']);assert.notEqual(safeKit.assets.body.texture.id,safeKit.assets.impact.texture.id);assert.notEqual(safeKit.assets.body.texture.image,safeKit.assets.impact.texture.image);
// Editable child and group tracks must survive the exact browser package builder.
const child=createProject('azure-slash');child.layers.blade={tracks:{opacity:[{time:0,value:1},{time:child.duration,value:0,easing:'ease-out'}]}};
const composition=composeProjects([{id:'arc',project:child,tracks:{x:[{time:0,value:-20,easing:[.25,.1,.25,1]},{time:1.2,value:20}]}},{id:'impact',project:createProject('electric-impact'),start:.2}],{id:'keyframed-mix',width:256,height:192,duration:1.4,fps:15});
const compositionBefore=JSON.stringify(composition),composed=await buildExportPackage(composition,{kind:'ferrum',client,pngEncoder});assert.equal(JSON.stringify(composition),compositionBefore);assert.equal(composed.summary.pngCount,3);
const restored=JSON.parse(composed.entries[`${composition.id}.vfx.json`]);validateProject(restored);assert.deepEqual(restored,composition);for(const t of [0,.2,.7,1.2])assert.deepEqual(renderProject(restored,t).rgba,renderProject(composition,t).rgba);
for(const guide of ['FERRUM','AUTHORING','EVENTS','AI-WORKFLOW'])assert.equal(composed.entries[`docs/${guide}.md`],await readFile(new URL(`../docs/${guide}.md`,import.meta.url),'utf8'),`${guide} offline guide is current`);
console.log(`PASS: event kit nine actual PNGs, three roles, independent paths, loop policy, source hashes, editable transforms, three loadable runtime modules, regular atlas/effect packages, collision-safe role namespaces, immutable input, keyframed composition roundtrip/pixel parity, and current offline guides. Archive: artifacts/ui-event-kit.zip (${zip.size} bytes). Browser PNG encoder/download not tested.`);
