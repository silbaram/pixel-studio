// Looks for what a layer draws outside of its picture, for there a piece vanishes in the air. It counts in the cells of the drawing itself,
// in every frame, over many seeds, at the usual settings and at the ends of size, spread and length.
// Run it before a new material or movement goes into the library:
//   node tools/shared-materials/cuts.mjs <material, family or all> [--seeds 48] [--from 1] [--motion …] [--sets usual,wide,…] [--zoom 1] [--step 1] [--saved]
// A new layer has to come out whole wherever it does not say itself that 512 pixels are too few. Only a picture that is as large as it can be
// may lack two pixels at its edge without a word. --saved looks at one the way it was saved
// before there was room for every seed: see `margin` in src/effects/kit-materials.js.
import {fileURLToPath} from 'node:url';
import {availableParallelism} from 'node:os';
import {Worker,isMainThread,parentPort,workerData} from 'node:worker_threads';
import {kitCropped,kitCue,kitEffect,kitEffects,kitMargin,kitOptions,kitProject,setKitOption} from '../../src/effects/kit-materials.js';
import {boardOf,drawKitMaterial,framesOf} from '../../src/effects/assembly/material.js';

/** The ends of the settings. One that a movement does not know is left out, and one beyond its own end is taken at that end. */
export const SETS={usual:{},wide:{spread:2},big:{size:2},long:{life:1.6},many:{amount:2,spread:1.5},most:{spread:2,size:2,life:1.6},least:{spread:.3,size:.4,life:.4},aside:{turn:60},back:{turn:180},tail:{tail:1},rim:{edge:1},bare:{land:0},hard:{land:2,spread:2},upright:{tilt:1},high:{tilt:1,spread:2,size:2,life:1.6},tall:{tall:2},low:{tall:.5},largest:{tall:2,size:2,spread:2,life:1.6},lying:{turn:90,tall:2,size:2,spread:2},under:{path:'under'},down:{path:'down'},up:{path:'up'},flat:{path:'flat'},widest:{path:'under',spread:2,size:2,life:1.6,turn:45},longest:{path:'flat',spread:2,size:2,life:1.6},left:{path:'left',spread:2,size:2,life:1.6},dart:{form:'dart'},darts:{form:'dart',spread:2,size:2,life:1.6},grit:{form:'grit'},grits:{form:'grit',spread:2,size:2,life:1.6},chip:{form:'chip'},chips:{form:'chip',spread:2,size:2,life:1.6},drawn:{size:2,spread:2,tail:2,land:2},hurled:{size:2,spread:2,tail:2,turn:-90},tailed:{form:'tailed',size:2,spread:2,tail:2,land:2},trailing:{form:'tailed',size:2,spread:2,tail:2,turn:75}};
/** The layer of a material with a movement and settings, as it is added now, or as it was saved before. */
export function layerOf(id,motion,settings={},{saved=false,seed=1,zoom=1}={}){
  const effect=kitEffect(id),cue=kitCue(effect);setKitOption(cue,'motion',motion);
  for(const [key,value] of Object.entries(settings))setKitOption(cue,key,value);
  Object.assign(cue.options,{seed,studioScale:zoom},saved||!kitMargin(id)?{}:{margin:kitMargin(id)});
  return cue;
}
/** What of one frame lies outside of the picture of a layer: how many cells, the strongest of them, and how far off in pixels the furthest is. */
export function outside(cue){
  const {id}=kitEffect(cue.effect).kit,{width,height,provenance}=kitProject(cue),{x,y}=provenance.renderOffset??{x:0,y:0},board=boardOf(id,cue.options.motion),zoom=cue.options.studioScale;
  // the edges of the picture on the board of the drawing, where two cells are a pixel
  const [[L,R],[T,B]]=[[-x-width/2,width,board.x],[-y-height/2,height,board.y]].map(([from,size,at])=>[at+from*2/zoom,at+(from+size)*2/zoom]);
  const lefts=Math.ceil(L-1e-6),rights=Math.floor(R+1e-6),tops=Math.ceil(T-1e-6),bottoms=Math.floor(B+1e-6);
  return (n,seed=cue.options.seed)=>{
    const {w,h,color,light,left:dx,top:dy}=drawKitMaterial(n,seed,{...cue.options,material:id});let cells=0,strongest=0,far=0;
    // a picture that is drawn on a board of its own size says where its place is
    const [left,right,top,bottom]=[lefts+dx*2,rights+dx*2,tops+dy*2,bottoms+dy*2],[l,r,t,b]=[L+dx*2,R+dx*2,T+dy*2,B+dy*2];
    for(let j=0;j<h;j++){const inside=j>=top&&j<bottom;for(let i=0;i<w;i++){
      if(inside&&i===Math.max(0,left))i=right;if(i>=w)break;const k=j*w+i,alpha=color[k]>>>24;if(!alpha&&!(light[k]&0xffffff))continue;
      cells++;strongest=Math.max(strongest,alpha);far=Math.max(far,l-i,i+1-r,t-j,j+1-b);
    }}
    return {cells,strongest,far:far/2*zoom};
  };
}
/** Looks at one movement at one set of settings. Null if the movement knows none of them. */
export function look({id,motion,set='usual',seeds=48,from=1,zoom=1,saved=false,step=1}){
  const known=Object.fromEntries(kitOptions(kitEffect(id),{motion}).map(o=>[o.key,o]));
  if(SETS[set].tail>1&&!known.tail||(set==='bare'||set==='hard'?!known.land:SETS[set].tilt?!known.tilt:SETS[set].tall?!known.tall:SETS[set].path?!known.path?.values.includes(SETS[set].path):SETS[set].form?!known.form?.values.includes(SETS[set].form):set!=='usual'&&!Object.keys(SETS[set]).some(k=>known[k])))return null;
  const settings=Object.fromEntries(Object.entries(SETS[set]).filter(([k])=>known[k]).map(([k,v])=>[k,typeof v==='string'?v:Math.max(known[k].min,Math.min(known[k].max,v))]));
  const cue=layerOf(id,motion,settings,{saved,zoom}),cut=[],frames=framesOf(motion,cue.options.life),project=kitProject(cue),lost=outside(cue);
  for(let seed=from;seed<from+seeds;seed++){
    let worst=null;for(let n=seed%step;n<frames;n+=step){const now=lost(n,seed);if(now.cells>(worst?.cells??0))worst={seed,frame:n,...now};}
    if(worst)cut.push(worst);
  }
  return {id,motion,set,size:project.width+'x'+project.height,warned:kitCropped(cue),full:Math.max(project.width,project.height)===512,pictures:Math.round(frames*seeds/step),cut:cut.length,of:seeds,worst:cut.sort((a,b)=>b.cells-a.cells)[0],seeds:cut.map(c=>c.seed)};
}
if(isMainThread&&process.argv[1]?.endsWith('cuts.mjs')){
  const given=process.argv.slice(2),value=(key,usual)=>given.includes(key)?given[given.indexOf(key)+1]:usual,[which]=given;
  const effects=kitEffects.filter(e=>which==='all'||[e.id,e.kit.id,e.kit.group].includes(which));
  if(!effects.length){console.error('Which material? One of: '+[...new Set(kitEffects.map(e=>e.kit.group))].join(', ')+', a single one or all');process.exit(1);}
  const rest={seeds:+value('--seeds',48),from:+value('--from',1),zoom:+value('--zoom',1),step:+value('--step',1),saved:given.includes('--saved')},sets=value('--sets',Object.keys(SETS).join()).split(',');
  const jobs=effects.flatMap(e=>e.kit.motions.filter(m=>!value('--motion')||m.id===value('--motion')).flatMap(m=>sets.map(set=>({id:e.id,motion:m.id,set,...rest})))),found=[];let pictures=0,silent=0;
  await Promise.all(Array.from({length:Math.min(jobs.length,Math.max(2,Math.min(+value('--workers',8),availableParallelism()>>1)))},()=>new Promise((done,fail)=>{
    const worker=new Worker(fileURLToPath(import.meta.url),{workerData:true}),next=()=>{const job=jobs.shift();if(job)worker.postMessage(job);else worker.terminate().then(done);};
    worker.on('message',row=>{if(row){pictures+=row.pictures;if(row.cut)found.push(row);}next();});worker.on('error',fail);next();
  })));
  for(const {id,motion,set,size,warned,full,cut,of,worst:w} of found.sort((a,b)=>a.warned-b.warned||b.worst.cells-a.worst.cells)){
    const slight=full&&w.far<=2;if(!warned&&!slight)silent++;
    console.log([id,motion,set,size,cut+' of '+of+' seeds',`seed ${w.seed} frame ${w.frame}: ${w.cells} cells, strongest ${w.strongest}, ${w.far.toFixed(1)}px outside`,...warned?['the layer says so']:slight?['no more than two pixels of the largest picture']:[]].join(' · '));
  }
  console.log(pictures+' pictures, '+found.length+' movements and settings with something outside, '+silent+' of them without a word from the layer');
  if(silent)process.exitCode=1;
}else if(workerData)parentPort.on('message',job=>parentPort.postMessage(look(job)));
