// The materials are drawn 30 times a second. Pictures are counted by that interval.
const FRAME=1/30,frameAt=time=>Math.floor(time*30+1e-6);
// Longer than one picture, also on a screen that refreshes 30 times a second.
const PAUSE=.035;
// Long enough on the screen to tell a picture from the next: two refreshes of a
// screen with 60 to 100 of them a second.
const SEEN=.019;
// The first seven pictures of a playback, F0 to F6, three times as long as it takes
// to the pause described here. On a busy computer a picture of the worker can come
// late: the last one of the opening gets its time on the screen like the others.
export const OPENING=7/30;
// A new browser stops the screen once, 40 to 70 ms after the first picture, to
// prepare its graphics. The clock ran on meanwhile and skipped a picture that is
// on the screen for only 1/30 s. So the clock of the opening waits for the screen:
// - a pause does not count. If every refresh is that slow, each counts as one
//   picture,
// - it goes no further than the picture after the one that is on the canvas, and
//   that far only when this one has been seen.
// Nothing is caught up later. After the opening the clock is the real time.
export function createPreviewClock(){
 let before=0,frame=-1,held=0;
 // `passed`: seconds since the last refresh. `drawn`: the time of the picture
 // that is on the canvas at this one.
 return (time,passed,drawn)=>{
  if(time>=OPENING)return time+passed;
  if(!time)frame=-1;
  // At the start of a new lap the canvas still has the end of the last one.
  const shown=drawn>time?-1:frameAt(drawn);
  held=shown===frame?held+passed:0;frame=shown;
  const step=passed>PAUSE&&before<=PAUSE?0:Math.min(passed,FRAME);
  before=passed;
  const seen=shown<0||held+passed>=SEEN;
  const end=(shown+(seen?2:1))*FRAME-1e-4;
  return Math.max(time,Math.min(time+step,end));
 };
}
