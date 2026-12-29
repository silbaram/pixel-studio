import {stageSource,stageSources,stageFormat} from './stage-sources.js';
import {visualMoment} from './event-renderer.js';
import {lossOf,recipeRow} from './frame-source.js';
import {countParticleRoom,particleCutter} from '../effects/particle-room.js';

// A picture of a work can miss something in two ways that its own pixels do not tell from merely touching the border: a layer was cut
// at the border of the picture it is painted into, or it stands past the border of the stage. Both are found here by drawing again.

/** Does the picture of a source miss something at a moment? Particles are drawn for it, and rows of frames remember it. Others cannot tell. */
export function sourceCutter(document){
  const {kind}=stageFormat(document);
  if(kind==='particle')return particleCutter(document);
  if(kind!=='frames')return null;
  const {fps,frames}=document,known=new Set(lossOf(document)?.frames);
  return time=>known.has(Math.min(frames.length-1,Math.floor(time*fps+1e-8)));
}
/** A row of frames keeps what was lost when it was joined. It is only read: nothing is told of a row without a record, which may have lost
 *  something all the same. `old` is one whose record keeps earlier versions from opening it. */
export function joinedRoom(document){
  const {width,height,frames,cut}=document,loss=lossOf(document);
  return {width,height,frames:frames.length,cut:loss?.frames.length??0,from:loss?.from??(loss?null:[]),...(cut&&{old:true})};
}
/** The sources that are switched on in a work and can tell what they lose, for a page or a file to speak of. */
export const roomSources=doc=>stageSources(doc).filter(({id,document})=>['particle','frames'].includes(stageFormat(document).kind)&&doc.cues.some(cue=>cue.enabled&&cue.effect===id)).map(({document})=>document);
/** The same of a recipe, which has no work beside it: particles carry their values, and rows of frames their record. */
export const recipeSources=({assets,bindings})=>assets.filter(({id})=>bindings.some(binding=>binding.assetId===id)).flatMap(({project})=>{
  const document=project.particleLab??recipeRow(project);
  return document?[[document,project.name]]:[];
});
/** What a source loses, without what to do about it. */
export const sourceRoom=document=>stageFormat(document).kind==='frames'?joinedRoom(document):countParticleRoom(document);
/** How many pictures of a sheet of one source miss something. */
export const countCut=(schedule,cutAt)=>schedule.filter(({time})=>cutAt(time)).length;

/** For a state of a preview, the documents of the layers that are cut in it. */
export function stageCutter(doc,recipe){
  const cutters=new Map(),layers=new Map();
  for(const {id,assetId} of recipe.bindings){
    const document=stageSource(doc,doc.cues.find(cue=>cue.id===id)?.effect)?.document;
    if(!document)continue;
    if(!cutters.has(document))cutters.set(document,sourceCutter(document));
    const cut=cutters.get(document);
    if(cut)layers.set(id,{document,cut,duration:recipe.assets.find(asset=>asset.id===assetId).project.duration});
  }
  return state=>{
    const lost=new Set();
    if(layers.size)for(const [role,items] of [['trail',state?.trails],['body',state?.bodies],['impact',state?.impacts]])for(const item of items??[]){
      const layer=layers.get(item.bindingId);
      if(layer&&!lost.has(layer.document)&&layer.cut(visualMoment(role,item,layer.duration).time))lost.add(layer.document);
    }
    return [...lost];
  };
}

// The same moment on a stage of 1024 around the same centre. What stands past the border there is missing from a picture that touches it.
const WIDE=1024;
export function wideStage({recipe,scenario}){
  const {width,height}=recipe.preview,x=(WIDE-width)>>1,y=(WIDE-height)>>1;
  const events=scenario.events.map(({at,event})=>({at,event:{...event,
    ...(Number.isFinite(event.x)&&{x:event.x+x}),...(Number.isFinite(event.y)&&{y:event.y+y})}}));
  const wide={...recipe,preview:{width:WIDE,height:WIDE},scenarios:[{...scenario,events}]},options={...wide.preview,background:null,pass:'composite'};
  /** `render` takes a recipe, as that of a client does. */
  return async(render,time)=>{
    const {stats:{bounds}}=await render(wide,scenario.id,time,options);
    return !!bounds&&(bounds.x<x||bounds.y<y||bounds.x+bounds.width>x+width||bounds.y+bounds.height>y+height);
  };
}
