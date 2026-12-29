// Two measurements behind the judgement of the ground smoke shape. Neither is a pass mark.
//   node qa/ground-smoke-range.mjs         each control setting against the default drawing
//   node qa/ground-smoke-range.mjs --hits  height and angle of the hit the practice field sends
// The band is the lowest to highest value of the default over seeds 1–100. A setting is
// listed with the share of seeds 1–40 that stay inside it, and with its own median.
import {availableParallelism} from 'node:os';
import {Worker,isMainThread,parentPort,workerData} from 'node:worker_threads';
import {compileProject,renderProject} from '../src/core/runtime.js';
import {groundSmokeProject} from '../tools/audit-ground-smoke.mjs';

const settings={
  '기본':{},
  '수 11':{count:11},'수 10':{count:10},'수 9':{count:9},'수 6':{count:6},
  '상승 24':{rise:24},'상승 32':{rise:32},'상승 36':{rise:36},'상승 44':{rise:44},
  '퍼짐 60':{spread:60},'퍼짐 80':{spread:80},'퍼짐 85':{spread:85},'퍼짐 90':{spread:90},
  '바람 -32':{drift:-32},'바람 32':{drift:32},'흔들림 7':{turbulence:7},'흔들림 14':{turbulence:14},
  '크기 2':{startSize:2},'크기 14':{startSize:14},'수명 20':{lifetime:20},'수명 50':{lifetime:50},'수명 75':{lifetime:75},
  '90 · 36':{spread:90,rise:36},'90 · 44':{spread:90,rise:44},'90 · 바람 32 · 흔들림 7':{spread:90,drift:32,turbulence:7},
  '85 · 44 · 수 11':{spread:85,rise:44,count:11},
  '60 · 44 · 수 6':{spread:60,rise:44,count:6},'60 · 24 · 수 6':{spread:60,rise:24,count:6},
  '44 · 바람 32 · 흔들림 14 · 크기 14':{rise:44,drift:32,turbulence:14,startSize:14}
};

function describe({seed,patch}){
  const project=groundSmokeProject(seed,patch),compiled=compileProject(project),life=(patch.lifetime??100)/100;
  // Frames are counted on the default clock, so a shorter lifetime is read at the same stage.
  const read=n=>{
    const {color}=renderProject(project,n*life/30,{compiled,planesOnly:true}).frame,columns=new Map();
    let area=0,left=999,right=-999,top=999,bottom=-999;
    for(let i=0;i<color.length;i++){
      const alpha=color[i]>>>24;
      if(!alpha)continue;
      const x=(i&255)-128,y=(i>>8)-128;
      area++;left=Math.min(left,x);right=Math.max(right,x);top=Math.min(top,y);bottom=Math.max(bottom,y);
      if(alpha>=128)columns.set(x,Math.max(columns.get(x)??-999,-y));
    }
    return {area,width:area?right-left+1:0,height:-top,bottom,columns};
  };
  const full=read(16),xs=[...full.columns.keys()].sort((a,b)=>a-b);
  const height=q=>full.columns.get(xs[Math.round(q*(xs.length-1))]);
  let foot=0;
  for(let n=2;n<=16;n++)foot=Math.max(foot,Math.abs(read(n).bottom));
  const [w4,w12,w20]=[4,12,20].map(n=>read(n).width);
  return [
    full.height/full.width,
    (height(.12)+height(.88))/2/Math.max(...full.columns.values()),
    (w20-w12)/(w12-w4),
    foot,
    -read(24).bottom,
    100*(1-read(36).area/read(28).area)
  ];
}
const labels=['높이/폭 16번','어깨/봉우리 16번','뒤 8장/앞 8장의 폭 증가','발밑 오차 2~16번','떠오른 높이 24번','28~36번 면적 감소%'];

async function range(){
  const jobs=Object.entries(settings).flatMap(([name,patch])=>
    Array.from({length:name==='기본'?100:40},(_,i)=>({name,patch,seed:i+1})));
  const threads=Math.max(1,Math.min(10,Math.floor(availableParallelism()/3)));
  const rows=(await Promise.all(Array.from({length:threads},(_,k)=>new Promise((resolve,reject)=>{
    const worker=new Worker(new URL(import.meta.url),{workerData:jobs.filter((_,i)=>i%threads===k)});
    worker.once('message',resolve);worker.once('error',reject);
  })))).flat();
  const column=(name,k)=>rows.filter(r=>r.name===name).map(r=>r.values[k]).sort((a,b)=>a-b);
  const bands=labels.map((_,k)=>{const v=column('기본',k);return [v[0],v.at(-1)];});
  labels.forEach((label,k)=>console.log(label+': '+bands[k].map(v=>v.toFixed(2)).join(' ~ ')));
  console.log('\n설정 | '+labels.join(' | '));
  for(const name of Object.keys(settings))console.log(name+' | '+labels.map((_,k)=>{
    const v=column(name,k),inside=v.filter(x=>x>=bands[k][0]-1e-9&&x<=bands[k][1]+1e-9).length;
    return Math.round(100*inside/v.length)+'% ('+v[v.length>>1].toFixed(2)+')';
  }).join(' | '));
}

async function hits(){
  const {prepareStage,castSequence}=await import('../studio/combat/stage-playback.js');
  const {createEasyDocument}=await import('../studio/easy/easy-model.js');
  // Same points as studio/combat/game.js. The stand under the target ends at y+18.
  const origin={x:65,y:139},target={x:338,y:139},radius=13,floor=target.y+18;
  for(const [name,path,dy] of [['직선 · 중앙 조준',null,0],['직선 · 10px 위 조준',null,-10],['직선 · 10px 아래 조준',null,10],['곡선','curve',0],['유도','follow',0]]){
    const doc=createEasyDocument();
    if(path)doc.flight={path,count:1,interval:.18,links:0};
    const run=castSequence(prepareStage(doc),1,origin,{x:target.x,y:target.y+dy},target,radius,path?{targets:()=>[target]}:{});
    const {x,y,angle}=run.events.find(e=>e.event.type==='contact').event;
    console.log(name+' | x '+x.toFixed(1)+' | y '+y.toFixed(1)+' | '+angle.toFixed(1)+'° | 바닥까지 '+(floor-y).toFixed(1)+'px');
  }
}

if(!isMainThread)parentPort.postMessage(workerData.map(job=>({name:job.name,values:describe(job)})));
else if(process.argv.includes('--hits'))await hits();
else await range();
