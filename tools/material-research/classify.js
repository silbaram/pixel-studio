import {materialCatalog,categories} from '../../src/effects/material-parts/catalog.js';
import {materialSources} from '../../src/effects/material-parts/index.js';
import {subjects} from './subjects.js';
import {families,exceptions,common,ambiguous,notes} from './rules.js';

function indexGroups(groups,prefix='',result=new Map()){
  for(const [family,names] of Object.entries(groups)){
    if(!Object.hasOwn(families,family))throw Error('Unknown family '+family);
    for(const name of Array.isArray(names)?names:names.split(' ')){
      const id=prefix+name;
      if(!name||result.has(id))throw Error('Duplicate or empty assignment '+id);
      result.set(id,family);
    }
  }
  return result;
}

const subject=indexGroups(subjects);
const shared=indexGroups(common);
const individual=new Map();
for(const [source,groups] of Object.entries(exceptions))indexGroups(groups,source+'#',individual);
const sources=new Map(materialSources.map(s=>[s.id,s]));
const cueSubjects=new Map();
for(const [id,theme] of subject){
  if(!sources.has(id))throw Error('Obsolete subject '+id);
  const slug=id.split('/')[1];
  if(cueSubjects.has(slug))throw Error('Ambiguous cue '+slug);
  cueSubjects.set(slug,theme);
}
const byId=new Set(materialCatalog.map(p=>p.id));
for(const id of individual.keys())if(!byId.has(id))throw Error('Obsolete exception '+id);

function classify(part,theme){
  const {id,key,label,category}=part;
  if(individual.has(id))return [individual.get(id),'specific',notes[id]??part.title+'의 '+label+' · '+key];
  if(key.startsWith('cue-')){
    const ref=key.slice(4);
    if(!cueSubjects.has(ref))throw Error('Missing sub-effect '+ref);
    return [cueSubjects.get(ref),'mixed','하위 효과 '+ref+' 전체가 한 단위'];
  }
  if(key==='plane-color'||key==='plane-light'){
    const additive=key==='plane-light';
    return [additive?'light':theme,'mixed',additive?'장면 전체의 가산광':'장면 전체의 색상과 투명도'];
  }
  if(shared.has(key)){
    const family=shared.get(key);
    // Flying sparks can represent a discharge, burning fuel or a generic impact.
    if(family==='particle'){
      if(category==='lightning'&&['spark','sim-spark'].includes(key))
        return ['electric','context','전기 효과의 불티 · 전류와 별개로 확인'];
      if(['fire','ice'].includes(theme))
        return [theme,'context',label+' · 원본의 입자 방출 조건 확인'];
    }
    return [family,'shared',label+' · 공통 '+key+' 동작'];
  }
  if(ambiguous.includes(key)){
    return [theme,'context',label+' · '+part.title+'의 여러 요소가 함께 그려질 수 있음'];
  }
  throw Error('Unclassified pass '+id);
}

export function inventory(){
  return materialCatalog.map(part=>{
    const theme=subject.get(part.source);
    if(!theme)throw Error('Missing source subject '+part.source);
    const [family,method,reason]=classify(part,theme);
    return {part,theme,family,method,reason,category:categories[part.category]};
  });
}

export function summarize(rows){
  const groups=new Map(Object.keys(families).map(family=>[family,
    {family,sources:new Set(),count:0,specific:0,shared:0,context:0,mixed:0}]));
  for(const {family,method,part} of rows){
    const row=groups.get(family);
    row.sources.add(part.source);
    row.count++;
    row[method]++;
  }
  return [...groups.values()].map(r=>({...r,sources:r.sources.size}));
}
