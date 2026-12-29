// Works are drawn and exported at 30 pictures a second. A time that is meant to be a picture is kept as n/30 itself and not as a rounded
// decimal: moved by one picture a hundred times, it is still exactly a hundred pictures later.
export const FPS=30;
export const frameTime=n=>n/FPS;

const decimals=n=>Number(n.toFixed(9));
// 0.7333 s, as the length of a material is kept, is the 22nd picture too.
const near=.002;

/** The number of pictures, and whether the time lies on one. */
export function framesOf(time){
  const at=time*FPS,whole=Math.round(at);
  return Math.abs(at-whole)<near?{count:whole,exact:true}:{count:Number(at.toFixed(2)),exact:false};
}
export function frameText(time){
  const {count,exact}=framesOf(time);
  return (exact||!Number.isInteger(count)?'':'약 ')+count+'장';
}
export const secondText=time=>Number(time.toFixed(3))+'초';
export const bothText=time=>secondText(time)+' ('+frameText(time)+')';

/** A time after a sum: n/30 again when it is one, and nine decimals otherwise. */
export function settleSum(time){
  const whole=Math.round(time*FPS)/FPS;
  return Math.abs(time-whole)<2e-9?whole:decimals(time);
}

/** The same distance for every time, on a picture or not. What lies between two pictures stays there, however often it is moved. */
export function moveFrames(time,frames){
  if(!frames)return time;
  const whole=Math.round(time*FPS),rest=decimals(time-whole/FPS);
  return rest?decimals((whole+frames)/FPS+rest):(whole+frames)/FPS;
}

/** One time to a picture: the next one in the direction of the move when it lies between two. */
export function stepFrames(time,frames){
  if(!frames)return time;
  const {count,exact}=framesOf(time);
  return ((exact?count:frames>0?Math.floor(time*FPS):Math.ceil(time*FPS))+frames)/FPS;
}

/** Several layers by one distance, in pictures or in seconds. The distance is cut at the first layer that reaches an end, never the layers one by one. */
export function moveTogether(rows,{frames,seconds}){
  const low=-Math.min(...rows.map(r=>r.delay)),high=Math.min(...rows.map(r=>r.limit-r.delay));
  if(frames!==undefined){
    const by=Math.max(Math.ceil(low*FPS-1e-6),Math.min(Math.floor(high*FPS+1e-6),frames));
    return new Map(rows.map(r=>[r.id,moveFrames(r.delay,by)]));
  }
  const by=Math.max(low,Math.min(high,seconds));
  return new Map(rows.map(r=>[r.id,by?settleSum(r.delay+by):r.delay]));
}
