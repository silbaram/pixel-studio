const $=id=>document.getElementById(id);
const items={
  "aurora": {
    "title": "오로라",
    "seed": 3,
    "frames": 360,
    "pose": 144,
    "focus": [144, 82],
    "detail": "주름 확대",
    "keys": [
      [0, "시작"],
      [60, "가느다란 빛"],
      [102, "겹치는 주름"],
      [144, "초록 밑단"],
      [182, "보랏빛 끝"],
      [245, "오른쪽 주름"],
      [359, "이음매"]
    ],
    "loops": {
      "fold": [60, 218, "빛의 주름"]
    },
    "text": "빛의 주름이 접히는 순간, 초록빛 밑단이 끊기지 않고 이어지는지 비교해 보세요.",
    "w": 320,
    "h": 180
  },
  "stars": {
    "title": "유성",
    "seed": 4,
    "frames": 300,
    "pose": 167,
    "focus": [141, 137],
    "detail": "파열 확대",
    "keys": [
      [0, "두 번째 파열"],
      [8, "잔광과 파편"],
      [21, "첫 유성"],
      [138, "큰 유성"],
      [156, "긴 꼬리"],
      [167, "섬광"],
      [175, "파편"],
      [194, "남은 빛"],
      [299, "이음매"]
    ],
    "loops": {
      "burst": [132, 200, "큰 유성과 잔광"],
      "tail": [270, 22, "마지막 유성"]
    },
    "text": "오른쪽 위에서 내려오는 큰 유성을 따라가 보세요. 파편이 흩어진 뒤에도 궤적을 따라 빛이 남습니다.",
    "w": 320,
    "h": 180
  },
  "storm": {
    "title": "폭풍",
    "seed": 5,
    "frames": 300,
    "pose": 91,
    "focus": [215, 106],
    "detail": "낙뢰 확대",
    "keys": [
      [0, "빗줄기"],
      [79, "전조"],
      [87, "갈라짐"],
      [90, "수면 도달"],
      [91, "첫 낙뢰"],
      [99, "재낙뢰"],
      [101, "수면 반사"],
      [203, "구름 속 번개"],
      [299, "이음매"]
    ],
    "loops": {
      "strike": [69, 129, "두 차례 낙뢰"],
      "sheet": [180, 225, "구름 속 번개"]
    },
    "text": "번개가 두 번 번쩍입니다. 0.25배속으로 번개가 같은 길을 따라갈 때 물 위에 비치는 빛을 비교해 보세요.",
    "w": 320,
    "h": 180
  }
};
const tabs=[...document.querySelectorAll('nav button')],stage=$('stage'),panes=[...document.querySelectorAll('.pane')];
const before=$('before'),after=$('after'),seek=$('seek'),seed=$('seed');
const selector=$('pair'),middle=$('middle');
let mode='01',labels=[],ctx=[];
const worker=new Worker(new URL('./renderer.js',import.meta.url),{type:'module'});
let id,item,n=0,task=0,rev=0,ready=false,busy=false,queued=false,running=false;
let bg='#0c1221',lit=true,split=false,rate=1,raf=0,clock=0,autostart=false;
let thumbs=new Set(),thumbBusy=false;
const pad=v=>String(v).padStart(3,'0');
const params=new URLSearchParams(location.search);
const prefersStill=matchMedia('(prefers-reduced-motion: reduce)').matches;
function send(type,fields={}){worker.postMessage({type,task,...fields});}
const segment=$('segment');
function setupLoops(selected){
  segment.replaceChildren(new Option('전체 반복',''));
  for(const [key,[from,to,label]] of Object.entries(item.loops)){
    const option=new Option(label+' 반복',key);
    option.title='F'+from+' → F'+to;
    segment.add(option);
  }
  if(Object.hasOwn(item.loops,selected))segment.value=selected;
}
// A short loop can straddle the end of the original animation.
function windowAt(frame){
  const [start,end]=item.loops[segment.value]||[0,item.frames-1];
  const offset=(frame-start+item.frames)%item.frames;
  const length=(end-start+item.frames)%item.frames+1;
  return {start,offset,length};
}
function inside(frame){
  const {offset,length}=windowAt(frame);
  return offset<length;
}
function step(frame,delta){
  const {start,offset,length}=windowAt(frame);
  return (start+(offset+delta+length)%length)%item.frames;
}
segment.onchange=()=>{
  const resume=running||autostart;
  const from=item.loops[segment.value]?.[0]??n;
  go(from);
  if(segment.value||resume)play();
};
function adjust(){
  stage.classList.toggle('fit',$('zoom').value==='0');
  const p=panes[0],bottom=$('zoom').value==='ground',focus=$('zoom').value==='focus';
  const scale=bottom||focus?Math.max(4,Math.round(p.clientHeight/72)):Number($('zoom').value)||Math.min((p.clientWidth-18)/item.w,(p.clientHeight-50)/item.h);
  for(const {canvas:c} of ctx){
    c.style.width=Math.round(item.w*scale)+'px';c.style.height=Math.round(item.h*scale)+'px';
  }
  for(const p of panes){
    if(p.hidden)continue;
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
panes.forEach(p=>p.onscroll=()=>{
  if(split)return;
  for(const other of panes)if(other!==p&&!other.hidden){other.scrollLeft=p.scrollLeft;other.scrollTop=p.scrollTop;}
});
function storeUrl() {
  const q=new URLSearchParams({effect:id,frame:n,seed:seed.value});
  if(id==='aurora')q.set('pair',mode);
  if(segment.value)q.set('segment',segment.value);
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
    n=step(n,advance);paint();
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
  stop(false);n=(v+item.frames)%item.frames;
  if(!inside(n))segment.value='';
  rev++;paint();storeUrl();
}
function requestedSeed(){
  return seed.value===''?item.seed:Math.min(999999,Math.max(0,Math.floor(Number(seed.value)||0)));
}
function choose(key, s, frame, autoplay=false, selected=''){
  stop(false);task++;rev++;ready=busy=queued=false;
  $('capture').disabled=$('save').disabled=true;
  id=key;item=items[key];$('detail').textContent=item.detail;autostart=autoplay&&!document.hidden;
  setupLoops(selected);
  n=Number.isInteger(frame)?Math.min(item.frames-1,Math.max(0,frame)):item.pose;
  if(segment.value&&(!Number.isInteger(frame)||!inside(n)))n=item.loops[segment.value][0];
  $('ground').hidden=id==='stars';
  $('ground').textContent=id==='aurora'?'밑단 확대':'바닥 확대';
  if(id==='stars'&&$('zoom').value==='ground')$('zoom').value='0';
  $('error').hidden=true;
  for(const tab of tabs)tab.setAttribute('aria-pressed',tab.dataset.id===id);
  const aurora=id==='aurora';
  selector.hidden=!aurora;mode=aurora?selector.value:'01';
  const triple=mode.length===3;
  panes[1].hidden=document.querySelector('.tag.middle').hidden=!triple;
  stage.classList.toggle('triple',triple);$('split').disabled=triple;
  labels=[...mode].map(k=>['원본',aurora?'첫판':'확정판','확정판'][k]);
  ctx=(triple?[before,middle,after]:[before,after]).map((c,i)=>{
    const scale=mode[i]==='0'?1:2;
    c.width=item.w*scale;c.height=item.h*scale;c.setAttribute('aria-label',labels[i]);
    const pen=c.getContext('2d',{alpha:false});
    pen.fillStyle=bg;pen.fillRect(0,0,c.width,c.height);return pen;
  });
  $('leftLabel').textContent=labels[0];$('rightLabel').textContent=labels.at(-1);
  $('small').textContent=before.width+' × '+before.height;
  $('large').textContent=after.width+' × '+after.height;
  $('save').textContent=labels.at(-1)+' PNG ↓';
  $('editionNote').textContent=aurora?'보완한 오로라를 완성 효과에서 선택할 수 있습니다. 편집기에서는 확정판이 기본이며 첫판은 비교용입니다.':'완성 효과에서 확정판을 선택할 수 있습니다. 편집기에서는 확정판이 기본입니다.';
  if(triple&&split)setSplit(false);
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
  adjust();storeUrl();send('init',{id,pair:mode,seed:Number(seed.value)});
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
    canvas.width=(w+2)*m.sides.length-2;canvas.height=h+76;
    const pen=canvas.getContext('2d'),narrow=w<140,padX=narrow?10:16;
    pen.fillStyle='#192232';pen.fillRect(0,0,canvas.width,canvas.height);
    pen.imageSmoothingEnabled=false;
    for(const [i,side] of m.sides.entries()){
      const piece=document.createElement('canvas');piece.width=side.w;piece.height=side.h;
      piece.getContext('2d').putImageData(new ImageData(side.rgba,side.w,side.h),0,0);
      const s=w/side.w, x=i*(w+2);
      pen.fillStyle=m.bg;pen.fillRect(x,40,w,h);
      pen.drawImage(piece,x+side.x*s,40+side.y*s,side.w*s,side.h*s);
      pen.fillStyle=i===m.sides.length-1?'#67efd2':'#fff';pen.font='bold '+(narrow?14:17)+'px Malgun Gothic, sans-serif';
      pen.fillText(labels[i],x+padX,26,w-padX*2);
    }
    pen.fillStyle='#bbcbe2';pen.font=(narrow?12:14)+'px Malgun Gothic, sans-serif';
    const caption=[item.title,'시드 '+seed.value,'F'+pad(m.n),'빛 '+(m.lit?'켬':'끔')];
    pen.fillText(caption.join(narrow?' / ':'   /   '),padX,h+64,canvas.width-padX*2);
    download(canvas,id+'-pair'+mode+'-s'+seed.value+'-F'+pad(m.n)+'.png');
    $('status').textContent='각 판을 같은 크기로 담은 비교용 PNG입니다.';
  }
  if(m.type==='png'){
    const canvas=document.createElement('canvas');canvas.width=item.w*2;canvas.height=item.h*2;
    canvas.getContext('2d').putImageData(new ImageData(m.rgba,m.w,m.h),m.x,m.y);
    const name=id+(id==='aurora'?(mode.endsWith('2')?'-approved':'-first'):'-approved')+'-s'+seed.value+'-F'+pad(m.n)+'.png';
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
selector.onchange=()=>choose(id,requestedSeed(),n,running||autostart,segment.value);
for(const t of tabs)t.onclick=()=>choose(t.dataset.id,null,null,!prefersStill&&t.dataset.id!=='storm');
$('play').onclick=()=>running||autostart?stop():play();
$('minus').onclick=()=>go(step(n,-1));$('plus').onclick=()=>go(step(n,1));
seek.oninput=()=>go(Number(seek.value));
$('speed').onchange=()=>{rate=Number($('speed').value);clock=performance.now();storeUrl();};
$('bg').onclick=()=>{bg=bg==='#0c1221'?'#dee4ee':'#0c1221';setLight();};
$('light').onclick=()=>{lit=!lit;setLight();};
$('both').onclick=()=>setSplit(false);$('split').onclick=()=>setSplit(true);
$('wipe').oninput=()=>stage.style.setProperty('--cut',Number($('wipe').value)/10+'%');
$('wipe').onchange=storeUrl;
$('zoom').onchange=()=>{adjust();storeUrl();};
$('shuffle').onclick=()=>choose(id,Math.floor(Math.random()*1000000),n,false,segment.value);
seed.onchange=()=>choose(id,requestedSeed(),n,false,segment.value);
$('reset').onclick=()=>{
  $('speed').value='1';rate=1;$('zoom').value='0';$('wipe').value=500;bg='#0c1221';lit=true;
  selector.value='02';setSplit(false);setLight();choose(id);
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
  if(e.code==='Space'&&e.target.tagName==='BUTTON'&&e.target.matches(':focus-visible'))return;
  if(e.altKey||e.ctrlKey||e.metaKey||/INPUT|SELECT/.test(e.target.tagName))return;
  const action={' ':'play',ArrowLeft:'minus',ArrowRight:'plus'}[e.key];
  if(action){e.preventDefault();$(action).click();}
};
const key=Object.hasOwn(items,params.get('effect'))?params.get('effect'):'aurora';
if([0.25,0.5].includes(Number(params.get('speed')))){
  rate=Number(params.get('speed'));$('speed').value=String(rate).slice(1);
}
lit=params.get('light')!=='0';bg=params.get('bg')==='light'?'#dee4ee':'#0c1221';setLight();
if(['1','2','4','focus','ground'].includes(params.get('zoom')))$('zoom').value=params.get('zoom');
if(params.has('cut'))$('wipe').value=params.get('cut');
selector.value=['01','02','12','012'].includes(params.get('pair'))?params.get('pair'):'02';
setSplit(params.has('cut')&&!(key==='aurora'&&selector.value==='012'));
choose(key,params.get('seed'),params.has('frame')?Number(params.get('frame')):null,
  params.get('play')==='1'||(!params.has('frame')&&!prefersStill&&key!=='storm'),params.get('segment'));
