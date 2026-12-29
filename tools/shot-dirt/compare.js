import {fx} from '../../src/core/runtime.js';
import {composite} from '../../upstream/src/core/fx.js';
import {gunShot} from '../../src/effects/material-parts/editions.js';
import {backs,buried,effects,footing,room,shotCue,shotDrawing,stands} from './drawings.js';

const $=selector=>document.querySelector(selector),main=$('main'),name=main.dataset.effect,effect=effects[name];
const {length,forms,seeds,shown,frame:edge}=effect;
const time=$('#time'),play=$('#play'),speed=$('#speed'),seed=$('#seed'),zoom=$('#zoom'),light=$('#light'),guides=$('#edge');
// The part of a drawing that is shown, counted from the floor under the muzzle
// or from the crater. The close view follows what is hard to read: the ball,
// and the foot of the dust.
const views={
  shot:{1:{width:208,height:172,left:48,top:154},2:{width:208,height:172,left:48,top:154},4:{width:168,height:64,left:4,top:58}},
  dirt:{1:{width:260,height:212,left:130,top:198},2:{width:260,height:212,left:130,top:198},4:{width:176,height:92,left:88,top:80}}
}[name];
const titles={original:'원본',margin:'여백만',candidate:effect.title};
const labels={cloud:'구름만 · 단독 재료',dust:'흙먼지만 · 단독 재료',whole:'전체 효과'};
const kinds=Object.keys(labels).filter(k=>effect.kinds[k]);
const lone=kinds[0];
let drawings,view,ball,frame=0,request=null,since=null,loading=0;

const line=(tag,textContent)=>Object.assign(document.createElement(tag),{textContent});
for(const box of document.querySelectorAll('[data-form]'))for(const kind of kinds){
  const form=box.dataset.form;
  box.append(line('p',labels[kind]));
  for(const back of Object.keys(backs)){
    const stage=document.createElement('div'),canvas=document.createElement('canvas');
    stage.className='stage'+(back==='bright'?' bright':'');
    Object.assign(canvas.dataset,{kind,form,back});
    canvas.setAttribute('aria-label',titles[form]+', '+labels[kind]+', '+(back==='dark'?'어두운 배경':'밝은 배경'));
    stage.append(canvas);
    box.append(stage);
  }
  box.append(Object.assign(line('output',''),{className:'numbers'}));
  box.lastChild.dataset.kind=kind;
}
const canvases=[...document.querySelectorAll('canvas')];

// Keep what can be seen of every drawn frame, so a second round never waits.
// `whole` is the frame as it is exported, for the counts of a still.
function cached({read,x,y}){
  const {width,height,left,top}=views[1],frames=[];
  return {x,y,whole:n=>{const f=read(n);return {w:f.w,h:f.h,color:f.color.slice(),light:f.light.slice()};},see:n=>frames[n]??=crop(read(n))};
  function crop(f){
    const out={w:width,h:height,color:new Uint32Array(width*height),light:new Uint32Array(width*height),
      inside:[left-x,top-y,left-x+f.w,top-y+f.h]};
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
  drawings={};
  for(const kind of kinds)for(const form of forms)drawings[kind+form]=cached(shotDrawing(name,kind,value,form));
  // Where the ball is, as long as it is in the air and out of the flash.
  if(name==='shot'){
    const at=gunShot({seed:value,height:12});
    ball=n=>{const {x,y,out}=at(n).ball;return n<3||out?null:[x,y];};
  }
}
function paint(canvas){
  const {kind,form,back}=canvas.dataset,source=drawings[kind+form].see(frame),base=views[1];
  const image=new ImageData(source.w,source.h),c=canvas.getContext('2d');
  composite(source,image.data,fx.hex(backs[back]),light.checked?1:0);
  c.fillStyle=backs[back];
  c.fillRect(0,0,view.width,view.height);
  c.putImageData(image,view.left-base.left,view.top-base.top);
  // Where the original output of this layer ends.
  if(edge&&guides?.checked){
    const top=view.top+(kind==='whole'?-102:edge.top);
    c.fillStyle=back==='dark'?'#5b7793':'#8197ad';
    for(let x=0;x<view.width;x+=4)c.fillRect(x,top-1,2,1);
  }
}
// What can only be read from a still. Each line is about the frame on screen.
function numbers(){
  for(const output of document.querySelectorAll('.numbers')){
    const form=output.parentElement.dataset.form,{kind}=output.dataset,d=drawings[kind+form],f=d.whole(frame);
    const said=[];
    if(name==='shot'){
      const taller=drawings[kind+'margin'],first=drawings[kind+'original'],p=first.whole(frame);
      const {outside,differ}=form==='original'?room(first,p,taller,taller.whole(frame)):room(first,p,d,f);
      said.push(form==='original'?'위에서 잘린 칸 '+outside+'개':form==='margin'?'되살아난 칸 '+outside+'개 · 원본 틀 안에서 다른 칸 '+differ+'개':'원본 틀 밖에 그린 칸 '+outside+'개');
      output.dataset.outside=outside;output.dataset.differ=differ;
      if(kind===lone)said.push('밝은 배경에서 묻힌 윤곽 '+Math.round(buried(f,'bright'))+'%');
      const at=kind==='whole'&&ball(frame);
      if(at){
        const [dark,bright]=['dark','bright'].map(back=>Math.round(stands(f,d.x+at[0],d.y+at[1],back)));
        said.push('탄과 배경의 차이 어두움 '+dark+' · 밝음 '+bright);
      }
    }else if(kind===lone){
      const {gap,columns}=footing(d,f);
      said.push('바닥과 가운데 먼지 사이 빈 줄 '+gap+'개 · 바닥에 닿은 열 '+columns+' / 48');
      Object.assign(output.dataset,{gap,columns});
    }
    output.textContent=said.join(' · ')||'파편, 섬광, 충격파와 구덩이는 모두 같습니다.';
  }
}
function draw(){
  canvases.forEach(paint);
  time.value=frame;
  $('#clock').textContent=frame+' / '+(length-1)+'번 · '+(frame/30).toFixed(2)+'초';
  time.setAttribute('aria-valuetext',frame+'번 프레임');
  for(const button of $('#frames').children)button.setAttribute('aria-pressed',String(Number(button.value)===frame));
  // The counts wait while playing, so they never slow it down.
  if(request===null){numbers();main.dataset.counted=frame;}
  else if('counted' in main.dataset){
    delete main.dataset.counted;
    for(const output of document.querySelectorAll('.numbers'))output.textContent='재생을 멈추면 이 그림을 잽니다.';
  }
}
// The link to what is on screen, so a reload or a shared link opens it again.
function address(playing=false){
  const query=new URLSearchParams({seed:seed.value,frame});
  if(!light.checked)query.set('light',0);
  if(guides&&!guides.checked)query.set('edge',0);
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
    for(const d of Object.values(drawings))d.see(n);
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
for(const box of [light,guides])if(box)box.onchange=()=>{draw();address(request!==null);};
function resize(){
  view=views[zoom.value];
  main.classList.toggle('close',zoom.value!=='1');
  main.style.setProperty('--size',view.width*Number(zoom.value)+'px');
  for(const canvas of canvases)Object.assign(canvas,{width:view.width,height:view.height});
}
zoom.onchange=()=>{resize();draw();address(request!==null);};
for(const button of document.querySelectorAll('[data-review]'))button.onclick=async()=>{
  const {saveReview}=await import('../review-file.js'),[kind,form]=button.dataset.review.split('/');
  saveReview(shotCue(name,kind,seed.valueAsNumber,form),main.dataset.title+' '+titles[form]+' 검토 · '+(labels[kind]??'탄만 · 단독 재료'),
    effect.edition+'-'+form+'-'+kind+'-seed'+seed.value+'.guided.json');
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
  const b=button(n,n+'번');
  b.onclick=()=>{seek(n);address();};
  $('#frames').append(b);
}
time.max=length-1;
const query=new URLSearchParams(location.search),wanted=Number(query.get('frame'));
frame=query.get('frame')&&Number.isInteger(wanted)&&wanted>=0&&wanted<length?wanted:Number(main.dataset.first);
light.checked=query.get('light')!=='0';
if(guides)guides.checked=query.get('edge')!=='0';
if(['2','4'].includes(query.get('zoom')))zoom.value=query.get('zoom');
if(['0.25','0.5'].includes(query.get('speed')))speed.value=query.get('speed');
resize();
choose(query.get('seed')&&valid(Number(query.get('seed')))?Number(query.get('seed')):seeds[0]);
if(query.get('play')==='1')play.click();
