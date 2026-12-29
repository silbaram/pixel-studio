// The original colours of the preset next to the ones under review, on every
// frame of every seed and in all three drawings of the smoke:
//   node tools/ash-column/report.mjs [first seed] [last seed]
//   node tools/ash-column/report.mjs --sheet <file.png> [seed] [frame,frame…]
import {writeFileSync} from 'node:fs';
import {availableParallelism} from 'node:os';
import {Worker,isMainThread,parentPort,workerData} from 'node:worker_threads';
import {fx} from '../../src/core/runtime.js';
import {composite} from '../../upstream/src/core/fx.js';
import {encodePNG} from '../png.mjs';
import {backs,candidate,columnDrawing,differ,editions,length,look,original} from './drawings.js';

const presets=[original,candidate],names=Object.keys(backs),labels={dark:'어두운 배경',bright:'밝은 배경'};
function measure({seed,edition}){
  const drawings=presets.map(p=>columnDrawing(seed,p,{edition})),rows=[];
  let shape=0;
  for(let n=0;n<length;n++){
    const frames=drawings.map(d=>{const f=d.read(n);return {w:f.w,h:f.h,color:f.color.slice()};});
    shape+=differ(...frames).shape;
    rows.push(frames.map(f=>Object.fromEntries(names.map(back=>[back,look(f,back)]))));
  }
  return {seed,edition,shape,rows};
}
if(!isMainThread)parentPort.postMessage(workerData.ashColumnJobs.map(measure));
else if(process.argv[2]==='--sheet')sheet(...process.argv.slice(3));
else await report(...process.argv.slice(2).map(Number));

async function report(first=1,last=24){
  const jobs=[];
  for(let seed=first;seed<=last;seed++)for(const edition of Object.keys(editions))jobs.push({seed,edition});
  const threads=Math.min(jobs.length,Math.max(1,Math.floor(availableParallelism()/2)),12);
  const all=(await Promise.all(Array.from({length:threads},(_,k)=>new Promise((done,failed)=>{
    new Worker(new URL(import.meta.url),{workerData:{ashColumnJobs:jobs.filter((_,i)=>i%threads===k)}}).on('message',done).on('error',failed);
  })))).flat();
  for(const [edition,title] of Object.entries(editions)){
    const found=all.filter(r=>r.edition===edition),table={};
    const scenes=found.flatMap(r=>r.rows.map((pair,n)=>({seed:r.seed,n,pair}))),mean=list=>list.reduce((a,b)=>a+b,0)/list.length;
    // While the smoke is there: before F4 it is a few cells, after F36 fragments.
    const body=scenes.filter(s=>s.n>=4&&s.n<=36);
    console.log('\n'+title+' · 시드 '+first+'~'+last+', '+scenes.length+'장. 모양이 다른 칸 '+found.reduce((a,r)=>a+r.shape,0)+'개');
    table['노란 면 % · 4~36번']=presets.map((_,v)=>mean(body.map(s=>s.pair[v].dark.yellow)));
    for(const back of names){
      table['명암 · '+labels[back]]=presets.map((_,v)=>mean(body.map(s=>s.pair[v][back].shade)));
      table['묻힌 윤곽 % · '+labels[back]]=presets.map((_,v)=>mean(body.map(s=>s.pair[v][back].lost)));
      // The last frame with at least 20 cells that can be told from the background.
      table['마지막으로 보이는 번호 · '+labels[back]]=presets.map((_,v)=>mean(found.map(r=>r.rows.findLastIndex(pair=>pair[v][back].seen>=20))));
    }
    console.table(Object.fromEntries(Object.entries(table).map(([key,row])=>[key,{'원본':+row[0].toFixed(1),'회색 윗면':+row[1].toFixed(1)}])));
    for(const back of names){
      const change=s=>s.pair[1][back].seen/s.pair[0][back].seen,seen=body.filter(s=>s.pair[0][back].seen);
      const list=scenes.filter(s=>s.pair[0][back].seen>=20).sort((a,b)=>change(a)-change(b)).slice(0,4);
      console.log(labels[back]+'에서 원본보다 보이는 칸이 적은 장 '+seen.filter(s=>change(s)<.995).length+' / '+seen.length+'. 가장 불리한 장 '+
        list.map(s=>s.seed+'의 '+s.n+'번 '+s.pair[0][back].seen+'→'+s.pair[1][back].seen+'칸').join(', '));
      const lost=[...body].sort((a,b)=>(b.pair[1][back].lost-b.pair[0][back].lost)-(a.pair[1][back].lost-a.pair[0][back].lost)).slice(0,4);
      console.log('  묻힌 윤곽이 가장 많이 는 장 '+lost.map(s=>s.seed+'의 '+s.n+'번 '+s.pair.map(p=>p[back].lost.toFixed(0)).join('→')+'%').join(', '));
    }
  }
}
// Rows: original and candidate on the dark, then on the bright background.
function sheet(file,seed='5',list='4,13,22,33,42'){
  if(!file)throw Error('저장할 PNG 경로를 적어 주세요.');
  const at={left:70,top:12,w:116,h:100},zoom=2,cw=at.w*zoom+3,ch=at.h*zoom+3,columns=list.split(',').map(Number);
  const w=columns.length*cw,h=4*ch,out=new Uint8ClampedArray(w*h*4),pixels=new Uint32Array(out.buffer).fill(0xff6a6a6a);
  let row=0;
  for(const back of names)for(const preset of presets){
    const drawing=columnDrawing(Number(seed),preset);
    columns.forEach((n,column)=>{
      const f=drawing.read(n),image=new Uint8ClampedArray(f.w*f.h*4);
      composite(f,image,fx.hex(backs[back]),1);
      const from=new Uint32Array(image.buffer);
      for(let y=0;y<at.h*zoom;y++)for(let x=0;x<at.w*zoom;x++)
        pixels[(row*ch+y)*w+column*cw+x]=from[(Math.floor(y/zoom)+at.top)*f.w+Math.floor(x/zoom)+at.left];
    });
    row++;
  }
  writeFileSync(file,encodePNG(w,h,out));
  console.log(file,w+'×'+h);
}
