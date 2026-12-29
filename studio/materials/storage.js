import {normalizeBundle,newBundle} from '../../src/effects/material-parts/bundle.js';
import {getMaterial} from '../../src/effects/material-parts/catalog.js';
import {ownMaterial} from './library-items.js';

const prefix='pixel-vfx-studio.material-library.v1.';
const saved=prefix+'saved.',list=prefix+'favorites';
/** Every favourite is an entry of its own, so no tab writes over what another one did. The pages of before keep all of theirs in one list.
    They leave out the materials they do not know, and their materials page writes what it remembers over the rest. So that list is only
    read here, for what is new in it: that something is gone from it does not mean that anybody took it away. `listed` is whether it was
    ever seen in the list. An older page may still remember it then, so a star that is off stays off when the list brings it back. */
export const starPrefix='pixel-vfx-studio.material-library.v2.favorite.';
const followed='pixel-vfx-studio.material-library.v2.list';

/** A part of an original, or a material with settings of its own. Both can be a favourite. */
export const isMaterial=id=>!!(getMaterial(id)||ownMaterial(id));

function readStar(id,text){
  const {on,listed}=JSON.parse(text);
  if(!isMaterial(id)||typeof on!=='boolean'||typeof listed!=='boolean')throw Error('즐겨찾기 재료를 확인하세요.');
  return {on,listed};
}
function readFavorites(storage){
  const listed=new Set(),stars=new Map();
  let damaged=0;
  for(let i=0;i<storage.length;i++){
    const key=storage.key(i);
    try{
      if(key===list){
        const ids=JSON.parse(storage.getItem(key));
        if(!Array.isArray(ids))throw Error();
        for(const id of ids)if(isMaterial(id))listed.add(id);
      }else if(key?.startsWith(starPrefix)){
        const id=key.slice(starPrefix.length);
        stars.set(id,readStar(id,storage.getItem(key)));
      }
    }catch{damaged++;}
  }
  const favorites=new Set([...listed,...[...stars.keys()].sort()].filter(id=>{const star=stars.get(id);return star?.on||listed.has(id)&&!star?.listed;}));
  return {listed,stars,damaged,favorites};
}

export function loadShelf(storage){
  const items=[];
  let draft=newBundle(),{favorites,damaged}=readFavorites(storage);
  for(let i=0;i<storage.length;i++){
    const key=storage.key(i);
    if(!key?.startsWith(prefix))continue;
    try{
      const text=storage.getItem(key);
      if(key===prefix+'draft')draft=normalizeBundle(JSON.parse(text),{empty:true});
      else if(key.startsWith(saved)){
        const bundle=normalizeBundle(JSON.parse(text));
        if(!bundle.name||key!==saved+bundle.name)throw Error();
        items.push({bundle,text});
      }
    }catch{damaged++;}
  }
  items.sort((a,b)=>a.bundle.name.localeCompare(b.bundle.name,'ko'));
  return {items,favorites,draft,damaged};
}
function writeStar(storage,id,on,listed){
  const key=starPrefix+id,text=JSON.stringify({on,listed}),current=storage.getItem(key);
  if(text!==current&&(current!==null||on||listed))storage.setItem(key,text);
}
/** The star that was pressed in an editor of before. Unlike the materials page it reads the list again at each press, so the one it changes is
    meant. One that does not know the materials with settings leaves those out at the same time. */
function pressed({url,oldValue,newValue}){
  if(!/^[^?#]*\/pages\/easy\.html([?#]|$)/.test(url))return null;
  const [before,after]=[oldValue,newValue].map(text=>{try{return new Set(JSON.parse(text)??[]);}catch{return new Set();}});
  const changed=[...new Set([...before,...after])].filter(id=>isMaterial(id)&&before.has(id)!==after.has(id)),parts=changed.filter(getMaterial);
  const [id,...others]=parts.length?parts:changed;
  return id&&!others.length?{id,on:after.has(id)}:null;
}
/** Takes over what the pages of before did to their list. A `storage` event says whether it was about favourites and which page wrote. A page
    that hears of it late, after another one followed it, leaves what was done since as it is. */
export function followFavorites(storage,event){
  if(event?.key&&event.key!==list)return event.key.startsWith(starPrefix);
  const {listed,stars,favorites}=readFavorites(storage),now=storage.getItem(list);
  if(event?.key&&now===event.newValue&&storage.getItem(followed)!==String(now)){
    const star=pressed(event);
    if(star)favorites[star.on?'add':'delete'](star.id);
    storage.setItem(followed,String(now));
  }else if(!event?.key&&(storage.getItem(followed)??String(now))!==String(now))storage.removeItem(followed); // Written while nobody looked.
  for(const id of new Set([...listed,...stars.keys()]))writeStar(storage,id,favorites.has(id),listed.has(id)||!!stars.get(id)?.listed);
  return true;
}
export function setFavorite(storage,id,on){
  followFavorites(storage);
  const {listed,stars}=readFavorites(storage);
  writeStar(storage,id,on,listed.has(id)||!!stars.get(id)?.listed);
}
/** The entries that make exactly these the favourites, for a list that takes the place of everything. */
export function starEntries(storage,ids){
  const {listed,stars}=readFavorites(storage);
  return [...new Set([...listed,...stars.keys(),...ids])].map(id=>{
    const on=ids.includes(id);
    return [starPrefix+id,JSON.stringify({on,listed:on||listed.has(id)||!!stars.get(id)?.listed})];
  });
}
export const saveDraft=(storage,draft)=>storage.setItem(prefix+'draft',JSON.stringify(normalizeBundle(draft,{empty:true})));
export function saveBundle(storage,input){
  const doc=normalizeBundle(input);
  if(!doc.name)throw Error('묶음 이름을 입력하세요.');
  const key=saved+doc.name;
  const text=JSON.stringify(doc),previous=storage.getItem(key);
  if(previous!==null&&previous!==text)throw Error('같은 이름의 묶음이 있습니다. 다른 이름으로 저장하세요.');
  storage.setItem(key,text);
  return doc;
}
export function removeBundle(storage,{bundle,text}){
  const key=saved+bundle.name;
  if(storage.getItem(key)!==text)throw Error('다른 탭에서 묶음이 바뀌었습니다. 다시 열어 주세요.');
  storage.removeItem(key);
}
