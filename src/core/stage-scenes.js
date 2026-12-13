import {SCENARIO_SCHEMA} from './skill-recipe.js';
import {STAGES} from './stage-routes.js';

// Keep the four existing phase IDs so the picker, transfers and saved cues agree.
// The scene supplies labels, event times and the lifecycle of the stationary owner.
export const sceneTypes=[
  {id:'projectile',label:'투사체',name:'나의 파이어볼',hint:'발사 지점에서 목표까지 날아가 명중합니다.'},
  {id:'burst',label:'단발',name:'별빛 섬광',hint:'한 지점에서 즉시 터지고 여운이 남습니다.',
    duration:.35,min:.1,max:3,control:'여운 시작'},
  {id:'area',label:'범위',name:'서리 파동',hint:'중심에 예고가 나타난 뒤 바깥으로 퍼집니다.',
    duration:.8,min:.1,max:5,control:'예고 시간'},
  {id:'sustain',label:'지속',name:'별빛 오라',hint:'중심 효과를 유지하며 일정한 간격으로 맥동합니다.',
    duration:4,min:.5,max:10,interval:1,control:'유지 시간'}
];
const layerType={id:'layers',label:'자유 레이어',hint:'모든 레이어가 같은 0초에서 시작합니다. 아래쪽 레이어가 앞에 그려집니다.'};
export const isLayerDocument=doc=>doc?.scene?.type==='layers';
export const sceneType=doc=>isLayerDocument(doc)?layerType:sceneTypes.find(t=>t.id===(doc?.scene?.type??'projectile'));

export function sceneDefaults(id){
  if(id==='layers')return {type:id,duration:0};
  const spec=sceneTypes.find(t=>t.id===id);
  if(!spec)throw Error('알 수 없는 효과 유형입니다.');
  if(id==='projectile')return undefined;
  return {type:id,duration:spec.duration,...(spec.interval?{interval:spec.interval}:{})};
}

export function validateScene(scene){
  if(scene?.type==='layers'&&scene.duration===0&&!Object.hasOwn(scene,'interval'))return;
  const spec=sceneTypes.find(t=>t.id===scene?.type);
  if(!spec?.duration||!Number.isFinite(scene.duration)||scene.duration<spec.min||scene.duration>spec.max)
    throw Error('유형과 재생 시간을 확인하세요.');
  if(spec.interval){
    if(!Number.isFinite(scene.interval)||scene.interval<.4||scene.interval>5)
      throw Error('반복 간격은 0.4초에서 5초까지입니다.');
  }else if(Object.hasOwn(scene,'interval'))throw Error('지속 효과만 반복 간격을 설정할 수 있습니다.');
}

export function stagesFor(doc){
  // A single local burst at t=0 keeps the existing renderer and export path.
  if(isLayerDocument(doc))return [{...STAGES[2],at:0,label:'레이어',hint:'아래로 갈수록 앞에 표시됩니다.'}];
  if(!doc?.scene)return STAGES;
  const {type,duration,interval}=doc.scene;
  const area=type==='area',hold=type==='sustain';
  return [
    {...STAGES[0],label:'시작할 때',hint:'중심에서 한 번'},
    {...STAGES[1],label:area?'예고할 때':hold?'유지하는 동안':'터지는 동안',
      hint:'중심에 고정 · 최대 '+duration+'초'},
    {...STAGES[2],label:area?'펼쳐질 때':hold?'반복할 때':'터질 때',
      hint:area?duration+'초 뒤 중심에서 한 번':hold?'시작부터 '+interval+'초 간격 · 종료 시 멈춤':'시작과 동시에 한 번',
      at:area?duration:0,attachment:hold?'follow':'snapshot'},
    {...STAGES[3],label:hold?'끝날 때':'여운',hint:duration+'초 뒤 중심에서 한 번',reason:'completed',at:duration}
  ];
}

export function stationaryScenario(doc,preview){
  validateScene(doc.scene);
  const {type,duration,interval}=doc.scene,events=[];
  const add=(at,kind,data={})=>{
    const sequence=events.length+1;
    events.push({at,event:{type:kind,eventId:type+'-'+sequence,origin:'preview',
      entityId:1,generation:1,sequence,...data}});
  };
  add(0,'shot',{x:preview.width/2,y:preview.height/2,seed:doc.seed});
  const pulse=at=>add(at,'contact',{confirmed:true});
  if(type==='sustain'){
    // Derive each timestamp independently so the last pulse never lands on end.
    for(let n=0;n*interval<duration-1e-9;n++)pulse(Number((n*interval).toFixed(9)));
  }else pulse(type==='area'?duration:0);
  add(duration,'end',{reason:'completed'});
  return {schema:SCENARIO_SCHEMA,id:type,name:sceneType(doc).label+' · 중심 고정',duration:duration+.35,events};
}
