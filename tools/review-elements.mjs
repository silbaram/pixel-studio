import {withoutAdjustments} from './material-quality/baseline.mjs';
import {mkdirSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {elementExample,elementExamples} from '../studio/combat/element-example.js';
import {serializeGuidedDocument} from '../src/core/guided-authoring.js';
import {materialCatalog} from '../src/effects/material-parts/catalog.js';
import {qualityDescription} from '../src/effects/material-parts/quality.js';
import {stageOf} from './material-quality/report.mjs';
import {backgrounds} from './material-quality/measure.mjs';
import {capture,samples,tile} from './material-quality/element-scenes.mjs';
import {encodePNG} from './png.mjs';

const out=new URL('../artifacts/material-quality/elements/',import.meta.url);
mkdirSync(out,{recursive:true});
const save=(file,data)=>writeFileSync(new URL(file,out),data);
const sources=new Set(Object.values(elementExamples).map(e=>e.source));
const rows=materialCatalog.filter(p=>stageOf(p)===4);
assert.equal(rows.length,315);
const table=rows.map(p=>[p.id,p.title,p.label,qualityDescription(p.id)?'개선판 제공':
  sources.has(p.source)?'원본 유지':'후속 검토',qualityDescription(p.id)??'']);
save('inventory.csv','\ufeff'+[['ID','원본','재료','상태','보정 내용'],...table].map(row=>
  row.map(s=>'"'+s.replaceAll('"','""')+'"').join(',')).join('\r\n'));

// Rows share the same sampled events, crop and background. Keep a 1px
// separator and use no image resizing or canvas filtering in the report.
function sheet(type,pair,bg,step){
  const rows=pair.map(frames=>frames.map(f=>tile(f,type,bg,step)));
  const {w,h}=rows[0][0],width=(w+1)*rows[0].length-1;
  const data=new Uint8ClampedArray(width*(h*2+1)*4);
  rows.forEach((tiles,row)=>tiles.forEach(({rgba},col)=>{
    for(let y=0;y<h;y++)data.set(rgba.subarray(y*w*4,(y+1)*w*4),
      ((row*(h+1)+y)*width+col*(w+1))*4);
  }));
  return encodePNG(width,h*2+1,data);
}

let sections='';
for(const [type,{name}] of Object.entries(elementExamples)){
  let links='',images='';
  for(const seed of [undefined,73]){
    const pair=[false,true].map(enhanced=>{
      const example=elementExample(type,seed);
      const doc=enhanced?example:withoutAdjustments(example);
      if(seed===undefined){
        const filename=doc.id+'.guided.json';
        save(filename,serializeGuidedDocument(doc));
        links+='<a href="'+filename+'" download>'+(enhanced?'개선판':'원본')+' 작업 파일</a>';
      }
      return samples[type].map(capture(doc));
    });
    for(const [bg,color] of Object.entries(backgrounds))for(const step of [1,2]){
      const key=[seed??'default',bg,step].join('-');
      const file=type+'-'+key+'.png';
      save(file,sheet(type,pair,color,step));
      images+='<img data-key="'+key+'" src="'+file+'" alt="'+name+' 원본과 개선판" hidden>';
    }
  }
  sections+='<section><header><h2>'+name+'</h2>'+links+'</header><div class="scroll"><figure><figcaption>'+
    samples[type].map(at=>'<span>'+at+'f</span>').join('')+'</figcaption>'+images+'</figure></div></section>';
}
save('index.html',`<!doctype html><html lang="ko"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>네 속성 전투 비교 · Pixel VFX Studio</title>
<style>
*{box-sizing:border-box}body{margin:auto;padding:16px;max-width:1110px;background:#10171e;color:#e4edf8;font:15px/1.5 system-ui}
header,nav{display:flex;gap:12px;align-items:center;flex-wrap:wrap}nav{position:sticky;top:0;padding:12px 0;background:#10171e}
h1{font-size:24px}h2{font-size:18px;margin-right:auto}a,strong{color:#b1f584}select{font:inherit;padding:6px;background:#1d3141;color:white;border-radius:5px}
section{padding:0 12px 16px;background:#1d2c39;margin:12px 0;border-radius:10px}.scroll{overflow-x:auto}
figure{width:max-content;margin:auto}figcaption{display:grid;grid-template-columns:repeat(6,1fr);text-align:center;color:#a9cbe5}
img{vertical-align:top;image-rendering:pixelated}p{color:#b8c9d6}</style>
<h1>네 속성 전투 비교</h1>
<p>전투 테스트의 같은 시점과 위치에서 비교합니다. 30프레임이 1초입니다. 물과 바람은 마지막 칸에서 첫 칸으로 이어집니다.</p>
<nav><strong>위 원본 · 아래 개선판</strong>
<select aria-label="시드"><option value="default">원본 시드</option><option value="73">시드 73</option></select>
<select aria-label="배경"><option value="dark">어두운 배경</option><option value="bright">밝은 배경</option></select>
<select aria-label="크기"><option value="1">100%</option><option value="2">50%</option></select>
<a href="inventory.csv">315개 검토 목록</a></nav>
${sections}<p>작업 파일은 원본 시드를 사용합니다. 스킬 제작이나 전투 테스트의 작업 파일 열기에서 불러오세요.</p>
<script>
function show(){
 const key=Array.from(document.querySelectorAll('select'),s=>s.value).join('-');
 for(const img of document.images)img.hidden=img.dataset.key!==key;
}
document.onchange=show;
show();
</script></html>`);
console.log('artifacts/material-quality/elements/index.html ·',table.length,'layers ·',table.filter(r=>r[4]).length,'enhanced');
