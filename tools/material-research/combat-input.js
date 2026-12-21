// Research inputs only. The combat page supplies the same target and segment
// intersection functions. No game state, imported projects or damage handlers.
import {flightPath,practiceTargets} from '../../src/core/flight-pattern.js';
import {createVfxEventRuntime} from '../../src/core/event-runtime.js';
import {fps} from './combinations/forms.js';
import {nozzle,stop as cutoff} from './fire-jet.js';
import {ease} from './study-paint.js';

export const width=480,height=256;
const {cos,sin,PI,round,min,max}=Math;
export const bends=[[0,117,131,0],[32,151,116,-26],[64,181,119,22],
  [93,152,151,-17],[135,187,151,18],[186,138,122,-24],[222,165,138,16],[251,194,128,-10]];

export function commands(text){
  const list=String(text??'').split(';').map(s=>s.split(',').map(Number));
  if(list.length>48||!list.every(a=>a.length===4&&a.every(Number.isInteger)&&
     a[0]>=0&&a[0]<cutoff&&a[1]>=10&&a[1]<width-10&&a[2]>=10&&a[2]<height-10&&Math.abs(a[3])<=180))
    return bends;
  return list.slice().sort((a,b)=>a[0]-b[0]);
}

// A new command eases forward from the last received pose. It never edits
// the trajectory of a release that has already separated.
export function aimHistory(keys){
  const poses=[];
  let at=0,index=0,from={x:117,y:131,angle:0},to=from;
  function interpolate(n){
    const t=ease(0,13,n-at);
    const value=k=>from[k]+t*(to[k]-from[k]);
    return {x:value('x'),y:value('y'),angle:value('angle')};
  }
  for(let n=0;n<=cutoff;n++){
    while(index<keys.length&&keys[index][0]===n){
      const [,x,y,deg]=keys[index++];
      from=n?interpolate(n):{x,y,angle:deg*PI/180};
      at=n;
      const delta=deg*PI/180-from.angle;
      to={x,y,angle:from.angle+Math.atan2(sin(delta),cos(delta))};
    }
    poses.push(interpolate(n));
  }
  function pose(n){
    const i=min(cutoff,Math.floor(n)),a=poses[i],b=poses[min(i+1,cutoff)];
    const angle=a.angle+(b.angle-a.angle)*(n-i);
    return {x:a.x+(b.x-a.x)*(n-i),y:a.y+(b.y-a.y)*(n-i),angle,dx:cos(angle),dy:sin(angle)};
  }
  function exposure(q,age){
    let away=0;
    for(let j=Math.ceil(q.birth);j<=min(cutoff,q.birth+age);j++){
      const delta=poses[j].angle-q.angle;
      away=max(away,Math.abs(Math.atan2(sin(delta),cos(delta))));
    }
    return ease(.02,.41,away)*ease(6,17,age);
  }
  return {pose,exposure,width,height};
}

export function fixedPose(n){
  const q=nozzle(n);
  return {...q,x:q.x+71,y:q.y+5};
}

export function collisionTape({seed=5,distance=212,speed=240,result='auto',delay=2,
  cadence='jitter',moving=true,count=3}={}){
  const source={x:80,y:135},radius=13;
  // The leading pole travels on a straight line. A miss moves the target
  // away from that line, without changing the projectile before the signal.
  const center={x:source.x+distance+radius,y:source.y-(moving?12:0)-(result==='miss'?44:0)};
  const targets=t=>practiceTargets(center,count,moving,t);
  const path=flightPath(source,{x:center.x,y:source.y},
    {path:'straight',speed,radius,outcome:'auto',targets,locked:-1});
  const touch=path.points.at(-1);
  const cancel=result==='cancel';
  const reason=cancel?'cancel':path.hit?'hit':'expire';
  const eventTime=cancel?distance/speed*.5:touch.at;
  const point=t=>({x:source.x+speed*t,y:source.y});
  const contact=reason==='hit'?{x:round(touch.x),y:round(touch.y)}:null;
  const rt=createVfxEventRuntime({allowedOrigins:['preview'],trailLifetime:20/fps});
  const steps=cadence==='jitter'?[1,2,1,3,1,1,2]:[1];
  let sequence=0,stop=0,tick=0;
  const dispatch=(type,fields={})=>{
    const e={origin:'preview',type,entityId:1,generation:1,seed,sequence:++sequence,eventId:'combat-'+sequence,...fields};
    if(!rt.dispatch(e).accepted)throw Error('Rejected '+type);
    return e;
  };
  dispatch('shot',source);
  const moves=[{n:0,...source}];
  // Dispatch only upon delivery. Simulate a duplicate packet and a distinct
  // late event for the terminated generation. Neither may produce an impact.
  while(stop+1e-8<eventTime*fps+delay){
    const step=steps[tick++%steps.length];
    stop+=step;
    rt.advance(step/fps);
    dispatch('move',point(stop/fps));
    const {x,y}=rt.snapshot().bodies[0];
    moves.push({n:stop,x,y});
  }
  const packet=contact?dispatch('contact',{...contact,confirmed:true,attachment:'snapshot',duration:1}):dispatch(reason);
  const duplicate=rt.dispatch(packet);
  if(contact)dispatch('end',{reason:'hit'});
  const late=rt.dispatch({...packet,eventId:'late',sequence:sequence+1});
  const state=rt.snapshot();
  const impact=state.impacts[0];
  rt.advance(3);
  const final=rt.snapshot().stats;
  // Resample the received straight segments for a 30 Hz art comparison.
  // This interpolation is for replay; the runtime itself received uneven dt.
  function at(n){
    const j=moves.findIndex(m=>m.n>=n);
    if(j<1)return j===0?source:moves.at(-1);
    const a=moves[j-1],b=moves[j],u=(n-a.n)/(b.n-a.n);
    return {x:round(a.x+(b.x-a.x)*u),y:round(a.y+(b.y-a.y)*u)};
  }
  const gap=moves.at(-1).x-point(eventTime).x;
  return {stop,at,reason,targets,contact:impact&&{x:impact.x,y:impact.y},moves,
    eventFrame:eventTime*fps,wait:stop-eventTime*fps,gap,duplicate,late,final,
    hits:state.impacts.length,ended:state.lifecycles[0],hitIndex:cancel?-1:path.hitIndex};
}
