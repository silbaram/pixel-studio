export const MAX_SEED=0xffffffff;
export function validSeed(value,max=MAX_SEED){
  return Number.isInteger(value)&&value>=0&&value<=max;
}
export function parseSeed(text,max=MAX_SEED){
  if(typeof text!=='string'||!/^\d+$/.test(text.trim()))return null;
  const n=Number(text);
  return validSeed(n,max)?n:null;
}
export function randomSeed(current,max=MAX_SEED){
  if(!validSeed(max)||!max||!validSeed(current,max))throw RangeError('Invalid seed range');
  const [bits]=crypto.getRandomValues(new Uint32Array(1));
  const n=Math.floor(bits/0x100000000*max);
  return n>=current?n+1:n;
}
