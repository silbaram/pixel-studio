import {fx} from '../../src/core/runtime.js';
import {composite} from '../../upstream/src/core/fx.js';
import {backs,breathCause,breathCue,breathDrawing,causes,clarity,edition,kinds,length,seeds,shown,strands} from './drawings.js';

const $=selector=>document.querySelector(selector);
const time=$('#time'),play=$('#play'),speed=$('#speed'),seed=$('#seed'),zoom=$('#zoom'),light=$('#light');
// The part of a drawing that is shown, counted from the mouth of the breath.
const views={1:{width:204,height:108,left:28,top:54},2:{width:204,height:108,left:28,top:54},4:{width:136,height:72,left:-4,top:36}};
const labels={whole:'전체 효과',strands:'갈래만 · 픽셀 무늬 재료',glow:'빛만 · 발광 재료',beam:'빛만 · 선형 광원 재료'};
const causeLabels={none:'원본',light:'빛의 폭만 바꿈',colour:'갈래의 색만 바꿈',both:'선명한 갈래 · 둘 다'};
// Scenes where most strands stay hidden, where they gain least and where the dark background loses most light.
const weak=[[43,2],[58,4],[80,33],[3,27]];
let drawings,view,places,frame=22,request=null,since=null,loading=0;

const line=(tag,textContent)=>Object.assign(document.createElement(tag),{textContent});
function stage(name,back,label){
  const box=document.createElement('div'),canvas=document.createElement('canvas');
  box.className='stage'+(back==='bright'?' bright':'');
  Object.assign(canvas.dataset,{name,back});
  canvas.setAttribute('aria-label',label+', '+(back==='dark'?'어두운 배경':'밝은 배경'));
  box.append(canvas);
  return box;
}
for(const box of document.querySelectorAll('[data-edition]'))for(const [kind,label] of Object.entries(labels)){
  box.append(line('p',label));
  for(const back of Object.keys(backs))box.append(stage(kind+box.dataset.edition,back,(box.dataset.edition?'선명한 갈래':'원본')+', '+label));
}
for(const cause of Object.keys(causes)){
  const item=document.createElement('div'),output=line('output','');
  output.dataset.cause=cause;
  item.append(line('p',causeLabels[cause]),...Object.keys(backs).reverse().map(back=>stage('cause-'+cause,back,causeLabels[cause])),output);
  $('#cause-list').append(item);
}
for(const [s,n] of weak)$('#weak').append(Object.assign(line('a','시드 '+s+' · '+n+'번'),{href:'?seed='+s+'&frame='+n}),' ');
const canvases=[...document.querySelectorAll('canvas')];

// Keep what can be seen of every drawn frame, so a second round never waits.
function cached({read,x,y}){
  const {width,height,left,top}=views[1],frames=[];
  return n=>frames[n]??=crop(read(n));
  function crop(f){
    const out={w:width,h:height,x:left,y:top,color:new Uint32Array(width*height),light:new Uint32Array(width*height)};
    for(let row=0;row<height;row++)for(let column=0;column<width;column++){
      const px=column+x-left,py=row+y-top;
      if(px<0||py<0||px>=f.w||py>=f.h)continue;
      out.color[row*width+column]=f.color[py*f.w+px];
      out.light[row*width+column]=f.light[py*f.w+px];
    }
    return out;
  }
}
function load(value){
  drawings={};places=[];
  for(const e of ['',edition])for(const kind of Object.keys(kinds))drawings[kind+e]=cached(breathDrawing(kind,value,e||undefined));
  // The two ends are the versions above, the two in between only exist here.
  Object.assign(drawings,{'cause-none':drawings.whole,'cause-both':drawings['whole'+edition]});
  for(const cause of ['light','colour'])drawings['cause-'+cause]=cached(breathCause(cause,value));
}
function paint(canvas){
  const source=drawings[canvas.dataset.name](frame),back=backs[canvas.dataset.back],base=views[1];
  const image=new ImageData(source.w,source.h),c=canvas.getContext('2d');
  composite(source,image.data,fx.hex(back),light.checked?1:0);
  c.fillStyle=back;
  c.fillRect(0,0,view.width,view.height);
  c.putImageData(image,view.left-base.left,view.top-base.top);
}
const differ=(p,q)=>p.color.reduce((n,v,i)=>n+(v!==q.color[i]||p.light[i]!==q.light[i]),0);
function draw(){
  canvases.forEach(paint);
  time.value=frame;
  $('#clock').textContent=frame+' / '+(length-1)+'번 · '+(frame/30).toFixed(2)+'초';
  time.setAttribute('aria-valuetext',frame+'번 프레임');
  for(const button of $('#frames').children)button.setAttribute('aria-pressed',String(Number(button.value)===frame));
  // The counts wait while playing, so they never slow it down.
  const match=$('#match');
  if(request===null){
    const count=differ(drawings.whole(frame),drawings['whole'+edition](frame));
    match.textContent=frame+'번의 전체 효과에서 달라진 칸: '+count+'개';
    const found=places[frame]??=strands(seed.valueAsNumber,frame),lit=light.checked?1:0;
    for(const output of document.querySelectorAll('[data-cause]')){
      const f=drawings['cause-'+output.dataset.cause](frame),[bright,dark]=['bright','dark'].map(back=>clarity(f,f,back,lit,found));
      output.textContent='갈래와 틈의 차이 밝은 배경 '+Math.round(bright.apart)+' · 어두운 배경 '+Math.round(dark.apart)+' · 밝은 배경에서 묻힘 '+Math.round(bright.lost)+'%';
      Object.assign(output.dataset,{apart:bright.apart,dark:dark.apart,lost:bright.lost});
    }
    $('#causes').classList.remove('waiting');
    match.dataset.count=count;
  }else if(match.dataset.count){
    match.textContent='재생을 멈추면 달라진 칸을 셉니다.';
    delete match.dataset.count;
    for(const output of document.querySelectorAll('[data-cause]'))output.textContent='재생을 멈추면 이 그림을 잽니다.';
    $('#causes').classList.add('waiting');
  }
}
// The link to what is on screen, so a reload or a shared link opens it again:
// a still, or a round that starts from this frame at this speed.
function address(playing=false){
  const query=new URLSearchParams({seed:seed.value,frame});
  if(!light.checked)query.set('light',0);
  if(zoom.value!=='1')query.set('zoom',zoom.value);
  if(speed.value!=='1')query.set('speed',speed.value);
  if(playing)query.set('play',1);
  history.replaceState(null,'','?'+query);
}
function tick(now){
  since??=now;
  const interval=1000/(30*Number(speed.value)),steps=Math.floor((now-since)/interval);
  if(steps>0){
    since+=steps*interval;
    frame=(frame+steps)%length;
    draw();
  }
  request=requestAnimationFrame(tick);
}
function pause(){
  loading++;
  cancelAnimationFrame(request);
  request=null;
  play.textContent='▶ 재생';
}
function seek(n){
  pause();
  frame=n;
  draw();
}
play.onclick=async()=>{
  const busy=play.textContent!=='▶ 재생';
  pause();
  if(busy){draw();return address();}
  address(true);
  // Draw every frame once before the clock starts, without freezing the page.
  const run=loading;
  for(let n=0;n<length;n++){
    for(const read of Object.values(drawings))read(n);
    play.textContent='준비 '+Math.floor(n/length*100)+'%';
    await new Promise(done=>setTimeout(done));
    if(run!==loading)return;
  }
  since=null;
  request=requestAnimationFrame(tick);
  play.textContent='Ⅱ 일시 정지';
};
speed.onchange=()=>{since=null;address(request!==null);};
time.oninput=()=>seek(time.valueAsNumber);
// Once per drag: browsers limit how often a page may change its address.
time.onchange=()=>address();
light.onchange=()=>{draw();address(request!==null);};
function resize(){
  view=views[zoom.value];
  $('main').classList.toggle('close',zoom.value!=='1');
  $('main').style.setProperty('--size',view.width*Number(zoom.value)+'px');
  for(const canvas of canvases)Object.assign(canvas,{width:view.width,height:view.height});
}
zoom.onchange=()=>{resize();draw();address(request!==null);};
for(const button of document.querySelectorAll('[data-review]'))button.onclick=async()=>{
  const {saveReview}=await import('../review-file.js'),kind=button.dataset.review;
  saveReview(breathCue(kind,seed.valueAsNumber,edition),'냉기 숨결 선명한 갈래 검토 · '+labels[kind],edition+'-'+kind+'-seed'+seed.value+'.guided.json');
};
function choose(value){
  pause();
  seed.value=value;
  for(const button of $('#presets').children)button.setAttribute('aria-pressed',String(Number(button.value)===value));
  load(value);
  draw();
  address();
}
const valid=value=>Number.isInteger(value)&&value>=0&&value<=999999;
seed.onchange=()=>choose(valid(seed.valueAsNumber)?seed.valueAsNumber:seeds[0]);
const button=(value,label)=>Object.assign(document.createElement('button'),{value,textContent:label});
for(const value of seeds){
  const b=button(value,value);
  b.onclick=()=>choose(value);
  $('#presets').append(b);
}
for(const n of shown){
  const b=button(n,n+'번'+(n===length-1?' 끝':n?'':' 처음'));
  b.onclick=()=>{seek(n);address();};
  $('#frames').append(b);
}
time.max=length-1;
const query=new URLSearchParams(location.search),wanted=Number(query.get('frame'));
if(query.get('frame')&&Number.isInteger(wanted)&&wanted>=0&&wanted<length)frame=wanted;
light.checked=query.get('light')!=='0';
if(['2','4'].includes(query.get('zoom')))zoom.value=query.get('zoom');
if(['0.25','0.5'].includes(query.get('speed')))speed.value=query.get('speed');
resize();
choose(query.get('seed')&&valid(Number(query.get('seed')))?Number(query.get('seed')):seeds[0]);
if(query.get('play')==='1')play.click();
