import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {mkdtemp, readFile, writeFile, rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import vm from 'node:vm';
import {inflateSync} from 'node:zlib';
import {renderProject} from '../src/core/runtime.js';

async function verifyOfflinePreview(files, expected) {
  const html = files['preview.html'].toString();
  const json = html.match(/<script type="application\/json" id="effect-data">([\s\S]*?)<\/script>/)[1];
  const {name, atlas} = JSON.parse(json);
  assert.equal(name, expected.name);
  assert.deepEqual(atlas, JSON.parse(files['atlas.json']));
  assert.ok(files[atlas.meta.image] && files[atlas.meta.vfx.sourceProject]);

  const draws = [], queue = [], ids = {};
  const context = {save(){}, restore(){}, clearRect(){draws.length=0;}, drawImage(...args){draws.push(args);}};
  const canvas = {width:768,height:432,getContext:()=>context,
    getBoundingClientRect:()=>({left:12,top:5,width:384,height:216})};
  let image, now=0;
  const browser = vm.createContext({
    document:{querySelector(selector){
      if(selector==='canvas') return canvas;
      if(selector==='#effect-data') return {textContent:json};
      return ids[selector]??={};
    }},
    Image:class {constructor(){image=this;} async decode(){this.decoded=true;}},
    performance:{now:()=>now}, requestAnimationFrame:fn=>queue.push(fn)
  });
  for(const [,src] of html.matchAll(/<script defer src="([^"]+)"><\/script>/g))
    vm.runInContext(files[src].toString(),browser,{filename:src});
  assert.equal(image.src,atlas.meta.image);
  image.onload();
  assert.equal(queue.length,0,'The preview waits for the decoded sheet');
  await new Promise(setImmediate);
  assert.ok(image.decoded);
  function step(time){now=time;assert.equal(queue.length,1);queue.shift()(now);}
  step(0);
  const first=atlas.frames[0].frame;
  assert.deepEqual(draws[0].slice(1),[first.x,first.y,first.w,first.h,
    canvas.width/2-first.w/2,canvas.height/2-first.h/2,first.w,first.h]);
  for(let time=10;time<50;time+=10){step(time);assert.equal(draws.length,1);}
  now=50;canvas.onpointerdown({clientX:50,clientY:75});
  step(now);
  assert.equal(draws.length,2);
  assert.deepEqual(draws[1].slice(5,7),[76-first.w/2,140-first.h/2]);
  const {durationMs}=atlas.meta.vfx;
  // Both openings on a screen that keeps its pace. From there on any refresh is real time.
  for(let time=60;time<=300;time+=10)step(time);
  assert.ok(durationMs>300);
  step(durationMs+50-0.01);
  const last=atlas.frames.at(-1).frame;
  assert.equal(draws.length,1);assert.deepEqual(draws[0].slice(1,5),[last.x,last.y,last.w,last.h]);
  step(durationMs+50);
  assert.equal(draws.length,0);assert.equal(queue.length,0);
  ids['#replay'].onclick();step(now);
  assert.equal(draws.length,1);
}

function verifySheetPixels(files) {
  const atlas=JSON.parse(files['atlas.json']);
  const project=JSON.parse(files[atlas.meta.vfx.sourceProject]);
  const png=files[atlas.meta.image], compressed=[];
  for(let off=8;off<png.length;){
    const size=png.readUInt32BE(off);
    if(png.toString('ascii',off+4,off+8)==='IDAT')compressed.push(png.subarray(off+8,off+8+size));
    off+=size+12;
  }
  const rows=inflateSync(Buffer.concat(compressed));
  const stride=4*atlas.meta.size.w+1;
  const i=Math.floor(atlas.frames.length/3);
  const {x,y,w,h}=atlas.frames[i].frame;
  const expected=Buffer.from(renderProject(project,i/project.fps).rgba);
  for(let j=0;j<h;j++){
    const offset=(y+j)*stride;
    assert.equal(rows[offset],1);
    const line=rows.subarray(offset+1,offset+stride);
    for(let b=4;b<line.length;b++)line[b]+=line[b-4];
    assert.deepEqual(line.subarray(4*x,4*(x+w)),expected.subarray(j*4*w,(j+1)*4*w));
  }
}

export async function verifyReadyDownload(bytes,unzip,document){
  const files=unzip(bytes);
  verifySheetPixels(files);
  assert.deepEqual(JSON.parse(files['effect.particles.json']),document);
  await verifyOfflinePreview(files, document);
  const dir=await mkdtemp(join(tmpdir(),'vfx-ready-'));
  const cli=fileURLToPath(new URL('../tools/render.mjs',import.meta.url));
  try {
    const source=join(dir,'input.json');
    await writeFile(source,JSON.stringify(document));
    const run=(extra=[])=>spawnSync(process.execPath,[cli,'--project',source,'--out',dir,...extra],{stdio:'ignore'});
    assert.equal(run().status,0);
    const output=join(dir,'vfx-'+document.id+'.zip');
    assert.deepEqual(await readFile(output),bytes,'Browser worker and CLI produce the same ZIP for the same document');
    const edits=join(dir,'edits.json');
    await writeFile(edits,JSON.stringify({[document.emitters[0].id]:{delay:99}}));
    assert.equal(run(['--edits',edits]).status,1);
    assert.deepEqual(await readFile(output),bytes,'Invalid edits preserve previous output');

    await writeFile(edits,JSON.stringify({'layer-1':{color:'#63c9ff',size:4},'layer-3':{delay:0.3}}));
    const result=spawnSync(process.execPath,[cli,'--effect','fire-impact','--view-angle','45','--edits',edits,'--out',dir],{stdio:'ignore'});
    assert.equal(result.status,0);
    const edited=unzip(await readFile(join(dir,'vfx-fire-impact.zip')));
    const tilted=JSON.parse(edited['effect.particles.json']);
    assert.equal(tilted.viewElevation,45);
    const layers=tilted.emitters;
    assert.equal(layers[0].options.color,'#63c9ff');assert.equal(layers[0].options.colorMode,'tint');
    assert.equal(layers[0].options.size,4);assert.equal(layers[2].options.delay,0.3);
    verifySheetPixels(edited);
  } finally {
    await rm(dir,{recursive:true,force:true});
  }
}
