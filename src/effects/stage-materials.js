import {SCHEMA,LIMITS} from '../core/runtime.js';
import {ringPreset} from './ground-ring-presets.js';
import {beam} from './beam.js';
import {materialById,materialDefaults,styleRule} from './material-options.js';
import {smoke} from './pixel-smoke.js';
import {mixedSmoke} from './mixed-smoke.js';
import {mixedSmokeDraft} from './mixed-smoke-draft.js';
import {createGroundSmoke} from './ground-smoke.js';
import {REDRAWN} from './basic-materials/edition.js';
import {body,trail,glow} from './pixel-travel.js';
import {shards,wave,ring} from './pixel-impact.js';
import {pixelToolsSource,groundSmoke} from './pixel-style.js';
export {materials,materialById,personalMaterials,supportsPreset,usesPattern,materialDefaults,
  styleOptions,styleRule,baseStyles,restyle} from './material-options.js';

const renderers={body,trail,glow,wave,shards,smoke,ring,beam};
const styles=new Map([[glow,pixelToolsSource('glow')],[beam,pixelToolsSource('beam')]]);
// A style with its own drawing. The other styles keep their renderer, and
// their exported source stays the same byte for byte.
const drawings={ground:groundSource};
// Redrawn versions, by the name a layer saves in `edition`.
const versions={'mixed-sizes':mixedSmoke,'mixed-sizes-2':mixedSmokeDraft};
function groundSource(){
  const {ink,evidence,material,reference,canvas,...values}=groundSmoke;
  return '('+createGroundSmoke.toString()+')({ink:'+JSON.stringify(ink)+'.map(c=>fx.hex(c)&0xffffff),'+
    JSON.stringify(values).slice(1)+')';
}

// Only bundled draw functions are embedded. The export can replay from any timestamp.
export function materialSource(paint){
  // Historical comparison functions and continuous materials keep their clock.
  const style=styles.get(paint);
  const own=paint===groundSource;
  return (style??'')+'const paint='+(own?paint():paint.toString())+';'+`
    return {layers:[{id:'material',draw(p,time,ctx){
      ${style?'const [t,q]=pixel.sample(time,ctx.duration);':'const t=time,q=ctx.progress;'}
      const o=ctx.params.material,c=fx.hex(o.color);
      // Preserve the original white swatch including its packed pixel value.
      const accent=o.accentColor&&o.accentColor.toLowerCase()!=='#ffffff'?fx.hex(o.accentColor):0xffffff;
      if(o.accentColor&&o.ending!=='기본'){
        const age=q/((o.lifetime??100)/100);
        if(age>=1)return;
        // Apply ending controls relative to the smoke lifetime, including short bursts.
        const release=o.lifetime===undefined ? .35 : .55;
        if(age>1-release){
          const left=(1-age)/release;
          p=Object.create(p);
          if(o.ending==='중심으로 수축'){
            const scale=left*(2-left);
            p.scale*=scale;
            p.cs*=scale;
            p.sn*=scale;
          }else p.fade*=left;
        }
      }
      paint(p,{o,c,accent,${style?'pixel,':'light:fx.mix(c,accent,.64),dark:fx.scale(c,.5),'}
        a:o.opacity,r:o.radius,t,q,v:ctx.params.variant,${own?'seed:o.patternSeed??ctx.seed,':''}
        rand:(i,j)=>fx.rand(o.patternSeed??ctx.seed,i,j)});
    }}]};
  `;
}

/** The redrawn material: the Studio draws it, and the project says only which one it is. */
export const redrawnSource=role=>"return {layers:[{id:'material',draw(p,time,ctx){fx.drawBasicMaterial(p,time,ctx,'"+role+"');}}]};";

export function materialProject(cue,seed){
  const spec=materialById(cue.effect);
  const variant=spec.options[0].values.indexOf(cue.options.style);
  const rule=styleRule(spec,cue.options.style);
  const preset=ringPreset(cue.options.profile);
  // The approved ground smoke and the rings that came from an effect are drawn as they always were.
  const source=cue.options.edition===REDRAWN&&!rule?.drawing&&!preset?redrawnSource(spec.material):
    materialSource(versions[cue.options.edition]??drawings[rule?.drawing]??renderers[spec.material]);
  return {schema:SCHEMA,id:'part-'+cue.id,name:spec.label+' · '+(preset?preset.name+' · ':'')+cue.options.style,
    // Ground rings allow a 138 px radius plus 20 px of additive light.
    width:rule?.canvas.width??(spec.material==='ring'?320:256),height:rule?.canvas.height??192,fps:Math.min(30,Math.floor((rule?.canvas.frames??LIMITS.frames)/cue.duration)),seed,duration:cue.duration,loop:false,layers:{},source,
    params:{intensity:1,scale:1,angle:0,material:materialDefaults(spec,{...cue.options}),variant}};
}
