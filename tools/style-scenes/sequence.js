import {createVfxEventRuntime} from '../../src/core/event-runtime.js';

export const fps=30;
export const effects={
  fireball:{name:'파이어볼',poses:['발사','비행','명중','여운'],pivot:72,contact:36,life:34},
  ice:{name:'얼음 폭발',poses:['예고','성장','파쇄','낙하'],pivot:108,contact:18,life:24},
  lightning:{name:'번개',poses:['전조','방전','재방전','잔류'],pivot:114,contact:13,life:19},
  shield:{name:'마법 보호막',poses:['형성','유지','피격','해제'],pivot:74,contact:42,life:4},
  smoke:{name:'연기 폭발',poses:['발생','팽창','말림','분산'],pivot:112,life:41}
};
export const cases={normal:'기본',near:'가까운 표적',far:'먼 표적',miss:'빗나감',cancel:'중도 취소'};
export function optionsFor(id){
  if(id==='fireball')return Object.keys(cases);
  if(id==='smoke')return ['normal','cancel'];
  return ['normal','miss','cancel'];
}

// Supply the same preview events to both styles. Only the event runtime can
// create an impact. An animation reaching its last frame never infers one.
export function sequence(id,scenario='normal',seed=5){
  if(!Object.hasOwn(effects,id)||!optionsFor(id).includes(scenario))throw Error('Unknown preview');
  const def=effects[id],flight=id==='fireball',shield=id==='shield',smoke=id==='smoke';
  const miss=scenario==='miss',cancel=scenario==='cancel';
  const contact=scenario==='near'?5:scenario==='far'?66:def.contact;
  const stop=cancel?Math.floor((contact??def.life)*.55):smoke?def.life:shield?contact+12:contact;
  const finish=stop+(cancel||smoke||miss&&!shield?0:shield?14:def.life);
  const target={x:scenario==='near'?106:scenario==='far'?402:338,y:139};
  const root=flight?{x:65,y:139}:target;
  const marks={
    fireball:[2,Math.min(18,contact-1),contact+2,contact+17],
    ice:[2,16,contact+2,contact+15],
    lightning:[Math.min(contact-3,stop-1),contact,contact+6,contact+12],
    shield:[3,18,contact+1,stop+5],
    smoke:[0,4,17,33]
  }[id].map((n,i)=>({at:n,label:def.poses[i],pose:i})).filter(m=>
    m.at<finish&&(!miss||m.pose<2||shield&&m.pose===3));
  const runtime=createVfxEventRuntime({allowedOrigins:['preview'],trailLifetime:1/fps});
  const states=[];
  let serial=0;
  for(let n=0;n<=finish+5;n++){
    if(n)runtime.advance(1/fps);
    const events=[];
    function send(type,fields={}){
      const sequence=++serial;
      const event={type,sequence,origin:'preview',entityId:1,generation:1,seed,eventId:id+'-'+sequence,...fields};
      const result=runtime.dispatch(event);
      if(!result.accepted)throw Error(result.reason);
      events.push(event);
    }
    if(!n)send('shot',{...root,lifetime:(stop+1)/fps});
    if(flight&&n>0&&n<stop){
      const q=n/contact;
      send('move',{x:root.x+(target.x-root.x+(miss?50:0))*q,y:root.y-(miss?64:0)*q});
    }
    if(!cancel&&!miss&&!smoke&&n===contact){
      const point=shield?{x:target.x+31,y:target.y-19}:target;
      send('contact',{...point,confirmed:true,attachment:'snapshot',duration:def.life/fps});
    }
    if(n===stop){
      if(cancel)send('cancel');
      else if(miss&&!shield)send('expire');
      else if(shield)send('end',{...target,reason:'completed',visual:true,duration:14/fps});
      else send('end',{reason:smoke?'completed':'hit'});
    }
    const {bodies,impacts,trails,stats}=runtime.snapshot();
    const body=bodies[0],impact=impacts[0];
    const point=body??impact??target;
    states.push({id,n,seed,target,events,body,impact,stats,trailCount:trails.length,
      point:{x:Math.round(point.x),y:Math.round(point.y)},angle:body?.angle??0,
      age:Math.round((impact??body)?.age*fps)||0});
  }
  return {id,scenario,seed,marks,states,stop,finish,contact:cancel||miss?undefined:contact};
}
