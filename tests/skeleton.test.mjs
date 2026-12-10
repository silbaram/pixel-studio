import test from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync, spawnSync} from 'node:child_process';
import {mkdtemp, open, readFile, rm, writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {attachmentPoint, createSkeletonProject, sampleSkeletonPose, validateSkeleton} from '../src/core/skeleton.js';
import {renderProject} from '../src/core/runtime.js';
import {buildSkeletonReadyPackage} from '../studio/export/skeleton-ready.js';
import {readEditableSource} from '../studio/export/editable-source.js';
import {zipBlob} from '../studio/export/download.js';
import {createEasyDocument} from '../studio/easy/easy-model.js';
import {createParticleLabDocument} from '../src/effects/particle-lab.js';

const examplePath = fileURLToPath(new URL('../docs/examples/sword-swing.skeleton.json', import.meta.url));
const example = JSON.parse(await readFile(examplePath, 'utf8'));
const cli = fileURLToPath(new URL('../tools/render.mjs', import.meta.url));
async function runCli(dir,...args) {
  const output=join(dir,'cli-output.json');
  const file=await open(output,'w');
  try {
    execFileSync(process.execPath,[cli,...args],{stdio:['ignore',file.fd,'inherit']});
  } finally {
    await file.close();
  }
  return JSON.parse(await readFile(output,'utf8'));
}
const project = createSkeletonProject(example);

test('stage and ready packages with overlapping IDs survive export into one directory',async t=>{
 const dir=await mkdtemp(join(tmpdir(),'pixel-stage-names-'));
 t.after(()=>rm(dir,{recursive:true,force:true}));
 const rig={...example,id:'swing-game-handoff'},stage={...createEasyDocument(),id:'skeleton-swing'};
 const input=join(dir,'project.json');
 await writeFile(input,JSON.stringify(rig));
 const first=await runCli(dir,'--project',input,'--out',dir);
 await writeFile(input,JSON.stringify(stage));
 const second=await runCli(dir,'--project',input,'--out',dir);
 assert.equal(first.path,join(dir,'skeleton-swing-game-handoff.zip'));
 assert.equal(second.path,join(dir,'stage-skeleton-swing.zip'));
 for(const [path,suffix,expected] of [[first.path,'.skeleton.json',rig],[second.path,'.guided.json',stage]]){
  const pack=new File([await readFile(path)],'export.zip');
  assert.deepEqual(JSON.parse(await readEditableSource(pack,suffix)),expected);
 }
});

test('CLI requires one editable ZIP source with a matching schema', async t => {
 const dir=await mkdtemp(join(tmpdir(),'pixel-archive-input-'));
 t.after(()=>rm(dir,{recursive:true,force:true}));
 const path=join(dir,'input.zip');
 const rig=JSON.stringify(example), stage=JSON.stringify(createEasyDocument());
 for(const [entries, reason] of [
  [{'a.skeleton.json':rig,'b.guided.json':stage}, /여러 개/],
  [{'a.guided.json':rig}, /일치하지/],
  [{'a.vfx.json':'{}'}, /일치하지/],
  [{'readme.txt':'no editable source'}, /없습니다/]
 ]){
  await writeFile(path,new Uint8Array(await (await zipBlob(entries)).arrayBuffer()));
  const log=join(dir,'stderr'),file=await open(log,'w');
  try{
   assert.equal(spawnSync(process.execPath,[cli,'--project',path,'--trust-source','--out',dir],{stdio:['ignore','ignore',file.fd]}).status,1);
  }finally{await file.close();}
  assert.match(await readFile(log,'utf8'),reason);
 }
});

test('CLI describes and repairs an editable particle document over its export budget',async t=>{
 const dir=await mkdtemp(join(tmpdir(),'pixel-particle-describe-'));
 t.after(()=>rm(dir,{recursive:true,force:true}));
 const input=join(dir,'source.json'),edits=join(dir,'edits.json'),doc=createParticleLabDocument();
 doc.fps=60;
 const emitter=doc.emitters[0];
 Object.assign(emitter.options,{mode:'stream',delay:2,duration:3,life:3,lifeVariation:0});
 await writeFile(input,JSON.stringify(doc));
 const run=(...flags)=>runCli(dir,'--project',input,...flags);
 const description=await run('--describe');
 assert.equal(description.document.emitters[0].id,emitter.id);
 assert.equal(description.exportStatus.ready,false);
 assert.equal(description.exportStatus.frames,480);
 assert.match(description.exportStatus.reason,/256 frames/);
 assert.equal(spawnSync(process.execPath,[cli,'--project',input,'--out',dir],{stdio:'ignore'}).status,1);
 await writeFile(edits,JSON.stringify({[emitter.id]:{mode:'burst',delay:0,life:.25}}));
 const fixed=await run('--edits',edits,'--describe');
 assert.deepEqual(fixed.exportStatus,{ready:true,frames:15,reason:null});
 assert.equal((await run('--edits',edits,'--out',dir)).frames,15);
 doc.seed=-1;
 await writeFile(input,JSON.stringify(doc));
 assert.equal(spawnSync(process.execPath,[cli,'--project',input,'--describe'],{stdio:'ignore'}).status,1);
});
const socket = (doc,frame) => attachmentPoint(sampleSkeletonPose(doc,frame/doc.fps),doc.attachment);
const layers = ['rig','trail','flash','embers'];
function only(p,frame,...visible) {
  return renderProject(p, frame/p.fps, {disabledLayers:layers.filter(id => !visible.includes(id))});
}
const close = (a,b) => assert.ok(Math.abs(a-b)<.001, a + ' vs ' + b);

test('parent rotation propagates through a two-link chain and rotates the attachment', () => {
  const d = structuredClone(example);
  d.origin = {x:2,y:4};
  d.bones.length = 2;
  d.bones[0].length = 10;
  d.bones[0].tracks.angle = [{time:0,value:0},{time:1,value:180}];
  d.bones[1].length = 4;
  d.bones[1].angle = -90;
  delete d.bones[1].tracks;
  d.attachment = {bone:'hand',along:.5};
  validateSkeleton(d);
  const pose = sampleSkeletonPose(d,.5);
  const hand = pose.get('hand');
  close(hand.angle,0);
  close(hand.start.x,2);
  close(hand.start.y,14);
  close(hand.end.x,6);
  close(hand.end.y,14);
  close(attachmentPoint(pose,d.attachment).x,4);
});

test('same-ID skeleton and particle packages coexist and describe matches exported particle edits',async t=>{
 const dir=await mkdtemp(join(tmpdir(),'pixel-package-names-'));
 t.after(()=>rm(dir,{recursive:true,force:true}));
 const rig={...example,id:'fire-impact'},input=join(dir,'rig.json'),patch=join(dir,'edits.json');
 await writeFile(input,JSON.stringify(rig));
 await writeFile(patch,JSON.stringify({'layer-1':{size:4}}));
 const run=(...args)=>runCli(dir,...args);
 const flags=['--effect',rig.id,'--edits',patch,'--seed','123','--view-angle','45'];
 const described=(await run(...flags,'--describe')).document;
 assert.equal(described.seed,123);assert.equal(described.viewElevation,45);assert.equal(described.emitters[0].options.size,4);
 const particle=await run(...flags,'--out',dir),skeleton=await run('--project',input,'--out',dir);
 assert.notEqual(particle.path,skeleton.path);
 async function reopen(path,suffix){
  return JSON.parse(await readEditableSource(new File([await readFile(path)],'effect.zip'),suffix));
 }
 assert.deepEqual(await reopen(particle.path,'.particles.json'),described);
 assert.deepEqual(await reopen(skeleton.path,'.skeleton.json'),rig);
 assert.deepEqual((await run('--project',particle.path,'--describe')).document,described);
 assert.deepEqual(await run('--project',skeleton.path,'--describe'),rig);
 assert.notEqual(spawnSync(process.execPath,[cli,'--effect','fire-impact','--seed',' ','--describe'],{stdio:'ignore'}).status,0);
});

test('trail stays at the original samples until its last emission expires', () => {
  const oldFrame = 12, later = 15;
  const before = socket(example,oldFrame), current = socket(example,later);
  assert.ok(Math.hypot(before.x-current.x,before.y-current.y)>15);
  const {frame} = only(project,later,'trail');
  const px = Math.round(project.width/2+before.x), py = Math.round(project.height/2+before.y);
  assert.ok(frame.color[py*frame.w+px] >>> 24, 'historic tip is still visible after sword moves');
  assert.equal(only(project,example.trail.startFrame-1,'trail').stats.colorPixels,0);
  assert.ok(only(project,example.trail.endFrame+1,'trail').stats.colorPixels>0);
  assert.equal(only(project,example.trail.endFrame+example.trail.lifeFrames,'trail').stats.colorPixels,0);
});

test('post-contact movement leaves the impact at its first world point and seeking reproduces the pixels', () => {
  const at = example.impact.frame, later = at+4;
  const d = structuredClone(example);
  d.bones[0].tracks.angle.find(k => k.time === .875).value = -165;
  const changed = createSkeletonProject(d);
  const p = socket(example,at);
  close(project.layers.flash.x,p.x);
  close(project.layers.embers.y,p.y);
  assert.ok(Math.abs(socket(d,later).x-socket(example,later).x)>10);
  assert.equal(only(project,at-1,'flash','embers').stats.colorPixels,0);
  const burst = only(project,later,'flash','embers');
  assert.ok(burst.stats.colorPixels>0);
  assert.deepEqual(only(changed,later,'flash','embers').rgba, burst.rgba);
  assert.notDeepEqual(only(changed,later,'rig').rgba, only(project,later,'rig').rgba);
  const differentSeed = {...project, seed:example.seed+1};
  assert.notDeepEqual(only(differentSeed,later,'embers').rgba, only(project,later,'embers').rgba);
  only(project,0,'embers');
  assert.deepEqual(only(project,later,'flash','embers').rgba, burst.rgba);

  d.attachment = {bone:'arm',along:0};
  const moved = createSkeletonProject(d);
  assert.deepEqual([moved.layers.flash.x,moved.layers.flash.y],[d.origin.x,d.origin.y]);
});

test('rejects unsupported geometry, ambiguous keys, and unsafe or oversized inputs before rendering', () => {
  for (const mutate of [
    d => d.bones[1].parent='sword', d => d.bones[0].parent='arm',
    d => d.bones[1].id='arm', d => d.attachment.bone='missing',
    d => d.bones[0].tracks.x=[], d => d.bones[0].tracks.angle[1].time=.252,
    d => d.bones[0].tracks.angle[1].value=Infinity, d => d.seed=-1,
    d => d.frameCount=10000, d => d.trail.color='not a color',
    d => d.source='return {}', d => d.impact.frame=d.frameCount,
  ]) {
    const d = structuredClone(example);
    mutate(d);
    assert.throws(() => createSkeletonProject(d));
  }
});

test('CLI exports the same editable game package, preserves the original on invalid input, and supports seed overrides', async t => {
  const dir = await mkdtemp(join(tmpdir(),'pixel-skeleton-'));
  t.after(() => rm(dir,{recursive:true,force:true}));
  const run=(...args)=>runCli(dir,'--project',examplePath,...args);
  assert.deepEqual(await run('--describe'), example);
  const pack = await buildSkeletonReadyPackage(example);
  assert.equal(pack.frames,36);
  assert.equal(pack.clippedFrames,0);
  const result = await run('--out',dir);
  const bytes = await readFile(result.path);
  assert.deepEqual(bytes,Buffer.from(await pack.blob.arrayBuffer()));
  assert.equal(spawnSync(process.execPath,[cli,'--project',result.path,'--seed','91','--out',dir],{stdio:'ignore'}).status,1);
  assert.deepEqual(await readFile(result.path),bytes);
  const restored = JSON.parse(await readEditableSource(new File([bytes],'renamed.zip'),'.skeleton.json'));
  assert.deepEqual(restored,example);
  assert.deepEqual(createSkeletonProject(restored),project);
  const bad = join(dir,'bad.json');
  await writeFile(bad,JSON.stringify({...example, frameCount:0}));
  assert.notEqual(spawnSync(process.execPath,[cli,'--project',bad,'--out',dir],{stdio:'ignore'}).status,0);
  assert.deepEqual(await readFile(result.path),bytes);
  await run('--seed','777','--out',dir);
  const seeded = new File([await readFile(result.path)],'changed.zip');
  assert.equal(JSON.parse(await readEditableSource(seeded,'.skeleton.json')).seed,777);
});
