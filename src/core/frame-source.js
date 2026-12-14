import {SCHEMA,validateProject} from './runtime.js';
import {frameSchedule} from './export.js';

export const FRAME_SCHEMA='vfx-studio/frame-source@1';
// Leave space for other layers and track settings in the 1 MiB stage document.
export const FRAME_BUDGET=800*1024;
const options=[
  {key:'opacity',label:'불투명도',type:'number',min:0,max:1,step:.05,default:1},
  {key:'light',label:'발광 강도',type:'number',min:0,max:3,step:.05,default:1}
];

// Consecutive little-endian color and additive-light planes. A packet contains
// either a repeated word (high bit set) or a sequence of literal 32-bit words.
export function packFrame({color,light}){
  const bytes=[];
  function word(v){bytes.push(v&255,(v>>>8)&255,(v>>>16)&255,v>>>24);}
  for(const plane of [color,light]){
    let i=0;
    while(i<plane.length){
      const start=i,limit=Math.min(plane.length,i+32767);
      const repeat=plane[i]===plane[i+1];
      i++;
      if(repeat)while(i<limit&&plane[i]===plane[start])i++;
      else while(i<limit&&plane[i]!==plane[i+1])i++;
      const count=i-start;
      bytes.push(count&255,(count>>>8)|(repeat?128:0));
      if(repeat)word(plane[start]);
      else for(let j=start;j<i;j++)word(plane[j]);
    }
  }
  let text='';
  for(let i=0;i<bytes.length;i+=8192)text+=String.fromCharCode(...bytes.slice(i,i+8192));
  return btoa(text);
}

// Self-contained so exported recipes need no Studio imports. Validation walks
// exactly the same packet boundaries without allocating the decoded planes.
function unpackFrame(text,size,frame){
  const s=atob(text);
  let pos=0;
  const invalid=()=>{throw Error('프레임 압축 데이터가 손상되었습니다.');};
  const word=()=>{
    const i=pos;pos+=4;
    return s.charCodeAt(i)|(s.charCodeAt(i+1)<<8)|(s.charCodeAt(i+2)<<16)|(s.charCodeAt(i+3)<<24);
  };
  for(const key of ['color','light']){
    const plane=frame?.[key];
    let at=0;
    while(at<size){
      if(pos+2>s.length)invalid();
      const header=s.charCodeAt(pos)|(s.charCodeAt(pos+1)<<8);
      pos+=2;
      const n=header&32767,repeat=header&32768;
      const bytes=repeat?4:n*4;
      if(!n||at+n>size||pos+bytes>s.length)invalid();
      if(!plane)pos+=bytes;
      else if(repeat)plane.fill(word(),at,at+n);
      else for(let i=0;i<n;i++)plane[at+i]=word();
      at+=n;
    }
  }
  if(pos!==s.length)invalid();
}

const source='const read='+unpackFrame.toString()+';'+`
return {layers:[{id:'frames',draw(p,t,ctx){
  const {frames,fps,opacity,light}=ctx.params;
  const index=Math.min(frames.length-1,Math.floor(t*fps+1e-8));
  read(frames[index],ctx.width*ctx.height,p.frame);
  const C=p.frame.color,L=p.frame.light;
  if(opacity===1&&light===1)return;
  const channel=(v,shift)=>Math.min(255,Math.round(((v>>>shift)&255)*light*opacity));
  for(let i=0;i<C.length;i++){
    if(C[i])C[i]=opacity===0?0:((C[i]&0xffffff)|(Math.round((C[i]>>>24)*opacity)<<24));
    const v=L[i];
    if(v)L[i]=channel(v,0)|(channel(v,8)<<8)|(channel(v,16)<<16);
  }
}}]};`;

const fields=['schema','name','id','width','height','seed','fps','duration','loop','frames','opacity','light'];
function validate(doc){
  if(doc?.schema!==FRAME_SCHEMA||typeof doc.loop!=='boolean'||Object.keys(doc).some(k=>!fields.includes(k)))
    throw Error('지원하지 않는 프레임 원본입니다.');
  for(const o of options){
    if(!Number.isFinite(doc[o.key])||doc[o.key]<o.min||doc[o.key]>o.max)throw Error('프레임 옵션을 확인하세요.');
  }
  const {id,name,width,height,seed,fps,duration,loop,frames,opacity,light}=doc;
  const project=validateProject({schema:SCHEMA,id,name,width,height,seed,fps,duration,loop,
    params:{frames,fps,opacity,light},source,layers:{},preserveSeed:true});
  if(!Array.isArray(frames)||frames.length!==frameSchedule(project).length||
    Object.keys(frames).length!==frames.length)throw Error('프레임 수가 재생 시간과 맞지 않습니다.');
  let bytes=0;
  for(const text of frames){
    if(typeof text!=='string'||(bytes+=text.length)>FRAME_BUDGET||!text.length||
      text.length%4!==0||/[^A-Za-z0-9+/=]/.test(text))throw Error('프레임 형식이나 크기를 확인하세요.');
    unpackFrame(text,width*height);
  }
  return project;
}

export function normalizeFrameSource(doc){
  validate(doc);
  return structuredClone(doc);
}

export function patchFrameOptions(doc,edits){
  if(!edits||typeof edits!=='object'||Array.isArray(edits)||Object.keys(edits).some(k=>!options.some(o=>o.key===k)))
    throw Error('프레임은 불투명도와 발광 강도를 바꿀 수 있습니다.');
  return normalizeFrameSource({...doc,...edits});
}

export const frameFormat={
  kind:'frames',category:'studio',description:'코드를 제외하고 저장한 색상·발광 프레임',
  minDuration:1/120,durationLimit:30,normalize:normalizeFrameSource,project:validate,
  patchOptions:patchFrameOptions,
  describe:doc=>({editScope:'document',options:structuredClone(options),values:{opacity:doc.opacity,light:doc.light},
    frameCount:doc.frames.length,fps:doc.fps,duration:doc.duration,width:doc.width,height:doc.height})
};

// Render through the existing isolated client. Never evaluate submitted code
// in the stage, and never copy project.source or arbitrary params to the result.
export async function bakeFrames(project,render,progress=()=>{}){
  validateProject(project);
  const {id,name,width,height,seed,duration}=project;
  const loop=!!project.loop;
  let fps=project.fps;
  while(fps>=1){
    const schedule=frameSchedule({...project,fps});
    const frames=[];
    let used=0,visible=false;
    for(const {time} of schedule){
      progress(frames.length+1,schedule.length,fps);
      const {frame,stats}=await render(project,time);
      if(frame.color.length!==width*height||frame.light.length!==width*height)throw Error('렌더링 결과 크기가 다릅니다.');
      const text=packFrame(frame);
      used+=text.length;
      if(used>FRAME_BUDGET)break;
      frames.push(text);
      visible||=!!(stats.colorPixels||stats.lightPixels);
    }
    if(frames.length===schedule.length){
      if(!visible)throw Error('보이는 프레임이 없습니다. 레이어와 재생 시간을 확인하세요.');
      return normalizeFrameSource({schema:FRAME_SCHEMA,id,name,width,height,seed,fps,duration,loop,
        frames,opacity:1,light:1});
    }
    if(fps<=1)break;
    fps=Math.max(1,Math.min(Math.floor(fps*.8),Math.floor(frames.length/duration)));
  }
  throw Error('렌더링 결과가 800 KiB를 넘습니다. 캔버스나 재생 시간을 줄여 주세요.');
}
