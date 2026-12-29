// Slow checks for the ground smoke shape. The regular test covers seeds 1–100.
//   node tools/audit-ground-smoke.mjs             default settings, seeds 1–1000
//   node tools/audit-ground-smoke.mjs --controls  every end of the controls on the widest seeds,
//                                                 then the widest settings on seeds 1–1000
// Every pixel counts, however faint, because a cut edge is straight even at low alpha.
import {availableParallelism} from 'node:os';
import {Worker,isMainThread,parentPort,workerData} from 'node:worker_threads';
import {createGuidedCue} from '../src/core/guided-authoring.js';
import {compileProject,renderProject} from '../src/core/runtime.js';
import {materialById,materialProject,restyle,styleOptions} from '../src/effects/stage-materials.js';

export const style='지면 연막';
const spec=materialById('part-smoke');
export function groundSmokeProject(seed,patch={}){
  const cue=createGuidedCue('part-smoke');
  cue.options={...restyle(spec,cue.options,style),...patch};
  return materialProject(cue,seed);
}
// Distances from the foot to the farthest pixel on each side, and any pixel
// that reaches the outermost row or column.
export function extent(project){
  const compiled=compileProject(project),{width:w,height:h}=project;
  const box={left:0,right:0,top:0,bottom:0,edge:0,frames:Math.ceil(project.duration*project.fps-1e-9)};
  for(let n=0;n<box.frames;n++){
    const {color}=renderProject(project,n/project.fps,{compiled,planesOnly:true}).frame;
    for(let i=0;i<color.length;i++){
      if(!(color[i]>>>24))continue;
      const x=i%w,y=(i-x)/w;
      if(x===0||y===0||x===w-1||y===h-1)box.edge++;
      box.left=Math.max(box.left,w/2-x);box.right=Math.max(box.right,x-w/2);
      box.top=Math.max(box.top,h/2-y);box.bottom=Math.max(box.bottom,y-h/2);
    }
  }
  return box;
}
const sides=['left','right','top','bottom'];
async function measure(jobs){
  const threads=Math.max(1,Math.min(10,Math.floor(availableParallelism()/3)));
  const lots=Array.from({length:threads},(_,i)=>jobs.filter((_,j)=>j%threads===i));
  const parts=await Promise.all(lots.filter(l=>l.length).map(jobs=>new Promise((resolve,reject)=>{
    const worker=new Worker(new URL(import.meta.url),{workerData:{groundSmokeJobs:jobs}});
    worker.once('message',resolve);worker.once('error',reject);
  })));
  return parts.flat();
}
function report(title,rows){
  const worst=Object.fromEntries(sides.map(k=>[k,rows.reduce((a,b)=>b[k]>a[k]?b:a)]));
  const cut=rows.filter(r=>r.edge);
  console.log(title,rows.length+'회',rows.reduce((n,r)=>n+r.frames,0)+'프레임','화면 끝에 닿은 재생 '+cut.length);
  for(const k of sides)console.log('  '+k,worst[k][k]+'px','시드 '+worst[k].seed,JSON.stringify(worst[k].patch));
  if(cut.length)process.exitCode=1;
  return worst;
}
if(!isMainThread&&workerData?.groundSmokeJobs){
  parentPort.postMessage(workerData.groundSmokeJobs.map(({seed,patch})=>
    ({seed,patch,...extent(groundSmokeProject(seed,patch))})));
}else if(process.argv[1]&&import.meta.url.endsWith('/'+process.argv[1].replaceAll('\\','/').split('/').pop())){
  const all=Array.from({length:1000},(_,i)=>i+1);
  if(!process.argv.includes('--controls')){
    report('기본 설정 · 시드 1~1000',await measure(all.map(seed=>({seed,patch:{}}))));
  }else{
    // The widest seeds at the default settings, two for each side.
    const seeds=process.argv.find(a=>a.startsWith('--seeds='))?.slice(8).split(',').map(Number);
    const rows=seeds?null:await measure(all.map(seed=>({seed,patch:{}})));
    const picked=seeds??[...new Set(sides.flatMap(k=>rows.toSorted((a,b)=>b[k]-a[k]).slice(0,2).map(r=>r.seed)))];
    const keys=['count','rise','spread','drift','turbulence','startSize'];
    let patches=[{}];
    for(const key of keys){
      const {min,max}=styleOptions(spec,style).find(o=>o.key===key);
      patches=patches.flatMap(p=>[{...p,[key]:min},{...p,[key]:max}]);
    }
    const worst=report('조절값 양끝 '+patches.length+'가지 · 시드 '+picked.join(', '),
      await measure(picked.flatMap(seed=>patches.map(patch=>({seed,patch})))));
    const widest=[...new Set(sides.map(k=>JSON.stringify(worst[k].patch)))].map(JSON.parse);
    for(const patch of process.argv.includes('--quick')?[]:widest)
      report('가장 넓은 조합 · 시드 1~1000',await measure(all.map(seed=>({seed,patch}))));
  }
}
