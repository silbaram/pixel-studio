// The numbers behind the two comparisons, on every frame of every seed:
//   node tools/shot-dirt/report.mjs shot|dirt [first seed] [last seed]
//   node tools/shot-dirt/report.mjs --sheet <file.png> shot|dirt <layer|whole> <seed,seed…> <frame,frame…>
// It only reads the drawings. Seeds are measured in several threads.
import {writeFileSync} from 'node:fs';
import {availableParallelism} from 'node:os';
import {Worker,isMainThread,parentPort,workerData} from 'node:worker_threads';
import {encodePNG} from '../png.mjs';
import {gunShot} from '../../src/effects/material-parts/editions.js';
import {backs,buried,effects,footing,packed,picture,room,round,shotDrawing,stands} from './drawings.js';

const copy=f=>({w:f.w,h:f.h,color:f.color.slice(),light:f.light.slice()});
const area=f=>f.color.reduce((n,v)=>n+(v>>>24>=20),0);
function measure({name,seed}){
  const {length,forms}=effects[name],lone=Object.keys(effects[name].kinds)[0],own=forms.map(form=>shotDrawing(name,lone,seed,form));
  const whole=name==='shot'?forms.map(form=>shotDrawing(name,'whole',seed,form)):[],at=name==='shot'&&gunShot({seed,height:12}),frames=[];
  for(let n=0;n<length;n++){
    const drawn=own.map(d=>copy(d.read(n))),all=whole.map(d=>copy(d.read(n))),row={};
    row.area=drawn.map(area);
    // The outline search is slow, and neighbouring frames look alike.
    if(n%4===0)row.round=drawn.map(f=>round(f));
    if(name==='shot'){
      row.lost=room(own[0],drawn[0],own[1],drawn[1]);
      row.lostWhole=room(whole[0],all[0],whole[1],all[1]);
      row.beyond=room(own[0],drawn[0],own[2],drawn[2]).outside;
      row.top=[1,2].map(i=>{const k=drawn[i].color.findIndex(v=>v>>>24);return k<0?null:Math.floor(k/drawn[i].w)-own[i].y;});
      row.buried=drawn.map(f=>buried(f,'bright'));
      const {x,y,out}=at(n).ball;
      if(n>=3&&!out)row.ball=Object.fromEntries(Object.keys(backs).map(back=>[back,all.map((f,i)=>stands(f,whole[i].x+x,whole[i].y+y,back))]));
    }else row.foot=drawn.map((f,i)=>footing(own[i],f));
    frames.push(row);
  }
  return {seed,frames};
}
if(!isMainThread)parentPort.postMessage(workerData.shotDirtJobs.map(measure));
else if(process.argv[2]==='--sheet')sheet(...process.argv.slice(3));
else await report(process.argv[2]??'shot',...process.argv.slice(3).map(Number));

async function report(name,first=1,last=24){
  const jobs=Array.from({length:last-first+1},(_,i)=>({name,seed:first+i})),threads=Math.min(jobs.length,Math.max(1,Math.floor(availableParallelism()/2)),12);
  const all=(await Promise.all(Array.from({length:threads},(_,k)=>new Promise((done,failed)=>{
    new Worker(new URL(import.meta.url),{workerData:{shotDirtJobs:jobs.filter((_,i)=>i%threads===k)}}).on('message',done).on('error',failed);
  })))).flat().sort((a,b)=>a.seed-b.seed);
  const {forms,title:chosen}=effects[name],titles={original:'원본',margin:'여백만',candidate:chosen},scenes=all.flatMap(r=>r.frames.map((row,n)=>({seed:r.seed,n,row})));
  const mean=list=>list.length?list.reduce((a,b)=>a+b,0)/list.length:0,table={},add=(title,read)=>{table[title]=Object.fromEntries(forms.map((f,i)=>[titles[f],+read(i).toFixed(1)]));};
  const from=name==='shot'?20:12,to=name==='shot'?80:60,body=scenes.filter(s=>s.n>=from&&s.n<=to),rounds=body.filter(s=>s.row.round),span=' · '+from+'~'+to+'번';
  console.log(name+', 시드 '+first+'~'+last+', '+scenes.length+'장');
  add('원호로 된 윤곽 %'+span,i=>mean(rounds.map(s=>s.row.round[i])));
  add('차지하는 칸'+span,i=>mean(body.map(s=>s.row.area[i])));
  add('마지막으로 20칸이 남은 번호',i=>mean(all.map(r=>r.frames.findLastIndex(row=>row.area[i]>=20))));
  const worst=(list,read,count=5)=>[...list].sort((a,b)=>read(b)-read(a)).slice(0,count).map(s=>s.seed+'의 '+s.n+'번 '+read(s).toFixed(0)).join(', ');
  const c=forms.length-1;
  if(name==='shot'){
    add('밝은 배경에서 묻힌 윤곽 %'+span,i=>mean(body.map(s=>s.row.buried[i])));
    const flight=scenes.filter(s=>s.row.ball);
    for(const [back,title] of [['dark','어두운'],['bright','밝은']])add('탄과 '+title+' 배경의 차이',i=>mean(flight.map(s=>s.row.ball[back][i])));
    add('나는 동안의 구름 칸',i=>mean(flight.map(s=>s.row.area[i])));
    console.table(table);
    for(const [key,title] of [['lost','구름 단독'],['lostWhole','전체 효과']]){
      const cut=scenes.filter(s=>s.row[key].outside),seeds=new Set(cut.map(s=>s.seed));
      console.log(title+': 원본에서 잘린 장 '+cut.length+', 시드 '+seeds.size+'개. 원본 틀 안에서 여백만 넓힌 그림과 다른 칸 '+scenes.reduce((a,s)=>a+s.row[key].differ,0)+
        '. 가장 많이 잘린 장 '+worst(cut,s=>s.row[key].outside));
    }
    const reach=i=>Math.min(...scenes.map(s=>s.row.top[i]??0));
    console.log('가장 높은 줄: 여백만 '+reach(0)+', '+chosen+' '+reach(1)+' (틀 위쪽 -150). '+chosen+'이 원본 틀 밖에 그린 장 '+scenes.filter(s=>s.row.beyond).length);
    console.log(chosen+'에서 묻힌 윤곽이 많은 장 '+worst(body,s=>s.row.buried[c]));
    console.log(chosen+'의 탄이 밝은 배경에서 가장 약한 장 '+worst(flight,s=>-s.row.ball.bright[c]).replaceAll('-','')+' · 어두운 배경 '+worst(flight,s=>-s.row.ball.dark[c]).replaceAll('-',''));
  }else{
    const link=scenes.filter(s=>s.n>=25&&s.n<=43);
    add('바닥과 가운데 먼지 사이 빈 줄 · 25~43번',i=>mean(link.map(s=>s.row.foot[i].gap)));
    add('바닥에 닿은 열 / 48 · 25~43번',i=>mean(link.map(s=>s.row.foot[i].columns)));
    add('떨어진 장 % · 25~43번',i=>100*mean(link.map(s=>+(s.row.foot[i].gap>=4))));
    console.table(table);
    console.log(chosen+'가 바닥에서 가장 뜬 장 '+worst(link,s=>s.row.foot[1].gap)+' · 닿은 열이 가장 적은 장 '+worst(link,s=>-s.row.foot[1].columns).replaceAll('-',''));
    console.log('원본보다 넓게 덮는 장 '+worst(body,s=>s.row.area[1]/s.row.area[0]*100)+' %');
  }
  console.log(chosen+'에서 원호가 많은 장 '+worst(rounds,s=>s.row.round[c]));
}
// One row per seed, form and background, one column per frame.
function sheet(file,name,kind,seeds,list){
  const {forms}=effects[name],frames=list.split(',').map(Number),rows=[];
  for(const seed of seeds.split(',').map(Number))for(const back of Object.keys(backs))for(const form of forms)rows.push({back,d:shotDrawing(name,kind,seed,form)});
  const [left,top,w,h]=name==='shot'?[48,154,208,170]:[130,198,260,212],W=(w+2)*frames.length,H=(h+2)*rows.length,out=new Uint32Array(W*H).fill(0xff646464);
  rows.forEach(({back,d},r)=>frames.forEach((n,column)=>{
    const f=copy(d.read(n)),cells=new Uint32Array(picture(f,back).buffer),ground=packed(backs[back]);
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){
      const u=x-left+d.x,v=y-top+d.y,inside=u>=0&&v>=0&&u<f.w&&v<f.h;
      out[(r*(h+2)+y)*W+column*(w+2)+x]=inside?cells[v*f.w+u]:ground;
    }
  }));
  writeFileSync(file,encodePNG(W,H,new Uint8ClampedArray(out.buffer)));
  console.log(file+' '+W+'×'+H);
}
