// Numbers of the original and every later version, on the same seeds and frames:
//   node tools/second-drafts.mjs bomb|blast|billow [first seed] [last seed]
// It only reads the drawings. Seeds are measured in several threads.
import {availableParallelism} from 'node:os';
import {Worker,isMainThread,parentPort,workerData} from 'node:worker_threads';
import {balance,canister,drawingsOf,ground,plate,smokeDrawing} from './smoke-masses/drawings.js';
import {billowDrawing,edition,loose,pieces,second,shape} from './billow/drawings.js';

const ink=f=>f.color.reduce((n,c)=>n+(c>>>24>0),0);
// The mean step in opacity between neighbouring cells: how hard the edges are.
const hardness=f=>{
  let sum=0,count=0;
  for(let i=1;i<f.color.length;i++){
    const [p,q]=[f.color[i-1]>>>24,f.color[i]>>>24];
    if(p||q){sum+=Math.abs(p-q);count++;}
  }
  return count?sum/count:0;
};
// Every second frame of four parts of the explosion's smoke: it opens, it lies
// on the floor, it leaves the floor, it fades.
const spans=[[20,30],[32,44],[46,52],[54,78]];
const measure={
  bomb(seed,version){
    const at=smokeDrawing('bomb','whole',seed,version),visible=canister(at);
    // The cloud is closed by frame 60.
    let n=60;
    while(n<140&&visible(n)<.5)n++;
    const row={'탄이 절반 보이는 번호':n};
    for(const n of [78,86,96,104])row['바닥 6칸 안 '+n+'번']=ground(at,at.read(n),6).cells;
    return row;
  },
  blast(seed,version){
    const at=smokeDrawing('blast','smoke',seed,version),row={};
    for(const [from,to] of spans){
      const label=from+'~'+to+'번',sums={};
      let count=0;
      for(let n=from;n<=to;n+=2){
        const f=at.read(n),{touch,low,share,centre}=balance(at,f),weak=Math.min(...touch),{dark,apart}=plate(at,f);
        count++;
        for(const [key,value] of Object.entries({
          ...to<54&&{'한쪽 바닥이 빈 장면 %':weak?0:100,'바닥에 닿지 않은 장면 %':touch[0]+touch[1]?0:100,
            '바닥 5줄에 닿은 칸':touch[0]+touch[1],'바닥 5줄의 약한 쪽 칸':weak,'바닥 20줄의 연기':low,
            '기둥 밑 짙은 칸':dark,'기둥과 끊긴 짙은 열':apart},
          '좌우 면적차 %':share*100,'가로 중심의 절대 편차':Math.abs(centre)
        }))sums[key]=(sums[key]??0)+value;
      }
      for(const key of Object.keys(sums))row[key+' '+label]=sums[key]/count;
    }
    const late=[56,60,64,68,72].map(n=>at.read(n));
    row['전체 연기 62번']=balance(at,at.read(62)).sum;
    row['이웃 칸의 불투명도 차 56~72번']=late.reduce((n,f)=>n+hardness(f)/5,0);
    return row;
  },
  billow(seed,version){
    const at=billowDrawing(seed,version),row={'떨어진 조각의 합':0,'6칸 이하 조각의 합':0};
    for(let n=4;n<at.length;n++){
      const f=at.read(n);
      row['떨어진 조각의 합']+=loose(f);
      row['6칸 이하 조각의 합']+=pieces(f).slice(1).filter(p=>p.size<=6).length;
      if([20,28,32].includes(n))row['너비 '+n+'번']=shape(f).width;
      if([28,32].includes(n))row['60칸 넘는 구멍이 있는 시드 % '+n+'번']=shape(f).hole>60?100:0;
      if([32,36].includes(n))row['넓이 '+n+'번']=ink(f);
    }
    return row;
  }
};
const names=name=>[undefined,...name==='billow'?[edition,second]:drawingsOf(name).slice(1)];

if(isMainThread){
  const [name,first=1,last=24]=process.argv.slice(2),seeds=[];
  if(!measure[name])throw Error('node tools/second-drafts.mjs bomb|blast|billow [first seed] [last seed]');
  for(let seed=Number(first);seed<=Number(last);seed++)seeds.push(seed);
  const titles=names(name).map((id,v)=>v?v+'차':'원본');
  // One version of one seed at a time, spread evenly.
  const jobs=seeds.flatMap(seed=>titles.map((_,v)=>[seed,v]));
  const threads=Math.min(jobs.length,Math.max(1,Math.floor(availableParallelism()/2)),14);
  const parts=await Promise.all(Array.from({length:threads},(_,k)=>new Promise((done,failed)=>{
    const worker=new Worker(new URL(import.meta.url),{workerData:{name,jobs:jobs.filter((_,i)=>i%threads===k)}});
    worker.on('message',done).on('error',failed);
  })));
  const rows=seeds.map(seed=>({seed,found:[]}));
  for(const {seed,v,row} of parts.flat())rows[seeds.indexOf(seed)].found[v]=row;
  const mean=(v,key)=>rows.reduce((n,r)=>n+r.found[v][key],0)/rows.length,keys=Object.keys(rows[0].found[0]);
  console.log(name+', 시드 '+first+'~'+last+' ('+rows.length+'개)의 평균');
  console.table(Object.fromEntries(keys.map(key=>[key,Object.fromEntries(titles.map((title,v)=>[title,Number(mean(v,key).toFixed(1))]))])));
  for(let v=3;v<titles.length;v++){
    // Seed by seed, from the version before: which way each number went.
    console.log('시드별 '+titles[v-1]+'와 '+titles[v]+'의 비교 (시드 수)');
    console.table(Object.fromEntries(keys.map(key=>{
      const moves=rows.map(r=>r.found[v][key]-r.found[v-1][key]);
      return [key,{'줄어듦':moves.filter(n=>n<-1e-9).length,'같음':moves.filter(n=>Math.abs(n)<=1e-9).length,'늘어남':moves.filter(n=>n>1e-9).length}];
    })));
  }
  const key={bomb:'탄이 절반 보이는 번호',blast:'가로 중심의 절대 편차 32~44번',billow:'너비 20번'}[name];
  console.log('시드별 '+key+' ('+titles.join('/')+')');
  console.log(rows.map(r=>r.seed+': '+r.found.map(f=>Number(f[key].toFixed(1))).join('/')).join('\n'));
}else{
  const {name,jobs}=workerData;
  parentPort.postMessage(jobs.map(([seed,v])=>({seed,v,row:measure[name](seed,names(name)[v])})));
}
