// Numbers of the bolts, original and new, on the same frames:
//   node tools/bolt-batch-1/report.mjs [effect,…] [first seed] [last seed]
// How much of the bolt stays where it was a frame ago while it is there, how much of what
// is seen on the bright background is nearly white, how far the light is from what is
// drawn in one frame and in all of the light together, and how many cells the light
// differs in. The ends of the arc between the rods move apart, so for that one there is also
// how far its brightest cells are from where they were, measured from the rods.
import {pathToFileURL} from 'node:url';
import {area,bends,boltDrawing,effects,forms,kept,picture,strayed} from './drawings.js';

export function measure(name,seeds){
  const {spans}=effects[name],out={};
  const drawings=seeds.map(seed=>forms.map(form=>boltDrawing(name,'smoke',seed,form)));
  const sums=forms.map(()=>({kept:[],bent:[],white:[],strayed:[],cells:[],lit:0,away:0}));
  let light=0,frames=0;
  drawings.forEach((pair,s)=>{
    const before=[];
    for(const [from,to] of spans)for(let n=from;n<=to;n++){
      const shown=pair.map(({read})=>{const f=read(n);return {w:f.w,h:f.h,color:f.color.slice(),light:f.light.slice()};});
      if(!shown[0].color.some(Boolean)&&!shown[1].color.some(Boolean))continue;
      frames++;
      light+=shown[0].light.reduce((c,v,i)=>c+(v!==shown[1].light[i]),0);
      shown.forEach((f,k)=>{
        const sum=sums[k],bright=picture(f,'bright'),own=area(f,40);
        let white=0;
        f.color.forEach((v,i)=>{if(v>>>24>=40&&Math.min(bright[i*4],bright[i*4+1],bright[i*4+2])>=248)white++;});
        if(own)sum.white.push(100*white/own);
        sum.cells.push(own);
        const away=strayed(f);
        sum.strayed.push(away);
        const lit=f.light.reduce((n,v)=>n+Math.max(v&255,v>>>8&255,v>>>16&255),0);
        sum.lit+=lit;
        sum.away+=lit*away/100;
        if(k&&(!out.weak||away-sums[0].strayed.at(-1)>out.weak[2]))out.weak=[seeds[s],n,away-sums[0].strayed.at(-1)];
        if(n>from&&before[k]){
          const same=kept(f,before[k]);
          if(same!==null)sum.kept.push(same);
          if(name==='spark'){
            const [now,was]=[f,before[k]].map(bends);
            now.at.forEach((v,i)=>{if(v!==null&&was.at[i]!==null)sum.bent.push(Math.abs(v-was.at[i])*now.wide);});
          }
        }
        before[k]=f;
      });
    }
  });
  const mean=a=>a.reduce((x,y)=>x+y,0)/a.length;
  return {name,frames,light,...out,bent:name==='spark'?sums.map(s=>[mean(s.bent).toFixed(2),Math.round(100*s.bent.filter(v=>v<1.5).length/s.bent.length)]):null,all:sums.map(s=>+(100*s.away/s.lit).toFixed(1)),...Object.fromEntries(['kept','white','strayed','cells'].map(key=>[key,sums.map(s=>+mean(s[key]).toFixed(1))]))};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const [which='',from,to]=process.argv.slice(2),names=which?which.split(','):Object.keys(effects).filter(n=>!effects[n].beside);
  for(const name of names){
    const seeds=from===undefined?effects[name].seeds:Array.from({length:+(to??from)-+from+1},(_,i)=>+from+i),m=measure(name,seeds);
    console.log(effects[name].name+' · 시드 '+(from===undefined?seeds.join(', '):seeds[0]+'~'+seeds.at(-1))+' · '+m.frames+'장');
    console.log('  앞 장과 겹침 '+m.kept.join(' → ')+'% · 밝은 배경의 흰 칸 '+m.white.join(' → ')+'% · 줄기에서 먼 빛 '+m.strayed.join(' → ')+'%, 빛의 세기까지 치면 '+m.all.join(' → ')+'% · 칸 '+m.cells.join(' → ')+' · 빛이 다른 칸 '+m.light+' · 가장 어긋난 장면 시드 '+m.weak[0]+' '+m.weak[1]+'번 +'+m.weak[2].toFixed(1)+'%p');
    if(m.bent)console.log('  막대를 기준으로 잰 한 장 사이의 움직임 '+m.bent.map(b=>b[0]).join(' → ')+'칸 · 1.5칸 안에 머문 자리 '+m.bent.map(b=>b[1]).join(' → ')+'%');
  }
}
