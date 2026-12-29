// How well the branches read before and after, how much light is left around
// them, and the still sheet used in the record. Reads the product's own drawings.
//   node tools/frost-nova/report.mjs [last seed]
//   node tools/frost-nova/report.mjs --sheet <file.png> [seed]
import {writeFileSync} from 'node:fs';
import {encodePNG} from '../png.mjs';
import {composite} from '../../upstream/src/core/fx.js';
import {backs,branches,frostDrawing,rise,shown} from './drawings.js';

const edition='narrow-glow',args=process.argv.slice(2),faint=12;
const whole=(value,fallback)=>{
  const n=value===undefined?fallback:Number(value);
  if(!Number.isInteger(n)||n<0||n>999999)throw Error('시드는 0~999999의 정수입니다.');
  return n;
};
const mean=list=>list.reduce((n,v)=>n+v,0)/list.length;
const lost=list=>100*list.filter(v=>v<faint).length/list.length;
const text=list=>mean(list).toFixed(0).padStart(3)+' ('+lost(list).toFixed(0).padStart(3)+'%)';
const still=(drawing,n)=>({x:drawing.x,y:drawing.y,frame:drawing.read(n)});

if(args[0]==='--sheet'){
  if(!args[1])throw Error('저장할 PNG 경로를 적어 주세요.');
  sheet(args[1],whole(args[2],4));
}else measure(whole(args[0],200));

function measure(last){
  const flakes=[undefined,edition].map(e=>frostDrawing('flake',4,e)),frames=[3,6,9,10,11,12];
  console.log('갈래와 곁가지가 옆 빈칸과 다른 정도 0~255, 괄호는 '+faint+' 미만인 칸의 비율');
  console.log('프레임 | 밝은 배경 원본 → 좁은 발광 (빛 끔) | 어두운 배경 원본 → 좁은 발광 | 빛나는 칸 | 가운데 밝기');
  for(const n of frames){
    const [a,b]=flakes.map(d=>still(d,n)),row=(s,back,light)=>text(branches(a,s,backs[back],light));
    const lit=s=>s.frame.light.reduce((c,l)=>c+((l&0xffffff)!==0),0);
    const middle=s=>s.frame.light[(s.y-rise)*s.frame.w+s.x]>>>8&255;
    console.log(String(n).padStart(4),'|',row(a,'bright'),'→',row(b,'bright'),'('+row(a,'bright',false)+')','|',
      row(a,'dark'),'→',row(b,'dark'),'|',lit(a),'→',lit(b),'|',middle(a),'→',middle(b));
  }
  const sums=frames.slice(2).map(()=>[[],[]]);
  let worse=0;
  for(let seed=1;seed<=last;seed++){
    const drawings=[undefined,edition].map(e=>frostDrawing('whole',seed,e));
    frames.slice(2).forEach((n,i)=>{
      const flake=still(flakes[0],n),found=drawings.map(d=>branches(flake,still(d,n),backs.bright));
      found.forEach((list,v)=>sums[i][v].push(...list));
      worse+=mean(found[1])<mean(found[0]);
    });
  }
  console.log('전체 효과, 밝은 배경, 시드 1~'+last);
  frames.slice(2).forEach((n,i)=>console.log(String(n).padStart(4),'|',text(sums[i][0]),'→',text(sums[i][1])));
  console.log('좁은 발광이 더 나쁜 시드와 프레임',worse);
}

// Six frames across. Original above narrow glow: complete effect and snowflake, both backgrounds.
function sheet(file,seed){
  const frames=[3,6,9,10,12,13],box={left:46,top:58,w:92,h:68},zoom=2,rows=[];
  for(const [kind,back] of [['whole','bright'],['flake','bright'],['whole','dark'],['flake','dark']])
    for(const e of [undefined,edition])rows.push([frostDrawing(kind,seed,e),backs[back]]);
  const width=frames.length*box.w*zoom,height=rows.length*box.h*zoom,image=new Uint8Array(width*height*4);
  rows.forEach(([drawing,back],r)=>frames.forEach((n,c)=>{
    const f=drawing.read(n),rgba=new Uint8Array(f.w*f.h*4);
    composite(f,rgba,back,1);
    for(let y=0;y<box.h*zoom;y++)for(let x=0;x<box.w*zoom;x++){
      const from=((drawing.y-box.top+Math.floor(y/zoom))*f.w+drawing.x-box.left+Math.floor(x/zoom))*4;
      const edge=x===0||y===0?.8:1;
      for(let s=0;s<4;s++)image[((r*box.h*zoom+y)*width+c*box.w*zoom+x)*4+s]=s<3?rgba[from+s]*edge:255;
    }
  }));
  writeFileSync(file,encodePNG(width,height,image));
  console.log(file+' · '+width+'×'+height+' · 시드 '+seed+' · '+shown.filter(n=>frames.includes(n)).join(', ')+'번');
}
