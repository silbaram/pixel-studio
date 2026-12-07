// Pure timeline math used by pointer, keyboard and numeric editing.
const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
const clean=n=>Math.round(n*1e9)/1e9;
export function snapTime(time,{duration,fps,snap=true}){return clean(clamp(snap?Math.round(time*fps)/fps:time,0,duration));}
export function timingWindow(layer,config,duration){return {start:clamp(config?.start??layer?.start??0,0,duration),end:clamp(config?.end??layer?.end??duration,0,duration)};}
export function editWindow(window,mode,delta,{duration,fps,snap=true}){
  const minimum=Math.min(duration,1/fps),start=clamp(window.start,0,duration),end=clamp(window.end,start,duration);
  if(mode==='move'){
    const width=end-start;let next=snapTime(start+delta,{duration,fps,snap});next=clamp(next,0,Math.max(0,duration-width));return {start:clean(next),end:clean(next+width)};
  }
  if(mode==='start')return {start:clean(clamp(snapTime(start+delta,{duration,fps,snap}),0,Math.max(0,end-minimum))),end};
  if(mode==='end')return {start,end:clean(clamp(snapTime(end+delta,{duration,fps,snap}),Math.min(duration,start+minimum),duration))};
  throw new Error(`Unknown timing edit: ${mode}`);
}
