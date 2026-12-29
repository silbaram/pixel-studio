// Numbers of the drawings of this page, original → new, on the same frames:
//   node tools/ice-batch-1/report.mjs [effect,…] [first seed] [last seed]
// For every part of the effect: how many cells the layer has and how bright they are on the mean
// (0 to 255), how many cells of the whole picture can be told from the same one without the
// layer, on the dark and on the bright background and with the light of the effect, and how much
// of the layer on its own stands out from the bare backgrounds. The worst frames come last: where
// the new drawing shows the least of what the original did, and where the most of it is lost.
import {pathToFileURL} from 'node:url';
import {area,around,backs,effects,forms,iceDrawing,legible,seen,shine} from './drawings.js';

const sides=Object.keys(backs),mean=a=>a.reduce((n,v)=>n+v,0)/(a.length||1);
export function measure(name,seeds,{step=1,whole=true}={}){
  const {parts}=effects[name],rows=Object.fromEntries(Object.keys(parts).map(part=>[part,[]])),uneven=[];
  for(const seed of seeds){
    const alone=forms.map(form=>iceDrawing(name,'smoke',seed,form)),full=whole?forms.map(form=>around(name,seed,form)):[];
    for(const [part,[from,to]] of Object.entries(parts))for(let n=from;n<=to;n+=step){
      const own=alone.map(({read})=>{const f=read(n);return {w:f.w,h:f.h,color:f.color.slice(),light:f.light.slice()};}),cells=own.map(f=>area(f,1));
      if(!cells[0]!==!cells[1])uneven.push([seed,n]);
      if(!cells[0])continue;
      rows[part].push({seed,n,versions:own.map((f,k)=>{
        const row={cells:cells[k],shine:shine(f),alone:legible(f),light:f.light.some(v=>v&0xffffff)};
        if(whole){const {whole:all,rest}=full[k](n);row.seen=Object.fromEntries(sides.map(back=>[back,seen(all,back,rest)]));}
        return row;
      })});
    }
  }
  return {name,rows,uneven};
}
export const sums=(rows,read)=>forms.map((_,k)=>mean(rows.map(r=>read(r.versions[k]))));
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const [which='',from,to]=process.argv.slice(2);
  for(const name of which?which.split(','):Object.keys(effects)){
    const seeds=from===undefined?effects[name].seeds:Array.from({length:+(to??from)-+from+1},(_,i)=>+from+i),{rows,uneven}=measure(name,seeds);
    console.log(effects[name].name+' · '+effects[name].noun+' · 시드 '+(from===undefined?seeds.join(', '):seeds[0]+'~'+seeds.at(-1))+' · 원본 → 새 그림 · 한쪽에만 있는 장 '+uneven.length+(uneven.length?' ('+uneven.slice(0,4).map(([s,n])=>s+'의 '+n+'번').join(', ')+')':''));
    for(const [part,list] of Object.entries(rows)){
      const row=(read,digits=0)=>sums(list,read).map(v=>v.toFixed(digits)).join(' → ');
      console.log('  '+part+' '+effects[name].parts[part].join('~')+'번 · 칸 '+row(v=>v.cells)+' · 밝기 '+row(v=>v.shine)+' · 전체에서 읽히는 칸 어두운 배경 '+row(v=>v.seen.dark)+', 밝은 배경 '+row(v=>v.seen.bright)+' · 재료만 어두운 배경 '+row(v=>v.alone.dark)+'%, 밝은 배경 '+row(v=>v.alone.bright)+'%');
    }
    const all=Object.values(rows).flat().filter(r=>r.versions[0].cells>=12);
    for(const back of sides){
      const least=all.map(r=>[r.versions[1].seen[back]/max1(r.versions[0].seen[back]),r]).sort((a,b)=>a[0]-b[0]).slice(0,3);
      console.log('  원본보다 덜 읽히는 장, '+(back==='dark'?'어두운':'밝은')+' 배경 · '+least.map(([v,r])=>r.seed+'의 '+r.n+'번 '+r.versions.map(x=>x.seen[back]).join('→')).join(' · '));
    }
    const lost=all.slice().sort((a,b)=>a.versions[1].alone.bright-b.versions[1].alone.bright).slice(0,3);
    console.log('  밝은 배경에서 가장 많이 묻히는 장 · '+lost.map(r=>r.seed+'의 '+r.n+'번 '+r.versions.map(x=>x.alone.bright.toFixed(0)).join('→')+'%').join(' · '));
  }
}
function max1(v){return Math.max(1,v);}
