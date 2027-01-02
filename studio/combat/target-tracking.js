import {firstContact,flightSteps,practiceTarget,practiceTargets,separation} from '../../src/core/flight-pattern.js';

const fps=30, holdFrames=6, graceFrames=9, catchUp=1.25;
const modes=['normal','dodge','correct','lost','retry','late'];
const clamp=t=>Math.max(0,Math.min(1,t));

// Identical motion on each replay, regardless of page load time or frame rate.
export function trialTargets(center,count,moving,seconds,mode,distance,speed){
  const list=practiceTargets(center,count,moving,seconds+.43);
  if(mode==='dodge'){
    const phase=seconds*speed/distance;
    const advance=clamp(phase/.65);
    const dodge=clamp((phase-.76)/.12);
    list[0]=practiceTarget(center.x-advance*distance*.19,list[0].y-44*dodge);
  }
  return list;
}

// Follow arc length rather than interpolating directly toward the target:
// a straight shot must never turn into a homing missile.
function along(points,time){
  let i=points.length-1;
  while(i>0&&points[i-1].at>time)i--;
  if(!i)return points[0];
  const a=points[i-1],b=points[i],f=clamp((time-a.at)/(b.at-a.at));
  return {x:a.x+(b.x-a.x)*f,y:a.y+(b.y-a.y)*f};
}

// A display candidate never scores. Neither the contact point nor even the
// outcome is input to this predictor. The caller stops sampling on delivery.
// A straight or curved shot knows at launch when it reaches its range (reach).
export function* observedFlight(from,to,{path,speed,locked,targets,radius},{smooth,mode},reach=Infinity){
  const observe=mode==='correct'?t=>targets(t).map(p=>({...p,x:p.x-6})):targets;
  const steps=flightSteps(from,to,{path,speed,locked,targets:observe});
  const pathPoints=[{x:from.x,y:from.y,at:0}];
  const step=speed/fps;
  // Very fast shots have only one or two samples at short range. Avoid
  // spending most of that flight braking and then jumping on confirmation.
  const gain=.29+.12*clamp((step-10)/30);
  let velocity=step,progress=0,candidate=null,previous=pathPoints[0];
  yield previous;
  for(let n=1;n<=30*fps+graceFrames+1;n++){
    const at=n/fps;
    while(pathPoints.at(-1).at<at){
      const {value:p,done}=steps.next();
      if(done||p.at<=pathPoints.at(-1).at)break;
      pathPoints.push(p);
    }
    // The final segment can end partway through a display frame. Do not
    // stretch it to a full tick: that displaces a fast shot's contact.
    const raw={...along(pathPoints,at),at:Math.min(at,pathPoints.at(-1).at)};
    if(!candidate){
      const touch=raw.at>previous.at&&firstContact(previous,raw,observe,locked,radius);
      if(touch)candidate={...touch,frame:n};
    }
    const actors=observe(at),seen=observe(previous.at),earlier=previous;
    if(candidate){
      const actor=actors[candidate.index];
      if(!actor||separation(actor,candidate.point)>radius+6)candidate=null;
    }
    previous=raw;
    if(!smooth){
      yield {...(candidate?.point??raw),at};
      continue;
    }
    const shown=along(pathPoints,progress);
    // Ease into the end of the range too, rather than hover there on a miss.
    let gap=((candidate?.point.at??reach)-progress)*speed;
    if(!candidate)for(const [i,actor] of actors.entries()){
      if(locked>=0&&locked!==i)continue;
      // The delayed display can trail a target the real flight has already
      // passed. Only a chase can close in again on one that pulls away.
      if(path!=='follow'&&(raw.at>=reach-1e-9||
        seen[i]&&separation(raw,actor)>separation(earlier,seen[i])))continue;
      const ahead=(actor.x-shown.x)*(raw.x-shown.x)+(actor.y-shown.y)*(raw.y-shown.y);
      if(ahead>0)gap=Math.min(gap,separation(shown,actor)-radius);
    }
    const coast=candidate&&n-candidate.frame>=holdFrames;
    // Ease back up after a dodge and make up lost ground. Allow a short coast
    // past a stale estimate, bounded by the authored path and a few pixels of
    // reverse correction.
    const stride=Math.max(Math.min(.75,step*.24),gap*gain);
    velocity=Math.min(candidate?step:step*catchUp,velocity+step*.27,coast&&gap<1 ? .5 : stride);
    progress=Math.min(at,progress+velocity/speed,candidate?candidate.point.at+3/speed:Infinity);
    yield {...along(pathPoints,progress),at};
  }
}

// Resolve a simulated stream in delivery order, independently for each shot.
// Expiry wins a tie. A duplicate never generates another terminal event.
export function firstReply(expiry,arrivals){
  for(const at of arrivals){
    if(at>=expiry)break;
    if(Number.isFinite(at)&&at>=0)return {at,lost:false};
  }
  return {at:expiry,lost:true};
}

export function deliverFlight(from,to,flight,trace,trial){
  const {mode,delay,smooth}=trial;
  if(!modes.includes(mode)||![0,4,8].includes(delay)||typeof smooth!=='boolean')
    throw Error('명중 확인 조건을 확인하세요.');
  const last=trace.points.at(-1),before=trace.points.at(-2);
  // Missing packets time out using launch range, never an undisclosed hit.
  // A curve or a chase can travel farther: use its full unconfirmed path.
  let travel=0;
  for(const p of flightSteps(from,to,{...flight,outcome:'auto'}))travel=p.at;
  const expiry=travel+graceFrames/fps;
  const arrivals=mode==='lost'?[]:mode==='late'?[expiry+1/fps]:
    mode==='retry'?[last.at+8/fps,last.at+9/fps]:[last.at+delay/fps];
  const {at,lost}=firstReply(expiry,arrivals);
  const receipt={mode,at,lost};
  if(!lost&&at===last.at&&mode!=='correct')return {...trace,receipt};
  const points=[];
  for(const p of observedFlight(from,to,flight,trial,flight.path==='follow'?Infinity:travel)){
    if(p.at>=at-1e-9)break;
    points.push(p);
  }
  const hit=trace.hit&&!lost;
  const angle=Math.atan2(last.y-before.y,last.x-before.x)*180/Math.PI;
  // Do not draw a new streak joining a correction to an old smoke trail.
  points.push(hit?{...last,at,angle,teleport:true}:{...points.at(-1),at});
  return {points,hit,receipt};
}
