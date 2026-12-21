import {composite} from '../../upstream/src/core/fx.js';
import {parseSeed} from '../../src/core/seed.js';
import {fps} from '../../tools/material-research/combinations/forms.js';
import {dummy} from '../../tools/style-scenes/battle.js';
import {groups,examples,fireExample} from './fire-guide-model.js';
import {studyAngle} from './view-angle.js';

const $=id=>document.getElementById(id);
const canvas=$('scene'),ctx=canvas.getContext('2d');
const tile=document.createElement('canvas'),ink=tile.getContext('2d');
const controls=['mode','speed','backdrop'];
let view,seed,study,n,start,time,playing,zoom=false;

for(const [title,ids] of groups){
  const section=document.createElement('section'),heading=document.createElement('h3');
  const options=document.createElement('optgroup');
  heading.textContent=options.label=title;
  section.append(heading);
  for(const id of ids){
    const {label,status}=examples[id];
    const link=document.createElement('a'),badge=document.createElement('small');
    link.dataset.example=id;
    badge.textContent=status;
    badge.classList.toggle('selected',status==='기준작');
    link.append(label,badge);
    section.append(link);
    options.append(new Option(label+' · '+status,id));
  }
  $('catalog').append(section);
  $('picker').append(options);
}
const entryLinks=document.querySelectorAll('[data-example]');
const wakeOnly=$('wakeOnly');
const route=$('flightRoute');
const phase=$('campPhase'),angle=$('campAngle');
function url(id){
  const q=new URLSearchParams({view:id,seed});
  if(id==='cool'&&wakeOnly.checked)q.set('layer','wake');
  if(zoom)q.set('zoom','2');
  if(id==='flight'&&route.value==='bend')q.set('route','bend');
  if(id==='camp'){
    if(phase.value==='end')q.set('phase','end');
    if(angle.value!=='30')q.set('angle',angle.value);
  }
  for(const key of controls)if($(key).selectedIndex)q.set(key,$(key).value);
  return '?'+q;
}
function save(){
  history.replaceState(null,'',url(view)+(playing?'':'&frame='+n)+location.hash);
  const selected=examples[view].status==='기준작';
  const atlas=new URLSearchParams({id:'fire.'+(selected?view:'flight'),seed,mode:$('mode').value,
    speed:$('speed').value,backdrop:$('backdrop').value,zoom:zoom?2:1});
  if(selected&&!playing&&route.value==='normal'&&phase.value==='hold')atlas.set('frame',n);
  if(view==='cool'&&wakeOnly.checked)atlas.set('layer','wake');
  $('atlas').href='./catalog.html?'+atlas;
  // Only the dedicated reference shares the guide's timeline and controls.
  // Historical comparisons keep their own frame ranges and review conditions.
  if(view==='flight'){
    const detail=$('links').firstElementChild,target=new URL(detail.href);
    target.searchParams.set('bg',$('backdrop').value);
    target.searchParams.set('mode',$('mode').value);
    if(playing)target.searchParams.delete('frame');
    else target.searchParams.set('frame',n);
    detail.href=target.href;
  }else if(examples[view].status==='기준작'){
    const detail=$('links').firstElementChild,target=new URL(detail.href);
    if(view==='camp'){
      target.searchParams.set('view',study.view);
      target.searchParams.set('angle',angle.value);
    }
    if(view==='cool')target.searchParams.set('layer',wakeOnly.checked?'wake':'all');
    for(const key of controls){
      if($(key).selectedIndex)target.searchParams.set(key,$(key).value);
      else target.searchParams.delete(key);
    }
    if(playing)target.searchParams.delete('frame');
    else target.searchParams.set('frame',n);
    detail.href=target.href;
  }
  for(const a of entryLinks){
    a.href=url(a.dataset.example);
    if(a.dataset.example===view)a.setAttribute('aria-current','page');
    else a.removeAttribute('aria-current');
  }
}
function paint(frame,x,bg,mono){
  const {w,h}=frame;
  if(tile.width!==w||tile.height!==h){tile.width=w;tile.height=h}
  const img=ink.createImageData(w,h),rgba=img.data;
  if(study.target){
    ink.fillStyle=ctx.fillStyle;
    ink.fillRect(0,0,w,h);
    dummy(ink,study.target.x,study.target.y);
    bg=new Uint32Array(ink.getImageData(0,0,w,h).data.buffer);
  }
  composite(frame,rgba,bg,Number($('mode').value==='color'));
  if(mono)for(let i=0;i<rgba.length;i+=4){
    const v=Math.round(.2126*rgba[i]+.7152*rgba[i+1]+.0722*rgba[i+2]);
    rgba[i]=rgba[i+1]=rgba[i+2]=v;
  }
  ink.putImageData(img,0,0);
  ctx.drawImage(tile,Math.round(x-w/2),Math.round((canvas.height-h)/2+(study.y?.(n)??0)));
}
function draw(){
  const frames=study.read(n,wakeOnly.checked?'wake':'all',angle.valueAsNumber);
  if(view==='camp')$('degrees').textContent=angle.value+'°';
  // Keep the camera fixed across the full flight. Only the projectile moves.
  const width=study.x?536:frames[0].w*frames.length;
  const height=view==='flight'?168:frames[0].h;
  if(canvas.width!==width||canvas.height!==height){
    canvas.width=width;
    canvas.height=height;
    resize();
  }
  const mono=$('mode').value==='mono',light=$('backdrop').value==='light';
  const bg=light?(mono?0xe6e6e6:0xdce5ec):(mono?0x161616:0x221710);
  ctx.fillStyle=light?(mono?'#e6e6e6':'#ece5dc'):(mono?'#161616':'#101722');
  canvas.parentElement.style.background=ctx.fillStyle;
  ctx.fillRect(0,0,width,canvas.height);
  frames.forEach((frame,i)=>paint(frame,study.x?width/2+study.x(n):(i+.5)*frame.w,bg,mono));
  $('frame').value=n;
  $('counter').textContent=n+' / '+(study.length-1)+'장';
  for(const b of $('marks').children)b.setAttribute('aria-pressed',String(!playing&&n===Number(b.dataset.frame)));
}
function resize(){
  const ratio=canvas.parentElement.clientWidth/canvas.width;
  $('zoom').hidden=ratio<2;
  const enlarged=ratio>=2&&zoom;
  canvas.style.width=canvas.width*(enlarged?2:1)+'px';
  $('zoom').textContent=enlarged?'원본 크기':'2배 확대';
  $('zoom').setAttribute('aria-pressed',String(enlarged));
  $('time').textContent=(ratio<1?'너비 맞춤':enlarged?'2배':'1배')+' · '+fps+'fps · '+study.length+'장';
}
function seek(index,play=false){
  start=n=index;
  playing=play;
  $('play').textContent=playing?'일시정지':n===study.length-1?'다시 재생':'재생';
  draw();
  time=performance.now();
  save();
}
function load(){
  const q=new URLSearchParams(location.search);
  zoom=q.get('zoom')==='2';
  view=Object.hasOwn(examples,q.get('view'))?q.get('view'):'contact';
  $('wakeControl').hidden=view!=='cool';
  wakeOnly.checked=view==='cool'&&q.get('layer')==='wake';
  route.hidden=view!=='flight';
  route.value=view==='flight'&&q.get('route')==='bend'?'bend':'normal';
  seed=parseSeed(q.get('seed'))??53;
  for(const key of controls){
    $(key).value=q.get(key);
    if($(key).selectedIndex<0)$(key).selectedIndex=0;
  }
  $('campControls').hidden=view!=='camp';
  phase.value=view==='camp'&&q.get('phase')==='end'?'end':'hold';
  angle.value=view==='camp'?studyAngle(q.get('angle'),30):30;
  study=fireExample(view,seed,route.value,phase.value);
  const entry=examples[view];
  for(const key of ['title','status','rule','detail'])$(key).textContent=entry[key];
  $('status').classList.toggle('selected',entry.status==='기준작');
  canvas.setAttribute('aria-label',entry.title);
  $('seed').value=seed;
  $('seed').setCustomValidity('');
  $('frame').max=study.length-1;
  $('picker').value=view;
  $('materials').href='./materials.html?seed='+seed+'#fire';
  $('links').replaceChildren(...entry.links.map(([label,path])=>{
    const a=document.createElement('a'),target=new URL(path,location.href);
    target.searchParams.set('seed',seed);
    if(view==='flight'&&(route.value==='bend'||target.hash==='#fire'))target.searchParams.set('route',route.value);
    a.href=target.href;
    a.textContent=label+' ↗';
    return a;
  }));
  $('marks').replaceChildren(...(study.marks??entry.marks).map(([at,label])=>{
    const b=document.createElement('button');
    b.dataset.frame=at;
    b.textContent=at+' '+label;
    b.onclick=()=>seek(at);
    return b;
  }));
  const at=Number(q.get('frame'));
  const paused=q.has('frame')&&Number.isInteger(at)&&at>=0&&at<study.length;
  seek(paused?at:0,!paused);
  resize();
}
function switchTo(id){
  history.pushState(null,'',url(id));
  load();
}
for(const a of entryLinks)a.onclick=e=>{
  if(e.button||e.ctrlKey||e.shiftKey||e.metaKey||e.altKey)return;
  e.preventDefault();
  switchTo(a.dataset.example);
  if(a.closest('#rules'))document.querySelector('.layout').scrollIntoView({block:'start'});
};
$('picker').onchange=e=>switchTo(e.target.value);
$('seed').oninput=e=>e.target.setCustomValidity('');
$('seeds').onsubmit=e=>{
  e.preventDefault();
  const next=parseSeed($('seed').value);
  if(next==null){
    $('seed').setCustomValidity('0부터 4294967295까지의 정수를 입력하세요.');
    $('seed').reportValidity();
    return;
  }
  seed=next;
  save();
  load();
};
$('zoom').onclick=()=>{zoom=!zoom;resize();save()};
wakeOnly.onchange=()=>{draw();save()};
route.onchange=()=>switchTo('flight');
phase.onchange=()=>switchTo('camp');
angle.oninput=()=>draw();
angle.onchange=()=>save();
$('frame').oninput=e=>seek(e.target.valueAsNumber);
$('prev').onclick=()=>seek((n+study.length-1)%study.length);
$('next').onclick=()=>seek((n+1)%study.length);
$('play').onclick=()=>seek(!playing&&n===study.length-1?0:n,!playing);
for(const key of controls)$(key).onchange=()=>seek(n,playing);
window.addEventListener('resize',resize);
window.addEventListener('popstate',load);
function tick(now){
  if(playing){
    const next=start+Math.floor(Math.max(0,now-time)*fps*Number($('speed').value)/1000);
    if(study.once&&next>=study.length-1)seek(study.length-1);
    else if(next%study.length!==n){n=next%study.length;draw()}
  }
  requestAnimationFrame(tick);
}
load();
requestAnimationFrame(tick);
