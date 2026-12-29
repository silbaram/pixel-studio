// How many tongue cells can be told from what is behind them and how much the
// tongues differ in size, for both versions and for each cause on its own, and
// the still sheet used in the record. Reads the product's own drawings.
//   node tools/flamethrower/report.mjs [last seed] [first seed]
//   node tools/flamethrower/report.mjs --sheet <file.png> [seed]
import {writeFileSync} from 'node:fs';
import {encodePNG} from '../png.mjs';
import {composite} from '../../upstream/src/core/fx.js';
import {backs,jetCause,jetDrawing,length,shown,tongues} from './drawings.js';

const edition='varied-tongues',args=process.argv.slice(2);
const whole=(value,fallback)=>{
  const n=value===undefined?fallback:Number(value);
  if(!Number.isInteger(n)||n<0||n>999999)throw Error('시드는 0~999999의 정수입니다.');
  return n;
};
const mean=list=>list.length?list.reduce((n,v)=>n+v,0)/list.length:0;

if(args[0]==='--sheet'){
  if(!args[1])throw Error('저장할 PNG 경로를 적어 주세요.');
  sheet(args[1],whole(args[2],3));
}else measure(whole(args[1],1),whole(args[0],20));

// Every third frame of the loop, the sputter included.
function measure(first,last){
  const cases={
    '원본':seed=>jetDrawing('whole',seed),
    '빛만':seed=>jetCause('light',seed),
    '색만':seed=>jetCause('colour',seed),
    '모양만':seed=>jetCause('shape',seed),
    '새 버전':seed=>jetDrawing('whole',seed,edition)
  };
  const sums={},ratio=[];
  for(let seed=first;seed<=last;seed++){
    const bare=jetCause('none',seed),part={};
    for(const [name,make] of Object.entries(cases)){
      const drawing=make(seed),sum=sums[name]??={cells:[],lit:[],dark:[],plain:[],count:[],wide:[],large:[],tall:[],vary:[]};
      part[name]=0;
      for(let n=0;n<length;n+=3){
        const {cells,clear,groups}=tongues(drawing,bare,n,backs.bright);
        sum.cells.push(cells);
        sum.lit.push(clear);
        part[name]+=clear;
        sum.dark.push(tongues(drawing,bare,n,backs.dark).clear);
        sum.plain.push(tongues(drawing,bare,n,backs.bright,false).clear);
        const sizes=groups.map(g=>g.cells),middle=mean(sizes);
        sum.count.push(groups.length);
        if(!groups.length)continue;
        sum.wide.push(mean(groups.map(g=>g.wide)));
        sum.large.push(Math.max(...sizes));
        sum.tall.push(Math.max(...groups.map(g=>g.tall)));
        sum.vary.push(Math.sqrt(mean(sizes.map(v=>(v-middle)**2)))/middle);
      }
    }
    ratio.push([part['새 버전']/part['원본'],seed]);
  }
  console.log('시드 '+first+'~'+last+'의 전체 효과 평균. 세 장마다 줄기 위로 보이는 불끝을 쟀다.');
  console.log('구분: 불끝이 없을 때와 밝기가 255단계 중 40 이상 다른 칸');
  for(const [name,s] of Object.entries(sums)){
    const total=mean(s.cells),part=key=>mean(s[key]).toFixed(1)+' ('+Math.round(mean(s[key])/total*100)+'%)';
    console.log([name,'보이는 칸 '+total.toFixed(1),'구분 · 밝은 배경 '+part('lit'),'어두운 배경 '+part('dark'),'밝은 배경에 빛 끔 '+part('plain'),
      '갈래 '+mean(s.count).toFixed(1)+'개','굵기 '+mean(s.wide).toFixed(1),'가장 큰 갈래 '+mean(s.large).toFixed(1)+'칸, 높이 '+mean(s.tall).toFixed(1),
      '크기의 흩어짐 '+mean(s.vary).toFixed(2)].join(' | '));
  }
  ratio.sort((a,b)=>a[0]-b[0]);
  console.log('밝은 배경에서 구분되는 칸이 늘지 않은 시드',ratio.filter(([r])=>r<=1).length+'/'+ratio.length,
    '· 가장 불리한 시드',ratio.slice(0,3).map(([r,seed])=>seed+' ('+r.toFixed(2)+'배)').join(', '));
}

// One frame in each row. In pairs, original beside the new version: complete
// effect on a bright and a dark background with light, tongues without light.
function sheet(file,seed){
  const box={left:4,top:26,w:134,h:44},zoom=2;
  const looks=[['whole','bright',1],['whole','dark',1],['tongue','dark',0]].flatMap(([kind,back,light])=>
    [undefined,edition].map(e=>[jetDrawing(kind,seed,e),backs[back],light]));
  const rows=shown.map(n=>looks.map(([drawing,...look])=>[drawing,n,...look]));
  const width=looks.length*box.w*zoom,height=rows.length*box.h*zoom,image=new Uint8Array(width*height*4);
  rows.forEach((row,r)=>row.forEach(([drawing,n,back,light],c)=>{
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
