import {getMaterial,searchMaterials} from '../../src/effects/material-parts/catalog.js';
import {variantGroups} from './variant-groups.js';
import {pickMaterial} from './revisions.js';

const byId=new Map();
for(const ids of variantGroups){
  const options=ids.map(getMaterial);
  for(const id of ids)byId.set(id,options);
}
export const variantsOf=part=>byId.get(part.id)??[part];
export const baseOf=part=>byId.get(part.id)?.[0]??part;

// Search the individual options first. A matching deep link, favorite or
// source must still show its own artwork even if another item heads the set.
export function searchMaterialGroups(filters={},preferredId){
  const matches=searchMaterials(filters),cards=new Map();
  for(const part of matches){
    const key=baseOf(part).id;
    if(!cards.has(key)||part.id===preferredId)cards.set(key,part);
  }
  return {items:[...cards.values()],matches};
}

export function switchBundleVariant(layers,index,part){
  const current=layers[index];
  if(!current||!byId.get(current.id)?.includes(part))throw Error('같은 재료의 옵션을 선택하세요.');
  if(current.id===part.id)return;
  if(layers.some(l=>l.id===part.id))throw Error('이미 담은 재료 옵션입니다.');
  layers[index]={...pickMaterial(part.id),hidden:current.hidden,delay:current.delay};
}
