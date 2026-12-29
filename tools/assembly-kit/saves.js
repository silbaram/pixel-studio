// Assemblies kept by name in this browser, in a place of their own. Nothing of the studio's saved works is read or written here.
import {validateAssembly,tidy} from './kit/document.js';
const KEY='vfx-studio.assembly-trial.saved.v1',SCHEMA='vfx-studio/assembly-trial-saves@1',MANY=60;
const read=()=>{
  const text=localStorage.getItem(KEY);if(text===null)return [];
  const o=JSON.parse(text);if(o?.schema!==SCHEMA||!Array.isArray(o.items))throw Error('저장한 조립 목록을 읽을 수 없습니다. 덮어쓰지 않고 그대로 두었습니다.');
  return o.items;
};
const write=items=>localStorage.setItem(KEY,JSON.stringify({schema:SCHEMA,items}));
export const saves={
  list:()=>read().map(({id,name,at,document})=>({id,name,at,stage:document?.stage})),
  /** Same name on the same stage: the older one is replaced only when `replace` is said. */
  put(document,{replace=false}={}){
    const items=read(),d=tidy(validateAssembly(document)),old=items.findIndex(i=>i.name===d.name&&i.document?.stage===d.stage);
    if(old>=0&&!replace)return {taken:true};
    if(old<0&&items.length>=MANY)throw Error('조립은 '+MANY+'개까지 저장할 수 있습니다. 쓰지 않는 것을 지우거나 파일로 내보내세요.');
    const item={id:old>=0?items[old].id:Date.now().toString(36)+Math.random().toString(36).slice(2,6),name:d.name,at:new Date().toISOString(),document:d};
    if(old>=0)items[old]=item;else items.push(item);write(items);return {id:item.id};
  },
  get(id){const item=read().find(i=>i.id===id);if(!item)throw Error('저장한 조립을 찾을 수 없습니다.');return validateAssembly(structuredClone(item.document));},
  remove(id){write(read().filter(i=>i.id!==id));}
};
