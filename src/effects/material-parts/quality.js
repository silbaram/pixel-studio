import {fireProfiles,gradeFire} from './fire-quality.js';
import {elementProfiles,elementStyle,gradeStrike} from './element-quality.js';
import {repairProfiles,repairStyle} from './line-repairs.js';
export const qualityVersion='enhanced-v2';
export const legacyQuality='enhanced-v1';
// Only these six parts were ever written with the pilot format.
const pilotParts=new Set([
  'fire/fireball#body','fire/fireball#tail','fire/fireball#glow',
  'explosions/big-explosion#flashes','explosions/big-explosion#shell','explosions/big-explosion#wave'
]);
export const qualityDescription=id=>fireProfiles.get(id)??elementProfiles.get(id)??repairProfiles.get(id);
export const qualityStyle=(source,layers)=>elementStyle(source,layers)??repairStyle(source,layers);
// A chosen version takes the place of a profile that is a style of its own, here and in the
// complete effect. A grade is no style: it goes over the finished layer and stays.
export const besideVersion=layer=>layer.edition&&layer.quality&&qualityStyle(layer.id.split('#')[0],[layer])?{...layer,quality:undefined}:layer;
// So with such a version there is nothing its strength could change, whatever it is.
export const heldQuality=({id,edition})=>!!edition&&!!qualityDescription(id)&&!!qualityStyle(id.split('#')[0],[{id,quality:{version:qualityVersion,strength:100}}]);

export function validateQuality(id,q){
  if(!q||![Object.prototype,null].includes(Object.getPrototypeOf(q))||
     Reflect.ownKeys(q).length!==2||!['version','strength'].every(k=>Object.getOwnPropertyDescriptor(q,k)?.enumerable&&
       Object.hasOwn(Object.getOwnPropertyDescriptor(q,k),'value'))||
     !(q.version===qualityVersion&&qualityDescription(id)||q.version===legacyQuality&&pilotParts.has(id))||
     !Number.isInteger(q.strength)||q.strength<1||q.strength>100)
    throw Error('재료 개선판의 종류, 버전 또는 강도를 확인하세요.');
  return {version:qualityVersion,strength:q.strength};
}
export function currentQuality(id,settings){
  if(Object.hasOwn(settings,'quality'))return validateQuality(id,settings.quality);
  if(qualityDescription(id))return {version:qualityVersion,strength:100};
}

export function setQuality(target,quality){
  if(quality)target.quality={...quality};
  else delete target.quality;
}

// The old pilot settings now use the same renderer as all current work.
export function enhance(frame,part,at,q){
  if(part.source==='lightning/lightning-strike')return gradeStrike(frame,part,at,q.strength);
  return gradeFire(frame,part,at,q.strength);
}
