import {composite} from '../../upstream/src/core/fx.js';
import {parseSeed,randomSeed} from '../../src/core/seed.js';
import {orbStudy} from '../../tools/material-research/orb-study.js';
import {castStudy,castPhase,release,cruise} from '../../tools/material-research/orb-cast.js';
import {fps} from '../../tools/material-research/combinations/forms.js';

const $=id=>document.getElementById(id);
const params=new URLSearchParams(location.search);
const routes=[...document.querySelectorAll('[data-route]')];
const mode=$('mode'),compare=$('compare'),layer=$('layer'),zoom=$('zoom'),speed=$('speed');
const frame=$('frame'),rating=$('rating'),seedInput=$('seed');
const path=$('path'),segments=[...document.querySelectorAll('[data-segment]')];
const phases={charge:'충전',launch:'발사',flight:'비행'};
for(const key of Object.keys(phases)){
  const select=rating.elements.namedItem(key);
  select.add(new Option('미판정',''));
  for(const choice of ['왼쪽 · 5-4 원본','오른쪽 · 2차','둘 다 어울림','판단 보류'])select.add(new Option(choice,choice));
}
const useOption=(el,key,fallback)=>[...el.options].some(o=>o.value===params.get(key))?params.get(key):fallback;
let route=routes.find(b=>b.dataset.route===params.get('route'))?.dataset.route??'solo';
const casting=()=>route==='cast';
path.value=useOption(path,'path','normal');
let segment=segments.find(b=>b.dataset.segment===params.get('segment'))?.dataset.segment??'all';
let seed=parseSeed(params.get('seed'))??53;
compare.value=useOption(compare,'compare','flow');
mode.value=useOption(mode,'mode',route==='solo'?'mono':'color');
let study,n=0,playing=false,started,first;
const surfaces=[$('left'),$('right')];
const tile=document.createElement('canvas');
const context=tile.getContext('2d');
const pairs={
  flow:['surface','flow'],tips:['core','flow'],original:['base','flow'],
  base:['base','surface'],body:['body','surface']
};
const labels={base:'5-4 기준 구체',surface:'1차 · 위로 솟는 불꽃',body:'1차 · 불끝 제외',
  flow:'2차 · 크기와 방향 조절',core:'2차 · 불끝 제외'};
const revision=()=>pairs[compare.value][1]==='flow'?2:1;
const recordPrefix=()=>casting()?'pixel-studio.orb-cast.v1/':'pixel-studio.orb-study.v'+revision()+'/';
const range=()=>casting()?study.ranges[segment]:[0,study.length];

function selectSegment(key){
  segment=key;
  for(const b of segments)b.setAttribute('aria-pressed',String(b.dataset.segment===key));
}

function display(canvas,orb,trail,point,pivot){
  const mono=mode.value==='mono',light=Number(mode.value==='color');
  const bg=mono?0x161616:0x221710;
  if(tile.width!==orb.w||tile.height!==orb.h){
    tile.width=orb.w;
    tile.height=orb.h;
  }
  const img=context.createImageData(orb.w,orb.h),rgba=img.data;
  let under=bg;
  if(trail&&layer.value!=='orb'){
    composite(trail,rgba,bg,light);
    under=new Uint32Array(rgba.buffer);
  }
  if(layer.value!=='trail')composite(orb,rgba,under,light);
  else if(!trail)new Uint32Array(rgba.buffer).fill(0xff000000|bg);
  if(mono)for(let i=0;i<rgba.length;i+=4){
    const v=Math.round(.2126*rgba[i]+.7152*rgba[i+1]+.0722*rgba[i+2]);
    rgba[i]=rgba[i+1]=rgba[i+2]=v;
  }
  context.putImageData(img,0,0);
  const ctx=canvas.getContext('2d'),z=Number(zoom.value);
  const half=Math.round(canvas.width/2);
  // Keep the 1x flight visible on narrow screens by panning the camera.
  // Never shrink the artwork or bend the trail to fit the viewport.
  const pan=canvas.width<400&&route!=='solo'?Math.round((point.x-80)*(400-canvas.width)/268):0;
  const flightX=canvas.width<400?point.x-pan:point.x+half-(casting()?214:240);
  const closeupX=half+Math.min(27*z,Math.max(0,half-(casting()?56:31)*z));
  const x=route==='solo'?half:z===1?flightX:closeupX;
  const y=z===1?point.y+Math.round(canvas.height/2)-(casting()?118:108):Math.round(canvas.height/2)+4*z;
  ctx.fillStyle=mono?'#161616':'#101722';
  ctx.fillRect(0,0,canvas.width,canvas.height);
  ctx.imageSmoothingEnabled=false;
  ctx.drawImage(tile,x-pivot.x*z,y-pivot.y*z,orb.w*z,orb.h*z);
}
function draw(index){
  n=index;
  frame.value=n;
  $('counter').textContent=n+'번 / '+study.length+'장';
  const sample=study.read(n);
  if(casting()){
    const phase=castPhase(n);
    const start=phase==='charge'?0:phase==='launch'?release:cruise;
    $('phase').dataset.phase=phase;
    $('phase').textContent=phases[phase]+' · '+((n-start)/fps).toFixed(2)+'초';
  }
  const pair=casting()?pairs.original:pairs[compare.value];
  pair.forEach((key,i)=>display(surfaces[i],sample[key],sample.trail,sample.point,sample.pivot));
}
function run(active){
  playing=active;
  first=n;
  started=performance.now();
  $('play').textContent=playing?'일시정지':'재생';
}
function tick(now){
  if(playing){
    const [lo,hi]=range();
    const next=lo+(first-lo+Math.floor(Math.max(0,now-started)*fps*Number(speed.value)/1000))%(hi-lo);
    if(next!==n)draw(next);
  }
  requestAnimationFrame(tick);
}
function seek(index,link=true){
  run(false);
  const [lo,hi]=range();
  if(index<lo||index>=hi)selectSegment('all');
  draw(index);
  if(link)updateLink();
}
function step(delta){
  const [lo,hi]=range();
  seek(lo+(n-lo+delta+hi-lo)%(hi-lo));
}
function condition(){
  if(casting())return {route,seed,mode:mode.value,compare:'original',path:path.value};
  return {route,seed,mode:mode.value,compare:compare.value};
}
function updateLink(){
  $('fireGuide').href='./fire-guide.html?view=orb&seed='+seed;
  const link=new URLSearchParams(condition());
  if(casting()&&segment!=='all')link.set('segment',segment);
  if(!playing)link.set('frame',n);
  history.replaceState(null,'','?'+link);
}
function storageKey(){
  return recordPrefix()+Object.values(condition()).join('/');
}
// Preserve unsaved notes across comparisons in this tab. Only explicit
// submissions should appear in local storage and the exported records.
const drafts=new Map();
rating.oninput=()=>{
  drafts.set(storageKey(),Object.fromEntries(new FormData(rating)));
  $('status').textContent='아직 저장하지 않은 기록입니다.';
};
function review(){
  const ready=layer.value==='all'&&zoom.value==='1'&&speed.value==='1';
  rating.hidden=!ready;
  $('reviewTitle').textContent=casting()?'어떤 구체가 어울리나요?':'제작자 관찰 기록';
  $('castAnswers').disabled=$('castAnswers').hidden=!casting();
  $('orbAnswers').disabled=$('orbAnswers').hidden=casting();
  $('interference').hidden=rating.elements.trail.disabled=route==='solo';
  $('condition').textContent=ready&&casting()
    ?'시드 '+seed+' · '+path.selectedOptions[0].text+' · '+mode.selectedOptions[0].text+' · 본 구간만 골라도 됩니다. 경로별로 이 브라우저에 저장합니다.'
    :ready
    ?'시드 '+seed+' · '+mode.selectedOptions[0].text+' · 재질 이름을 공개한 비교입니다. 장면과 비교 대상별로 이 브라우저에 저장합니다.'
    :'자세히 보는 중입니다. 두 그림을 원본 크기와 정속으로 맞추고 비행은 구체 + 잔상으로 보면 기록할 수 있습니다.';
  $('status').textContent='';
  if(!ready)return;
  rating.reset();
  try{
    const draft=drafts.get(storageKey());
    const answers=draft??JSON.parse(localStorage.getItem(storageKey()))?.answers;
    if(!answers)return;
    for(const [k,v] of Object.entries(answers))rating.elements.namedItem(k).value=v;
    $('status').textContent=draft?'아직 저장하지 않은 기록입니다.':'저장한 기록을 불러왔습니다. 다시 저장하면 이 조건의 기록을 바꿉니다.';
  }catch{$('status').textContent='이 브라우저의 기록을 읽을 수 없습니다.'}
}
rating.onsubmit=e=>{
  e.preventDefault();
  if(rating.hidden)return;
  const record={...condition(),answers:Object.fromEntries(new FormData(rating)),saved:new Date().toISOString()};
  if(casting()&&!Object.values(record.answers).some(v=>v.trim())){
    $('status').textContent='본 구간의 판정이나 메모를 하나 이상 남겨 주세요.';
    return;
  }
  try{
    localStorage.setItem(storageKey(),JSON.stringify(record));
    drafts.delete(storageKey());
    $('status').textContent='현재 조건의 관찰을 저장했습니다.';
  }catch{$('status').textContent='저장하지 못했습니다. 브라우저 저장 공간을 확인하세요.'}
};
$('download').onclick=()=>{
  try{
    const records=Object.keys(localStorage).filter(k=>k.startsWith(recordPrefix())).sort().map(k=>JSON.parse(localStorage.getItem(k)));
    if(!records.length){$('status').textContent='저장한 관찰이 없습니다.';return}
    const link=document.createElement('a');
    const study=casting()?'orb-cast-v1':'orb-study-v'+revision();
    link.href=URL.createObjectURL(new Blob([JSON.stringify({study,records},null,2)],{type:'application/json'}));
    link.download=study+'.json';
    link.click();
    setTimeout(()=>URL.revokeObjectURL(link.href),5000);
  }catch{$('status').textContent='기록을 내보내지 못했습니다.'}
};
function update(){
  const solo=route==='solo',trail=layer.value==='trail';
  const [left,right]=casting()?pairs.original:pairs[compare.value];
  $('leftLabel').textContent=trail?'같은 불 잔상':casting()?'5-4 원본 · 회전하는 빛의 띠':labels[left];
  $('rightLabel').textContent=trail?'같은 불 잔상':casting()?'2차 개선판 · 휘는 불꽃':labels[right];
  $('download').textContent=casting()?'용도별 기록 내보내기':revision()+'차 기록 내보내기';
  $('question').textContent=casting()
    ?'충전할 때와 날아갈 때 각각 어느 구체가 어울리나요? 두 그림은 같은 경로와 잔상을 씁니다.'
    :solo
    ?'불꽃의 크기와 간격, 중심의 밝기가 어느 쪽에서 더 자연스러운가요?'
    :route==='bend'?'방향이 꺾인 뒤에도 불꽃이 자연스럽게 기울고 머리와 잔상이 구분되나요?'
    :'구체가 날아가는 방향과 불꽃이 휘는 방향이 잘 어울리나요?';
  $('guide').textContent=casting()&&trail?'잔상은 37번부터 보입니다. 충전과 발사는 구체 + 잔상에서 확인하세요.'
    :zoom.value!=='1'&&!solo?'확대할 때는 구체를 따라갑니다. 전체 장면은 원본 크기에서 확인하세요.'
    :casting()?(release+'번 발사 · '+cruise+'번부터 비행'+(path.value==='bend'?' · 52번과 60번에서 방향 변경':' · 명중 직전까지'))
    :solo?'35번에서 0번으로 넘어갈 때도 안쪽 결이 이어지는지 보세요.'
    :route==='bend'?'16번과 24번에서 방향이 꺾입니다. 0번은 잔상이 생기기 전입니다.':'0번은 발사 순간입니다. 양쪽은 같은 위치와 잔상을 씁니다.';
  document.querySelector('.pair').classList.toggle('mono',mode.value==='mono');
  updateLink();
  draw(n);
  review();
}
function load(mark=null){
  study=casting()?castStudy(seed,path.value):orbStudy(seed,route);
  path.hidden=$('castBar').hidden=!casting();
  compare.hidden=casting();
  if(casting())compare.value='original';
  frame.max=study.length-1;
  const paused=mark!==null&&mark<study.length;
  const [lo,hi]=range();
  if(!casting()||(paused&&(mark<lo||mark>=hi)))selectSegment('all');
  else selectSegment(segment);
  n=paused?mark:range()[0];
  seedInput.value=seed;
  layer.hidden=route==='solo';
  for(const b of routes)b.setAttribute('aria-pressed',String(b.dataset.route===route));
  $('jumps').replaceChildren();
  const marks=casting()?(path.value==='bend'?[0,35,36,52,60,69]:[0,35,36,44,60])
    :route==='bend'?[0,16,24,33,41]:[0,12,24,35];
  for(const index of marks){
    const b=document.createElement('button');
    b.textContent=index+'번';
    b.onclick=()=>seek(index);
    $('jumps').append(b);
  }
  resize();
  run(!paused);
  update();
}
for(const b of routes)b.onclick=()=>{
  if(route===b.dataset.route)return;
  route=b.dataset.route;
  selectSegment('all');
  layer.value='all';
  mode.value=route==='solo'?'mono':'color';
  load();
};
path.onchange=()=>load();
for(const button of segments)button.onclick=()=>{
  selectSegment(button.dataset.segment);
  if(segment==='charge'&&layer.value==='trail'){
    layer.value='all';
    update();
  }
  draw(range()[0]);
  run(true);
  updateLink();
};
$('play').onclick=()=>{run(!playing);updateLink()};
$('prev').onclick=()=>step(-1);
$('next').onclick=()=>step(1);
frame.oninput=()=>seek(Number(frame.value),false);
frame.onchange=updateLink;
for(const el of [mode,compare])el.onchange=update;
layer.onchange=()=>{
  if(casting()&&layer.value==='trail'&&n<=release){
    selectSegment('flight');
    draw(cruise);
    run(playing);
  }
  update();
};
zoom.onchange=()=>{resize();update()};
speed.onchange=()=>{run(playing);review()};
seedInput.oninput=()=>seedInput.setCustomValidity('');
$('seeds').onsubmit=e=>{
  e.preventDefault();
  const value=parseSeed(seedInput.value);
  if(value===null){
    seedInput.setCustomValidity('0부터 4294967295까지의 정수를 입력하세요.');
    seedInput.reportValidity();
    return;
  }
  seed=value;
  load();
};
$('random').onclick=()=>{seedInput.setCustomValidity('');seed=randomSeed(seed);load()};
function resize(){
  for(const canvas of surfaces){
    canvas.width=canvas.parentElement.clientWidth;
    const height=zoom.value==='4'?280:matchMedia('(max-width:800px)').matches?152:216;
    canvas.height=casting()?Math.max(height,120*Number(zoom.value)):height;
  }
  if(study)draw(n);
}
resize();
load(parseSeed(params.get('frame')));
new ResizeObserver(resize).observe(surfaces[0].parentElement);
requestAnimationFrame(tick);
