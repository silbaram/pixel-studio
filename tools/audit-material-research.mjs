import {mkdirSync,readFileSync,writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import assert from 'node:assert/strict';
import {materialCatalog} from '../src/effects/material-parts/catalog.js';
import {variantGroups} from '../studio/materials/variant-groups.js';
import {families,evidence} from './material-research/rules.js';
import {inventory,summarize} from './material-research/classify.js';

const out=new URL('../docs/material-research/',import.meta.url);
function csvField(value){
  const s=String(value);
  return /[",\n\r]/.test(s)?'"'+s.replaceAll('"','""')+'"':s;
}

export function reports(rows=inventory()){
  const indexed=new Map(rows.map(r=>[r.part.id,r]));
  const baseline=readFileSync(new URL('../archive/quality/Original.csv',out),'utf8')
    .trimEnd().split(/\r?\n/).slice(1).map(line=>line.slice(0,line.indexOf(',')));
  assert.equal(rows.length,indexed.size,'Duplicate part in research inventory');
  assert.deepEqual([...indexed.keys()].sort(),baseline.sort(),'Original ID mismatch');
  assert.deepEqual([...indexed.keys()].sort(),materialCatalog.map(p=>p.id).sort(),'Catalog mismatch');

  const cards=new Map();
  let cross=0;
  for(const ids of variantGroups){
    if(new Set(ids.map(id=>indexed.get(id)?.family)).size>1)cross++;
    for(const id of ids){
      assert.ok(indexed.has(id)&&!cards.has(id),'Invalid option '+id);
      cards.set(id,ids[0]);
    }
  }
  const headings=['재료 ID','원본 분류','원본 이름','원본 주제','레이어','기존 역할','연구 분류','분류 근거','추가 판독','단서','시작 프레임','마지막 프레임','대표 프레임','재료 카드 대표 ID'];
  const csv=[headings];
  for(const {part:p,category,theme,family,method,reason} of rows){
    assert.ok(category&&families[theme]&&families[family]&&evidence[method]&&reason,p.id);
    csv.push([p.id,category,p.title,families[theme],p.label,p.roleName,families[family],evidence[method],
      method==='mixed'||method==='context'?'필요':'',reason,p.first,p.last,p.poster,cards.get(p.id)??p.id]);
  }
  const total=rows.length,sourceCount=new Set(rows.map(r=>r.part.source)).size;
  const cardCount=total-cards.size+variantGroups.length;
  const stats=summarize(rows);
  const sums=['count','specific','shared','context','mixed'].map(key=>stats.reduce((sum,s)=>sum+s[key],0));
  assert.equal(total,sums[0]);
  assert.equal(total,sums.slice(1).reduce((sum,n)=>sum+n,0));
  const summary=[
    '# 재질별 분리 재료 수','',
    '[판독 기준](README.md) · [전체 분류표](CLASSIFICATION.csv) · [원본과 레이어 재생](../../tools/material-research/index.html)','',
    '원본 '+sourceCount+'개 · 분리 재료 '+total+'개 · 재료 카드 '+cardCount+'종 · 옵션 묶음 '+variantGroups.length+'개','',
    '| 연구 분류 | 관련 원본 | 재료 합계 | 개별 단서 | 공통 기능 | 맥락 추정 | 묶음 출력 |',
    '| --- | ---: | ---: | ---: | ---: | ---: | ---: |',
    ...stats.map(({family,sources,count,specific,shared,context,mixed})=>
      '| ['+families[family]+'](../../tools/material-research/index.html?family='+family+') | '+[sources,count,specific,shared,context,mixed].join(' | ')+' |'),
    '| 전체 | '+sourceCount+' | '+sums.join(' | ')+' |','',
    '관련 원본 수는 각 행에서 중복을 제거했다. 한 원본의 레이어가 여러 재질에 속할 수 있어 행별 원본 수를 합하지 않는다. 재료 합계에서는 모든 ID를 한 번씩 센다.','',
    '맥락 추정과 묶음 출력 '+(sums[3]+sums[4])+'개는 추가 판독 대상으로 표시했다. 공통 기능에는 다른 재질을 보조하는 발광과 입자도 포함된다. 분류 수로 완성도나 독립적인 효과 수를 판단할 수 없다.','',
    '기존 옵션 묶음 중 '+cross+'개가 둘 이상의 연구 분류에 걸쳐 있다. 이 수치는 추정도 포함한다. 기존 묶음과 옵션 ID는 유지한다.','',
    '이 표는 `node tools/audit-material-research.mjs --write`로 생성한다.',''
  ];
  return {
    'CLASSIFICATION.csv':'\uFEFF'+csv.map(row=>row.map(csvField).join(',')).join('\n')+'\n',
    'SUMMARY.md':summary.join('\n')
  };
}

if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  const mode=process.argv[2]??'--check';
  if(!['--check','--write'].includes(mode)||process.argv.length>3)throw Error('Expected --check or --write');
  const result=reports();
  if(mode==='--write')mkdirSync(out,{recursive:true});
  for(const [name,data] of Object.entries(result)){
    const url=new URL(name,out);
    if(mode==='--write')writeFileSync(url,data);
    else assert.ok(readFileSync(url,'utf8').replaceAll('\r\n','\n')===data,'Review stale '+name);
    console.log(mode,name);
  }
}
