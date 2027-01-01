// node qa/a-style/a-projectile-metrics.mjs [--signals]
// The dummy disk is a geometric measurement aid, not a recognition model.
import {projectileStudy,elements,routes,endings} from '../../tools/material-research/projectiles.js';
import {composite} from '../../upstream/src/core/fx.js';

function measure(f,pt){
  const pixels=new Uint8ClampedArray(f.w*f.h*4);
  composite(f,pixels,0,1);
  let energy=0,alpha=0,disk=0;
  for(let i=0;i<f.color.length;i++){
    energy+=.2126*pixels[i*4]+.7152*pixels[i*4+1]+.0722*pixels[i*4+2];
  }
  for(let y=-13;y<=13;y++)for(let x=-13;x<=13;x++){
    if(x*x+y*y>13*13)continue;
    alpha+=(f.color[pt.x+x+f.w*(pt.y+y)]>>>24)/255;
    disk++;
  }
  return {energy,cover:100*alpha/disk};
}

function last(s,end,layer){
  for(let i=s.length-1;i>=s.stop;i--){
    const f=s.read(i,end,layer);
    if(f.color.some(c=>c>>>24)||f.light.some(c=>c&0xffffff))return i-s.stop;
  }
  return -1;
}

function sweep(material){
  let cases=0,peak=0,clipped=0;
  for(const seed of [5,17,53,79])for(const route of routes){
    const limit=projectileStudy(material,seed,route).stop;
    for(let stop=1;stop<=limit;stop++){
      const s=projectileStudy(material,seed,route,stop);
      const pre=measure(s.read(stop-1),s.target).energy;
      cases++;
      for(const end of endings){
        for(let i=stop;i<s.length;i++){
          const f=s.read(i,end),{w,h}=f;
          const drawn=j=>f.color[j]>>>24||f.light[j]&0xffffff;
          for(let j=0;j<w;j++)if(drawn(j)||drawn(j+w*(h-1)))clipped++;
          for(let j=0;j<w*h;j+=w)if(drawn(j)||drawn(j+w-1))clipped++;
          if(end==='expire')peak=Math.max(peak,measure(f,s.target).energy/pre);
        }
      }
    }
  }
  console.log(material,{cases,peak,clipped});
}

for(const material of elements){
  for(const end of endings){
    const rows=[];
    for(const seed of [5,17,53,79])for(const route of routes){
      const s=projectileStudy(material,seed,route);
      const pre=measure(s.read(s.stop-1,end),s.target);
      const series=Array.from({length:s.length-s.stop},(_,i)=>measure(s.read(s.stop+i,end),s.target));
      const peak=Math.max(...series.map(d=>d.cover));
      rows.push({
        signalEnergy:series[0].energy/pre.energy,
        peakEnergy:Math.max(...series.map(d=>d.energy))/pre.energy,
        peakCover:peak,
        stillUnder10:1+series.findLastIndex(d=>d.cover>=10),
        front:last(s,end,'front'),trail:last(s,end,'trail'),all:last(s,end,'all')
      });
    }
    const result={};
    for(const key of Object.keys(rows[0])){
      const values=rows.map(r=>r[key]);
      result[key]=[Math.min(...values),Math.max(...values)].map(v=>+v.toFixed(2));
    }
    console.log(material,end,JSON.stringify(result));
  }
  if(process.argv.includes('--signals'))sweep(material);
}
