// Export reproducible observations to scratch only. Human judgments stay in the review tables.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {inventory} from '../material-research/classify.js';
import {families} from '../material-research/rules.js';
import {variantGroups} from '../../studio/materials/variant-groups.js';

const dir='artifacts/material-quality/',out=dir+'evidence/';
mkdirSync(out,{recursive:true});
const json=name=>JSON.parse(readFileSync(dir+name+'.json'));
const sha=path=>createHash('sha256').update(readFileSync(path)).digest('hex');
const before='b8ad2c2bdae0c515fedd1a913028fc8752a55bc54a450a0ad76504ad83d45b9e';
assert.equal(sha(dir+'measurements.json'),before,'Native measurements differ from 2026-12-14');
const rows=inventory(),parts=new Map(rows.map(x=>[x.part.id,x]));
const source=json('measurements'),original=new Map(source.flatMap(s=>s.rows.map(r=>[r.id,r])));
const data=json('current'),editor=new Map(json('editor').map(r=>[r.id,r]));
const cards=new Map(variantGroups.flatMap(g=>g.map(id=>[id,g[0]])));
const layers=json('sheets/L'),sources=json('sheets/S'),basics=json('sheets/B');
const scope=new Set(['fire','electric','ice','smoke']);
const visible=new Map(layers.map((r,i)=>[r.id,i+1]));
const count=a=>new Set(a).size;
assert.deepEqual([original.size,editor.size,parts.size,count(data.map(r=>r.id)),
  count(data.map(r=>cards.get(r.id)??r.id)),cards.size,variantGroups.length,
  visible.size,sources.length,basics.length],[1890,1890,1890,1890,1584,413,107,104,102,63]);
assert.ok(!data.some(x=>x.baseMismatch));
assert.ok(data.every(x=>!x.quality||x.now.sha256!==x.ungraded.sha256));
const csv=(name,header,lines)=>{
  const field=x=>'"'+String(x??'').replaceAll('"','""')+'"';
  writeFileSync(out+name+'.csv','\uFEFF'+[header,...lines].map(a=>a.map(field).join(',')).join('\n')+'\n');
};
const num=(arr,test)=>arr.filter(test).length;
const four=data.filter(r=>scope.has(parts.get(r.id).family));
const selected=four.filter(r=>original.get(r.id).flags.length);
assert.deepEqual(selected.map(x=>x.id),layers.slice(0,72).map(x=>x.id));
assert.ok(four.every(x=>!x.now.flags.length||visible.has(x.id)));
assert.deepEqual([...new Set(four.map(x=>parts.get(x.id).part.source))].sort(),sources.map(s=>s.id));
const flags=r=>r.flags.join(' ');
const windows=r=>r.windows.map(x=>x.join('~')).join(' ');
csv('before72',['재료 ID','재질','기존 신호','활성 구간','정점','SHA256'],selected.map(({id})=>{
  const old=original.get(id);
  return [id,families[parts.get(id).family],flags(old),windows(old),old.peak,old.sha256];
}));
csv('measure',['재료 ID','카드 대표 ID','재질','시드','원 크기','좌우 각 px','상하 각 px','보정 %','원본 신호','여백만 신호','현재 신호',
  '전체 F','활성 구간','원 정점','현재 정점','이전 경계 F','여백만 경계 F','현재 경계 F','추가 영역 사용 F','첫 추가 F','확장 후 외곽 F',
  '어두움 누적 px','밝음 누적 px','어두움 최대 px','밝음 최대 px','반복 차','P95','최대 신호',
  '원본 SHA256','여백만 SHA256','현재 SHA256','편집기 대조 F','색 차이 px','발광 차이 px','분리 검토'],
  data.map(({id,pad,quality,seed,now,ungraded})=>{
    const old=original.get(id),raw=ungraded??now,{part,family}=parts.get(id),check=editor.get(id);
    return [id,cards.get(id)??id,families[family],seed,part.size.join('x'),...pad,quality?.strength??0,
      flags(old),flags(raw),flags(now),now.frames,windows(now),old.peak,now.peak,old.edgeFrames,raw.edgeFrames,now.edgeFrames,
      pad.some(Boolean)?now.out:null,now.firstOut,pad.some(Boolean)?now.outer:null,now.darkPixels,now.brightPixels,now.maxDark,now.maxBright,
      now.loopDelta,now.p95,now.peakSignal,old.sha256,raw.sha256,now.sha256,check.i,check.color,check.light,
      visible.has(id)?'L'+visible.get(id):scope.has(family)?'확인 못 함':'범위 밖'];
  }));
const facts=r=>[r.id,r.seed,r.page,r.row,r.frames.join(' '),r.contextF,r.metrics.frames,
  windows(r.metrics),r.metrics.lit,r.metrics.firstLight,r.metrics.lastLight,r.metrics.ink,r.metrics.sha256];
const head=['ID','시드','도판','행','1~5열 F','9열 F','전체 F','활성 구간','발광 F 수','첫 발광','끝 발광','색상 F 수','SHA256'];
csv('sources',[...head,'원본 합성 SHA256','관련 재질','빛 ID','전체 ID'],
  sources.map(r=>{
    const group=rows.filter(x=>x.part.source===r.id);
    return [...facts(r),source.find(s=>s.id===r.id).sha256,
      [...new Set(group.filter(x=>scope.has(x.family)).map(x=>families[x.family]))].join(' '),
      r.light.join(' '),group.map(x=>x.part.id).join(' ')];
  }));
csv('basics',[...head,'종류'],basics.map(r=>[...facts(r),r.title]));
const changed=data.filter(x=>flags(original.get(x.id))!==flags(x.now));
csv('changes',['재료 ID','원본 신호','여백만 신호','현재 신호','이전 경계 F','현재 경계 F'],
  changed.map(x=>[x.id,flags(original.get(x.id)),flags(x.ungraded??x.now),flags(x.now),original.get(x.id).edgeFrames,x.now.edgeFrames]));
const sum=a=>a.reduce((s,x)=>s+x.metrics.frames,0);
console.log('frames',data.reduce((s,x)=>s+x.now.frames,0),sum(layers),sum(sources),sum(basics));
console.log('light IDs',sources.flatMap(x=>x.light).length,'changed',changed.length);
for(const f of [...scope,'four','all']){
  const a=f==='all'?data:f==='four'?four:four.filter(x=>parts.get(x.id).family===f);
  console.log(f,a.length,num(a,x=>original.get(x.id).flags.length),num(a,x=>x.now.flags.length),
    num(a,x=>x.pad.some(Boolean)),num(a,x=>x.quality),num(a,x=>visible.has(x.id)));
}
console.log('editor differences',num([...editor.values()],x=>x.color||x.light));
