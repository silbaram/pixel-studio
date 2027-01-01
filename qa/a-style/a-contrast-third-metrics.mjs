// node qa/a-style/a-contrast-third-metrics.mjs [--seam]
// Matched samples. Display changes are applied only after studying the geometry.
import {composite} from '../../upstream/src/core/fx.js';
import {contrastStudy} from '../../tools/material-research/contrast-study.js';
import {spikeView} from '../../tools/material-research/ice-spike-view.js';

function values(f,light,mode){
  const dst=new Uint8ClampedArray(f.color.length*4);
  const mono=mode==='mono';
  composite(f,dst,light?(mono?0xe6e6e6:0xdce5ec):(mono?0x161616:0x221710),Number(mode==='color'));
  return Float32Array.from(f.color,(_,i)=>{
    const y=.2126*dst[i*4]+.7152*dst[i*4+1]+.0722*dst[i*4+2];
    return mono?Math.round(y):y;
  });
}
const avg=xs=>xs.reduce((a,b)=>a+b,0)/xs.length;
// Every contact is a shared pixel edge. Sample up to two cells on each
// side, stopping at the next owner so no background contrast leaks in.
function contacts({color:id,w}){
  const pairs=new Map();
  for(let i=0;i<id.length;i++){
    if(!id[i])continue;
    for(const d of [1,w]){
      const j=i+d;
      if(!id[j]||id[i]===id[j])continue;
      const key=Math.min(id[i],id[j])+'-'+Math.max(id[i],id[j]);
      if(!pairs.has(key))pairs.set(key,[]);
      const a=id[i-d]===id[i]?i-d:i,b=id[j+d]===id[j]?j+d:j;
      pairs.get(key).push([i,j,a,b]);
    }
  }
  return [...pairs.values()].filter(p=>p.length>=3);
}
function lowContrast(pairs,y){
  return pairs.filter(p=>p.filter(([i,j,a,b])=>
    Math.max(Math.abs(y[i]-y[j]),Math.abs(y[a]-y[j]),
      Math.abs(y[i]-y[b]),Math.abs(y[a]-y[b]))>=20
  ).length<.3*p.length).length;
}
const seam=process.argv.includes('--seam');
const angles=seam?[45,50,55,60,62,65,70,75,80,85,90]:[0,30,45,60,75,90];
for(const angle of angles){
  const rows=[];
  for(const seed of [5,17,53,79]){
    const study=contrastStudy('spikes',seed),view=seam&&spikeView(seed);
    const prior=study.read(40,angle)[0];
    for(const n of [41,42]){
      const warning=study.read(n,angle)[0],frames=study.read(n,angle,seam?'seam':'third');
      const pairs=seam&&contacts(view(n,angle,'owners'));
      const {w,color}=warning,edge=[],face=[];
      for(let i=0;i<color.length;i++){
        if(color[i]!==0xffffffff)continue;
        face.push(i);
        for(const j of [i-w,i+w,i-1,i+1])if(color[j]>>>24<255)edge.push([i,j]);
      }
      rows.push(frames.map(f=>{
        const data={white:100*face.filter(i=>f.color[i]===0xffffffff).length/face.length};
        for(const mode of ['ink','color','mono']){
          const day=values(f,true,mode),night=values(f,false,mode),before=values(prior,false,mode);
          data[mode+'Ratio']=avg(face.map(i=>night[i]))/avg(face.map(i=>before[i]));
          data[mode+'Edge']=avg(edge.map(([i,j])=>Math.abs(day[i]-day[j])));
          if(seam&&mode==='color'){
            data.pairs=pairs.length;
            data.weak=lowContrast(pairs,day);
          }
        }
        return data;
      }));
    }
  }
  const entry={angle};
  for(const field of Object.keys(rows[0][0])){
    entry[field]=[0,1].map(j=>{
      const values=rows.map(r=>r[j][field]);
      return field==='pairs'||field==='weak'?values.reduce((a,b)=>a+b,0):+avg(values).toFixed(2);
    });
  }
  if(seam)entry.weakPercent=entry.weak.map(x=>+(100*x/entry.pairs[0]).toFixed(1));
  console.log(JSON.stringify(entry));
}
