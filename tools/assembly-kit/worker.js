// One side of the trial page. It draws the pictures that are asked for, one at a time, and lets a newer wish go first. Each side of the
// comparison has a worker of its own and goes the same way: draw, put the figures between the planes, cut the empty border, colour.
import {frameToRGBA} from '../../src/core/runtime.js';
import {encodeAtlasPng} from '../../src/core/png.js';
import {sheetNote} from '../../src/core/sheet-size.js';
import {actors,crop,preview} from '../remaining-review/staging.js';
import {CONFIRMED} from './kit/recipes.js';
import {openSource,sheetOf,wholeOf} from './sources.js';

let run=0,source=null,scene=null,view={},want=[],busy=false;
// The pictures of this run that were sent and that the page had not yet got when it last asked. They are not drawn a second time.
let sent=[],seen=0;
const bodies=new Map(),turn=new MessageChannel();
const failed=(e,at)=>postMessage({type:'error',run:at,error:e?.message||String(e)});
turn.port1.onmessage=()=>{busy=false;next();};

async function sceneOf(stage){
  if(!stage)return null;
  const {effect,source}=CONFIRMED[stage],module=await import('../../upstream/src/fx/'+source+'.js');
  return {stage,a:{module,item:{key:effect,frames:Math.round(module.meta.duration*30)},seed:0}};
}
// The figures are the same whatever the seed of the fire is; they are kept for the frames that were shown.
function bodyAt(n){
  const key=scene.stage+view.figure+n;let b=bodies.get(key);
  if(!b){b=actors(scene.a,n,view.figure);if(bodies.size>256)bodies.clear();bodies.set(key,b);}
  return b;
}
function picture(n){
  const s=performance.now(),halves=source.halves(n),drawn=performance.now(),a={halves:()=>halves,render:()=>wholeOf(halves)};
  const f=crop(preview(a,n,scene&&view.figure?bodyAt(n):null)),rgba=frameToRGBA(f,view.light?'composite':'color',view.background??null);
  return {n,x:f.x,y:f.y,w:f.w,h:f.h,rgba,draw:drawn-s,all:performance.now()-s};
}
function next(){
  if(busy||!source||!want.length)return;
  busy=true;const n=want.shift(),at=run;
  try{const p=picture(n);postMessage({type:'picture',run:at,...p},[p.rgba.buffer]);sent.push(n);}catch(e){want=[];failed(e,at);}
  turn.port2.postMessage(0);
}
self.onmessage=async({data:m})=>{
  if(m.type==='want'){if(m.run===run){sent.splice(0,m.got-seen);seen=m.got;want=m.list.filter(n=>!sent.includes(n));next();}return;}
  if(m.type==='open'){
    run=m.run;source=null;want=[];sent=[];seen=0;
    try{
      const [s,c]=await Promise.all([openSource(m.job),m.view.figure?sceneOf(m.scene):null]);if(run!==m.run)return;
      source=s;scene=c;view=m.view;postMessage({type:'ready',run,W:s.W,H:s.H,frames:s.frames});
    }catch(e){failed(e,m.run);}
    return;
  }
  if(m.type==='export'){
    // Always without the figures and without a background.
    try{
      const s=await openSource(m.job);
      if(m.what==='frame'){
        const f=wholeOf(s.halves(m.n)),blob=await encodeAtlasPng({width:f.w,height:f.h,rgba:frameToRGBA(f,m.pass,null)});
        postMessage({type:'file',blob,note:f.w+'×'+f.h+'px, 배경이 투명한 원본 밀도 그림입니다.'});return;
      }
      const o=sheetOf(s,{id:m.id,seed:m.seed,pass:m.pass,file:m.file,agreed:m.agreed,assembly:m.job.document&&!m.job.only?m.job.document:null,step:(done,total)=>{if(done%8===0||done===total)postMessage({type:'progress',done,total});}});
      const blob=await encodeAtlasPng(o);
      postMessage({type:'file',blob,json:JSON.stringify(o.metadata,null,1),note:s.frames+'장 모두. '+sheetNote(o.report)+(s.length?.early.length?' F0보다 이른 '+s.length.early.map(e=>'「'+e.name+'」의 앞 '+-e.from+'장').join(', ')+'은 빠졌습니다.':'')});
    }catch(e){postMessage({type:'error',error:e?.message||String(e)});}
  }
};
