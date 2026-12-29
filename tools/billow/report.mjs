// What changed in the shape and what stayed, in numbers, and the still sheet
// used in the record. Reads the product's own drawings.
//   node tools/billow/report.mjs [last seed]
//   node tools/billow/report.mjs --edges [last seed]     cut or left-over pixels, every end of the controls
//   node tools/billow/report.mjs --sheet <file.png> [seed]
import {writeFileSync} from 'node:fs';
import {availableParallelism} from 'node:os';
import {Worker,isMainThread,parentPort,workerData} from 'node:worker_threads';
import {createCatalogCueProject} from '../../src/core/guided-authoring.js';
import {compileProject,renderProject} from '../../src/core/runtime.js';
import {composite} from '../../upstream/src/core/fx.js';
import {encodePNG} from '../png.mjs';
import {billowCue,billowDrawing,center,edition,length,pieces,seeds,shown} from './drawings.js';

const versions=[undefined,edition],names=['원본','크고 작은 말림'],args=process.argv.slice(2);
const whole=(value,fallback)=>{
  const n=value===undefined?fallback:Number(value);
  if(!Number.isInteger(n)||n<0||n>999999)throw Error('시드는 0~999999의 정수입니다.');
  return n;
};
const luminance=v=>.2126*(v&255)+.7152*(v>>>8&255)+.0722*(v>>>16&255);
if(!isMainThread)parentPort.postMessage(versions.map(v=>reach(v,workerData.billowJobs)));
else if(args[0]==='--sheet'){
  if(!args[1])throw Error('저장할 PNG 경로를 적어 주세요.');
  sheet(args[1],whole(args[2],5));
}else if(args[0]==='--edges')await edges(whole(args[1],200));
else measure(whole(args[0],100));

function measure(last){
  const frames=[4,8,11,16,20,22,24,28,32,36],keys={
    '면적':'px','본체 폭':'px','본체 윗면':'px','밝은 면':'%','떨어진 조각':'개','떨어진 면적':'px'};
  const sums=versions.map(()=>frames.map(()=>Object.fromEntries(Object.keys(keys).map(k=>[k,0]))));
  let dotted=[0,0];
  for(let seed=1;seed<=last;seed++)versions.forEach((version,v)=>{
    const drawing=billowDrawing(seed,version);
    frames.forEach((n,i)=>{
      const frame=drawing.read(n),[body,...rest]=pieces(frame),row=sums[v][i];
      let area=0,bright=0;
      for(const c of frame.color)if(c>>>24){area++;bright+=luminance(c)>=180;}
      row['면적']+=area;row['밝은 면']+=100*bright/area;
      row['본체 폭']+=body.right-body.left+1;row['본체 윗면']+=center.y-body.top;
      row['떨어진 조각']+=rest.length;row['떨어진 면적']+=rest.reduce((sum,p)=>sum+p.size,0);
      if(n>=11&&n<=22&&rest.length)dotted[v]++;
    });
  });
  console.log('기본 설정, 시드 1~'+last+'의 평균. 원본 → 크고 작은 말림');
  console.log(['프레임',...Object.entries(keys).map(([k,unit])=>k+'('+unit+')')].join(' | '));
  frames.forEach((n,i)=>console.log([n,...Object.keys(keys).map(k=>
    sums.map(s=>(s[i][k]/last).toFixed(k==='떨어진 조각'?1:0)).join(' → '))].join(' | ')));
  const looked=last*frames.filter(n=>n>=11&&n<=22).length;
  console.log('11~22번에서 떨어진 조각이 하나라도 있는 장면 '+dotted.map(n=>n+' / '+looked).join(' → '));
}

// Split between workers: a third of the processors, as in the ground smoke audit.
async function edges(last){
  const frames=[1,4,8,12,16,20,24,28,33,38],jobs=[];
  for(let seed=1;seed<=last;seed++)jobs.push({seed,options:{},frames:Array.from({length},(_,n)=>n)});
  for(const count of [2,10,24])for(const rise of [0,52])for(const drift of [-32,32])for(const spread of [0,100])
    for(const turbulence of [0,14])for(const startSize of [2,14])for(const seed of seeds.slice(0,6))
      jobs.push({seed,options:{count,rise,drift,spread,turbulence,startSize},frames});
  const threads=Math.max(1,Math.min(10,Math.floor(availableParallelism()/3)));
  const parts=await Promise.all(Array.from({length:threads},(_,i)=>new Promise((resolve,reject)=>{
    const worker=new Worker(new URL(import.meta.url),{workerData:{billowJobs:jobs.filter((_,j)=>j%threads===i)}});
    worker.once('message',resolve);worker.once('error',reject);
  })));
  versions.forEach((version,v)=>{
    const total=key=>parts.reduce((n,p)=>n+p[v][key],0),most=key=>Math.max(...parts.map(p=>p[v][key]));
    console.log(names[v]+' · 재생 '+jobs.length+'회 '+total('drawn')+'프레임 · 화면 끝에 닿은 칸 '+total('cut')+
      ' · 끝난 뒤 남은 재생 '+total('over')+' · 중심에서 왼쪽 '+most('left')+', 오른쪽 '+most('right')+
      ', 위 '+most('top')+', 아래 '+most('bottom')+'px');
    if(total('cut')||total('over'))process.exitCode=1;
  });
}
function reach(version,jobs){
  const far={left:0,right:0,top:0,bottom:0,cut:0,over:0,drawn:0};
  for(const {seed,options,frames} of jobs){
    const cue=billowCue(version);
    Object.assign(cue.options,options);
    const project=createCatalogCueProject(cue,seed),compiled=compileProject(project),{width:w,height:h}=project;
    for(const n of frames){
      const {color}=renderProject(project,n/project.fps,{compiled,planesOnly:true}).frame;
      far.drawn++;
      for(let i=0;i<color.length;i++)if(color[i]>>>24){
        const x=i%w,y=(i-x)/w;
        if(!x||!y||x===w-1||y===h-1)far.cut++;
        far.left=Math.max(far.left,center.x-x);far.right=Math.max(far.right,x-center.x);
        far.top=Math.max(far.top,center.y-y);far.bottom=Math.max(far.bottom,y-center.y);
      }
    }
    far.over+=renderProject(project,project.duration,{compiled,planesOnly:true}).frame.color.some(c=>c>>>24);
  }
  return far;
}

// The six frames across. Original above the new version, on both backgrounds and in grey.
function sheet(file,seed){
  const box={left:60,top:82,w:120,h:100},zoom=2,looks=[[0x211710],[0xebe2dd],[0x211710,true]];
  const drawings=versions.map(v=>billowDrawing(seed,v));
  const width=shown.length*box.w*zoom,height=looks.length*2*box.h*zoom,image=new Uint8Array(width*height*4);
  looks.forEach(([back,grey],l)=>drawings.forEach((drawing,v)=>shown.forEach((n,c)=>{
    const f=drawing.read(n),rgba=new Uint8Array(f.w*f.h*4),r=2*l+v;
    composite(f,rgba,back,1);
    for(let y=0;y<box.h*zoom;y++)for(let x=0;x<box.w*zoom;x++){
      const from=((center.y-box.top+Math.floor(y/zoom))*f.w+center.x-box.left+Math.floor(x/zoom))*4;
      const edge=x===0||y===0?.8:1,[R,G,B]=rgba.subarray(from,from+3),one=.2126*R+.7152*G+.0722*B;
      image.set([...(grey?[one,one,one]:[R,G,B]).map(k=>k*edge),255],((r*box.h*zoom+y)*width+c*box.w*zoom+x)*4);
    }
  })));
  writeFileSync(file,encodePNG(width,height,image));
  console.log(file+' · '+width+'×'+height+' · 시드 '+seed+' · '+shown.join(', ')+'번');
}
