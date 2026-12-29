// Numbers of the currents of this page, original → new drawing, on the same frames:
//   node tools/bolt-batch-2/report.mjs [effect,…] [first seed] [last seed]
// For the light: how much there is, and how much of it is more than eight cells from
// everything drawn, on the mean of all frames and on the worst one. For the current: how much
// stays where it was a frame ago, how bright it is on the mean and on its darkest frame (0 to
// 255), how much of it is white hot, how much of it is nearly white on the bright background,
// how many cells it has, and how much a line of it closes in.
import {pathToFileURL} from 'node:url';
import {area,boltDrawing,effects,forms,kept,lightOf,picture,strayed} from './drawings.js';
import {enclosed} from '../bolt-batch-1-lit/report.mjs';

const inked=v=>v>>>24>=40;
export function measure(name,seeds){
  const {spans}=effects[name],sums=forms.map(()=>({far:[],amount:[],kept:[],ink:[],white:[],pale:[],cells:[],ring:[]})),ratio=[],empty=[];
  let frames=0;
  for(const seed of seeds){
    const drawings=forms.map(form=>boltDrawing(name,'smoke',seed,form));
    for(const [from,to] of spans){
      const before=[];
      for(let n=from;n<=to;n++){
        const shown=drawings.map(({read})=>{const f=read(n);return {w:f.w,h:f.h,color:f.color.slice(),light:f.light.slice()};}),there=shown.map(f=>f.color.some(Boolean));
        if(there[0]!==there[1])empty.push([seed,n]);
        if(!there[0]){before.length=0;continue;}
        frames++;
        const lit=shown.map(lightOf);
        if(lit[0]>500)ratio.push([lit[1]/lit[0],seed,n]);
        shown.forEach((f,k)=>{
          const sum=sums[k],bright=picture(f,'bright'),own=area(f,40),at=v=>[v,seed,n];
          let ink=0,white=0,pale=0;
          f.color.forEach((v,i)=>{
            if(!inked(v))return;
            const r=v&255,g=v>>>8&255,b=v>>>16&255;
            ink+=.3*r+.59*g+.11*b;white+=Math.min(r,g,b)>=200;pale+=Math.min(bright[i*4],bright[i*4+1],bright[i*4+2])>=248;
          });
          sum.far.push(at(strayed(f)));sum.amount.push(at(lit[k]));sum.cells.push(at(own));sum.ring.push(at(enclosed(f)));
          if(own){sum.ink.push(at(ink/own));sum.white.push(at(100*white/own));sum.pale.push(at(100*pale/own));}
          if(before[k]){const same=kept(f,before[k]);if(same!==null)sum.kept.push(at(same));}
          before[k]=f;
        });
      }
    }
  }
  const mean=a=>a.reduce((x,y)=>x+y[0],0)/(a.length||1),most=a=>a.reduce((x,y)=>y[0]>x[0]?y:x,[-1]),least=a=>a.reduce((x,y)=>y[0]<x[0]?y:x,[1e9]);
  return {name,frames,empty,amount:mean(ratio),least:least(ratio),most:most(ratio),
    versions:sums.map(s=>({far:mean(s.far),worst:most(s.far),kept:mean(s.kept),ink:mean(s.ink),dark:least(s.ink),white:mean(s.white),pale:mean(s.pale),cells:mean(s.cells),few:least(s.cells),ring:mean(s.ring),ringed:100*mean(s.ring.map(([v])=>[+(v>0)])),closed:most(s.ring)}))};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const [which='',from,to]=process.argv.slice(2),names=which?which.split(','):Object.keys(effects).filter(n=>!effects[n].beside);
  for(const name of names){
    const seeds=from===undefined?effects[name].seeds:Array.from({length:+(to??from)-+from+1},(_,i)=>+from+i),m=measure(name,seeds);
    const row=(read,digits=1)=>m.versions.map(v=>read(v).toFixed(digits)).join(' → '),at=([v,seed,n],digits=1)=>v.toFixed(digits)+' ('+seed+'의 '+n+'번)';
    console.log(effects[name].name+' · 시드 '+(from===undefined?seeds.join(', '):seeds[0]+'~'+seeds.at(-1))+' · '+m.frames+'장 · 원본 → 새 그림');
    console.log('  전류에서 먼 빛 '+row(v=>v.far,2)+'% · 가장 먼 한 장 '+m.versions.map(v=>at(v.worst)).join(' → ')+'%');
    console.log('  빛의 양, 원본의 '+(100*m.amount).toFixed(1)+'% · 가장 적은 장 '+at([100*m.least[0],...m.least.slice(1)])+' · 가장 많은 장 '+at([100*m.most[0],...m.most.slice(1)])+' · 한쪽에만 있는 장 '+m.empty.length);
    console.log('  앞 장과 겹침 '+row(v=>v.kept)+'% · 전류의 밝기 '+row(v=>v.ink,0)+' · 가장 어두운 장 '+m.versions.map(v=>at(v.dark,0)).join(' → ')+' · 흰 심 '+row(v=>v.white)+'%');
    console.log('  밝은 배경에서 희게 묻힌 칸 '+row(v=>v.pale)+'% · 전류의 칸 '+row(v=>v.cells,0)+' · 선이 가둔 칸 '+row(v=>v.ring)+', 그런 장 '+row(v=>v.ringed,0)+'%, 가장 많은 장 '+m.versions.map(v=>at(v.closed,0)).join(' → '));
  }
}
