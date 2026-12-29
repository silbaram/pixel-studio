// What a picture costs, the confirmed drawing against the assembly, both alone and one after the other in this process.
//   node tools/assembly-kit/measure.mjs [fireball|rocket|ground ...] [--example]
// Each lap draws every frame of one side; the sides take turns, and the first lap of both is told apart because the code is still cold.
import {CONFIRMED,EXAMPLES,RECIPES} from './kit/recipes.js';
import {prepare,halvesOf} from './kit/assemble.js';
import {applySteps} from './kit/edit.js';

const asked=process.argv.slice(2).filter(a=>!a.startsWith('--')),swap=process.argv.includes('--example'),LAPS=4;
const say=L=>{L.sort((a,b)=>a-b);return 'mean '+(L.reduce((a,b)=>a+b,0)/L.length).toFixed(1)+' p95 '+L[Math.floor(L.length*.95)].toFixed(1)+' max '+L.at(-1).toFixed(1);};
for(const k of asked.length?asked:Object.keys(RECIPES)){
  const {halves}=await import(CONFIRMED[k].file),sides={confirmed:n=>halves(n,1)},lists=[['assembled',RECIPES[k]],...(swap?EXAMPLES[k].map(e=>[e.id,applySteps(RECIPES[k],e.steps)]):[])],lengths={confirmed:prepare(RECIPES[k]).frames};
  for(const [name,d] of lists){const s=performance.now(),plan=prepare(d);lengths[name]=plan.frames;sides[name]=n=>halvesOf(plan,n);if(name==='assembled')console.log(k+' prepare '+(performance.now()-s).toFixed(2)+' ms');}
  const times=Object.fromEntries(Object.keys(sides).map(n=>[n,{cold:[],warm:[]}])),names=Object.keys(sides);
  for(let lap=0;lap<LAPS;lap++)for(const name of lap%2?[...names].reverse():names)for(let n=0;n<lengths[name];n++){const s=performance.now();sides[name](n);times[name][lap?'warm':'cold'].push(performance.now()-s);}
  for(const name of names)console.log(k.padEnd(9)+name.padEnd(17)+lengths[name]+' frames  first lap: '+say(times[name].cold)+'  later: '+say(times[name].warm)+' ms');
}
