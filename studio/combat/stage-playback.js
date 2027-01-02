import {compileGuidedDocument,parseGuidedDocument,serializeGuidedDocument} from '../../src/core/guided-authoring.js';
import {createSkillRuntime} from '../../src/core/skill-recipe.js';
import {lastGuidedCueEnd} from '../../src/core/stage-routes.js';
import {sceneType} from '../../src/core/stage-scenes.js';
import {defaultFlight,flightPath,separation} from '../../src/core/flight-pattern.js';
import {pickVariant} from '../../src/core/skill-variants.js';
import {deliverFlight} from './target-tracking.js';

const storageKey='pixel-vfx-studio.combat-stage.v1';
export function stageLink(storage,doc,cursor){
  const text=serializeGuidedDocument(doc);
  const token=crypto.randomUUID();
  storage.setItem(storageKey,JSON.stringify({token,text,cursor}));
  return 'combat.html?stage='+token;
}
export function stageCursor(storage,token,doc){
  const item=JSON.parse(storage.getItem(storageKey));
  if(!item||item.token!==token||item.text!==serializeGuidedDocument(doc))return null;
  const cursor=item.cursor;
  if(!Number.isFinite(cursor?.time)||!doc.cues.some(c=>c.id===cursor.selectedId))return null;
  return cursor;
}
export function readStageLink(storage,token){
  const item=JSON.parse(storage.getItem(storageKey));
  if(!item||item.token!==token)throw Error('이 조립 링크가 만료되었습니다. 스킬 제작에서 다시 열어 주세요.');
  return parseGuidedDocument(item.text);
}

// Only a validated data document is accepted. Ignore embedded recipe source from external ZIPs.
export function prepareStage(input){
  const {recipe,scenario,handoff}=compileGuidedDocument(input);
  const doc=handoff.guidedDocument;
  if(!recipe.bindings.length)throw Error('켜진 효과가 없습니다. 스킬 제작에서 효과를 켜 주세요.');
  // A short preview hit says nothing about a longer flight or a different outcome.
  const otherFlight=!doc.scene&&recipe.bindings.some(b=>
    (b.trigger==='shot'&&b.attachment==='follow')||
    (b.trigger==='end'&&['expired','cancelled'].includes(b.reason)));
  if(!otherFlight&&lastGuidedCueEnd(doc.cues,scenario.events)<=0)throw Error('현재 경로에서 재생할 수 있는 구간이 없습니다.');
  const variantCount=recipe.bindings.find(b=>b.variantCount)?.variantCount;
  return {recipe,scenario,doc,type:sceneType(doc),...(variantCount?{variantCount}:{})};
}

function contactFields(target){
  return Number.isFinite(target?.groundY)?{confirmed:true,groundY:target.groundY}:{confirmed:true};
}

export function castEvents(stage,entityId,origin,aim,target,radius,{speed=260/1.2,outcome='auto'}={}){
  const flight=!stage.doc.scene;
  let x=aim.x,y=aim.y,angle=0;
  if(flight&&outcome==='miss')y=Math.max(0,target.y-65);
  let contact=Math.hypot(x-target.x,y-target.y)<=radius;
  if(flight){
    const dx=x-origin.x,dy=y-origin.y,total=Math.hypot(dx,dy);
    if(total<1)return null;
    const ux=dx/total,uy=dy/total,tx=target.x-origin.x,ty=target.y-origin.y;
    const along=tx*ux+ty*uy,side=Math.abs(tx*uy-ty*ux);
    const entry=along-Math.sqrt(Math.max(0,radius*radius-side*side));
    contact=outcome==='auto'&&side<=radius&&entry>=0&&entry<=total;
    if(contact){x=origin.x+entry*ux;y=origin.y+entry*uy;}
    angle=Math.atan2(dy,dx)*180/Math.PI;
  }
  let end=stage.scenario.events.at(-1).at;
  let schedule=stage.scenario.events;
  if(flight){
    if(!Number.isFinite(speed)||speed<60||speed>1200||!['auto','miss','cancel'].includes(outcome))
      throw Error('비행 속도와 시험 조건을 확인하세요.');
    if(outcome==='cancel'){x=(x+origin.x)/2;y=(y+origin.y)/2;}
    end=Math.hypot(x-origin.x,y-origin.y)/speed;
    if(!end||end>30)throw Error('연습장 이동 거리를 확인하세요.');
    const steps=Math.min(480,Math.ceil(end*20));
    schedule=[{at:0,event:{type:'shot'}}];
    for(let i=1;i<=steps;i++)schedule.push({at:end*(i/steps),event:{type:'move'}});
    if(contact)schedule.push({at:end,event:{type:'contact'}});
    schedule.push({at:end,event:{type:'end'}});
  }
  const events=[];
  let scored=false;
  for(const {at,event:sample} of schedule){
    const sequence=events.length+1;
    const event={type:sample.type,eventId:'practice-'+entityId+'-'+sequence,entityId,
      generation:1,origin:'gameplay',sequence,angle};
    if(event.type==='shot'){
      Object.assign(event,flight?origin:{x,y},{seed:stage.doc.seed});
      if(flight)event.lifetime=Math.max(stage.recipe.bodyLifetime,end+.1);
    }else if(event.type==='move'){
      event.x=origin.x+(x-origin.x)*at/end;
      event.y=origin.y+(y-origin.y)*at/end;
    }else if(event.type==='contact'){
      Object.assign(event,{x,y},contactFields(flight&&contact?target:null));
    }else if(event.type==='end'){
      Object.assign(event,{x,y,reason:!flight?'completed':contact?'hit':outcome==='cancel'?'cancelled':'expired'});
    }
    const score=event.type==='contact'&&contact&&!scored;
    if(score)scored=true;
    events.push({at,event,score});
  }
  return {events,contact,until:Math.max(end,lastGuidedCueEnd(stage.doc.cues,events))};
}

// Build events only from display samples. Keep the confirmed impact direction
// independent of any final correction to the displayed projectile.
function flightEvents(stage,entityId,index,trace,ground,outcome){
  const {points,hit}=trace,end=points.at(-1),actions=[];
  let angle=0;
  const emit=(type,p,extra={})=>{
    const sequence=actions.length+1;
    const event={type,entityId,sequence,origin:'gameplay',generation:1,angle,
      eventId:'practice-'+entityId+'-'+sequence,x:p.x,y:p.y,...extra};
    actions.push({at:p.at,event,score:type==='contact',targetIndex:index});
  };
  for(let i=0;i<points.length;i++){
    const p=points[i],a=points[Math.max(0,i-1)],b=i?p:points[1];
    if(p.teleport)angle=p.angle;
    else if(!trace.receipt||!i||a.x!==b.x||a.y!==b.y)angle=Math.atan2(b.y-a.y,b.x-a.x)*180/Math.PI;
    if(i===0)emit('shot',p,{seed:stage.doc.seed,lifetime:Math.max(stage.recipe.bodyLifetime,end.at+.1)});
    else emit('move',p,p.teleport?{teleport:true}:{});
  }
  if(hit)emit('contact',end,contactFields(ground));
  emit('end',end,{reason:hit?'hit':outcome==='cancel'?'cancelled':'expired'});
  return actions;
}

export function castSequence(stage,id,origin,aim,target,radius,options={}){
  const {speed=260/1.2,outcome='auto',targets=()=>[target]}=options;
  const pattern=stage.doc.flight??defaultFlight;
  if(stage.doc.scene||(!options.targets&&!stage.doc.flight&&!options.trial)){
    const run=castEvents(stage,id,origin,aim,target,radius,options);
    return run&&{...run,first:run};
  }
  if(!Number.isFinite(speed)||speed<60||speed>1200||!['auto','miss','cancel'].includes(outcome))
    throw Error('비행 조건을 확인하세요.');
  const initial=targets(0),selected=initial.findIndex(p=>separation(p,aim)<=radius);
  const events=[];
  let first=null,until=0;
  for(let shot=0;shot<pattern.count;shot++){
    let start=pattern.interval*shot,from=origin,index=selected,lag=0;
    const visited=new Set();
    for(let link=0;link<=pattern.links;link++){
      const positions=targets(start);
      const goal=positions[index]??aim;
      const destination=outcome==='miss'?{x:goal.x,y:Math.max(0,goal.y-65)}:goal;
      const path=pattern.path==='follow'&&(index<0||outcome==='miss')?'straight':pattern.path;
      const launch=start;
      const flight={path,speed,radius,outcome,locked:index,targets:at=>targets(launch+at)};
      const trace=flightPath(from,destination,flight);
      if(!trace)break;
      // Chains inherit the initial packet delay. Never resample gameplay at
      // the delayed display time or add that delay again at every link.
      const shown=options.trial&&!link?deliverFlight(from,destination,flight,trace,options.trial):trace;
      const {hit}=shown,end=trace.points.at(-1);
      if(hit)index=trace.hitIndex;
      const ground=hit?flight.targets(end.at)[index]:null;
      const actions=flightEvents(stage,id+shot*3+link,index,shown,ground,shown.receipt?.lost?'miss':outcome);
      if(!shot&&shown.receipt)actions.at(-1).receipt=shown.receipt;
      first??={events:actions,contact:hit};
      const displayStart=start+lag;
      until=Math.max(until,displayStart+shown.points.at(-1).at,displayStart+lastGuidedCueEnd(stage.doc.cues,actions));
      for(const action of actions)events.push({...action,at:displayStart+action.at});
      if(!hit||link===pattern.links)break;
      if(!link)lag=shown.points.at(-1).at-end.at;
      visited.add(index);
      from=end;start+=end.at;
      index=targets(start).map((p,i)=>({i,d:separation(p,from)}))
        .filter(t=>!visited.has(t.i)).sort((a,b)=>a.d-b.d)[0]?.i??-1;
      if(index<0)break;
    }
  }
  return first?{first,contact:first.contact,events:events.sort((a,b)=>a.at-b.at),until}:null;
}

export function createStagePlayer(stage,{origin,target,radius,onHit=()=>{},onCast,onReceipt,speed,outcome,targets,trial,previousVariant=0}){
  const runtime=createSkillRuntime(stage.recipe,{allowedOrigins:['gameplay']});
  let serial=0,clock=0,base=0,queue=[],cursor=0,active=[],last=null,latestShot;
  function cast(aim,now,requested=0){
    if(active.length>=8)throw Error('조립 효과는 한 번에 8개까지 재생할 수 있어요.');
    const run=castSequence(stage,serial*12+1,origin,aim,target,radius,{speed,outcome,trial,
      targets:targets?at=>targets(now+at*1000):undefined});
    if(!run)return false;
    if(stage.variantCount){
      if(!Number.isInteger(requested)||requested<0||requested>stage.variantCount)return false;
      const number=requested||pickVariant(stage.variantCount,previousVariant);
      for(const {event} of run.events)if(event.type==='shot')event.variantNumber=number;
      previousVariant=number;
    }
    onCast?.(run.first);
    latestShot=run.events[0].event.entityId;
    serial++;
    if(!active.length){
      runtime.clear();base=now;clock=0;last=null;
    }
    const start=Math.max(clock,(now-base)/1000);
    active.push(start+run.until);
    if(cursor){queue=queue.slice(cursor);cursor=0;}
    for(const action of run.events)queue.push({...action,at:start+action.at});
    queue.sort((a,b)=>a.at-b.at);
    return true;
  }
  function advance(now){
    const until=Math.max(clock,(now-base)/1000);
    // Process all crossed events in order, even on a slow or resumed frame.
    while(cursor<queue.length&&queue[cursor].at<=until+1e-9){
      const {at,event,score,targetIndex,receipt}=queue[cursor++];
      runtime.advance(Math.max(0,at-clock));clock=at;
      const result=runtime.dispatch(event);
      if(!result.accepted)throw Error('조립 사건을 재생할 수 없습니다. '+result.reason);
      if(score)onHit(base+at*1000,targetIndex??0);
      if(receipt&&event.entityId===latestShot)onReceipt?.(receipt,event.reason);
      last=event;
    }
    if(cursor===queue.length){queue.length=0;cursor=0;}
    active=active.filter(end=>end>until+1e-9);
    runtime.advance(Math.min(120,Math.max(0,until-clock)));clock=until;
    return runtime.snapshot();
  }
  return {cast,advance,get playing(){return active.length>0;},get last(){return last;},
    get variantNumber(){return previousVariant;},get count(){return active.length;}};
}
