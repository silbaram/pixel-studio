// Core, body and light of one strike before and after, over many seeds, and
// the still sheet used in the record. Reads the product's own drawings.
//   node tools/ball-lightning/report.mjs [last seed]
//   node tools/ball-lightning/report.mjs --sheet <file.png> [seed]
import {writeFileSync} from 'node:fs';
import {encodePNG} from '../png.mjs';
import {composite} from '../../upstream/src/core/fx.js';
import {ballDrawing,shown,strike} from './drawings.js';

const edition='held-path',args=process.argv.slice(2);
const whole=(value,fallback)=>{
  const n=value===undefined?fallback:Number(value);
  if(!Number.isInteger(n)||n<0||n>999999)throw Error('시드는 0~999999의 정수입니다.');
  return n;
};
if(args[0]==='--sheet'){
  if(!args[1])throw Error('저장할 PNG 경로를 적어 주세요.');
  sheet(args[1],whole(args[2],9));
}else measure(whole(args[0],500));

function measure(last){
  const versions=[undefined,edition],frames=[62,63,64,65];
  const sums=versions.map(()=>frames.map(()=>({core:0,body:0,light:0})));
  let thicker=0,oldThicker=0,different=0;
  for(let seed=1;seed<=last;seed++){
    const drawn=versions.map(v=>{const {read}=ballDrawing('bolt',seed,v);return frames.map(read);});
    if(drawn[0][0].color.some((c,i)=>c!==drawn[1][0].color[i]||drawn[0][0].light[i]!==drawn[1][0].light[i]))different++;
    const cores=drawn.map((list,v)=>list.map((f,i)=>{
      const row=sums[v][i];
      let core=0;
      for(const c of f.color){if(c)row.body++;if(c>>>24&&(c&0xffffff)===0xffffff)core++;}
      for(const l of f.light)row.light+=(l&255)+(l>>>8&255)+(l>>>16&255);
      row.core+=core;
      return core;
    }));
    const grows=list=>list.some((n,i)=>i&&n>list[i-1]);
    oldThicker+=grows(cores[0]);
    thicker+=grows(cores[1]);
  }
  for(const [v,name] of ['원본','경로 유지'].entries())
    console.log(name,sums[v].map(({core,body,light},i)=>'F'+frames[i]+' 심 '+Math.round(core/last)+' 몸통 '+Math.round(body/last)+
      ' 빛 '+Math.round(light/sums[v][0].light*100)+'%').join(' | '));
  console.log('시드 1~'+last+' · F'+strike.first+' 그림이 원본과 다른 시드 '+different+'개 · 심이 도중에 다시 굵어지는 시드: 원본 '+oldThicker+'개, 경로 유지 '+thicker+'개');
}

function sheet(file,seed){
  const dark=[16,23,33],bright=[221,226,235],scale=3,w=72,h=62;
  const rows=[['whole',dark],['bolt',dark],['whole',bright]].flatMap(([kind,back])=>[undefined,edition].map(v=>({...ballDrawing(kind,seed,v),back})));
  const width=w*scale*shown.length,height=h*scale*rows.length,rgba=new Uint8ClampedArray(width*height*4).fill(255);
  for(const [r,{read,x:ox,y:oy,back}] of rows.entries())for(const [c,n] of shown.entries()){
    const f=read(n),picture=new Uint8ClampedArray(f.w*f.h*4);
    composite(f,picture,(back[2]<<16|back[1]<<8|back[0])>>>0);
    for(let y=1;y<h*scale;y++)for(let x=1;x<w*scale;x++){
      const sx=ox-30+Math.floor(x/scale),sy=oy-54+Math.floor(y/scale),to=((r*h*scale+y)*width+c*w*scale+x)*4;
      const inside=sx>=0&&sy>=0&&sx<f.w&&sy<f.h;
      for(let i=0;i<3;i++)rgba[to+i]=inside?picture[(sy*f.w+sx)*4+i]:back[i];
    }
  }
  // Grid lines between the cells.
  for(let y=0;y<height;y++)for(let x=0;x<width;x++)
    if(!(x%(w*scale))||!(y%(h*scale)))rgba.set([84,99,120],(y*width+x)*4);
  writeFileSync(file,encodePNG(width,height,rgba));
  console.log('시드 '+seed+' · F'+shown.join(', ')+' · 위에서부터 원본과 경로 유지: 전체 어두운 배경, 줄기만, 전체 밝은 배경 → '+file);
}
