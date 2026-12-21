import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile,writeFile,mkdir,mkdtemp,rm,stat} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join,dirname} from 'node:path';
import {spawnSync} from 'node:child_process';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {consumerRuntimeFiles} from '../studio/export/export-runtime.js';
import {createProject,createSkeletonProject,createEventProjects,buildAtlas,createFerrumBundle,ferrumUsageSource} from '../src/core/index.js';
import {decodePNG} from './png-fixture.mjs';

test('Windows launcher runs outside the project root with current-directory lookup disabled', {
  skip: process.platform !== 'win32'
}, () => {
  const result=spawnSync(process.execPath,['../qa/test-launcher.mjs'],{
    cwd:new URL('.',import.meta.url),
    env:{...process.env,NoDefaultCurrentDirectoryInExePath:'1'},
    windowsHide:true,encoding:'utf8'
  });
  assert.ifError(result.error);
  assert.equal(result.status,0,result.stderr);
  assert.match(result.stdout,/PASS 01-START-WINDOWS\.cmd/);
});

test('combat example ships the current exported frames and timing for each game sprite',async()=>{
  const directory=new URL('../studio/combat/assets/',import.meta.url);
  const rig=JSON.parse(await readFile(new URL('../docs/examples/sword-swing.skeleton.json',import.meta.url)));
  for(const project of [createProject('ice-pillar-burst'),...Object.values(createEventProjects()),createSkeletonProject(rig)]){
    const atlas=buildAtlas(project);
    const metadata=JSON.parse(await readFile(new URL(project.id+'.composite.json',directory)));
    assert.deepEqual(metadata,JSON.parse(JSON.stringify(atlas.metadata)),project.id);
    const png=decodePNG(await readFile(new URL(metadata.meta.image,directory)));
    assert.deepEqual([png.width,png.height],[atlas.width,atlas.height]);
    assert.ok(png.rgba.equals(Buffer.from(atlas.rgba.buffer)),project.id);
  }
});
test('consumer ZIP runtime sources exactly match executable modules',async()=>{for(const [out,source] of Object.entries(consumerRuntimeFiles()))assert.equal(source,await readFile(new URL('../src/'+out.replace('vfx-runtime/',''),import.meta.url),'utf8'));});
test('role event kit produces separate loop body, detached trail and edited impact assets',()=>{const impact=createProject();impact.duration=1.6;const projects=createEventProjects(impact);assert.equal(projects.body.loop,true);assert.equal(projects.trail.loop,false);assert.equal(projects.impact.duration,1.6);for(const project of Object.values(projects)){const atlas=buildAtlas(project);assert.equal(atlas.stats.clippedFrames,0);assert.ok(atlas.stats.frameCount>1);}});

test('delivered helper imports and drives events without a Studio dependency',async t=>{
  const dir=await mkdtemp(join(tmpdir(),'vfx-consumer-'));
  t.after(()=>rm(dir,{recursive:true,force:true}));
  await writeFile(join(dir,'package.json'),'{"type":"module"}');
  for(const [path,source] of Object.entries(consumerRuntimeFiles())){
    await mkdir(dirname(join(dir,path)),{recursive:true});
    await writeFile(join(dir,path),source);
  }
  await writeFile(join(dir,'ferrum-integration.js'),ferrumUsageSource());
  const {installVfxPresentation}=await import(pathToFileURL(join(dir,'ferrum-integration.js')));
  const projects=createEventProjects();
  const assets=Object.fromEntries(Object.entries(projects).map(([role,p])=>[
    role,createFerrumBundle(buildAtlas(p),{role,nominalLength:role==='trail'?84:undefined})
  ]));
  let serial=0,stopped=0;
  const controller=installVfxPresentation({
    engine:{
      despawnPhysicsEntity(){stopped++;return true;},
      setPhysicsBodyPosition(){return true;},
      setPhysicsBodyRotation(){return true;}
    },
    createDataSceneRuntimeTarget:()=>({spawnSceneInstance:()=>({entityId:++serial,entityGeneration:1})}),
    kit:{assets},textureId:()=>1,dataSceneActive:true
  });
  controller.dispatch({eventId:'s',type:'shot',entityId:1,generation:1,sequence:0,origin:'gameplay',x:1,y:2});
  controller.dispatch({eventId:'h',type:'hit',entityId:1,generation:1,sequence:1,origin:'gameplay',confirmed:true});
  assert.equal(controller.snapshot().impacts.length,1);
  assert.equal(controller.snapshot().bodies.length,0);
  assert.equal(stopped,1);
  controller.dispose();
  assert.equal(controller.size,0);
});

test('CLI rejects invalid project ids and seeds before creating any output directory',async t=>{
  const dir=await mkdtemp(join(tmpdir(),'vfx-invalid-'));
  t.after(()=>rm(dir,{recursive:true,force:true}));
  const path=join(dir,'input.json'),out=join(dir,'output');
  const p=createProject();
  p.id='../escaped';
  await writeFile(path,JSON.stringify(p));
  const cli=fileURLToPath(new URL('../tools/render.mjs',import.meta.url));
  const args=[cli,'--project',path,'--trust-source'];
  let r=spawnSync(process.execPath,[...args,'--out',out],{stdio:'ignore'});
  assert.ifError(r.error);
  assert.equal(r.status,1);
  await assert.rejects(stat(out));
  p.id='valid';
  await writeFile(path,JSON.stringify(p));
  r=spawnSync(process.execPath,[...args,'--seed','NaN','--out',out],{stdio:'ignore'});
  assert.ifError(r.error);
  assert.equal(r.status,1);
  await assert.rejects(stat(out));
});
