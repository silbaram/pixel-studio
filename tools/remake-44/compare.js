const $=id=>document.getElementById(id);
const items={
  "clouds": {
    "title": "구름",
    "seed": 7,
    "frames": 360,
    "pose": 184,
    "focus": [252, 52],
    "detail": "달 확대",
    "keys": [
      [0, "시작"],
      [90, "구름 사이"],
      [150, "달 앞 진입"],
      [184, "은빛 테두리"],
      [240, "달 가림"],
      [300, "다시 드러남"],
      [359, "이음매"]
    ],
    "text": "F150부터 달을 확대해 보세요. 구름이 달을 가리며 가장자리에 은빛이 남고, 달이 드러나면 주변까지 다시 밝아집니다.",
    "w": 320,
    "h": 180
  },
  "fog": {
    "title": "안개",
    "seed": 5,
    "frames": 360,
    "pose": 144,
    "focus": [206, 148],
    "detail": "안개 확대",
    "keys": [
      [0, "시작"],
      [60, "먼 안개"],
      [100, "피어오름"],
      [130, "가장자리"],
      [144, "말리는 결"],
      [190, "흩어짐"],
      [270, "지면 흐름"],
      [359, "이음매"]
    ],
    "text": "F100부터 안개를 확대해 보세요. 위쪽의 옅은 안개는 오른쪽으로 흐르고, 발밑의 짙은 안개는 왼쪽으로 말려 흩어집니다.",
    "w": 320,
    "h": 180
  },
  "rays": {
    "title": "빛내림",
    "seed": 3,
    "frames": 300,
    "pose": 220,
    "focus": [148, 106],
    "detail": "빛줄기 확대",
    "keys": [
      [0, "시작"],
      [35, "빛이 갈라짐"],
      [90, "왼쪽 빛"],
      [134, "가느다란 빛"],
      [160, "짙은 그늘"],
      [190, "열리는 틈"],
      [220, "빛과 먼지"],
      [299, "이음매"]
    ],
    "text": "F134부터 가운데 빛줄기를 따라가 보세요. 틈이 좁아졌다 열리면 먼지가 반짝이고, 바로 아래 바닥도 함께 밝아집니다.",
    "w": 320,
    "h": 180
  }
};
const tabs=[...document.querySelectorAll('nav button')],stage=$('stage'),panes=[...document.querySelectorAll('.pane')];
const before=$('before'),after=$('after'),seek=$('seek'),seed=$('seed');
const ctx=[before,after].map(c=>c.getContext('2d',{alpha:false}));
const worker=new Worker(new URL('./renderer.js',import.meta.url),{type:'module'});
let id,item,n=0,task=0,rev=0,ready=false,busy=false,queued=false,running=false;
let bg='#0c1221',lit=true,split=false,rate=1,raf=0,clock=0,autostart=false;
let thumbs=new Set(),thumbBusy=false;
const pad=v=>String(v).padStart(3,'0');
const params=new URLSearchParams(location.search);
const prefersStill=matchMedia('(prefers-reduced-motion: reduce)').matches;
function send(type,fields={}){worker.postMessage({type,task,...fields});}
function adjust(){
  const p=panes[0],bottom=$('zoom').value==='ground',focus=$('zoom').value==='focus';
  const scale=bottom||focus?Math.max(4,Math.round(p.clientHeight/72)):Number($('zoom').value)||Math.min((p.clientWidth-18)/item.w,(p.clientHeight-50)/item.h);
  for(const c of [before,after]){
    c.style.width=Math.round(item.w*scale)+'px';c.style.height=Math.round(item.h*scale)+'px';
  }
  for(const p of panes){
    if(focus){
      const [x,y]=item.focus,box=p.getBoundingClientRect(),frame=p.querySelector('canvas').getBoundingClientRect();
      p.scrollLeft+=frame.left-box.left+x*scale-p.clientWidth/2;
      p.scrollTop+=frame.top-box.top+y*scale-p.clientHeight/2;
    }else{
      p.scrollLeft=(p.scrollWidth-p.clientWidth)/2;
      p.scrollTop=bottom?p.scrollHeight:(p.scrollHeight-p.clientHeight)/2;
    }
  }
}
panes.forEach((p,i)=>p.onscroll=()=>{
  if(split)return;
  const other=panes[1-i];other.scrollLeft=p.scrollLeft;other.scrollTop=p.scrollTop;
});
function storeUrl() {
  const q=new URLSearchParams({effect:id,frame:n,seed:seed.value});
  if(!lit)q.set('light','0');
  if(bg!=='#0c1221')q.set('bg','light');
  if(rate!==1)q.set('speed',rate);
  if(split)q.set('cut',$('wipe').value);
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
  for(let i=0;i<2;i++){
    const side=m.sides[i],c=ctx[i];
    c.fillStyle=bg;c.fillRect(0,0,c.canvas.width,c.canvas.height);
    c.putImageData(new ImageData(side.rgba,side.w,side.h),side.x,side.y);
  }
  $('counter').textContent='F'+pad(m.n)+' / '+pad(item.frames-1);
  seek.value=m.n;
  for(const b of $('keys').children)b.setAttribute('aria-pressed',Number(b.dataset.frame)===m.n);
}
function stop(write=true){
  running=autostart=false;cancelAnimationFrame(raf);
  $('play').textContent='▶ 재생';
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
  if(document.hidden||running)return;
  running=true;$('play').textContent='Ⅱ 정지';$('status').textContent='';
  clock=performance.now();raf=requestAnimationFrame(tick);
}
function go(v){
  stop(false);n=(v+item.frames)%item.frames;rev++;paint();storeUrl();
}
function requestedSeed(){
  return seed.value===''?item.seed:Math.min(999999,Math.max(0,Math.floor(Number(seed.value)||0)));
}
function choose(key, s, frame, autoplay=false){
  stop(false);task++;rev++;ready=busy=queued=false;
  $('capture').disabled=$('save').disabled=true;
  id=key;item=items[key];$('detail').textContent=item.detail;autostart=autoplay&&!document.hidden;
  n=Number.isInteger(frame)?Math.min(item.frames-1,Math.max(0,frame)):item.pose;
  $('error').hidden=true;
  for(const tab of tabs)tab.setAttribute('aria-pressed',tab.dataset.id===id);
  for(const [i,c] of [before,after].entries()){
    c.width=item.w*(i+1);c.height=item.h*(i+1);
    ctx[i].fillStyle=bg;ctx[i].fillRect(0,0,c.width,c.height);
  }
  $('small').textContent=item.w+' × '+item.h;
  $('large').textContent=item.w*2+' × '+item.h*2;
  $('title').textContent=item.title;$('blurb').textContent=item.text;
  $('counter').textContent='F'+pad(n)+' / '+pad(item.frames-1);
  seek.max=item.frames-1;seek.value=n;seed.value=s??item.seed;seed.value=requestedSeed();
  $('keys').replaceChildren();
  for(const [pose,name] of item.keys){
    const v=(pose+item.frames)%item.frames;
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
  if(m.type==='thumb'||m.type==='skip'){
    thumbBusy=false;
    thumbs.add(m.id);
    if(m.type==='thumb'){
      const c=tabs.find(t=>t.dataset.id===m.id).querySelector('canvas');
      c.width=m.w;c.height=m.h;c.getContext('2d').putImageData(new ImageData(m.rgba,m.w,m.h),0,0);
    }
    previewNext();
    return;
  }
  if(m.task!==task)return;
  if(m.type==='error'){fail(m.error);return;}
  if(m.type==='ready'){ready=true;$('capture').disabled=$('save').disabled=false;paint();return;}
  if(m.type==='frame'){
    busy=false;
    if(m.rev===rev)showFrame(m);
    if(queued)paint();
    if(autostart){autostart=false;play();}
    if(thumbs.size<3)previewNext();
  }
  if(m.type==='capture'){
    const canvas=document.createElement('canvas'),w=item.w*2,h=item.h*2;
    canvas.width=w*2+2;canvas.height=h+76;
    const pen=canvas.getContext('2d'),narrow=w<140,padX=narrow?10:16;
    pen.fillStyle='#192232';pen.fillRect(0,0,canvas.width,canvas.height);
    pen.imageSmoothingEnabled=false;
    for(const [i,side] of m.sides.entries()){
      const piece=document.createElement('canvas');piece.width=side.w;piece.height=side.h;
      piece.getContext('2d').putImageData(new ImageData(side.rgba,side.w,side.h),0,0);
      const s=i?1:2, x=i*(w+2);
      pen.fillStyle=m.bg;pen.fillRect(x,40,w,h);
      pen.drawImage(piece,x+side.x*s,40+side.y*s,side.w*s,side.h*s);
      pen.fillStyle=i===1?'#67efd2':'#fff';pen.font='bold '+(narrow?14:17)+'px Malgun Gothic, sans-serif';
      pen.fillText(['오리지널','확정판'][i],x+padX,26,w-padX*2);
    }
    pen.fillStyle='#bbcbe2';pen.font=(narrow?12:14)+'px Malgun Gothic, sans-serif';
    const caption=[item.title,'시드 '+seed.value,'F'+pad(m.n),'빛 '+(m.lit?'켬':'끔')];
    pen.fillText(caption.join(narrow?' / ':'   /   '),padX,h+64,canvas.width-padX*2);
    download(canvas,id+'-pair-s'+seed.value+'-F'+pad(m.n)+'.png');
    $('status').textContent='두 판을 같은 크기로 담은 비교용 PNG입니다.';
  }
  if(m.type==='png'){
    const canvas=document.createElement('canvas');canvas.width=item.w*2;canvas.height=item.h*2;
    canvas.getContext('2d').putImageData(new ImageData(m.rgba,m.w,m.h),m.x,m.y);
    const name=id+'-approved-s'+seed.value+'-F'+pad(m.n)+'.png';
    download(canvas,name);
    $('status').textContent=m.lit?'밝은 배경에서는 투명 PNG의 빛이 화면과 다르게 보일 수 있습니다. 화면의 밝기를 그대로 비교하려면 두 판 비교 PNG를 사용하세요.':'빛을 끈 색상만 투명 PNG로 저장했습니다.';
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
for(const t of tabs)t.onclick=()=>choose(t.dataset.id,null,null,!prefersStill);
$('play').onclick=()=>running||autostart?stop():play();
$('minus').onclick=()=>go(n-1);$('plus').onclick=()=>go(n+1);
seek.oninput=()=>go(Number(seek.value));
$('speed').onchange=()=>{rate=Number($('speed').value);clock=performance.now();storeUrl();};
$('bg').onclick=()=>{bg=bg==='#0c1221'?'#dee4ee':'#0c1221';setLight();};
$('light').onclick=()=>{lit=!lit;setLight();};
$('both').onclick=()=>setSplit(false);$('split').onclick=()=>setSplit(true);
$('wipe').oninput=()=>stage.style.setProperty('--cut',Number($('wipe').value)/10+'%');
$('wipe').onchange=storeUrl;
$('zoom').onchange=()=>{adjust();storeUrl();};
$('shuffle').onclick=()=>choose(id,Math.floor(Math.random()*1000000),n);
seed.onchange=()=>choose(id,requestedSeed(),n);
$('reset').onclick=()=>{
  $('speed').value='1';rate=1;$('zoom').value='0';$('wipe').value=500;bg='#0c1221';lit=true;
  setSplit(false);setLight();choose(id);
};
$('copy').onclick=async()=>{
  stop();
  try{await navigator.clipboard.writeText(location.href);$('status').textContent='현재 비교 장면의 링크를 복사했습니다.';}
  catch{$('status').textContent=location.href;}
};
$('capture').onclick=()=>{stop();send('capture',{n,bg,lit,rev});};
$('save').onclick=()=>{stop();send('png',{n,lit});};
window.onresize=adjust;
document.addEventListener('visibilitychange',()=>{if(document.hidden)stop();else previewNext();});
window.onkeydown=e=>{
  if(e.altKey||e.ctrlKey||e.metaKey||/INPUT|SELECT/.test(e.target.tagName))return;
  const action={' ':'play',ArrowLeft:'minus',ArrowRight:'plus'}[e.key];
  if(action){e.preventDefault();$(action).click();}
};
const key=Object.hasOwn(items,params.get('effect'))?params.get('effect'):'clouds';
if([0.25,0.5].includes(Number(params.get('speed')))){
  rate=Number(params.get('speed'));$('speed').value=String(rate).slice(1);
}
lit=params.get('light')!=='0';bg=params.get('bg')==='light'?'#dee4ee':'#0c1221';setLight();
if(['1','2','4','focus','ground'].includes(params.get('zoom')))$('zoom').value=params.get('zoom');
if(params.has('cut'))$('wipe').value=params.get('cut');
setSplit(params.has('cut'));
choose(key,params.get('seed'),params.has('frame')?Number(params.get('frame')):null,
  params.get('play')==='1'||(!params.has('frame')&&!prefersStill));
