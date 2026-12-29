// Numbers of the bolts of this page, original → first drawing → second, on the same frames:
//   node tools/bolt-batch-1-lit/report.mjs [effect,…] [first seed] [last seed]
// For the light: how much there is, how much of it is more than eight cells from everything
// drawn, on the mean of all frames and on the worst one. For the bolt: how much stays where
// it was a frame ago, how bright it is on the mean and on its darkest frame (0 to 255), how
// much of it is nearly white on the bright background, and how much of the page's black is
// closed in by a line.
import {pathToFileURL} from 'node:url';
import {area,boltDrawing,effects,forms,kept,lightOf,picture,strayed} from './drawings.js';

const inked=v=>v>>>24>=40;
// Cells that no line covers and that cannot be reached from outside, in patches of six and more.
export function enclosed({w,h,color}){
  const seen=new Uint8Array(w*h);
  let all=0;
  for(let i=0;i<w*h;i++){
    if(seen[i]||inked(color[i]))continue;
    const stack=[i];
    let cells=0,open=false;
    seen[i]=1;
    while(stack.length){
      const j=stack.pop(),x=j%w,y=(j-x)/w;
      cells++;
      open||=!x||!y||x===w-1||y===h-1;
      for(const [u,v] of [[x-1,y],[x+1,y],[x,y-1],[x,y+1]]){
        const k=v*w+u;
        if(u>=0&&v>=0&&u<w&&v<h&&!seen[k]&&!inked(color[k])){seen[k]=1;stack.push(k);}
      }
    }
    if(!open&&cells>=6)all+=cells;
  }
  return all;
}
export function measure(name,seeds){
  const {spans}=effects[name],sums=forms.map(()=>({light:[],far:[],kept:[],ink:[],white:[],cells:[],ring:[],worst:[-1]})),ratio=[];
  for(const seed of seeds){
    const drawings=forms.map(form=>boltDrawing(name,'smoke',seed,form));
    for(const [from,to] of spans){
      const before=[];
      for(let n=from;n<=to;n++){
        const shown=drawings.map(({read})=>{const f=read(n);return {w:f.w,h:f.h,color:f.color.slice(),light:f.light.slice()};});
        if(!shown[0].color.some(Boolean))continue;
        const lit=shown.map(lightOf);
        // The last frames of a discharge have next to no light.
        if(lit[0]>500)ratio.push([lit[2]/lit[0],seed,n]);
        shown.forEach((f,k)=>{
          const sum=sums[k],bright=picture(f,'bright'),own=area(f,40),far=strayed(f);
          let ink=0,white=0;
          f.color.forEach((v,i)=>{if(inked(v)){ink+=.3*(v&255)+.59*(v>>>8&255)+.11*(v>>>16&255);white+=Math.min(bright[i*4],bright[i*4+1],bright[i*4+2])>=248;}});
          sum.light.push(lit[k]);sum.far.push(far);sum.cells.push(own);sum.ring.push(enclosed(f));
          if(far>sum.worst[0])sum.worst=[far,seed,n];
          if(own){sum.ink.push([ink/own,seed,n]);sum.white.push(100*white/own);}
          if(before[k]){const same=kept(f,before[k]);if(same!==null)sum.kept.push(same);}
          before[k]=f;
        });
      }
    }
  }
  const mean=a=>a.reduce((x,y)=>x+y,0)/(a.length||1);
  ratio.sort((a,b)=>a[0]-b[0]);
  return {name,frames:sums[0].light.length,amount:mean(ratio.map(r=>r[0])),least:ratio[0],most:ratio.at(-1),
    versions:sums.map(s=>({far:mean(s.far),worst:s.worst,kept:mean(s.kept),ink:mean(s.ink.map(v=>v[0])),dark:s.ink.reduce((a,b)=>b[0]<a[0]?b:a),white:mean(s.white),cells:mean(s.cells),ring:mean(s.ring),ringed:100*mean(s.ring.map(v=>v>0))}))};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const [which='',from,to]=process.argv.slice(2),names=which?which.split(','):Object.keys(effects).filter(n=>!effects[n].beside);
  for(const name of names){
    const seeds=from===undefined?effects[name].seeds:Array.from({length:+(to??from)-+from+1},(_,i)=>+from+i),m=measure(name,seeds);
    const row=(read,digits=1)=>m.versions.map(v=>read(v).toFixed(digits)).join(' → '),at=([v,seed,n],digits=1)=>v.toFixed(digits)+' ('+seed+'의 '+n+'번)';
    console.log(effects[name].name+' · 시드 '+(from===undefined?seeds.join(', '):seeds[0]+'~'+seeds.at(-1))+' · '+m.frames+'장 · 원본 → 첫 검토판 → 보완판');
    console.log('  줄기에서 먼 빛 '+row(v=>v.far,2)+'% · 가장 먼 한 장 '+m.versions.map(v=>at(v.worst)).join(' → ')+'%');
    console.log('  빛의 양, 원본의 '+(100*m.amount).toFixed(1)+'% · 가장 적은 장 '+at([100*m.least[0],...m.least.slice(1)])+' · 가장 많은 장 '+at([100*m.most[0],...m.most.slice(1)]));
    console.log('  앞 장과 겹침 '+row(v=>v.kept)+'% · 줄기의 밝기 '+row(v=>v.ink,0)+' · 가장 어두운 장 '+m.versions.map(v=>at(v.dark,0)).join(' → '));
    console.log('  밝은 배경의 흰 칸 '+row(v=>v.white)+'% · 줄기의 칸 '+row(v=>v.cells,0)+' · 선이 가둔 칸 '+row(v=>v.ring)+', 그런 장 '+row(v=>v.ringed,0)+'%');
  }
}
