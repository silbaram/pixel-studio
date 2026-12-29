// Compare the enhanced, active-only parts to the currently available
// procedural styles. A single counterexample is sufficient to reject a
// candidate. A positive decision needs every frame and both occlusion passes.
import {readFileSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {materialCatalog} from '../src/effects/material-parts/catalog.js';
import {partRenderBounds} from '../src/effects/material-parts/render-bounds.js';
import {materialSources} from '../src/effects/material-parts/index.js';
import {partEffectId} from '../src/effects/material-parts/stage.js';
import {materialPresets,applyMaterialPreset} from '../src/effects/material-presets.js';
import {ringPresets,applyRingPreset,conversionFor} from '../src/effects/ground-ring-presets.js';
import {createGuidedCue,createCatalogCueProject} from '../src/core/guided-authoring.js';
import {materialById,baseStyles} from '../src/effects/stage-materials.js';
import {renderProject} from '../src/core/runtime.js';
import {reviewRing} from './ground-rings/compare.js';
import {baseOf} from '../studio/materials/variants.js';
import {readSurvey} from './material-conversion/csv.js';

const root=new URL('../docs/archive/quality/',import.meta.url);
function records(name){
  const data=readSurvey(readFileSync(new URL(name,root),'utf8'));
  assert.equal(data.size,materialCatalog.length);
  return data;
}

// Compare in local coordinates, not by sheet size or thumbnail scale.
// Scan the union of occupied cells, including light-only pixels.
function shape(project,t,origin){
  const {frame:f}=renderProject(project,t,{planesOnly:true});
  const [x,y]=origin??[f.w/2,f.h/2];
  const cells=new Map();
  for(let i=0;i<f.color.length;i++)if(f.color[i]||f.light[i]){
    cells.set((Math.floor(i/f.w)-y)*4096+i%f.w-x,[f.color[i],f.light[i]]);
  }
  return cells;
}
function differs(a,b){
  let n=0;
  for(const [id,[c,l]] of a){
    const other=b.get(id);
    if(!other||other[0]!==c||other[1]!==l)n++;
  }
  for(const id of b.keys())if(!a.has(id))n++;
  return n;
}
const roles={body:'part-body',trail:'part-trail',fragment:'part-shards',smoke:'part-smoke',light:'part-glow',wave:'part-ring',line:'part-beam'};
function candidates(id){
  const init=()=>createGuidedCue(id);
  const defaults=baseStyles(materialById(id)).map(style=>{
    const cue=init();
    cue.options.style=style;
    return {name:style,cue};
  });
  const presets=materialPresets(id).map(p=>({name:p.name,cue:applyMaterialPreset(init(),p)}));
  if(id==='part-ring')return [defaults[0],...presets,...ringPresets.map(p=>({name:p.name,cue:applyRingPreset(init(),p.id)}))];
  return [...defaults,...presets];
}
const samples=new Map(Object.values(roles).map(id=>[id,candidates(id)]));
function screen(part,target){
  const cue=createGuidedCue(partEffectId(part)),source=createCatalogCueProject(cue,42);
  const t=(part.poster-part.first)/30;
  // A part can be drawn with more room than the catalogue lists, and its origin moves with it.
  const {origin}=partRenderBounds(part,cue.options.margin);
  const ref=shape(source,t,origin);
  const matches=samples.get(target).map(({name,cue})=>{
    const project=createCatalogCueProject({...cue,duration:source.duration},42);
    return {name,project,count:differs(ref,shape(project,t))};
  });
  const similar=matches.filter(m=>m.count===0);
  for(const m of similar){
    for(let f=part.first;f<=part.last;f++){
      const age=(f-part.first)/30;
      if(differs(shape(source,age,origin),shape(m.project,age))){
        m.rejected=f;
        break;
      }
    }
  }
  const full=similar.filter(m=>m.rejected===undefined);
  return {tested:matches.length,minimum:Math.min(...matches.map(m=>m.count)),full,similar};
}

const original=records('Original.csv'),review=records('REVIEW.csv');
const modes=new Map(materialSources.map(s=>[s.id,s.mode??'native']));
const rows=[['재료 ID','카드 ID','원본','재료','역할','기존 보정 판정','계산 방식','가림','활성 프레임','대조 기본 재료',
  '대조 설정 수','대표 원본 F','대표 F 최소 차이 px','대응 프리셋','전환 판정','근거']];
const totals={};
let compared=0,tests=0;
for(const p of materialCatalog){
  const a=original.get(p.id),r=review.get(p.id);
  assert.equal(+a['전체 프레임'],p.frames,p.id);
  assert.equal(+r['전체 프레임'],p.frames,p.id);
  assert.equal(a['역할'],p.roleName,p.id);
  assert.ok(r['판정']&&a['색상·발광 SHA-256'].length===64);
  const mode=modes.get(p.source),profile=ringPresets.find(d=>d.reference===p.id);
  const target=roles[p.role];
  let decision='독립 유지',reason,screened;
  if(mode==='chain')reason='하위 효과의 시점과 이동을 함께 계산';
  else if(!target)reason='현재 기본 재료에 같은 역할의 그리기 함수가 없음';
  else{
    screened=screen(p,target);
    compared++;
    tests+=screened.tested;
    if(profile){
      const {frames}=reviewRing(profile);
      const bad=frames.filter(f=>Object.values(f.metrics).some(m=>m.color||m.light));
      const delta=frames.reduce((n,f)=>n+f.metrics.single.light,0);
      if(!bad.length){
        assert.ok(screened.full.some(m=>m.name===profile.name),p.id);
        assert.equal(conversionFor(p.id),profile);
        decision='수동 전환';
        reason=frames.length+'프레임 색상·발광, 앞·뒤, 캐릭터 합성 일치';
      }else{
        assert.ok(!conversionFor(p.id));
        decision='보완 후 재검토';
        reason=bad.length+'프레임 가림 차이 · 발광 '+delta+'px';
      }
    }else if(screened.full.length){
      reason='단독 일치 · 앞뒤 가림과 합성 추가 검토 필요';
    }else{
      const evidence=screened.minimum?'대표 프레임 불일치':'재생 중 불일치';
      reason=evidence+(p.sides.length>1?' · 앞뒤 가림 유지':mode==='simulation'?' · 원본 시뮬레이션 유지':' · 고유한 그리기 방식 유지');
    }
  }
  totals[decision]=(totals[decision]??0)+1;
  rows.push([p.id,baseOf(p).id,p.title,p.label,p.roleName,r['판정'],mode,p.sides.join('+'),a['활성 프레임'],
    screened?target:'',screened?.tested??0,screened?p.poster:'',screened?.minimum??'',
    profile?.id??screened?.full.map(m=>m.name).join('/')??'',decision,reason]);
}
const csv=rows.map(row=>row.map(s=>'"'+String(s).replaceAll('"','""')+'"').join(',')).join('\n')+'\n';
function publish(url,contents){
  if(process.argv.includes('--check'))assert.ok(readFileSync(url,'utf8').replaceAll('\r','')===contents,'재료 대응표를 다시 생성하세요.');
  else writeFileSync(url,contents);
}
publish(new URL('CONVERSION.csv',root),csv);
// The review page runs under the same offline-only policy as other tools.
// Group common reasons and reuse names/roles from the local catalog.
const groups=new Map();
for(const [id,row] of readSurvey(csv)){
  const key=row['근거'];
  if(!groups.has(key))groups.set(key,{reason:key,decision:row['전환 판정'],parts:{}});
  groups.get(key).parts[id]=row['대조 설정 수']==='0'?null:[+row['대조 설정 수'],+row['대표 F 최소 차이 px']];
}
publish(new URL('./material-conversion/results.js',import.meta.url),
  '// Generated by npm run audit:conversion. Each pair gives test count and minimum pixel difference.\n'+
  'export const results='+JSON.stringify([...groups.values()],null,1).replace(/\[\s+(\d+),\s+(\d+)\s+\]/g,'[$1,$2]')+';\n');
console.log({rows:rows.length-1,compared,tests,totals});
