// The numbers behind the comparison, original against the new version:
//   node tools/impact-smoke/report.mjs [effect,effect…] [first seed] [last seed]
//   node tools/impact-smoke/report.mjs --edges [effect,effect…] [first seed] [last seed]
//   node tools/impact-smoke/report.mjs --reach [effect,effect…] [first seed] [last seed]
//   node tools/impact-smoke/report.mjs --sheet <file.png> <effect> <smoke|whole> <seed,seed…> <frame,frame…>
// The effects are thunder, hammer and boulder, and those of tools/smoke-batch:
// smite, cleave, pillar, charge, zap, chain, root and statue, of smoke-batch-2:
// quake, spike, thorns, sweep, slam, strike and landing, of smoke-batch-3:
// grenade, nuke, meteor, big and barrel, of smoke-batch-4: shotgun, pistol, missile,
// flare and smg, of smoke-batch-5: breath, jet, tornado, summon, portal, dissolve, emp and
// soot, and of smoke-batch-6: frost, shatter, burst, rocket, warp, dirt and
// sunken, which is the dust of the thorns as they go. It only reads the drawings.
// Without a name it takes the first three.
// `--edges` looks at nothing but the border of the frame, for many seeds. `--reach`
// says how far the complete effect gets from where it stands, light included, so how
// large the window of the comparison has to be.
import {writeFileSync} from 'node:fs';
import {availableParallelism} from 'node:os';
import {Worker,isMainThread,parentPort,workerData} from 'node:worker_threads';
import {encodePNG} from '../png.mjs';
import {area,backs,contact,edges,effects as three,forms,impactDrawing as threeDrawing,lowest,mass,mirrored,packed,picture,reach,round} from './drawings.js';
import {effects as batch,impactDrawing as batchDrawing} from '../smoke-batch/drawings.js';
import {effects as second,impactDrawing as secondDrawing} from '../smoke-batch-2/drawings.js';
import {effects as third,impactDrawing as thirdDrawing} from '../smoke-batch-3/drawings.js';
import {effects as fourth,impactDrawing as fourthDrawing} from '../smoke-batch-4/drawings.js';
import {effects as fifth,impactDrawing as fifthDrawing} from '../smoke-batch-5/drawings.js';
import {effects as sixth,impactDrawing as sixthDrawing} from '../smoke-batch-6/drawings.js';

const effects={...three,...batch,...second,...third,...fourth,...fifth,...sixth};
const impactDrawing=(name,...rest)=>[[three,threeDrawing],[batch,batchDrawing],[second,secondDrawing],[third,thirdDrawing],[fourth,fourthDrawing],[fifth,fifthDrawing],[sixth,sixthDrawing]].find(([table])=>Object.hasOwn(table,name))[1](name,...rest);

const copy=f=>({w:f.w,h:f.h,color:f.color.slice(),light:f.light.slice()});
function measure({name,seed,only,far}){
  // Every third frame: the reach of a neighbouring one is about the same.
  if(far)return Array.from({length:Math.ceil(effects[name].length/3)},(_,i)=>({name,seed,n:i*3,far:forms.map(form=>{const d=whole(name,seed,form);return reach(d,d.read(i*3));})}));
  const drawings=forms.map(form=>impactDrawing(name,'smoke',seed,form)),rows=[];
  let last=[];
  // Neighbouring frames reach the same places, and the outline search is slow.
  for(let n=0;n<effects[name].length;n+=only?2:1){
    const drawn=drawings.map(d=>copy(d.read(n))),row={name,seed,n,edges:drawn.map(f=>edges(f).some(Boolean))};
    if(!only){
      Object.assign(row,{area:drawn.map(f=>area(f)),mass:drawn.map(mass),mirror:drawn.map((f,i)=>mirrored(drawings[i],f)),contact:drawn.map((f,i)=>contact(drawings[i],f)),lowest:drawn.map((f,i)=>lowest(drawings[i],f))});
      if(n%3===0)row.round=drawn.map(f=>round(f,20,4));
      row.change=drawn.map((f,i)=>last[i]?f.color.reduce((sum,v,j)=>sum+Math.abs((v>>>24)-(last[i].color[j]>>>24)),0)/255:0);
      last=drawn;
    }
    rows.push(row);
  }
  return rows;
}
// The last one is kept, since its frames come one after the other.
let kept={};
function whole(name,seed,form){
  const key=name+seed;
  if(kept.key!==key)kept={key};
  return kept[form]??=impactDrawing(name,'whole',seed,form);
}
const args=process.argv.slice(2);
if(!isMainThread)parentPort.postMessage(workerData.impactSmokeJobs.flatMap(measure));
else if(args[0]==='--sheet')sheet(...args.slice(1));
else if(args[0]==='--edges')await report(true,...args.slice(1));
else if(args[0]==='--reach')await farthest(...args.slice(1));
else await report(false,...args);

async function farthest(which=Object.keys(three).join(),first=1,last=100){
  const names=which.split(','),all=await run(names.flatMap(name=>Array.from({length:last-first+1},(_,i)=>({name,seed:+first+i,far:true}))));
  for(const name of names){
    const mine=all.filter(r=>r.name===name),table={};
    ['왼쪽','위','오른쪽','아래'].forEach((side,k)=>forms.forEach((form,i)=>{
      const top=mine.reduce((a,b)=>b.far[i][k]>a.far[i][k]?b:a);
      (table[side]??={})[form==='original'?'원본':effects[name].title]=top.far[i][k]+' · '+top.seed+'의 '+top.n+'번';
    }));
    console.log(effects[name].name+', 시드 '+first+'~'+last+'. 전체 효과가 서 있는 자리에서 가장 멀리 간 칸');
    console.table(table);
  }
}
async function run(jobs){
  const threads=Math.min(jobs.length,Math.max(1,Math.floor(availableParallelism()*.6)),20);
  return (await Promise.all(Array.from({length:threads},(_,k)=>new Promise((done,failed)=>{
    new Worker(new URL(import.meta.url),{workerData:{impactSmokeJobs:jobs.filter((_,i)=>i%threads===k)}}).on('message',done).on('error',failed);
  })))).flat();
}
async function report(only,which=Object.keys(three).join(),first=1,last=only?1000:28){
  const names=which.split(','),all=await run(names.flatMap(name=>Array.from({length:last-first+1},(_,i)=>({name,seed:+first+i,only}))));
  for(const name of names){
    const {hit,length,title,air,span}=effects[name],mine=all.filter(r=>r.name===name),touched=forms.map((_,i)=>new Set(mine.filter(r=>r.edges[i]).map(r=>r.seed)));
    console.log(effects[name].name+', 시드 '+first+'~'+last+'. 틀 끝에 닿은 시드: 원본 '+touched[0].size+', '+title+' '+touched[1].size+' '+[...touched[1]].slice(0,8));
    if(only)continue;
    const [from,to]=span??[hit+(length<30?3:6),Math.min(hit+30,length-4)],body=mine.filter(r=>r.n>=from&&r.n<=to),rounds=body.filter(r=>r.round),table={};
    const mean=list=>list.length?list.reduce((a,b)=>a+b,0)/list.length:0;
    const add=(label,read)=>{table[label]={원본:+read(0).toFixed(1),[title]:+read(1).toFixed(1)};};
    add('윤곽 가운데 원호 %',i=>mean(rounds.map(r=>r.round[i])));
    if(air){
      // How much lower than the original the new one ever gets.
      const both=body.filter(r=>r.lowest.every(v=>v!==null));
      add('가장 낮은 칸의 높이',i=>mean(both.map(r=>r.lowest[i])));
      table['원본보다 내려간 줄, 가장 많을 때']={원본:0,[title]:Math.max(...both.map(r=>r.lowest[0]-r.lowest[1]))};
    }else{
      add('바닥에 닿은 열 %',i=>mean(body.map(r=>r.contact[i].share)));
      add('맞은 자리의 빈 줄',i=>mean(body.map(r=>r.contact[i].gap??0)));
      add('좌우 겹침 %',i=>mean(body.map(r=>r.mirror[i])));
    }
    add('차지하는 칸',i=>mean(body.map(r=>r.area[i])));
    add('연기의 양',i=>mean(body.map(r=>r.mass[i])));
    add('한 장 사이에 바뀌는 양 %',i=>mean(body.filter(r=>r.mass[i]>30).map(r=>100*r.change[i]/r.mass[i])));
    add('마지막으로 20칸이 남은 번호',i=>mean([...new Set(mine.map(r=>r.seed))].map(seed=>Math.max(0,...mine.filter(r=>r.seed===seed&&r.area[i]>=20).map(r=>r.n)))));
    console.log(from+'~'+to+'번');
    console.table(table);
    const worst=(list,read,count=6)=>[...list].sort((a,b)=>read(b)-read(a)).slice(0,count).map(r=>r.seed+'의 '+r.n+'번 '+Math.abs(read(r)).toFixed(0)).join(', ');
    console.log('원호가 많은 장 '+worst(rounds,r=>r.round[1])+(air?'\n낮은 장 '+worst(body.filter(r=>r.lowest[1]!==null),r=>-r.lowest[1]):'\n바닥에 닿은 열이 적은 장 '+worst(body,r=>-r.contact[1].share)+
      '\n좌우가 닮은 장 '+worst(body,r=>r.mirror[1]))+'\n원본보다 짙은 장 % '+worst(body.filter(r=>r.mass[0]>(air?20:200)),r=>100*r.mass[1]/r.mass[0])+'\n');
  }
}
// One row per seed, background and form, one column per frame.
function sheet(file,name,kind,seeds,list){
  const frames=list.split(',').map(Number),rows=[];
  for(const seed of seeds.split(',').map(Number))for(const back of Object.keys(backs))for(const form of forms)rows.push({back,d:impactDrawing(name,kind,seed,form)});
  const [left,top,w,h]={thunder:[144,100,288,116],hammer:[92,88,220,104],boulder:[24,96,248,112],
    smite:[100,100,200,112],cleave:[66,84,170,92],pillar:[88,170,176,184],'pillar-core':[88,170,176,184],charge:[14,50,62,46],zap:[26,24,62,44],chain:[0,54,196,52],root:[52,46,104,54],statue:[54,58,108,66],
    quake:[134,66,268,82],spike:[116,122,232,136],thorns:[24,68,184,76],sweep:[84,40,188,46],slam:[132,132,264,140],strike:[26,50,52,54],landing:[52,34,104,46],
    grenade:[38,92,160,98],nuke:[196,258,392,280],meteor:[128,176,256,188],big:[164,240,328,258],barrel:[130,176,260,188],
    shotgun:[30,82,148,84],pistol:[40,64,92,66],missile:[160,120,248,130],flare:[60,220,120,228],smg:[46,62,98,66],
    frost:[136,72,272,86],shatter:[72,72,144,80],burst:[90,90,180,180],rocket:[92,262,184,272],warp:[92,80,184,100],dirt:[136,72,272,86],sunken:[22,64,182,76]}[name];
  // The small ones are shown larger.
  const zoom=Math.max(1,Math.floor(208/w)),W=(w*zoom+2)*frames.length,H=(h*zoom+2)*rows.length,out=new Uint32Array(W*H).fill(0xff646464);
  rows.forEach(({back,d},r)=>frames.forEach((n,column)=>{
    const f=copy(d.read(n)),cells=new Uint32Array(picture(f,back).buffer),ground=packed(backs[back]);
    for(let y=0;y<h*zoom;y++)for(let x=0;x<w*zoom;x++){
      const u=Math.floor(x/zoom)-left+d.x,v=Math.floor(y/zoom)-top+d.y,inside=u>=0&&v>=0&&u<f.w&&v<f.h;
      out[(r*(h*zoom+2)+y)*W+column*(w*zoom+2)+x]=inside?cells[v*f.w+u]:ground;
    }
  }));
  writeFileSync(file,encodePNG(W,H,new Uint8ClampedArray(out.buffer)));
  console.log(file+' '+W+'×'+H);
}
