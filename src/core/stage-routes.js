export const STAGES=Object.freeze([
 {id:'launch',label:'쏠 때',hint:'출발 위치에서 한 번',trigger:'shot',attachment:'snapshot',at:0},
 {id:'travel',label:'날아갈 때',hint:'발사부터 본체를 따라감',trigger:'shot',attachment:'follow',at:0},
 {id:'impact',label:'맞았을 때',hint:'명중 위치에서 한 번',trigger:'contact',attachment:'snapshot',at:1.2},
 {id:'residual',label:'사라질 때',hint:'명중으로 종료된 위치에서 한 번',trigger:'end',attachment:'snapshot',reason:'hit',at:1.2}
]);

export function* guidedCueWindows(cue,events){
  for(const {at,event} of events){
   if(event.type!==cue.trigger || (cue.trigger==='end' && event.reason!==cue.reason))continue;
   const start=at+cue.delay;
   let end=start+cue.duration;
   if(cue.attachment==='follow'){
    const terminal=events.find(entry=>entry.at>=at && entry.event.type==='end'
     && entry.event.origin===event.origin && entry.event.entityId===event.entityId && entry.event.generation===event.generation);
    if(terminal)end=cue.untilEnd?terminal.at:Math.min(end,terminal.at);
   }
   yield {start,end};
  }
}

export function lastGuidedCueEnd(cues,events){
 let last=0;
 for(const cue of cues){
  if(!cue.enabled)continue;
  for(const {start,end} of guidedCueWindows(cue,events))if(end>start)last=Math.max(last,end);
 }
 return last;
}
