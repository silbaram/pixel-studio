import {createVfxEventRuntime} from './event-runtime.js';
import {playbackFields,trackPosition} from './layer-playback.js';
const ownerKey=e=>`${e.origin}:${e.entityId}:${e.generation}`;
/** Bounded visual cue scheduler. The legacy runtime alone accepts authoritative events. */
export function createRecipeCueRuntime(recipe,options={}){
  const runtime=createVfxEventRuntime({...options,bodyLifetime:recipe.bodyLifetime??30});
  const cues=new Map();let serial=0,dropped=0;
  const maxCues=options.maxCues??512;
  if(!Number.isInteger(maxCues)||maxCues<1||maxCues>512)throw new Error('maxCues must be an integer between 1 and 512');
  function expired(cue,time,owners){
    return (!cue.untilEnd&&time-cue.createdAt+1e-9>=cue.duration) || (cue.stopOnEnd&&!owners.has(ownerKey(cue)));
  }
  function sweep(){const state=runtime.snapshot(),active=new Set(state.projectiles.map(ownerKey));
    for(const [id,c] of cues)if(expired(c,state.time,active))cues.delete(id);
    return state;
  }
  function dispatch(input){
    const before=runtime.snapshot(),previous=before.projectiles.find(p=>ownerKey(p)===ownerKey(input));
    const event={...input,visual:false};for(const key of ['bindingId','attachment','duration','impactLifetime'])delete event[key];
    const accepted=runtime.dispatch(event);if(!accepted.accepted)return accepted;
    const state=sweep(),owner=state.projectiles.find(p=>ownerKey(p)===ownerKey(event))??previous;
    const routedType=event.type==='hit'?'contact':['cancel','expire'].includes(event.type)?'end':event.type;
    const reason=event.type==='cancel'?'cancelled':event.type==='expire'?'expired':event.reason;
    const matches=recipe.bindings.filter(b=>b.trigger===routedType&&(routedType!=='end'||b.reason===reason)).map(b=>({b,type:routedType}));
    // Preserve the legacy final trail segment when terminal hit supplies another position.
    if(event.type==='hit'&&previous&&event.x!==undefined&&Math.hypot(event.x-previous.x,event.y-previous.y)>=.001)for(const b of recipe.bindings.filter(b=>b.trigger==='move'))matches.push({b,type:'move'});
    for(const {b,type} of matches){
      if(type==='move'&&(event.teleport||!previous||Math.hypot(event.x-previous.x,event.y-previous.y)<.001))continue;
      let attachment=b.attachment;if(event.type==='hit'&&attachment==='follow')attachment='snapshot';
      const stopOnEnd=attachment==='follow'||(b.stopOnEnd??false);
      if(stopOnEnd&&!state.projectiles.some(p=>ownerKey(p)===ownerKey(event)))continue;
      const x=event.x??owner?.x??0,y=event.y??owner?.y??0;
      const cue={id:`cue-${++serial}`,role:type==='move'?'trail':type==='shot'&&attachment==='follow'?'body':'impact',bindingId:b.id,eventType:event.type,attachment,stopOnEnd,lifecycle:stopOnEnd?'owner':'independent',entityId:event.entityId,generation:event.generation,origin:event.origin,seed:event.seed??owner?.seed??event.entityId,createdAt:state.time+(b.delay??0),duration:b.duration,offsetX:b.offsetX??0,offsetY:b.offsetY??0,...(b.placement?{placement:{...b.placement}}:{}),x,y,angle:event.angle??owner?.angle??0,...(type==='end'?{reason,endReason:reason}:{}),...(type==='move'?{x0:previous.x,y0:previous.y,x1:event.x,y1:event.y,trailLength:b.trailLength??84}:{}),...(b.phase?{phase:b.phase}:{})};
      Object.assign(cue,playbackFields(b));
      if(owner?.variantNumber>1&&owner.variantNumber<=b.variantCount)cue.variant=owner.variantNumber;
      // Snapshot the base at contact, even when playback starts after the owner disappears.
      if(b.anchorToFeet&&Number.isFinite(event.groundY)&&Math.abs(event.groundY)<=1e7){
        cue.y=event.groundY;
        cue.offsetY=0;
        cue.angle=0;
      }
      if(b.seedOverride!==undefined)cue.seed=b.seedOverride;
      if(b.track)cue.trackedAt=state.time+b.track.delay;
      if(cues.size>=maxCues){cues.delete(cues.keys().next().value);dropped++;}
      cues.set(cue.id,cue);
    }
    return accepted;
  }
  function advance(dt){runtime.advance(dt);sweep();}
  function cueSnapshot(base){const bodies=[],trails=[],impacts=[],pending=[];
    const owners=new Map(base.projectiles.map(p=>[ownerKey(p),p]));
    for(const {track,trackedAt,...cue} of cues.values()){
      if(expired(cue,base.time,owners))continue;
      const motion=cue.motion?{motion:structuredClone(cue.motion)}:{};
      if(cue.createdAt>base.time+1e-9){pending.push({...cue,...motion,...(cue.placement?{placement:{...cue.placement}}:{}),startsIn:cue.createdAt-base.time});continue;}
      const age=Math.max(0,base.time-cue.createdAt),owner=owners.get(ownerKey(cue));
      const item={...cue,...motion,...(cue.placement?{placement:{...cue.placement}}:{}),age,opacity:cue.role==='body'||cue.untilEnd?1:Math.max(0,1-age/cue.duration)};
      if(cue.attachment==='follow'&&owner){item.x=owner.x;item.y=owner.y;item.angle=owner.angle;}
      item.x+=cue.offsetX;item.y+=cue.offsetY;
      if(track){const at=trackPosition(track,base.time-trackedAt);item.x+=at.x;item.y+=at.y;}
      if(cue.role==='trail'){item.x0+=cue.offsetX;item.x1+=cue.offsetX;item.y0+=cue.offsetY;item.y1+=cue.offsetY;}
      ({body:bodies,trail:trails,impact:impacts})[cue.role].push(item);
    }
    return {...base,bodies,trails,impacts,pending,stats:{...base.stats,activeBodies:bodies.length,activeTrails:trails.length,activeImpacts:impacts.length,pendingCues:pending.length,droppedCues:dropped}};
  }
  function clear(){runtime.clear();cues.clear();dropped=0;}
  return {dispatch,advance,snapshot:()=>cueSnapshot(runtime.snapshot()),snapshotAfter:dt=>cueSnapshot(runtime.snapshotAfter(dt)),clear,completeVisual:id=>cues.delete(id)};
}
