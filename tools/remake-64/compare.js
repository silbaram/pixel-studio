// The style A drawings beside the confirmed ones, on one seed and one frame: two of them, or three side by side. The meteor has one
// more: the confirmed drawing without the violet scene round the caster. ../remake-67 and ../remake-69 show their own lists on this page's code.
// A study with a `span` can also be played over that stretch of it alone, again and again (`span=30-52` in the address).
const $=id=>document.getElementById(id),{list='./catalog.js',look:usual='old'}=document.body.dataset;
const {pairName,studies:available,study:items}=await import(list);
for(const [i,entry] of available.entries()){
  const btn=document.createElement('button');
  btn.dataset.id=entry.key;
  btn.style.setProperty('--hue',entry.hue);
  const canvas=document.createElement('canvas'),label=document.createElement('span'),info=document.createElement('small');
  canvas.width=canvas.height=1;
  info.textContent='0'+(i+1)+(entry.loop?'　반복 · ':'　단발 · ')+entry.frames+'F';
  label.append(info,entry.title);btn.append(canvas,label);$('tabs').append(btn);
}

const tabs=[...document.querySelectorAll('nav button')],stage=$('stage'),panes=[...document.querySelectorAll('.pane')];
const seek=$('seek'),seed=$('seed'),pair=$('pair'),tags=[...stage.querySelectorAll('.tag')];
const boards=panes.map(p=>p.querySelector('canvas')),pens=boards.map(c=>c.getContext('2d',{alpha:false}));
// Which drawing each open pane shows. Two versions use the outer panes, so that one can be wiped over the other.
let versions=[1,2,3],slots=[0,1,2];
const worker=new Worker(new URL('./renderer.js?list='+encodeURIComponent(list),import.meta.url),{type:'module'});
let once=false;
let id,item,n=0,task=0,rev=0,ready=false,busy=false,queued=false,running=false,preparing=false;
let bg='#0c1221',lit=true,split=false,rate=1,raf=0,clock=0,prepared=false,autostart=false;
let thumbs=new Set(),thumbBusy=false,span=null;
const pad=v=>String(v).padStart(3,'0');
const params=new URLSearchParams(location.search);
let actor=params.get('actor')!=='0',look=['old','new'].includes(params.get('look'))?params.get('look'):usual;
const FIGURE={old:'기존 인물',new:'새 인물'};
// One drawing twice: the grey figure on the left, the adventurer on the right.
const twins=()=>versions.length===2&&versions[0]===versions[1],nameOf=i=>item.names[versions[i]]+(twins()?' · '+FIGURE[i?'new':'old']:'');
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
  if(look!==usual)q.set('look',look);
  if(rate!==1)q.set('speed',rate);
  if(span)q.set('span',span.join('-'));
  if(!lit)q.set('light','0');
  if(bg!=='#0c1221')q.set('bg','light');
  if(split)q.set('cut',$('wipe').value);
  if($('zoom').value!=='0')q.set('zoom',$('zoom').value);
  history.replaceState(null,'',location.pathname+'?'+q);
  $('library').href='../approved-compare/index.html?id='+(item.editions[versions.at(-1)]??item.approved)+'&seed='+seed.value+'&frame='+n;
}
function paint(){
  if(!ready)return;
  if(busy){queued=true;return;}
  busy=true;queued=false;
  send('frame',{n,rev,bg:bg,lit});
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
    n=span?span[0]+(n+advance-span[0])%(span[1]-span[0]+1):(n+advance)%item.frames;paint();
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
  span=null;stop(false);n=(v+item.frames)%item.frames;rev++;paint();storeUrl();
}
function requestedSeed(){
  return seed.value===''?item.seed:Math.min(999999,Math.max(0,Math.floor(Number(seed.value)||0)));
}
function choose(key, s, frame, autoplay=false, playOnceOnly=false){
  stop(false);task++;rev++;ready=prepared=busy=queued=false;
  $('capture').disabled=$('save').disabled=true;
  if(id!==key){
    span=null;$('plane').value='';
    const keep=pair.value;
    pair.replaceChildren(...items[key].pairs.map(v=>new Option(pairName(v,items[key]),v)));
    pair.value=items[key].pairs.includes(keep)?keep:items[key].pairs[0];
  }
  const triple=pair.value.length>2;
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
    c.setAttribute('aria-label',nameOf(i));
    tags[slot].firstElementChild.textContent=nameOf(i);
    tags[slot].lastElementChild.textContent=c.width+' × '+c.height;
  }
  document.title=item.title+' 비교 — Pixel Studio';
  $('title').textContent=item.title;$('blurb').textContent=item.text;
  $('actor').hidden=!item.actor;
  $('actor').setAttribute('aria-pressed',String(actor));
  $('actor').textContent=actor?'인물 숨기기':'인물 보기';
  $('look').hidden=!item.actor;$('look').disabled=!actor||twins();$('look').value=look;
  $('save').textContent=item.names[versions.at(-1)]+' PNG ↓';
  $('gap').textContent=item.gap;$('state').textContent=item.state;
  $('fix').textContent=item.fix??'';$('fix').hidden=!item.fix;
  $('lack').textContent=item.lack??'';$('lack').hidden=!item.lack;
  $('refs').replaceChildren(...item.refs.map(({name,href})=>{const a=document.createElement('a');a.href=href;a.textContent=name+' ↗';a.target='_blank';a.rel='noopener';return a;}));
  $('counter').textContent='F'+pad(n)+' / '+pad(item.frames-1);
  seek.max=item.frames-1;seek.value=n;seed.value=s??item.seed;seed.value=requestedSeed();
  $('keys').replaceChildren();
  // A drawing whose moments depend on the seed names them for the seed on show.
  for(const [pose,name] of item.moments?.(Number(seed.value))??item.keys){
    const v=(pose+item.frames)%item.frames;
    const btn=document.createElement('button'),num=document.createElement('b');
    num.textContent='F'+v;btn.textContent=name;btn.append(num);btn.dataset.frame=v;
    btn.onclick=()=>go(v);$('keys').append(btn);
  }
  const playOnce=document.createElement('button');
  playOnce.id='once';playOnce.textContent='처음부터 한 번';
  playOnce.onclick=()=>{go(0);once=true;play();};
  $('keys').prepend(playOnce);
  if(item.span){
    const again=document.createElement('button'),[a,b]=item.span;
    again.id='span';again.textContent='타격 구간 반복 F'+a+'~'+b;again.title='이 구간만 고른 속도로 되풀이합니다. 다른 장면을 고르면 끝납니다.';
    again.onclick=()=>{go(a);span=item.span;storeUrl();play();};
    playOnce.after(again);
  }
  adjust();storeUrl();send('init',{id,actor,look,pair:pair.value,seed:Number(seed.value)});
}
function previewNext(){
  if(thumbBusy||document.hidden)return;
  const name=Object.keys(items).find(k=>!thumbs.has(k));
  if(!name)return;
  thumbBusy=true;
  send('thumb',{id:name,n:available.find(e=>e.key===name).pose,seed:items[name].seed,look:usual});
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
      pen.fillStyle=i===versions.length-1?'#67efd2':'#fff';pen.font='bold '+(narrow?14:17)+'px Malgun Gothic, sans-serif';
      pen.fillText(nameOf(i),x+padX,26,w-padX*2);
    }
    pen.fillStyle='#bbcbe2';pen.font=(narrow?12:14)+'px Malgun Gothic, sans-serif';
    const caption=[item.title+(item.actor?(!actor?' · 인물 끔':twins()?'':' · '+FIGURE[look]):''),'시드 '+seed.value,'F'+pad(m.n),'빛 '+(m.lit?'켬':'끔')];
    pen.fillText(caption.join(narrow?' / ':'   /   '),padX,h+64,canvas.width-padX*2);
    download(canvas,id+(actor&&item.actor?look==='new'&&!twins()?'-new-actor':'-actor':'')+'-pair'+pair.value+'-s'+seed.value+'-F'+pad(m.n)+'.png');
    $('status').textContent='고른 판을 같은 크기로 담은 비교용 PNG입니다.';
  }
  if(m.type==='png'){
    const canvas=document.createElement('canvas');canvas.width=item.w*2;canvas.height=item.h*2;
    canvas.getContext('2d').putImageData(new ImageData(m.rgba,m.w,m.h),m.x,m.y);
    const name=id+(m.plane?'-'+m.plane:'')+['-original-s','-confirmed-s','-cleared-s','-a-s','-a2-s','-tone-s'][versions.at(-1)]+seed.value+'-F'+pad(m.n)+'.png';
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
$('look').onchange=()=>{look=$('look').value;choose(id,requestedSeed(),n,running||preparing||autostart,once);};
$('reset').onclick=()=>{
  pair.value=item.pairs[0];
  actor=true;look=usual;$('plane').value='';
  $('speed').value='1';rate=1;$('zoom').value='0';$('wipe').value=500;bg='#0c1221';lit=true;
  setSplit(false);setLight();choose(id);
};
$('copy').onclick=async()=>{
  stop();
  try{await navigator.clipboard.writeText(location.href);$('status').textContent='현재 비교 장면의 링크를 복사했습니다.';}
  catch{$('status').textContent=location.href;}
};
$('capture').onclick=()=>{stop();send('capture',{n,bg:bg,lit,rev});};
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
id=key;item=items[key];
pair.replaceChildren(...item.pairs.map(v=>new Option(pairName(v,item),v)));
pair.value=item.pairs.includes(params.get('pair'))?params.get('pair'):params.has('cut')?item.pairs.find(v=>v.length===2):item.pairs[0];
setSplit(params.has('cut')&&pair.value.length===2);
const [from,to]=(params.get('span')??'').split('-').map(Number),first=params.has('frame')?Number(params.get('frame')):null;
if(Number.isInteger(to)&&from>=0&&from<to&&to<item.frames)span=[from,to];
choose(key,params.get('seed'),span&&!(first>=from&&first<=to)?from:first,
  params.get('play')==='1');
