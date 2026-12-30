// What a model may build with: the separate materials of the Studio, each with its movements, how long they last, how much room they take and the
// settings it has, in the names and ranges that the editor itself uses. Finished effects are not among them, for a draft has to consist of layers
// that can be edited one by one. Nothing here touches the page, so a server or another tool can use it as it is.
import {kitEffects,kitLength,kitOptions,seamless} from '../../src/effects/kit-materials.js';
import {REACH} from '../../src/effects/assembly/generated/reach.js';
import {catalog} from '../../src/core/guided-authoring.js';
import {FPS} from '../easy/frame-time.js';

const pictures=seconds=>Math.max(1,Math.round(seconds*FPS));
// Settings that say nothing about the look: the Studio gives every layer a seed of its own.
const HIDDEN=['motion','seed','quality'];

const settingOf=o=>({key:o.key,label:o.label,...(
  o.type==='select'?{type:'choice',values:[...o.values],labels:Object.fromEntries(o.values.map(v=>[v,o.labels?.[v]??v]))}:
  o.type==='color'?{type:'color'}:
  {type:'number',min:o.min,max:o.max,step:o.integer||o.key==='count'?Math.max(1,o.step):o.step,integer:!!o.integer||o.key==='count'}),default:o.default});

/** Pixels that a movement takes left of, above, right of and below the place it is put at, with the usual settings. */
const roomOf=(material,motion)=>{
  const row=REACH[material+' '+motion];
  return row?{left:Math.round(-row[0]/2),up:Math.round(-row[1]/2),right:Math.round(row[2]/2),down:Math.round(row[3]/2)}:null;
};

function kitMaterial(effect){
  const usual=Object.fromEntries(effect.options.map(o=>[o.key,o.default]));
  const motions=effect.kit.motions.map(m=>({id:m.id,name:m.name,on:m.at==='middle'?'air':'floor',frames:pictures(kitLength({...usual,motion:m.id})),
    play:seamless(m.id)?'loop':'once',room:roomOf(effect.kit.id,m.id),
    // Only the settings that change something in this movement count for it.
    settings:kitOptions(effect,{...usual,motion:m.id}).map(o=>o.key).filter(key=>!HIDDEN.includes(key))}));
  return {id:effect.id,name:effect.label,about:effect.description,kind:'kit',group:effect.kit.group,most:Math.floor(effect.durationLimit*FPS),motions,
    settings:effect.options.filter(o=>!HIDDEN.includes(o.key)).map(settingOf)};
}

// The materials that the kit has no counterpart for. They have no movements to choose from, and what they are for is told here.
const BASIC={
  'part-glow':{about:'본체나 충돌 순간에 겹치는 둥근 빛무리입니다. 다른 재료 뒤에 깔아 밝기를 더합니다.',on:'air'},
  'part-body':{about:'날아가는 마법 구체, 얼음 결정, 별의 핵입니다.',on:'air'},
  'part-trail':{about:'오른쪽으로 날아가는 본체의 왼쪽 뒤로 뻗는 꼬리입니다. 본체를 따라가게 놓습니다.',on:'air'},
  'part-wave':{about:'공중에서 둥글게 퍼지는 충격 고리입니다.',on:'air'},
  'part-shards':{about:'사방으로 흩어지는 불꽃 줄기, 얼음 파편, 별가루입니다.',on:'air'},
  'part-smoke':{about:'피어오르는 연기, 서리 안개, 마력 소용돌이입니다.',on:'floor'},
  'part-ring':{about:'바닥에 납작하게 누워 퍼지는 충격 고리입니다. 앞쪽 절반과 뒤쪽 절반으로 나눌 수 있습니다.',on:'floor'},
  'part-beam':{about:'가로로 곧게, 휘게 또는 꼬이며 뻗는 광선입니다.',on:'air'},
  flash:{about:'한순간 번쩍이는 작은 섬광입니다. 발사나 접촉의 첫 장에 씁니다.',on:'air'},
  embers:{about:'사방으로 퍼지며 식는 작은 불티 입자입니다.',on:'air'},
  smoke:{about:'부풀며 올라가는 옅은 연기 입자입니다.',on:'air'}
};
const plain=label=>label.split(' · ')[0];
function basicMaterial(id){
  const spec=catalog.materials.find(e=>e.id===id)??catalog.effects.find(e=>e.id===id),{about,on}=BASIC[id];
  // A material is drawn over whatever time it is given. The particles of the first Studio live for the seconds of their own setting.
  const stretch=!!spec.material,usual=stretch?pictures(spec.duration):null;
  return {id,name:plain(spec.label),about,kind:stretch?'basic':'particle',most:stretch?255:Math.floor((spec.durationLimit??5)*FPS),
    motions:[{id:'',name:'',on,frames:usual??lifeFrames(spec.options.find(o=>o.key==='lifetime').default),play:stretch?'stretch':'once',room:null,
      settings:spec.options.filter(o=>!HIDDEN.includes(o.key)||o.key==='motion').map(o=>o.key)}],
    settings:spec.options.filter(o=>!HIDDEN.includes(o.key)||o.key==='motion').map(settingOf)};
}
/** The pictures that particles with a life of so many seconds are seen for. */
export const lifeFrames=seconds=>Math.max(2,Math.ceil(seconds*FPS)+2);

export const planMaterials=Object.freeze([...kitEffects.map(kitMaterial),...Object.keys(BASIC).map(basicMaterial)]);
const byId=new Map(planMaterials.map(m=>[m.id,m]));
export const planMaterial=id=>byId.get(id);

// ---- which of them a request is about. This only shortens the list that a model gets to read. What is built out of it, and when, is up to the
// model alone: no word leads to a finished answer.
const THEMES=[
  {words:['불','화염','화르','파이어','용암','마그마','태양','운석','메테오','모닥','횃','fire','flame','lava','burn'],
    ids:['kit-fire-ball','kit-fire-grain','kit-fire-torn','kit-burn-fork','kit-burn-puff','kit-burn-ember','kit-spark-ember','kit-flame-grain','kit-floor-scorch','kit-fume-cloud']},
  {words:['폭발','터지','터져','폭팔','폭탄','붐','펑','쾅','explo','blast','boom'],
    ids:['kit-fire-grain','kit-burn-fork','kit-burn-cloud','kit-fume-cloud','kit-stone-chip','kit-floor-scorch','part-wave','kit-burn-puff','kit-dust-roll']},
  {words:['날아','발사','던지','던져','쏘','투사','비행','탄환','마법탄','로켓','미사일','덩이','구체','볼','projectile','missile','ball','bolt'],
    ids:['kit-fire-ball','part-body','part-trail','kit-burn-ember','kit-fume-band','flash','kit-volt-wrap']},
  {words:['로켓','미사일','대포','포탄','rocket'],ids:['kit-steel-hull','kit-fire-jet','kit-fume-band','kit-fume-cloud']},
  {words:['분사','뿜','제트','브레스','숨결','jet','breath'],ids:['kit-fire-jet','kit-burn-layer','kit-burn-fork','kit-fume-cloud']},
  {words:['땅','지면','바닥','내리찍','내려찍','내려치','지진','찍','강타','쿵','착지','대지','흙','ground','slam','stomp','quake','earth'],
    ids:['kit-dust-roll','kit-smoke-grain','kit-stone-facet','kit-stone-chip','kit-rock-hewn','kit-rock-pebble','kit-earth-crumb','kit-floor-crack','kit-floor-scorch','kit-stone-slab','kit-billow-hewn','part-ring']},
  {words:['돌','바위','암석','자갈','파편','조각','잔해','rock','stone','debris'],
    ids:['kit-stone-facet','kit-stone-chip','kit-rock-hewn','kit-rock-pebble','kit-earth-crumb','part-shards']},
  {words:['먼지','연기','안개','모래','구름','스모크','dust','smoke','fog'],
    ids:['kit-smoke-grain','kit-dust-roll','kit-fume-cloud','kit-fume-band','kit-billow-hewn','part-smoke']},
  {words:['회복','치유','힐','치료','축복','생명','부활','버프','성스','신성','강화','정화','레벨','heal','bless','holy','buff'],
    ids:['kit-beam-shaft','kit-beam-hoop','kit-glint-cross','kit-glint-star','kit-glint-mote','kit-loot-heart','kit-glyph-ring','kit-drift-petal','kit-glyph-star']},
  {words:['빛','반짝','별','광채','섬광','번쩍','오라','light','glow','star','shine'],
    ids:['kit-glint-cross','kit-glint-star','kit-glint-mote','kit-glint-broad','kit-glint-needle','kit-beam-shaft','part-glow','flash']},
  {words:['물','파도','빗','비가','거품','바다','스플래시','water','splash','wave'],
    ids:['kit-water-drop','kit-water-ring','kit-water-crown','kit-water-stem','kit-water-foam','kit-water-bubble']},
  {words:['독','산성','슬라임','핏','피가','저주','poison','acid','blood'],ids:['kit-water-drop','kit-water-bubble','kit-water-crown','kit-tar-drop','kit-smoke-curl','kit-glyph-rune']},
  {words:['번개','전기','전류','낙뢰','감전','플라스마','스파크','벼락','lightning','electric','volt','thunder'],
    ids:['kit-volt-bolt','kit-volt-arc','kit-volt-wrap','kit-blow-spark','kit-floor-scorch','kit-glint-broad']},
  {words:['얼음','빙결','빙하','서리','눈','냉기','차가','얼어','ice','frost','snow','freeze'],
    ids:['kit-ice-shard','kit-ice-splinter','kit-ice-spike','kit-ice-flake','kit-ice-crack','kit-ice-frost','part-body','part-shards','part-smoke']},
  {words:['바람','회오리','돌풍','낙엽','잎','꽃','벚','깃털','숲','자연','wind','leaf','petal','flower','feather'],
    ids:['kit-drift-petal','kit-drift-leaf','kit-drift-feather','kit-drift-snow','kit-smoke-grain','part-smoke']},
  {words:['베기','베는','칼','검기','검을','검으로','참격','휘두','찌르','slash','sword','blade','cut'],
    ids:['kit-blade-cut','kit-blade-echo','kit-blade-sliver','kit-blow-spark','kit-glint-needle']},
  {words:['타격','때리','맞은','맞아','맞으','주먹','펀치','충격','부딪','부딪','hit','punch','impact','strike'],
    ids:['kit-light-gash','kit-blow-spark','kit-blow-warmth','kit-glint-needle','part-wave','kit-dust-roll']},
  {words:['동전','코인','보석','보물','상자','획득','아이템','하트','사랑','coin','gem','loot','heart'],
    ids:['kit-loot-coin','kit-loot-gem','kit-loot-heart','kit-glint-star','kit-beam-shaft']},
  {words:['마법진','문양','룬','소환','주문','마력','마법','영창','저주','포탈','magic','rune','summon','spell'],
    ids:['kit-glyph-rune','kit-glyph-star','kit-glyph-ring','kit-beam-shaft','part-body','kit-glint-mote','kit-fume-cloud']},
  {words:['광선','레이저','기둥','빔','beam','laser','pillar'],ids:['part-beam','kit-beam-shaft','kit-beam-hoop','kit-glint-needle']},
  {words:['어둠','암흑','그림자','검은','보라','dark','shadow'],ids:['kit-smoke-curl','kit-fume-cloud','kit-tar-drop','kit-glyph-rune','part-smoke','kit-fire-torn']},
  {words:['폭죽','불꽃놀이','축제','firework'],ids:['kit-firework-comet','kit-glint-star','kit-spark-streak']}
];
// Contact, light and what is left over: nearly every effect needs some of it.
const COMMON=['kit-light-gash','kit-spark-streak','kit-blow-warmth','part-glow','flash','kit-glint-mote','kit-glint-broad','kit-smoke-grain','part-ring','kit-stone-chip'];
// For a request that none of the words is in: something of every kind.
const BROAD=['kit-fire-ball','kit-fire-grain','kit-burn-fork','part-body','part-trail','kit-dust-roll','kit-rock-pebble','kit-fume-cloud','kit-glint-star','kit-beam-shaft','kit-beam-hoop',
  'kit-water-crown','kit-volt-arc','kit-ice-shard','kit-drift-petal','kit-glyph-ring','kit-blade-cut','kit-blow-spark'];
export const CANDIDATES=26;

/** The materials for a request, the closest ones first. */
export function candidatesFor(prompt){
  const text=String(prompt).normalize('NFC').toLowerCase(),score=new Map();
  const add=(id,points)=>{if(byId.has(id))score.set(id,(score.get(id)??0)+points);};
  for(const theme of THEMES){
    const found=theme.words.filter(word=>text.includes(word)).length;
    if(found)theme.ids.forEach((id,i)=>add(id,2+found*.5-i*.1));
  }
  for(const m of planMaterials)if(m.name.length>1&&text.includes(m.name))add(m.id,6);
  const own=score.size>0;
  COMMON.forEach((id,i)=>add(id,1.4-i*.02));
  if(!own)BROAD.forEach((id,i)=>add(id,1-i*.01));
  const order=[...score].sort((a,b)=>b[1]-a[1]).map(([id])=>id),rest=order.filter(id=>!COMMON.includes(id)).slice(0,CANDIDATES-COMMON.length);
  return order.filter(id=>COMMON.includes(id)||rest.includes(id)).map(id=>byId.get(id));
}
