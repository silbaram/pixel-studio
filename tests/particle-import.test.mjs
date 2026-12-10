import test from 'node:test';
import assert from 'node:assert/strict';
import {createParticleComposition} from '../src/effects/particle-compositions.js';
import {zipBlob} from '../studio/export/download.js';
import {readParticleFile} from '../studio/particles/particles-import.js';
import {buildParticleReadyPackage} from '../studio/export/particle-ready.js';
import {spawnSync} from 'node:child_process';
import {mkdtemp,readFile,readdir,rm,writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';

const doc=createParticleComposition('ice-shatter');
const json=JSON.stringify(doc);
async function zipFile(entries){return new File([await zipBlob(entries)],'download.zip');}

test('stage variants retain their identity through ZIP import, editing and CLI export to one directory',async()=>{
 const dir=await mkdtemp(join(tmpdir(),'particle-variants-'));
 const cli=fileURLToPath(new URL('../tools/render.mjs',import.meta.url));
 const names=[];
 try{
  for(const stageSourceId of ['particle-1','particle-2']){
   const input={...doc,width:32,height:32,fps:5};
   const packed=await buildParticleReadyPackage(input,undefined,{stageSourceId});
   const restored=await readParticleFile(new File([packed.blob],'renamed.zip'));
   assert.deepEqual(restored,{...input,stageSourceId});assert.equal(input.stageSourceId,undefined);
   restored.emitters[0].options.delay=names.length*.5;
   const edited=await buildParticleReadyPackage(restored);
   assert.equal(edited.filename,packed.filename);
   const path=join(dir,'input.json');await writeFile(path,JSON.stringify(restored));
   assert.equal(spawnSync(process.execPath,[cli,'--project',path,'--out',dir],{stdio:'ignore'}).status,0);
   assert.deepEqual(await readFile(join(dir,edited.filename)),Buffer.from(await edited.blob.arrayBuffer()));
   names.push(edited.filename);
  }
  assert.deepEqual(names,['vfx-ice-shatter.particle-1.zip','vfx-ice-shatter.particle-2.zip']);
  assert.deepEqual((await readdir(dir)).filter(n=>n.endsWith('.zip')).sort(),names);
 }finally{await rm(dir,{recursive:true,force:true});}
});

test('legacy named stage ZIPs recover their source ID and embedded IDs take precedence',async()=>{
 const file=await zipFile({'effect.particles.json':json});
 const legacy=await readParticleFile(new File([file],'vfx-ice-shatter.particle-4.zip'));
 assert.equal(legacy.stageSourceId,'particle-4');
 const withId=await zipFile({'effect.particles.json':JSON.stringify(legacy)});
 assert.deepEqual(await readParticleFile(new File([withId],'vfx-ice-shatter.particle-7.zip')),legacy);
 assert.deepEqual(await readParticleFile(new File([file],'vfx-ice-shatter.zip')),doc);
 await assert.rejects(buildParticleReadyPackage(doc,undefined,{stageSourceId:'../invalid'}),/Invalid stage source ID/);
});

test('only the particle source is opened, even in a folder with system metadata',async()=>{
 const file=await zipFile({'preview.js':'ignored','atlas.png':new Uint8Array(400000),'__MACOSX/._effect.particles.json':'ignored',
  'example/._effect.particles.json':'ignored','example/effect.particles.json':json});
 assert.deepEqual(await readParticleFile(file),doc);
 assert.deepEqual(await readParticleFile(new File([json],'source.json')),doc);
});

test('editor and CLI read a DEFLATE archive produced by Python zipfile',async t=>{
 const encoded='UEsDBBQAAAAIAA+Jh13epGANkwAAAL0AAAAcAAAAc2FtcGxlL2VmZmVjdC5wYXJ0aWNsZXMuanNvbiWMOw7CMBAF77K1IxQKAq5o6ahBFE68wSv8k70JiCh3ZyPKN3ozC9TBYTCgYR4/TeXJUtplU5gGj403/bkFBWTl8KWc0cqKJqDs2+Uq402WHeh2f1TgkJ6OQZ8OCsZcN6qgoki66xRgIGYswu/LP1kpPj1KJResKKa0mWZsakivjWM0vd98LhMqSJkpRQks6/pYf1BLAQIUAxQAAAAIAA+Jh13epGANkwAAAL0AAAAcAAAAAAAAAAAAAACAAQAAAABzYW1wbGUvZWZmZWN0LnBhcnRpY2xlcy5qc29uUEsFBgAAAAABAAEASgAAAM0AAAAAAA==';
 const result=await readParticleFile(new File([Buffer.from(encoded,'base64')],'repacked.zip'));
 assert.equal(result.id,'zipped');assert.equal(result.seed,77);assert.equal(result.emitters[0].preset,'native-smoke');
 const dir=await mkdtemp(join(tmpdir(),'particle-deflate-'));
 t.after(()=>rm(dir,{recursive:true,force:true}));
 const path=join(dir,'vfx-zipped.particle-4.zip'),cli=fileURLToPath(new URL('../tools/render.mjs',import.meta.url));
 await writeFile(path,Buffer.from(encoded,'base64'));
 const render=out=>spawnSync(process.execPath,[cli,'--project',path,'--seed','28','--out',out],{stdio:'ignore'}).status;
 assert.equal(render(dir),1);
 assert.deepEqual(await readFile(path),Buffer.from(encoded,'base64'));
 const out=join(dir,'result');
 assert.equal(render(out),0);
 assert.deepEqual(await readParticleFile(new File([await readFile(join(out,'vfx-zipped.particle-4.zip'))],'renamed.zip')),{...result,seed:28,stageSourceId:'particle-4'});
});

test('rejects ambiguous, missing, oversized, malformed and corrupt originals',async()=>{
 await assert.rejects(readParticleFile(await zipFile({'a.particles.json':json,'b.particles.json':json})),/여러 개/);
 await assert.rejects(readParticleFile(await zipFile({'effect.vfx.json':'{}'})),/없습니다/);
 await assert.rejects(readParticleFile(await zipFile({'x.particles.json':' '.repeat(256*1024+1)})),/256 KiB/);
 await assert.rejects(readParticleFile(await zipFile({'x.particles.json':JSON.stringify({...doc,source:'unexpected'})})),/field/);
 const name='x.particles.json';
 const bytes=new Uint8Array(await (await zipFile({[name]:json})).arrayBuffer());
 bytes[30+name.length]^=1;
 await assert.rejects(readParticleFile(new File([bytes],'broken.zip')),/손상/);
});
