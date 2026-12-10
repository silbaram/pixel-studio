import {createFrame,compileProject,renderProject,frameToRGBA,inspectFrame} from './runtime.js';
/** Nearest-neighbor placement of separate color/light buffers. Used by event previews, not game physics. */
function blit(source,target,x,y,angle=0,scaleX=1,scaleY=1){
  if(![x,y,angle,scaleX,scaleY].every(Number.isFinite)||scaleX<=0||scaleY<=0)throw new Error('Event visual transform must be finite and positive');
  const a=angle*Math.PI/180,cs=Math.cos(a),sn=Math.sin(a),halfW=source.w*scaleX/2,halfH=source.h*scaleY/2;
  const ex=Math.abs(cs)*halfW+Math.abs(sn)*halfH,ey=Math.abs(sn)*halfW+Math.abs(cs)*halfH;
  for(let ty=Math.max(0,Math.floor(y-ey));ty<Math.min(target.h,Math.ceil(y+ey));ty++)for(let tx=Math.max(0,Math.floor(x-ex));tx<Math.min(target.w,Math.ceil(x+ex));tx++){
    const dx=tx+.5-x,dy=ty+.5-y,sx=Math.floor((dx*cs+dy*sn)/scaleX+source.w/2),sy=Math.floor((-dx*sn+dy*cs)/scaleY+source.h/2);
    if(sx<0||sy<0||sx>=source.w||sy>=source.h)continue;
    const i=ty*target.w+tx,j=sy*source.w+sx,c=source.color[j],alpha=(c>>>24)/255;
    if(alpha){const d=target.color[i],da=(d>>>24)/255,oa=alpha+da*(1-alpha),channel=s=>Math.round((((c>>>s)&255)*alpha+((d>>>s)&255)*da*(1-alpha))/oa);target.color[i]=(Math.round(oa*255)<<24)|(channel(16)<<16)|(channel(8)<<8)|channel(0);}
    const l=source.light[j];if(l&0xffffff){const d=target.light[i],ch=s=>Math.min(255,((l>>>s)&255)+((d>>>s)&255));target.light[i]=(255<<24)|(ch(16)<<16)|(ch(8)<<8)|ch(0);}
  }
}
export function renderEventScene(snapshot,projects,options={}){
  const width=options.width??400,height=options.height??216;
  if(!Number.isInteger(width)||!Number.isInteger(height)||width<8||height<8||width>1024||height>1024)throw new Error('Event preview must be 8–1024 pixels per edge');
  for(const role of ['bodies','trails','impacts'])if(!Array.isArray(snapshot?.[role])||snapshot[role].length>512)throw new Error('Invalid or oversized event snapshot');
  const start=performance.now(),frame=createFrame(width,height),compiled=Object.create(null);
  const paramsBySource=new Map();
  if(!options.projectByBinding)for(const role of ['body','trail','impact'])compiled[role]=compileProject(projects[role]);
  function render(role,item){
    if(!Number.isFinite(item.age)||item.age<0)throw new Error('Event visual age must be finite and nonnegative');
    const id=options.projectByBinding?item.bindingId:role,source=projects[id];
    if(!source)throw new Error('Missing authored source for visual binding '+id);
    compiled[id]??=compileProject(source);
    // Authored draw functions can mutate ctx.params. Share a copy within one
    // scene, while keeping the prepared recipe intact for the next frame.
    if(!paramsBySource.has(source))paramsBySource.set(source,structuredClone(source.params));
    const project={...source,params:paramsBySource.get(source),seed:item.seed??source.seed};
    if(role!=='body'&&(!Number.isFinite(item.duration)||item.duration<=0))throw new Error('Detached visual duration must be positive');
    const sampleTime=role==='body'?item.age:item.age/item.duration*project.duration;
    const result=renderProject(project,sampleTime,{compiled:compiled[id]});
    if(role==='trail'){
      const dx=item.x1-item.x0,dy=item.y1-item.y0;
      blit(result.frame,frame,(item.x0+item.x1)/2,(item.y0+item.y1)/2,Math.atan2(dy,dx)*180/Math.PI,Math.max(.001,Math.hypot(dx,dy))/(item.trailLength??84),1);
    }else blit(result.frame,frame,item.x,item.y,item.angle??0);
  }
  for(const item of snapshot.trails)render('trail',item);
  for(const item of snapshot.bodies)render('body',item);
  for(const item of snapshot.impacts)render('impact',item);
  return{width,height,frame,rgba:frameToRGBA(frame,options.pass??'composite',options.background??null),layers:[],stats:{...inspectFrame(frame,options.pass),renderMs:performance.now()-start,bodies:snapshot.bodies.length,trails:snapshot.trails.length,impacts:snapshot.impacts.length}};
}
