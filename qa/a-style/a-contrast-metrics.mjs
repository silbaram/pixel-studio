// Run from the project root with node qa/a-style/a-contrast-metrics.mjs.
// Descriptors of these drawings only. None of these numbers measures recognition.
import {contrastStudy} from '../../tools/material-research/contrast-study.js';
import {composite} from '../../upstream/src/core/fx.js';
import {orbPower} from '../../tools/material-research/electric-orb.js';
import {fireZones} from '../../tools/material-research/fire-zones.js';

const seeds=[5,17,53,79],angles=[0,30,45,90];
const mean=a=>a.reduce((x,y)=>x+y,0)/a.length;
const round=n=>Math.round(n*100)/100;
function luminance(f,light=true,glow=true){
  const pixels=new Uint8ClampedArray(f.color.length*4);
  composite(f,pixels,light?0xdce5ec:0x221710,Number(glow));
  return Float32Array.from(f.color,(_,i)=>pixels[4*i]*.2126+pixels[4*i+1]*.7152+pixels[4*i+2]*.0722);
}
function report(label,rows){
  const fields=Object.keys(rows[0][0]);
  console.log(label,JSON.stringify(Object.fromEntries(fields.map(k=>
    [k,[0,1].map(j=>round(mean(rows.map(r=>r[j][k]))))]))));
}

function charge(f){
  const l=luminance(f);
  const body=[],stroke=[];
  for(let y=60;y<=84;y++)for(let x=76;x<=100;x++){
    const d=Math.hypot(x+.5-88,y+.5-72);
    if(d>12)continue;
    const i=y*f.w+x;
    body.push(l[i]);
    if(d>=4){
      // Bright positive ridges with a darker neighbour on BOTH sides.
      const ridge=Math.max(l[i]-Math.max(l[i-1],l[i+1]),l[i]-Math.max(l[i-f.w],l[i+f.w]));
      if(ridge>=45)stroke.push(ridge);
    }
  }
  return {dark:100*body.filter(v=>v<70).length/body.length,Y:mean(body),ridges:stroke.length};
}
const full=[],idle=[];
for(const seed of seeds){
  const study=contrastStudy('orb',seed);
  for(let n=0;n<study.length;n++){
    const r=study.read(n).map(charge);
    if(!orbPower(n))idle.push(r);
    if(orbPower(n)===1)full.push(r);
    if(seed===5&&[0,20].includes(n))report('orb 5/'+n,[r]);
  }
}
report('orb rest',idle);
report('orb peak',full);

for(const [key,warn] of [['spikes',41],['block',19]]){
  const rows=[],overhead=[];
  for(const seed of seeds){
    const pair=contrastStudy(key,seed);
    for(const n of [warn,warn+1])for(const angle of angles){
      const frames=pair.read(n,angle);
      const {w,color}=frames[0];
      const mask=[],edge=[];
      for(let i=0;i<color.length;i++){
        if(color[i]!==0xffffffff)continue;
        mask.push(i);
        for(const j of [i-w,i+w,i-1,i+1])if(color[j]>>>24<255)edge.push([i,j]);
      }
      const values=frames.map(f=>{
        const on=luminance(f),off=luminance(f,true,false),night=luminance(f,false);
        const energy=mask.map(i=>night[i]);
        return {on:mean(edge.map(([i,j])=>Math.abs(on[i]-on[j]))),
          off:mean(edge.map(([i,j])=>Math.abs(off[i]-off[j]))),
          night:mean(energy),min:Math.min(...energy),hot:100*energy.filter(y=>y>=220).length/energy.length};
      });
      rows.push(values);
      if(angle===90)overhead.push(values);
    }
  }
  report(key,rows);
  report(key+' 90',overhead);
  console.log('lowest warning Y',Math.min(...rows.map(r=>r[1].min)));
}

function bright(f){
  const Y=luminance(f,false,false);
  let count=0,vertical=0,area=0,first=f.h;
  for(let i=0;i<Y.length;i++){
    if(!f.color[i])continue;
    first=Math.min(first,Math.floor(i/f.w));
    area++;
    if(Y[i]<160)continue;
    count++;
    if(Y[i+f.w]>=160&&Y[i+2*f.w]>=160&&Y[i+3*f.w]>=160)vertical++;
  }
  return {count,vertical,area,first};
}
const floor=[];
for(const seed of seeds){
  const zone=fireZones(seed),rows=[];
  for(let n=90;n<180;n++){
    const [a,b]=zone.compareFolds(n,45,'flame');
    const ground=zone.read(n,45,'floorPlus','ground');
    const base=ground.color.reduce((sum,c)=>sum+Number(!!c),0);
    const values=[a,b].map(f=>({...bright(f),
      exposed:100*ground.color.reduce((sum,c,i)=>sum+Number(!!c&&!f.color[i]),0)/base}));
    if(seed===17&&n===102||seed===53&&n===120)report('floor '+seed+'/'+n,[values]);
    rows.push(values);
  }
  floor.push(...rows);
}
report('floor 45',floor);
console.log('max change of upper extent',Math.max(...floor.map(([a,b])=>Math.abs(b.first-a.first))));
