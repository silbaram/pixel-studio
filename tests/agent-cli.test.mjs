import assert from 'node:assert/strict';
import test, {after} from 'node:test';
import {openSync, closeSync, readFileSync, writeFileSync} from 'node:fs';
import {link, mkdir, mkdtemp, readFile, readdir, rm, writeFile} from 'node:fs/promises';
import {spawnSync} from 'node:child_process';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {PRESETS,createProject} from '../src/effects/presets.js';
import {particleCompositionExamples,createParticleComposition} from '../src/effects/particle-compositions.js';
import {renderProject} from '../src/core/runtime.js';
import {buildAtlas} from '../src/core/export.js';
import {scanComparison} from '../tools/comparison-scan.mjs';
import {decodePNG} from './png-fixture.mjs';
import {zipBlob} from '../studio/export/download.js';

// File-backed stdio also lets the CLI suite run on hosts without subprocess pipes.
const io=await mkdtemp(join(tmpdir(),'agent-cli-stdio-'));
after(()=>rm(io,{recursive:true,force:true}));
function run(argv,input) {
  const stdin=join(io,'in'), stdout=join(io,'out'), stderr=join(io,'err');
  writeFileSync(stdin,JSON.stringify(input)??'');
  const fds=[];
  try {
    fds.push(openSync(stdin,'r'));
    fds.push(openSync(stdout,'w'));
    fds.push(openSync(stderr,'w'));
    const result=spawnSync(process.execPath,argv,{stdio:fds});
    if(result.error) throw result.error;
    return {status:result.status,stdout:readFileSync(stdout,'utf8'),stderr:readFileSync(stderr,'utf8')};
  } finally {for(const fd of fds) closeSync(fd);}
}
function ok(argv,input) {
  const child=run(argv,input);
  assert.equal(child.status,0,child.stderr);
  return JSON.parse(child.stdout);
}
const cli=['tools/render.mjs'];
async function workspace(t) {
  const dir=await mkdtemp(join(tmpdir(),'agent-vfx-'));
  t.after(()=>rm(dir,{recursive:true,force:true}));
  return dir;
}

test('agent retries a rejected edit, measures the correction and exports the same timings from an atlas ZIP',async t=>{
  const root=await workspace(t);
  const {next}=ok([...cli,'--search','빙주 파열']).results[0];
  const description=ok(next.describe.slice(1));
  const burst=description.controls.find(control=>control.key==='burstTime');
  const edits={burstTime:Number((description.params.burstTime+.2).toFixed(2))};
  const scan=[...next.scan.slice(1),'--out',root];
  const bad=run(scan,{burstTime:burst.max+1});
  assert.equal(bad.status,1);
  assert.match(JSON.parse(bad.stderr).error,/burstTime/);
  assert.deepEqual(await readdir(root),[]);
  const report=ok(scan,edits);
  assert.deepEqual(report.parameterChanges,{burstTime:{from:.94,to:1.14,unit:'초'}});
  assert.ok(report.scan.changedFrameCount>0);
  const saved=await readFile(report.project);
  const rendered=ok([...next.render.slice(1),'--out',join(root,'game')],edits);
  const id=description.id;
  const source=await readFile(join(rendered.out,id+'.vfx.json'));
  const metadata=JSON.parse(await readFile(join(rendered.out,id+'.composite.json')));
  assert.deepEqual(JSON.parse(source),JSON.parse(saved));
  assert.equal(metadata.meta.vfx.options.burstTime,1.14);
  assert.equal(metadata.frames.length,report.scan.afterFrameCount);
  const archive=join(root,'studio.zip');
  await writeFile(archive,new Uint8Array(await (await zipBlob({[id+'.vfx.json']:source})).arrayBuffer()));
  const inspect=[...cli,'--project',archive,'--describe'];
  assert.match(run(inspect).stderr,/trust-source/);
  assert.deepEqual(ok([...inspect,'--trust-source']).params,metadata.meta.vfx.options);
  assert.deepEqual(await readFile(report.project),saved);
});

test('event kit CLI keeps all role textures and source files when impact reuses a built-in ID',async t=>{
  const dir=await workspace(t), out=join(dir,'kit'), input=join(dir,'impact.json');
  const project={...createProject('electric-impact'),id:'azure-flight-body'};
  await writeFile(input,JSON.stringify(project));
  const {roles}=ok(['tools/render-event-kit.mjs','--project',input,'--trust-source','--out',out]);
  assert.deepEqual(roles,['body','trail','impact']);
  const load=async path=>JSON.parse(await readFile(path,'utf8'));
  const {assets}=await load(join(out,'event-kit.ferrum.json'));
  assert.equal(new Set(roles.map(role=>assets[role].texture.id)).size,3);
  for(const role of roles){
    const {texture,components}=assets[role];
    assert.equal(components.visual.texture,texture.id);
    const sourceId=role==='trail'?'azure-detached-trail':'azure-flight-body';
    assert.equal(texture.image,role+'/'+sourceId+'.composite.png');
    for(const pass of ['composite','color','light']){
      const meta=await load(join(out,role,sourceId+'.'+pass+'.json'));
      const image=decodePNG(await readFile(join(out,role,meta.meta.image)));
      assert.deepEqual([image.width,image.height],[meta.meta.size.w,meta.meta.size.h]);
      assert.equal(meta.frames.length,components.visual.animationSet.clips[0].frames.length);
      const source=await load(join(out,role,meta.meta.vfx.sourceProject));
      assert.equal(source.id,sourceId);
      if(role==='impact')assert.equal(source.source,project.source);
    }
  }
});

test('contact PNG uses only exported composite frames on both backgrounds',async t=>{
  const dir=await workspace(t), out=join(dir,'render'), input=join(dir,'effect.json');
  const project={...createProject(),width:16,height:16,fps:10,duration:.1,
    source:"return {layers:[{id:'pulse',draw(p,t){if(t>=.05){p.light(Math.round(t*10)-5,0,fx.hex('#00aaff'),.5);}}}]}"};
  for(const [duration,indices] of [[.1,[0]],[1.2001,[0,2,3,5,6,8,9,11]]]){
    project.duration=duration;
    await writeFile(input,JSON.stringify(project));
    ok([...cli,'--project',input,'--trust-source','--out',out]);
    const load=async suffix=>readFile(join(out,project.id+suffix));
    const atlas=decodePNG(await load('.composite.png')), frames=JSON.parse(await load('.composite.json')).frames;
    const sheet=decodePNG(await load('.contact.png'));
    assert.deepEqual([sheet.width,sheet.height],[16*indices.length,32]);
    const backgrounds=[[16,24,39],[232,237,242]];
    for(const [col,index] of indices.entries()){
      const {x,y,w,h}=frames[index].frame;
      for(let dy=0;dy<h;dy++)for(let dx=0;dx<w;dx++){
        const start=4*((y+dy)*atlas.width+x+dx);
        const alpha=atlas.rgba[start+3]/255;
        for(const [row,bg] of backgrounds.entries()){
          const dest=4*((row*h+dy)*sheet.width+col*w+dx);
          const expected=bg.map((v,c)=>Math.round(atlas.rgba[start+c]*alpha+v*(1-alpha)));
          assert.deepEqual([...sheet.rgba.subarray(dest,dest+4)],[...expected,255]);
        }
      }
    }
  }
});

test('stage describe exposes playback settings on catalog cues and shared-source cues',async t=>{
  const {createEasyDocument,placeParticle}=await import('../studio/easy/easy-model.js');
  const {document}=placeParticle(createEasyDocument(),createParticleComposition('ice-shatter'),'impact');
  Object.assign(document.cues[0],{enabled:false,trigger:'end',reason:'expired',attachment:'snapshot',
    delay:.5,duration:.8,offsetX:30,offsetY:-2});
  const dir=await workspace(t), input=join(dir,'fixture.guided.json');
  await writeFile(input,JSON.stringify(document));
  const {cues}=ok([...cli,'--project',input,'--describe']);
  for(const [index,{phase,options,...playback}] of document.cues.entries()){
    const {stage,values,editScope,options:definitions,...described}=cues[index];
    assert.deepEqual(described,playback);
    assert.equal(stage,phase);
    if(index===0){
      assert.deepEqual(values,options);
      assert.equal(editScope,'cue');
      assert.ok(definitions.length);
    }
  }
});

test('one searchable catalog exposes executable commands and edit keys for both effect types',()=>{
  const all=ok([...cli,'--search','']).results;
  assert.deepEqual(all.map(p=>p.id).sort(),[...PRESETS,...particleCompositionExamples].map(p=>p.id).sort());
  assert.deepEqual(ok([...cli,'--search','ICE']).results.map(p=>p.id).sort(),['ice-pillar-burst','ice-shatter']);
  assert.deepEqual(ok([...cli,'--search','얼음기둥']).results.map(p=>p.id),['ice-pillar-burst']);
  assert.deepEqual(ok([...cli,'--search','없는효과']).results,[]);
  const [result]=ok([...cli,'--search','얼음 기둥']).results;
  assert.equal(result.next.describe[0],'node');
  assert.equal(ok(result.next.describe.slice(1)).params.burstTime,.94);
  assert.ok(result.editable.includes('burstTime'));
  assert.ok(all.filter(p=>p.kind==='preset').every(p=>p.editable.includes('scale')));
});

test('rendered comparison matches both projects at each timestamp and writes a reopenable edit',async t=>{
  const out=await workspace(t);
  const [result]=ok([...cli,'--search','빙주 파열']).results;
  const report=ok([...result.next.compare.slice(1),'--times','0.5,1,1.14','--out',out],{burstTime:1.14});
  const original=createProject(result.id);
  const edited=JSON.parse(await readFile(report.project,'utf8'));
  assert.deepEqual(edited,{...original,params:{...original.params,burstTime:1.14}});
  assert.deepEqual(report.timesSeconds,[.5,1,1.14]);
  assert.deepEqual(report.changedSampleIndices,[1,2]);
  const sheet=decodePNG(await readFile(report.image));
  for(const [row,project] of [original,edited].entries()){
    for(const [col,time] of report.timesSeconds.entries()){
      const frame=renderProject(project,time,{background:'#142031'});
      const pixels=Buffer.from(frame.rgba);
      const left=68+col*(project.width+4), top=24+row*(project.height+4);
      for(let y=0;y<frame.height;y++){
        const first=((top+y)*sheet.width+left)*4, size=frame.width*4;
        assert.ok(sheet.rgba.subarray(first,first+size).equals(pixels.subarray(y*size,(y+1)*size)));
      }
    }
  }
  const again=ok([...cli,'--project',report.project,'--trust-source','--compare','--edits','-','--out',out],{burstTime:1.14});
  assert.deepEqual(again.changedSampleIndices,[]);
  assert.notEqual(again.project,report.project);
});

test('particle edits round trip by emitter ID and can extend the common comparison timeline',async t=>{
  const out=await workspace(t);
  const result=ok([...cli,'--search','ice-shatter']).results[0];
  const original=createParticleComposition(result.id);
  const layer=original.emitters[0];
  const edits=join(out,'layer.json');
  await writeFile(edits,JSON.stringify({[layer.id]:{delay:1,life:2.5}}));
  const report=ok([...cli,'--effect',result.id,'--compare','--edits',edits,'--times','0.2,3','--out',out]);
  const edited=JSON.parse(await readFile(report.project,'utf8'));
  assert.ok(report.project.endsWith('.particles.json'));
  assert.equal(edited.emitters[0].options.delay,1);
  assert.deepEqual(edited.emitters.slice(1),original.emitters.slice(1));
  assert.ok(report.changedSampleIndices.includes(1));
  assert.deepEqual(ok([...cli,'--project',report.project,'--describe']).document,edited);
});

test('invalid edits, conflicting output modes and untrusted input create no comparison artifacts',async t=>{
  const out=await workspace(t);
  const source=join(out,'input.json');
  await writeFile(source,JSON.stringify(createProject('ice-pillar-burst')));
  for(const [flags,input] of [
    [['--preset','ice-pillar-burst','--times','.4,.2'],{burstTime:1.14}],
    [['--preset','ice-pillar-burst','--scan','--times','.5'],{burstTime:1.14}],
    [['--preset','ice-pillar-burst'],{burstTime:4}],
    [['--preset','ice-pillar-burst','--describe'],{burstTime:1.14}],
    [['--project',source],{burstTime:1.14}]
  ]){
    const child=run([...cli,...flags,'--compare','--edits','-','--out',out],input);
    assert.equal(child.status,1);
    assert.ok(JSON.parse(child.stderr).error);
  }
  assert.deepEqual(await readdir(out),['input.json']);
});

test('search falls back to explained partial matches only when full matches are absent',()=>{
  const query=text=>ok([...cli,'--search',text]);
  const partial=query('얼음 기둥 폭발');
  assert.equal(partial.matchMode,'partial');
  assert.equal(partial.results[0].id,'ice-pillar-burst');
  assert.deepEqual(partial.results[0].matchedTerms,['얼음','기둥']);
  assert.ok(partial.results[0].next.scan.includes('--scan'));
  const counts=partial.results.map(result=>result.matchedTerms.length);
  assert.deepEqual(counts,[...counts].sort((a,b)=>b-a));
  assert.deepEqual(query('얼음 얼음 기둥 폭발').results,partial.results);
  const full=query('얼음 기둥');
  assert.equal(full.matchMode,'all');
  assert.deepEqual(full.results.map(result=>result.id),['ice-pillar-burst']);
  assert.equal(query('없는효과').matchMode,'none');
  assert.deepEqual(query('!!!').results,[]);
  assert.equal(query('').matchMode,'list');
});

test('scan finds the first and strongest single-frame edits missed by uniform sampling',async t=>{
  const out=await workspace(t), path=join(out,'flash.vfx.json');
  const before={...createProject(),width:32,height:32,duration:2,fps:24,
    source:"return {layers:[{id:'flash',draw(p,t){const ink=fx.hex('#ffffff');if(t>=.5 && t<13/24)p.dot(5,0,ink);if(t>=.75 && t<19/24)p.line(2,0,10,0,ink);}}]};"};
  await writeFile(path,JSON.stringify(before));
  const flags=[...cli,'--project',path,'--trust-source','--compare','--edits','-','--out',out];
  const edit={angle:90};
  assert.deepEqual(ok(flags,edit).changedSampleIndices,[]);
  const report=ok([...flags,'--scan'],edit);
  const after=JSON.parse(await readFile(report.project,'utf8'));
  const a=buildAtlas(before), b=buildAtlas(after);
  // Independent oracle: compare the actual exported sprite rectangles.
  const counts=a.metadata.frames.map(({frame:{x,y,w,h}})=>{
    let count=0;
    for(let row=y;row<y+h;row++) for(let col=x;col<x+w;col++){
      const offset=(row*a.width+col)*4;
      if(!a.rgba.subarray(offset,offset+4).every((v,i)=>v===b.rgba[offset+i])) count++;
    }
    return count;
  });
  assert.equal(report.scan.comparedFrameCount,counts.length);
  assert.equal(report.scan.changedFrameCount,2);
  assert.equal(report.scan.firstChangeSeconds,.5);
  assert.equal(report.scan.peakChangeSeconds,.75);
  assert.equal(report.scan.peakChangedPixels,Math.max(...counts));
  assert.deepEqual(report.changedSampleIndices.map(i=>report.timesSeconds[i]),[.5,.75]);
  assert.ok(report.timesSeconds.length<=8);
  assert.deepEqual(report.timesSeconds,[...new Set(report.timesSeconds)].sort((a,b)=>a-b));
  const sheet=decodePNG(await readFile(report.image));
  for(const [row,atlas] of [a,b].entries()) {
    for(const time of [.5,.75]) {
      const {x,y,w,h}=atlas.metadata.frames[time*24].frame;
      const left=68+report.timesSeconds.indexOf(time)*88+(84-w)/2, top=40+row*(h+4);
      for(let j=0;j<h;j++) for(let i=0;i<w;i++) {
        const src=((y+j)*atlas.width+x+i)*4, dest=((top+j)*sheet.width+left+i)*4;
        const expected=atlas.rgba[src+3] ? atlas.rgba.subarray(src,src+3) : [20,32,49];
        assert.deepEqual([...sheet.rgba.subarray(dest,dest+3)],[...expected]);
      }
    }
  }
  const same=ok([...flags,'--scan'],{angle:0});
  assert.deepEqual(same.changedSampleIndices,[]);
  assert.deepEqual(same.scan,{beforeFrameCount:48,afterFrameCount:48,comparedFrameCount:48,
    changedFrameCount:0,firstChangeSeconds:null,peakChangeSeconds:null,peakChangedPixels:0});
});

test('scan holds the displayed sprite between frame starts and clears the shorter clip at its end',()=>{
  const before={...createProject(),width:32,height:32,duration:.6,fps:2,
    source:"return {layers:[{id:'dots',draw(p,t){p.dot(0,0,fx.hex('#ffffff'));if(t>=.25&&t<.5)p.dot(4,0,fx.hex('#ffffff'));}}]};"};
  const after={...before,width:36,fps:4,duration:1};
  const {samples,summary}=scanComparison(before,after);
  assert.deepEqual(samples.map(s=>s.time),[0,.25,.5,.6,.75]);
  assert.deepEqual(samples.map(s=>s.changedPixels),[0,1,0,1,1]);
  assert.deepEqual(summary,{beforeFrameCount:2,afterFrameCount:4,comparedFrameCount:5,changedFrameCount:3,
    firstChangeSeconds:.25,peakChangeSeconds:.25,peakChangedPixels:1});
});

test('legacy exports preserve source, edit inputs and previous output when rendering or publication fails',async t=>{
  const root=await workspace(t), project={...createProject(),width:32,height:32,duration:.25,fps:4};
  const output=join(root,'bundle'), input=join(root,'input.json');
  const render=(path,...flags)=>run([...cli,'--project',path,'--trust-source','--out',output,...flags]);
  await writeFile(input,JSON.stringify(project));
  assert.equal(render(input).status,0);
  const saved=join(output,project.id+'.vfx.json'), initial=await readFile(saved);
  assert.match(render(saved,'--seed','91').stderr,/preserve the input/);
  const alias=join(root,'alternate.json');
  await link(saved,alias);
  assert.match(render(alias,'--seed','91').stderr,/preserve the input/);
  assert.deepEqual(await readFile(saved),initial);

  const edits=join(output,'report.json');
  await writeFile(edits,'{"angle":10}');
  assert.match(render(input,'--edits',edits).stderr,/preserve the input/);
  assert.equal(await readFile(edits,'utf8'),'{"angle":10}');
  const before=await readdir(output);
  await writeFile(input,JSON.stringify({...project,width:512,height:512,duration:5,fps:30}));
  assert.equal(render(input,'--seed','91').status,1);
  const fresh=join(root,'new-bundle');
  assert.equal(run([...cli,'--project',input,'--trust-source','--out',fresh]).status,1);
  assert.ok(!(await readdir(root)).includes('new-bundle'));
  assert.deepEqual(await readdir(output),before);
  assert.deepEqual(await readFile(saved),initial);
  await writeFile(input,JSON.stringify(project));
  const old=join(output,project.id+'.light.png');
  await rm(old); await mkdir(old);
  assert.match(render(input,'--seed','91').stderr,/regular output file/);
  assert.deepEqual(await readFile(saved),initial);
  await rm(old,{recursive:true});
  assert.equal(render(input,'--seed','91').status,0);
  assert.equal(JSON.parse(await readFile(saved)).seed,91);
});

test('split-depth scan detects a layer changing sides even with identical composite frames',async t=>{
  const out=await workspace(t);
  const doc=createParticleComposition('ice-shatter');
  doc.width=64;doc.height=64;doc.fps=8;doc.splitDepth=true;
  doc.emitters=doc.emitters.slice(0,1);
  doc.emitters[0].options.characterSide='front';
  const input=join(out,'effect.particles.json');
  await writeFile(input,JSON.stringify(doc));
  const describe=[...cli,'--project',input,'--describe'];
  assert.ok(!Object.hasOwn(ok(describe),'canvasFit'));
  assert.ok(ok([...describe,'--inspect-canvas']).canvasFit.current);
  const edits={[doc.emitters[0].id]:{characterSide:'back'}};
  const report=ok([...cli,'--project',input,'--compare','--scan','--edits','-','--out',out],edits);
  assert.deepEqual(report.rows,['composite before','composite after','back before','back after','front before','front after']);
  assert.deepEqual(report.scan.changedSheets,['back','front']);
  const {createParticleLabProject}=await import('../src/effects/particle-lab.js');
  const atlas=buildAtlas(createParticleLabProject(doc));
  const counts=atlas.metadata.frames.map(({frame:{x,y,w,h}})=>{
    let opaque=0;
    for(let j=y;j<y+h;j++) for(let i=x;i<x+w;i++) if(atlas.rgba[(j*atlas.width+i)*4+3])opaque++;
    return opaque;
  });
  assert.ok(Math.max(...counts)>0);
  assert.equal(report.scan.changedFrameCount,counts.filter(Boolean).length);
  assert.equal(report.scan.peakChangedPixels,Math.max(...counts));
  const image=decodePNG(await readFile(report.image));
  const rect=(row)=>image.rgba.subarray((40+row*68)*image.width*4,(40+row*68+64)*image.width*4);
  // Labels occupy the left margin. Compare the right-hand frame cells only.
  const {textWidth}=await import('../vendor/pixelfx/font.js');
  const margin=16+2*textWidth('COMPOSITE BEFORE');
  const cells=row=>Buffer.concat(Array.from({length:64},(_,y)=>rect(row).subarray((y*image.width+margin)*4,(y+1)*image.width*4)));
  assert.deepEqual(cells(0),cells(1));
  assert.deepEqual(cells(0),cells(3));
  assert.deepEqual(cells(3),cells(4));
  assert.notDeepEqual(cells(2),cells(3));
  assert.deepEqual(cells(2),cells(5));
});

test('interrupted bundle publication restores replaced files and removes new files',async t=>{
  const out=await workspace(t);
  const {writeBundle}=await import('../tools/render-output.mjs');
  await writeFile(join(out,'first'),'old');
  await writeFile(join(out,'unrelated'),'keep');
  let staged;
  await assert.rejects(writeBundle(out,async dir=>{
    staged=dir;
    await mkdir(join(dir,'nested'));
    for(const name of ['first','nested/new','last'])await writeFile(join(dir,name),'new');
  },async target=>{
    // Simulate a staged write disappearing between preflight and rename.
    if(target===join(out,'nested','new'))await rm(join(staged,'nested','new'));
  }),{code:'ENOENT'});
  assert.deepEqual((await readdir(out)).sort(),['first','unrelated']);
  assert.equal(await readFile(join(out,'first'),'utf8'),'old');
  assert.equal(await readFile(join(out,'unrelated'),'utf8'),'keep');
});

test('CLI interruption rolls back and a retry recovers even after a hard kill',async t=>{
  const root=await workspace(t), out=join(root,'bundle'), input=join(root,'input.json');
  const project={...createProject(),width:8,height:8,fps:4,duration:.25};
  const saved=join(out,project.id+'.vfx.json'), args=[...cli,'--project',input,'--trust-source','--out',out];
  await mkdir(out);
  await writeFile(saved,'previous');
  await writeFile(join(out,'keep'),'unrelated');
  // Deliver the real process signal immediately after a replacement reaches disk.
  const hook=join(root,'interrupt.mjs');
  for(const signal of ['SIGINT','SIGKILL']){
    await writeFile(input,JSON.stringify(project));
    await writeFile(hook,`
      import fs from 'node:fs/promises';
      import {syncBuiltinESMExports} from 'node:module';
      const rename=fs.rename;
      fs.rename=async (from,to)=>{
        await rename(from,to);
        if(to===${JSON.stringify(saved)} && from.endsWith(${JSON.stringify(join('stage',project.id+'.vfx.json'))})){
          process.kill(process.pid,${JSON.stringify(signal)});
          await new Promise(resolve=>setTimeout(resolve,30));
        }
      };
      syncBuiltinESMExports();
    `);
    const result=run(['--import',pathToFileURL(hook).href,...args]);
    assert.notEqual(result.status,0);
    if(signal==='SIGKILL'){
      assert.notEqual(await readFile(saved,'utf8'),'previous');
    }
    if(signal==='SIGINT' && process.platform!=='win32'){
      assert.deepEqual((await readdir(out)).sort(),[project.id+'.vfx.json','keep'].sort());
      assert.equal(await readFile(saved,'utf8'),'previous');
    }
    // Recovery must finish even if the next render itself fails.
    await writeFile(input,JSON.stringify({...project, source:"throw Error('retry fixture')"}));
    assert.match(run(args).stderr,/retry fixture/);
    assert.deepEqual((await readdir(out)).sort(),[project.id+'.vfx.json','keep'].sort());
    assert.equal(await readFile(saved,'utf8'),'previous');
  }
  await writeFile(input,JSON.stringify(project));
  assert.equal(run(args).status,0);
  assert.deepEqual(JSON.parse(await readFile(saved)),project);
  assert.equal(await readFile(join(out,'keep'),'utf8'),'unrelated');
});

test('another live publisher is excluded and an older backup can be retried',async t=>{
  const out=await workspace(t);
  const {writeBundle}=await import('../tools/render-output.mjs');
  const legacy=join(out,'.vfx-publish');
  await mkdir(legacy);await writeFile(join(legacy,'asset'),'old');await writeFile(join(out,'asset'),'partial');
  const check=async()=>{};
  const checked=[];
  await writeBundle(out,async stage=>{
    await assert.rejects(writeBundle(out,async()=>assert.fail('second render ran'),check),/Another export/);
    await writeFile(join(stage,'asset'),'new');
  },async target=>{checked.push(await readFile(target,'utf8'));});
  assert.deepEqual(checked,['partial','old']);
  assert.deepEqual(await readdir(out),['asset']);
  assert.equal(await readFile(join(out,'asset'),'utf8'),'new');
});

test('failed rollback keeps its backups available for the next call',async t=>{
  const out=await workspace(t);
  const {writeBundle}=await import('../tools/render-output.mjs');
  await writeFile(join(out,'first'),'old');
  let stage,checkedFirst=false;
  await assert.rejects(writeBundle(out,async dir=>{
    stage=dir;
    await writeFile(join(dir,'first'),'new');
    await writeFile(join(dir,'last'),'new');
  },async target=>{
    if(target===join(out,'last'))await rm(join(stage,'last'));
    if(target===join(out,'first')){
      if(checkedFirst)throw Error('restore temporarily unavailable');
      checkedFirst=true;
    }
  }),/Recovery files retained/);
  await assert.rejects(writeBundle(out,async()=>{
    assert.equal(await readFile(join(out,'first'),'utf8'),'old');
    throw Error('stop after recovery');
  },async()=>{}),/stop after recovery/);
  assert.deepEqual(await readdir(out),['first']);
});
