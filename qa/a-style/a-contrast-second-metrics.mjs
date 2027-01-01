// Run with node qa/a-style/a-contrast-second-metrics.mjs [angle ...]
// Columns in each row: historical reference, first study, second study.
import {composite} from '../../upstream/src/core/fx.js';
import {contrastStudy} from '../../tools/material-research/contrast-study.js';
import {fireZones} from '../../tools/material-research/fire-zones.js';

const seeds=[5,17,53,79];
const avg=values=>values.reduce((a,b)=>a+b)/values.length;
function report(name,rows){
  const table={};
  for(const k of Object.keys(rows[0][0]))
    table[k]=rows[0].map((_,j)=>+avg(rows.map(r=>r[j][k])).toFixed(2));
  console.log(name,JSON.stringify(table));
}
function Y(f,light,glow){
  const pixels=new Uint8ClampedArray(f.color.length*4);
  composite(f,pixels,light?0xdce5ec:0x221710,Number(glow));
  return Float32Array.from(f.color,(_,i)=>pixels[4*i]*.2126+pixels[4*i+1]*.7152+pixels[4*i+2]*.0722);
}
for(const a of [0,30,45,90]){
  const rows=[];
  for(const seed of seeds){
    const pair=contrastStudy('spikes',seed);
    const before=pair.read(40,a)[0];
    for(const n of [41,42]){
      const frames=[...pair.read(n,a),pair.read(n,a,'second')[1]];
      const {w,color}=frames[0],mask=[],edge=[];
      for(let i=0;i<color.length;i++)if(color[i]===0xffffffff){
        mask.push(i);
        for(const j of [i-w,i+w,i-1,i+1])if(color[j]>>>24<255)edge.push([i,j]);
      }
      rows.push(frames.map(f=>{
        const result={};
        for(const glow of [true,false]){
          const day=Y(f,true,glow),night=Y(f,false,glow),prior=Y(before,false,glow),s=glow?'On':'Off';
          result['edge'+s]=avg(edge.map(([i,j])=>Math.abs(day[i]-day[j])));
          result['dark'+s]=avg(mask.map(i=>night[i]));
          result['jump'+s]=avg(mask.map(i=>night[i]-prior[i]));
        }
        return result;
      }));
    }
  }
  report('spikes '+a,rows);
}

// Temporal covariance of the actual lit tongues. Use a vertical lag of one
// pixel over one frame. Remove stationary highlights at each pixel first.
function motion(frames,w){
  const mean=new Float32Array(frames[0].length);
  for(const frame of frames)for(let i=0;i<mean.length;i++)mean[i]+=frame[i]/frames.length;
  let up=0,down=0,energy=0;
  for(const [n,f] of frames.entries()){
    const g=frames[(n+1)%frames.length];
    for(let i=w;i<f.length-w;i++){
      const v=f[i]-mean[i];
      if(!v)continue;
      up+=v*(g[i-w]-mean[i-w]);
      down+=v*(g[i+w]-mean[i+w]);
      energy+=v*v;
    }
  }
  return 100*(up-down)/energy;
}
for(const a of process.argv.length>2?process.argv.slice(2).map(Number):[30,45,55,60,65,70,75,90]){
  const rows=[],drifts=[];
  for(const seed of seeds){
    const zones=fireZones(seed),signals=[[],[],[]];
    let w;
    for(let n=90;n<180;n++){
      const frames=[zones.read(n,a,'floorPlus','flame'),...zones.compareFolds(n,a,'flame','second')];
      const ground=zones.read(n,a,'floorPlus','ground').color;
      const bed=ground.reduce((cnt,c)=>cnt+Number(!!c),0);
      w=frames[0].w;
      const values=frames.map((f,j)=>{
        const signal=new Uint8Array(f.color.length);
        let area=0,count=0,sum=0;
        for(let i=0;i<f.color.length;i++){
          const c=f.color[i];
          if(!c)continue;
          const y=.2126*(c&255)+.7152*(c>>8&255)+.0722*(c>>16&255);
          sum+=y; area++;
          if(y>=160){count++;signal[i]=1}
        }
        signals[j].push(signal);
        const exposed=ground.reduce((v,c,i)=>v+Number(!!c&&!f.color[i]),0);
        return {count,Y:sum/area,area,coal:100*exposed/bed,top:Math.floor(f.color.findIndex(Boolean)/w)};
      });
      rows.push(values);
      if(a===45&&(seed===17&&n===102||seed===53&&n===120))report('floor '+seed+'/'+n,[values]);
    }
    drifts.push(signals.map(s=>({up:motion(s,w)})));
  }
  report('floor '+a,rows);
  report('motion '+a,drifts);
}
