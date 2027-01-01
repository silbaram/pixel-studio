import {frameSchedule,validateProject,createEventProjects,createFerrumBundle,FERRUM_TARGET,ferrumUsageSource} from '../../src/core/index.js';
import {clipOf} from '../../src/core/sheet-fit.js';
import {packageNotices, rendererNotice} from './game-notices.js';
import {FERRUM_GUIDE,AUTHORING_GUIDE,EVENTS_GUIDE,AI_WORKFLOW_GUIDE} from './export-docs.js';
import {consumerRuntimeFiles} from './export-runtime.js';
const passNames = {composite:'합성', color:'색상', light:'발광'};
const roleNames = {body:'본체', trail:'잔상', impact:'명중'};
const json=value=>JSON.stringify(value,null,2);
async function sourceHash(source){return [...new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(source)))].map(b=>b.toString(16).padStart(2,'0')).join('');}
/** Packaging is separate from downloading so the exact archive can be tested without a browser. */
export async function buildExportPackage(input,{kind='atlas',pass='composite',columns=6,padding=1,client,pngEncoder,includePreview=false,onProgress=()=>{}}={}){
  const project=structuredClone(input);validateProject(project);
  if(!['atlas','ferrum','event-kit'].includes(kind))throw new Error('Unsupported export kind');
  if(pngEncoder!==undefined ? typeof pngEncoder!=='function' || !client?.atlas : !client?.atlasPng)
    throw new Error('Export needs a render client and PNG encoder');
  const entries={...packageNotices(),'docs/AUTHORING.md':AUTHORING_GUIDE,'docs/AI-WORKFLOW.md':AI_WORKFLOW_GUIDE};
  const reports=[];
  let preview;
  async function renderRole(effect,{prefix='',role=null,passes=['composite']}={}){
    const hash=await sourceHash(effect.source);
    const renderColumns=columns===null ? undefined : Math.min(columns,frameSchedule(effect).length);
    entries[`${prefix}${effect.id}.vfx.json`]=json(effect);let bundle;
    for(const layerPass of passes){
      onProgress(`${roleNames[role]??effect.name} · ${passNames[layerPass]} 렌더링 중…`);
      const showSheet=kind==='atlas' || (layerPass==='composite' && (!role || role==='impact'));
      const options={pass:layerPass,columns:renderColumns,padding};
      const atlas=pngEncoder ? await client.atlas(effect,options) : await client.atlasPng(effect,options,includePreview && showSheet);
      atlas.metadata.meta.vfx.sourceSha256=hash;
      atlas.metadata.meta.vfx.renderer.notice=(role?'../':'')+rendererNotice;
      const png=pngEncoder ? await pngEncoder(atlas) : atlas.png;
      if(png==null)throw new Error('Atlas export did not produce a PNG');
      entries[`${prefix}${atlas.metadata.meta.image}`]=png;
      if(includePreview && showSheet) preview={png,width:atlas.width,rgba:atlas.rgba,metadata:atlas.metadata};
      entries[`${prefix}${effect.id}.${layerPass}.json`]=json(atlas.metadata);reports.push({role,pass:layerPass,width:atlas.width,height:atlas.height,...atlas.stats});
      if(layerPass==='composite'&&kind!=='atlas'){bundle=createFerrumBundle(clipOf(atlas),{...(role?{role,textureId:`${role}-${effect.id}.composite`}:{}),...(role==='trail'?{nominalLength:84}:{})});bundle.texture.image=prefix+bundle.texture.image;bundle.qa=atlas.stats;}
    }
    return bundle;
  }
  if(kind==='atlas')await renderRole(project,{passes:[pass]});
  else {
    Object.assign(entries,consumerRuntimeFiles());entries['docs/FERRUM.md']=FERRUM_GUIDE;entries['docs/EVENTS.md']=EVENTS_GUIDE;entries['ferrum-integration.js']=ferrumUsageSource();
    if(kind==='ferrum'){
      const bundle=await renderRole(project,{passes:['composite','color','light']});entries[`${project.id}.ferrum.json`]=json(bundle);entries[`${project.id}.scene.json`]=json(bundle.previewScene);entries['README.txt']=`Pixel VFX Studio / Single-effect Ferrum2D export\n\n${bundle.notes.join('\n')}\n\nThis single-effect package does not contain the body/trail/impact asset set required by installVfxPresentation. Export an Event kit for that workflow. The executable runtime and guide are included for reference and integration.\n\nNo engine connection or modification was performed.\n`;
    } else {
      const projects=createEventProjects(project),kit={schema:'vfx-studio/event-kit@1',target:FERRUM_TARGET,assets:{},notes:['Explicit supplied gameplay events only. Preview events are not accepted by the consumer adapter.','The caller owns collision, damage, engine setup and texture loading.','Body, detached trails and impacts are separate presentation entities.','Exact additive light needs an isolated renderer pass; composite is alpha-compatible.']};
      for(const [role,effect] of Object.entries(projects))kit.assets[role]=await renderRole(effect,{role,prefix:role+'/',passes:['composite','color','light']});
      entries['event-kit.ferrum.json']=json(kit);entries['README.txt']=`Pixel VFX Studio / Ferrum2D Event kit\n\nBody: built-in looping Azure Flight Body.\nTrail: built-in detached Azure trail.\nImpact: the current edited project, exported as a one-shot.\n\n${kit.notes.join('\n')}\n\nStart with docs/FERRUM.md and ferrum-integration.js. All three executable vfx-runtime modules and nine PNGs are included. Atlas paths in event-kit.ferrum.json are relative to this ZIP root. Keep role subdirectories when extracting.\n\nThe adapter was checked against the named source contract. This export is not proof of execution inside your game's Wasm/GPU runtime.\n`;
    }
  }
  entries['export-report.json']=json({schema:'vfx-studio/export-report@1',project:project.name,kind,reports});
  return {...(includePreview && {preview}),entries,filename:`${project.id}.${kind==='atlas'?'atlas':kind==='ferrum'?'ferrum2d':'event-kit'}.zip`,summary:{kind,pngCount:reports.length,clippedFrames:reports.reduce((n,r)=>n+r.clippedFrames,0),frameCount:reports[0]?.frameCount,reports}};
}
