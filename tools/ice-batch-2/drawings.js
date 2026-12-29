// The second five of the ice for the comparison page, the measurements and the tests: the wake and
// the vapour of the ice lance, the large flakes of the snowflake burst, the edges of the pieces of
// the shattered block and the vapour around the frozen body. All five are looked at under the same
// conditions, the original beside the new drawing and beside the picture without that layer. The
// wake and both vapours are confirmed, the edges are not, and the flakes are `kept`: they have no
// new drawing. The three at the end put a new one beside a version of another layer of the same
// effect. `apart` are two confirmed ones of which no list offers the complete effect with both.
import {compileGuidedDocument} from '../../src/core/guided-authoring.js';
import {prepareRecipePreview} from '../../src/core/skill-recipe.js';
import {createBundlePlayer} from '../../src/effects/material-parts/bundle.js';
import {counts as counted} from '../ice-second/drawings.js';
import {seen} from '../ice-batch-1/drawings.js';
import {picture,smokeDrawings} from '../impact-smoke/drawings.js';
export {area,backs,edges,mass,picture,packed,reach} from '../impact-smoke/drawings.js';
export {lump,white} from '../ice-second/drawings.js';
export {seen};

export const forms=['original','candidate','hidden'];
export const called={original:'원본',candidate:'검토판',hidden:'이 재료를 숨긴 그림'};
// The first seed is the default of the effect. `spans` are where the layer has something, `loop` one
// that repeats, `air` one that is not on the floor, and `parts` what the measurements tell apart.
// `tab` is its button: the lance is there twice, with a layer each.
const lance={source:'ice/ice-lance',name:'얼음 창',length:24,loop:true,air:'축',shown:[0,3,6,9,12,15,18,21,23],seeds:[13,17,5,53,1,11],spans:[[0,23]],parts:{'한 바퀴':[0,23]}};
const shatter={source:'ice/ice-shatter',name:'얼음 파열',length:84,first:27,shown:[20,21,22,23,27,33,40,48,56,64],seeds:[6,17,5,53,1,11],spans:[[21,83]],parts:{'터진 직후':[21,30],'떨어지는 동안':[31,45],'바닥에서':[46,72]}};
const freeze={source:'ice/freeze',name:'빙결',length:120,first:84,shown:[4,12,20,34,60,76,78,81,84,88,94,102],seeds:[5,17,53,3,1,11],spans:[[3,118]],parts:{'몰려들 때':[3,17],'얼어 있는 동안':[18,75],'터진 뒤':[76,95],'가라앉은 뒤':[96,118]},layers:12};
const effect=(from,layer,edition,noun,title,first,more={})=>({...from,tab:more.name??from.name+' · '+noun,first:first??from.first,layer,edition,noun,title,hit:from.spans[0][0]-1,last:from.spans.at(-1)[1],alone:noun+'만 · 단독 재료',
  ...more,kinds:{smoke:'extracted-'+from.source.split('/')[1]+'-'+layer,...from===freeze?{}:{whole:'pixelfx-ice-'+from.source.split('/')[1]}}});
export const effects={
  wake:effect(lance,'wake','torn-wake','서리 잔상','갈래로 찢겨 흐르는 서리',6,{confirmed:true}),
  mist:effect(lance,'mist','curled-chill','냉기 입자','말려 떨어지는 냉기',12,{confirmed:true}),
  flake:effect({source:'ice/snowflake-burst',name:'눈꽃 파열',length:96,air:'축',shown:[5,8,14,20,28,36,44,49],seeds:[8,17,5,53,1,11],spans:[[5,49]],parts:{'퍼지는 동안':[5,20],'떠 있는 동안':[21,49]}},'sim-flake',undefined,'조각 입자','원본 유지',14,{kept:true}),
  shatter:effect(shatter,'line','slab-edges','조각의 테','두께가 보이는 얼음 단면'),
  freeze:effect(freeze,'sim-vapour','foot-chill','냉기','발치로 깔리는 냉기',undefined,{confirmed:true}),
  // Beside a version of the neighbour. `whole` and `base` say what is on both sides.
  lance:effect(lance,'mist','curled-chill','냉기 입자','말려 떨어지는 냉기',6,{name:'얼음 창 · 둘 함께',apart:true,together:'torn-wake',beside:[{layer:'wake',edition:'torn-wake'}],whole:{original:'torn-wake',candidate:'torn-wake-curled-chill',label:'확정된 잔상'}}),
  chips:effect(shatter,'line','slab-edges','조각의 테','두께가 보이는 얼음 단면',undefined,{name:'얼음 파열 · 확정된 부스러기와',together:'cube-chips',beside:[{layer:'bits-draw',edition:'cube-chips'}],whole:{original:'cube-chips',candidate:'cube-chips-slab-edges',label:'확정된 부스러기'}}),
  cuts:effect(freeze,'sim-vapour','foot-chill','냉기','발치로 깔리는 냉기',undefined,{name:'빙결 · 확정된 조각과',confirmed:true,together:'cut-edges',beside:[{layer:'line',edition:'cut-edges'}],base:'확정된 조각'})
};
const own=smokeDrawings(effects,()=>0);
export const {layerId,cue:iceCue,bundle:iceBundle}=own;
// A work file of a complete effect without the layer cannot be made from its text, so that one is
// all of its layers but this.
export function layersDocument(name,seed,form){
  const made=own.layersDocument(name,seed,form==='candidate'?form:'original');
  return form==='hidden'?{...made,cues:made.cues.filter(c=>c.effect!==effects[name].kinds.smoke)}:made;
}
const layered=(name,seed,form,without)=>{
  const all=iceBundle(name,seed,form);
  return createBundlePlayer(without?{...all,layers:all.layers.filter(l=>l.id!==layerId(name))}:all);
};
export function iceDrawing(name,kind,seed,form='original'){
  if(form!=='hidden')return own.drawing(name,kind,seed,form);
  const base=own.drawing(name,kind,seed,'original');
  if(kind==='smoke')return {...base,read:n=>{const {w,h}=base.read(n);return {w,h,color:new Uint32Array(w*h),light:new Uint32Array(w*h)};}};
  if(!effects[name].kinds.whole){
    const {recipe,scenario}=compileGuidedDocument(layersDocument(name,seed,form)),show=prepareRecipePreview(recipe);
    return {...base,read:n=>show(scenario.id,n/30,{...recipe.preview,planesOnly:true,includeFrame:true}).frame};
  }
  // The picture of the complete effect, and wherever its layers without this one are another cell
  // than all of them together, that cell.
  const full=layered(name,seed,'original'),left=layered(name,seed,'original',true);
  return {...base,read:n=>{
    const f=base.read(n),out={w:f.w,h:f.h,color:f.color.slice(),light:f.light.slice()},a=full.render(n),b=left.render(n);
    for(let v=0,i=0;v<b.h;v++)for(let u=0;u<b.w;u++,i++){
      const x=u+b.ox+base.x,y=v+b.oy+base.y;
      if(x<0||y<0||x>=f.w||y>=f.h)continue;
      for(const key of ['color','light'])if(a[key][i]!==b[key][i])out[key][y*f.w+x]=b[key][i];
    }
    return out;
  }};
}
// The name under which the checks of all these pages look for it.
export {iceDrawing as impactDrawing};

// The whole effect as its layers draw it, and the same without the one that is new.
export function around(name,seed,form){
  const full=layered(name,seed,form),left=layered(name,seed,form,true);
  return n=>({whole:full.render(n),rest:left.render(n)});
}
const plain=f=>({...f,light:new Uint32Array(f.light.length)});
// What the page and the measurements count: the layer on its own, and what of it can be told from
// the picture behind it in the whole effect, with the light and without.
export const counts=counted;
export const told=({whole,rest})=>({dark:seen(whole,'dark',rest),bright:seen(whole,'bright',rest),darkOff:seen(plain(whole),'dark',plain(rest)),brightOff:seen(plain(whole),'bright',plain(rest))});
// How many cells change from one frame to the next by so much that the eye can follow it.
export function moved(f,before,back='dark',by=48){
  const a=picture(plain(f),back),b=picture(plain(before),back);
  let n=0;
  for(let i=0;i<a.length;i+=4)n+=[0,1,2].some(k=>Math.abs(a[i+k]-b[i+k])>=by);
  return n;
}
