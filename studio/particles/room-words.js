import {particleOptionSpecs,particleCatalog} from '../../src/effects/particle-lab.js';
import {particleKindLabels} from './particles-catalog.js';

const names=Object.fromEntries(particleOptionSpecs.map(({key,label})=>[key,label.replace(/ \(.*/,'')]));
const list=values=>Object.entries(values).map(([key,value])=>names[key]+' '+value).join(' · ');
const nameOf=layer=>layer.name??particleKindLabels[particleCatalog.find(preset=>preset.id===layer.preset)?.kind]??layer.id;
// Names what is set now with every advice: a speed that is safe for small grains is not for these.
const wayOut=({now,advice})=>'지금 값('+list(now)+')에서는 '+(Object.keys(advice).length?'다음 중 하나만 바꿔도 모두 담깁니다: '+list(advice)+'.':
  '한 가지만 바꿔서는 다 담기지 않습니다. 이미터 위치와 방출 영역도 함께 가운데로 줄이세요.');

/** What is lost, for a page and for the text of a file. Nothing if nothing is. */
export function roomLoss(room,name=''){
  if(!room?.cut)return '';
  const pictures=room.frames+'장 가운데 '+room.cut+'장에서 ';
  if('from' in room)return (name?'「'+name+'」 줄은 ':'이 줄은 ')+'한 줄로 합칠 때 이미 잘린 그림입니다. '+pictures+
    (!room.from?'그림 일부가':room.from.length?room.from.map(layer=>'「'+layer+'」').join('·')+'의 입자가 자기 그림 밖으로 나가':'화면 밖으로 나간 부분이')+' 빠졌고, 내보낸 파일에서도 빠져 있습니다.';
  return (name?'「'+name+'」 파티클은 ':'이 파티클은 ')+room.width+'×'+room.height+'칸 그림 안에만 그려집니다. '+pictures+'바깥으로 나간 입자가 잘리고, 내보낸 파일에서도 잘려 있습니다.';
}
/** In a recipe no value of a source can be changed. */
export const recipeWarning=(room,name='')=>room?.cut?roomLoss(room,name)+' 레시피에서는 고칠 수 없습니다. 원래 작업에서 고친 뒤 레시피를 다시 만드세요.':'';
/** The same in one line, for a window with little room: of the only layer that loses something, or of the one that loses most. */
export function roomBrief(rooms){
  if(!rooms.length)return '';
  const most=rooms.reduce((a,b)=>b.cut/b.frames>a.cut/a.frames?b:a),pictures=most.frames+'장 가운데 '+most.cut+'장';
  if(rooms.length>1)return rooms.length+'줄에서 그림 일부가 잘립니다. 가장 많은 줄은 '+pictures+'입니다.';
  return pictures+('from' in most?'은 이미 잘려 있는 그림입니다.':'에서 그림 일부가 잘립니다.');
}
/** The values that keep everything, one of them at a time, for buttons that set them. */
export const waysOut=room=>(room.layers??[]).slice(0,3).map(layer=>({id:layer.id,name:room.layers.length>1?nameOf(layer):'',
  values:Object.entries(layer.advice).map(([key,value])=>({key,value,label:names[key]+' '+value}))})).filter(({values})=>values.length);
/** Of a sheet. The pictures that only touch the border are counted elsewhere, and are whole. */
export const cutNote=count=>count?'시트의 '+count+'장에서 그림 일부가 잘려 있습니다. 가장자리에 닿기만 한 장은 세지 않았습니다.':'';
/** Of pictures that reach the border and lose nothing there. With a loss, that is what has to be told: see cutNote. */
export const touchNote=(touched,cut=0)=>touched&&!cut?touched+'장이 화면 가장자리에 닿습니다. 닿기만 했고 잘린 부분은 없습니다.':'';
/** What to tell about a layer of particles that is cut at its own border. Nothing if it is not. */
export function roomWarning(room,name=''){
  if(!room?.cut)return '';
  const said=[roomLoss(room,name)];
  // No value of the row brings back what was not in it when it was made.
  if('from' in room)return said[0]+' 이 줄의 값으로는 되돌릴 수 없습니다. 원래 조립에서 값을 고친 뒤 다시 합치세요.'+
    (room.old?' 이 줄이 든 작업은 이전 버전 Studio에서 열리지 않습니다. 다시 합친 줄은 열립니다.':'');
  for(const layer of room.layers.slice(0,3))said.push((room.layers.length>1?'「'+nameOf(layer)+'」 ':'')+wayOut(layer));
  if(room.layers.length>3)said.push('그 밖에 '+(room.layers.length-3)+'개 레이어도 잘립니다.');
  if(room.canvas)said.push('값을 그대로 두려면 캔버스를 '+room.canvas.width+'×'+room.canvas.height+' 크기로 넓히세요.');
  return said.join(' ');
}
