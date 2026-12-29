// Measures every movement of every separate material and writes the table that the Studio takes its canvas and its still picture from.
// A row: how far the picture reaches from the place it hangs by (left, top, right, bottom, in cells), then its first, last and fullest frame,
// for the 58 of KEPT how far the furthest seeds go, and for those of THROWN how far they go with a wider spread.
// Run node tools/measure-kit-materials.mjs after changing the kit. It takes about five minutes, for the furthest seeds are looked for among 300.
// --only "loot.gem,stone.chip stones.ground" measures these materials and movements and leaves the other rows alone.
// --rare measures nothing but the furthest of 2,000 seeds for those of RARE, which takes a few minutes of its own; --rare "glint.mote" those of this name.
// --check is done in two: it measures everything else anew, and of the furthest sides that nothing of 48 seeds lies outside of them.
import {readFileSync,writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {availableParallelism} from 'node:os';
import {Worker,isMainThread,parentPort,workerData} from 'node:worker_threads';
import {SHARED_MOTIONS} from '../src/effects/assembly/generated/kit.js';
import {RARE,REACH} from '../src/effects/assembly/generated/reach.js';
import {LOOP,boardOf as whereOf,drawKitMaterial,framesOf,kitMaterials,motionsOf,roomOf,usualSize} from '../src/effects/assembly/material.js';

// Movements that works were saved with while only three seeds were measured, and of which others go further than the room round them: 52 among 48
// seeds, six more among 198. The size of every saved picture comes from their row, so it stays, and the furthest sides stand beside it for the
// layers that ask for them: see `margin` in src/effects/kit-materials.js. Nothing is ever added here. What is new has no saved work, so its row is
// that of the furthest seed itself. If tools/shared-materials/cuts.mjs still finds one that goes further, the movement says how many seeds have
// to be looked at: `strays:300`.
const KEPT=new Set(`
  fire.torn burst.round
  fire.jet cast.rocket
  flame.grain fires.fireball
  flame.clean fires.fireball
  light.gash contact.ground
  smoke.curl column.fireball
  spark.streak sparks.fireball sparks.rocket sparks.ground
  spark.ember embers.fireball embers.rocket
  stone.facet stones.fireball stones.rocket stones.ground
  stone.chip stones.fireball stones.rocket stones.ground
  floor.crack loop cracks.rocket cracks.ground
  earth.crumb crumb.rocket
  glint.cross loop
  glint.star loop
  glint.mote loop
  glint.broad loop
  glint.needle loop glint.strike
  water.drop loop water.burst
  water.bubble loop
  volt.bolt volt.strike volt.touch volt.burst volt.run
  volt.arc loop volt.burst volt.run
  ice.shard ice.shatter ice.spray
  ice.splinter loop ice.shatter ice.spray
  ice.spike loop
  ice.flake ice.scatter
  ice.crack loop
  drift.petal drift.burst
  drift.leaf loop drift.fall drift.toss drift.burst drift.gust
  drift.feather loop drift.fall drift.toss drift.burst drift.gust
  drift.snow drift.burst
  loot.gem loot.burst`.trim().split(/\s*\n\s*/).flatMap(line=>{const [material,...motions]=line.split(' ');return motions.map(motion=>material+' '+motion);}));
// Movements that go further than their spread says: what is thrown up higher also flies longer. (A sample has no spread. There it is the size.)
// Their row has the sides at one and a half times the usual spread and at twice of it as well, which are again for the layers that ask for room.
// tools/shared-materials/cuts.mjs finds what is missing here: a movement that is cut with the sets `wide`, `many` or `big` and does not say so.
const THROWN=new Set(`
  fire.grain wake.fireball
  fire.torn wake.fireball
  smoke.grain kick.fireball trail.fireball
  smoke.curl trail.fireball
  stone.facet stones.fireball hull.rocket
  stone.chip stones.fireball
  light.gash contact.ground
  volt.bolt volt.burst
  volt.arc volt.burst
  ice.shard ice.spray
  ice.splinter ice.spray
  ice.flake loop
  drift.petal loop
  drift.feather loop`.trim().split(/\s*\n\s*/).flatMap(line=>{const [material,...motions]=line.split(' ');return motions.map(motion=>material+' '+motion);}));
// Movements of which one seed in some hundred to a thousand goes further than the furthest of 300: found among seeds 301 to 500. Works were saved
// with the sides of those 300, so these stand in a table of their own, for the layers that ask for it with another word.
const RAREST=['flame.grain fires.fireball','flame.clean fires.fireball','volt.arc loop','ice.shard ice.shatter','drift.petal drift.burst','drift.leaf loop',
  'fire.ball cast.fireball','glint.cross glint.rise','glint.star glint.rise','glint.mote glint.rise'],ALL=2000,PART=125;
const target=new URL('../src/effects/assembly/generated/reach.js',import.meta.url),SEEDS=[1,7,42],MANY=300,CHECK=process.argv.includes('--check')||workerData?.check;
// the place it hangs by, in the picture of a frame: some are drawn on a board of their own size
const boardOf=(material,motion,o)=>{const {x,y}=whereOf(material,motion),{left,top}=drawKitMaterial(0,1,{material,motion,tint:'fire',size:1,spread:1,amount:1,life:1,warm:1,...o});return {x:x+left*2,y:y+top*2};};
/** The sides of the furthest of some seeds, in every frame, no nearer than those that are known. */
function furthest([material,motion,from,to]){
  const row=REACH[material+' '+motion],far=[...row[7]??row.slice(0,4)];
  const {x,y}=boardOf(material,motion),size=usualSize(material);
  for(let seed=from;seed<=to;seed++)for(let n=0;n<framesOf(motion);n++)widen(far,drawKitMaterial(n,seed,{material,motion,tint:'fire',size,spread:1,amount:1,life:1,warm:1}),x,y);
  return far;
}
// only what lies outside of the furthest so far has to be looked at
function widen(far,{w,h,color,light},x,y){
  for(let j=0;j<h;j++){const inside=j-y>=far[1]&&j-y<far[3];for(let i=0;i<w;i++){
    if(inside&&i-x===far[0])i=x+far[2];if(i>=w)break;const o=j*w+i;if(!(color[o]>>>24)&&!(light[o]&0xffffff))continue;
    if(i-x<far[0])far[0]=i-x;if(i-x+1>far[2])far[2]=i-x+1;if(j-y<far[1])far[1]=j-y;if(j-y+1>far[3])far[3]=j-y+1;
  }}
}
function measure([material,motion]){
  const {x,y}=boardOf(material,motion),frames=framesOf(motion),size=usualSize(material);
  let l=0,t=0,r=0,b=0,first=1e9,last=0,poster=0,most=-1;
  for(const seed of SEEDS)for(let n=0;n<frames;n++){
    const {w,h,color,light}=drawKitMaterial(n,seed,{material,motion,tint:'fire',size,spread:1,amount:1,life:1,warm:1});let sum=0,any=false;
    for(let j=0,o=0;j<h;j++)for(let i=0;i<w;i++,o++){
      const c=color[o],g=light[o]&0xffffff;if(!(c>>>24)&&!g)continue;any=true;
      if(i-x<l)l=i-x;if(i-x+1>r)r=i-x+1;if(j-y<t)t=j-y;if(j-y+1>b)b=j-y+1;
      sum+=(c>>>24)/255*(.35+((c&255)+(c>>>8&255)+(c>>>16&255))/765);
    }
    if(any){first=Math.min(first,n);last=Math.max(last,n);}
    if(seed===SEEDS[0]&&sum>most){most=sum;poster=n;}
  }
  // Other seeds go further. Where one of 48 goes beyond the room that is left free, many more are looked at, and the row is that of the furthest
  // of them. So it is for what rolls away on a floor, whose pieces stray most: `strays` in its movement.
  const key=material+' '+motion,box=[l,t,r,b],far=[l,t,r,b],sides=far,strays=SHARED_MOTIONS.get(motion)?.strays,room=roomOf(motion),kept=KEPT.has(key);
  const past=()=>far.map((v,i)=>Math.abs(v-box[i])>room),extend=(from,to,step,far=sides,wide)=>{
    for(let seed=from;seed<=to;seed++)if(wide||!SEEDS.includes(seed))for(let n=seed%step;n<frames;n+=step){
      widen(far,drawKitMaterial(n,seed,{material,motion,tint:'fire',size:motion===LOOP&&wide?size*wide:size,spread:motion!==LOOP&&wide||1,amount:1,life:1,warm:1}),x,y);
    }
  };
  extend(1,strays>48?strays:48,strays||motion===LOOP?1:2);
  const {[key]:now}=REACH,held=CHECK&&kept&&now?.[7];
  if(held&&far.every((v,i)=>i<2?v>=held[i]:v<=held[i]))held.forEach((v,i)=>{far[i]=v;});
  else if(!strays&&(kept||past().some(Boolean)))extend(49,MANY,frames>30?3:1);
  if(kept&&!past().some(Boolean))throw Error(key+': no seed goes past the room any more. Its saved works need the row they were made with.');
  const row=strays||past().some(Boolean)&&!kept?far:box,rows=[...row,first,last,SHARED_MOTIONS.get(motion)?.shows??poster],thrown=THROWN.has(key);
  if(kept||thrown)rows.push(kept||row===box?[...far]:row);
  if(thrown)rows.push([1.5,2].map(wide=>{const ends=[0,0,0,0];extend(1,48,2,ends,wide);return ends;}));
  return [key,rows];
}
if(isMainThread){
  const all=[...kitMaterials.keys()].flatMap(id=>motionsOf(id).map(m=>[id,m.id])),rows=new Map(Object.entries(REACH)),order=all.map(j=>j.join(' '));
  const only=process.argv.includes('--only')?process.argv[process.argv.indexOf('--only')+1].split(',').map(s=>s.trim()):null;
  const seldom=process.argv.includes('--rare'),rare=new Map(Object.entries(RARE));
  const named=seldom&&process.argv[process.argv.indexOf('--rare')+1],again=RAREST.filter(key=>!named||key.includes(named));
  const jobs=seldom?again.flatMap(key=>Array.from({length:ALL/PART},(_,i)=>[...key.split(' '),i*PART+1,(i+1)*PART])):all.filter(([id,motion])=>!only||only.includes(id)||only.includes(id+' '+motion)),count=jobs.length;
  if(seldom)for(const key of again)rare.delete(key);
  if(!count)throw Error('No such material or movement: '+only);
  await Promise.all(Array.from({length:Math.max(4,Math.min(8,availableParallelism()>>1))},()=>new Promise((done,fail)=>{
    const worker=new Worker(fileURLToPath(import.meta.url),{workerData:{check:CHECK}}),next=()=>{const job=jobs.shift();if(job)worker.postMessage(job);else worker.terminate().then(done);};
    worker.on('message',([key,row])=>{if(seldom)rare.set(key,row.map((v,i)=>Math[i<2?'min':'max'](v,rare.get(key)?.[i]??v)));else rows.set(key,row);next();});worker.on('error',fail);next();
  })));
  const text='// Generated by tools/measure-kit-materials.mjs. Do not edit.\n// "material movement": [left, top, right, bottom, first, last, fullest frame, and for movements that were saved with less room the four sides of the furthest seeds, then those at 1.5 and 2 times the spread]\nexport const REACH={\n'+
    order.map(key=>JSON.stringify(key)+':'+JSON.stringify(rows.get(key))).join(',\n')+'\n};\n// The four sides of the furthest of '+ALL+' seeds, for the few movements that some of them take further than those above.\nexport const RARE={\n'+
    RAREST.map(key=>JSON.stringify(key)+':'+JSON.stringify(rare.get(key))).join(',\n')+'\n};\n';
  if(CHECK){
    if(readFileSync(target,'utf8').replace(/\r\n/g,'\n')!==text){console.error('The table is out of date. Run node tools/measure-kit-materials.mjs');process.exitCode=1;}
    else console.log('The table is up to date.');
  }else{writeFileSync(target,text);console.log(seldom?again.length+' movements measured with '+ALL+' seeds':count+' movements measured');}
}else if(workerData)parentPort.on('message',job=>parentPort.postMessage(job.length>2?[job.slice(0,2).join(' '),furthest(job)]:measure(job)));
