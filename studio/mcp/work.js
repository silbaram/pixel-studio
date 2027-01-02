// Shared trust boundary for the editor and the local stdio server. The bridge
// never carries executable projects, personal source collections or a skill.
import {GUIDED_SCHEMA,serializeGuidedDocument} from '../../src/core/guided-authoring.js';
import {gapsOf,placeAtStart} from '../easy/layer-links.js';
import {defaultPlacement} from '../../src/core/placement.js';
import {elevationFor} from '../../src/core/stage-view.js';
import {planMaterial} from '../ai/plan-materials.js';

export const frame=t=>Math.round(t*30*1e6)/1e6;
export const endOf=doc=>Math.max(0,...doc.cues.filter(c=>c.enabled).map(c=>Math.ceil((c.delay+c.duration)*30-1e-6)));

export function checkedWork(doc){
  if(doc?.schema!==GUIDED_SCHEMA||doc.scene?.type!=='layers'||doc.sources||doc.particleSources)
    throw Error('내장 재료와 효과로 만든 자유 레이어 VFX만 지원합니다. 외부 원본·개인 소스·스킬은 그대로 두었습니다.');
  serializeGuidedDocument(doc);
  return doc;
}
export function describeWork(doc){
  const beats=doc.beats?{launch:frame(doc.beats.launch),hit:frame(doc.beats.hit)}:null;
  return {name:doc.name,id:doc.id,seed:doc.seed,fps:30,frames:endOf(doc),beats,board:doc.board,
    layers:doc.cues.map(c=>{
      const gap=gapsOf(doc,c),angle=elevationFor(doc,c);
      return {id:c.id,material:c.effect,enabled:c.enabled,start:frame(c.delay),frames:frame(c.duration),
        link:c.link,follow:c.follow,gap:gap&&frame(gap.start),endGap:gap?.end===undefined?undefined:frame(gap.end),
        x:c.offsetX,y:c.offsetY,anchorAtStart:placeAtStart(doc,c),placement:c.placement??defaultPlacement,
        keyframes:c.motion,group:c.group,blend:c.blend,cycle:c.cycle,settings:c.options,
        ...(angle!==undefined?{viewElevation:angle}:{}),
        canSwap:!!planMaterial(c.effect)&&!c.originalPart};
    })};
}

const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
// Compare actual resulting fields, including secondary changes made by the
// editor. A follower may move even though no field on it was edited.
export function diffWork(before,after){
  const rows=[];
  function compare(a,b,layer,path=''){
    for(const key of new Set([...Object.keys(a),...Object.keys(b)])){
      if(same(a[key],b[key]))continue;
      if(a[key]&&b[key]&&typeof a[key]==='object'&&typeof b[key]==='object'&&!Array.isArray(a[key]))
        compare(a[key],b[key],layer,path+key+'.');
      else{
        const time=['delay','duration','launch','hit','cycle'].includes(key);
        const value=x=>x===undefined?null:time?frame(x):x;
        rows.push({layer,field:path+key+(time?' (F)':''),before:value(a[key]),after:value(b[key])});
      }
    }
  }
  const {cues:old,...a}=before,{cues:next,...b}=after;
  compare(a,b,null);
  for(const [i,c] of next.entries()){
    if(!old[i])rows.push({layer:c.id,field:'추가',before:null,after:c.effect});
    else{
      if(old[i].id!==c.id)throw Error('기존 레이어의 순서나 ID를 바꿀 수 없습니다.');
      compare(old[i],c,c.id);
    }
  }
  if(next.length<old.length)throw Error('기존 레이어를 지우는 변경은 지원하지 않습니다.');
  for(const r of rows){
    const c=next.find(c=>c.id===r.layer);
    if(!c?.link||!before.beats||!after.beats)continue;
    const gap1=gapsOf(before,old.find(x=>x.id===c.id)??c),gap2=gapsOf(after,c);
    if(!gap1)continue;
    if(r.field==='delay (F)'&&gap1.start===gap2.start||
       r.field==='duration (F)'&&c.link==='flight'&&gap1.end===gap2.end)r.via='linked';
  }
  for(const c of next){
    if(c.follow&&rows.some(r=>r.layer===c.follow&&/^(offset|motion|delay|duration)/.test(r.field)))
      rows.push({layer:c.id,field:'위치 추종',before:c.follow,after:'본체의 경로나 시점이 바뀜',via:'linked'});
  }
  return rows;
}
