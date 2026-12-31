import {parentPort,workerData} from 'node:worker_threads';
import {battle} from '../../studio/mcp/battle.js';
import {origin,target,radius,blendStage} from '../../studio/combat/field.js';
import {prepareLiveScene} from '../../src/core/skill-recipe.js';
import {inspectFrame,createFrame} from '../../src/core/runtime.js';
import {encodeAtlasAnimation} from '../../src/core/png.js';
import {encodePNG} from '../png.mjs';
import {fieldSurface} from './field-surface.mjs';

// Measure a padded field, not a subtraction of two renders. The gameplay
// positions (including layer offsets) are shifted by whole source pixels.
function measure(snapshot,draw,w,h,pad,scale){
  const frame=createFrame(w,h);
  let outsideColor=0,outsideLight=0,paddedEdge=false;
  if(snapshot){
    for(const item of [...snapshot.bodies,...snapshot.impacts,...snapshot.trails]){
      for(const key of ['x','y','x0','y0','x1','y1'])if(key in item)item[key]+=pad;
    }
    const {frame:large,stats}=draw(snapshot,{width:w+2*pad,height:h+2*pad,planesOnly:true});
    for(const channel of ['color','light'])for(let y=0;y<h;y++){
      const start=(y+pad)*large.w+pad;
      frame[channel].set(large[channel].subarray(start,start+w),y*w);
    }
    outsideColor=stats.colorPixels;
    outsideLight=stats.lightPixels;
    paddedEdge=stats.edgePixels>0;
  }
  const {bounds:b,colorPixels,lightPixels}=inspectFrame(frame);
  outsideColor-=colorPixels;outsideLight-=lightPixels;
  let lightSum=0,nearLight=0,nearColor=0,white=0;
  for(let y=0;y<h;y++)for(let x=0,i=y*w;x<w;x++,i++){
    const c=frame.color[i],l=frame.light[i];
    if(!(c>>>24)&&!(l&0xffffff))continue;
    const rgb=(l&255)+((l>>>8)&255)+((l>>>16)&255);
    lightSum+=rgb;
    if((x*scale-target.x)**2+(y*scale-target.y)**2<=radius**2){
      nearLight+=rgb;if(c>>>24)nearColor++;
    }
    const opacity=(c>>>24)/255;
    if([0,8,16].every(k=>((c>>>k)&255)*opacity+((l>>>k)&255)>=230))white++;
  }
  const margins=b?{left:b.x*scale,top:b.y*scale,right:(w-b.x-b.width)*scale,bottom:(h-b.y-b.height)*scale}:null;
  return {frame,evidence:{margins,colorPixels,lightPixels,lightSum,nearLight,nearColor,white,
    outsideColor,outsideLight,cut:outsideColor+outsideLight>0,paddedEdge}};
}

async function render({entries,start=-2,count=8,background='dark',scale=1}){
  const width=480*entries.length,height=216*count,atlas=new Uint8ClampedArray(width*height*4);
  const runs=[],pad=scale===1?128:32;
  for(const [col,{doc,hit,work}] of entries.entries()){
    const run=battle(doc,hit,scale),draw=prepareLiveScene(run.recipe);
    const first=run.hit+start,samples=[],opening=[];
    if(first>=run.frames||first+count<=0)throw Error('구간과 작업이 겹치지 않습니다. start 또는 hit를 조정하세요.');
    const sequence=new Set([0,1,2,...Array.from({length:count},(_,i)=>first+i)]);
    for(const n of [...sequence].sort((a,b)=>a-b)){
      const {snapshot,contact,age,lit}=run.at(n);
      const {frame,evidence}=measure(snapshot,draw,run.width,run.height,pad,scale);
      const row={frame:n,relative:n-run.hit,contactMs:contact,targetFlash:lit,...evidence};
      if(n>=0&&n<3)opening.push(row);
      if(n<first||n>=first+count)continue;
      const {pixels,pose}=fieldSurface(background==='bright',age,lit);
      blendStage(pixels,480,216,frame);
      samples.push({...row,pose});
      for(let y=0;y<216;y++)atlas.set(pixels.subarray(y*1920,(y+1)*1920),((216*(n-first)+y)*width+480*col)*4);
    }
    runs.push({work,name:doc.name,seed:doc.seed,column:col,hit:run.hit,basis:run.basis,frames:run.frames,opening,samples});
  }
  const frames=Array.from({length:count},(_,i)=>({frame:{x:0,y:i*216,w:width,h:216},duration:1000/30}));
  const animation=await encodeAtlasAnimation({width,rgba:atlas,metadata:{frames}});
  const png=encodePNG(width,height,atlas);
  if(animation.size+png.length>4*1024*1024)throw Error('결과가 4 MiB를 넘습니다. 구간을 줄이세요.');
  const data={fps:30,width,height,start,count,scale,background,origin,target,radius,paddingPx:pad*scale,runs,
    guide:'입력 순서 좌→우, 시간 위→아래 PNG와 동기 APNG. 자유 레이어 명중은 F0, hit는 비교 기준. opening은 F0~2. near는 표적 원 안, white는 배경 없이 RGB 모두 230 이상. 효과 수치에서 인물·표적 점멸 제외. cut은 확장면 밖이 아닌 전장 밖 실측, false도 원화·확장면 밖은 미확인.'};
  parentPort.postMessage({data,png,animation:new Uint8Array(await animation.arrayBuffer())});
}
render(workerData).catch(e=>parentPort.postMessage({error:e.message||'전투 렌더 실패'}));
