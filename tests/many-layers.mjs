// Works of many layers for many-layers.test.mjs. The fixture next to it was made
// by running this file on the code from before layers shared their simulation.
import {createHash} from 'node:crypto';
import {createGuidedCue,compileGuidedDocument} from '../src/core/guided-authoring.js';
import {prepareRecipePreview} from '../src/core/skill-recipe.js';
import {materialCatalog} from '../src/effects/material-parts/catalog.js';
import {partEffectId} from '../src/effects/material-parts/stage.js';
import {createLayerDocument} from '../studio/easy/layer-model.js';

export const backs=['#101722','#d8dce3'];
// Every part of a source as a layer, all from one seed.
export function layersOf(source,seed=6){
  const doc=createLayerDocument();
  doc.cues=materialCatalog.filter(p=>p.source===source).map((part,i)=>{
    const cue=createGuidedCue(partEffectId(part),'layer-'+(i+1));
    Object.assign(cue,{phase:'impact',trigger:'contact',attachment:'snapshot',duration:part.frames/30});
    Object.assign(cue.options,{seed,timing:'original'});
    return cue;
  });
  return doc;
}
export const layer=(doc,key)=>doc.cues.find(cue=>cue.effect.endsWith('-'+key));
const haze=doc=>{layer(doc,'sim-smoke').options.edition='winding-haze';return doc;};
// Everything a person can set on a layer, on nine of them, and three more layers
// of a part that is already there. A work has sixteen at most.
function mixed(){
  const doc=haze(layersOf('lightning/thunderclap')),set=(i,options,cue)=>{Object.assign(doc.cues[i].options,options);Object.assign(doc.cues[i],cue);};
  set(0,{seed:17});
  set(1,{speed:.5});
  set(2,{speed:2,repeat:false});
  set(3,{color:'#80c0ff'});
  set(4,{opacity:.4});
  set(5,{timing:'active'});
  set(6,{},{delay:.1});
  set(7,{},{blend:'add'});
  set(8,{},{offsetX:4,offsetY:-3,placement:{...doc.cues[8].placement,rotation:17,scale:1.3}});
  for(const change of [o=>{delete o.edition;},o=>{o.seed=53;},()=>{}]){
    const cue=structuredClone(layer(doc,'sim-smoke'));
    cue.id='more-'+doc.cues.length;
    change(cue.options);
    doc.cues.push(cue);
  }
  doc.cues=doc.cues.filter((cue,i)=>i<9||cue.effect.endsWith('-sim-smoke')||i>10);
  return doc;
}
export const works={
  thunder:()=>layersOf('lightning/thunderclap'),
  haze:()=>haze(layersOf('lightning/thunderclap')),
  // The settings of new layers: each on its own part of the effect, repeated.
  active:()=>{const doc=haze(layersOf('lightning/thunderclap',17));for(const cue of doc.cues)cue.options.timing='active';return doc;},
  mixed,
  hammer:()=>layersOf('melee/hammer-smash',9),
  boulder:()=>layersOf('nature/boulder',11),
  // Shaders that call the operation of another part for each of their cells.
  orb:()=>layersOf('water/water-orb'),
  whirlpool:()=>layersOf('water/whirlpool'),
  // Reaches past the operations to the frame, so it is drawn layer by layer.
  hole:()=>layersOf('shadow/black-hole'),
  // Not made for sharing at all.
  spark:()=>layersOf('impacts/hit-spark')
};
export function player(doc){
  const {recipe,scenario}=compileGuidedDocument(doc),show=prepareRecipePreview(recipe);
  const draw=(n,options={})=>show(scenario.id,n/30+.004,{...recipe.preview,pass:'composite',background:backs[0],pickRegions:true,...options});
  return {draw,length:Math.floor(scenario.duration*30+1e-6)};
}
export function print({rgba,stats:{renderMs,...stats}}){
  return createHash('sha256').update(rgba).update(JSON.stringify(stats)).digest('hex').slice(0,20);
}
// Twenty frames of the whole, then a step back, on both backgrounds.
export const framesOf=length=>[...Array.from({length:20},(_,i)=>Math.floor(i*length/20)),Math.floor(length/3),Math.floor(length/3)+1,2];
export function prints(name){
  const {draw,length}=player(works[name]());
  return backs.map(background=>{
    const all=createHash('sha256');
    for(const n of framesOf(length))all.update(print(draw(n,{background})));
    return all.digest('hex').slice(0,20);
  });
}
