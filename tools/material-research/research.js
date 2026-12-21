import {clearFrame,composite} from '../../upstream/src/core/fx.js';
import {createParts,materialFrame} from '../../src/effects/material-parts/index.js';
import {paginate,thumbnail} from '../../studio/materials/browse.js';
import {families,evidence} from './rules.js';
import {inventory} from './classify.js';

const $=id=>document.getElementById(id);
const rows=inventory().map(row=>({...row,id:row.part.id}));
const params=new URLSearchParams(location.search);
const stage=[$('original'),$('single')].map(canvas=>canvas.getContext('2d'));
const family=$('family'),method=$('method'),query=$('query'),time=$('time');
const count=n=>n.toLocaleString('ko-KR');
const needsReview=row=>row.method==='context'||row.method==='mixed';
let current,fx,frame,rgba,at,ticket,started;
const labels=new Map();

function stop(){
  cancelAnimationFrame(ticket);
  ticket=0;
  $('play').textContent='재생';
}

// The split renderer can redraw the very same simulation with different keys.
// Seeking backwards recreates the source to retain its default seed and timing.
function draw(n){
  const {part}=current;
  if(!fx||n<at){
    fx=createParts(part.source);
    at=0;
  }
  while(at<n){fx.update(1/part.fps);at++}
  const bright=$('bright').checked;
  $('detail').classList.toggle('bright',bright);
  for(const [i,ctx] of stage.entries()){
    fx.select(i?[part.key]:undefined);
    fx.draw(clearFrame(frame));
    composite(frame,rgba.data,bright?0xe3dcd8:0x221710);
    ctx.putImageData(rgba,0,0);
  }
  time.value=at;
  document.querySelector('output').textContent=at+' / '+time.max+'f';
}

function tick(now){
  const {fps,frames}=current.part;
  const n=Math.floor(Math.max(0,now-started)*fps/1000)%frames;
  if(at!==n)draw(n);
  ticket=requestAnimationFrame(tick);
}
$('play').onclick=()=>{
  if(ticket)return stop();
  started=performance.now()-at*1000/current.part.fps;
  $('play').textContent='정지';
  ticket=requestAnimationFrame(tick);
};
function seek(n){
  stop();
  draw((n+current.part.frames)%current.part.frames);
}
time.oninput=()=>seek(Number(time.value));
$('prev').onclick=()=>seek(at-1);
$('next').onclick=()=>seek(at+1);
$('poster').onclick=()=>seek(current.part.poster);
$('bright').onchange=()=>{if(current)draw(at)};
document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()});

function select(row){
  stop();
  current=row;
  const {part,theme,family:material,reason}=row;
  for(const [item,button] of labels)button.setAttribute('aria-pressed',item===row);
  $('title').textContent=part.title+' · '+part.label;
  $('key').textContent=part.id;
  $('interval').textContent='표시 범위 '+part.first+'–'+part.last+'f · '+part.fps+'fps';
  $('topic').textContent=families[theme];
  $('material').textContent=families[material];
  $('role').textContent=part.roleName;
  $('reason').textContent=evidence[row.method]+' · '+reason+(needsReview(row)?' · 추가 판독 필요':'');
  $('library').href='../../pages/materials.html?part='+encodeURIComponent(part.id);
  time.max=part.frames-1;
  fx=null;
  frame=materialFrame(part.source);
  for(const ctx of stage){
    ctx.canvas.width=frame.w;
    ctx.canvas.height=frame.h;
  }
  rgba=stage[0].createImageData(frame.w,frame.h);
  draw(part.poster);
}

function renderPage(items){
  const list=$('list');
  list.replaceChildren();
  list.scrollTop=0;
  labels.clear();
  for(const row of items){
    const {part}=row;
    const button=document.createElement('button');
    const thumb=document.createElement('span'),label=document.createElement('span'),meta=document.createElement('span');
    thumb.className='thumb';
    thumbnail(thumb,part);
    label.textContent=part.title+' · '+part.label;
    meta.className='meta';
    meta.textContent=families[row.family]+'　'+evidence[row.method];
    label.append(meta);
    button.append(thumb,label);
    button.onclick=()=>select(row);
    labels.set(row,button);
    list.append(button);
  }
  select(items.find(r=>r===current)??items[0]);
  const active=labels.get(current);
  list.scrollTop=Math.max(0,active.offsetTop-list.firstElementChild.offsetTop-list.clientHeight/2);
}

function filter(preferred=current?.part.id){
  stop();
  const words=query.value.trim().normalize('NFC').toLowerCase().split(/\s+/);
  const matches=rows.filter(r=>{
    if(family.value&&family.value!==r.family)return false;
    if(method.value==='review'&&!needsReview(r))return false;
    if(method.value&&method.value!=='review'&&r.method!==method.value)return false;
    return words.every(w=>r.part.terms.includes(w)||families[r.family].includes(w));
  });
  $('count').textContent=count(matches.length)+'개';
  $('detail').hidden=!matches.length;
  if(!matches.length){
    current=null;
    $('list').textContent='검색 결과가 없습니다. 검색어나 필터를 바꿔 보세요.';
    $('pages').replaceChildren();
    return;
  }
  current=matches.find(r=>r.part.id===preferred)??matches[0];
  paginate(matches,[$('pages')],renderPage,current.id,{size:18});
}

for(const [id,name] of Object.entries(families))family.add(new Option(name,id));
for(const [id,name] of Object.entries(evidence))method.add(new Option(name,id));
if(Object.hasOwn(families,params.get('family')))family.value=params.get('family');
if(['review',...Object.keys(evidence)].includes(params.get('method')))method.value=params.get('method');
query.value=params.get('q')??'';
family.onchange=method.onchange=query.oninput=()=>filter();
$('filters').onsubmit=event=>event.preventDefault();
$('filters').onreset=()=>queueMicrotask(()=>filter('lightning/lightning-strike#bolt'));
$('work').hidden=false;
filter(params.get('part')??'lightning/lightning-strike#bolt');
$('loading').hidden=true;
