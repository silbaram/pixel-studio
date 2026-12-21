import {catalog,createGuidedCue} from '../src/core/guided-authoring.js';
import {materialPresets,applyMaterialPreset} from '../src/effects/material-presets.js';
import {ringPresets,applyRingPreset} from '../src/effects/ground-ring-presets.js';

// The bounds and style audits must exercise the same combinations, including
// both halves of each ring. Ring presets keep the selected half.
export function* materialSamples({limits=false}={}){
  for(const {id,options} of catalog.materials)for(const style of options[0].values){
    const cue=createGuidedCue(id);
    cue.options.style=style;
    const key=id+'/'+style;
    if(limits){
      for(const o of options)if(o.type==='number')cue.options[o.key]=o.max;
      yield {key,cue,kind:'최댓값'};
      continue;
    }
    yield {key,cue,kind:'기본'};
    for(const preset of materialPresets(id)){
      const variant=applyMaterialPreset(structuredClone(cue),preset);
      if(variant.options.style===style)yield {key:key+'/'+preset.name,cue:variant,kind:'프리셋'};
    }
    if(id==='part-ring')for(const preset of ringPresets){
      const variant=applyRingPreset(structuredClone(cue),preset.id);
      yield {key:key+'/'+preset.id,cue:variant,kind:'원본 고리'};
    }
  }
}
