const $=id=>document.getElementById(id);
const items={
  "blunt": {
    "title": "둔탁한 타격",
    "w": 128,
    "h": 88,
    "frames": 27,
    "pose": 7,
    "seed": 9,
    "keys": [
      [1,"압축"],
      [2,"반동"],
      [5,"분진"],
      [7,"흩어짐"],
      [9,"중앙"],
      [12,"가라앉음"],
      [16,"돌 조각"],
      [20,"잔먼지"]
    ],
    "text": "압축과 반동은 유지하고 먼지가 가라앉는 속도를 나눴습니다. 충격 뒤 가운데가 얼마나 빨리 걷히는지 비교하세요."
  },
  "whip": {
    "title": "파동 타격",
    "w": 208,
    "h": 80,
    "frames": 26,
    "pose": 7,
    "seed": 3,
    "keys": [
      [5,"진입"],
      [7,"파열"],
      [8,"반동"],
      [11,"불티"],
      [14,"오른쪽 끝"],
      [17,"회수"],
      [22,"끝"]
    ],
    "text": "길이 114, 시드 3에서 F14 오른쪽 불티를 비교하세요. 세 화면의 손 위치는 같고 확정판에만 오른쪽 여백이 늘었습니다."
  },
  "quest": {
    "title": "의뢰 완료",
    "w": 204,
    "h": 92,
    "frames": 78,
    "pose": 25,
    "seed": 8,
    "keys": [
      [14,"등장"],
      [25,"접근"],
      [28,"밀착"],
      [29,"도장"],
      [36,"체크"],
      [45,"정지"],
      [61,"팽창"],
      [64,"조각"]
    ],
    "text": "도장이 오른쪽 위에서 내려옵니다. 마지막 E가 도장과 겹치는지 진입과 퇴장에서 비교하세요."
  },
  "alert": {
    "title": "느낌표",
    "w": 84,
    "h": 104,
    "frames": 42,
    "pose": 4,
    "seed": 3,
    "keys": [
      [1,"등장"],
      [4,"압축"],
      [5,"반동"],
      [15,"두 번째"],
      [34,"팽창"],
      [38,"파편"],
      [40,"잔상"],
      [41,"끝"]
    ],
    "text": "느낌표가 눌릴 때 획과 점 사이가 보이는지, 마지막 프레임에 금 조각이 남는지 살펴보세요."
  },
  "confused": {
    "title": "혼란",
    "w": 60,
    "h": 78,
    "frames": 72,
    "pose": 49,
    "seed": 6,
    "keys": [
      [0,"왼쪽"],
      [14,"회전"],
      [25,"오른쪽"],
      [49,"위쪽"],
      [55,"간격"],
      [68,"반복 직전"]
    ],
    "text": "위쪽 물음표가 보라색 나선을 따라 조금씩 움직입니다. 물음표의 점과 나선 사이를 비교하세요."
  },
  "sleep": {
    "title": "수면",
    "w": 60,
    "h": 82,
    "frames": 72,
    "pose": 30,
    "seed": 3,
    "keys": [
      [2,"시작"],
      [8,"상승"],
      [22,"숨 고르기"],
      [30,"첫 간격"],
      [35,"두 번째 간격"],
      [50,"호흡"],
      [66,"소멸"]
    ],
    "text": "세 번의 호흡에 맞춰 Z가 떠오릅니다. 위쪽 두 글자의 테두리와 작은 빛 가루의 간격을 비교하세요."
  }
};
const tabs=[...document.querySelectorAll('nav button')],stage=$('stage'),panes=[...document.querySelectorAll('.pane')];
const before=$('before'),after=$('after'),seek=$('seek'),seed=$('seed');
const pair=$('pair');
const hasRevision=key=>Object.hasOwn(items,key);
const lengthControl=$('length');
const pairKey=()=>hasRevision(id)?pair.value:'01';
const labels=()=>hasRevision(id)?[...pair.value].map(i=>['오리지널','첫판','확정판'][i]):['오리지널','확정판'];
const middle=$('middle');
let canvases=[before,after],ctx=[];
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
  for(const c of canvases){
    c.style.width=Math.round(item.w*scale)+'px';c.style.height=Math.round(item.h*scale)+'px';
  }
  for(const p of panes){p.scrollLeft=(p.scrollWidth-p.clientWidth)/2;p.scrollTop=(p.scrollHeight-p.clientHeight)/2;}
}
panes.forEach(p=>p.onscroll=()=>{
  if(split||p.hidden)return;
  for(const other of panes)if(other!==p&&!other.hidden){other.scrollLeft=p.scrollLeft;other.scrollTop=p.scrollTop;}
});
function storeUrl() {
  const q=new URLSearchParams({effect:id,frame:n,seed:seed.value});
  if(id==='whip')q.set('length',lengthControl.value);
  if(hasRevision(id))q.set('pair',pairKey());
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
    $('status').textContent='모든 장면을 같은 시간에 맞춰 그리고 있어요.';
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
  lengthControl.hidden=id!=='whip';
  pair.hidden=!hasRevision(id);
  const triple=pairKey()==='012',names=labels(),left=names[0],right=names.at(-1);
  if(triple&&split)setSplit(false);
  stage.classList.toggle('triple',triple);
  panes[1].hidden=stage.querySelector('.mid').hidden=!triple;
  $('both').parentElement.hidden=triple;
  canvases=triple?[before,middle,after]:[before,after];
  ctx=canvases.map(c=>c.getContext('2d',{alpha:false}));
  $('note').textContent=triple?'편집기에서 완성 효과를 추가하면 확정판으로 시작합니다. 두 판을 고르면 겹쳐 볼 수 있습니다.':'같은 시드와 시간으로 비교합니다. 편집기에서 완성 효과를 추가하면 확정판으로 시작합니다.';
  $('leftLabel').textContent=left;$('rightLabel').textContent=right;
  before.setAttribute('aria-label',left);after.setAttribute('aria-label',right);
  $('save').textContent=(hasRevision(id)?right:'확정판')+' PNG ↓';
  $('error').hidden=true;
  for(const tab of tabs)tab.setAttribute('aria-pressed',tab.dataset.id===id);
  for(const [i,c] of canvases.entries()){
    const factor=(i||pairKey()==='12')?2:1;
    c.width=item.w*factor;c.height=item.h*factor;
    ctx[i].fillStyle=bg;ctx[i].fillRect(0,0,c.width,c.height);
  }
  $('small').textContent=before.width+' × '+before.height;
  $('large').textContent=after.width+' × '+after.height;
  if(triple)stage.querySelector('.mid span').textContent=$('large').textContent;
  $('title').textContent=item.title;$('blurb').textContent=item.text;
  $('counter').textContent='F'+pad(n)+' / '+pad(item.frames-1);
  seek.max=item.frames-1;seek.value=n;seed.value=s??item.seed;seed.value=requestedSeed();
  $('keys').replaceChildren();
  for(const [pose,name] of item.keys){
    const v=pose;
    const btn=document.createElement('button'),num=document.createElement('b');
    num.textContent='F'+v;btn.textContent=name;btn.append(num);btn.dataset.frame=v;
    btn.onclick=()=>go(v);$('keys').append(btn);
  }
  adjust();storeUrl();send('init',{id,pair:pairKey(),seed:Number(seed.value),whipLength:Number(lengthControl.value)});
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
    if(thumbs.size<tabs.length)previewNext();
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
      const s=(i||pairKey()==='12')?1:2, x=i*(w+2);
      pen.fillStyle=m.bg;pen.fillRect(x,40,w,h);
      pen.drawImage(piece,x+side.x*s,40+side.y*s,side.w*s,side.h*s);
      pen.fillStyle=i===m.sides.length-1?'#67efd2':'#fff';pen.font='bold '+(narrow?14:17)+'px Malgun Gothic, sans-serif';
      pen.fillText(labels()[i],x+padX,26,w-padX*2);
    }
    pen.fillStyle='#bbcbe2';pen.font=(narrow?12:14)+'px Malgun Gothic, sans-serif';
    const caption=[item.title+(id==='whip'?' · 길이 '+lengthControl.value:''),'시드 '+seed.value,'F'+pad(m.n),'빛 '+(m.lit?'켬':'끔')];
    pen.fillText(caption.join(narrow?' / ':'   /   '),padX,h+64,canvas.width-padX*2);
    download(canvas,id+'-pair'+(hasRevision(id)?pairKey():'')+(id==='whip'?'-L'+lengthControl.value:'')+'-s'+seed.value+'-F'+pad(m.n)+'.png');
    $('status').textContent='각 장면을 같은 크기로 담은 비교용 PNG입니다.';
  }
  if(m.type==='png'){
    const canvas=document.createElement('canvas');canvas.width=id==='whip'&&pairKey()==='01'?384:item.w*2;canvas.height=item.h*2;
    canvas.getContext('2d').putImageData(new ImageData(m.rgba,m.w,m.h),m.x,m.y);
    const name=id+(!hasRevision(id)?'-approved':pairKey()==='01'?'-first':'-approved')+(id==='whip'?'-L'+lengthControl.value:'')+'-s'+seed.value+'-F'+pad(m.n)+'.png';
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
pair.onchange=()=>choose(id,requestedSeed(),n,running||preparing);
$('zoom').onchange=()=>{adjust();storeUrl();};
$('shuffle').onclick=()=>choose(id,Math.floor(Math.random()*1000000),n);
seed.onchange=()=>choose(id,requestedSeed(),n);
$('reset').onclick=()=>{
  if(hasRevision(id))pair.value='012';lengthControl.value='76';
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
const key=Object.hasOwn(items,params.get('effect'))?params.get('effect'):'blunt';
if(['38','76','114'].includes(params.get('length')))lengthControl.value=params.get('length');
lengthControl.onchange=()=>choose(id,requestedSeed(),n);
lit=params.get('light')!=='0';bg=params.get('bg')==='light'?'#dee4ee':'#0c1221';setLight();
if(['1','2','4'].includes(params.get('zoom')))$('zoom').value=params.get('zoom');
if(params.has('cut'))$('wipe').value=params.get('cut');
if(hasRevision(key)&&[...pair.options].some(o=>o.value===params.get('pair')))pair.value=params.get('pair');
else if(hasRevision(key)&&params.has('cut'))pair.value='01';
setSplit(params.has('cut')&&(!hasRevision(key)||pair.value!=='012'));
choose(key,params.get('seed'),params.has('frame')?Number(params.get('frame')):null,
  params.get('play')==='1'||(!params.has('frame')&&!prefersStill));
