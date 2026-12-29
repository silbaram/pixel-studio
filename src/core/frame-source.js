import {LIMITS,SCHEMA,validateProject} from './runtime.js';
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

// A picture that had already lost something begins with a packet that repeats its word once. The packer never writes one, and every
// reader takes it, so a row that remembers what it lost opens in a Studio that knows nothing of it and still remembers it on the way
// back. In the first of these pictures the names of the layers follow, one cell for a bit: repeated once if it is set, literal if not.
function mark(text,bits){
  const s=atob(text),packet=(n,repeat)=>String.fromCharCode(n&255,(n>>>8)|repeat);
  let out='',pos=0,n=0,repeat=0;
  for(const bit of bits){
    if(!n){n=s.charCodeAt(pos)|(s.charCodeAt(pos+1)&127)<<8;repeat=s.charCodeAt(pos+1)&128;pos+=2;}
    out+=packet(1,bit?128:0)+s.slice(pos,pos+4);
    n--;
    if(!repeat||!n)pos+=4;
  }
  return btoa(out+(n?packet(n,repeat):'')+s.slice(pos));
}
const marked=text=>/^AY[A-D]/.test(text);
// The mark, a set bit, 16 bits of length and the names as JSON. Long names are shortened: they stay small beside the pictures.
const HEAD=18,NAME_BYTES=512;
const bitsOf=(value,count)=>Array.from({length:count},(_,i)=>value>>>i&1);
function lossBits(names,cells){
  const room=Math.min(NAME_BYTES,(cells-HEAD)>>3),list=names.slice(0,16).map(name=>[...name]);
  let data;
  while((data=new TextEncoder().encode(JSON.stringify(list.map(name=>name.join(''))))).length>room){
    const longest=list.reduce((a,b)=>b.length>a.length?b:a,[]);
    if(longest.length<3)return [1];
    longest.splice(-2,2,'…');
  }
  return [1,1,...bitsOf(data.length,16),...[...data].flatMap(byte=>bitsOf(byte,8))];
}
// null if they are not there. The picture is whole without them, so damaged ones are no error.
function namesIn(text){
  const read=cells=>{
    const s=atob(text.slice(0,cells*8));
    if(s.length<cells*6)return null;
    const bits=[];
    for(let at=0;at<cells*6;at+=6){if(s.charCodeAt(at)!==1||s.charCodeAt(at+1)&127)return null;bits.push(s.charCodeAt(at+1)>>>7);}
    return bits;
  };
  const number=(bits,at,count)=>bits.slice(at,at+count).reduce((v,bit,i)=>v|bit<<i,0);
  const head=read(HEAD);
  if(!head?.[1])return null;
  const length=number(head,2,16),bits=length<=NAME_BYTES&&read(HEAD+length*8);
  if(!bits)return null;
  try{
    const names=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(Uint8Array.from({length},(_,i)=>number(bits,HEAD+i*8,8))));
    return Array.isArray(names)&&names.length<=16&&names.every(name=>typeof name==='string')?names:null;
  }catch{return null;}
}
/** What was lost before the pictures of a row were taken: in which of them, and from which layers, or null if that is not told.
 *  A row that remembers nothing may still have lost something: those that were joined before this was looked at do not tell. */
export function lossOf({frames,cut}){
  if(cut)return cut;
  const lost=frames.flatMap((text,i)=>marked(text)?[i]:[]);
  return lost.length?{frames:lost,from:namesIn(frames[lost[0]])}:undefined;
}
// For a short time the record was a field of its own, and a recipe has no place for it.
const framesOf=({frames,cut,width,height})=>cut?frames.map((text,i)=>i===cut.frames[0]?mark(text,lossBits(cut.from,width*height)):cut.frames.includes(i)?mark(text,[1]):text):frames;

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

const fields=['schema','name','id','width','height','seed','fps','duration','loop','frames','opacity','light','cut'];
// `cut` is what `lossOf` tells, as rows had it for a short time. Earlier versions do not open those.
function validateCut(cut,count){
  if(cut===undefined)return;
  const {frames,from,...rest}=cut??{};
  if(!Array.isArray(frames)||!frames.length||frames.some((n,i)=>!Number.isInteger(n)||n<0||n>=count||i&&n<=frames[i-1])||
    !Array.isArray(from)||from.length>16||from.some(name=>typeof name!=='string'||name.length>120)||Object.keys(rest).length)
    throw Error('프레임 원본의 잘림 기록을 확인하세요.');
}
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
  validateCut(doc.cut,frames.length);
  let bytes=0;
  for(const text of frames){
    if(typeof text!=='string'||(bytes+=text.length)>FRAME_BUDGET||!text.length||
      text.length%4!==0||/[^A-Za-z0-9+/=]/.test(text))throw Error('프레임 형식이나 크기를 확인하세요.');
    unpackFrame(text,width*height);
  }
  project.params.frames=framesOf(doc);
  return project;
}

/** The pictures of a row as a recipe carries them, or null if the project is no row. The code of rows is the same in every version. */
export const recipeRow=project=>project.source===source?{schema:FRAME_SCHEMA,width:project.width,height:project.height,frames:project.params.frames}:null;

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
// `lost` of a rendered picture is the names of the layers it already misses something of, if it does.
export async function bakeFrames(project,render,progress=()=>{}){
  validateProject(project);
  const {id,name,width,height,seed,duration}=project;
  const loop=!!project.loop;
  let fps=project.fps;
  // The result is a source of its own, with the limit of every other one.
  while(Math.ceil(duration*fps-1e-9)>LIMITS.frames)fps--;
  while(fps>=1){
    const schedule=frameSchedule({...project,fps,sheetFrames:undefined});
    const frames=[];
    let used=0,visible=false,told=false;
    for(const {time} of schedule){
      progress(frames.length+1,schedule.length,fps);
      const {frame,stats,lost}=await render(project,time);
      if(frame.color.length!==width*height||frame.light.length!==width*height)throw Error('렌더링 결과 크기가 다릅니다.');
      let text=packFrame(frame);
      if(lost){text=mark(text,told?[1]:lossBits(lost,width*height));told=true;}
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
