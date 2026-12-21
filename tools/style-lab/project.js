import {SCHEMA} from '../../src/core/runtime.js';
import {pixelToolsSource} from '../../src/effects/pixel-style.js';
import {makeSurface,detailedInk,flatInk} from './paint.js';
import {flameBody,crystalBody,flameTrail,crystalTrail} from './shapes.js';

export const materials=['body','trail'];
export const elements=['fire','ice'];
export const variants=['detail','palette','paint','retro'];
export const fps=30,frames=36;
export const viewport={width:128,height:64};
const shapes={
  body:{fire:flameBody,ice:crystalBody},
  trail:{fire:flameTrail,ice:crystalTrail}
};
const regions={
  body:{left:-34,top:-32,width:68,height:64},
  trail:{left:-92,top:-28,width:104,height:56}
};
// The material addresses roles, never swatches. Retro collapses the inner
// roles into three colours and reserves a fourth exclusively for the outline.
const swatches={
  fire:{
    detail:['#401732','#851932','#c92d22','#f75013','#ff9216','#ffcc25','#fff584','#fffff1'],
    retro:['#450f33','#e63023','#ff9c18','#fff6a4']
  },
  ice:{
    detail:['#191948','#222368','#263f9a','#156bd1','#33b9f3','#58eaff','#b1ffff','#ffffff'],
    retro:['#101743','#1e4fc5','#2ed8ff','#f8ffef']
  }
};

export function studyProfile(material,element,variant){
  if(!materials.includes(material)||!elements.includes(element)||!variants.includes(variant))
    throw Error('Unknown style study');
  const colours=swatches[element];
  const limited=variant!=='detail';
  const step=variant==='paint'||variant==='retro'?2:1;
  const palette=limited?[0,1,1,1,2,2,3,3].map(i=>colours.retro[i]):[...colours.detail];
  return {region:{...regions[material],step},palette,fine:variant!=='retro'};
}

// Only the selected geometry and shader are embedded. Inputs select reviewed
// functions; no document text or URL fragment is interpolated into the source.
export function studyProject(material,element,variant='detail',seed=5){
  const {region,palette,fine}=studyProfile(material,element,variant);
  if(!Number.isInteger(seed)||seed<0||seed>0xffffffff)throw Error('Invalid study seed');
  const bands=material==='body'&&region.step===1;
  const light=bands?pixelToolsSource('glow',{
    thresholds:[.67,.51,.29,.01],power:[.23,.135,.075,.043]
  }):'const pixel=null;';
  const shader=region.step===1?detailedInk:flatInk;
  const source=`
    ${light}
    const surface=(${makeSurface})(${JSON.stringify(region)});
    const shape=${shapes[material][element]};
    const shade=(${shader})(${JSON.stringify(palette)}.map(fx.hex),pixel);
    return {layers:[{id:'material',draw(p,time,ctx){
      surface.clear();
      shape(surface,ctx.progress*Math.PI*2,${fine},(i,j=0)=>fx.rand(ctx.seed,i,j));
      surface.paint(p,shade);
    }}]};
  `;
  return {schema:SCHEMA,id:['study',material,element,variant].join('-'),
    name:[material,element,variant].join(' · '),width:208,height:80,fps,
    duration:frames/fps,seed,loop:false,layers:{},params:{intensity:1},source};
}

// The attachment is fixed at (0,0) in the project. Only the review camera
// pans 36 px left for tails. Never re-centre on moving particles.
export function cropFor(material,project){
  return {x:(project.width-viewport.width)/2-(material==='trail'?36:0),
    y:(project.height-viewport.height)/2,...viewport};
}
