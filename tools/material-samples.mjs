import {catalog,createGuidedCue} from '../src/core/guided-authoring.js';
import {materialPresets,applyMaterialPreset} from '../src/effects/material-presets.js';
import {ringPresets,applyRingPreset} from '../src/effects/ground-ring-presets.js';
import {baseStyles,restyle,styleOptions,styleRule} from '../src/effects/material-options.js';

// The bounds and style audits must exercise the same combinations, including
// both halves of each ring. Ring presets keep the selected half. The 63 approved
// samples cover the shapes before 1.10.0. `added` includes the later ones too.
export function* materialSamples({limits=false,added=false}={}){
  for(const spec of catalog.materials)for(const style of added?spec.options[0].values:baseStyles(spec)){
    const {id}=spec,options=styleOptions(spec,style);
    const cue=createGuidedCue(id);
    cue.options=restyle(spec,cue.options,style);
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

// A later shape: its default and both ends of the range the editor recommends
// when several values are changed at once.
export function* addedSamples(){
  for(const spec of catalog.materials)for(const style of spec.options[0].values){
    const rule=styleRule(spec,style);
    if(!rule?.added)continue;
    const cue=createGuidedCue(spec.id),key=spec.id+'/'+style;
    cue.options=restyle(spec,cue.options,style);
    yield {key,cue,kind:'기본'};
    for(const [end,kind] of ['권장 아래 끝','권장 위 끝'].entries()){
      const variant=structuredClone(cue);
      for(const [option,range] of Object.entries(rule.recommended))variant.options[option]=range[end];
      for(const [option,least] of Object.entries(rule.together))
        variant.options[option]=Math.max(least,variant.options[option]);
      yield {key:key+'/'+kind,cue:variant,kind};
    }
  }
}
