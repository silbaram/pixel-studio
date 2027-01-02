// Optional authoring settings. A missing pattern is always the legacy single flight.
export const defaultFlight=Object.freeze({path:'straight',count:1,interval:.18,links:0});
export function validateFlight(value){
  if(!value||typeof value!=='object'||Array.isArray(value)||
    Reflect.ownKeys(value).some(k=>!Object.hasOwn(defaultFlight,k))||
    !['straight','curve','follow'].includes(value.path)||
    !Number.isInteger(value.count)||value.count<1||value.count>4||
    !Number.isFinite(value.interval)||value.interval<.05||value.interval>2||
    !Number.isInteger(value.links)||value.links<0||value.links>2)
    throw Error('이동 방식과 발사 횟수(1~4), 간격(0.05~2초), 연쇄(0~2)를 확인하세요.');
  return value;
}

export const separation=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);

// The practice dummy's base ends 18 px below its center. Other hosts supply
// their own groundY at contact, independent of the projectile's entry point.
export function practiceTarget(x,y){
  return {x,y,groundY:y+18};
}

// A deterministic clock lets the view and the event player sample the same scene.
export function practiceTargets(center,count,moving,seconds){
  return Array.from({length:count},(_,i)=>practiceTarget(
    center.x+(i===1?(center.x>360?-68:68):i===2?(center.x>370?-42:38):0),
    center.y-(i===1?69:i===2?-36:0)+(moving?Math.sin(seconds*1.7+i)*24:0)
  ));
}

// A complete target can fit between two 30 Hz samples. Find the closest
// approach in relative motion, then refine the first touch on the real path.
export function firstContact(a,b,targets,locked,radius){
  const start=targets(a.at),end=targets(b.at);
  const sample=t=>({x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t,at:a.at+(b.at-a.at)*t});
  let first=null;
  for(let i=0;i<start.length;i++){
    if(locked>=0&&i!==locked||!end[i])continue;
    const x=a.x-start[i].x,y=a.y-start[i].y;
    const dx=b.x-end[i].x-x,dy=b.y-end[i].y-y;
    const closest=-(x*dx+y*dy)/(dx*dx+dy*dy||1);
    let lo=0,hi=Math.min(1,Math.max(0,closest));
    const inside=t=>{
      const point=sample(t),target=targets(point.at)[i];
      return target&&separation(point,target)<=radius;
    };
    if(!inside(hi)){
      if(hi===1||separation(b,end[i])>radius)continue;
      hi=1;
    }
    for(let n=0;n<22;n++){
      const mid=(lo+hi)/2;
      if(inside(mid))hi=mid;else lo=mid;
    }
    const point=sample(hi);
    if(!first||point.at<first.point.at)first={point,index:i};
  }
  return first;
}

// Unconfirmed movement can continue independently of the gameplay verdict.
export function* flightSteps(from,to,{path,speed,outcome,targets,locked}){
  const distance=separation(from,to);
  if(distance<1)return;
  let last={x:from.x,y:from.y,at:0};
  const finish=outcome==='cancel'?.5:1;
  const count=Math.min(900,Math.max(10,Math.ceil(distance/speed*30)));
  const bend=path==='curve'?Math.min(72,distance*.33,Math.min(from.y,to.y)*.82):0;
  for(let i=1;i<=(path==='follow'?900:count);i++){
    const t=i/count*finish;
    let next;
    if(path==='follow'){
      const goal=targets(last.at)[locked]??to;
      const d=separation(last,goal);
      // Short homing flights may reach the target within a single step.
      // Stop halfway along the original range even at the fastest speed.
      const budget=outcome==='cancel'?Math.max(0,distance/2-last.at*speed):Infinity;
      const portion=Math.min(1,Math.min(speed/30,budget)/Math.max(d,.001));
      next={x:last.x+(goal.x-last.x)*portion,y:last.y+(goal.y-last.y)*portion};
    }else{
      next={x:from.x+(to.x-from.x)*t,y:from.y+(to.y-from.y)*t-bend*4*t*(1-t)};
    }
    const duration=separation(last,next)/speed;
    next.at=last.at+duration;
    yield next;
    last=next;
    if(next.at>=30||duration===0||path==='follow'&&outcome==='cancel'&&next.at*speed>=distance/2-1e-8)break;
  }
}

// Find the first authoritative contact, independent of the browser refresh rate.
export function flightPath(from,to,flight){
  const {outcome,targets,locked,radius}=flight;
  const points=[{x:from.x,y:from.y,at:0}];
  let hitIndex=-1;
  for(const next of flightSteps(from,to,flight)){
    const last=points.at(-1);
    const contact=outcome==='auto'&&firstContact(last,next,targets,locked,radius);
    if(contact){
      points.push(contact.point);hitIndex=contact.index;break;
    }
    points.push(next);
  }
  if(points.length===1)return null;
  return {points,hit:hitIndex>=0,hitIndex};
}
