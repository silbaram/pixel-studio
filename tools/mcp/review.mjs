import {compileGuidedDocument} from '../../src/core/guided-authoring.js';
import {prepareRecipePreview} from '../../src/core/skill-recipe.js';
import {inspectFrame,frameToRGBA} from '../../src/core/runtime.js';
import {endOf,frame} from '../../studio/mcp/work.js';
import {planMaterial} from '../../studio/ai/plan-materials.js';
import {editWork} from './edits.mjs';
import {encodePNG} from '../png.mjs';

export const MAX_TRIES=3;
const W=768,H=560,S=1024,X=(S-W)/2,Y=(S-H)/2;
const outside=r=>!r.empty&&(r.left<X||r.top<Y||r.right>X+W||r.bottom>Y+H);
const subset=(a,b)=>a.every(n=>b.includes(n));
function issues(doc){
  const warnings=[],hit=doc.beats?.hit;
  for(const c of doc.cues.filter(c=>c.enabled)){
    if(c.link==='flight'&&c.delay+c.duration<hit-1e-6)warnings.push({id:c.id,kind:'flightEndsEarly',lastBeforeHit:frame(hit-c.delay-c.duration)});
    if(c.link==='hit'&&c.delay<hit-1e-6)warnings.push({id:c.id,kind:'beforeHit',lead:frame(hit-c.delay)});
    if(c.follow&&!doc.cues.some(body=>body.id===c.follow&&body.enabled))warnings.push({id:c.id,kind:'hiddenLeader',follow:c.follow});
  }
  return warnings;
}

// Render around the same pixel centre with integer padding. Only actual color
// or light outside the Studio crop is evidence of loss. A rotated bounding box
// is only a hint as to which layer produced those pixels.
function sample(doc,{start,count=5,background='#182032',allowBlank=[]}){
  if(doc.cues.some(c=>c.enabled&&!planMaterial(c.effect)))
    throw Error('연속 렌더는 조립용 재료만 켠 작업에서 지원합니다. 원본을 보존하고 Studio에서 미리보세요.');
  if(!/^#[a-f0-9]{6}$/i.test(background))throw Error('검토 배경은 #rrggbb로 지정하세요.');
  const end=endOf(doc);
  if(start+count>end||count<1)throw Error('검토할 구간 전체가 F0~'+(end-1)+' 안에 있어야 합니다. count를 줄이세요.');
  if(allowBlank.some(n=>n<start||n>=start+count))throw Error('allowBlank에는 검토 구간 안의 장 번호만 지정하세요.');
  const {recipe,scenario}=compileGuidedDocument(doc);
  const events=scenario.events.map(({at,event})=>({at,event:{...event,
    ...(Number.isFinite(event.x)?{x:event.x+X}:{}),...(Number.isFinite(event.y)?{y:event.y+Y}:{})}}));
  const preview={width:S,height:S};
  const draw=prepareRecipePreview({...recipe,preview,scenarios:[{...scenario,events}]});
  const frames=[],cut=[],blank=[],intended=[],pictures=[],suspects=[];
  for(let n=start;n<start+count;n++){
    const {frame:wide,stats,state}=draw(scenario.id,n/30,{...preview,includeFrame:true,pickRegions:true,pass:'composite'});
    const small={w:W,h:H,color:new Uint32Array(W*H),light:new Uint32Array(W*H)};
    for(let y=0;y<H;y++){
      const i=S*(y+Y)+X;
      small.color.set(wide.color.subarray(i,i+W),y*W);
      small.light.set(wide.light.subarray(i,i+W),y*W);
    }
    const {bounds,colorPixels,lightPixels,edgePixels}=inspectFrame(small);
    const lostColor=stats.colorPixels-colorPixels,lostLight=stats.lightPixels-lightPixels;
    const risk=stats.regions.filter(outside);
    if(lostColor||lostLight){cut.push(n);suspects.push(risk);}
    if(!bounds)(allowBlank.includes(n)?intended:blank).push(n);
    frames.push({frame:n,bounds,colorPixels,lightPixels,edgePixels,lostColor,lostLight,
      ...(stats.clipped?{wideEdge:true}:{}),possibleLayers:risk.map(r=>r.id),active:state.impacts.map(i=>i.bindingId)});
    pictures.push(frameToRGBA(small,'composite',background));
  }
  return {pictures,suspects,data:{start,count,background,frames,cut,blank,intended,timingHints:issues(doc),
    hit:doc.beats?frame(doc.beats.hit):null}};
}

function fit(doc,before){
  const regions=before.suspects;
  if(!regions.length||regions.some(group=>group.length!==1))return null;
  const id=regions[0][0].id;
  if(!regions.every(group=>group[0].id===id))return null;
  const cue=doc.cues.find(c=>c.id===id);
  // A non-central pivot or a moving centre outside the viewport requires
  // artistic judgement. Shrink only around a known stationary pivot per frame.
  if(cue.placement?.pivotX||cue.placement?.pivotY)return null;
  let ratio=1;
  for(const [r] of regions){
    const {cx,cy}=r;
    if(cx<=X||cx>=X+W||cy<=Y||cy>=Y+H)return null;
    if(r.left<X)ratio=Math.min(ratio,(cx-X)/(cx-r.left));
    if(r.right>X+W)ratio=Math.min(ratio,(X+W-cx)/(r.right-cx));
    if(r.top<Y)ratio=Math.min(ratio,(cy-Y)/(cy-r.top));
    if(r.bottom>Y+H)ratio=Math.min(ratio,(Y+H-cy)/(r.bottom-cy));
  }
  const scale=Math.floor((cue.placement?.scale??1)*ratio*97)/100;
  if(scale<.1)return null;
  return [{id,scale}];
}

function montage(samples){
  const count=samples[0].pictures.length,columns=Math.min(3,count),rows=Math.ceil(count/columns);
  const step=samples.length*count>6?2:1,w=W/step,h=H/step,width=columns*w,height=rows*h*samples.length;
  const pixels=Buffer.alloc(width*height*4),out=new Uint32Array(pixels.buffer,pixels.byteOffset,width*height);
  const cells=[];
  samples.forEach(({pictures,data},j)=>pictures.forEach((rgba,i)=>{
    const x=i%columns*w,y=(j*rows+Math.floor(i/columns))*h,src=new Uint32Array(rgba.buffer);
    for(let row=0;row<h;row++){
      const dest=(y+row)*width+x,from=row*step*W;
      if(step===1)out.set(src.subarray(from,from+w),dest);
      else for(let k=0;k<w;k++)out[dest+k]=src[from+k*step];
    }
    cells.push({version:j?'candidate':'original',frame:data.start+i,x,y});
  }));
  const png=encodePNG(width,height,pixels);
  if(png.length>4*1024*1024)throw Error('검토 이미지가 큽니다. 장 수를 줄이세요.');
  return {png,layout:{width,height,cellWidth:w,cellHeight:h,cells}};
}

const hintKey=h=>h.id+':'+h.kind;
export function review(doc,range,changes){
  const before=sample(doc,range);
  const patch=changes??(range.autoFit?fit(doc,before):null);
  const output={before:before.data,intent:range.intent,decision:'keep',
    guidance:'cut은 1024px 확장 장면에서 확인한 화면 밖 그림입니다. 원화 내부 잘림은 미확인입니다. blank와 timingHints는 의도 확인용입니다. 형태·접촉·강약·여운은 연속 그림으로 직접 판단하세요.'};
  if(!patch){
    const {png,layout}=montage([before]);
    return {png,data:{...output,layout,autoFit:range.autoFit?'안전하게 자동 축소할 단일 레이어가 없습니다.':'off'}};
  }
  const candidate=editWork(doc,patch),after=sample(candidate.doc,range);
  const a=before.data,b=after.data;
  const noRegression=subset(b.cut,a.cut)&&subset(b.blank,a.blank)&&subset(a.intended,b.intended)&&
    subset(b.timingHints.map(hintKey),a.timingHints.map(hintKey));
  const better=noRegression&&(b.cut.length<a.cut.length||b.blank.length<a.blank.length||b.timingHints.length<a.timingHints.length);
  const changed=before.pictures.some((picture,i)=>!Buffer.from(picture.buffer).equals(Buffer.from(after.pictures[i].buffer)));
  const decision=better?'measuredImprovement':noRegression&&changed&&changes?'visualCheck':'keep';
  const {png,layout}=montage([before,after]);
  return {png,data:{...output,after:b,layout,decision,changes:candidate.rows,autoFit:!changes,changed},candidate:decision==='keep'?null:candidate.doc};
}
