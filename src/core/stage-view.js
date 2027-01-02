import {placementLimits} from './placement.js';

// The scene camera affects the drawing only. Screen placement, shot angles,
// timing and imported particle documents have independent coordinates.
export const iceSpikes='pixelfx-ice-ice-spikes';
export const supportsView=cue=>cue.effect==='part-ring'||(cue.effect===iceSpikes&&!cue.options?.assembly);

export function validateElevation(degrees){
  if(!Number.isInteger(degrees)||degrees<0||degrees>90)
    throw Error('시점은 0°부터 90°까지 정수로 지정하세요.');
}

export function elevationFor(doc,cue){
  if(supportsView(cue))return doc?.viewElevation??cue.sourceElevation;
}

// What the render project of a layer knows about its place on the ground. A ring
// lies flat under everybody, each of the spikes has a depth of its own. Particle
// works have an angle of theirs too, but it says nothing of what is in front.
export function groundKind({params}){
  if(params?.viewElevation===undefined)return null;
  return params.upstream?'pieces':params.material?'flat':null;
}

// Magnify the finished wave on the stage. Doubling the pixels inside a
// 512px source first would truncate the far end before placement.
export function stageMagnification(doc,cue){
  if(cue.effect!==iceSpikes||elevationFor(doc,cue)===undefined)return 1;
  const room=placementLimits.scale[1]/(cue.placement?.scale??1);
  return Math.max(1,Math.min(cue.options.studioScale??1,room));
}

// A layer transferred to another work needs a fallback of its own. A local
// duplicate stays linked to the same common view, including its reset.
export function copyViewedCue(doc,cue){
  const copy=structuredClone(cue),angle=elevationFor(doc,cue);
  if(angle!==undefined)copy.sourceElevation=angle;
  return copy;
}
