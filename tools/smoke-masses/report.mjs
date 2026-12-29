// How torn the smoke is, how far its shading runs one way and how unlike the
// two sides of the explosion are: for both versions, for each layer and for the
// new version with one of its changes taken out. Also draws the still sheets of
// the records. Reads the product's own drawings.
//   node tools/smoke-masses/report.mjs bomb|blast [last seed] [first seed]
//   node tools/smoke-masses/report.mjs bomb|blast --sheet <file.png> [seed]
import {writeFileSync} from 'node:fs';
import {encodePNG} from '../png.mjs';
import {composite} from '../../upstream/src/core/fx.js';
import {backs,causeNames,effects,lean,outline,sides,smokeCause,smokeDrawing} from './drawings.js';

const [name,...args]=process.argv.slice(2),effect=effects[name];
if(!effect)throw Error('bomb(연막) 또는 blast(지면 폭발)를 적어 주세요.');
const whole=(value,fallback)=>{
  const n=value===undefined?fallback:Number(value);
  if(!Number.isInteger(n)||n<0||n>999999)throw Error('시드는 0~999999의 정수입니다.');
  return n;
};
const mean=list=>list.reduce((n,v)=>n+v,0)/list.length;

if(args[0]==='--sheet'){
  if(!args[1])throw Error('저장할 PNG 경로를 적어 주세요.');
  sheet(args[1],whole(args[2],effect.seeds[0]));
}else measure(whole(args[1],1),whole(args[0],12));

function measure(first,last){
  const {edition,layers,shown}=effect,sums={};
  const without={size:'크기 차이를 뺌',flow:'말리는 흐름을 뺌',tear:'찢겨 흩어짐을 뺌'};
  for(let seed=first;seed<=last;seed++){
    const drawings={'전체 · 원본':smokeDrawing(name,'whole',seed),'전체 · 새 버전':smokeDrawing(name,'whole',seed,edition)};
    for(const cause of causeNames)drawings['전체 · '+without[cause]]=smokeCause(name,cause,seed);
    for(const [kind,key] of Object.entries(layers))for(const e of [undefined,edition])
      drawings[key+' 재료 · '+(e?'새 버전':'원본')]=smokeDrawing(name,kind,seed,e);
    for(const [label,drawing] of Object.entries(drawings))for(const n of shown){
      const f=drawing.read(n),{pieces,torn}=outline(f),{height,share,column}=sides(drawing,f);
      ((sums[label]??={})[n]??=[]).push(name==='bomb'?{pieces,torn,lean:lean(f)}:{pieces,torn,share,height,column});
    }
  }
  const titles={pieces:'조각',torn:'윤곽의 찢김',lean:'명암의 쏠림',share:'좌우 면적비',height:'좌우 높이 차이',column:'기둥 폭의 변화'};
  console.log('시드 '+first+'~'+last+' 평균');
  for(const [label,frames] of Object.entries(sums)){
    console.log(label);
    for(const [n,rows] of Object.entries(frames))
      console.log('  '+n.padStart(3)+'번 | '+Object.keys(rows[0]).map(key=>titles[key]+' '+mean(rows.map(r=>r[key])).toFixed(2)).join(' | '));
  }
}

// One frame in each row, original beside the new version: the complete effect
// on a bright and a dark background, then its layers on a bright one.
function sheet(file,seed){
  const box=name==='bomb'?{left:112,top:112,w:188,h:120}:{left:112,top:176,w:224,h:190},zoom=name==='bomb'?2:1;
  const looks=[['whole','bright'],['whole','dark'],...Object.keys(effect.layers).map(kind=>[kind,'bright'])].flatMap(([kind,back])=>
    [undefined,effect.edition].map(e=>[smokeDrawing(name,kind,seed,e),backs[back]]));
  const width=looks.length*box.w*zoom,height=effect.shown.length*box.h*zoom,image=new Uint8Array(width*height*4);
  effect.shown.forEach((n,r)=>looks.forEach(([drawing,back],c)=>{
    const f=drawing.read(n),rgba=new Uint8Array(f.w*f.h*4);
    composite(f,rgba,back,1);
    for(let y=0;y<box.h*zoom;y++)for(let x=0;x<box.w*zoom;x++){
      const sx=drawing.x-box.left+Math.floor(x/zoom),sy=drawing.y-box.top+Math.floor(y/zoom);
      const inside=sx>=0&&sy>=0&&sx<f.w&&sy<f.h,from=(sy*f.w+sx)*4,edge=x===0||y===0?.8:1;
      for(let s=0;s<4;s++)image[((r*box.h*zoom+y)*width+c*box.w*zoom+x)*4+s]=s<3?(inside?rgba[from+s]:back>>>8*s&255)*edge:255;
    }
  }));
  writeFileSync(file,encodePNG(width,height,image));
  console.log(file+' · '+width+'×'+height+' · 시드 '+seed+' · '+effect.shown.join(', ')+'번');
}
