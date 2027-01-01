import {aliases} from '../i18n/labels.js';
// What the library of the Studio offers. Two lists with a purpose of their own: a finished effect is used as it is, a material is
// one drawing to build with. Nothing is in both, and one effect or material is one card however many versions it has.
import {catalog} from '../../src/core/guided-authoring.js';
import {materialSources} from '../../src/effects/material-parts/index.js';
import {categories} from '../../src/effects/material-parts/catalog.js';
import {materialOnly} from '../../src/effects/material-parts/defaults.js';
import {editionsFor} from '../../src/effects/material-parts/editions.js';
import {LABELS,assemblyFor} from '../../src/effects/assembly/model.js';
import {SHARED_FAMILIES,kitEffects} from '../../src/effects/kit-materials.js';
import {floorRings} from '../../src/effects/ground-ring-presets.js';
import {effectMetadata,effectSearchText,primaryKinds} from '../components/component-taxonomy.js';
import {spelled} from './search-words.js';

export const plain=text=>text.normalize('NFC').toLowerCase();
export const words=search=>plain(search??'').trim().split(/\s+/);
/** Whether terms have every word of a search. `bySpelling` is for one whose last syllable is still being typed. */
export function has(search,bySpelling){
  const tokens=words(search);
  if(!bySpelling)return terms=>tokens.every(t=>terms.includes(t));
  const keys=tokens.map(spelled);
  return terms=>{const text=spelled(terms);return keys.every(t=>text.includes(t));};
}

// ---- finished effects: one card for each of the 244 originals
const byPath=new Map(catalog.effects.filter(e=>e.upstream).map(e=>[e.upstream.path,e]));
// Ten originals are only there as materials. Together, on their own clock, those are the whole effect.
const wholeKinds={
  'explosions/big-explosion':['impact','body','particle','light'],'explosions/firework-rocket':['projectile','trail','particle','light'],
  'explosions/nuke':['impact','body','particle','light'],'ice/freeze':['magic','body','particle'],'lightning/charge-up':['cast','particle','light'],
  'lightning/thunderclap':['impact','particle','light'],'scifi/warp-in':['spawn','body','light'],'spawn/dissolve-burn':['spawn','body','particle'],
  'spawn/shatter-death':['spawn','body','particle'],'status/petrified':['magic','body','particle']
};
export const wholeEffectId=source=>'whole-'+source.replace('/','-');
const finished=source=>{
  const [family]=source.id.split('/'),effect=byPath.get('src/fx/'+source.id+'.js'),whole=!effect;
  if(whole!==materialOnly.includes(source.id))throw Error('Finished effect without a drawing: '+source.id);
  const assembly=effect&&assemblyFor(effect.id)?.stage||null,versions=effect?editionsFor(effect.id).length:0;
  const id=effect?.id??wholeEffectId(source.id),english=source.meta.name,title=LABELS[assembly]??source.title;
  const known=effect&&effectMetadata(effect),[kind,...components]=whole?wholeKinds[source.id]:[known.primaryKind,...known.components];
  return Object.freeze({
    id,source:source.id,title,english,family,familyName:categories[family],versions,assembly,kind,kindName:primaryKinds[kind],
    whole:whole?source.id:null,parts:source.parts.length,components,
    // the name on the card first, then the other names it goes by
    terms:plain([aliases(title,categories[family],primaryKinds[kind]),title,id,source.id,source.title,english,categories[family],source.note??'',...(source.meta.tags??[]),
      effect?effectSearchText(effect):primaryKinds[kind],assembly?'재료 모듈 조립':'',versions>1?'그림 버전':''].join(' '))
  });
};
const order=Object.keys(categories);
export const finishedEffects=materialSources.map(finished).sort((a,b)=>order.indexOf(a.family)-order.indexOf(b.family));
const finishedById=new Map(finishedEffects.map(e=>[e.id,e]));
export const finishedEffect=id=>finishedById.get(id);
export const FINISHED_FILTERS={versions:'그림 버전 고르기',assembly:'재료·모듈로 나눠 편집',whole:'재료 여러 장으로 추가'};
const passes={versions:e=>e.versions>1,assembly:e=>!!e.assembly,whole:e=>!!e.whole};
export function searchFinished({search='',family='',filter=''}={}){
  const tokens=words(search);
  return finishedEffects.filter(e=>(!family||e.family===family)&&(!filter||passes[filter](e))&&tokens.every(t=>e.terms.includes(t)));
}

// ---- the materials that are drawn from settings. The parts taken out of the originals are listed by searchMaterialGroups.
const families=new Map(SHARED_FAMILIES.flatMap(f=>f.materials.map(id=>[id,f])));
// Those that came when the cards had an order of their own already: materials that are new, and two that were there and are common ones now. A word that came with them
// finds them as well, but what it stood for stays in its place, on its card and in the list: see searchCards.
const added=new Set(['blow.spark','dust.roll','fume.cloud','fume.band','burn.fork','burn.layer','burn.puff','burn.log','burn.ember','rock.hewn','rock.pebble','blow.warmth','firework.comet','billow.hewn','burn.cloud','tar.drop']),joined=new Set(['light.gash','floor.scorch']);
// Those that got forms or movements later: they are found by the names of these, but these are none of the words that an older card goes by. `true` are all of its forms, for one that had a single one before.
const reshaped=new Map([['glint.mote',true],['glint.broad',true],['water.drop',['꼬리 달린 구슬']],['spark.streak',['얇아지는 선','곧은 불티','바닥에서 되튐']],['earth.crumb',['모래 알갱이','흩어져 바닥에 남음']],['floor.scorch',['알알이 식음']],['burn.puff',['둥근 덩이','테가 짙은 덩이','뜯긴 덩이','날아가는 조각에서 흘림']],['burn.ember',['불붙은 조각']]]),remoted=new Set(['spark.streak','earth.crumb','floor.scorch','burn.puff']);
// the finished effects that have something in them, for who only knows those by name
const names=list=>list.flatMap(source=>[source,finishedEffects.find(e=>e.source===source).title]);
const separate=kitEffects.map(effect=>{
  const {id,group,groupLabel,shared,from,also,motions}=effect.kit,family=families.get(id),forms=effect.options.find(o=>o.key==='form');
  const terms=(list,common=true,shapes=true)=>{
    const labels=[effect.label,effect.description,groupLabel,common&&family?.label||'',common&&shared?'공용 재료':'','분리 재료',
      ...motions.map(m=>m.name).filter(name=>shapes||reshaped.get(id)===true||!reshaped.get(id).includes(name)),
      ...Object.values(forms?.labels??{}).filter(name=>shapes||reshaped.get(id)!==true&&!reshaped.get(id).includes(name)),...names(list)];
    return plain([effect.id,id,...labels,aliases(...labels)].filter(Boolean).join(' '));
  };
  return Object.freeze({id:effect.id,kind:'kit',title:effect.label,note:effect.description,shared,group,
    groupName:groupLabel,family:family?.id??null,familyName:family?.label??null,motions:motions.length,
    // `also` are the names of the effects it was only later found in, and `known` the words it goes by without those. A new one stands for its own name alone; its ID finds it when it is typed in full.
    // `before` are all of its words but the names of the forms and movements it got later. Those that had such forms before there were such movements are found as they were.
    // `back` are those of the names that a new one was only later put back into: there it stands behind what is on its card for them.
    terms:terms(from),...remoted.has(id)?{before:terms(from,true,false)}:{},...added.has(id)?{also:names(from).map(plain),known:plain(effect.label),added:true,...also.length?{back:names(also).map(plain)}:{}}:
      also.length?{also:names(also).map(plain),known:terms(from.filter(source=>!also.includes(source)),!joined.has(id),!reshaped.has(id))}:{}});
});
const familyOrder=SHARED_FAMILIES.flatMap(f=>f.materials);
// The names of colours, sides and ways that are set on a material, those of more than one word. Nobody looks for a material by the word 「푸른」 of one of them,
// so they are none of its terms: only the whole name finds it, with or without its spaces. See searchCards.
const settings=new Map(kitEffects.map(effect=>[effect.id,effect.options.filter(o=>['tint','side','path'].includes(o.key)).flatMap(o=>Object.values(o.labels)).map(plain).filter(name=>/\s/.test(name)).flatMap(name=>[name,name.replace(/\s+/g,'')])]));
/** What the search has to say for itself: a text in small letters with single spaces. */
export const phrase=search=>words(search).join(' ');
/** Whether a material has a setting that goes by the whole name that was typed. */
export const hasSetting=(id,search)=>settings.get(id)?.includes(phrase(search))??false;
/** The common set first, in the order of its families, then the materials that belong to one kind of picture. */
export const kitItems=[...separate].sort((a,b)=>rank(a)-rank(b));
function rank(item){const at=familyOrder.indexOf(item.id.replace(/^kit-([a-z]+)-/,'$1.'));return at<0?familyOrder.length:at;}

const basicNames={'part-body':'구체'},pieces={fireball:['불꽃 본체','불 fire body'],flash:['섬광','빛 flash'],embers:['불티','불씨 잔불 embers'],smoke:['연기 입자','연기 smoke puff']};
export const basicItems=[
  ...catalog.materials.map(m=>({id:m.id,role:m.material,title:basicNames[m.id]??m.label,note:'모양과 색을 고르는 기본 재료',terms:[m.id,m.label,...m.options[0].values]})),
  ...Object.entries(pieces).map(([id,[title,tags]])=>({id,role:null,title,note:'Studio 기본 조각',terms:[id,tags]}))
].map(({terms,...item})=>Object.freeze({...item,kind:'basic',terms:plain([item.title,item.note,'기본 재료',...terms].join(' '))}));
/** Sets of values of a basic material that stand on its card as a shape of their own: the ring of a blow. It came when the card had its shapes already, and is found by the effects that have it in them. */
export const presetItems=floorRings.map(d=>Object.freeze({...basicItems.find(item=>item.id==='part-ring'),title:d.name,note:d.note,preset:d.id,from:d.from,
  terms:plain([d.name,'part-ring',d.id,d.note,'충격 고리','기본 재료',...names(d.from)].join(' ')),also:names(d.from).map(plain),known:plain(d.name),added:true}));

const own=new Map([...kitItems,...basicItems].map(item=>[item.id,item]));
export const ownMaterial=id=>own.get(id);
export const matches=(items,search,bySpelling)=>{const fits=has(search,bySpelling);return items.filter(item=>fits(item.terms));};
