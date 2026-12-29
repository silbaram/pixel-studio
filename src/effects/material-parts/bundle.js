import {createFrame,clearFrame} from '../../../upstream/src/core/fx.js';
import {materialSources,createPart,createParts} from './index.js';
import {getMaterial} from './catalog.js';
import {partRenderBounds} from './render-bounds.js';
import {besideVersion,enhance,currentQuality,qualityStyle,setQuality,validateQuality} from './quality.js';
import {editionRoom,editionStyle,validateEdition} from './editions.js';
import {newMargin,setMargin,validateMargin} from './margin.js';

export const bundleSchema='pixel-studio/material-bundle@1';
const commit=materialSources[0].commit;
export const fps=30;
export const maxDelay=300;
export const newBundle=()=>({schema:bundleSchema,commit,name:'',timing:'active',layers:[]});

export function newMaterialLayer(id){
  const layer={id,delay:0,hidden:false};
  setQuality(layer,currentQuality(id,layer));
  setMargin(layer,newMargin(id));
  return layer;
}
const check=(ok,message)=>{if(!ok)throw Error(message);};

function options(input={}){
  const out={};
  check(input&&typeof input==='object'&&!Array.isArray(input),'재료 설정을 확인하세요.');
  if(input.seed!==undefined){
    check(Number.isInteger(input.seed)&&input.seed>=0&&input.seed<=999999,'시드가 범위를 벗어났습니다.');
    out.seed=input.seed;
  }
  if(input.palette!==undefined){
    check(Array.isArray(input.palette)&&input.palette.length>=2&&input.palette.length<=16&&
      input.palette.every(v=>typeof v==='string'&&/^#[0-9a-f]{6}$/i.test(v)),'팔레트 색상을 확인하세요.');
    out.palette=[...input.palette];
  }
  return out;
}
export function normalizeBundle(input,options){
  const doc=validateBundle(input,options);
  for(const row of doc.layers)if(!row.quality)setQuality(row,currentQuality(row.id,row));
  return doc;
}

// Raw simulation and offline pixel audits can supply ungraded passes.
// The library normalizes saved bundles before they reach the player.
function validateBundle(input,{empty=false}={}){
  check(input?.schema===bundleSchema&&input.commit===commit,'재료 묶음 형식이나 원본 버전이 다릅니다.');
  check(typeof input.name==='string'&&input.name.length<=80,'이름은 80자까지 입력할 수 있습니다.');
  check(input.timing==='active'||input.timing==='original','재생 기준을 확인하세요.');
  check(Array.isArray(input.layers)&&(empty||input.layers.length>0)&&input.layers.length<=
    materialSources.reduce((n,s)=>n+s.parts.length,0),'재료를 한 개 이상 담아 주세요.');
  const seen=new Set();
  const layers=input.layers.map(row=>{
    check(getMaterial(row?.id),'현재 라이브러리에 없는 재료입니다.');
    check(!seen.has(row.id),'같은 재료가 두 번 들어 있습니다.');
    seen.add(row.id);
    check(Number.isInteger(row.delay)&&row.delay>=0&&row.delay<=maxDelay,'시작 지연은 0~'+maxDelay+'프레임입니다.');
    check(typeof row.hidden==='boolean','재료 표시 설정을 확인하세요.');
    const layer={id:row.id,delay:row.delay,hidden:row.hidden};
    if(Object.hasOwn(row,'quality'))layer.quality=validateQuality(row.id,row.quality);
    if(Object.hasOwn(row,'edition'))layer.edition=validateEdition(row.id,row.edition);
    if(Object.hasOwn(row,'margin'))layer.margin=validateMargin(row.id,row.margin);
    return layer;
  });
  return {schema:bundleSchema,commit,name:input.name.trim().normalize('NFC'),timing:input.timing,
    options:options(input.options),layers};
}

// Import the pinned selection format from the split viewer. Preserve the
// original clock, seed, palette and delayed overlay. No imported code runs.
export function readBundle(input){
  if(input?.schema!=='pixel-studio/material-selection@1')return normalizeBundle(input);
  const source=materialSources.find(s=>s.id===input.source);
  check(source&&input.commit===commit&&Array.isArray(input.parts)&&input.parts.length<=source.parts.length,
    '분해 화면의 원본과 버전을 확인하세요.');
  const config=options(input.options);
  const layers=input.parts.map(key=>{
    check(typeof key==='string'&&source.parts.some(p=>p.key===key),'알 수 없는 원본 재료입니다.');
    return {id:source.id+'#'+key,delay:0,hidden:false};
  });
  if(input.overlay!==null){
    const other=input.overlay;
    check(other&&typeof other.source==='string'&&typeof other.key==='string'&&
      other.source!==source.id&&getMaterial(other.source+'#'+other.key)&&
      JSON.stringify(options(other.options))===JSON.stringify(config),'추가 재료 설정을 확인하세요.');
    layers.push({id:other.source+'#'+other.key,delay:other.start,hidden:false});
  }
  return normalizeBundle({...newBundle(),timing:'original',name:source.title+' 선택',options:config,layers});
}

export function span(item,timing){
  return timing==='original'?[0,item.frames-1]:[item.first,item.last];
}
export function peakOf(bundle,layer){
  const item=getMaterial(layer.id);
  return layer.delay+item.poster-span(item,bundle.timing)[0];
}
const union=(a,b)=>a?[Math.min(a[0],b[0]),Math.min(a[1],b[1]),Math.max(a[2],b[2]),Math.max(a[3],b[3])]:b;

// Enhanced passes must stay between their own native neighbours. Splitting
// an entire source into independently simulated layers would reorder the
// front/back halves and interleaved particles. Preserve each untouched run.
function qualityPasses(layers){
  if(!layers.some(l=>l.quality))return null;
  if(layers.length===1)return [{part:getMaterial(layers[0].id),quality:layers[0].quality}];
  const passes=[];
  for(const side of ['back','front']){
    const ordered=[];
    for(const layer of layers){
      const part=getMaterial(layer.id),i=part.sides.indexOf(side);
      if(i<0)continue;
      let line=part.lines[i];
      if(part.source==='explosions/big-explosion'){
        // drawPs emits the front fire before other particles. Ground-fire
        // particles and their later floor light straddle column and plume.
        if(part.key==='fire'){
          // Back-facing fire belongs to blazes. Even an empty pass here
          // would split the interleaved smoke and ground particles.
          if(side==='back')continue;
          line-=.5;
        }
        if(part.key==='blazes'){
          const smoke=getMaterial(part.source+'#smoke');
          ordered.push({part,line:smoke.lines[smoke.sides.indexOf(side)],particlesOnly:true});
          ordered.push({part,line,lightOnly:true});
          continue;
        }
      }
      ordered.push({part,line,quality:layer.quality});
    }
    for(const {part,quality,particlesOnly,lightOnly} of ordered.sort((a,b)=>a.line-b.line)){
      let last=passes.at(-1);
      if(quality||last?.side!==side||last.quality){
        last={side,keys:[],particles:[],part,quality};
        passes.push(last);
      }
      if(!particlesOnly)last.keys.push(part.key);
      if(!lightOnly)last.particles.push(part.key);
    }
  }
  return passes;
}

function overlay(frame,pass){
  for(let i=0;i<frame.color.length;i++){
    const c=pass.color[i],a=c>>>24,d=frame.color[i];
    if(a===255||!d)frame.color[i]=c;
    else if(a){
      const k=(d>>>24)*(1-a/255);
      const mix=s=>Math.round(((c>>>s&255)*a+(d>>>s&255)*k)/(a+k));
      frame.color[i]=Math.round(a+k)<<24|mix(0)|mix(8)<<8|mix(16)<<16;
    }
    const l=pass.light[i];
    if(!l)continue;
    const old=frame.light[i];
    const add=s=>Math.min(255,(l>>>s&255)+(old>>>s&255));
    frame.light[i]=0xff000000|add(0)|add(8)<<8|add(16)<<16;
  }
}

// Paint contiguous parts that share the same source clock in one pass. This
// preserves occlusion, shared particles and the original back/front order.
export function createBundlePlayer(input){
  const doc=validateBundle(input),groups=[];
  let extents,crop,frames=1;
  for(const row of doc.layers){
    const item=getMaterial(row.id),[first,last]=span(item,doc.timing);
    const {size:[w,h],origin:[ox,oy],bounds:[l,t,r,b]}=partRenderBounds(item,row.margin);
    extents=union(extents,[-ox,-oy,w-ox,h-oy]);
    const room=editionRoom(row.id,row.edition);
    crop=union(crop,[l-ox-room[0],t-oy-room[1],r-ox+room[2],b-oy+room[3]]);
    frames=Math.max(frames,row.delay+last-first+1);
    if(row.hidden)continue;
    const source=item.source,offset=first-row.delay;
    let group=groups.at(-1);
    if(!group||group.source!==source||group.offset!==offset||group.start!==row.delay){
      group={source,offset,start:row.delay,end:last-offset,keys:[],layers:[],at:-1,fx:null};
      groups.push(group);
    }
    group.end=Math.max(group.end,last-offset);
    group.keys.push(item.key);
    group.layers.push(besideVersion(row));
  }
  const [x,y,x1,y1]=extents;
  const frame=createFrame(x1-x,y1-y,x,y);
  for(const g of groups){
    // Expanded sources can visit one part multiple times between other
    // parts. Shade those writes in place without sorting by source line.
    // One layer can carry a chosen version and another a quality profile.
    // A version takes the place of a profile that is a style, so every pass is styled by at most
    // one of them. A grade is no style: it goes over the finished layer, with or without a version.
    const version=editionStyle(g.source,g.layers,doc.options),profile=qualityStyle(g.source,g.layers);
    const stylePass=version&&profile?(view,key,t)=>version(view,key,t)??profile(view,key,t):version??profile;
    g.options=stylePass?{...doc.options,stylePass}:doc.options;
    if(!profile)g.passes=qualityPasses(g.layers);
  }
  const scratch=groups.some(g=>g.passes)?createFrame(frame.w,frame.h,x,y):null;
  // The bounds were measured using the default options. With another seed,
  // particles may move anywhere inside their native frame.
  const [l,t,r,b]=Object.keys(doc.options).length?extents:crop;
  const view={left:l-x,top:t-y,w:r-l,h:b-t};
  function render(index){
    check(Number.isInteger(index)&&index>=0&&index<frames,'프레임 범위를 확인하세요.');
    clearFrame(frame);
    for(const g of groups){
      if(index<g.start||index>g.end)continue;
      const goal=index+g.offset;
      if(!g.fx||goal<g.at){
        g.fx=g.keys.length===1?createPart(g.source,g.keys[0],g.options):createParts(g.source,g.options,g.keys);
        g.at=0;
      }
      while(g.at<goal){g.fx.update(1/fps);g.at++;}
      if(!g.passes)g.fx.draw(frame);
      else for(const pass of g.passes){
        if(g.keys.length>1)g.fx.select(pass.keys,pass.particles);
        if(!pass.quality)g.fx.draw(frame,pass.side);
        else{
          g.fx.draw(clearFrame(scratch),pass.side);
          enhance(scratch,pass.part,goal,pass.quality);
          overlay(frame,scratch);
        }
      }
    }
    return frame;
  }
  return {frames,frame,view,render};
}
