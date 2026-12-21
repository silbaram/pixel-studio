// Research-only alternatives. Never change the default renderer or exported sheets.
import {flameTrail} from '../../style-lab/shapes.js';
import {ice,prism} from '../../style-scenes/ice.js';
import {smoke} from '../../style-scenes/fire.js';
import {smooth} from '../../style-scenes/brush.js';
import {discharge} from './electric.js';
import {cycle} from './forms.js';
import {render,renderDrawing} from './render.js';

// Keep the ice attached to the contact point as it subsides. The early
// contraction follows the original loss of area, before a slower taper.
function attached(g,fan,f){
  const scale=(1-.41*smooth((f+.8)/4.8))*(1-.18*smooth((f-5)/10))*(1-.84*smooth((f-14)/8));
  for(const [x,len,angle] of fan){
    const h=len*scale;
    prism(g,x*.72*scale,3,h,h*.17,angle);
  }
}

const alternatives={
  fire:(g,p)=>flameTrail(g,p.phase,true,g.rand,true),
  ice:(g,p)=>ice(g,{impact:true,age:p.age},{fracture:attached}),
  electric:(g,p)=>discharge(g,p,true),
  smoke:(g,p)=>smoke(g,{body:true,age:p.age},{ascent:0})
};

export function studyShape(material){
  if(!Object.hasOwn(alternatives,material))throw RangeError('Unknown study material');
  return material==='fire'?'trail':'burst';
}

// Select one change per scene, even if the other two forms are also study subjects.
export function changedFrame(part,material,variant='primary'){
  const shape=studyShape(material);
  if(variant!=='primary'&&!(material==='fire'&&variant==='inner'))throw RangeError('Unknown comparison variant');
  if(part.material!==material||part.shape!==shape)return render(part);
  // B runs only the local drawing clock backwards. Keep the current path
  // and attachment, including turns. C below reverses only the inner tones.
  if(material==='fire'&&variant==='primary'){
    return render({...part,age:(cycle-part.age%cycle)%cycle});
  }
  // The unbroken first frame includes the glints and overlapping shards of the base.
  if(material==='ice'&&part.age===0)return render(part);
  return renderDrawing(part,alternatives[material]);
}
