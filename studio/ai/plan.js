// The assembly plan: the one thing that a model may answer with. It names materials, moments, places and settings and holds no code, address, file
// or picture. Everything in it is checked here against what the Studio has. A plan that is not wholly understood is not built.
// This module knows nothing of a model, a server or the page, so another tool can hand in a plan of its own.
import {lifeFrames,planMaterial} from './plan-materials.js';
import {PLACE} from '../easy/layer-links.js';
import {FPS} from '../easy/frame-time.js';
import {josa} from '../josa.js';

export const PLAN_SCHEMA='vfx-studio/assembly-plan@1';
/** Frames are thirtieths of a second. `start` is as late as a layer of the Studio can begin, `linger` how long one of the flight can outlast it. */
export const PLAN_LIMITS=Object.freeze({layers:12,start:90,linger:45,place:PLACE,title:40,summary:240,role:24,characters:60000});
export const MOMENTS=['launch','flight','hit','free'];
export const PLACES=['launch','path','hit','center'];
const PLAN_KEYS=['title','summary','launch','hit','layers'],POINT_KEYS=['frame','x','y'];
const LAYER_KEYS=['id','role','material','motion','when','gap','frames','place','follow','x','y','fadeIn','fadeOut','settings'];
const MAX_FADE=60,MAX_SETTINGS=14;

// ---- the form that a model is held to
const whole=(minimum,maximum,description)=>({type:'integer',minimum,maximum,...(description?{description}:{})});
const text=description=>({type:'string',description});
const closed=(properties,description)=>({type:'object',additionalProperties:false,required:Object.keys(properties),properties,...(description?{description}:{})});
/** A JSON Schema in the strict form that servers can hold a model to, with only the materials of `materials` in it. */
export function planSchema(materials){
  const {start,place,layers}=PLAN_LIMITS,names=pick=>[...new Set(materials.flatMap(pick))];
  const point=description=>closed({frame:whole(0,start,'30fps 장 번호'),x:whole(-place,place),y:whole(-place,place,'아래가 +')},description);
  return closed({
    title:text('작업 이름. 한국어 '+PLAN_LIMITS.title+'자 이내'),summary:text('무엇을 어떻게 조립했는지 한국어 한두 문장'),
    launch:point('발사 시점과 자리'),hit:point('충돌 시점과 자리'),
    layers:{type:'array',minItems:1,maxItems:layers,description:'뒤에 그릴 것부터 앞에 그릴 것 순서',items:closed({
      id:text('영문 소문자, 숫자, -'),role:text('이 레이어의 역할. 한국어 '+PLAN_LIMITS.role+'자 이내'),
      material:{type:'string',enum:materials.map(m=>m.id)},motion:{type:'string',enum:names(m=>m.motions.map(x=>x.id)),description:'그 재료의 움직임. 움직임이 없는 재료는 빈 문자열'},
      when:{type:'string',enum:MOMENTS},gap:whole(-start,start,'기준에서 몇 장 뒤에 시작하는지'),frames:whole(0,255,'보이는 장 수. 0이면 재료의 길이나 비행 끝까지'),
      place:{type:'string',enum:PLACES},follow:text('따라갈 레이어의 id. 없으면 빈 문자열'),x:whole(-place,place),y:whole(-place,place,'아래가 +'),
      fadeIn:whole(0,MAX_FADE),fadeOut:whole(0,MAX_FADE),
      settings:{type:'array',maxItems:MAX_SETTINGS,items:closed({key:{type:'string',enum:names(m=>m.settings.map(s=>s.key))},value:{type:['string','number']}})}
    })}
  });
}

// ---- reading and checking
const said=(word,particle)=>word+josa(word,particle);
const plainObject=o=>!!o&&typeof o==='object'&&!Array.isArray(o);
/** Something that a model wrote, short and on one line, to be shown inside a message. */
export const quoted=value=>{
  const line=(typeof value==='string'?value:JSON.stringify(value)??String(value)).replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2066-\u2069]+/g,' ').trim();
  return '「'+(line.length>40?line.slice(0,40)+'…':line)+'」';
};
const tidy=(value,most)=>value.normalize('NFC').replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2066-\u2069]+/g,' ').replace(/\s+/g,' ').trim().slice(0,most).trim();
/** The plan inside the text of an answer. A fence round it is taken off. Nothing else is guessed at or repaired. */
export function readPlan(answer){
  if(typeof answer!=='string'||!answer.trim())throw Error('모델이 빈 응답을 보냈습니다.');
  if(answer.length>PLAN_LIMITS.characters)throw Error('모델의 응답이 너무 깁니다.');
  const body=answer.trim().replace(/^```(?:json)?\s*\n([\s\S]*?)\n?```$/i,'$1');
  let plan;
  try{plan=JSON.parse(body);}catch{throw Error('모델의 응답이 조립안 형식(JSON)이 아닙니다.');}
  if(!plainObject(plan))throw Error('모델의 응답이 조립안 형식이 아닙니다.');
  return plan;
}

const decimals=step=>(String(step).split('.')[1]??'').length;
/** A setting in the value that a layer holds, or an Error that says why there is none. */
function settingValue(setting,value){
  const {key,label,type,min,max,step}=setting,name=said(label+'('+key+')','은');
  if(type==='choice'){
    if(setting.values.includes(value))return value;
    // The name that a person reads is as clear as the value that is saved.
    const named=setting.values.find(v=>setting.labels[v]===value);
    if(named!==undefined)return named;
    throw Error(name+' '+setting.values.join(', ')+' 가운데 하나여야 합니다. 받은 값 '+quoted(value));
  }
  if(type==='color'){
    if(typeof value==='string'&&/^#[0-9a-f]{6}$/i.test(value))return value.toLowerCase();
    throw Error(name+' #rrggbb 색이어야 합니다. 받은 값 '+quoted(value));
  }
  const n=typeof value==='string'&&/^-?\d+(\.\d+)?$/.test(value.trim())?Number(value):value;
  if(typeof n!=='number'||!Number.isFinite(n))throw Error(name+' 숫자여야 합니다. 받은 값 '+quoted(value));
  if(n<min||n>max)throw Error(name+' '+min+'부터 '+max+'까지입니다. 받은 값 '+n);
  return Math.min(max,Number((min+Math.round((n-min)/step)*step).toFixed(Math.max(decimals(step),decimals(min)))));
}

/**
 * Checks a plan as a whole: {plan, problems, notes}. `plan` is null as long as there is a problem. Otherwise it is a new object with nothing in
 * it but what was understood, and with the start and the length of every layer in frames. `problems` are sentences that a person can read
 * and a model can act on. `notes` tell what was adjusted because it could mean only one thing.
 */
export function checkPlan(input){
  const problems=[],notes=[],say=message=>{if(problems.length<24)problems.push(message);};
  const known=(o,keys,where)=>{
    const extra=Reflect.ownKeys(o).filter(key=>typeof key!=='string'||!keys.includes(key)),missing=keys.filter(key=>!Object.hasOwn(o,key));
    if(extra.length)say(where+'에 모르는 항목이 있습니다. '+extra.slice(0,4).map(key=>quoted(String(key))).join(', '));
    if(missing.length)say(where+'에 빠진 항목이 있습니다. '+missing.join(', '));
    return !extra.length&&!missing.length;
  };
  const integer=(value,min,max,name)=>{
    const n=typeof value==='string'&&/^-?\d+$/.test(value.trim())?Number(value):value;
    if(typeof n!=='number'||!Number.isFinite(n)){say(said(name,'은')+' 숫자여야 합니다. 받은 값 '+quoted(value));return null;}
    const near=Math.round(n)||0;
    if(near<min||near>max){say(said(name,'은')+' '+min+'부터 '+max+'까지입니다. 받은 값 '+n);return null;}
    return near;
  };
  const words=(value,most,name)=>{
    if(typeof value!=='string'){say(said(name,'은')+' 글이어야 합니다.');return '';}
    return tidy(value,most);
  };
  const done=plan=>problems.length?{plan:null,problems,notes}:{plan,problems,notes};
  if(!plainObject(input)){say('조립안이 객체가 아닙니다.');return done(null);}
  if(!known(input,PLAN_KEYS,'조립안'))return done(null);
  const {start:latest,place:edge}=PLAN_LIMITS;
  const title=words(input.title,PLAN_LIMITS.title,'이름(title)')||'AI 초안',summary=words(input.summary,PLAN_LIMITS.summary,'설명(summary)');
  const point=(value,name)=>{
    if(!plainObject(value)||!known(value,POINT_KEYS,name)){if(!plainObject(value))say(name+' 정보가 없습니다.');return null;}
    const [frame,x,y]=[integer(value.frame,0,latest,name+' 시점(frame)'),integer(value.x,-edge,edge,name+' x'),integer(value.y,-edge,edge,name+' y')];
    return [frame,x,y].includes(null)?null:{frame,x,y};
  };
  const launch=point(input.launch,'발사'),hit=point(input.hit,'충돌');
  if(launch&&hit&&hit.frame<launch.frame)say('충돌('+hit.frame+'장)은 발사('+launch.frame+'장)보다 앞설 수 없습니다.');
  if(!Array.isArray(input.layers)||!input.layers.length){say('레이어(layers)가 하나도 없습니다.');return done(null);}
  if(input.layers.length>PLAN_LIMITS.layers){say('레이어는 '+PLAN_LIMITS.layers+'개까지입니다. 받은 수 '+input.layers.length);return done(null);}

  const layers=[],ids=new Set(),all=new Map(input.layers.filter(plainObject).map(l=>[l.id,l]));
  input.layers.forEach((layer,index)=>{
    const where='레이어 '+(index+1)+(plainObject(layer)&&typeof layer.id==='string'?' '+quoted(layer.id):'');
    if(!plainObject(layer)){say(where+'의 내용이 없습니다.');return;}
    if(!known(layer,LAYER_KEYS,where))return;
    const {id,material:wanted,motion:way,when,place,follow}=layer,before=problems.length;
    if(typeof id!=='string'||!/^[a-z0-9][a-z0-9-]{0,31}$/.test(id)||id==='constructor')say(where+': id는 영문 소문자, 숫자와 -로 32자까지입니다.');
    else if(ids.has(id))say(where+': 같은 id가 두 번 있습니다.');
    ids.add(id);
    const role=words(layer.role,PLAN_LIMITS.role,where+' 역할(role)');
    const material=typeof wanted==='string'?planMaterial(wanted):undefined;
    if(!material){say(where+': '+quoted(wanted)+' 재료는 없습니다. 재료 목록에 있는 ID만 쓸 수 있습니다.');return;}
    const motion=material.motions.find(m=>m.id===way);
    if(!motion){say(where+': '+material.id+'에는 '+quoted(way)+' 움직임이 없습니다. 쓸 수 있는 움직임 '+material.motions.map(m=>m.id).join(', '));return;}
    if(!MOMENTS.includes(when)){say(where+': 시점(when)은 '+MOMENTS.join(', ')+' 가운데 하나여야 합니다. 받은 값 '+quoted(when));return;}
    if(!PLACES.includes(place)){say(where+': 자리(place)는 '+PLACES.join(', ')+' 가운데 하나여야 합니다. 받은 값 '+quoted(place));return;}

    // ---- settings
    const settings={};
    if(!Array.isArray(layer.settings))say(where+': 설정(settings)은 목록이어야 합니다.');
    else if(layer.settings.length>MAX_SETTINGS)say(where+': 설정(settings)은 '+MAX_SETTINGS+'개까지입니다.');
    else for(const item of layer.settings){
      if(!plainObject(item)){say(where+': 설정의 내용이 없습니다.');continue;}
      if(!known(item,['key','value'],where+' 설정'))continue;
      const setting=material.settings.find(s=>s.key===item.key);
      if(!setting){say(where+': '+material.id+'에는 '+quoted(item.key)+' 설정이 없습니다. 쓸 수 있는 설정 '+material.settings.map(s=>s.key).join(', '));continue;}
      if(Object.hasOwn(settings,setting.key)){say(where+': 설정 '+said(setting.key,'이')+' 두 번 있습니다.');continue;}
      try{
        const value=settingValue(setting,item.value);
        // One that this movement does not know changes nothing and would only stand in the way later.
        if(motion.settings.includes(setting.key))settings[setting.key]=value;
        else notes.push(where+': '+said(setting.label,'은')+' 이 움직임에서 쓰지 않아 뺐습니다.');
      }catch(error){say(where+': '+error.message);}
    }

    // ---- time
    const gap=integer(layer.gap,-latest,latest,where+' 간격(gap)'),asked=integer(layer.frames,0,255,where+' 길이(frames)');
    if(gap===null||asked===null||!launch||!hit||hit.frame<launch.frame)return;
    const from=when==='hit'?hit.frame:when==='free'?0:launch.frame,start=from+gap;
    if(start<0||start>latest)say(where+': 시작이 '+start+'장이 됩니다. 시작은 0장부터 '+latest+'장까지입니다.');
    let frames=asked;
    const long=Object.hasOwn(settings,'lifetime')&&material.kind==='particle'?lifeFrames(settings.lifetime):Math.max(1,Math.round(motion.frames*(motion.play==='once'&&settings.life!==undefined?settings.life:1)));
    if(when==='flight'){
      if(hit.frame===launch.frame){say(where+': 발사와 충돌이 같은 시점이라 비행에 맞출 수 없습니다.');return;}
      const left=hit.frame-start;
      if(left<1){say(where+': 비행이 끝난 뒤에 시작합니다.');return;}
      frames=asked||left;
      if(frames>left+PLAN_LIMITS.linger){say(where+': 비행 레이어는 충돌 '+PLAN_LIMITS.linger+'장 뒤까지만 이어질 수 있습니다. 받은 길이 '+frames);return;}
    }else frames=asked||long;
    // What plays once is over by then. Longer, it would begin anew in the middle of a scene.
    if(motion.play==='once'&&frames>long){
      if(when!=='flight'||asked)notes.push(where+': 한 번 재생되는 재료라 길이를 '+long+'장으로 맞췄습니다.');
      frames=long;
    }
    if(frames>material.most){say(where+': '+material.id+'의 길이는 '+material.most+'장까지입니다. 받은 길이 '+frames);return;}
    let fadeIn=integer(layer.fadeIn,0,MAX_FADE,where+' 나타남(fadeIn)')??0,fadeOut=integer(layer.fadeOut,0,MAX_FADE,where+' 사라짐(fadeOut)')??0;
    if(fadeIn+fadeOut>frames){
      const part=frames/(fadeIn+fadeOut);
      fadeIn=Math.floor(fadeIn*part);fadeOut=Math.floor(fadeOut*part);
      notes.push(where+': 나타나고 사라지는 시간을 길이 '+frames+'장에 맞췄습니다.');
    }

    // ---- place
    const x=integer(layer.x,-edge,edge,where+' x'),y=integer(layer.y,-edge,edge,where+' y');
    if(typeof follow!=='string'){say(where+': follow는 레이어 id이거나 빈 문자열이어야 합니다.');return;}
    if(follow){
      const body=all.get(follow);
      if(follow===id)say(where+': 자기 자신을 따라갈 수 없습니다.');
      else if(!body)say(where+': 따라갈 레이어 '+said(quoted(follow),'이')+' 없습니다.');
      else if(body.follow===id)say(where+': '+said(quoted(follow),'과')+' 서로를 따라갑니다. 한쪽만 따라가야 합니다.');
      else if(body.follow)say(where+': '+said(quoted(follow),'은')+' 이미 다른 레이어를 따라갑니다. 본체를 바로 따라가야 합니다.');
    }else if(place==='path'&&when!=='flight')say(where+': 길을 따라 움직이는 자리(path)는 비행(flight) 레이어에서만 씁니다.');
    if(x===null||y===null||problems.length>before)return;
    const at=follow?{x:0,y:0}:place==='center'?{x:0,y:0}:place==='launch'?launch:hit;
    if(Math.abs(at.x+x)>edge||Math.abs(at.y+y)>edge){say(where+': 자리가 가로 '+(at.x+x)+', 세로 '+(at.y+y)+'이 됩니다. 화면 가운데에서 ±'+edge+' 안이어야 합니다.');return;}
    layers.push({id,role:role||material.name,material:material.id,motion:motion.id,when,gap,start,frames,place:follow?'body':place,follow:follow||null,x,y,fadeIn,fadeOut,settings});
  });
  return done({schema:PLAN_SCHEMA,title,summary,launch,hit,layers});
}
/** Reads and checks the text of an answer at once. What cannot be read is a problem like any other. */
export function checkAnswer(answer){
  try{return checkPlan(readPlan(answer));}catch(error){return {plan:null,problems:[error.message],notes:[]};}
}
/** The last picture of a plan, counted from the start. */
export const planEnd=plan=>Math.max(...plan.layers.map(l=>l.start+l.frames));
export const planSeconds=plan=>planEnd(plan)/FPS;
