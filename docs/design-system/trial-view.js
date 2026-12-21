import {composite} from '../../upstream/src/core/fx.js';
import {studyBackgrounds,compareRGB} from '../../tools/material-research/analysis-display.js';
import {materials,trials,trialFor,fps,seeds} from './trial-cases.js';
import {createTrial} from './trial-render.js';
import {measureFlash} from './rule-timing.js';
import {setupReview} from './trial-review.js';

const $=id=>document.getElementById(id);
const seed=$('seed'),bg=$('bg'),zoom=$('zoom'),speed=$('speed'),time=$('time');
const diff=$('diff');
const nativeView=()=>zoom.value==='1'&&speed.value==='1'&&!diff.checked;
const fmt=n=>n.toLocaleString('ko-KR');
let trial,study,range,first,last,mark,n,views,backgrounds,request=null,resume=false,eligible=false;
const reviews=setupReview(entry=>{
  seed.value=entry.seed;bg.value=entry.bg;zoom.value=1;speed.value=1;diff.checked=false;
  open(entry.slug,entry.range,entry.index);
  $('question').scrollIntoView({block:'start'});
});
for(const value of seeds)seed.add(new Option(value,value));

function sync(){
  const url=new URL(location.href);
  url.hash=trial.slug;
  for(const [key,value,def] of [['seed',seed.value,'5'],['bg',bg.value,'dark'],['zoom',zoom.value,'1'],['range',range,0]]){
    if(value===def)url.searchParams.delete(key);
    else url.searchParams.set(key,value);
  }
  history.replaceState({trial:trial.slug},'',url);
}
function nav(label,slug,active){
  const a=document.createElement('a');
  a.textContent=label;a.href='#'+slug;
  if(active)a.setAttribute('aria-current','page');
  return a;
}
function card(title,i){
  const root=$('card').content.firstElementChild.cloneNode(true);
  const canvas=root.querySelector('canvas'),ctx=canvas.getContext('2d'),stats=root.querySelector('.stats');
  const [w,h]=study.meta.size;
  canvas.width=w;canvas.height=h;
  canvas.setAttribute('aria-label',title);
  root.querySelector('span').textContent=i?'시안 '+i:'기준';
  root.querySelector('strong').textContent=title;
  $('cards').append(root);
  const pixels=ctx.createImageData(w,h);
  return {
    center(){
      const z=Number(zoom.value),viewport=canvas.parentElement;
      const [x,y]=trial.timing&&trial.key==='smoke'?[116,149]:materials[trial.key].focus;
      canvas.style.width=w*z+'px';canvas.style.height=h*z+'px';
      viewport.style.height=Math.max(206,Math.min(352,h*z))+'px';
      viewport.scrollLeft=Math.round(x*z-viewport.clientWidth/2);
      viewport.scrollTop=Math.round(y*z-viewport.clientHeight/2);
    },
    draw(f,base){
      const background=backgrounds[bg.value];
      if(typeof background==='number'){
        canvas.parentElement.style.backgroundColor='rgb('+(background&255)+','+((background>>>8)&255)+','+((background>>>16)&255)+')';
      }else canvas.parentElement.style.backgroundColor='#101722';
      composite(f,pixels.data,background);
      const changed=base?compareRGB(base,pixels.data,diff.checked?pixels.data:null).changed:0;
      ctx.putImageData(pixels,0,0);
      if(trial.timing){
        const {rgb,white}=measureFlash(f);
        stats.textContent='가산광 '+fmt(Math.round(rgb/1000))+'　·　순백 '+fmt(white)+'칸';
      }else{
        stats.textContent=i?'원본과 다른 색 '+fmt(changed)+'칸':w+' × '+h+' px　·　원본 30fps';
      }
      return pixels.data;
    }
  };
}
function paint(frame){
  n=frame;
  let base;
  study.read(n).forEach((f,i)=>{
    const pixels=views[i].draw(f,base);
    if(!i)base=pixels;
  });
  time.value=n;
  $('position').textContent=n+'번　·　'+(n/fps).toFixed(2)+'초';
  $('prev').disabled=n===first;$('next').disabled=n===last;
  for(const b of $('beats').children)b.setAttribute('aria-pressed',Number(b.value)===n);
}
function stop(){
  if(request!==null)cancelAnimationFrame(request);
  request=null;
  $('run').textContent=resume?'▶ 이어 재생':'▶ 구간 재생';
}
function seek(frame){
  resume=true;
  stop();
  paint(Math.max(first,Math.min(last,frame)));
}
function play(){
  if(request!==null){resume=true;stop();return}
  const from=resume&&n<last?n:first;
  const dt=1000/(fps*Number(speed.value));
  let nextAt=performance.now()+dt;
  eligible=from===first&&nativeView();
  $('run').textContent='Ⅱ 일시 정지';
  paint(from);
  function tick(now){
    if(now>=nextAt){
      // Step in order even during a slow paint. Never skip a single-frame hit.
      if(n===last){
        if(eligible)reviews.watched();
        if(!$('repeat').checked){resume=false;stop();return}
        eligible=nativeView();
        paint(first);
      }else paint(n+1);
      if(now-nextAt>dt)eligible=false;
      nextAt=Math.max(nextAt+dt,now);
    }
    request=requestAnimationFrame(tick);
  }
  request=requestAnimationFrame(tick);
}

function setupRange(index,candidate=0){
  resume=false;stop();
  range=trial.ranges[index]?index:0;
  [,first,last,mark]=trial.ranges[range];
  time.min=first;time.max=last;
  $('start').textContent=first+'번';$('finish').textContent=last+'번';
  $('ranges').replaceChildren(...trial.ranges.map(([name],i)=>{
    const b=document.createElement('button');
    b.textContent=name;b.setAttribute('aria-pressed',i===range);
    b.onclick=()=>setupRange(i,Number($('candidate').value));
    return b;
  }));
  const energy=study.energy;
  $('timing').hidden=!energy;
  $('beats').replaceChildren();
  if(energy){
    const {first:peak,last:end,native,variant}=energy;
    for(const d of [-2,-1,0,1,2,3]){
      const b=document.createElement('button');
      b.textContent=d===0?'정점':(d>0?'+':'')+d+'장';b.value=peak+d;
      b.onclick=()=>{
        if(peak+d<first||peak+d>last)setupRange(0,Number($('candidate').value));
        seek(peak+d);
      };
      $('beats').append(b);
    }
    const delta=(variant/native-1)*100;
    $('energy').textContent=peak+'~'+end+'번 누적 광량　'+fmt(Math.round(native/1000))+' → '+
      fmt(Math.round(variant/1000))+' ('+(delta>=0?'+':'')+delta.toFixed(1)+'%)　·　가산광 RGB 합 ÷ 1,000';
  }
  sync();
  reviews.setup({trial,seed:Number(seed.value),bg:bg.value,range},candidate);
  center();
  paint(mark);
}
function center(){
  views.forEach(v=>v.center());
  $('mode').textContent=diff.checked?'최대 RGB 차이 · 파랑 1~7 / 연두 8 이상':
    zoom.value!=='1'?'확대 관찰 · 스크롤로 이동':speed.value!=='1'?'느린 재생 · 원인 확인용':'1배 정속 · 평가용';
}
function open(slug,index=0,candidate=0){
  stop();
  trial=trialFor(slug);
  const {key,id}=trial;
  study=createTrial(trial,Number(seed.value));
  backgrounds=studyBackgrounds(...study.meta.size,study.meta.origin[1]);
  $('materials').replaceChildren(...Object.keys(materials).map(k=>{
    const target=trials.find(t=>t.key===k&&t.id===id)??trials.find(t=>t.key===k);
    return nav(materials[k].name,target.slug,k===key);
  }));
  $('studies').replaceChildren(...trials.filter(t=>t.key===key).map(t=>nav(t.name,t.slug,t===trial)));
  $('question').textContent=trial.title;
  $('explain').textContent=trial.detail;
  $('evidence').href='./rules.html#'+trial.rule;
  const other=key==='smoke'?'ice':'smoke';
  $('cross').hidden=id!=='shade';
  $('cross').href='#'+other+'-shade';
  $('cross').textContent=materials[other].name+' 그늘 비교 →';
  $('cards').replaceChildren();
  views=['원본',...trial.options.map(o=>o.label)].map(card);
  setupRange(index,candidate);
}
$('run').onclick=play;
$('prev').onclick=()=>seek(n-1);
$('next').onclick=()=>seek(n+1);
$('mark').onclick=()=>{resume=false;stop();paint(mark)};
time.oninput=()=>seek(Number(time.value));
seed.onchange=()=>open(trial.slug,range,Number($('candidate').value));
bg.onchange=()=>{
  eligible=false;sync();
  reviews.setup({trial,seed:Number(seed.value),bg:bg.value,range},Number($('candidate').value));
  paint(n);
};
zoom.onchange=()=>{eligible=false;sync();center()};
diff.onchange=()=>{eligible=false;center();paint(n)};
speed.onchange=()=>{center();if(request!==null){resume=true;stop();play()}};
document.addEventListener('visibilitychange',()=>{if(document.hidden&&request!==null){resume=true;stop()}});
function restoreLocation(){
  const query=new URLSearchParams(location.search);
  for(const select of [seed,bg,zoom]){
    const value=query.get(select.id);
    select.value=[...select.options].some(o=>o.value===value)?value:select.options[0].value;
  }
  open(location.hash.slice(1),Number(query.get('range')));
}
// Traversing entries with different query strings can fire popstate alone.
// A new hash link inherits the old query, but should start at its own phase.
window.addEventListener('popstate',e=>{
  if(e.state?.trial===location.hash.slice(1))restoreLocation();
});
window.addEventListener('hashchange',()=>{
  const slug=location.hash.slice(1);
  if(slug!==trial.slug)open(slug);
});
restoreLocation();
