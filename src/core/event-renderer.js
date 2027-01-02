import {fx,createFrame,compileProject,renderProject,frameToRGBA,inspectFrame} from './runtime.js';
import {materialSample} from '../effects/material-parts/draw.js';
import {remakeSource} from '../effects/material-parts/remakes.js';
import {defaultPlacement,placementMatrix,validatePlacement} from './placement.js';
import {cycleFraction,sampleMotion,shadeLayer} from './layer-playback.js';
import {applyVariant} from './skill-variants.js';
import {groundKind} from './stage-view.js';
/** Nearest-neighbor placement of separate color/light buffers. Used by event previews, not game physics. */
// `box` holds every cell of the source that is not empty. Only the place where those
// land is visited, with a cell to spare, and each visit is worked out as for the whole.
// Says which part of the target it went through.
function blit(source,target,{cx:x,cy:y,c:cs,s:sn,scaleX,scaleY},box){
  if(![x,y,cs,sn,scaleX,scaleY].every(Number.isFinite)||scaleX<=0||scaleY<=0)throw new Error('Event visual transform must be finite and positive');
  if(!box)return;
  const {w,h,color,light}=source,{ox,oy,color:C,light:L}=target;
  const reach=(size,scale)=>size*scale/2,ax=Math.abs(cs),ay=Math.abs(sn);
  const ex=ax*reach(w,scaleX)+ay*reach(h,scaleY),ey=ay*reach(w,scaleX)+ax*reach(h,scaleY);
  const mx=(box.x+box.width/2-w/2)*scaleX,my=(box.y+box.height/2-h/2)*scaleY,x0=x+mx*cs-my*sn,y0=y+mx*sn+my*cs;
  const bx=ax*reach(box.width,scaleX)+ay*reach(box.height,scaleY)+1,by=ay*reach(box.width,scaleX)+ax*reach(box.height,scaleY)+1;
  const left=Math.max(ox,Math.floor(x-ex),Math.floor(x0-bx)),right=Math.min(ox+target.w,Math.ceil(x+ex),Math.ceil(x0+bx));
  const top=Math.max(oy,Math.floor(y-ey),Math.floor(y0-by)),bottom=Math.min(oy+target.h,Math.ceil(y+ey),Math.ceil(y0+by));
  for(let ty=top;ty<bottom;ty++){
    const dy=ty+.5-y,rowX=dy*sn,rowY=dy*cs;
    for(let tx=left;tx<right;tx++){
      const dx=tx+.5-x,sx=Math.floor((dx*cs+rowX)/scaleX+w/2),sy=Math.floor((-dx*sn+rowY)/scaleY+h/2);
      if(sx<0||sy<0||sx>=w||sy>=h)continue;
      const j=sy*w+sx,c=color[j],l=light[j],i=(ty-oy)*target.w+tx-ox,opacity=c>>>24;
      if(opacity){
        const d=C[i],under=d>>>24;
        // Nothing under it, or nothing of that shows.
        if(!under||opacity===255)C[i]=c;
        else{
          const alpha=opacity/255,rest=under/255*(1-alpha),oa=alpha+rest,below=under/255;
          C[i]=(Math.round(oa*255)<<24)|(Math.round((((c>>>16)&255)*alpha+((d>>>16)&255)*below*(1-alpha))/oa)<<16)|
            (Math.round((((c>>>8)&255)*alpha+((d>>>8)&255)*below*(1-alpha))/oa)<<8)|Math.round(((c&255)*alpha+(d&255)*below*(1-alpha))/oa);
        }
      }
      if(l&0xffffff){
        const d=L[i];
        L[i]=0xff000000|(Math.min(255,((l>>>16)&255)+((d>>>16)&255))<<16)|(Math.min(255,((l>>>8)&255)+((d>>>8)&255))<<8)|Math.min(255,(l&255)+(d&255));
      }
    }
  }
  return left<right&&top<bottom?[left,top,right,bottom]:undefined;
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
// The moment of its own source that a visual shows, and how much of it has passed.
export function visualMoment(role,item,duration){
  const period=item.cycle??(item.untilEnd?item.duration:null);
  const fraction=period?cycleFraction(item.age,period):item.age/(item.duration??duration);
  return {fraction,time:role==='body'&&!period?item.age:fraction*duration};
}
// A layer of the material library: fixed code of our own without a state, and a new
// picture 30 times a second. A project with tracks or times of its own is not one.
const isMaterial=(project,{layers:[layer,...others]})=>!others.length&&layer.draw===fx.drawMaterial&&!project.loop&&
  Object.keys(layer).every(key=>['id','name','draw'].includes(key))&&
  Object.values(project.layers??{}).every(settings=>!Object.keys(settings).length);
// Confirmed drawings that take about as long as a frame is shown. Their code also looks at
// nothing but the number of a picture, so the second and third request for the same one
// need not draw it again. Only the very text of ours counts, and only settings that stand
// still: a track or a time of its own would change the picture in between.
const heavy=new Map([['return-stroke','pixelfx-weather-storm']]),known=new WeakMap();
function isHeavy(project,compiled){
  if(!known.has(compiled)){
    const id=project.provenance?.edition,effect=heavy.get(id),{layers:[layer,...others]}=compiled;
    known.set(compiled,!!effect&&project.source===remakeSource(effect,id)&&!others.length&&layer.sourceLoop===true&&!project.loop&&
      Object.values(project.layers??{}).every(settings=>Object.keys(settings).every(key=>['enabled','opacity','x','y','scale','angle'].includes(key))));
  }
  return known.get(compiled);
}
// Spikes that lean over by more than 45° no longer stand on the ground of the scene.
function upright({params},{c,s}){
  const turn=(params.angle??0)*Math.PI/180;
  return c*Math.cos(turn)-s*Math.sin(turn)>.7071;
}
// Somebody in the scene: the ground under the feet and the cells around the body.
function validateFigures(figures){
  if(!Array.isArray(figures)||figures.length>8||figures.some(({x,y,box})=>!Number.isFinite(x)||!Number.isFinite(y)||
    ![box?.x,box?.y,box?.width,box?.height].every(Number.isInteger)||Math.min(box.width,box.height)<1||Math.max(box.width,box.height)>512))
    throw new Error('Invalid figures of a scene');
}
// A caller that shows many frames of one recipe passes `compiled` and `last`, both
// empty at first and never used for another recipe. `last` keeps the finished picture,
// and with one of the heavy drawings the one before it, for a caller that draws some early.
// It says so in `last.slow`. `nameOnly` asks for what the picture depends on and no more.
// For each of `figures` there is a picture of its box in `fronts`, with only what is nearer
// to the viewer than that figure. It is null where the scene itself can go over the figure.
export function renderEventScene(snapshot,projects,options={}){
  const width=options.width??400,height=options.height??216;
  if(!Number.isInteger(width)||!Number.isInteger(height)||width<8||height<8||width>1024||height>1024)throw new Error('Event preview must be 8–1024 pixels per edge');
  for(const role of ['bodies','trails','impacts'])if(!Array.isArray(snapshot?.[role])||snapshot[role].length>512)throw new Error('Invalid or oversized event snapshot');
  const start=performance.now(),frame=createFrame(width,height),compiled=Object.create(null);
  const paramsBySource=new Map();
  const regions=options.pickRegions?[]:null;
  const {figures=[]}=options;
  validateFigures(figures);
  const fronts=figures.map(({box})=>({...createFrame(box.width,box.height),ox:box.x,oy:box.y}));
  const split=figures.map(()=>false);
  if(!options.projectByBinding)for(const role of ['body','trail','impact'])compiled[role]=compileProject(projects[role]);
  function place(role,item){
    if(!Number.isFinite(item.age)||item.age<0)throw new Error('Event visual age must be finite and nonnegative');
    const id=options.projectByBinding?item.bindingId:role,source=projects[id];
    if(!source)throw new Error('Missing authored source for visual binding '+id);
    // A packaged effect builds itself anew on every draw. A caller that shows many
    // frames of one recipe can keep its code, and that of a material. Other sources
    // start over each time.
    const kept=options.compiled;
    compiled[id]??=kept?.[id]??compileProject(source);
    const material=isMaterial(source,compiled[id]);
    if(kept&&(source.params?.upstream||material))kept[id]=compiled[id];
    // Authored draw functions can mutate ctx.params. Share a copy within one
    // scene, while keeping the prepared recipe intact for the next frame.
    const variant=item.variant;
    if(!variant&&!paramsBySource.has(source))paramsBySource.set(source,structuredClone(source.params));
    const project={...source,params:variant?structuredClone(source.params):paramsBySource.get(source),seed:source.preserveSeed===true?source.seed:(item.seed??source.seed)};
    if(variant)applyVariant(project,variant);
    if(role!=='body'&&(!Number.isFinite(item.duration)||item.duration<=0))throw new Error('Detached visual duration must be positive');
    const {fraction,time:sampleTime}=visualMoment(role,item,project.duration);
    validatePlacement(item.placement);
    const motion=sampleMotion(item.motion,fraction);
    const base=item.placement??defaultPlacement;
    const placement={...base,scale:base.scale*motion.scale,rotation:base.rotation+motion.angle};
    let matrix;
    if(role==='trail'){
      const dx=item.x1-item.x0,dy=item.y1-item.y0;
      matrix=placementMatrix((item.x0+item.x1)/2+motion.x,(item.y0+item.y1)/2+motion.y,Math.atan2(dy,dx)*180/Math.PI,Math.max(.001,Math.hypot(dx,dy))/(item.trailLength??84),placement);
    }else matrix=placementMatrix(item.x+motion.x,item.y+motion.y,item.angle??0,1,placement);
    const slow=!material&&isHeavy(source,compiled[id]);
    const sample=material?materialSample(sampleTime,source.params.settings):slow?Math.floor(sampleTime*30+1e-8):null;
    // Everything the picture depends on. Any other source may change with every moment
    // and has no name.
    const name=sample!==null?[item.id,id,project.seed,sample,sampleTime<source.duration,
      Object.values(matrix),motion.opacity,motion.tint,item.blend]:null;
    return {item,project,compiled:compiled[id],material,slow,sampleTime,motion,matrix,name};
  }
  let seen=null;
  function cover({item,project,compiled,sampleTime,motion,matrix:m},whole,bounds,[left,top,right,bottom]){
    let kind=groundKind(project);
    if(kind==='pieces'&&!upright(project,m))kind=null;
    for(const [i,{x,y,box}] of figures.entries()){
      if(box.x>=right||box.y>=bottom||box.x+box.width<=left||box.y+box.height<=top)continue;
      if(!kind){blit(whole,fronts[i],m,bounds);continue;}
      split[i]=true;
      if(kind==='flat')continue;
      const dx=x-m.cx,dy=y-m.cy;
      const figure={x:(dx*m.c+dy*m.s)/m.scaleX+whole.w/2,y:(dy*m.c-dx*m.s)/m.scaleY+whole.h/2};
      const near=renderProject({...project,params:{...project.params,figure}},sampleTime,{compiled,planesOnly:true});
      shadeLayer(near.frame,motion,item.blend==='add');
      blit(near.frame,fronts[i],m,bounds);
    }
  }
  function render(entry){
    const {item,project,compiled,material,sampleTime,motion,matrix}=entry;
    const result=renderProject(project,sampleTime,{compiled,planesOnly:true});
    const {bounds}=material&&result.bounds!==undefined?result:inspectFrame(result.frame);
    shadeLayer(result.frame,motion,item.blend==='add');
    const box=blit(result.frame,frame,matrix,bounds);
    if(box)cover(entry,result.frame,bounds,box);
    if(box)seen=seen?seen.map((v,i)=>i<2?Math.min(v,box[i]):Math.max(v,box[i])):box;
    if(regions)regions.push(pickRegion(item,matrix,result.frame,bounds));
  }
  const {pass='composite',background=null,planesOnly}=options,{last}=options;
  const items=[['trail',snapshot.trails],['body',snapshot.bodies],['impact',snapshot.impacts]].flatMap(([role,list])=>list.map(item=>place(role,item)));
  const name=last&&!planesOnly&&!figures.length&&items.every(i=>i.name)?JSON.stringify([width,height,pass,background,!!regions,items.map(i=>i.name)]):null;
  const count={bodies:snapshot.bodies.length,trails:snapshot.trails.length,impacts:snapshot.impacts.length};
  const finish=({regions,...stats},rgba)=>({width,height,frame,rgba,layers:[],
    stats:{...stats,...(regions?{regions:regions.map(r=>({...r}))}:{}),renderMs:performance.now()-start,...count}});
  const pictures=last&&(last.pictures??=new Map()),kept=name&&pictures.get(name);
  if(last)last.slow=!!name&&items.some(i=>i.slow);
  if(options.nameOnly)return items.some(i=>i.item.motion)?null:name;
  if(kept)return finish(kept.stats,kept.rgba.slice());
  items.forEach(render);
  const [left,top,right,bottom]=seen??[0,0,0,0],area={x:left,y:top,width:right-left,height:bottom-top};
  const stats={...inspectFrame(frame,options.pass,area),...(regions?{regions}:{})};
  const rgba=planesOnly?undefined:frameToRGBA(frame,pass,background,area);
  if(name)pictures.set(name,{stats,rgba:rgba.slice()});
  if(pictures)for(const old of pictures.keys()){
    if(pictures.size<=(name?last.slow?2:1:0))break;
    pictures.delete(old);
  }
  const result=finish(stats,rgba);
  if(figures.length)result.fronts=fronts.map((front,i)=>split[i]?front:null);
  return result;
}
