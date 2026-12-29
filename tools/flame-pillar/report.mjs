// How wide the white core is before and after, how many streaks can be told
// apart inside the flame, and the still sheet used in the record. Reads the
// product's own drawings.
//   node tools/flame-pillar/report.mjs [last seed] [first seed]
//   node tools/flame-pillar/report.mjs --sheet <file.png> [seed]
import {writeFileSync} from 'node:fs';
import {encodePNG} from '../png.mjs';
import {composite} from '../../upstream/src/core/fx.js';
import {backs,glare,grain,pillarDrawing,shown} from './drawings.js';

const edition='slim-core',args=process.argv.slice(2);
const whole=(value,fallback)=>{
  const n=value===undefined?fallback:Number(value);
  if(!Number.isInteger(n)||n<0||n>999999)throw Error('시드는 0~999999의 정수입니다.');
  return n;
};
const both=(kind,seed)=>[undefined,edition].map(e=>pillarDrawing(kind,seed,e));
const mean=list=>list.reduce((n,v)=>n+v,0)/list.length;

if(args[0]==='--sheet'){
  if(!args[1])throw Error('저장할 PNG 경로를 적어 주세요.');
  sheet(args[1],whole(args[2],5));
}else measure(whole(args[1],1),whole(args[0],60));

function measure(first,last){
  const frames=[19,31,43,59,66],keys=['white','pale','streaks','lit'];
  const sums=frames.map(()=>Object.fromEntries(keys.map(key=>[key,[[],[]]])));
  let wider=0,widest=[0,''];
  for(let seed=first;seed<=last;seed++){
    const columns=both('column',seed),effects=both('whole',seed);
    frames.forEach((n,i)=>{
      columns.forEach((column,v)=>{
        const found={...grain(column,n),lit:glare(effects[v],columns[0],n,backs.dark)};
        for(const key of keys)sums[i][key][v].push(found[key]);
      });
      const [was,is]=sums[i].white.map(list=>list.at(-1));
      if(is>=was)wider++;
      if(n>19&&is>widest[0])widest=[is,'시드 '+seed+' '+n+'번'];
    });
  }
  console.log('시드 '+first+'~'+last+' 평균, 원본 → 좁은 흰 심. 밑동과 꼭대기를 뺀 가로줄마다 잰 값');
  console.log('프레임 | 흰 심의 폭 | 흰색과 크림색의 폭 | 구분되는 결의 수 | 빛을 켰을 때 희게 보이는 폭');
  frames.forEach((n,i)=>console.log(String(n).padStart(4),'|',keys.map(key=>
    sums[i][key].map(list=>mean(list).toFixed(1).padStart(4)).join(' → ')).join(' | ')));
  console.log('흰 심이 좁아지지 않은 장면',wider,'· 24번 뒤 가장 넓은 흰 심',widest[0].toFixed(1)+'칸',widest[1]);
}

// Six frames across. Original above the slim core: complete effect with and
// without light on a dark background, then with light on a bright one, and the
// column on its own without light.
function sheet(file,seed){
  const box={left:32,top:166,w:64,h:180},zoom=2,rows=[];
  for(const [kind,back,light] of [['whole','dark',1],['whole','bright',1],['column','dark',0]])
    for(const drawing of both(kind,seed))rows.push([drawing,backs[back],light]);
  const width=shown.length*box.w*zoom,height=rows.length*box.h*zoom,image=new Uint8Array(width*height*4);
  rows.forEach(([drawing,back,light],r)=>shown.forEach((n,c)=>{
    const f=drawing.read(n),rgba=new Uint8Array(f.w*f.h*4);
    composite(f,rgba,back,light);
    for(let y=0;y<box.h*zoom;y++)for(let x=0;x<box.w*zoom;x++){
      const from=((drawing.y-box.top+Math.floor(y/zoom))*f.w+drawing.x-box.left+Math.floor(x/zoom))*4;
      const edge=x===0||y===0?.8:1;
      for(let s=0;s<4;s++)image[((r*box.h*zoom+y)*width+c*box.w*zoom+x)*4+s]=s<3?rgba[from+s]*edge:255;
    }
  }));
  writeFileSync(file,encodePNG(width,height,image));
  console.log(file+' · '+width+'×'+height+' · 시드 '+seed+' · '+shown.join(', ')+'번');
}
