// The first of the magic for the comparison page, the measurements and the tests: what winds into a
// charged hand, what turns round the orb, the head of a bolt and the two waves that are let go. All
// five are looked at under the same conditions, the original beside the new drawing and beside the
// picture without that layer. The strands and the orbits are confirmed, and the pulse is as a complete
// effect. The others are not. No other layer of these effects has a version, so each is alone.
import {compileProject,renderProject} from '../../src/core/runtime.js';
import {magicCalls} from '../../src/effects/material-parts/magic-forms.js';
import {counts as counted} from '../ice-second/drawings.js';
import {seen} from '../ice-batch-1/drawings.js';
import {picture,smokeDrawings} from '../impact-smoke/drawings.js';
export {area,backs,edges,mass,picture,packed,reach} from '../impact-smoke/drawings.js';
export {lump,white} from '../ice-second/drawings.js';
export {seen};

export const forms=['original','candidate','hidden'];
export const called={original:'원본',candidate:'검토판',hidden:'이 재료를 숨긴 그림'};
// The first seed is the default of the effect. `spans` are the frames on which the original has
// something, over all seeds, and `parts` what the measurements tell apart. `tab` is the button.
const effect=(source,name,length,seeds,layer,edition,noun,title,[first,last],parts,more)=>({source,name,length,seeds,layer,edition,noun,title,spans:[[first,last]],parts,...more,hit:0,last,alone:noun+'만 · 단독 재료',
  kinds:{smoke:'extracted-'+source.split('/')[1]+'-'+layer,whole:'pixelfx-'+(more.packed??source.replace('/','-'))}});
export const effects={
  strands:effect('arcane/spell-charge','주문 충전',48,[5,17,53,1,11,3],'ring-at','gathered-strands','모이는 고리','감겨 모이는 마력 줄기',[0,47],{'모이는 동안':[0,47]},{confirmed:true,tab:'모임 · 주문 충전',first:8,shown:[0,3,5,8,11,14,17,20,26,35]}),
  orbits:effect('arcane/arcane-orb','마력 구체',72,[6,17,5,53,1,11],'ring','orbit-trails','궤도','꼬리를 끄는 궤도',[0,71],{'도는 동안':[0,71]},{confirmed:true,packed:'arcane-orb',tab:'순환 · 마력 구체',first:20,shown:[0,5,10,20,30,40,50,60]}),
  bolt:effect('arcane/arcane-missiles','연속 마법탄',53,[3,17,5,53,1,11],'head','pointed-bolt','마법탄 머리','앞이 뾰족한 마법탄',[2,36],{'흩어져 나갈 때':[2,14],'돌아 모일 때':[15,36]},{tab:'방출 · 연속 마법탄',first:18,shown:[3,6,9,12,15,18,21,24,27,31]}),
  pulse:effect('arcane/mana-burst','마력 폭발',54,[9,17,5,53,1,11],'ring','torn-pulse','파동 고리','찢기며 번지는 파동',[3,45],{'모이는 동안':[3,6],'터져 번질 때':[7,24],'룬이 터질 때':[25,45]},{confirmed:'whole',tab:'방출 · 마력 폭발',first:12,shown:[4,7,9,12,16,20,24,28,33,38]}),
  surge:effect('arcane/magic-circle-cast','마법진 발동',117,[6,17,5,53,1,11],'pixels','floor-surge','바닥 파문','바닥을 훑는 빛 물결',[46,60],{'퍼질 때':[46,53],'가라앉을 때':[54,60]},{tab:'방출 · 마법진 발동',first:50,shown:[46,47,48,50,52,54,56,58,60]})
};
const own=smokeDrawings(effects,()=>0);
export const {layerId,cue:magicCue}=own;
// In the editor the original of three of these layers starts with a correction that fills gaps of one
// cell. The complete effects have none, and the whole here is the complete effect, so the layers have
// none either: what a page shows, counts and puts into its file is the same.
export const magicBundle=(name,seed,form='original')=>{
  const all=own.bundle(name,seed,form==='candidate'?form:'original');
  return {...all,layers:all.layers.map(({quality,...layer})=>layer).filter(l=>form!=='hidden'||l.id!==layerId(name))};
};
export function magicDrawing(name,kind,seed,form='original'){
  if(form!=='hidden')return own.drawing(name,kind,seed,form);
  const base=own.drawing(name,kind,seed,'original');
  if(kind==='smoke')return {...base,read:n=>{const {w,h}=base.read(n);return {w,h,color:new Uint32Array(w*h),light:new Uint32Array(w*h)};}};
  // The complete effect itself, with the calls of this layer passed over: its color and its light are
  // missing and everything else is drawn as before, in the same order and with the same dither. Its
  // layers would not do. A bundle of them lays its dither from the point where the effect stands, and
  // for the missiles that is two cells off. No file holds this picture, so the page offers none.
  const project={...base.project,source:magicCalls[layerId(name)][2].reduce((text,[from,to])=>text.replace(from,()=>to.replaceAll('OFFER(','(()=>true)(')),base.project.source)},compiled=compileProject(project);
  return {...base,project,read:n=>renderProject(project,n/30,{compiled,planesOnly:true}).frame};
}
// The name under which the checks of all these pages look for it.
export {magicDrawing as impactDrawing};

// The whole effect and the same without the layer: the two pictures the page shows, cell by cell at
// the same place. A run of the layers would be another picture, and its numbers those of that one.
export function around(name,seed,form){
  const full=magicDrawing(name,'whole',seed,form),left=magicDrawing(name,'whole',seed,'hidden');
  return n=>{const {w,h,color,light}=full.read(n);return {whole:{w,h,color:color.slice(),light:light.slice()},rest:left.read(n)};};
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
