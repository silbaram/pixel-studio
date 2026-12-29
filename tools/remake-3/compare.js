const $=id=>document.getElementById(id);
const items={
  geyser:{title:'간헐천',seed:4,pose:52,w:184,h:168,frames:150,keys:[[24,'예고'],[37,'분출'],[52,'물마루'],[70,'거품'],[90,'수증기'],[96,'잔물줄기'],[110,'파문'],[145,'끝물']],
    text:'물마루 위의 김과 물줄기가 잦아든 뒤의 파문을 비교해 보세요.'},
  icicle:{title:'고드름 낙하',seed:4,pose:33,w:152,h:120,frames:78,keys:[[6,'물방울'],[18,'균열'],[28,'낙하'],[29,'충돌'],[33,'파쇄'],[42,'착지'],[61,'소멸']],
    text:'떨리던 고드름이 부러지고 바닥에 닿는 순간 얼음이 결을 따라 갈라집니다.'},
  dark:{title:'어둠 폭발',seed:6,pose:72,w:280,h:248,frames:114,keys:[[13,'흡입'],[16,'섬광'],[22,'충격파'],[40,'검은 구체'],[56,'붕괴'],[62,'여운'],[67,'갈라짐'],[72,'연무'],[78,'흩어짐'],[90,'소멸']],
    text:'62프레임까지 두 보완판의 그림은 같습니다. 이후 연기가 풀리는 모습을 비교해 보세요.'}
};
const tabs=[...document.querySelectorAll('nav button')],stage=$('stage'),panes=[...document.querySelectorAll('.pane')];
const seek=$('seek'),seed=$('seed'),pair=$('pair'),tags=[...stage.querySelectorAll('.tag')];
const canvases=panes.map(p=>p.querySelector('canvas'));
const ctx=canvases.map(c=>c.getContext('2d',{alpha:false}));
const worker=new Worker(new URL('./renderer.js',import.meta.url),{type:'module'});
let id,item,n=0,task=0,rev=0,ready=false,busy=false,queued=false,running=false,preparing=false;
let bg='#0c1221',lit=true,split=false,rate=1,raf=0,clock=0,prepared=false,autostart=false;
let labels=[],focus=false;
const availablePairs={
  geyser:[['12','첫판 ↔ 확정판'],['02','원본 ↔ 확정판'],['01','원본 ↔ 첫판']],
  dark:[['23','1차 ↔ 확정판'],['03','원본 ↔ 확정판'],['13','첫판 ↔ 확정판'],
        ['12','첫판 ↔ 1차 보완'],['02','원본 ↔ 1차 보완'],['01','원본 ↔ 첫판']]
};
let thumbs=new Set(),thumbBusy=false;
const pad=v=>String(v).padStart(3,'0');
const params=new URLSearchParams(location.search);
const prefersStill=matchMedia('(prefers-reduced-motion: reduce)').matches;
function send(type,fields={}){worker.postMessage({type,task,...fields});}
function arrange(){
  const selecting=labels.length>2&&(split||focus);
  const slots=selecting?[...pair.value].map(Number):labels.map((_,i)=>i);
  pair.hidden=!selecting;
  stage.classList.toggle('quad',slots.length===4);
  stage.style.setProperty('--panels',split?1:slots.length);
  for(const [i,p] of panes.entries()){
    const j=slots.indexOf(i),tag=tags[i];
    p.hidden=tag.hidden=j<0;
    p.classList.toggle('right',split&&j===1);
    tag.classList.toggle('right',split&&j===1);
    tag.classList.toggle('newest',i===labels.length-1);
    tag.style.setProperty('--column',j);
    tag.style.setProperty('--col',j%2);tag.style.setProperty('--row',Math.floor(j/2));
  }
}
function adjust(){
  if(!item)return;
  const p=panes.find(p=>!p.hidden), scale=Number($('zoom').value)||Math.min((p.clientWidth-18)/item.w,(p.clientHeight-50)/item.h);
  for(const c of canvases){
    c.style.width=Math.round(item.w*scale)+'px';c.style.height=Math.round(item.h*scale)+'px';
  }
  for(const p of panes){p.scrollLeft=(p.scrollWidth-p.clientWidth)/2;p.scrollTop=(p.scrollHeight-p.clientHeight)/2;}
}
panes.forEach(p=>p.onscroll=()=>{
  if(split||p.hidden)return;
  for(const other of panes){
    if(p===other||other.hidden)continue;
    if(Math.abs(other.scrollLeft-p.scrollLeft)>1)other.scrollLeft=p.scrollLeft;
    if(Math.abs(other.scrollTop-p.scrollTop)>1)other.scrollTop=p.scrollTop;
  }
});
function storeUrl() {
  const q=new URLSearchParams({effect:id,frame:n,seed:seed.value});
  if(!lit)q.set('light','0');
  if(bg!=='#0c1221')q.set('bg','light');
  if(split)q.set('cut',$('wipe').value);
  if((focus||split)&&labels.length>2)q.set('pair',pair.value);
  if($('zoom').value!=='0')q.set('zoom',$('zoom').value);
  history.replaceState(null,'',location.pathname+'?'+q);
}
function paint(){
  if(!ready)return;
  if(busy){queued=true;return;}
  busy=true;queued=false;
  send('frame',{n,rev,bg,lit});
}
function showFrame(m){
  for(let i=0;i<m.sides.length;i++){
    const side=m.sides[i],c=ctx[i];
    c.fillStyle=bg;c.fillRect(0,0,c.canvas.width,c.canvas.height);
    c.putImageData(new ImageData(side.rgba,side.w,side.h),side.x,side.y);
  }
  $('counter').textContent='F'+pad(m.n)+' / '+pad(item.frames-1);
  seek.value=m.n;
  for(const b of $('keys').children)b.setAttribute('aria-pressed',Number(b.dataset.frame)===m.n);
}
function stop(write=true){
  running=preparing=autostart=false;cancelAnimationFrame(raf);
  send('pause');$('play').textContent='▶ 재생';
  $('status').textContent='';
  if(write&&item){storeUrl();if(queued||busy){rev++;paint();}}
}
function tick(now){
  if(!running)return;
  const elapsed=now-clock,dt=1000/(30*rate);
  if(elapsed>=dt){
    const advance=Math.floor(elapsed/dt);
    clock+=advance*dt;
    n=(n+advance)%item.frames;paint();
  }
  raf=requestAnimationFrame(tick);
}
function play(){
  if(!ready){autostart=true;return;}
  if(!prepared){
    preparing=true;
    $('play').textContent='Ⅱ 정지';
    $('status').textContent='선택한 효과의 원본과 재제작판을 한 번씩 그리고 있어요.';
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
function choose(key, s, frame, autoplay=false){
  stop(false);task++;rev++;ready=prepared=busy=queued=false;
  $('capture').disabled=$('save').disabled=$('saveRefined').disabled=$('saveDissolve').disabled=true;
  id=key;item=items[key];autostart=autoplay&&!document.hidden;
  n=Number.isInteger(frame)?Math.min(item.frames-1,Math.max(0,frame)):item.pose;
  $('error').hidden=true;
  for(const tab of tabs)tab.setAttribute('aria-pressed',tab.dataset.id===id);
  const ice=id==='icicle',dark=id==='dark';
  labels=ice?['오리지널','확정판']:dark?['오리지널','첫 재제작판','1차 보완판','확정판 · 2차 보완']:['오리지널','첫 재제작판','확정판'];
  const chosen=task===1?(params.get('pair')||(split?'01':'')):pair.value;
  const choices=availablePairs[id]||[];
  pair.replaceChildren(...choices.map(([value,text])=>new Option(text,value)));
  if(choices.some(([v])=>v===chosen))pair.value=chosen;
  if(task===1)focus=!split&&choices.some(([v])=>v===chosen);
  if(ice)focus=false;
  $('focus').hidden=ice;
  $('focus').setAttribute('aria-pressed',focus);
  $('both').setAttribute('aria-pressed',!split&&!focus);
  $('save').textContent=(ice?'확정판':'첫판')+' PNG ↓';
  $('saveRefined').hidden=ice;
  $('saveRefined').classList.toggle('approved',id==='geyser');
  $('saveRefined').textContent=(dark?'1차 보완판':'확정판')+' PNG ↓';
  $('saveDissolve').hidden=!dark;
  $('capture').textContent=dark?'네 판 PNG ↓':'비교 PNG ↓';
  $('both').textContent=ice?'두 판 나란히':dark?'네 판 모두':'세 판 모두';
  for(const [i,c] of canvases.entries()){
    if(i>=labels.length)continue;
    c.width=item.w*(i?2:1);c.height=item.h*(i?2:1);
    c.setAttribute('aria-label',labels[i]);
    const size=document.createElement('span');size.textContent=c.width+' × '+c.height;
    tags[i].replaceChildren(labels[i],size);
    ctx[i].fillStyle=bg;ctx[i].fillRect(0,0,c.width,c.height);
  }
  arrange();
  $('title').textContent=item.title;$('blurb').textContent=item.text;
  $('counter').textContent='F'+pad(n)+' / '+pad(item.frames-1);
  seek.max=item.frames-1;seek.value=n;seed.value=s??item.seed;seed.value=requestedSeed();
  $('keys').replaceChildren();
  for(const [v,name] of item.keys){
    const btn=document.createElement('button'),num=document.createElement('b');
    num.textContent='F'+v;btn.textContent=name;btn.append(num);btn.dataset.frame=v;
    btn.onclick=()=>go(v);$('keys').append(btn);
  }
  adjust();storeUrl();send('init',{id,seed:Number(seed.value)});
}
function previewNext(){
  if(thumbBusy||document.hidden)return;
  const name=Object.keys(items).find(k=>!thumbs.has(k));
  if(!name)return;
  thumbBusy=true;
  send('thumb',{id:name,n:items[name].pose,seed:items[name].seed});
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
  if(m.type==='ready'){ready=true;$('capture').disabled=$('save').disabled=$('saveRefined').disabled=$('saveDissolve').disabled=false;paint();return;}
  if(m.type==='frame'){
    busy=false;
    if(m.rev===rev)showFrame(m);
    if(queued)paint();
    if(autostart){autostart=false;play();}
    if(thumbs.size<3)previewNext();
  }
  if(m.type==='progress'&&preparing){
    const done=m.count===m.total;
    $('status').textContent='처음 한 번만 프레임을 준비합니다. '+m.count+' / '+m.total;
    if(done){prepared=true;send('pause');play();previewNext();}
  }
  if(m.type==='capture'){
    const canvas=document.createElement('canvas'),w=item.w*2,h=item.h*2;
    canvas.width=(w+2)*m.sides.length-2;canvas.height=h+76;
    const pen=canvas.getContext('2d');
    pen.fillStyle='#192232';pen.fillRect(0,0,canvas.width,canvas.height);
    pen.imageSmoothingEnabled=false;
    for(const [i,side] of m.sides.entries()){
      const piece=document.createElement('canvas');piece.width=side.w;piece.height=side.h;
      piece.getContext('2d').putImageData(new ImageData(side.rgba,side.w,side.h),0,0);
      const s=i?1:2, x=i*(w+2);
      pen.fillStyle=m.bg;pen.fillRect(x,40,w,h);
      pen.drawImage(piece,x+side.x*s,40+side.y*s,side.w*s,side.h*s);
      pen.fillStyle=i===m.sides.length-1?'#67efd2':'#fff';pen.font='bold 17px Malgun Gothic, sans-serif';
      pen.fillText(labels[i],x+16,26);
    }
    pen.fillStyle='#bbcbe2';pen.font='14px Malgun Gothic, sans-serif';
    pen.fillText(item.title+'   /   시드 '+seed.value+'   /   F'+pad(m.n)+'   /   빛 '+(m.lit?'켬':'끔'),15,h+64);
    download(canvas,id+(labels.length===4?'-four-s':labels.length===3?'-trio-s':'-pair-s')+seed.value+'-F'+pad(m.n)+'.png');
    $('status').textContent='각 판을 같은 크기로 담은 비교용 PNG입니다.';
  }
  if(m.type==='png'){
    const canvas=document.createElement('canvas');canvas.width=item.w*2;canvas.height=item.h*2;
    canvas.getContext('2d').putImageData(new ImageData(m.rgba,m.w,m.h),m.x,m.y);
    const name=id+(m.side===3?'-approved-s':id==='icicle'||m.side===2&&id==='geyser'?'-approved-s':m.side===2?'-refined-s':'-preview-s')+seed.value+'-F'+pad(m.n)+'.png';
    download(canvas,name);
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
function setSplit(value,compare=false) {
  focus=compare;
  $('focus').setAttribute('aria-pressed',focus);
  split=value;stage.classList.toggle('wipe',split);
  $('wipe').hidden=$('bar').hidden=!split;
  $('both').setAttribute('aria-pressed',!value&&!focus);$('split').setAttribute('aria-pressed',value);
  if(split)$('zoom').value='0';
  $('zoom').disabled=split;
  stage.style.setProperty('--cut',Number($('wipe').value)/10+'%');
  if(item){arrange();adjust();storeUrl();}
}
function setLight(){
  $('light').setAttribute('aria-pressed',lit);$('light').textContent=lit?'빛 켬':'빛 끔';
  $('bg').setAttribute('aria-pressed',bg!=='#0c1221');
  stage.style.setProperty('--bg',bg);
  if(item){rev++;paint();storeUrl();}
}
for(const t of tabs)t.onclick=()=>choose(t.dataset.id,null,null,!prefersStill);
$('play').onclick=()=>running||preparing||autostart?stop():play();
$('minus').onclick=()=>go(n-1);$('plus').onclick=()=>go(n+1);
seek.oninput=()=>go(Number(seek.value));
$('speed').onchange=()=>{rate=Number($('speed').value);clock=performance.now();};
$('bg').onclick=()=>{bg=bg==='#0c1221'?'#dee4ee':'#0c1221';setLight();};
$('light').onclick=()=>{lit=!lit;setLight();};
$('both').onclick=()=>setSplit(false);$('split').onclick=()=>setSplit(true);
$('focus').onclick=()=>setSplit(false,true);
pair.onchange=()=>{arrange();adjust();storeUrl();};
$('wipe').oninput=()=>stage.style.setProperty('--cut',Number($('wipe').value)/10+'%');
$('wipe').onchange=storeUrl;
$('zoom').onchange=()=>{adjust();storeUrl();};
$('shuffle').onclick=()=>choose(id,Math.floor(Math.random()*1000000),n);
seed.onchange=()=>choose(id,requestedSeed(),n);
$('reset').onclick=()=>{
  $('speed').value='1';rate=1;pair.selectedIndex=0;$('zoom').value='0';$('wipe').value=500;bg='#0c1221';lit=true;
  setSplit(false);setLight();choose(id);
};
$('copy').onclick=async()=>{
  stop();
  try{await navigator.clipboard.writeText(location.href);$('status').textContent='현재 비교 장면의 링크를 복사했습니다.';}
  catch{$('status').textContent=location.href;}
};
$('capture').onclick=()=>{stop();send('capture',{n,bg,lit,rev});};
$('save').onclick=()=>{stop();send('png',{n,lit,side:1});};
$('saveRefined').onclick=()=>{stop();send('png',{n,lit,side:2});};
$('saveDissolve').onclick=()=>{stop();send('png',{n,lit,side:3});};
window.onresize=adjust;
document.addEventListener('visibilitychange',()=>{if(document.hidden)stop();else previewNext();});
window.onkeydown=e=>{
  if(e.altKey||e.ctrlKey||e.metaKey||/INPUT|SELECT/.test(e.target.tagName))return;
  const action={' ':'play',ArrowLeft:'minus',ArrowRight:'plus'}[e.key];
  if(action){e.preventDefault();$(action).click();}
};
const key=Object.hasOwn(items,params.get('effect'))?params.get('effect'):'geyser';
lit=params.get('light')!=='0';bg=params.get('bg')==='light'?'#dee4ee':'#0c1221';setLight();
if(['1','2','4'].includes(params.get('zoom')))$('zoom').value=params.get('zoom');
if(params.has('cut'))$('wipe').value=params.get('cut');
setSplit(params.has('cut'));
choose(key,params.get('seed'),params.has('frame')?Number(params.get('frame')):null,
  params.get('play')==='1'||(!params.has('frame')&&!prefersStill));
