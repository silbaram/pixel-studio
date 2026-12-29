// The three drawings that were revised before they were registered: original, first drawing and the confirmed revision on one
// seed and one frame.
const $=id=>document.getElementById(id);
import {effects} from '../remaining-review/catalog.js';
const available=effects.filter(e=>e.revision);
const items=Object.fromEntries(available.map(e=>[e.key,{...e,...e.revision}]));
for(const [i,entry] of available.entries()){
  const btn=document.createElement('button');
  btn.dataset.id=entry.key;
  btn.style.setProperty('--hue',['#ffc47d','#8ecaff','#9fe9ff'][i]);
  const canvas=document.createElement('canvas'),label=document.createElement('span'),info=document.createElement('small');
  canvas.width=canvas.height=1;
  info.textContent='0'+(i+1)+'　단발 · '+entry.frames+'F';
  label.append(info,entry.title);btn.append(canvas,label);$('tabs').append(btn);
}

const tabs=[...document.querySelectorAll('nav button')],stage=$('stage'),panes=[...document.querySelectorAll('.pane')];
const seek=$('seek'),seed=$('seed'),pair=$('pair'),tags=[...stage.querySelectorAll('.tag')];
const boards=panes.map(p=>p.querySelector('canvas')),pens=boards.map(c=>c.getContext('2d',{alpha:false}));
const NAMES=['오리지널','첫판','확정판'];
// Which drawing each open pane shows. Two versions use the outer panes, so that one can be wiped over the other.
let versions=[0,1,2],slots=[0,1,2];
const worker=new Worker(new URL('./renderer.js',import.meta.url),{type:'module'});
let once=false;
let id,item,n=0,task=0,rev=0,ready=false,busy=false,queued=false,running=false,preparing=false;
let bg='#0c1221',lit=true,split=false,rate=1,raf=0,clock=0,prepared=false,autostart=false;
let thumbs=new Set(),thumbBusy=false;
const pad=v=>String(v).padStart(3,'0');
const params=new URLSearchParams(location.search);
let swap=params.get('swap')!=='0';
let actor=params.get('actor')!=='0';
function send(type,fields={}){worker.postMessage({type,task,...fields});}
function adjust(){
  const p=panes[0], scale=Number($('zoom').value)||Math.min((p.clientWidth-18)/item.w,(p.clientHeight-50)/item.h);
  stage.classList.toggle('reduced',$('zoom').value==='.5');
  for(const c of boards){
    c.style.width=Math.round(item.w*scale)+'px';c.style.height=Math.round(item.h*scale)+'px';
  }
  for(const p of panes){p.scrollLeft=(p.scrollWidth-p.clientWidth)/2;p.scrollTop=(p.scrollHeight-p.clientHeight)/2;}
}
panes.forEach(p=>p.onscroll=()=>{
  if(split||p.hidden)return;
  for(const other of panes)if(other!==p&&!other.hidden){other.scrollLeft=p.scrollLeft;other.scrollTop=p.scrollTop;}
});
function storeUrl() {
  const q=new URLSearchParams({effect:id,pair:pair.value,frame:n,seed:seed.value});
  q.set('actor',actor?'1':'0');
  if(!swap&&!$('swap').hidden)q.set('swap','0');
  if(rate!==1)q.set('speed',rate);
  if(!lit)q.set('light','0');
  if(bg!=='#0c1221')q.set('bg','light');
  if(split)q.set('cut',$('wipe').value);
  if($('zoom').value!=='0')q.set('zoom',$('zoom').value);
  history.replaceState(null,'',location.pathname+'?'+q);
}
function background(){
  if(!swap||!item.source.startsWith('transitions/'))return bg;
  const next=n>=Math.floor(item.frames/2);
  return bg==='#0c1221'?(next?'#644158':'#254e66'):(next?'#f6d6af':'#c6e5f4');
}
function paint(){
  if(!ready)return;
  if(busy){queued=true;return;}
  busy=true;queued=false;
  send('frame',{n,rev,bg:background(),lit});
}
function showFrame(m){
  for(const [i,side] of m.sides.entries()){
    const c=pens[slots[i]];
    c.fillStyle=m.bg;c.fillRect(0,0,c.canvas.width,c.canvas.height);
    c.putImageData(new ImageData(side.rgba,side.w,side.h),side.x,side.y);
  }
  $('counter').textContent='F'+pad(m.n)+' / '+pad(item.frames-1);
  seek.value=m.n;
  for(const b of $('keys').querySelectorAll('[data-frame]'))b.setAttribute('aria-pressed',Number(b.dataset.frame)===m.n);
}
function stop(write=true){
  once=running=preparing=autostart=false;cancelAnimationFrame(raf);
  send('pause');$('play').textContent='▶ 반복 재생';
  $('status').textContent='';
  if(write&&item){storeUrl();if(queued||busy){rev++;paint();}}
}
function tick(now){
  if(!running)return;
  const elapsed=now-clock,dt=1000/(30*rate);
  if(elapsed>=dt){
    const advance=Math.floor(elapsed/dt);
    clock+=advance*dt;
    if(once&&n+advance>=item.frames-1){go(item.frames-1);return;}
    n=(n+advance)%item.frames;paint();
  }
  raf=requestAnimationFrame(tick);
}
function play(){
  if(!ready){autostart=true;return;}
  if(!prepared){
    preparing=true;
    $('play').textContent='Ⅱ 정지';
    $('status').textContent='선택한 그림을 한 번씩 그리고 있어요.';
    send('prepare');return;
  }
  if(document.hidden||running)return;
  running=true;preparing=false;$('play').textContent='Ⅱ 정지';$('status').textContent='';
  clock=performance.now();raf=requestAnimationFrame(tick);
}
function go(v){
  stop(false);n=(v+item.frames)%item.frames;rev++;paint();storeUrl();
}
function requestedSeed(){
  return seed.value===''?item.seed:Math.min(999999,Math.max(0,Math.floor(Number(seed.value)||0)));
}
function choose(key, s, frame, autoplay=false, playOnceOnly=false){
  stop(false);task++;rev++;ready=prepared=busy=queued=false;
  $('capture').disabled=$('save').disabled=true;
  if(id!==key)$('plane').value='';
  const triple=pair.value==='012';
  if(triple&&split)setSplit(false);
  versions=[...pair.value].map(Number);slots=triple?[0,1,2]:[0,2];
  stage.classList.toggle('triple',triple);
  $('split').parentElement.hidden=triple;panes[1].hidden=tags[1].hidden=!triple;
  $('plane').hidden=true;
  id=key;item=items[key];autostart=autoplay&&!document.hidden;once=autostart&&playOnceOnly;
  n=Number.isInteger(frame)?Math.min(item.frames-1,Math.max(0,frame)):item.pose;
  $('error').hidden=true;
  for(const tab of tabs)tab.setAttribute('aria-pressed',tab.dataset.id===id);
  for(const [i,version] of versions.entries()){
    const slot=slots[i],c=boards[slot],factor=version?2:1;
    c.width=item.w*factor;c.height=item.h*factor;
    pens[slot].fillStyle=bg;pens[slot].fillRect(0,0,c.width,c.height);
    c.setAttribute('aria-label',NAMES[version]);
    tags[slot].firstElementChild.textContent=NAMES[version];
    tags[slot].lastElementChild.textContent=c.width+' × '+c.height;
  }
  document.title=item.title+' 비교 — Pixel Studio';
  $('title').textContent=item.title;$('blurb').textContent=item.text;
  $('actor').hidden=!item.actor;
  $('swap').hidden=!item.source.startsWith('transitions/');
  $('swap').setAttribute('aria-pressed',String(swap));
  $('actor').setAttribute('aria-pressed',String(actor));
  $('actor').textContent=actor?'인물 숨기기':'인물 보기';
  $('save').textContent=NAMES[versions.at(-1)]+' PNG ↓';
  const note=!$('swap').hidden?'장면 교체를 켜면 F'+Math.floor(item.frames/2)+'에서 비교 배경이 바뀝니다. ':item.actor?'인물과 표적은 원본 동작 시간에 맞춥니다. 카메라 흔들림과 타격 정지는 제외했습니다. ':'';
  $('editionNote').textContent=note+'첫판을 보완한 그림을 확정했습니다. 첫판은 선택판에 없습니다. PNG에는 효과만 담깁니다.';
  $('counter').textContent='F'+pad(n)+' / '+pad(item.frames-1);
  seek.max=item.frames-1;seek.value=n;seed.value=s??item.seed;seed.value=requestedSeed();
  $('keys').replaceChildren();
  for(const [pose,name] of item.keys){
    const v=(pose+item.frames)%item.frames;
    const btn=document.createElement('button'),num=document.createElement('b');
    num.textContent='F'+v;btn.textContent=name;btn.append(num);btn.dataset.frame=v;
    btn.onclick=()=>go(v);$('keys').append(btn);
  }
  const playOnce=document.createElement('button');
  playOnce.id='once';playOnce.textContent='처음부터 한 번';
  playOnce.onclick=()=>{go(0);once=true;play();};
  $('keys').prepend(playOnce);
  adjust();storeUrl();send('init',{id,actor,pair:pair.value,seed:Number(seed.value)});
}
function previewNext(){
  if(thumbBusy||document.hidden)return;
  const name=Object.keys(items).find(k=>!thumbs.has(k));
  if(!name)return;
  thumbBusy=true;
  send('thumb',{id:name,n:available.find(e=>e.key===name).pose,seed:items[name].seed});
}
function fail(reason){
  stop(false);$('error').hidden=false;$('error').textContent='재생할 수 없습니다. '+reason;
}
worker.onerror=ev=>fail(ev.message);
worker.onmessage=({data:m})=>{
  if(m.type==='thumb'||m.type==='again'||m.type==='skip'){
    thumbBusy=false;
    if(m.type!=='again')thumbs.add(m.id);
    if(m.type==='thumb'){
      const c=tabs.find(t=>t.dataset.id===m.id).querySelector('canvas');
      c.width=m.w;c.height=m.h;c.getContext('2d').putImageData(new ImageData(m.rgba,m.w,m.h),0,0);
    }
    if(m.type!=='again')previewNext();
    return;
  }
  if(m.task!==task)return;
  if(m.type==='error'){fail(m.error);return;}
  if(m.type==='ready'){$('plane').hidden=!m.separated;ready=true;$('capture').disabled=$('save').disabled=false;paint();return;}
  if(m.type==='frame'){
    busy=false;
    if(m.rev===rev)showFrame(m);
    if(queued)paint();
    if(autostart){autostart=false;play();}
    if(thumbs.size<available.length)previewNext();
  }
  if(m.type==='progress'&&preparing){
    const done=m.count===m.total;
    $('status').textContent='처음 한 번만 프레임을 준비합니다. '+m.count+' / '+m.total;
    if(done){prepared=true;send('pause');play();previewNext();}
  }
  if(m.type==='capture'){
    const canvas=document.createElement('canvas'),w=item.w*2,h=item.h*2;
    canvas.width=(w+2)*m.sides.length-2;canvas.height=h+76;
    const pen=canvas.getContext('2d'),narrow=w<140,padX=narrow?10:16;
    pen.fillStyle='#192232';pen.fillRect(0,0,canvas.width,canvas.height);
    pen.imageSmoothingEnabled=false;
    for(const [i,side] of m.sides.entries()){
      const piece=document.createElement('canvas');piece.width=side.w;piece.height=side.h;
      piece.getContext('2d').putImageData(new ImageData(side.rgba,side.w,side.h),0,0);
      const s=versions[i]?1:2, x=i*(w+2);
      pen.fillStyle=m.bg;pen.fillRect(x,40,w,h);
      pen.drawImage(piece,x+side.x*s,40+side.y*s,side.w*s,side.h*s);
      pen.fillStyle=versions[i]===2?'#67efd2':'#fff';pen.font='bold '+(narrow?14:17)+'px Malgun Gothic, sans-serif';
      pen.fillText(NAMES[versions[i]],x+padX,26,w-padX*2);
    }
    pen.fillStyle='#bbcbe2';pen.font=(narrow?12:14)+'px Malgun Gothic, sans-serif';
    const caption=[item.title+(item.actor?(actor?' · 인물 켬':' · 인물 끔'):''),'시드 '+seed.value,'F'+pad(m.n),'빛 '+(m.lit?'켬':'끔')];
    pen.fillText(caption.join(narrow?' / ':'   /   '),padX,h+64,canvas.width-padX*2);
    download(canvas,id+(actor&&item.actor?'-actor':'')+'-pair'+pair.value+'-s'+seed.value+'-F'+pad(m.n)+'.png');
    $('status').textContent='고른 판을 같은 크기로 담은 비교용 PNG입니다.';
  }
  if(m.type==='png'){
    const canvas=document.createElement('canvas');canvas.width=item.w*2;canvas.height=item.h*2;
    canvas.getContext('2d').putImageData(new ImageData(m.rgba,m.w,m.h),m.x,m.y);
    const name=id+(m.plane?'-'+m.plane:'')+(versions.at(-1)===2?'-refined-s':'-first-s')+seed.value+'-F'+pad(m.n)+'.png';
    download(canvas,name);
    if(!m.rgba.some((v,i)=>i%4===3&&v>0)){
      const part=m.plane==='back'?'뒷면':m.plane==='front'?'앞면':'효과 전체';
      $('status').textContent='F'+pad(m.n)+'의 '+part+' 영역이 비어 있어 투명한 빈 PNG를 저장했습니다.';
      return;
    }
    $('status').textContent=m.lit?'밝은 배경에서는 투명 PNG의 빛이 화면과 다르게 보일 수 있습니다. 화면의 밝기를 그대로 비교하려면 비교 PNG를 사용하세요.':'빛을 끈 색상만 투명 PNG로 저장했습니다.';
  }
};
function download(canvas,name){
  canvas.toBlob(blob=>{
    if(!blob){$('status').textContent='이미지를 만들지 못했습니다.';return;}
    const a=document.createElement('a');
    a.href=URL.createObjectURL(blob);a.download=name;a.click();
    setTimeout(()=>URL.revokeObjectURL(a.href),10000);
  },'image/png');
}
function setSplit(value) {
  split=value;stage.classList.toggle('wipe',split);
  $('wipe').hidden=$('bar').hidden=!split;
  $('both').setAttribute('aria-pressed',!value);$('split').setAttribute('aria-pressed',value);
  if(split)$('zoom').value='0';
  $('zoom').disabled=split;
  stage.style.setProperty('--cut',Number($('wipe').value)/10+'%');
  if(item){adjust();storeUrl();}
}
function setLight(){
  $('light').setAttribute('aria-pressed',lit);$('light').textContent=lit?'빛 켬':'빛 끔';
  $('bg').setAttribute('aria-pressed',bg!=='#0c1221');
  stage.style.setProperty('--bg',bg);
  if(item){rev++;paint();storeUrl();}
}
for(const t of tabs)t.onclick=()=>choose(t.dataset.id);
$('play').onclick=()=>running||preparing||autostart?stop():play();
$('minus').onclick=()=>go(n-1);$('plus').onclick=()=>go(n+1);
seek.oninput=()=>go(Number(seek.value));
$('speed').onchange=()=>{rate=Number($('speed').value);clock=performance.now();storeUrl();};
$('swap').onclick=()=>{swap=!swap;$('swap').setAttribute('aria-pressed',String(swap));rev++;paint();storeUrl();};
$('bg').onclick=()=>{bg=bg==='#0c1221'?'#dee4ee':'#0c1221';setLight();};
$('light').onclick=()=>{lit=!lit;setLight();};
$('both').onclick=()=>setSplit(false);$('split').onclick=()=>setSplit(true);
$('wipe').oninput=()=>stage.style.setProperty('--cut',Number($('wipe').value)/10+'%');
$('wipe').onchange=storeUrl;
pair.onchange=()=>choose(id,requestedSeed(),n,running||preparing||autostart,once);
$('zoom').onchange=()=>{adjust();storeUrl();};
$('shuffle').onclick=()=>choose(id,Math.floor(Math.random()*1000000),n);
seed.onchange=()=>choose(id,requestedSeed(),n);
$('actor').onclick=()=>{actor=!actor;choose(id,requestedSeed(),n,running||preparing||autostart,once);};
$('reset').onclick=()=>{
  pair.value='012';
  swap=true;actor=true;$('plane').value='';
  $('speed').value='1';rate=1;$('zoom').value='0';$('wipe').value=500;bg='#0c1221';lit=true;
  setSplit(false);setLight();choose(id);
};
$('copy').onclick=async()=>{
  stop();
  try{await navigator.clipboard.writeText(location.href);$('status').textContent='현재 비교 장면의 링크를 복사했습니다.';}
  catch{$('status').textContent=location.href;}
};
$('capture').onclick=()=>{stop();send('capture',{n,bg:background(),lit,rev});};
$('save').onclick=()=>{stop();send('png',{n,lit,plane:$('plane').value});};
window.onresize=adjust;
document.addEventListener('visibilitychange',()=>{if(document.hidden)stop();else previewNext();});
window.onkeydown=e=>{
  if(e.code==='Space'&&e.target.tagName==='BUTTON'&&e.target.matches(':focus-visible'))return;
  if(e.altKey||e.ctrlKey||e.metaKey||/INPUT|SELECT/.test(e.target.tagName))return;
  const action={' ':'play',ArrowLeft:'minus',ArrowRight:'plus'}[e.key];
  if(action){e.preventDefault();$(action).click();}
};
const key=Object.hasOwn(items,params.get('effect'))?params.get('effect'):available[0].key;
if([.5,.25].includes(Number(params.get('speed')))){
  rate=Number(params.get('speed'));$('speed').value=String(rate).slice(1);
}
lit=params.get('light')!=='0';bg=params.get('bg')==='light'?'#dee4ee':'#0c1221';setLight();
if(['.5','1','2','4'].includes(params.get('zoom')))$('zoom').value=params.get('zoom');
if(params.has('cut'))$('wipe').value=params.get('cut');
if([...pair.options].some(o=>o.value===params.get('pair')))pair.value=params.get('pair');
else if(params.has('cut'))pair.value='12';
setSplit(params.has('cut')&&pair.value!=='012');
choose(key,params.get('seed'),params.has('frame')?Number(params.get('frame')):null,
  params.get('play')==='1');
