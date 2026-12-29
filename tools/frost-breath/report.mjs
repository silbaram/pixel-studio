// The numbers behind the comparison of the frost breath, on every frame:
//   node tools/frost-breath/report.mjs [first seed] [last seed]
// It only reads the drawings. Seeds are measured in several threads.
import {availableParallelism} from 'node:os';
import {Worker,isMainThread,parentPort,workerData} from 'node:worker_threads';
import {breathCause,causes,clarity,length,shine,strands} from './drawings.js';

const names={none:'원본',light:'빛만',colour:'색만',both:'둘 다'},ids=Object.keys(causes);
const views=[['밝은 배경, 빛 켬','bright',1],['밝은 배경, 빛 끔','bright',0],['어두운 배경, 빛 켬','dark',1],['어두운 배경, 빛 끔','dark',0]];
function measure(seed){
  const drawings=ids.map(id=>breathCause(id,seed)),frames=[];
  for(let n=0;n<length;n++){
    const places=strands(seed,n);
    frames.push(drawings.map(d=>{
      const f=d.read(n),row={};
      for(const [title,back,light] of views){
        const {apart,lost,white}=clarity(d,f,back,light,places);
        row['갈래와 틈의 차이 · '+title]=apart;
        if(back==='bright'){row['묻힌 갈래 % · '+title]=lost;row['거의 흰 갈래 % · '+title]=white;}
      }
      row['어두운 배경의 밝기']=shine(f);
      return row;
    }));
  }
  return {seed,frames};
}

if(isMainThread){
  const [first=1,last=24]=process.argv.slice(2).map(Number),seeds=Array.from({length:last-first+1},(_,i)=>first+i);
  const threads=Math.min(seeds.length,Math.max(1,Math.floor(availableParallelism()/2)),14);
  const rows=(await Promise.all(Array.from({length:threads},(_,k)=>new Promise((done,failed)=>{
    new Worker(new URL(import.meta.url),{workerData:seeds.filter((_,i)=>i%threads===k)}).on('message',done).on('error',failed);
  })))).flat().sort((a,b)=>a.seed-b.seed);
  const all=rows.flatMap(r=>r.frames.map((found,n)=>({seed:r.seed,n,found}))),keys=Object.keys(all[0].found[0]);
  const mean=(v,key,list=all)=>list.reduce((sum,f)=>sum+f.found[v][key],0)/list.length;
  console.log('시드 '+first+'~'+last+', '+all.length+'장의 평균');
  console.table(Object.fromEntries(keys.map(key=>[key,Object.fromEntries(ids.map((id,v)=>[names[id],Number(mean(v,key).toFixed(1))]))])));
  const [on,off,dark]=[0,1,2].map(i=>'갈래와 틈의 차이 · '+views[i][0]),change=(f,key)=>f.found[3][key]-f.found[0][key];
  for(const key of [on,off,dark,'어두운 배경의 밝기']){
    const least=[...all].sort((a,b)=>change(a,key)-change(b,key)).slice(0,5),worse=all.filter(f=>change(f,key)<0);
    const seedsWorse=rows.filter(r=>mean(3,key,all.filter(f=>f.seed===r.seed))<mean(0,key,all.filter(f=>f.seed===r.seed)));
    console.log(key+': 원본보다 낮은 장 '+worse.length+'개, 평균이 낮은 시드 '+seedsWorse.length+'개. 가장 불리한 장 '+
      least.map(f=>f.seed+'의 '+f.n+'번 '+f.found[0][key].toFixed(0)+'→'+f.found[3][key].toFixed(0)).join(', '));
  }
  const left=[...all].sort((a,b)=>b.found[3]['묻힌 갈래 % · '+views[0][0]]-a.found[3]['묻힌 갈래 % · '+views[0][0]]).slice(0,8);
  console.log('개선안에서 가장 많이 묻힌 장: '+left.map(f=>f.seed+'의 '+f.n+'번 '+[0,3].map(v=>f.found[v]['묻힌 갈래 % · '+views[0][0]].toFixed(0)+'%').join('→')).join(', '));
}else parentPort.postMessage(workerData.map(measure));
