const $=id=>document.getElementById(id);
const items={
  hands:{title:'그림자 손',seed:5,pose:34,clip:[17,60],repeat:"포획",w:200,h:116,frames:93,keys:[[15,'솟구침'],[21,'준비'],[25,'펼침'],[28,'뻗기'],[30,'포획'],[34,'압박'],[47,'당김'],[52,'잠김']],
    text:'손목을 젖혔다가 중앙을 낚아채는 순간과, 손을 쥔 채 아래로 당기는 동작을 비교해 보세요.'},
  spore:{title:'포자 폭발',seed:9,pose:24,clip:[18,35],repeat:"섬광",w:212,h:132,frames:96,keys:[[20,'팽창'],[23,'압축'],[24,'섬광'],[25,'반동'],[27,'포자'],[31,'가루'],[42,'확산'],[60,'낙하']],
    text:'밝은 배경에서 24프레임 전후를 보면 섬광 사이로 버섯 갓이 얼마나 보이는지 비교할 수 있어요.'},
  bloom:{title:'치유의 꽃',seed:4,pose:39,w:124,h:120,frames:99,keys:[[8,'새싹'],[19,'봉오리'],[28,'섬광'],[32,'개화'],[39,'치유'],[54,'첫 꽃잎'],[65,'흩날림'],[84,'여운']],
    text:'분홍 꽃잎이 하나씩 열리며 금빛 꽃술이 드러납니다. 빛이 잦아든 뒤에는 꽃잎이 바람을 타고 떠오릅니다.'}
};
const tabs=[...document.querySelectorAll('nav button')],stage=$('stage'),panes=[...document.querySelectorAll('.pane')];
const seek=$('seek'),seed=$('seed'),pair=$('pair'),tags=[...stage.querySelectorAll('.tag')];
const canvases=panes.map(p=>p.querySelector('canvas'));
const ctx=canvases.map(c=>c.getContext('2d',{alpha:false}));
const worker=new Worker(new URL('./renderer.js',import.meta.url),{type:'module'});
let id,item,n=0,task=0,rev=0,ready=false,busy=false,queued=false,running=false,preparing=false;
let bg='#0c1221',lit=true,split=false,rate=1,raf=0,clock=0,prepared=false,autostart=false;
let labels=[],focus=false,looping=false;
let thumbs=new Set(),thumbBusy=false;
const pad=v=>String(v).padStart(3,'0');
const params=new URLSearchParams(location.search);
const prefersStill=matchMedia('(prefers-reduced-motion: reduce)').matches;
function send(type,fields={}){worker.postMessage({type,task,...fields});}
function arrange(){
  const triple=labels.length===3;
  const slots=triple&&(focus||split)?[...pair.value].map(Number):labels.map((_,i)=>i);
  pair.hidden=!triple||!(split||focus);
  $('focus').hidden=!triple;
  $('both').setAttribute('aria-pressed',!split&&!focus);
  $('focus').setAttribute('aria-pressed',focus);
  $('split').setAttribute('aria-pressed',split);
  stage.style.setProperty('--panels',split?1:slots.length);
  for(const [i,p] of panes.entries()){
    const j=slots.indexOf(i),tag=tags[i];
    p.hidden=tag.hidden=j<0;
    p.classList.toggle('right',split&&j===1);
    tag.classList.toggle('right',split&&j===1);
    tag.classList.toggle('newest',i===labels.length-1);
    tag.style.setProperty('--column',j);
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
  if((split||focus)&&labels.length===3)q.set('pair',pair.value);
  if(looping)q.set('loop','1');
  if(rate!==1)q.set('speed',String(rate));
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
    if(looping){
      const [a,b]=item.clip;
      n=a+(n-a+advance)%(b-a+1);
    }else n=(n+advance)%item.frames;
    paint();
  }
  raf=requestAnimationFrame(tick);
}
function loopMode(on){
  looping=!!item.clip&&on;
  $('loop').hidden=!item.clip;
  $('loop').setAttribute('aria-pressed',looping);
  if(item.clip)$('loop').textContent=(looping?'↻ ':'')+item.repeat+' 반복　F'+item.clip.join('–');
}
function outsideClip(frame){return looping&&(frame<item.clip[0]||frame>item.clip[1]);}
function play(){
  if(outsideClip(n)){n=item.clip[0];rev++;paint();storeUrl();}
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
  stop(false);n=(v+item.frames)%item.frames;if(outsideClip(n))loopMode(false);rev++;paint();storeUrl();
}
function requestedSeed(){
  return seed.value===''?item.seed:Math.min(999999,Math.max(0,Math.floor(Number(seed.value)||0)));
}
function choose(key, s, frame, autoplay=false){
  stop(false);task++;rev++;ready=prepared=busy=queued=false;
  $('capture').disabled=$('save').disabled=$('saveRefined').disabled=true;
  const initial=!item,changed=!!item&&id!==key;
  id=key;item=items[key];autostart=autoplay&&!document.hidden;
  n=Number.isInteger(frame)?Math.min(item.frames-1,Math.max(0,frame)):item.pose;
  $('error').hidden=true;
  for(const tab of tabs)tab.setAttribute('aria-pressed',tab.dataset.id===id);
  const two=id==='bloom';
  if(two)focus=false;
  loopMode(initial?params.get('loop')==='1':!changed&&looping);
  labels=two?['오리지널','확정판']:['오리지널','첫 재제작판','확정판'];
  $('save').textContent=(two?'확정판':'첫판')+' PNG ↓';
  $('saveRefined').hidden=two;
  $('capture').textContent=two?'비교 PNG ↓':'세 판 PNG ↓';
  $('both').textContent=two?'두 판 나란히':'세 판 나란히';
  for(const [i,c] of canvases.entries()){
    if(i>=labels.length){c.width=c.height=1;continue;}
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
  if(m.type==='ready'){ready=true;$('capture').disabled=$('save').disabled=$('saveRefined').disabled=false;paint();return;}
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
    download(canvas,id+(labels.length===3?'-trio-s':'-pair-s')+seed.value+'-F'+pad(m.n)+'.png');
    $('status').textContent='각 판을 같은 크기로 담은 비교용 PNG입니다.';
  }
  if(m.type==='png'){
    const canvas=document.createElement('canvas');canvas.width=item.w*2;canvas.height=item.h*2;
    canvas.getContext('2d').putImageData(new ImageData(m.rgba,m.w,m.h),m.x,m.y);
    const name=id+(m.side===2||id==='bloom'?'-approved-s':'-preview-s')+seed.value+'-F'+pad(m.n)+'.png';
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
function setSplit(value,sideBySide=false) {
  focus=sideBySide;
  split=value;stage.classList.toggle('wipe',split);
  $('wipe').hidden=$('bar').hidden=!split;
  $('both').setAttribute('aria-pressed',!value);$('split').setAttribute('aria-pressed',value);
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
$('speed').onchange=()=>{rate=Number($('speed').value);clock=performance.now();storeUrl();};
$('bg').onclick=()=>{bg=bg==='#0c1221'?'#dee4ee':'#0c1221';setLight();};
$('light').onclick=()=>{lit=!lit;setLight();};
$('both').onclick=()=>setSplit(false);$('split').onclick=()=>setSplit(true);
$('focus').onclick=()=>setSplit(false,true);
pair.onchange=()=>{arrange();adjust();storeUrl();};
$('loop').onclick=()=>{
  loopMode(!looping);
  if(looping){
    stop(false);n=item.clip[0];rev++;paint();play();
  }
  storeUrl();
};
$('wipe').oninput=()=>stage.style.setProperty('--cut',Number($('wipe').value)/10+'%');
$('wipe').onchange=storeUrl;
$('zoom').onchange=()=>{adjust();storeUrl();};
$('shuffle').onclick=()=>choose(id,Math.floor(Math.random()*1000000),n);
seed.onchange=()=>choose(id,requestedSeed(),n);
$('reset').onclick=()=>{
  $('speed').value='1';rate=1;loopMode(false);pair.value='12';$('zoom').value='0';$('wipe').value=500;bg='#0c1221';lit=true;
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
window.onresize=adjust;
document.addEventListener('visibilitychange',()=>{if(document.hidden)stop();else previewNext();});
window.onkeydown=e=>{
  if(e.altKey||e.ctrlKey||e.metaKey||/INPUT|SELECT/.test(e.target.tagName))return;
  const action={' ':'play',ArrowLeft:'minus',ArrowRight:'plus'}[e.key];
  if(action){e.preventDefault();$(action).click();}
};
const key=Object.hasOwn(items,params.get('effect'))?params.get('effect'):'hands';
lit=params.get('light')!=='0';bg=params.get('bg')==='light'?'#dee4ee':'#0c1221';setLight();
if(['1','2','4'].includes(params.get('zoom')))$('zoom').value=params.get('zoom');
if(params.has('cut')){
  $('wipe').value=params.get('cut');
  // A wipe link created before the revisions compared the original with the first drawing.
  pair.value='01';
}
if(['01','02','12'].includes(params.get('pair')))pair.value=params.get('pair');
const speed=Number(params.get('speed'));
if(speed===.5||speed===.25){rate=speed;$('speed').value=String(speed).slice(1);}
setSplit(params.has('cut'),!params.has('cut')&&['01','02','12'].includes(params.get('pair')));
choose(key,params.get('seed'),params.has('frame')?Number(params.get('frame')):null,
  params.get('play')==='1'||(!params.has('frame')&&!prefersStill));
