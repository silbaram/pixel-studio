import {readFileSync} from 'node:fs';
import {harvestedPresets} from '../../src/effects/particle-lab-data.js';
import {auditParticleCatalog} from '../../studio/particles/particles-catalog.js';
import {probeLayers} from './probes.mjs';
import {materialSources} from '../../src/effects/material-parts/index.js';
import {splitResults} from '../../docs/material-audit/split-data.js';

export const roleText=readFileSync(new URL('roles.txt',import.meta.url),'utf8');
export function readRoles(text){
  const roles={},families={},lookup=new Map();
  const valid=id=>/^[a-z][a-z-]*$/.test(id)&&!Object.hasOwn(Object.prototype,id);
  let role;
  for(const row of text.trim().split(/\r?\n/)){
    const header=row.startsWith('[')&&row.endsWith(']');
    const [id,name,labels,extra]=(header?row.slice(1,-1):row).split('|');
    if(!valid(id)||!name||extra!==undefined)throw Error('Invalid classification row '+row);
    if(header){
      if(roles[id]||labels!==undefined)throw Error('Invalid role: '+row);
      role=id;roles[id]=name;
    }else{
      if(!role||families[id]||!labels)throw Error('Invalid family: '+row);
      families[id]={role,name};
      for(const label of labels.split(',')){
        if(!label.trim()||lookup.has(label))throw Error('Invalid or repeated label: '+label);
        lookup.set(label,id);
      }
    }
  }
  return {roles,families,lookup};
}

// An emitter observed in the parent is a lead only. Never identify a layer
// solely by a matching kind, or assign the whole preset to an isolated pass.
const nativeHints={
  spark:['spark'],ember:['ember'],smoke:['smoke'],dust:['dust'],snow:['flake'],
  mist:['vapour'],shards:['shard'],debris:['shard','chunk','grit'],rubble:['grit','chunk'],
  chips:['chunk','shard'],flame:['fire'],droplet:['drip'],mote:['mote'],
  'star-mote':['star'],streak:['streak'],'hot-chips':['spark','grit']
};

// These groups are scoped to one source, not to a family of similar names.
const dependencies={
  'fire/fireball':[
    {id:'cooling',name:'불꽃에서 연기로',line:57,labels:['연기','불꽃 꼬리'],
      reason:'같은 입자의 화염 수명과 식은 뒤의 위치를 먼저 계산합니다. 표시 스위치는 나누고 입자 생성과 이동 계산은 한 번만 유지합니다.'},
    {id:'head',name:'화염구 중심 이동',line:53,labels:['불꽃 본체','외곽 불꽃','중심 화염구','표면 불티','발광'],
      reason:'시드와 시간에서 계산한 중심점 hx, hy를 공유합니다. 본체를 숨겨도 이 좌표를 유지해야 외곽 불꽃과 빛이 함께 움직입니다.'}
  ],
  'ice/ice-lance':[
    {id:'pulse',name:'창을 따라가는 빛',line:92,labels:['창 본체','발광'],
      reason:'길이와 진행률에서 계산한 pulse를 창의 밝은 면과 발광 중심이 함께 씁니다. 기준점을 같은 시각에 갱신합니다.'}
  ],
  'impacts/hit-spark':[
    {id:'random',name:'섬광과 입자의 난수 순서',line:44,labels:['불티와 파편','십자 섬광과 중심핵'],
      reason:'광선의 기울기와 길이를 뽑은 뒤 같은 난수 생성기에서 입자 속도를 뽑습니다. 한쪽을 숨길 때도 초기화 순서를 보존합니다.'}
  ]
};
const bundles={
  'impacts/hit-spark#불티와 파편':'불티와 모래알이 같은 Particles 인스턴스에서 갱신됩니다. 두 종류를 함께 두고 한 번만 갱신합니다.',
  'impacts/hit-spark#십자 섬광과 중심핵':'광선과 마름모 핵이 첫 세 프레임의 시간 분기를 공유합니다. 하나의 타격 모양으로 둡니다.'
};
const independent={
  'fire/fireball#잔불':'자체 발생 주기와 낙하 계산만 유지합니다. 화염구 중심과 연기 계산은 생략했습니다.',
  'ice/ice-lance#서리 잔상':'길이와 진행률로 폭이 변하는 띠와 그 안의 빛을 그립니다. 창 본체 계산은 생략했습니다.',
  'ice/ice-lance#냉기 입자':'창 길이를 출발 범위로 전달합니다. 개별 입자의 수명 주기와 확산만 유지합니다.',
  'ice/ice-lance#결정 파편':'길이로 출발 위치를 정하고 자체 회전과 반짝임을 유지합니다.',
  'ice/ice-lance#속도선':'독립된 시간 주기와 시드로 직선을 그립니다. 창 길이를 바꾼 시험에서도 궤적이 유지됐습니다.',
  'ice/ice-lance#냉기 고리':'진행률과 창 길이로 중심을 정하고, 진행률에 따라 반경을 키웁니다. 고리 안의 빛도 함께 그립니다.',
  'ice/ice-lance#후면 결정':'창 길이에서 끝점을 구해 세 갈래 결정만 그립니다. 전체 창의 움직이는 빛은 생략했습니다.',
  'impacts/hit-spark#순간광':'자체 경과 시간과 명중 위치, 방향으로 밝기를 계산합니다. 불티 시뮬레이션은 생략했습니다.',
  'impacts/hit-spark#잔광':'광원 세 개와 자체 수명 갱신만 남겼습니다. 다른 입자의 난수 계산은 생략했습니다.'
};

const tally=(rows,key)=>{
  const out=new Map();
  for(const r of rows)out.set(r[key],(out.get(r[key])??0)+1);
  return Object.fromEntries(out);
};

export async function classify(effects,text=roleText){
  const {roles,families,lookup}=readRoles(text);
  const records=[],seen=new Set(),used=new Set(),probes={},groups={};
  const presets=new Map(harvestedPresets.map(p=>[p.origin.path+'#'+p.kind,p.id]));
  for(const effect of effects){
    if(effect.mode==='chain')continue;
    const {id:source,proof}=effect;
    const split=materialSources.find(m=>m.id===source);
    if(split&&split.sha256!==effect.sha256)throw Error('Stale material source: '+source);
    const probe=proof?await probeLayers(source):null;
    if(probe)probes[source]={options:probe.options,variants:probe.variants};
    for(const group of dependencies[source]??[]){
      if(!probe||group.labels.some(l=>!effect.candidates.includes(l)))throw Error('Stale dependency: '+group.id);
      groups[source+'#'+group.id]={...group,source};
    }
    for(const [i,label] of effect.candidates.entries()){
      const id=source+'#'+label;
      if(seen.has(id))throw Error('Duplicate occurrence: '+id);
      seen.add(id);
      const key=lookup.has(id)?id:label;
      const family=lookup.get(key);
      if(!family)throw Error('Unclassified: '+id);
      used.add(key);
      const item={id,source,label,role:families[family].role,family};
      const matches=(nativeHints[family]??[]).filter(k=>effect.stats.kinds.includes(k));
      if(matches.length)item.hints=matches.map(kind=>({kind,preset:presets.get(effect.sourcePath+'#'+kind)??null}));
      if(probe){
        const result=probe.results[i];
        if(result.line!==proof.layers[i]?.line||proof.layers[i].label!==label)throw Error('Changed split: '+id);
        const group=dependencies[source].find(g=>g.labels.includes(label));
        if(group)item.group=source+'#'+group.id;
        if(result.exact){
          if(group||!independent[id]||result.exact!==effect.stats.frames*probe.variants)throw Error('Invalid solo proof: '+id);
          item.status='independent';item.note=independent[id];
        }else if(bundles[id]){
          item.status='bundle';item.note=bundles[id];
        }else if(group)item.status='shared';
        else throw Error('Missing extraction rule: '+id);
        item.test={...result,index:i};
      }else item.status=item.hints?'emitter':'review';
      // Candidate names were recorded before extraction. A generic draw pass
      // may group several candidates, so only link reviewed one-to-one splits.
      if(split&&!split.mode){
        const part=split.parts.find(p=>p.label===label);
        const evidence=splitResults[source].layers.find(p=>p.key===part?.key);
        if(!evidence?.visible||!!evidence.exact!==part.solo)throw Error('Missing live proof: '+id);
        item.split={...evidence,lines:part.lines};
        if(!probe){
          item.status=part.solo?'independent':'shared';
          item.note=part.solo?'이 재료만 실행하는 코드와 원본에서 해당 부분만 켠 결과를 비교했습니다.':split.note;
        }
        if((item.status==='independent')!==part.solo)throw Error('Inconsistent isolation: '+id);
      }
      records.push(item);
    }
  }
  for(const key of lookup.keys())if(!used.has(key))throw Error('Unused classification: '+key);
  const names=tally(records,'label');
  const tested=records.filter(r=>r.test);
  const {sourcePresets,exactDuplicateGroups,equivalenceGroups}=auditParticleCatalog(harvestedPresets);
  const signatures=tally(tested.map(r=>r.test),'signature');
  const stats={total:records.length,names:Object.keys(names).length,repeated:Object.values(names).filter(n=>n>1).length,
    byRole:tally(records,'role'),byFamily:tally(records,'family'),byStatus:tally(records,'status'),
    standaloneFrames:tested.reduce((n,r)=>n+r.test.exact,0),
    split:{sources:materialSources.length,parts:materialSources.reduce((n,m)=>n+m.parts.length,0),
      matched:records.filter(r=>r.split).length,standalone:materialSources.flatMap(m=>m.parts).filter(p=>p.solo).length,
      exact:Object.values(splitResults).reduce((n,r)=>n+r.exact,0)},
    identicalPreviews:Object.values(signatures).filter(n=>n>1).length,
    presets:{total:sourcePresets,exactDuplicateGroups,equivalenceGroups}};
  return {schema:'pixel-studio/material-classification@1',roles,families,groups,probes,stats,records};
}
