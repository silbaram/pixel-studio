/** Presentation state driven only by supplied events. No collision, damage, or inferred hits. */
export const VFX_EVENT_SCHEMA = 'vfx-studio/event@1';
const TYPES = new Set(['shot','move','hit','contact','end','cancel','expire']);
const END_REASONS = new Set(['expired','broken','cancelled','completed','hit']);
const ATTACHMENTS = new Set(['follow','snapshot','detached']);
const ORIGINS = new Set(['gameplay','preview']);
const uint = (v,name) => { if(!Number.isInteger(v)||v<0||v>0xffffffff)throw new Error(`${name} must be an unsigned 32-bit integer`); };
const number = (v,name,min,max) => { if(!Number.isFinite(v)||v<min||v>max)throw new Error(`${name} must be finite between ${min} and ${max}`); };
const entityKey = event => `${event.origin}:${event.entityId}`;
const keyOf = event => `${entityKey(event)}:${event.generation}`;
const newerGeneration = (next,previous) => {const delta=(next-previous)>>>0;return delta>0&&delta<0x80000000;};
export function validateVfxEvent(event) {
  if(!event||typeof event!=='object'||Array.isArray(event))throw new Error('Expected a VFX event object');
  if(event.schema!==undefined&&event.schema!==VFX_EVENT_SCHEMA)throw new Error('Unsupported VFX event schema');
  if(typeof event.eventId!=='string'||event.eventId.length<1||event.eventId.length>128)throw new Error('eventId must contain 1–128 characters');
  if(!TYPES.has(event.type))throw new Error('Event type must be shot, move, hit, contact, end, cancel, or expire');
  if(!ORIGINS.has(event.origin))throw new Error('origin must be gameplay or preview; labels are caller declarations, not authentication');
  uint(event.entityId,'entityId');uint(event.generation,'generation');uint(event.sequence,'sequence');
  if(event.seed!==undefined)uint(event.seed,'seed');
  if(event.variantNumber!==undefined&&(event.type!=='shot'||!Number.isInteger(event.variantNumber)||event.variantNumber<1||event.variantNumber>16))
    throw Error('variantNumber must be a shot number from 1 to 16');
  if(event.type==='shot'||event.type==='move') {number(event.x,'x',-1e7,1e7);number(event.y,'y',-1e7,1e7);}
  if((event.x===undefined)!==(event.y===undefined))throw new Error('Position requires both x and y');
  if(event.x!==undefined){number(event.x,'x',-1e7,1e7);number(event.y,'y',-1e7,1e7);}
  if(event.angle!==undefined)number(event.angle,'angle',-36000,36000);
  if((event.type==='hit'||event.type==='contact')&&event.confirmed!==true)throw new Error(`${event.type} requires confirmed:true from the gameplay owner; preview must use origin:preview`);
  if(event.teleport!==undefined&&typeof event.teleport!=='boolean')throw new Error('teleport must be boolean');
  if(event.lifetime!==undefined)number(event.lifetime,'lifetime',.001,120);
  if(event.impactLifetime!==undefined)number(event.impactLifetime,'impactLifetime',.001,120);
  if(event.type==='end'&&!END_REASONS.has(event.reason))throw new Error('end reason must be expired, broken, cancelled, completed, or hit');
  if(event.attachment!==undefined&&!ATTACHMENTS.has(event.attachment))throw new Error('attachment must be follow, snapshot, or detached');
  if(event.visual!==undefined&&typeof event.visual!=='boolean')throw new Error('visual must be boolean');
  if(event.duration!==undefined)number(event.duration,'duration',.001,120);
  if(event.bindingId!==undefined&&(typeof event.bindingId!=='string'||event.bindingId.length<1||event.bindingId.length>128))throw new Error('bindingId must contain 1–128 characters');
  return event;
}
export function createVfxEventRuntime(options={}) {
  const cfg={bodyLifetime:4,trailLifetime:.35,impactLifetime:.8,maxBodies:32,maxTrails:128,maxImpacts:32,maxHistory:512,...options};
  for(const k of ['bodyLifetime','trailLifetime','impactLifetime'])number(cfg[k],k,.001,120);
  for(const k of ['maxBodies','maxTrails','maxImpacts','maxHistory']){number(cfg[k],k,1,4096);if(!Number.isInteger(cfg[k]))throw new Error(`${k} must be an integer`);}
  const allowed=new Set(cfg.allowedOrigins??['gameplay','preview']);
  if(!allowed.size||[...allowed].some(x=>!ORIGINS.has(x)))throw new Error('Invalid allowedOrigins');
  let time=0,serial=0;
  const bodies=new Map(),trails=new Map(),impacts=new Map(),entities=new Map(),seen=new Set(),events=[];
  const stats={accepted:0,rejected:0,evictedBodies:0,evictedTrails:0,evictedImpacts:0,visualTimeouts:0,evictedEntities:0};
  const visuals={bodies,trails,impacts,events,stats};
  function journal(entry,log=events,at=time){log.push({...entry,time:at});if(log.length>cfg.maxHistory)log.shift();}
  function remember(id){seen.add(id);if(seen.size>cfg.maxHistory)seen.delete(seen.values().next().value);}
  function reject(event,reason){stats.rejected++;journal({eventId:event.eventId,type:event.type,origin:event.origin,entityId:event.entityId,generation:event.generation,accepted:false,reason});return {accepted:false,reason};}
  function removeFollowing(key){for(const [id,item] of impacts)if(item.attachment==='follow'&&keyOf(item)===key)impacts.delete(id);}
  function stopEntry(body,reason,terminal){
    return {type:'visual-stop',origin:body.origin,entityId:body.entityId,generation:body.generation,id:body.id,reason,...(terminal?{endReason:reason}:{}),accepted:true};
  }
  function stopBody(key,reason,terminal=false){
    // Ownership outlives a visual timeout or body-budget eviction.
    if(terminal)removeFollowing(key);
    const body=bodies.get(key);if(!body)return;bodies.delete(key);
    const record=entities.get(entityKey(body));if(terminal&&record?.key===key){record.active=false;record.endReason=reason;record.endedAt=time;}
    journal(stopEntry(body,reason,terminal));
  }
  function boundedInsert(map,item,max,stat){if(map.size>=max){map.delete(map.keys().next().value);stats[stat]++;}map.set(item.id,item);}
  function trail(body,x,y){
    if(Math.hypot(x-body.x,y-body.y)<.001)return;
    const item={id:`trail-${++serial}`,role:'trail',attachment:'detached',lifecycle:'independent',entityId:body.entityId,generation:body.generation,origin:body.origin,seed:body.seed,x0:body.x,y0:body.y,x1:x,y1:y,createdAt:time,duration:cfg.trailLifetime};
    boundedInsert(trails,item,cfg.maxTrails,'evictedTrails');
  }
  function dispatch(input){
    const event=validateVfxEvent(input);
    if(!allowed.has(event.origin))return reject(event,'origin-not-allowed');
    if(seen.has(`${event.origin}:${event.eventId}`))return reject(event,'duplicate-event');
    remember(`${event.origin}:${event.eventId}`);
    const key=keyOf(event),owner=entityKey(event),record=entities.get(owner);
    if(event.type==='shot') {
      if(record&&record.generation===event.generation)return reject(event,record.active?'duplicate-shot':'terminated-generation');
      if(record&&!newerGeneration(event.generation,record.generation))return reject(event,'stale-generation');
      if(record?.active)stopBody(record.key,'generation-replaced',true);
      if(bodies.size>=cfg.maxBodies){stopBody(bodies.keys().next().value,'capacity');stats.evictedBodies++;}
      const body={id:`body-${++serial}`,role:'body',attachment:'follow',lifecycle:'owner',eventType:'shot',...(event.bindingId?{bindingId:event.bindingId}:{}),entityId:event.entityId,generation:event.generation,origin:event.origin,seed:event.seed??event.entityId,x:event.x,y:event.y,angle:event.angle??0,createdAt:time,duration:event.lifetime??cfg.bodyLifetime};
      if(event.variantNumber)body.variantNumber=event.variantNumber;
      bodies.set(key,body);entities.delete(owner);entities.set(owner,{key,generation:event.generation,sequence:event.sequence,origin:event.origin,active:true,body});
      // Bounded replay horizon, separate from the much smaller visual-body budget.
      if(entities.size>Math.max(cfg.maxHistory,cfg.maxBodies)){const old=[...entities].find(([,r])=>!r.active)??entities.entries().next().value;stopBody(old[1].key,'tracking-capacity');removeFollowing(old[1].key);entities.delete(old[0]);stats.evictedEntities++;}
    } else {
      if(!record)return reject(event,'unknown-entity');
      if(record.generation!==event.generation)return reject(event,'stale-generation');
      if(record.origin!==event.origin)return reject(event,'origin-mismatch');
      if(event.sequence<=record.sequence)return reject(event,'stale-sequence');
      if(!record.active)return reject(event,'terminated-generation');
      record.sequence=event.sequence;
      const body=record.body;
      if(event.type==='move') {
        if(!event.teleport)trail(body,event.x,event.y);
        const dx=event.x-body.x,dy=event.y-body.y;
        body.x=event.x;body.y=event.y;
        body.angle=event.angle??(Math.hypot(dx,dy)>.001?Math.atan2(dy,dx)*180/Math.PI:body.angle);
      } else {
        const x=event.x??body.x,y=event.y??body.y;
        if(event.type==='hit'&&(x!==body.x||y!==body.y))trail(body,x,y);
        const terminal=event.type!=='contact';
        const endReason=event.type==='end'?event.reason:({expire:'expired',cancel:'cancelled',hit:'hit'}[event.type]);
        if(terminal){stopBody(key,event.type==='end'?event.reason:event.type,true);record.active=false;record.endReason=endReason;record.endedAt=time;}
        if(((event.type==='hit'||event.type==='contact')&&event.visual!==false)||(event.type==='end'&&event.visual===true)){
          const attachment=event.attachment??'detached';
          // A terminal event cannot leave an owner-attached visual alive.
          if(!terminal||attachment!=='follow')boundedInsert(impacts,{id:`impact-${++serial}`,role:'impact',eventType:event.type,attachment,lifecycle:attachment==='follow'?'owner':'independent',...(event.bindingId?{bindingId:event.bindingId}:{}),...(endReason?{endReason,reason:endReason}:{}),entityId:event.entityId,generation:event.generation,origin:event.origin,seed:event.seed??body.seed,x:attachment==='follow'?body.x:x,y:attachment==='follow'?body.y:y,angle:attachment==='follow'?body.angle:(event.angle??body.angle),createdAt:time,duration:event.duration??event.impactLifetime??cfg.impactLifetime},cfg.maxImpacts,'evictedImpacts');
        }
      }
    }
    stats.accepted++;journal({eventId:event.eventId,type:event.type,origin:event.origin,entityId:event.entityId,generation:event.generation,sequence:event.sequence,...(event.type==='end'?{reason:event.reason,endReason:event.reason}:{}),...(event.bindingId?{bindingId:event.bindingId}:{}),accepted:true});return {accepted:true};
  }
  function expireVisuals(at,view){
    for(const [key,body] of view.bodies)if(at-body.createdAt+1e-9>=body.duration){
      view.bodies.delete(key);
      journal(stopEntry(body,'visual-timeout'),view.events,at);
      view.stats.visualTimeouts++;
    }
    for(const map of [view.trails,view.impacts])for(const [id,item] of map)if(at-item.createdAt+1e-9>=item.duration)map.delete(id);
  }
  function advance(dt){number(dt,'dt',0,3600);time+=dt;expireVisuals(time,visuals);}
  function snapshotAt(time,{bodies,trails,impacts,events,stats}){const view=item=>({...item,...(item.attachment==='follow'&&item.role==='impact'?{x:entities.get(entityKey(item))?.body.x??item.x,y:entities.get(entityKey(item))?.body.y??item.y,angle:entities.get(entityKey(item))?.body.angle??item.angle}:{}),age:Math.max(0,time-item.createdAt),opacity:item.role==='body'?1:Math.max(0,1-(time-item.createdAt)/item.duration)});
    const projectiles=[...entities.values()].filter(r=>r.active).map(r=>({entityId:r.body.entityId,generation:r.generation,origin:r.origin,sequence:r.sequence,x:r.body.x,y:r.body.y,angle:r.body.angle,seed:r.body.seed,
      ...(r.body.variantNumber?{variantNumber:r.body.variantNumber}:{}),bodyVisible:bodies.has(r.key)}));
    const lifecycles=[...entities.values()].map(r=>({entityId:r.body.entityId,generation:r.generation,origin:r.origin,sequence:r.sequence,active:r.active,createdAt:r.body.createdAt,...(r.endReason?{endReason:r.endReason,endedAt:r.endedAt}:{})}));
    return {time,projectiles,lifecycles,bodies:[...bodies.values()].map(view),trails:[...trails.values()].map(view),impacts:[...impacts.values()].map(view),events:events.map(x=>({...x})),stats:{...stats,activeProjectiles:projectiles.length,activeBodies:bodies.size,activeTrails:trails.size,activeImpacts:impacts.size,trackedEntities:entities.size}};
  }
  function snapshot(){return snapshotAt(time,visuals);}
  // A seek can expire visuals in the returned frame without committing its timeout timestamps.
  function snapshotAfter(dt){
    number(dt,'dt',0,3600);
    if(dt===0)return snapshot();
    const at=time+dt;
    const view={bodies:new Map(bodies),trails:new Map(trails),impacts:new Map(impacts),events:events.slice(),stats:{...stats}};
    expireVisuals(at,view);
    return snapshotAt(at,view);
  }
  function completeVisual(id){return trails.delete(id)||impacts.delete(id);}
  function clear(){bodies.clear();trails.clear();impacts.clear();entities.clear();seen.clear();events.length=0;journal({type:'clear',accepted:true});}
  return {dispatch,advance,snapshot,snapshotAfter,clear,completeVisual};
}
