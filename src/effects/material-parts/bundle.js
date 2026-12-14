import {createFrame,clearFrame} from '../../../upstream/src/core/fx.js';
import {materialSources,createPart,createParts} from './index.js';
import {getMaterial} from './catalog.js';

export const bundleSchema='pixel-studio/material-bundle@1';
const commit=materialSources[0].commit;
export const fps=30;
export const maxDelay=300;
export const newBundle=()=>({schema:bundleSchema,commit,name:'',timing:'active',layers:[]});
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
export function normalizeBundle(input,{empty=false}={}){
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
    return {id:row.id,delay:row.delay,hidden:row.hidden};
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

// Paint contiguous parts that share the same source clock in one pass. This
// preserves occlusion, shared particles and the original back/front order.
export function createBundlePlayer(input){
  const doc=normalizeBundle(input),groups=[];
  let extents,crop,frames=1;
  for(const row of doc.layers){
    const item=getMaterial(row.id),[first,last]=span(item,doc.timing);
    const [w,h]=item.size,[ox,oy]=item.origin,[l,t,r,b]=item.bounds;
    extents=union(extents,[-ox,-oy,w-ox,h-oy]);
    crop=union(crop,[l-ox,t-oy,r-ox,b-oy]);
    frames=Math.max(frames,row.delay+last-first+1);
    if(row.hidden)continue;
    const source=item.source,offset=first-row.delay;
    let group=groups.at(-1);
    if(!group||group.source!==source||group.offset!==offset||group.start!==row.delay){
      group={source,offset,start:row.delay,end:last-offset,keys:[],at:-1,fx:null};
      groups.push(group);
    }
    group.end=Math.max(group.end,last-offset);
    group.keys.push(item.key);
  }
  const [x,y,x1,y1]=extents;
  const frame=createFrame(x1-x,y1-y,x,y);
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
        g.fx=g.keys.length===1?createPart(g.source,g.keys[0],doc.options):createParts(g.source,doc.options,g.keys);
        g.at=0;
      }
      while(g.at<goal){g.fx.update(1/fps);g.at++;}
      g.fx.draw(frame);
    }
    return frame;
  }
  return {frames,frame,view,render};
}
