import {createFrame,compileProject,renderProject,frameToRGBA,inspectFrame} from './runtime.js';
import {defaultPlacement,placementMatrix,validatePlacement} from './placement.js';
import {cycleFraction,sampleMotion,shadeLayer} from './layer-playback.js';
/** Nearest-neighbor placement of separate color/light buffers. Used by event previews, not game physics. */
function blit(source,target,{cx:x,cy:y,c:cs,s:sn,scaleX,scaleY}){
  if(![x,y,cs,sn,scaleX,scaleY].every(Number.isFinite)||scaleX<=0||scaleY<=0)throw new Error('Event visual transform must be finite and positive');
  const halfW=source.w*scaleX/2,halfH=source.h*scaleY/2;
  const ex=Math.abs(cs)*halfW+Math.abs(sn)*halfH,ey=Math.abs(sn)*halfW+Math.abs(cs)*halfH;
  for(let ty=Math.max(0,Math.floor(y-ey));ty<Math.min(target.h,Math.ceil(y+ey));ty++)for(let tx=Math.max(0,Math.floor(x-ex));tx<Math.min(target.w,Math.ceil(x+ex));tx++){
    const dx=tx+.5-x,dy=ty+.5-y,sx=Math.floor((dx*cs+dy*sn)/scaleX+source.w/2),sy=Math.floor((-dx*sn+dy*cs)/scaleY+source.h/2);
    if(sx<0||sy<0||sx>=source.w||sy>=source.h)continue;
    const i=ty*target.w+tx,j=sy*source.w+sx,c=source.color[j],alpha=(c>>>24)/255;
    if(alpha){const d=target.color[i],da=(d>>>24)/255,oa=alpha+da*(1-alpha),channel=s=>Math.round((((c>>>s)&255)*alpha+((d>>>s)&255)*da*(1-alpha))/oa);target.color[i]=(Math.round(oa*255)<<24)|(channel(16)<<16)|(channel(8)<<8)|channel(0);}
    const l=source.light[j];if(l&0xffffff){const d=target.light[i],ch=s=>Math.min(255,((l>>>s)&255)+((d>>>s)&255));target.light[i]=(255<<24)|(ch(16)<<16)|(ch(8)<<8)|ch(0);}
  }
}
// Include only the contributing part of the source, not its transparent padding.
function pickRegion(item,m,frame,bounds){
  const {c,s,scaleX,scaleY,cx,cy}=m;
  const w=bounds?.width??0,h=bounds?.height??0;
  const dx=bounds?(bounds.x+(w-frame.w)/2)*scaleX:0;
  const dy=bounds?(bounds.y+(h-frame.h)/2)*scaleY:0;
  const halfW=Math.abs(c)*w*scaleX/2+Math.abs(s)*h*scaleY/2;
  const halfH=Math.abs(s)*w*scaleX/2+Math.abs(c)*h*scaleY/2;
  const x=cx+c*dx-s*dy,y=cy+s*dx+c*dy;
  return {id:item.bindingId,instance:item.id,...m,left:x-halfW,right:x+halfW,top:y-halfH,bottom:y+halfH,empty:!bounds};
}
export function renderEventScene(snapshot,projects,options={}){
  const width=options.width??400,height=options.height??216;
  if(!Number.isInteger(width)||!Number.isInteger(height)||width<8||height<8||width>1024||height>1024)throw new Error('Event preview must be 8–1024 pixels per edge');
  for(const role of ['bodies','trails','impacts'])if(!Array.isArray(snapshot?.[role])||snapshot[role].length>512)throw new Error('Invalid or oversized event snapshot');
  const start=performance.now(),frame=createFrame(width,height),compiled=Object.create(null);
  const paramsBySource=new Map();
  const regions=options.pickRegions?[]:null;
  if(!options.projectByBinding)for(const role of ['body','trail','impact'])compiled[role]=compileProject(projects[role]);
  function render(role,item){
    if(!Number.isFinite(item.age)||item.age<0)throw new Error('Event visual age must be finite and nonnegative');
    const id=options.projectByBinding?item.bindingId:role,source=projects[id];
    if(!source)throw new Error('Missing authored source for visual binding '+id);
    compiled[id]??=compileProject(source);
    // Authored draw functions can mutate ctx.params. Share a copy within one
    // scene, while keeping the prepared recipe intact for the next frame.
    if(!paramsBySource.has(source))paramsBySource.set(source,structuredClone(source.params));
    const project={...source,params:paramsBySource.get(source),seed:source.preserveSeed===true?source.seed:(item.seed??source.seed)};
    if(role!=='body'&&(!Number.isFinite(item.duration)||item.duration<=0))throw new Error('Detached visual duration must be positive');
    const period=item.cycle??(item.untilEnd?item.duration:null);
    const fraction=period?cycleFraction(item.age,period):item.age/(item.duration??project.duration);
    const sampleTime=role==='body'&&!period?item.age:fraction*project.duration;
    const result=renderProject(project,sampleTime,{compiled:compiled[id],planesOnly:!regions});
    validatePlacement(item.placement);
    const motion=sampleMotion(item.motion,fraction);
    shadeLayer(result.frame,motion,item.blend==='add');
    const base=item.placement??defaultPlacement;
    const placement={...base,scale:base.scale*motion.scale,rotation:base.rotation+motion.angle};
    let matrix;
    if(role==='trail'){
      const dx=item.x1-item.x0,dy=item.y1-item.y0;
      matrix=placementMatrix((item.x0+item.x1)/2+motion.x,(item.y0+item.y1)/2+motion.y,Math.atan2(dy,dx)*180/Math.PI,Math.max(.001,Math.hypot(dx,dy))/(item.trailLength??84),placement);
    }else matrix=placementMatrix(item.x+motion.x,item.y+motion.y,item.angle??0,1,placement);
    blit(result.frame,frame,matrix);
    if(regions)regions.push(pickRegion(item,matrix,result.frame,result.stats.bounds));
  }
  for(const item of snapshot.trails)render('trail',item);
  for(const item of snapshot.bodies)render('body',item);
  for(const item of snapshot.impacts)render('impact',item);
  return{width,height,frame,rgba:options.planesOnly?undefined:frameToRGBA(frame,options.pass??'composite',options.background??null),layers:[],stats:{...inspectFrame(frame,options.pass),...(regions?{regions}:{}),renderMs:performance.now()-start,bodies:snapshot.bodies.length,trails:snapshot.trails.length,impacts:snapshot.impacts.length}};
}
