import {groundSmoke} from './pixel-style.js';
import {REDRAWN,redrawnOf} from './basic-materials/edition.js';
import {applyRingPreset} from './ground-ring-presets.js';
import {putOptions} from './weather-size.js';

// These are independent drawing passes. They never load or split a catalog effect.
const numeric=(key,label,min,max,value,step=1)=>({key,label,type:'number',min,max,step,default:value});
// Older guided documents omit these controls. Only a missing field is
// optional, so an explicitly malformed value still fails validation.
const extra=(...args)=>({...numeric(...args),optional:true});
const color=(value,label='색상',key='color')=>({key,label,type:'color',default:value});
const opacity=numeric('opacity','불투명도',0,1,1,.05);
const halo=extra('glow','발광 강도',0,2,0,.05);
const accent={...color('#ffffff','강조 색상','accentColor'),optional:true};
const ending={key:'ending',type:'select',label:'소멸 방식',optional:true,
  values:['기본','서서히 사라짐','중심으로 수축'],default:'기본'};
function material(role,label,styles,stage,duration,tint,settings,styleRules={},editions={}){
  const finish=role!=='beam'&&role!=='wave';
  return {
    id:'part-'+role, material:role, label, suggestedPhase:stage, duration,minDuration:1/120,durationLimit:30,
    category:'materials',implementationStatus:'stage-material',styleRules,editions,
    options:[{key:'style',type:'select',label:'재료 모양',values:styles,default:styles[0]},
      color(tint,role==='beam'?'외부 색상':undefined),...settings,...(finish?[accent,ending]:[]),opacity]
  };
}
const range=([min,max])=>({min,max});
// Where the ground smoke still reads like its reference. Wider values stay
// allowed and keep their drawing. `together` is for changing several at once.
const recommended={count:[11,12],rise:[36,44],spread:[85,100],turbulence:[0,7],lifetime:[75,100]};
const together={count:12,spread:90};
const between=key=>recommended[key].join('~');
// Added next to the three existing shapes. The 63 approved samples describe
// the shapes before it, so an added shape has a table of its own.
const groundRule={
  drawing:'ground',added:'1.10.0',canvas:groundSmoke.canvas,recommended,together,
  hidden:['glow'],
  options:{
    count:{...range(groundSmoke.limits.count),default:groundSmoke.rolls.length},
    rise:range(groundSmoke.limits.rise),spread:range(groundSmoke.limits.spread),
    color:{default:groundSmoke.ink[groundSmoke.swatch]}
  },
  hint:'화면 가운데가 발밑입니다. 지면에서 퍼진 뒤 떠오르며 빛은 내지 않습니다.',
  guide:'권장 · 연기 '+between('count')+'개, 상승 '+between('rise')+'px, 퍼짐 '+between('spread')+'%, 흔들림 '+
    between('turbulence')+'px, 수명 '+between('lifetime')+'%. 여러 값을 함께 바꿀 때는 '+together.count+'개, 퍼짐 '+together.spread+'% 이상이 좋습니다.'
};
// A redrawn version of one shape that a person picks by name. Its options, size
// and length are those of the shape. A layer without `edition` stays as it was.
const mixedSizes=Object.freeze({
  id:'mixed-sizes',label:'크고 작은 말림',
  hint:'큰 덩어리와 작은 말림의 크기를 나누고 윗면 밖에 흩어진 점을 줄입니다. 색, 조절값과 길이는 원본과 같습니다.'
});
// The second drawing of it, confirmed as a version of its own next to the first.
const mixedSizes2=Object.freeze({
  id:'mixed-sizes-2',label:'크고 작은 말림 2차',
  hint:'크고 작은 말림에서 큰 말림 옆의 작은 말림과 끝에 남는 연기를 살립니다. 색, 조절값과 길이는 원본과 같습니다.'
});
export const materials=[
  material('body','본체',['에너지 구체','얼음 결정','별의 핵'],'travel',1.2,'#ff963d',[
    numeric('radius','반경 (px)',4,32,15),numeric('pulse','맥동 강도',0,1,.35,.05),
    extra('pulseSpeed','맥동 속도',0,3,1,.1),extra('motion','표면 움직임',0,3,1,.1),
    extra('coreSize','중심 크기 (%)',0,145,100,5),{...extra('satellites','위성 수',0,6,0),integer:true},halo]),
  material('trail','잔상',['불꽃 꼬리','혜성 입자','나선 리본'],'travel',1.2,'#ff5a2a',[
    numeric('length','꼬리 길이 (px)',12,116,88),numeric('width','꼬리 너비 (px)',2,32,15),
    extra('flow','흐름 속도',0,3,1,.1),extra('bend','끝 높이 (px)',-48,48,0),
    extra('sway','물결 높이 (px)',0,12,0),extra('density','밀도 (%)',50,200,100,10),halo]),
  material('glow','발광',['빛무리','별빛 광선','고리 광채'],'travel',1.2,'#ff7e29',[
    {key:'coreDisplay',type:'select',label:'코어 표시',values:['표시','숨김'],default:'표시',optional:true},
    numeric('radius','광채 반경 (px)',8,86,54),numeric('glow','발광 강도',0,3,1,.05),
    extra('fade','끝 감쇠 (%)',0,100,0),extra('shimmer','깜빡임 속도',0,3,1,.1),
    extra('coreSize','중심 크기 (%)',30,150,100,5),extra('pulse','반경 변화 (%)',0,65,0,5),
    {...extra('rays','추가 빛살 수',0,12,0),integer:true},
    extra('raySpeed','빛살 회전 (°/초)',-180,180,0,5)]),
  material('wave','충격파',['이중 고리','육각 파동','회전 파동'],'impact',.52,'#ffe38a',[
    numeric('radius','최대 반경 (px)',12,89,64),numeric('width','파동 두께 (px)',1,10,4)]),
  material('shards','파편',['불꽃 줄기','얼음 파편','별가루'],'impact',.8,'#ffb353',[
    numeric('count','파편 수',3,60,24),numeric('range','확산 거리 (px)',8,72,66),
    extra('direction','방향 (°)',0,359,180),extra('spread','퍼지는 각도 (°)',15,360,360),
    extra('size','파편 크기 (%)',50,160,100,5),extra('gravity','낙하 거리 (px)',-20,20,18),
    extra('twist','회전 각도 (°)',-180,180,0,5),halo]),
  material('smoke','연기',['뭉게연기','서리 안개','마력 소용돌이','지면 연막'],'residual',1.35,'#af8991',[
    numeric('count','연기 수',2,24,10),numeric('rise','상승 거리 (px)',0,52,40),
    extra('lifetime','수명 (%)',20,100,100),extra('drift','옆바람 (px)',-32,32,0),
    extra('startSize','시작 크기 (px)',2,14,5),extra('spread','가로 퍼짐 (%)',0,100,100,5),
    extra('turbulence','흔들림 (px)',0,14,0),halo],{'지면 연막':groundRule},{'뭉게연기':[mixedSizes,mixedSizes2]}),
  material('ring','지면 고리',['전체 고리','앞쪽 절반','뒤쪽 절반'],'impact',.65,'#56daff',[
    numeric('radius','최대 반경 (px)',30,138,104),numeric('width','고리 두께 (px)',1,14,7),
    numeric('aspect','세로 비율 (%)',7,48,22),numeric('count','고리 수',1,3,1),
    numeric('ease','초반 확산 속도',1,5,3,.1),numeric('glow','양끝 발광',0,1.5,.65,.05),
    extra('spacing','고리 시차 (%)',5,30,19),
    {key:'expansion',type:'select',label:'고리 진행',optional:true,
      values:['바깥으로','안쪽으로','퍼졌다 모이기'],default:'바깥으로'}]),
  material('beam','광선',['직선','곡선','나선'],'impact',.9,'#369aff',[
    color('#e1ffff','내부 색상','coreColor'),
    numeric('length','길이 (px)',32,212,168),numeric('count','갈래 수',1,4,1),
    numeric('startWidth','시작 두께 (px)',2,24,12),numeric('endWidth','끝 두께 (px)',1,24,5),
    numeric('wobble','흔들림 (px)',0,12,0),numeric('glow','발광 강도',0,2,.85,.05),
    numeric('speed','진행 속도 (배)',.5,3,1,.1),
    {key:'ending',type:'select',label:'소멸 방식',values:['서서히 사라짐','끝으로 수축','즉시 꺼짐'],default:'서서히 사라짐'},
    {key:'caps',type:'select',label:'양끝 섬광',values:['양쪽','시작만','끝만','숨김'],default:'양쪽',optional:true},
    extra('raySpeed','섬광 회전 (°/초)',-180,180,0,5)])
];
export const materialById=id=>materials.find(m=>m.id===id);
export const styleRule=(spec,style)=>Object.hasOwn(spec.styleRules,style)?spec.styleRules[style]:undefined;
// Every shape of every material has the redrawn version. Some had versions of their own before it.
export const styleEditions=(spec,style)=>[redrawnOf(style),...(Object.hasOwn(spec.editions,style)?spec.editions[style]:[])];
export const baseStyles=spec=>spec.options[0].values.filter(style=>!styleRule(spec,style)?.added);
// What the editor offers for one shape. Shapes without a rule share the list.
export function styleOptions(spec,style){
  const rule=styleRule(spec,style);
  if(!rule)return spec.options;
  return spec.options.filter(o=>!rule.hidden.includes(o.key)).map(o=>({...o,...rule.options[o.key]}));
}
// Change only the shape. Values still at their default follow the new shape's
// default, and adjusted values stay unless that shape cannot use them.
export function restyle(spec,options,style){
  const next={...options,style};
  // The redrawn version is there in every shape, and a version of one shape gives way to it. Only a layer from before the versions stays as it was drawn.
  if(style!==options.style&&next.edition)next.edition=REDRAWN;
  if(!styleRule(spec,options.style)&&!styleRule(spec,style))return next;
  const before=styleOptions(spec,options.style),after=styleOptions(spec,style);
  for(const o of spec.options){
    if(o.key==='style'||!Object.hasOwn(next,o.key))continue;
    const from=before.find(x=>x.key===o.key)??o,to=after.find(x=>x.key===o.key)??o;
    if(next[o.key]===from.default)next[o.key]=to.default;
    else if(o.type==='number')next[o.key]=Math.max(to.min,Math.min(to.max,next[o.key]));
  }
  return next;
}
export const personalMaterials=['glow','body','trail','shards','smoke','ring','beam'].map(role=>materialById('part-'+role));
export const supportsPreset=id=>personalMaterials.some(m=>m.id===id);
// Shared by the editors. Other effects list and store their options as before.
export const visibleOptions=(effect,cue)=>effect.visible?effect.visible(cue.options):effect.material?styleOptions(effect,cue.options.style):effect.options;
export function setOption(effect,cue,key,value){
  if(effect.apply)effect.apply(cue,key,value);
  else if(effect.material&&key==='style')cue.options=restyle(effect,cue.options,value);
  // A ring of an effect is a set of values with a time of its own, not one value.
  else if(effect.material==='ring'&&key==='profile')applyRingPreset(cue,value);
  else putOptions(cue,{[key]:value});
}
export const usesPattern=id=>['part-trail','part-shards','part-smoke'].includes(id);
export function materialDefaults(spec,options){
  for(const option of spec.options){
    if(option.optional&&!Object.hasOwn(options,option.key))options[option.key]=option.default;
  }
  return options;
}
