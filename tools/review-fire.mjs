import {withoutAdjustments} from './material-quality/baseline.mjs';
import assert from 'node:assert/strict';
import {mkdirSync,writeFileSync} from 'node:fs';
import {materialSources} from '../src/effects/material-parts/index.js';
import {materialCatalog,getMaterial} from '../src/effects/material-parts/catalog.js';
import {qualityDescription,qualityVersion} from '../src/effects/material-parts/quality.js';
import {newBundle,createBundlePlayer} from '../src/effects/material-parts/bundle.js';
import {composite} from '../upstream/src/core/fx.js';
import {serializeGuidedDocument} from '../src/core/guided-authoring.js';
import {fireExample} from '../studio/combat/fire-example.js';
import {encodePNG} from './png.mjs';
import {reviewGroups,stageOf} from './material-quality/report.mjs';
import {backgrounds} from './material-quality/measure.mjs';
import {changedPixels} from './material-quality/contribution.mjs';

const out=new URL('../artifacts/material-quality/fire/',import.meta.url);
mkdirSync(out,{recursive:true});
const save=(name,data)=>writeFileSync(new URL(name,out),data);
const sources=new Map(materialSources.map(s=>[s.id,s]));
const ids=reviewGroups.flat();
const others=materialCatalog.filter(p=>stageOf(p)===3&&!ids.includes(p.id));
assert.equal(ids.length,30);
assert.equal(others.length,235);
const example=fireExample();
for(const doc of [withoutAdjustments(example),example])save(doc.id+'.guided.json',serializeGuidedDocument(doc));

function player(parts,enhanced){
  const seed=sources.get(parts[0].source).meta.options.seed;
  return createBundlePlayer({...newBundle(),timing:'original',options:{seed},layers:parts.map(({id})=>({
    id,delay:0,hidden:false,...(enhanced&&qualityDescription(id)?{quality:{version:qualityVersion,strength:100}}:{})
  }))});
}

function pixels(frame,bg){
  const data=new Uint8ClampedArray(frame.w*frame.h*4);
  composite(frame,data,bg);
  return data;
}
// Two separate textures keep the opposite background from bleeding
// through the crop at fractional browser zoom or odd grid positions.
function images(data,w,h){
  const size=w*h*4;
  return [0,1].map(i=>encodePNG(w,h,data.subarray(i*size,(i+1)*size)).toString('base64'));
}
const pictures=(png,w,h,alt)=>png.map((data,i)=>`<img width="${w}" height="${h}" src="data:image/png;base64,${data}" alt="${alt} · ${i?'밝은':'어두운'} 배경">`).join('');

// Trim identical padding on both sides and both backgrounds. The scale and
// camera stay identical, including when only the additive light changes.
function picture(frames,rect){
  const [x,y,x1,y1]=rect,w=x1-x,h=y1-y;
  const data=new Uint8ClampedArray(w*h*4*4);
  const delta=[];
  for(const [row,bg] of Object.values(backgrounds).entries()){
    const [a,b]=frames.map(f=>pixels(f,bg));
    delta.push(changedPixels(a,b));
    for(const [col,rgba] of [a,b].entries())for(let j=0;j<h;j++){
      const start=((j+y)*frames[0].w+x)*4;
      data.set(rgba.subarray(start,start+4*w),((j+row*h)*w*2+col*w)*4);
    }
  }
  return {png:images(data,w*2,h),w,h,delta};
}
function bounds(frames){
  const {w,h}=frames[0];
  let left=w,top=h,right=0,bottom=0;
  for(const f of frames)for(let i=0;i<w*h;i++)if(f.color[i]||f.light[i]&0xffffff){
    const x=i%w,y=Math.floor(i/w);
    left=Math.min(left,x);top=Math.min(top,y);right=Math.max(right,x+1);bottom=Math.max(bottom,y+1);
  }
  return [Math.max(0,left-3),Math.max(0,top-3),Math.min(w,right+3),Math.min(h,bottom+3)];
}
const groups=new Map();
// The first white flash intentionally survives. Show the point at which
// its release and the reflected light diverge from the original.
const sample=p=>({flare:3,pool:12,lights:1}[p.key]??p.poster);
for(const id of new Set(ids.map(key=>getMaterial(key).source))){
  const parts=materialCatalog.filter(p=>p.source===id);
  const pair=[player(parts,false),player(parts,true)];
  const times=new Set(parts.map(sample));
  const frames=new Map();
  for(const i of [...times].sort((a,b)=>a-b)){
    const duo=pair.map(p=>p.render(i));
    frames.set(i,picture(duo,bounds(duo)));
  }
  groups.set(id,frames);
}
const rows=ids.map(id=>{
  const p=getMaterial(id),seed=sources.get(p.source).meta.options.seed;
  const at=sample(p);
  const duo=[false,true].map(on=>player([p],on).render(at));
  const solo=picture(duo,bounds(duo)),group=groups.get(p.source).get(at);
  const changed=['color','light'].some(k=>duo[0][k].some((v,i)=>v!==duo[1][k][i]));
  assert.equal(changed,!!qualityDescription(id),id);
  return {id,seed,label:p.label,title:p.title,at,desc:qualityDescription(id),solo,group};
});
const count=rows.filter(r=>r.desc).length;
// Other sources have no approved profiles yet. Keep their alpha and
// additive planes intact and inspect a real composite of each poster.
const inventory=others.map(p=>{
  const frame=player([p],false).render(p.poster);
  const [x,y,r,b]=bounds([frame]);
  const w=r-x,h=b-y;
  assert.ok(w>0&&h>0,p.id);
  const data=new Uint8ClampedArray(w*h*8);
  for(const [row,bg] of Object.values(backgrounds).entries()){
    const rgba=pixels(frame,bg);
    for(let j=0;j<h;j++){
      const start=((j+y)*frame.w+x)*4;
      data.set(rgba.subarray(start,start+w*4),(j+h*row)*w*4);
    }
  }
  return {p,w,h,png:images(data,w,h)};
});
const card=({w,h,png},caption)=>`<figure><figcaption>${caption}　·　원본 / 검토 결과</figcaption><div style="--aspect:${2*w}/${h}">${pictures(png,w*2,h,'왼쪽 원본, 오른쪽 검토 결과')}</div></figure>`;
const html=`<!DOCTYPE html><html lang="ko"><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>파이어볼과 대폭발 · 재료 비교</title>
<style>
*{box-sizing:border-box}body{background:#0b111a;color:#e4edf7;font:15px/1.6 system-ui,sans-serif;max-width:1160px;margin:auto;padding:0 16px 36px}
header{padding-top:24px}h1{font-size:26px;letter-spacing:-1px;margin:0}p,small{color:#b9c9df;margin:5px 0}nav{padding:12px 0;position:sticky;top:0;background:#0b111afa;z-index:2;display:flex;gap:10px;flex-wrap:wrap}
a,button{font:inherit;color:#dceaff;background:#1a2839;border-radius:7px;border:1px solid #3d5167;padding:6px 11px;cursor:pointer;text-decoration:none}
article{background:#14202e;border:1px solid #2d4055;border-radius:14px;margin-top:14px;padding:16px;scroll-margin:90px}
h2{margin:0;font-size:17px}small{float:right}em{font-style:normal;color:#bff487}section{display:grid;grid-template-columns:1fr 1fr;gap:14px}
figure{margin:0;min-width:0}figcaption{font-size:13px;margin:8px 0;color:#bdd1e4}
figure div{position:relative;aspect-ratio:var(--aspect);width:100%;overflow:hidden}
img{display:block;width:100%;height:100%;image-rendering:pixelated}
figure div:after{position:absolute;left:50%;top:0;height:100%;border-left:1px solid #718096;content:''}
body:not(.light) img:last-child,.light img:first-child{display:none}.stage{display:grid;place-items:center;background:#101722;border-radius:7px;height:235px;overflow:hidden}.light .stage{background:#d8dce3}
@media(max-width:740px){section{grid-template-columns:1fr}small{float:none;display:block}nav{font-size:13px}h1{font-size:21px}}
#others{scroll-margin:140px;margin-top:28px}.gallery{display:grid;grid-template-columns:repeat(auto-fill,minmax(126px,1fr));gap:7px}
.gallery .stage{height:92px}.gallery figcaption{font-size:12px}.gallery figure div:after{display:none}
</style><header><h1>파이어볼과 대폭발 · 재료 30개</h1>
<p>개선판 ${count}개 · 원본 유지 ${30-count}개　/　왼쪽은 원본, 오른쪽은 개선판입니다.</p>
<p>단독은 한 재료만 표시합니다. 전체는 같은 시드와 시점에서 채택된 개선판을 모두 100% 적용한 조합입니다. 16개 레이어 전투 예제와 구성 수가 다릅니다.</p></header>
<nav><a href="#fire">파이어볼</a><a href="#blast">대폭발</a><a href="#others">나머지 재료</a><button id="background">밝은 배경 보기</button></nav>
${rows.map((r,i)=>`<article id="${i===0?'fire':i===8?'blast':'row'+i}"><small>시드 ${r.seed} · ${r.at} F</small><h2>${i+1}. ${r.title} · ${r.label}　<em>${r.desc?'개선':'원본 유지'}</em></h2>
<p>${r.desc??'이 재료의 출력은 유지하고 전체 조합에서 다른 재료와의 겹침을 확인했습니다.'}</p>
<section>${card(r.solo,'재료 단독')}${card(r.group,'전체 조합')}</section></article>`).join('')}
<h2 id="others">나머지 불·폭발 재료 235개</h2><p>이 재료들은 원본을 유지합니다. 각 이미지는 단독 대표 프레임입니다.</p>
${[...new Set(others.map(p=>p.source))].map(id=>`<h3>${sources.get(id).title}</h3><section class="gallery">${inventory.filter(row=>row.p.source===id).map(({p,w,h,png})=>`<figure title="${p.id}"><figcaption>${p.label} · ${p.poster} F</figcaption><div style="--aspect:${w}/${h}">${pictures(png,w,h,p.label)}</div></figure>`).join('')}</section>`).join('')}
<script>
for(const box of document.querySelectorAll('figure div')){
  const stage=document.createElement('div');stage.className='stage';box.replaceWith(stage);stage.append(box);
  const img=box.querySelector('img');
  function fit(){
    const w=+img.getAttribute('width'),h=+img.getAttribute('height');
    const s=Math.min(stage.clientWidth/w,stage.clientHeight/h);
    box.style.width=w*(s>=1?Math.floor(s):s)+'px';
  }
  new ResizeObserver(fit).observe(stage);fit();
}
document.querySelector('#background').onclick=function(){
  this.textContent=document.body.classList.toggle('light')?'어두운 배경 보기':'밝은 배경 보기';
};
</script></html>`;
save('index.html',html);
save('review.json',JSON.stringify(rows.map(({solo,group,...r})=>({...r,solo:solo.delta,group:group.delta})),null,2));
console.log('Reviewed',rows.length,'materials,',count,'adopted. Comparison:',out.href);
