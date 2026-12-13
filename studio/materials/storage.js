import {normalizeBundle,newBundle} from '../../src/effects/material-parts/bundle.js';
import {getMaterial} from '../../src/effects/material-parts/catalog.js';

const prefix='pixel-vfx-studio.material-library.v1.';
const saved=prefix+'saved.';

export function loadShelf(storage){
  const items=[],favorites=new Set();
  let draft=newBundle(),damaged=0;
  for(let i=0;i<storage.length;i++){
    const key=storage.key(i);
    if(!key?.startsWith(prefix))continue;
    try{
      const text=storage.getItem(key);
      if(key===prefix+'favorites'){
        const ids=JSON.parse(text);
        if(!Array.isArray(ids))throw Error();
        for(const id of ids)if(getMaterial(id))favorites.add(id);
      }else if(key===prefix+'draft')draft=normalizeBundle(JSON.parse(text),{empty:true});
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
export const saveFavorites=(storage,favorites)=>storage.setItem(prefix+'favorites',JSON.stringify([...favorites]));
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
