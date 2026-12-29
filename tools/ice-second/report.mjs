// Numbers of the three drawings of the splinters of the ice spikes and of the snow of the
// blizzard, original → first → second, on the same frames:
//   node tools/ice-second/report.mjs [spikes|blizzard] [seed,… or first-last] [frame step]
//   node tools/ice-second/report.mjs edge [first-last]     only what the picture cuts off
// Of the layer alone: how many cells it has, how much they cover together, how many are close to
// white and nearly opaque. Of the whole effect: in how many cells it is another picture than the
// same one without this layer, and how many of them can be told from it on each background. Then
// the frames with least, those without any, how much of the layer changes from one frame to the
// next with the step from the last one back to the first, and for the spikes the blue cells that
// stand alone in their column along the floor, and how many the picture cuts off.
import {pathToFileURL} from 'node:url';
import {around,called,counts,effects,forms,iceDrawing,outside,seen} from './drawings.js';

const mean=a=>a.reduce((n,v)=>n+v,0)/(a.length||1),differ=(a,b)=>a.reduce((n,v,i)=>n+(v!==b[i]),0);
// The longest row of blue cells close above the floor with nothing blue above or below them, gaps
// of up to two counted in. That is what reads as a dotted line.
export function dotted({whole,rest}){
  const {w,color}=whole,blue=(x,y)=>{const c=color[y*w+x];return c>>>24>0&&(c&255)<150&&(c>>>8&255)<215;};
  let best=0;
  for(const up of [1,2,3,4]){
    const y=-up-whole.oy;
    let run=0,gap=0;
    for(let x=0;x<w;x++){
      if(color[y*w+x]!==rest.color[y*w+x]&&blue(x,y)&&!blue(x,y-1)&&!blue(x,y+1)){run=run?run+1+gap:1;gap=0;best=Math.max(best,run);}
      else if(++gap>2){run=0;gap=0;}
    }
  }
  return best;
}
export function measure(name,seeds,step=1){
  const {length,loop,spans:[[from]],last}=effects[name],rows=[],seams=[];
  for(const seed of seeds){
    const found=forms.map(form=>{
      const {read}=iceDrawing(name,'smoke',seed,form),all=around(name,seed,form),list=[];
      let was;
      for(let n=from;n<=last;n+=step){
        const f=read(n),{whole,rest}=all(n),color=f.color.slice();
        list.push({n,...counts(f),changed:differ(whole.color,rest.color),told:{dark:seen(whole,'dark',rest),bright:seen(whole,'bright',rest)},
          ...name==='spikes'?{dotted:dotted({whole,rest})}:{},moved:was?differ(color,was):null});
        was=color;
      }
      const close=loop&&step===1?differ(read(0).color,read(length-1).color):null,inner=list.map(r=>r.moved).filter(v=>v!==null);
      return {list,seam:close,most:Math.max(...inner),usual:mean(inner)};
    });
    if(loop&&step===1)seams.push({seed,of:found.map(({seam,most,usual})=>({seam,most,usual}))});
    found[0].list.forEach(({n},i)=>rows.push({seed,n,of:found.map(f=>f.list[i])}));
  }
  return {name,rows,seams};
}
export const lostCells=(name,seeds)=>seeds.flatMap(seed=>{
  const all=forms.map(form=>outside(name,seed,form));
  return all[0].map((_,n)=>({seed,n,of:all.map(l=>l[n].length)}));
});
const listed=text=>text.includes('-')?Array.from({length:+text.split('-')[1]-+text.split('-')[0]+1},(_,i)=>+text.split('-')[0]+i):text.split(',').map(Number);
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const [which='',seedList,step='1']=process.argv.slice(2),names=forms.map(form=>called[form]);
  const edge=(name,seeds)=>{
    const rows=lostCells(name,seeds),some=rows.filter(r=>r.of.some(Boolean)),worst=k=>some.filter(r=>r.of[k]).sort((a,b)=>b.of[k]-a.of[k]).slice(0,4).map(r=>r.seed+'의 '+r.n+'번 '+r.of.join('→')).join(' · ');
    console.log('  그림 밖으로 잘린 칸 '+names.map((n,k)=>n+' '+rows.reduce((s,r)=>s+r.of[k],0)).join(' → ')+' · 원본보다 더 잘린 장 '+[1,2].map(k=>rows.filter(r=>r.of[k]>r.of[0]).length).join(' → ')+' · 시드 '+seeds.length+'개, '+rows.length+'장');
    if(some.length)console.log('    1차에서 가장 많은 장 '+(worst(1)||'없음')+' · 보완판 '+(worst(2)||'없음'));
  };
  if(which==='edge')for(const name of Object.keys(effects)){console.log(effects[name].name);edge(name,listed(seedList??'1-40'));}
  else for(const name of which?[which]:Object.keys(effects)){
    const seeds=seedList?listed(seedList):effects[name].seeds,{rows,seams}=measure(name,seeds,+step),used=rows.filter(r=>r.of[0].cells>=12);
    const row=(read,digits=0,list=rows)=>names.map((_,k)=>mean(list.map(r=>read(r.of[k]))).toFixed(digits)).join(' → ');
    const least=(read,k,list=used)=>list.map(r=>[read(r.of[k])/Math.max(1,read(r.of[0])),r]).sort((a,b)=>a[0]-b[0]).slice(0,3).map(([v,r])=>r.seed+'의 '+r.n+'번 '+(100*v).toFixed(0)+'%').join(', ');
    console.log(effects[name].name+' · '+effects[name].noun+' · 시드 '+(seeds.length>24?seeds[0]+'~'+seeds.at(-1):seeds.join(', '))+' · '+rows.length+'장 · '+names.join(' → '));
    console.log('  칸 '+row(m=>m.cells)+' · 모두 더해 불투명한 칸 '+row(m=>m.mass)+' · 희고 단단한 칸 '+row(m=>m.white,1)+', 그중 한 덩이로 붙은 가장 큰 것 '+row(m=>m.lump,1)+' · 가장 큰 장 '+names.map((_,k)=>Math.max(...rows.map(r=>r.of[k].lump))).join(' → '));
    console.log('  전체 효과에서 이 재료를 숨긴 그림과 다른 칸 '+row(m=>m.changed)+' · 그중 읽히는 칸 어두운 배경 '+row(m=>m.told.dark)+', 밝은 배경 '+row(m=>m.told.bright));
    console.log('  아무 칸도 없는 장 '+names.map((_,k)=>rows.filter(r=>!r.of[k].cells).length).join(' → ')+' · 전체에서 읽히는 칸이 없는 장, 어두운 배경 '+names.map((_,k)=>rows.filter(r=>!r.of[k].told.dark).length).join(' → ')+', 밝은 배경 '+names.map((_,k)=>rows.filter(r=>!r.of[k].told.bright).length).join(' → '));
    for(const [title,read] of [['칸',m=>m.cells],['불투명한 양',m=>m.mass],['숨긴 그림과 다른 칸',m=>m.changed]])
      console.log('  원본의 같은 장에 견준 '+title+' · 15% 못 미친 장 '+[1,2].map(k=>used.filter(r=>read(r.of[k])<.15*read(r.of[0])).length).join(' → ')+' · 가장 적은 장 1차 '+least(read,1)+' · 보완판 '+least(read,2));
    for(const back of ['dark','bright'])console.log('  읽히는 칸이 가장 적은 장, '+(back==='dark'?'어두운':'밝은')+' 배경 · '+names.map((label,k)=>label+' '+[...used].sort((a,b)=>a.of[k].told[back]-b.of[k].told[back]).slice(0,2).map(r=>r.seed+'의 '+r.n+'번 '+r.of[k].told[back]).join(', ')).join(' · '));
    if(name==='spikes'){
      const late=rows.filter(r=>r.n>=52);
      console.log('  바닥에 한 줄로 이어진 푸른 점선, 52번부터 '+row(m=>m.dotted,1,late)+'칸 · 가장 긴 것 '+names.map((_,k)=>Math.max(...late.map(r=>r.of[k].dotted))).join(' → '));
      edge(name,seeds);
    }
    if(seams.length)console.log('  장마다 바뀌는 칸 '+names.map((_,k)=>mean(seams.map(s=>s.of[k].usual)).toFixed(0)).join(' → ')+' · 마지막 장에서 첫 장으로 '+names.map((_,k)=>mean(seams.map(s=>s.of[k].seam)).toFixed(0)).join(' → ')+' · 이음매가 돌던 중의 가장 큰 변화보다 큰 시드 '+names.map((_,k)=>seams.filter(s=>s.of[k].seam>s.of[k].most).length).join(' → '));
  }
}
