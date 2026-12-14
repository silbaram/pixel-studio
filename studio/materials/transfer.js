import {normalizeBundle} from '../../src/effects/material-parts/bundle.js';

const key='pixel-vfx-studio.part-transfer.v1';
export function sendSelection(storage,selection,target){
  if(!['easy','advanced'].includes(target))throw Error('편집 화면을 확인하세요.');
  const token=crypto.randomUUID();
  storage.setItem(key,JSON.stringify({token,bundle:normalizeBundle(selection)}));
  return target+'.html?library='+token;
}
export function receiveSelection(storage,token){
  const data=JSON.parse(storage.getItem(key));
  if(!token||data?.token!==token)throw Error('전달한 선택이 만료되었습니다. 재료를 다시 선택하세요.');
  const bundle=normalizeBundle(data.bundle);
  storage.removeItem(key);
  return bundle;
}
