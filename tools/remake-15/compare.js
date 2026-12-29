const $=id=>document.getElementById(id);
const items={
  "chest": {
    "title": "상자 열기",
    "seed": 3,
    "pose": 38,
    "w": 176,
    "h": 112,
    "frames": 138,
    "keys": [
      [0,"시작"],
      [21,"틈새"],
      [25,"열림"],
      [38,"보물"],
      [53,"착지"],
      [77,"회수"],
      [102,"소멸"],
      [137,"끝"]
    ],
    "text": "뚜껑이 들리며 금화와 보석이 쏟아집니다. 경첩을 따라 열리는 각도와 보물이 바닥에 튀는 높이를 비교해 보세요."
  },
  "butterfly": {
    "title": "나비",
    "seed": 1,
    "pose": 39,
    "w": 128,
    "h": 88,
    "frames": 96,
    "keys": [
      [0,"시작"],
      [13,"날갯짓"],
      [29,"활공"],
      [39,"펼침"],
      [50,"상승"],
      [70,"접힘"],
      [77,"활공"],
      [95,"이음매"]
    ],
    "text": "날갯짓과 활공이 두 번 이어집니다. 앞날개와 뒷날개가 접히는 시차, 기울기에 따라 바뀌는 푸른빛을 살펴보세요."
  },
  "crystal": {
    "title": "얼음 결정",
    "seed": 21,
    "pose": 15,
    "w": 96,
    "h": 100,
    "frames": 90,
    "keys": [
      [0,"시작"],
      [4,"꼭대기"],
      [15,"모서리"],
      [31,"굴절"],
      [49,"섬광"],
      [68,"정점"],
      [89,"이음매"]
    ],
    "text": "결정이 천천히 회전하며 빛이 꺾입니다. 각 면의 밝기와 결정 뒤로 지나는 서리, 바닥에 비치는 무늬를 비교해 보세요."
  }
};
const tabs=[...document.querySelectorAll('nav button')],stage=$('stage'),panes=[...document.querySelectorAll('.pane')];
const before=$('before'),after=$('after'),seek=$('seek'),seed=$('seed');
const ctx=[before,after].map(c=>c.getContext('2d',{alpha:false}));
const worker=new Worker(new URL('./renderer.js',import.meta.url),{type:'module'});
let id,item,n=0,task=0,rev=0,ready=false,busy=false,queued=false,running=false,preparing=false;
let bg='#0c1221',lit=true,split=false,rate=1,raf=0,clock=0,prepared=false,autostart=false;
let thumbs=new Set(),thumbBusy=false;
const pad=v=>String(v).padStart(3,'0');
const params=new URLSearchParams(location.search);
const prefersStill=matchMedia('(prefers-reduced-motion: reduce)').matches;
function send(type,fields={}){worker.postMessage({type,task,...fields});}
function adjust(){
  const p=panes[0], scale=Number($('zoom').value)||Math.min((p.clientWidth-18)/item.w,(p.clientHeight-50)/item.h);
  for(const c of [before,after]){
    c.style.width=Math.round(item.w*scale)+'px';c.style.height=Math.round(item.h*scale)+'px';
  }
  for(const p of panes){p.scrollLeft=(p.scrollWidth-p.clientWidth)/2;p.scrollTop=(p.scrollHeight-p.clientHeight)/2;}
}
panes.forEach((p,i)=>p.onscroll=()=>{
  if(split)return;
  const other=panes[1-i];other.scrollLeft=p.scrollLeft;other.scrollTop=p.scrollTop;
});
function storeUrl() {
  const q=new URLSearchParams({effect:id,frame:n,seed:seed.value});
  if(!lit)q.set('light','0');
  if(bg!=='#0c1221')q.set('bg','light');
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
  $('capture').disabled=$('save').disabled=true;
  id=key;item=items[key];autostart=autoplay&&!document.hidden;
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
  if(m.type==='ready'){ready=true;$('capture').disabled=$('save').disabled=false;paint();return;}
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
    canvas.width=w*2+2;canvas.height=h+76;
    const pen=canvas.getContext('2d');
    pen.fillStyle='#192232';pen.fillRect(0,0,canvas.width,canvas.height);
    pen.imageSmoothingEnabled=false;
    for(const [i,side] of m.sides.entries()){
      const piece=document.createElement('canvas');piece.width=side.w;piece.height=side.h;
      piece.getContext('2d').putImageData(new ImageData(side.rgba,side.w,side.h),0,0);
      const s=i?1:2, x=i*(w+2);
      pen.fillStyle=m.bg;pen.fillRect(x,40,w,h);
      pen.drawImage(piece,x+side.x*s,40+side.y*s,side.w*s,side.h*s);
      pen.fillStyle=i===1?'#67efd2':'#fff';pen.font='bold 17px Malgun Gothic, sans-serif';
      pen.fillText(['오리지널','재제작 확정판'][i],x+16,26);
    }
    pen.fillStyle='#bbcbe2';pen.font='14px Malgun Gothic, sans-serif';
    pen.fillText(item.title+'   /   시드 '+seed.value+'   /   F'+pad(m.n)+'   /   빛 '+(m.lit?'켬':'끔'),15,h+64);
    download(canvas,id+'-pair-s'+seed.value+'-F'+pad(m.n)+'.png');
    $('status').textContent='두 판을 같은 크기로 담은 비교용 PNG입니다.';
  }
  if(m.type==='png'){
    const canvas=document.createElement('canvas');canvas.width=item.w*2;canvas.height=item.h*2;
    canvas.getContext('2d').putImageData(new ImageData(m.rgba,m.w,m.h),m.x,m.y);
    const name=id+'-preview-s'+seed.value+'-F'+pad(m.n)+'.png';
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
$('play').onclick=()=>running||preparing||autostart?stop():play();
$('minus').onclick=()=>go(n-1);$('plus').onclick=()=>go(n+1);
seek.oninput=()=>go(Number(seek.value));
$('speed').onchange=()=>{rate=Number($('speed').value);clock=performance.now();};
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
const key=Object.hasOwn(items,params.get('effect'))?params.get('effect'):'chest';
lit=params.get('light')!=='0';bg=params.get('bg')==='light'?'#dee4ee':'#0c1221';setLight();
if(['1','2','4'].includes(params.get('zoom')))$('zoom').value=params.get('zoom');
if(params.has('cut'))$('wipe').value=params.get('cut');
setSplit(params.has('cut'));
choose(key,params.get('seed'),params.has('frame')?Number(params.get('frame')):null,
  params.get('play')==='1'||(!params.has('frame')&&!prefersStill));
