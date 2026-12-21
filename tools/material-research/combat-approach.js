// Observation-only display experiment. A candidate never delivers an event.
import {collisionTape} from './combat-input.js';
import {observe} from './combat-pair.js';
import {fps} from './combinations/forms.js';

const {min,max,ceil,round,sqrt,abs}=Math;
export const budget=6;
export const radius=16;
export const incidents={normal:'일반 수신',dodge:'후보 이탈 · 회피',late:'늦은 명중',lost:'유실 · 표시 만료',correct:'좌표 정정'};
export const launchLimit=o=>80+o.distance+13;

// Both panes get the same observations. The extended cases are synthetic
// client inputs; a lost packet has no authoritative impact or verdict.
export function inputFor(o){
  const {scenario='normal',speed,distance}=o;
  const v=speed/fps;
  if(scenario==='lost'){
    const stop=ceil((distance+13)/v)+9;
    const targets=t=>[{x:80+distance+13,y:135}, {x:80+distance+66,y:135}];
    return {stop,at:n=>({x:round(80+n*v),y:135}),targets,reason:'expire',lost:true,hits:0};
  }
  const tape=collisionTape(o);
  if(scenario==='normal'||scenario==='late')return tape;
  const original=tape.targets;
  // A local replica diverges from the server. Correction is only known
  // on delivery. In the dodge case a false candidate leaves the ray.
  const departure=ceil(distance*.47/v)+1;
  return {...tape,targets:t=>{
    const actors=original(t);
    if(scenario==='correct'&&t*fps>=tape.stop)return actors;
    const a=actors[0];
    if(scenario==='correct')a.x-=6;
    if(scenario==='dodge'){
      const u=min(1,max(0,(t*fps-departure)/3));
      a.x=80+round(distance*.47)+13;
      a.y=135-44*u;
    }
    return actors;
  }};
}

function nearest(targets,x,range){
  let best=range;
  for(const a of targets){
    const dy=a.y-135;
    if(abs(dy)>13)continue;
    const edge=a.x-sqrt(169-dy*dy);
    if(edge>=x)best=min(best,edge);
  }
  return round(best);
}

// Each iteration reads only poses observed through that sample. The ranges
// come from launch settings; an arrival time is never used for braking.
export function approach(speed,targets,through,limit){
  const v=speed/fps,poses=[{x:80,y:135}],history=[];
  let candidate,wait,cleared,velocity=v;
  for(let n=1;n<=through;n++){
    const previous={x:80+v*(n-1),y:135},raw={x:80+v*n,y:135};
    const a=targets((n-1)/fps),b=targets(n/fps);
    const x=poses.at(-1).x;
    if(!candidate&&!cleared){
      const p=observe(previous,raw,a,b);
      if(p&&p.x<=limit){
        candidate=wait={n,point:p,index:b.findIndex(t=>Math.hypot(t.x-p.x,t.y-p.y)<=15)};
      }
    }
    if(candidate){
      const actor=b[candidate.index];
      const left=!actor||Math.hypot(actor.x-candidate.point.x,actor.y-135)>19;
      if(left||n-candidate.n>=budget){
        cleared={n,why:left?'departed':'budget'};
        candidate=null;
      }
    }
    const goal=candidate?.point.x??(cleared?limit:nearest(b,x,limit));
    const d=goal-x;
    // Leave about six visible advances during the confirmation window.
    // Accelerate back toward normal speed after a false positive.
    // A timeout near the launched range is not a new launch. Coast
    // through the last radius at low speed, even if no reply arrives.
    // An actual dodge further up the route can accelerate normally.
    const coast=cleared?.why==='budget'&&limit-x<=radius;
    const stride=coast?1:max(1,round(d*.36));
    velocity=min(v,velocity+max(1,round(v*.27)),stride);
    const next=min(limit,x+velocity);
    poses.push({x:next,y:135});
    history.push({n,x:next,goal,waiting:!!candidate,velocity:next-x});
  }
  return {poses,history,wait,cleared};
}

export function approachTrack(o,tape){
  const result=approach(o.speed,tape.targets,tape.stop,launchLimit(o));
  const {poses}=result;
  // The last move is the first sample allowed to use the received position.
  if(tape.contact)poses[tape.stop]=tape.contact;
  const center=n=>({x:poses[n].x-radius,y:poses[n].y});
  const at=n=>o.material==='fire'?center(n):poses[n];
  const vx=tape.contact?o.speed/fps:max(1,poses.at(-1).x-poses.at(-2).x);
  return {...tape,...result,center,at,releaseVelocity:{x:vx,y:0}};
}
