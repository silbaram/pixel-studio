// Numbers of the arcs of a plasma explosion, original → first drawing → new one, on the same
// frames:
//   node tools/plasma-arcs/report.mjs [first seed] [last seed]     the current alone
//   node tools/plasma-arcs/report.mjs apart [seed,…]               the effect as a whole beside its layers
// For the current: how many cells its lines close in, all together and in the largest ring,
// how often and how many frames in a row; the same after every line has been made wider by a
// cell on each side, which closes a gap of one or two; how much is drawn, how bright, how much
// light there is and how much of it lies more than eight cells from everything drawn; how
// much stays where it was a frame ago, how far its centre moves, and how far out it reaches.
// For the whole: cells in which the complete effect differs from the bundle of its layers and
// from the work file with a cue for each. Counting them is not enough, as places can come and
// go and leave the sum as it was. So every place is looked up in those of the original.
import {pathToFileURL} from 'node:url';
import {createBundlePlayer} from '../../src/effects/material-parts/bundle.js';
import {area,boltBundle,boltDrawing,called,effects,forms,kept,lightOf,rings,shine,strayed} from './drawings.js';

const inked=v=>v>>>24>=40,copy=f=>({w:f.w,h:f.h,color:f.color.slice(),light:f.light.slice()}),sum=a=>a.reduce((n,v)=>n+v,0),mean=a=>sum(a)/(a.length||1);
export function widened({w,h,color}){
  const wide=new Uint32Array(w*h);
  color.forEach((v,i)=>{
    if(!inked(v))return;
    const x=i%w,y=(i-x)/w;
    for(let q=Math.max(0,y-1);q<=Math.min(h-1,y+1);q++)for(let p=Math.max(0,x-1);p<=Math.min(w-1,x+1);p++)wide[q*w+p]=0xff000000;
  });
  return {w,h,color:wide};
}
function measured(f,last,x0,y0){
  const cells=area(f,40),light=lightOf(f),closed=rings(f);
  let sx=0,sy=0,out=0,white=0;
  f.color.forEach((v,i)=>{
    if(!inked(v))return;
    const x=i%f.w,y=(i-x)/f.w;
    sx+=x;sy+=y;out=Math.max(out,Math.hypot(x-x0,y-y0));white+=Math.min(v&255,v>>>8&255,v>>>16&255)>=200;
  });
  return {cells,light,far:light?light*strayed(f)/100:0,ring:sum(closed),widest:closed[0]??0,near:sum(rings(widened(f))),
    ink:cells?shine(f):null,white:cells?100*white/cells:null,kept:last?kept(f,last):null,out,centre:cells?[sx/cells,sy/cells]:null};
}
// Every frame of these seeds that has a current, with the measures of the three versions.
export function measure(seeds){
  const frames=[];
  for(const seed of seeds){
    const drawings=forms.map(form=>boltDrawing('plasma','smoke',seed,form));
    let last=[];
    for(let n=0;n<=25;n++){
      const shown=drawings.map(d=>copy(d.read(n)));
      if(shown.some(f=>f.color.some(Boolean)))frames.push({seed,n,of:shown.map((f,k)=>measured(f,last[k],drawings[k].x,drawings[k].y))});
      last=shown;
    }
  }
  return frames;
}
// The most frames in a row of one seed in which `far` holds, and on which seed.
export function longest(frames,holds){
  let most=0,count=0,where,was;
  for(const f of frames){
    count=holds(f)?(was?.seed===f.seed&&was.n===f.n-1?count:0)+1:0;
    if(count>most){most=count;where=f.seed;}
    was=f;
  }
  return [most,where];
}
// The cells in which the complete effect and its layers differ: as [frame,x,y] from the place
// the effect stands on, with both colours, and how many cells of light do.
export function apart(seed,form,path='bundle'){
  const whole=boltDrawing('plasma','whole',seed,form),cells=new Map();
  let light=0,looked=0;
  const compare=(n,f,g,x0,y0)=>{
    for(let y=0;y<g.h;y++)for(let x=0;x<g.w;x++){
      const u=x-x0+whole.x,v=y-y0+whole.y;
      if(u<0||v<0||u>=f.w||v>=f.h)continue;
      const i=v*f.w+u,j=y*g.w+x;
      looked++;light+=f.light[i]!==g.light[j];
      if(f.color[i]!==g.color[j])cells.set([n,x-x0,y-y0].join(),[f.color[i],g.color[j]]);
    }
  };
  const player=path==='bundle'?createBundlePlayer(boltBundle('plasma',seed,form)):boltDrawing('plasma','file',seed,form);
  for(let n=0;n<effects.plasma.length;n++){
    const f=whole.read(n);
    if(path==='bundle'){const b=player.render(n);compare(n,f,b,-b.ox,-b.oy);}
    else compare(n,f,player.read(n),player.x,player.y);
  }
  return {cells,light,looked};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const [first,second]=process.argv.slice(2),names=forms.map(form=>called[form]);
  if(first==='apart'){
    const seeds=second?second.split(',').map(Number):effects.plasma.seeds;
    console.log(effects.plasma.name+' · 완성 효과와 재료를 겹친 그림 · 시드 '+seeds.join(', ')+' · '+effects.plasma.length+'장씩');
    for(const [path,title] of [['bundle','한 번에 그리는 재료 묶음'],['file','재료마다 큐를 둔 작업 파일']]){
      const all=forms.map(()=>({cells:0,light:0,added:[],gone:0,other:0}));
      for(const seed of seeds){
        const found=forms.map(form=>apart(seed,form,path)),[was]=found;
        found.forEach(({cells,light},k)=>{
          const row=all[k];
          row.cells+=cells.size;row.light+=light;
          for(const [at,pair] of cells)if(!was.cells.has(at))row.added.push([seed,at,pair]);else row.other+=String(pair)!==String(was.cells.get(at));
          for(const at of was.cells.keys())row.gone+=!cells.has(at);
        });
      }
      console.log(' '+title);
      all.forEach((r,k)=>console.log('  '+names[k]+' · 색이 다른 칸 '+r.cells+' · 빛이 다른 칸 '+r.light+(k?' · 원본에 없던 자리 '+r.added.length+' · 없어진 자리 '+r.gone+' · 같은 자리의 다른 색 '+r.other:'')
        +(path==='bundle'&&r.added.length?'\n    '+r.added.map(([seed,at,pair])=>'시드 '+seed+' '+at.replace(/^(\d+),(.*)$/,'$1번 ($2)')+' '+pair.map(v=>v.toString(16).padStart(8,'0')).join('/')).join(', '):'')));
    }
  }else{
    const seeds=first===undefined?effects.plasma.seeds:Array.from({length:+(second??first)-+first+1},(_,i)=>+first+i),frames=measure(seeds);
    const row=(read,digits=0,list=frames)=>forms.map((_,k)=>{const v=list.map(f=>read(f.of[k],f)).filter(v=>v!==null);return mean(v).toFixed(digits);}).join(' → ');
    const top=(key,sign=1,share=v=>v)=>forms.map((_,k)=>{const f=frames.reduce((a,b)=>sign*(share(b.of[k][key],b)??-Infinity*sign)>sign*(share(a.of[k][key],a)??-Infinity*sign)?b:a);return share(f.of[k][key],f).toFixed(0)+' ('+f.seed+'의 '+f.n+'번)';}).join(' → ');
    const many=(key,least)=>forms.map((_,k)=>frames.filter(f=>f.of[k][key]>=least).length).join(' → '),run=(key,least)=>forms.map((_,k)=>{const [most,seed]=longest(frames,f=>f.of[k][key]>=least);return most?most+' (시드 '+seed+')':'0';}).join(' → ');
    const part=(from,to)=>frames.filter(({n})=>n>=from&&n<=to),lit=frames.filter(f=>f.of[0].light>500),shares=k=>lit.map(f=>[100*f.of[k].light/f.of[0].light,f]);
    console.log(effects.plasma.name+'의 방전 · 시드 '+(first===undefined?seeds.join(', '):seeds[0]+'~'+seeds.at(-1))+' · '+frames.length+'장 · '+names.join(' → '));
    console.log('  고리가 가둔 칸, 장의 합계 평균 '+row(m=>m.ring,1)+' · 고리가 있는 장 '+row(m=>100*(m.ring>0),1)+'%');
    console.log('    합계가 가장 큰 장 '+top('ring')+' · 고리 하나로 가장 큰 것 '+top('widest'));
    console.log('    합계 50 이상인 장 '+many('ring',50)+' · 100 이상 '+many('ring',100)+' · 200 이상 '+many('ring',200)+' · 600 이상 '+many('ring',600));
    console.log('    이어진 장, 6칸 이상 '+run('ring',6)+' · 100칸 이상 '+run('ring',100));
    console.log('  한두 칸 틈까지 이으면, 평균 '+row(m=>m.near,1)+' · 그런 장 '+row(m=>100*(m.near>0),1)+'% · 100 이상 '+many('near',100)+' · 200 이상 '+many('near',200)+' · 가장 큰 장 '+top('near')+' · 100 이상 이어진 장 '+run('near',100));
    console.log('  그려진 칸 '+row(m=>m.cells)+' · 0~10번 '+row(m=>m.cells,0,part(0,10))+' · 11~17번 '+row(m=>m.cells,0,part(11,17))+' · 18~22번 '+row(m=>m.cells,0,part(18,22))+' · 23번부터 '+(part(23,25).length?row(m=>m.cells,0,part(23,25)):'없음'));
    console.log('  밝기 '+row(m=>m.ink)+' · 가장 어두운 장 '+top('ink',-1)+' · 흰 칸 '+row(m=>m.white)+'%');
    console.log('  빛 0~10번 '+row(m=>m.light,0,part(0,10))+' · 18~22번 '+row(m=>m.light,0,part(18,22))+' · 원본의 같은 장을 100으로 '+[1,2].map(k=>{const v=shares(k),sorted=v.map(([x])=>x).sort((a,b)=>a-b);return mean(sorted).toFixed(1)+' ('+sorted[0].toFixed(0)+'~'+sorted.at(-1).toFixed(0)+')';}).join(' → '));
    console.log('  전류에서 먼 빛, 모두에서 '+forms.map((_,k)=>(100*sum(frames.map(f=>f.of[k].far))/sum(frames.map(f=>f.of[k].light))).toFixed(3)).join(' → ')+'% · 가장 먼 장 '+top('far',1,(v,f)=>f.of.map(m=>m.far).includes(v)?100*v/(f.of.find(m=>m.far===v).light||1):0)+'%');
    console.log('  앞 장과 겹침 '+row(m=>m.kept,1)+'% · 가운데가 옮겨 간 거리 '+forms.map((_,k)=>mean(frames.flatMap((f,i)=>{const was=frames[i-1];return was?.seed===f.seed&&f.of[k].centre&&was.of[k].centre?[Math.hypot(...f.of[k].centre.map((v,j)=>v-was.of[k].centre[j]))]:[];})).toFixed(2)).join(' → ')+'칸 · 0~10번이 뻗은 거리 '+row(m=>m.out,1,part(0,10))+'칸');
  }
}
