// Deterministic first-pass reading sheets. No browser state, user preferences or edited projects.
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {createCatalogCueProject} from '../../src/core/guided-authoring.js';
import {compileProject,renderProject} from '../../src/core/runtime.js';
import {materialSources,materialFrame,createParts} from '../../src/effects/material-parts/index.js';
import {createBundlePlayer,newBundle,newMaterialLayer} from '../../src/effects/material-parts/bundle.js';
import {composite,clearFrame} from '../../upstream/src/core/fx.js';
import {inventory} from '../material-research/classify.js';
import {materialSamples} from '../material-samples.mjs';
import {backgrounds,createMeter} from '../material-quality/measure.mjs';
import {encodePNG} from '../png.mjs';

const sample=[
  'lightning/lightning-strike#bolt','lightning/lightning-strike#cooling',
  'lightning/ball-lightning#stroke','lightning/chain-lightning#stroke',
  'lightning/spark-arc#stroke','lightning/storm-cloud#stroke',
  'lightning/zap-hit#stroke','lightning/thunderclap#ring',
  'ice/ice-lance#spear','ice/ice-lance#wake','ice/ice-crystal#shape','ice/ice-spikes#blade',
  'ice/ice-spikes#bits-draw','ice/ice-shatter#shape','ice/frost-nova#snowflake','ice/icicle-fall#shape',
  'fire/fireball#body','fire/fireball#tail','fire/campfire#flame-tongue','fire/campfire#lick',
  'fire/torch#paint','fire/flame-pillar#column','fire/flamethrower#flame-tongue','explosions/big-explosion#plume',
  'fire/campfire#smoke-puff','fire/flamethrower#smoke-puff','fire/fireball#smoke',
  'explosions/big-explosion#smoke','explosions/small-explosion#sim-smoke',
  'ice/frost-breath#puff','lightning/storm-cloud#cloud','nature/poison-cloud#plumes'
];
const dir='artifacts/material-quality/',out=dir+'sheets/';
mkdirSync(out,{recursive:true});
const read=file=>JSON.parse(readFileSync(dir+file+'.json'));
const native=read('measurements'),old=new Map(native.flatMap(s=>s.rows.map(r=>[r.id,r])));
const all=inventory(), four=all.filter(r=>['electric','ice','fire','smoke'].includes(r.family));
const sources=new Set(four.map(r=>r.part.source));
const baseline=four.filter(r=>old.get(r.part.id).flags.length).map(r=>r.part.id);
assert.deepEqual([all.length,four.length,sources.size,baseline.length],[1890,357,102,72]);
assert.ok(sample.every(id=>four.some(r=>r.part.id===id)&&!baseline.includes(id)));
const details=new Map(all.map(r=>[r.part.id,r]));
const info=new Map(materialSources.map(s=>[s.id,s]));
function bundle(ids){
  return createBundlePlayer({...newBundle(),timing:'original',layers:ids.map(newMaterialLayer)});
}
function base({cue}){
  const project=createCatalogCueProject(cue,5),compiled=compileProject(project);
  return {frames:Math.ceil(project.fps*project.duration-1e-9),render:i=>
    renderProject(project,i/project.fps,{compiled,planesOnly:true}).frame};
}
function scan(player,loop){
  const meter=createMeter(loop);
  let dark,bright,lit=0,ink=0,firstLight=null,lastLight=null;
  for(let i=0;i<player.frames;i++){
    const f=player.render(i);
    dark??=new Uint8ClampedArray(f.color.length*4);
    bright??=dark.slice();
    meter.push(f,dark,bright);
    if(f.light.some(p=>p&0xffffff)){lit++;firstLight??=i;lastLight=i;}
    if(f.color.some(p=>p>>>24))ink++;
  }
  return {...meter.finish(),lit,ink,firstLight,lastLight};
}
const W=137,H=105,cols=9,rows=9;
function tile(sheet,row,col,frame,bounds,mode='dark'){
  const {w,h}=frame,rgba=new Uint8ClampedArray(w*h*4);
  composite(mode==='off'?{...frame,light:new Uint32Array(w*h)}:frame,rgba,backgrounds[mode]??backgrounds.dark);
  const [l,t,r,b]=bounds;
  const scale=Math.min(5,(W-5)/(r-l),(H-5)/(b-t));
  for(let y=0;y<H-1;y++)for(let x=0;x<W-1;x++){
    const xx=Math.floor((x+.5-(W-1)/2)/scale+(l+r)/2);
    const yy=Math.floor((y+.5-(H-1)/2)/scale+(t+b)/2);
    const at=4*((row*H+y)*cols*W+col*W+x),src=(yy*w+xx)*4;
    let red,green,blue;
    if(xx<0||xx>=w||yy<0||yy>=h){
      [red,green,blue]=mode==='bright'?[216,220,227]:[16,23,34];
    }else{
      red=rgba[src];green=rgba[src+1];blue=rgba[src+2];
    }
    if(mode==='gray')red=green=blue=Math.round(.2126*red+.7152*green+.0722*blue);
    sheet[at]=red;sheet[at+1]=green;sheet[at+2]=blue;sheet[at+3]=255;
  }
}
function draw(type,items){
  const report=[];
  let sheet;
  for(const [i,item] of items.entries()){
    const row=i%rows,page=type+String(1+Math.floor(i/rows)).padStart(2,'0');
    if(!row)sheet=new Uint8Array(W*cols*H*rows*4).fill(110);
    const id=item.id??item.key,source=info.get(id.split('#')[0]);
    const ids=source?.parts.map(p=>source.id+'#'+p.key);
    const player=type==='B'?base(item):bundle(type==='L'?[id]:ids);
    const metrics=scan(player,source?.meta.loop??false);
    if(type==='L')assert.equal(metrics.sha256,item.now.sha256);
    const {peak,windows,bounds}=metrics;
    const start=windows[0][0],end=windows.at(-1)[1];
    const frames=[start,Math.round(start+.25*(end-start)),peak,Math.round(start+.7*(end-start)),end];
    if(windows.length>1&&type==='L'){
      frames[1]=windows[0][1];frames[3]=windows[1][0];
    }
    for(const [c,f] of frames.entries()){
      const frame=player.render(f);
      tile(sheet,row,c,frame,bounds);
      if(c===2)for(const [j,mode] of ['bright','off','gray'].entries())tile(sheet,row,5+j,frame,bounds,mode);
    }
    // Last column: context for isolated parts, unmodified source for bundles, midpoint for basics.
    let contextF=peak;
    if(type==='L'){
      const full=bundle(ids),frame=full.render(peak);
      tile(sheet,row,8,frame,[0,0,frame.w,frame.h]);
    }else if(type==='S'){
      const fx=createParts(id),frame=materialFrame(id),hash=createHash('sha256');
      for(let f=0;f<player.frames;f++){
        if(f)fx.update(1/source.meta.fps);
        fx.draw(clearFrame(frame));
        hash.update(frame.color).update(frame.light);
        if(f===peak)tile(sheet,row,8,frame,[0,0,frame.w,frame.h]);
      }
      assert.equal(hash.digest('hex'),native.find(s=>s.id===id).sha256);
    }else{
      contextF=Math.floor(player.frames/2);
      tile(sheet,row,8,player.render(contextF),bounds);
    }
    const light=ids?.filter(key=>details.get(key).family==='light');
    const entry={page,row:row+1,id,frames,contextF,metrics,
      seed:source?.meta.options.seed??5,loop:source?.meta.loop??false,
      title:type==='S'?source.title:type==='L'?details.get(id).part.label:item.kind,
      family:type==='L'?details.get(id).family:undefined,
      light:type==='S'?light:undefined,flags:type==='L'?old.get(id).flags:undefined};
    report.push(entry);
    if(row===rows-1||i===items.length-1){
      const height=(row+1)*H;
      writeFileSync(out+page+'.png',encodePNG(W*cols,height,sheet.subarray(0,height*W*cols*4)));
      console.log(page);
    }
  }
  writeFileSync(out+type+'.json',JSON.stringify(report)+'\n');
}
const types=process.argv[2]??'BSL';
if(types.includes('B')){
  const samples=[...materialSamples()];
  assert.equal(samples.length,63);
  draw('B',samples);
}
if(types.includes('S'))draw('S',[...sources].sort().map(id=>({id})));
if(types.includes('L')){
  const current=new Map(read('current').map(r=>[r.id,r]));
  const added=four.map(r=>r.part.id).filter(id=>!baseline.includes(id)&&current.get(id).now.flags.length);
  draw('L',[...new Set([...baseline,...sample,...added])].map(id=>current.get(id)));
}
