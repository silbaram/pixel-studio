// The numbers of docs/design-system/SECOND-BATCH-1.md: node tools/second-batch-1/report.mjs [effect,effect] [seed,seed or first-last] [lanes]
// For every effect the original, the first drawing and the new one: means over the whole span in which
// the layer is drawn, how often a drawing can be told less than the original in the complete effect,
// and the scenes in which it loses most. Those are the scenes that speak against it.
import {isMainThread,parentPort,Worker,workerData} from 'node:worker_threads';
import {fileURLToPath} from 'node:url';
import {around,called,cliffs,counts,covered,effects,forms,moved,picture,secondDrawing,told} from './drawings.js';

const keys={cells:'그린 칸',white:'흰 칸',lump:'가장 큰 흰 덩이',dark:'어두운 바탕에서 구분',bright:'밝은 바탕에서 구분',darkOff:'어두운 바탕, 빛 끔',brightOff:'밝은 바탕, 빛 끔',glare:'완성 효과의 하얀 칸',hides:'가린 칸',steps:'세로로 끊긴 자리',moved:'프레임마다 바뀌는 칸'};
const copy=f=>({w:f.w,h:f.h,color:f.color.slice(),light:f.light.slice()});
// The cells of the complete effect that are as good as white with its light.
const glare=f=>{const p=picture(f,'dark');let n=0;for(let i=0;i<p.length;i+=4)n+=p[i]>=235&&p[i+1]>=235&&p[i+2]>=235;return n;};
function measured([name,seed]){
  const {spans,hides,steps}=effects[name],first=spans[0][0],last=spans.at(-1)[1],rows=[];
  for(const form of forms){
    const alone=secondDrawing(name,'smoke',seed,form),whole=around(name,seed,form);
    for(let n=first,before=null;n<=last;n++){
      const f=copy(alone.read(n)),both=whole(n),{cells,white,lump}=counts(f);
      rows.push({form,seed,n,cells,white,lump,...told(both),glare:glare(both.whole),hides:hides?covered(both):null,steps:steps?cliffs(f):null,moved:before?moved(f,before):null});
      before=f;
    }
  }
  return {name,rows};
}
if(!isMainThread){
  parentPort.on('message',job=>parentPort.postMessage(measured(job)));
}else{
  const [names,range='1-60',lanes='8']=process.argv.slice(2),[a,b]=range.split('-').map(Number),seeds=b?Array.from({length:b-a+1},(_,i)=>a+i):range.split(',').map(Number);
  const wanted=names?names.split(','):Object.keys(effects),jobs=wanted.flatMap(name=>seeds.map(seed=>[name,seed])),found=Object.fromEntries(wanted.map(name=>[name,[]]));
  await Promise.all(Array.from({length:Math.min(+lanes,jobs.length)},()=>new Promise((done,failed)=>{
    const worker=new Worker(fileURLToPath(import.meta.url)),next=()=>jobs.length?worker.postMessage(jobs.shift()):done(worker.terminate());
    worker.on('message',({name,rows})=>{found[name].push(...rows);next();}).on('error',failed);
    next();
  })));
  const mean=(rows,key)=>{const v=rows.map(r=>r[key]).filter(x=>x!==null);return v.length?(v.reduce((s,x)=>s+x,0)/v.length).toFixed(0):null;};
  for(const name of wanted){
    const of=form=>found[name].filter(r=>r.form===form).sort((x,y)=>x.seed-y.seed||x.n-y.n),was=of('original');
    console.log(`\n${effects[name].title} (${name}), 시드 ${seeds.length}개, ${was.length}장: ${forms.map(form=>called[form]).join(' → ')}`);
    for(const [key,word] of Object.entries(keys)){const v=forms.map(form=>mean(of(form),key));if(v[0]!==null)console.log(`  ${word} | ${v.join(' → ')}`);}
    for(const [key,word] of [['dark','어두운'],['bright','밝은']])for(const form of forms.slice(1)){
      const list=of(form).map((r,i)=>({...r,was:was[i][key],is:r[key]})),less=list.filter(r=>r.is<r.was),share=v=>(100*v.length/list.length).toFixed(1)+'%';
      console.log(`  ${word} 바탕에서 원본보다 약한 장, ${called[form]} | ${share(less)}, 그중 10% 넘게 ${share(less.filter(r=>r.is<r.was*.9))} | ${less.sort((x,y)=>x.is-x.was-y.is+y.was).slice(0,4).map(r=>`시드 ${r.seed} F${r.n} ${r.was}→${r.is}`).join(', ')}`);
    }
  }
}
