import {prepareStage,createStagePlayer} from '../combat/stage-playback.js';
import {origin,target,radius,scaleStage,FIELD_WIDTH,FIELD_HEIGHT,FLASH_MS} from '../combat/field.js';
import {FPS} from '../easy/frame-time.js';
import {endOf} from './work.js';

// Free layers get a real gameplay contact at cast time. The author's impact
// beat (which can be much later) is a separate alignment point, never damage.
export function alignment(doc,override){
  const frames=endOf(doc);
  const hit=override??Math.round((doc.beats?.hit??0)*FPS);
  if(!Number.isSafeInteger(hit)||hit<0||hit>=frames)
    throw Error('표시할 레이어와 재생 구간 안의 충돌 기준 장이 필요합니다. hit를 직접 지정하세요.');
  return {frames,hit,basis:override!==undefined?'manual':doc.beats?'beat':'contact'};
}

export function battle(doc,hit,scale=1){
  const timing=alignment(doc,hit),stage=prepareStage(doc);
  let player,last=-1,contact=null;
  function reset(){
    contact=null;
    player=createStagePlayer(stage,{origin,target,radius,onHit:at=>{contact=at;}});
    if(!player.cast(target,0))throw Error('전투 테스트에서 발동할 수 없습니다.');
  }
  function at(frame){
    if(frame<0)return {age:Infinity,lit:false,contact:null};
    if(!player||frame<last)reset();
    last=frame;
    const age=frame*1000/FPS,state=player.advance(age);
    const lit=contact!==null&&age<contact+FLASH_MS;
    if(!player.playing)return {age,lit,contact};
    scaleStage(state,scale);
    const {bodies,trails,impacts}=state;
    return {age,lit,contact,snapshot:{bodies,trails,impacts}};
  }
  return {...timing,recipe:stage.recipe,at,width:FIELD_WIDTH/scale,height:FIELD_HEIGHT/scale};
}
