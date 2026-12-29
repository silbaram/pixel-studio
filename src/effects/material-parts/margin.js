// The gun smoke of the cannon shot rises above its native frame at about one
// seed in four. render-padding.js was measured with the default seed only, and
// a larger canvas there would change the size of every saved work. So a layer
// asks for the room itself. Without `margin` it keeps the frame it had.
//
// 48 cells above and below hold every seed from 0 to 999999, which needs 40,
// and the highest muzzle of the complete effect, 6 cells more. Both sides grow
// alike, in steps of four, so the origin and the dither cells stay in place.
const tall=Object.freeze([0,48]);
const rooms=new Map([
  ['extracted-cannonball-cloud',tall],
  ['projectiles/cannonball#cloud',tall],
  ['pixelfx-projectiles-cannonball',tall]
]);
export const marginFor=id=>rooms.get(id);
// Added from now on, the smoke and the complete effect have it. Saved work is
// never given it: whether it asks for the room is part of what was saved.
export const newMargin=id=>rooms.has(id)?'full':undefined;
export function validateMargin(id,value){
  if(value!=='full'||!rooms.has(id))throw Error('재료의 여백 설정을 확인하세요.');
  return value;
}
export function setMargin(target,value){
  if(value)target.margin=value;
  else delete target.margin;
}
