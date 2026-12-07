import {normalizeParticleLabDocument} from '../../src/effects/particle-lab.js';
import {PARTICLE_STAGES} from '../../src/core/particle-recipe.js';

const prefix='pixel-vfx-studio.stage-transfer.';
export function prepareStageTransfer(storage,document,stage){
 if(!PARTICLE_STAGES.some(route=>route.id===stage))throw Error('효과를 넣을 구간을 선택하세요.');
 const token=crypto.randomUUID();
 storage.setItem(prefix+token,JSON.stringify({document:normalizeParticleLabDocument(document),stage}));
 return 'easy.html?particle='+token;
}
export function readStageTransfer(storage,token){
 if(!/^[a-f\d-]{36}$/i.test(token))throw Error('잘못된 구간 편집 링크입니다.');
 const key=prefix+token,text=storage.getItem(key);
 if(!text)return null;
 const {document,stage}=JSON.parse(text);
 if(!PARTICLE_STAGES.some(route=>route.id===stage))throw Error('알 수 없는 효과 구간입니다.');
 return {document:normalizeParticleLabDocument(document),stage,clear:()=>storage.removeItem(key)};
}
