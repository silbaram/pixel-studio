import {createVfxEventRuntime} from '../../../src/core/event-runtime.js';

export const fps=30;
export const shapes={orb:'구체',trail:'잔상',burst:'폭발'};
export const materials={
  electric:{name:'전기',brush:'lightning',life:22,peak:2,
    orb:'표면을 따라 갈라지는 전류',trail:'이동 경로를 타고 흐르는 방전',burst:'한 지점에서 갈라지고 다시 번쩍이는 전류'},
  fire:{name:'불',brush:'fireball',life:34,peak:2,
    orb:'회전하는 열과 밝은 중심',trail:'뒤로 흐르는 불길과 불티',burst:'순간 섬광과 흩어지는 불티'},
  ice:{name:'얼음',brush:'ice',life:22,peak:6,
    orb:'각진 면 위로 움직이는 반사광',trail:'중심축을 따라 가늘어지는 서리',burst:'갈라진 결정과 포물선을 그리는 파편'},
  smoke:{name:'연기',brush:'smoke',life:41,peak:13,
    orb:'중심 주위를 말아 도는 덩어리',trail:'뒤로 갈수록 커지며 떠오르는 연기',burst:'팽창한 뒤 위로 말려 올라가는 연기'}
};
export const scenarios={
  normal:'명중',near:'짧은 비행',far:'긴 비행',bend:'경유지 변경',miss:'빗나감',cancel:'중도 취소'
};
export const reach=82;
export const cycle=36;
export const source={x:80,y:135};
export const centre={x:240,y:120};

export function descriptor(shape,material){
  if(!Object.hasOwn(shapes,shape)||!Object.hasOwn(materials,material))throw Error('Unknown combination');
  const burst=shape==='burst';
  const pivotY=burst&&material==='ice'?108:burst&&material==='smoke'?112:72;
  return {shape,material,pivot:{x:88,y:pivotY},loop:!burst,
    frames:burst?materials[material].life:cycle};
}

function part(shape,material,seed,age,point,geometry={}){
  return {...descriptor(shape,material),seed,age,point:{x:point.x,y:point.y},
    ...(shape==='orb'?{radius:16}:{}),...geometry};
}

// A detached study sample has no gameplay owner or synthetic hit.
export function standalone(shape,material,seed,n){
  const def=descriptor(shape,material);
  if(!Number.isInteger(n)||n<0||!Number.isInteger(seed)||seed<0||seed>0xffffffff)throw Error('Invalid sample');
  if(!def.loop&&n>=def.frames)return null;
  const line={path:[{x:0,y:0},{x:-reach,y:0}],length:reach};
  return part(shape,material,seed,n%def.frames,centre,shape==='trail'?line:{});
}

// Follow only the contiguous, recent history, newest to oldest. Never draw
// through a missing move or beyond the launch point on short flights.
export function wake(body,trails){
  const path=[{x:0,y:0}];
  let length=0,x=body.x,y=body.y;
  for(let i=trails.length-1;i>=0&&length<reach;i--){
    const t=trails[i];
    if(t.x1!==x||t.y1!==y)break;
    const dx=t.x0-x,dy=t.y0-y,d=Math.hypot(dx,dy);
    if(!d)continue;
    const step=Math.min(d,reach-length);
    path.push({x:x-body.x+dx*step/d,y:y-body.y+dy*step/d});
    length+=step;x=t.x0;y=t.y0;
  }
  return {length,path};
}

export function previewRoute(name){
  const target={x:name==='near'?120:name==='far'?392:348,y:135};
  const end=name==='miss'?{x:403,y:64}:target;
  const flight={near:5,far:66,bend:42,cancel:42}[name]??36;
  const stop=name==='cancel'?24:flight;
  // The preview owner changes direction at these frames. The renderer
  // receives only the samples through the current frame, never this route.
  const via=name==='bend'||name==='cancel'?[{n:16,x:193,y:78},{n:24,x:244,y:78}]:[];
  const points=[{n:0,...source},...via,{n:flight,...end}];
  function at(n){
    const i=points.findIndex(p=>p.n>=n);
    if(!i)return source;
    const a=points[i-1],b=points[i],t=(n-a.n)/(b.n-a.n);
    return {x:Math.round(a.x+(b.x-a.x)*t),y:Math.round(a.y+(b.y-a.y)*t)};
  }
  return {target,stop,at};
}

export function scene(selection,scenario='normal',seed=53){
  if(!Object.hasOwn(scenarios,scenario)||!Number.isInteger(seed)||seed<0||seed>0xffffffff)
    throw Error('Unknown preview');
  for(const shape of Object.keys(shapes))descriptor(shape,selection[shape]);
  const {target,stop,at}=previewRoute(scenario);
  const ending=scenario==='miss'?'expire':scenario==='cancel'?'cancel':'contact';
  const life=materials[selection.burst].life;
  const finish=stop+(ending==='contact'?life:0);
  const runtime=createVfxEventRuntime({allowedOrigins:['preview'],trailLifetime:20/fps});
  const states=[];
  let serial=0,hits=0;
  for(let n=0;n<=finish+5;n++){
    if(n)runtime.advance(1/fps);
    const events=[];
    function send(type,fields={}){
      const sequence=++serial;
      const event={type,origin:'preview',entityId:1,generation:1,sequence,eventId:'form-'+sequence,seed,...fields};
      const result=runtime.dispatch(event);
      if(!result.accepted)throw Error(result.reason);
      if(type==='contact')hits++;
      events.push(event);
    }
    if(!n)send('shot',source);
    else if(n<=stop)send('move',at(n));
    if(n===stop){
      if(ending==='contact'){
        send('contact',{...target,confirmed:true,attachment:'snapshot',duration:life/fps});
        send('end',{reason:'hit'});
      }else send(ending,at(n));
    }
    const {bodies,impacts,trails}=runtime.snapshot();
    const body=bodies[0],impact=impacts[0],parts={};
    if(body){
      const history=wake(body,trails);
      const last=trails.at(-1);
      const motion={angle:body.angle,speed:last?fps*Math.hypot(body.x-last.x0,body.y-last.y0):0};
      if(history.length)parts.trail=part('trail',selection.trail,seed,n,body,{...history,...motion});
      parts.orb=part('orb',selection.orb,seed,n,body,motion);
    }
    if(impact)parts.burst=part('burst',selection.burst,seed,Math.round(impact.age*fps),impact);
    states.push({n,events,hits,parts});
  }
  return {target,stop,ending,finish,states};
}
