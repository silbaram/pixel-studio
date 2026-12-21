import {createRenderClient} from '../../src/core/worker-client.js';
import {createFrame,frameToRGBA} from '../../src/core/runtime.js';
import {materials,elements,studyProject,cropFor,viewport,fps,frames} from './project.js';

const $=selector=>document.querySelector(selector);
const modes={
  palette:['색상만','오른쪽은 명암을 세 단계로 줄였습니다. 얇은 선과 불티, 빛의 범위는 A와 같습니다.'],
  paint:['칠하기까지','오른쪽은 세 단계 명암에 2×2픽셀 격자와 외곽선을 적용했습니다. 작은 불티와 결정이 겹치는 부분을 보세요.'],
  retro:['레트로','오른쪽은 2×2픽셀 격자에 맞춰 불티와 결정면도 줄였습니다. 흑백으로 바꿔 두 원소의 윤곽을 비교해 보세요.']
};
const rows=[];
const client=createRenderClient({timeoutMs:5000});
const cache=new Map();
let mode='retro',index=0,requestedZoom=2;
let playing=!matchMedia('(prefers-reduced-motion: reduce)').matches;
let start=0,raf=0;
const time=$('#time'),matrix=$('#matrix');
time.max=frames-1;

for(const material of materials)for(const element of elements){
  const row=document.createElement('div');
  row.className='line '+element;
  const label=document.createElement('h3');
  const name=document.createElement('span');
  name.textContent=element==='fire'?'불':'얼음';
  label.append(name,material==='body'?'구체':'잔상');
  row.append(label);
  const contexts=['기준','비교'].map(side=>{
    const tile=document.createElement('div'),canvas=document.createElement('canvas');
    tile.className='tile';
    canvas.width=viewport.width;
    canvas.height=viewport.height;
    canvas.setAttribute('aria-label',name.textContent+' '+label.lastChild.textContent+' '+side);
    tile.append(canvas);
    row.append(tile);
    return canvas.getContext('2d');
  });
  matrix.append(row);
  rows.push({material,element,contexts});
}

// Render each clip in order so the Studio worker can reuse its compiled source.
// Keep only the fixed viewing rectangle, with additive light still separate.
function crop(frame,rect){
  const tile=createFrame(rect.width,rect.height);
  for(let y=0;y<tile.h;y++){
    const i=(rect.y+y)*frame.w+rect.x;
    tile.color.set(frame.color.subarray(i,i+tile.w),y*tile.w);
    tile.light.set(frame.light.subarray(i,i+tile.w),y*tile.w);
  }
  return tile;
}
async function prepare(variant){
  if(cache.has(variant))return;
  const clips=[];
  for(const {material,element} of rows){
    const project=studyProject(material,element,variant);
    const rect=cropFor(material,project);
    clips.push(await Promise.all(Array.from({length:frames},async(_,i)=>{
      const {frame}=await client.render(project,i/fps);
      return crop(frame,rect);
    })));
  }
  cache.set(variant,clips);
}

function draw(){
  const mono=$('#mono').checked;
  const bg=$('#bright').checked?(mono?'#e2e2e2':'#dde2eb'):(mono?'#161616':'#101721');
  matrix.style.setProperty('--bg',bg);
  if(!cache.has(mode))return;
  const pass=$('#unlit').checked?'color':'composite';
  rows.forEach(({contexts},row)=>contexts.forEach((ctx,col)=>{
    const frame=cache.get(col?mode:'detail')[row][index];
    const rgba=frameToRGBA(frame,pass,bg);
    if(mono)for(let i=0;i<rgba.length;i+=4){
      rgba[i]=rgba[i+1]=rgba[i+2]=.2126*rgba[i]+.7152*rgba[i+1]+.0722*rgba[i+2];
    }
    ctx.putImageData(new ImageData(rgba,frame.w,frame.h),0,0);
  }));
  time.value=index;
  $('output').textContent=(index+1)+' / '+frames;
}
function tick(now){
  const i=Math.floor(Math.max(0,now-start)*fps/1000)%frames;
  if(index!==i){index=i;draw();}
  raf=requestAnimationFrame(tick);
}
function playback(enabled){
  cancelAnimationFrame(raf);
  playing=enabled;
  $('#play').textContent=playing?'일시정지':'재생';
  if(playing){
    start=performance.now()-1000*index/fps;
    raf=requestAnimationFrame(tick);
  }
}
function seek(i){
  playback(false);
  index=(i+frames)%frames;
  draw();
}

const buttons=document.querySelectorAll('[data-mode]');
async function select(next){
  const resume=playing;
  playback(false);
  $('fieldset').disabled=true;
  for(const button of buttons)button.disabled=true;
  matrix.setAttribute('aria-busy','true');
  $('#status').textContent='그림 준비 중…';
  try{
    await prepare('detail');
    await prepare(next);
    mode=next;
    const badge=document.createElement('b');
    badge.textContent=mode==='retro'?'B':'실험';
    $('#other').replaceChildren(badge,modes[mode][0]);
    $('#note').textContent=modes[mode][1];
    for(const button of buttons)button.setAttribute('aria-pressed',button.dataset.mode===mode);
    draw();
    $('#status').textContent='1.2초 반복 · 30 fps';
    $('fieldset').disabled=false;
    playback(resume);
  }catch(error){
    $('#status').textContent='그림 준비 실패 · 비교 범위를 눌러 다시 시도하세요.';
    console.error(error);
  }finally{
    matrix.setAttribute('aria-busy','false');
    for(const button of buttons)button.disabled=false;
  }
}

function fit(){
  const limit=Math.max(1,Math.floor($('.tile').clientWidth/viewport.width));
  const zoom=Math.min(requestedZoom,limit);
  matrix.style.setProperty('--zoom',zoom);
  for(const button of document.querySelectorAll('[data-zoom]')){
    button.disabled=Number(button.dataset.zoom)>limit;
    button.setAttribute('aria-pressed',Number(button.dataset.zoom)===zoom);
  }
}
for(const button of buttons)button.onclick=()=>select(button.dataset.mode);
for(const button of document.querySelectorAll('[data-zoom]')){
  button.onclick=()=>{requestedZoom=Number(button.dataset.zoom);fit();};
}
for(const input of document.querySelectorAll('input[type=checkbox]'))input.onchange=draw;
$('#play').onclick=()=>playback(!playing);
$('#prev').onclick=()=>seek(index-1);
$('#next').onclick=()=>seek(index+1);
time.oninput=()=>seek(Number(time.value));
new ResizeObserver(fit).observe($('.tile'));
fit();
select(mode);
