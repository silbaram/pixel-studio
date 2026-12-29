// Pin the appearance actually delivered by the editor before extracting shared
// drawing code. Normal runs are read-only. --write is for reviewed changes.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync,writeFileSync} from 'node:fs';
import {createCatalogCueProject} from '../src/core/guided-authoring.js';
import {compileProject,renderProject} from '../src/core/runtime.js';
import {addedSamples,materialSamples} from './material-samples.mjs';
import {readSurvey} from './material-conversion/csv.js';

// The 63 approved samples and the shapes added since are separate tables.
const tables=[
  {name:'samples',read:materialSamples,file:new URL('../docs/archive/design-system/BASELINE.csv',import.meta.url)},
  {name:'added samples',read:addedSamples,file:new URL('../docs/design-system/GROUND-SMOKE.csv',import.meta.url)}
];
const seed=5;
const args=process.argv.slice(2);
if(args.length>1||args.some(arg=>!['--check','--write'].includes(arg)))
  throw Error('Usage: node tools/audit-design-system.mjs [--check | --write]');

function player(cue){
  const project=createCatalogCueProject(cue,seed),compiled=compileProject(project);
  const draw=t=>renderProject(project,t,{compiled,planesOnly:true}).frame;
  return {project,draw};
}
const bytes=plane=>Buffer.from(plane.buffer,plane.byteOffset,plane.byteLength);
const equal=(a,b)=>bytes(a).equals(bytes(b));

function measure({key,cue,kind}){
  const {project,draw}=player(cue),{duration,fps,width,height}=project;
  const count=Math.ceil(fps*duration-1e-9);
  const ink=createHash('sha256'),light=createHash('sha256');
  let previous,held=0,first=-1,last=-1,visible=0,partialFrames=0;
  const {glow}=cue.options;
  const other=glow===undefined?null:player({...cue,options:{...cue.options,glow:glow?0:1}});
  for(let i=0;i<count;i++){
    const t=i/fps,frame=draw(t);
    ink.update(frame.color);
    light.update(frame.light);
    if(i%2&&equal(previous.color,frame.color)&&equal(previous.light,frame.light))held++;
    previous=frame;
    let seen=false,partial=false;
    for(let j=0;j<frame.color.length;j++){
      const a=frame.color[j]>>>24;
      if(a||frame.light[j]&0xffffff)seen=true;
      if(a>0&&a<255)partial=true;
    }
    if(seen){
      if(first<0)first=i;
      last=i;
      visible++;
    }
    if(partial)partialFrames++;
    if(other){
      const alt=other.draw(t);
      assert.ok(equal(frame.color,alt.color),key+' 발광 강도에 따라 색상 변경 F'+i);
      assert.ok(!(glow?alt:frame).light.some(p=>p&0xffffff),key+' 발광 0에서 빛 발생 F'+i);
    }
  }
  assert.ok(visible,key+' 전체가 빈 그림');
  const end=draw(duration);
  assert.ok(!end.color.some(p=>p>>>24)&&!end.light.some(p=>p&0xffffff),key+' 종료 후 잔류');
  // Measure a separate, exact 40% sample. Count occupied RGB values only.
  const sample=draw(duration*.4),colors=new Set(),lights=new Set();
  let opaque=0,partial=0;
  for(let i=0;i<sample.color.length;i++){
    const c=sample.color[i],a=c>>>24,l=sample.light[i]&0xffffff;
    if(a)colors.add(c&0xffffff);
    if(a===255)opaque++;
    else if(a)partial++;
    if(l)lights.add(l);
  }
  return {'표본':key,'종류':kind,'시드':seed,'크기':width+'x'+height,'길이 초':duration,
    'fps':fps,'프레임':count,'첫 F':first,'마지막 F':last,'표시 F':visible,
    '일치 쌍':held,'전체 쌍':Math.floor(count/2),'반투명 포함 F':partialFrames,
    '40% 색상 수':colors.size,'40% 빛 수':lights.size,'40% 불투명 px':opaque,'40% 반투명 px':partial,
    '색상 SHA256':ink.digest('hex'),'발광 SHA256':light.digest('hex')};
}

const line=fields=>fields.map(f=>'"'+String(f).replaceAll('"','""')+'"').join(',');
for(const {name,read,file} of tables){
  const rows=Array.from(read(),measure);
  const csv=[line(Object.keys(rows[0])),...rows.map(row=>line(Object.values(row)))].join('\n')+'\n';
  let same=true;
  if(args.includes('--write'))writeFileSync(file,csv);
  else{
    const previous=readSurvey(readFileSync(file,'utf8')),current=readSurvey(csv);
    for(const key of new Set([...previous.keys(),...current.keys()])){
      const a=previous.get(key),b=current.get(key);
      const changed=!a?['표본 추가']:!b?['표본 누락']:
        [...new Set([...Object.keys(a),...Object.keys(b)])].filter(k=>a[k]!==b[k]);
      if(!changed.length)continue;
      console.error(key,changed.join(', '));
      same=false;
    }
  }
  if(!same)process.exitCode=1;
  console.log(rows.length+' '+name+', '+rows.reduce((sum,r)=>sum+r['프레임'],0)+' frames',
    args.includes('--write')?'written':same?'verified':'changed');
}
