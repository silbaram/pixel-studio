import {mkdir, mkdtemp, rm, writeFile} from 'node:fs/promises';
import {join, resolve} from 'node:path';
import {compileProject, renderProject} from '../src/core/runtime.js';
import {frameSchedule} from '../src/core/export.js';
import {rasterText, textWidth} from '../vendor/pixelfx/font.js';
import {writePngStrips} from './png.mjs';
import {scanComparison} from './comparison-scan.mjs';
import {editableEffectControls} from '../src/core/effect-controls.js';
import {copyPreviewRow, previewFrameIndices} from './contact-sheet.mjs';

function comparisonTimes(before, after, raw) {
  const longer = before.duration >= after.duration ? before : after;
  if (raw === undefined) {
    const frames = frameSchedule(longer);
    return previewFrameIndices(frames.length).map(i=>frames[i].time);
  }
  const tokens = raw.split(',');
  const times = tokens.map(Number);
  if (times.length>12 || tokens.some(token=>!token.trim()) ||
      times.some((t,i)=>!Number.isFinite(t) || t<0 || t>longer.duration || (i>0 && t<=times[i-1])))
    throw Error('--times expects 1–12 increasing sample times in seconds between 0 and '+longer.duration);
  return times;
}

const background = '#142031';
const labelColor = [215,229,240,255];
const frameColor = [12,19,29,255];
const gutter = 4;
const backgroundRgb = Buffer.from(background.slice(1),'hex');

// Both rows in a column always represent the same playback instant.
function* comparisonColumns(before,after,times,scan) {
  if(scan) {
    for(const {time,pixels,changedPixels} of scan.samples) {
      const frames=pixels.map(words=>({width:scan.width,height:scan.height,rgba:new Uint8Array(words.buffer,words.byteOffset,words.byteLength)}));
      yield {time,frames,changed:changedPixels>0};
    }
    return;
  }
  const projects=[before,after], compiled=projects.map(project=>compileProject(project));
  for(const time of times) {
    const frames=projects.map((project,i)=>{
      const {width,height,rgba}=renderProject(project,time,{compiled:compiled[i],background});
      return {width,height,rgba};
    });
    const [a,b]=frames.map(frame=>Buffer.from(frame.rgba.buffer,frame.rgba.byteOffset,frame.rgba.byteLength));
    yield {time,frames,changed:before.width!==after.width || before.height!==after.height || !a.equals(b)};
  }
}

function makeSheet(before, after, times, scan) {
  const header=scan ? 40 : 24;
  const cellWidth = Math.max(before.width,after.width,scan ? 84 : 64);
  const cellHeight = Math.max(before.height,after.height);
  const rows=scan?.sheets.length>1 ? scan.sheets.flatMap(sheet=>[sheet+' before',sheet+' after']) : ['before','after'];
  const margin = Math.max(68,...rows.map(row=>16+2*textWidth(row.toUpperCase())));
  const width = margin + times.length*(cellWidth+gutter);
  const height = header + rows.length*(cellHeight+gutter);
  const labels=new Map();
  function label(text,x,y) {
    rasterText(text,'mini',(dx,dy)=>{
      for(const line of [y+2*dy,y+2*dy+1]){
        if(!labels.has(line)) labels.set(line,[]);
        labels.get(line).push(x+2*dx);
      }
    });
  }
  const columns=[...comparisonColumns(before,after,times,scan)];
  const changedSampleIndices = [];
  for(const [col,{time,changed}] of columns.entries()) {
    if(changed) changedSampleIndices.push(col);
    const left=margin+col*(cellWidth+gutter);
    const caption=Number(time.toFixed(3))+'s';
    label(caption,left+Math.floor((cellWidth-2*textWidth(caption))/2),6);
    if(scan) {
      const first=time===scan.summary.firstChangeSeconds, peak=time===scan.summary.peakChangeSeconds;
      const marker=first && peak ? 'FIRST+PEAK' : first ? 'FIRST' : peak ? 'PEAK' : '';
      if(marker) label(marker,left+Math.floor((cellWidth-2*textWidth(marker))/2),22);
    }
  }
  rows.forEach((name,row)=>label(name.toUpperCase(),8,header+row*(cellHeight+gutter)+Math.floor((cellHeight-10)/2)));
  function* strips() {
    const stride=4*width, fill=Buffer.from(frameColor);
    for(let top=0;top<height;top+=16) {
      const lines=Math.min(16,height-top), strip=Buffer.alloc(stride*lines,fill);
      for(let line=0;line<lines;line++) {
        const y=top+line, offset=line*stride;
        if(y>=header){
          const row=Math.floor((y-header)/(cellHeight+gutter));
          const cellY=(y-header)%(cellHeight+gutter);
          for(const [col,{frames}] of columns.entries()){
            const frame=frames[row], sy=cellY-Math.floor((cellHeight-frame.height)/2);
            if(sy<0 || sy>=frame.height)continue;
            const x=margin+col*(cellWidth+gutter)+Math.floor((cellWidth-frame.width)/2);
            const bytes=frame.width*4;
            copyPreviewRow(strip,offset+4*x,frame.rgba.subarray(sy*bytes,(sy+1)*bytes),scan && backgroundRgb);
          }
        }
        for(const x of labels.get(y)??[]){
          strip.set(labelColor,offset+4*x);
          strip.set(labelColor,offset+4*(x+1));
        }
      }
      yield strip;
    }
  }
  return {width,height,strips,changedSampleIndices,rows};
}

export async function writeComparison({before,after,document,suffix,out,times,scan=false}) {
  const scanned=scan ? scanComparison(before,after) : null;
  const sampleTimes=scanned ? scanned.samples.map(sample=>sample.time) : comparisonTimes(before,after,times);
  const {width,height,strips,changedSampleIndices,rows}=makeSheet(before,after,sampleTimes,scanned);
  const json=JSON.stringify(document,null,2);
  const parent=resolve(out??'artifacts/comparisons');
  await mkdir(parent,{recursive:true});
  // Each run owns both files, even if several agents use the same output directory.
  const dir=await mkdtemp(join(parent,after.id+'-'));
  const image=join(dir,'comparison.png'), project=join(dir,after.id+suffix);
  try {
    await writePngStrips(image,width,height,strips());
    await writeFile(project,json);
  } catch(error) {
    await rm(dir,{recursive:true,force:true});
    throw error;
  }
  const parameterChanges={};
  if(suffix==='.vfx.json')for(const control of editableEffectControls(after)){
    const from=before.params?.[control.key]??control.default, to=after.params?.[control.key]??control.default;
    if(from!==to)parameterChanges[control.key]={from,to,unit:control.unit};
  }
  return {schema:'vfx-studio/comparison@1',id:after.id,rows,...(suffix==='.vfx.json' && {parameterChanges}),
    timesSeconds:sampleTimes,changedSampleIndices,...(scanned && {scan:scanned.summary}),image,project};
}
