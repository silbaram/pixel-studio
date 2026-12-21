import {composite} from '../../upstream/src/core/fx.js';
import {inspectIce,inspectIceDetails,cues,details,width,height,y,fps,frames,studySeed} from './ice-analysis.js';
import {studyBackgrounds,compareRGB} from './analysis-display.js';

const $=id=>document.getElementById(id);
const read=inspectIce(),backgrounds=studyBackgrounds(width,height,y),empty=new Uint32Array(width*height);
const readDetails=inspectIceDetails();
const time=$('time'),range=$('range'),speed=$('speed'),diff=$('diff');
const ranges={all:[0,frames-1],trial:[7,51],rise:[0,14],stand:[15,36],break:[37,66],tail:[67,89]};
const marks=[[7,'성장'],[18,'정지'],[30,'반사'],[37,'흔들림'],[41,'백색 전환'],[43,'파쇄'],[51,'파편'],[67,'잔여 효과'],[87,'소멸']];
const fmt=n=>n.toLocaleString('ko-KR');
const panels=Array.from(document.querySelectorAll('#views figure'),figure=>{
  const canvas=figure.querySelector('canvas'),name=figure.querySelector('b'),label=figure.querySelector('span');
  canvas.width=width;
  canvas.height=height;
  const ctx=canvas.getContext('2d'),image=ctx.createImageData(width,height);
  return {figure,canvas,pixels:image.data,show(title,note,black=false){
    name.textContent=title;
    label.textContent=note;
    canvas.setAttribute('aria-label',title+' · '+note);
    figure.classList.toggle('black',black);
    if(canvas.width===width)ctx.putImageData(image,0,0);
    else ctx.putImageData(image,-118,-35);
  }};
});
const narrow=matchMedia('(max-width:919px)');
let mode='compare',cue='edge',detail='glitter',frame=30,animation=null,fromStart=true;
function phase(n){
  if(n<3)return '바닥에 서리가 생기기 시작합니다.';
  if(n<15)return '서리가 지나간 자리를 따라 가시가 솟습니다.';
  if(n<23)return '가시의 모양과 색이 고정되고 주변 입자와 빛은 움직입니다.';
  if(n<37)return '가시의 외곽이 고정된 채 반사 띠가 왼쪽에서 오른쪽으로 지나갑니다.';
  if(n<41)return '가시 무리가 좌우로 흔들리고 작은 조각이 떨어집니다.';
  if(n<43)return '가시의 어두운 외곽 안쪽이 두 프레임 동안 하얗게 바뀝니다.';
  if(n<67)return '가시가 부서집니다. 회전하는 파편에도 밝은 변과 어두운 면이 남습니다.';
  if(n<87)return '큰 파편이 사라진 뒤 바닥 서리와 작은 입자, 빛이 남습니다.';
  return '마지막 잔여 효과까지 사라졌습니다.';
}
function noChange(){
  if(cue==='flash')return '파쇄 전 41~42번에서만 달라집니다. 백색 전환 41번을 선택하세요.';
  if(cue==='glint')return '이동 반사는 23~36번에 보입니다. 반사 30번을 선택하세요.';
  if(cue==='back')return '뒤쪽 가시가 보이는 5~40번에서 비교하세요.';
  if(frame===41||frame===42)return '가시 안쪽이 흰색으로 덮였습니다. 40번과 43번도 확인하세요.';
  return '지금은 두 화면이 같습니다. 반사 30번이나 파쇄 43번을 선택하세요.';
}
function drawDetails(n,bg){
  const glitter=$('glitter').value;
  const {views,stats:s}=readDetails(n,detail,glitter);
  const [a,b,c]=panels.map((panel,i)=>{
    composite(views[i],panel.pixels,bg);
    return panel.pixels;
  });
  let titles,labels,values,notes;
  if(detail==='glitter'){
    titles=['원본','계산 보정','반짝이 제거'];
    labels=[s.native,s.positive,0].map(v=>s.candidates?v+'칸 · '+(100*v/s.candidates).toFixed(1)+'%':'해당 없음');
    values='반짝이 후보 '+s.candidates+'칸　·　불투명한 흰색 '+s.whites.join(' / ')+'칸';
    notes=s.candidates?'보정판은 음수도 0~996 범위로 바꾼 뒤 30 미만에만 반짝이를 넣습니다. 흰색에는 가시 끝과 이동 반사도 포함됩니다.':
      '표면 반짝이가 보이지 않는 구간입니다. 정지 18번 또는 반사 30번을 선택하세요.';
  }else if(detail==='facets'){
    const total=compareRGB(c,b).changed;
    const {changed}=compareRGB(a,b,c);
    const condition=$('glitter').selectedOptions[0].textContent;
    titles=['면 명암 유지','면 명암 끔','명암으로 달라진 위치'];
    labels=['반짝이 '+condition,'반짝이 '+condition,fmt(changed)+' px'];
    values='같은 반짝이 조건에서 면 명암 차이 '+fmt(changed)+'칸　·　원본과 두 번째 화면 차이 '+fmt(total)+'칸';
    notes=n>=3&&n<=40?'가산광과 주변 입자를 포함한 전체 장면입니다. 연두색은 RGB 최대 차이 8 이상, 파란색은 1~7입니다.':
      '반짝이 조건의 영향은 가시가 서 있는 정지 18번이나 반사 30번을 선택해 비교하세요.';
  }else if(detail==='silhouette'){
    titles=[n<43?'가시만':'큰 파편만','흑백 명암','단색 실루엣'];
    labels=titles.map(()=>fmt(s.ink)+' px');
    values='세 화면의 외곽과 불투명도가 같습니다.';
    notes=s.ink?'흑백에서는 밝기 차이가 남고, 단색에서는 안쪽 경계가 사라집니다.':'본체가 보이는 성장 7번, 정지 18번, 파쇄 43번을 선택하세요.';
  }else{
    titles=['원본 외곽선','중간색으로 교체','외곽선 제거'];
    labels=[n+'번','색 차이 '+fmt(compareRGB(a,b).changed)+'칸','색 차이 '+fmt(compareRGB(a,c).changed)+'칸'];
    values='원본과 불투명도가 달라진 칸　·　중간색 '+fmt(s.coverage[0])+'개　·　제거 '+fmt(s.coverage[1])+'개';
    notes='중간색은 선의 자리를 그대로 채웁니다. 선을 지우면 뒤에 있던 가시나 배경이 드러납니다.';
  }
  panels.forEach((p,i)=>p.show(titles[i],labels[i]));
  $('values').textContent=values;
  $('notes').textContent=notes;
}
function draw(n){
  frame=n;
  time.value=n;
  const bg=backgrounds[$('background').value];
  $('position').textContent=n+' / '+(frames-1)+' · '+(n/fps).toFixed(2)+'초';
  $('phase').textContent=phase(n);
  for(const b of $('marks').children)b.setAttribute('aria-pressed',Number(b.value)===n);
  if(mode==='detail')return drawDetails(n,bg);
  const {original,variant,body,stats:s}=read(n,mode==='compare'?cue:'control');
  const [left,right,third]=panels;
  composite(original,left.pixels,bg);
  left.show('원본 전체',n+'번');
  if(mode==='original')return;
  if(mode==='layers'){
    composite(body,right.pixels,bg);
    right.show(n<43?'가시만':'큰 파편만',fmt(s.ink)+' px');
    composite({...original,color:empty},third.pixels,0);
    third.show('가산광만',fmt(s.lit)+' px',true);
    $('values').textContent='가시와 큰 파편 '+fmt(s.ink)+'칸　·　그중 불투명한 흰색 '+fmt(s.white)+'칸　·　전체 가산광 '+fmt(s.lit)+'칸';
    $('notes').textContent='가시와 큰 파편에서 바닥 서리, 작은 입자, 별빛과 가산광을 뺐습니다. 오른쪽 빛은 검은 배경에 표시합니다.';
  }else{
    composite(variant,right.pixels,bg);
    right.show(cues[cue][0]+' 끔',n+'번');
    const {changed,large}=compareRGB(left.pixels,right.pixels,diff.checked?third.pixels:null);
    if(diff.checked)third.show('색이 바뀐 위치',fmt(changed)+' px');
    $('values').textContent='색이 바뀐 칸 '+fmt(changed)+'개　·　RGB 최대 차이 8 이상 '+fmt(large)+'개';
    $('notes').textContent=!changed?noChange():diff.checked?
      '연두색은 RGB 최대 차이 8 이상, 파란색은 1~7입니다. 배경에 합성한 뒤의 색을 비교합니다.':
      '배경에 합성한 뒤의 색을 비교합니다. ‘바뀐 위치’를 켜면 차이가 난 부분을 볼 수 있습니다.';
  }
}
function layout(){
  const views=$('views');
  views.classList.toggle('zoom',$('zoom').value==='2');
  const crop=$('zoom').value==='6';
  $('cropInfo').hidden=!crop;
  for(const {canvas} of panels){
    if(canvas.width!==(crop?44:width)){
      canvas.width=crop?44:width;
      canvas.height=crop?56:height;
    }
  }
  panels[1].figure.hidden=mode==='original';
  panels[2].figure.hidden=mode==='original'||(mode==='compare'&&!diff.checked);
  views.scrollLeft=(views.scrollWidth-views.clientWidth)/2;
}
function resize(){
  diff.checked=$('zoom').value==='1'&&!narrow.matches;
  layout();
  draw(frame);
}
function select(key){
  if(Object.hasOwn(cues,key)){cue=key;mode='compare'}
  else if(Object.hasOwn(details,key)){detail=key;mode='detail'}
  else mode=key;
  for(const [id,value] of [['modes',mode],['cues',cue],['textures',detail]]){
    for(const b of $(id).children)b.setAttribute('aria-pressed',b.value===value);
  }
  for(const id of ['cues','mapLabel'])$(id).hidden=mode!=='compare';
  $('detailBar').hidden=mode!=='detail';
  $('glitterLabel').hidden=mode!=='detail'||detail!=='facets';
  for(const id of ['marks','reading'])$(id).hidden=mode==='original';
  for(const id of ['watch','review'])$(id).hidden=mode!=='original';
  $('hint').textContent=mode==='original'?'아래 구간 버튼을 누르면 1배 정속으로 재생합니다. 먼저 ①을 본 뒤 ②에서 마지막까지 확인하세요.':
    mode==='layers'?'가시와 부서진 큰 파편에 직접 칠한 색을 주변 가산광과 나눠 봅니다.':
    mode==='detail'?details[detail][1]:cues[cue][1];
  layout();
}
function remember(){
  const key=mode==='compare'?cue:mode==='detail'?detail:mode;
  const condition=key==='facets'&&$('glitter').value!=='off'?'-'+$('glitter').value:'';
  history.replaceState(null,'','#'+key+'-'+frame+condition);
}
function pause(){
  if(animation!==null)cancelAnimationFrame(animation);
  animation=null;
  $('play').textContent='▶ 재생';
}
function seek(n){
  pause();
  fromStart=false;
  draw(n);
  remember();
}
function play(){
  pause();
  const [min,max]=ranges[range.value];
  const start=fromStart||frame===max?min:frame;
  const t0=performance.now(),rate=fps*Number(speed.value);
  fromStart=false;
  $('play').textContent='Ⅱ 정지';
  function tick(now){
    let n=start+Math.floor(Math.max(0,now-t0)*rate/1000);
    if(n>max&&!$('repeat').checked)return seek(max);
    if(n>max)n=min+(n-min)%(max-min+1);
    if(n!==frame)draw(n);
    animation=requestAnimationFrame(tick);
  }
  tick(t0);
}
function setRange(key){
  range.value=key;
  [time.min,time.max]=ranges[key];
  for(const b of $('watch').children)b.setAttribute('aria-pressed',b.value===key);
}
function button(id,value,label,click){
  const b=document.createElement('button');
  b.textContent=label;
  b.value=value;
  b.onclick=click;
  $(id).append(b);
}
for(const [key,[name]] of Object.entries(cues))button('cues',key,name,()=>choose(key));
for(const [key,[name]] of Object.entries(details))button('textures',key,name,()=>choose(key));
$('glitter').onchange=()=>{draw(frame);remember()};
for(const [n,title] of marks)button('marks',n,title+' '+n,()=>{
  if(n<Number(time.min)||n>Number(time.max))setRange('all');
  seek(n);
});
function choose(key){
  select(key);
  draw(frame);
  remember();
}
for(const b of $('modes').children)b.onclick=()=>choose(b.value);
for(const b of $('watch').children)b.onclick=()=>{
  $('zoom').value='1';
  speed.value='1';
  resize();
  setRange(b.value);
  seek(Number(time.min));
  play();
};
$('review').querySelector('form').onsubmit=e=>{
  e.preventDefault();
  const record={study:'A-3',source:'ice/ice-spikes',seed:studySeed,fps,
    backgroundAtSave:$('background').value,answers:Object.fromEntries(new FormData(e.currentTarget))};
  const a=document.createElement('a');
  a.download='ice-spikes-review.json';
  a.href=URL.createObjectURL(new Blob([JSON.stringify(record,null,2)],{type:'application/json'}));
  a.click();
  setTimeout(()=>URL.revokeObjectURL(a.href),1000);
};
range.onchange=()=>{setRange(range.value);seek(Number(time.min))};
time.oninput=()=>seek(Number(time.value));
$('prev').onclick=()=>seek(frame===Number(time.min)?Number(time.max):frame-1);
$('next').onclick=()=>seek(frame===Number(time.max)?Number(time.min):frame+1);
$('play').onclick=()=>animation===null?play():seek(frame);
speed.onchange=()=>{if(animation!==null)play()};
// Use separate readers so viewing the fixed crops never seeks the timeline.
let samples;
async function showEdges(){
  if(!$('edges').open)return;
  if(!samples){
    const {inspectSmoke}=await import('./smoke-analysis.js');
    const smoke=inspectSmoke();
    const can=structuredClone(smoke(23).all);
    samples=[[can,80,133],[smoke(67).cloud,82,68],[inspectIce()(30).body,116,34]];
  }
  const bg=studyBackgrounds(40,36,25)[$('background').value];
  document.querySelectorAll('#samples canvas').forEach((canvas,i)=>{
    const [src,left,top]=samples[i];
    canvas.width=40;
    canvas.height=36;
    const ctx=canvas.getContext('2d'),image=ctx.createImageData(40,36);
    const color=new Uint32Array(40*36);
    for(let row=0;row<36;row++){
      const start=(top+row)*src.w+left;
      color.set(src.color.subarray(start,start+40),row*40);
    }
    composite({w:40,h:36,color,light:empty},image.data,bg);
    ctx.putImageData(image,0,0);
  });
}
$('edges').ontoggle=showEdges;
let measuring=false;
$('motion').ontoggle=async()=>{
  const rows=$('motionRows');
  if(!$('motion').open||measuring||rows.children.length)return;
  measuring=true;
  try{
    const {studyMotion}=await import('./shape-motion.js');
    for(const {label,first,last,occupied,alpha,rgb,strong} of studyMotion()){
      const row=rows.insertRow();
      row.insertCell().textContent=label+' '+first+'~'+last;
      for(const value of [occupied,alpha,rgb,strong])row.insertCell().textContent=value.toFixed(2)+'%';
      await new Promise(requestAnimationFrame);
    }
    if(location.hash==='#motion'&&$('motion').open)$('motion').scrollIntoView({block:'nearest'});
  }finally{measuring=false}
};
$('background').onchange=()=>{draw(frame);showEdges()};
$('zoom').onchange=resize;
diff.onchange=()=>{layout();draw(frame)};
narrow.onchange=resize;
document.addEventListener('visibilitychange',()=>{if(document.hidden&&animation!==null)seek(frame)});
function open(){
  pause();
  const match=/^#([a-z]+)-(\d{1,2})(?:-(native|positive|off))?$/.exec(location.hash);
  const valid=match&&Number(match[2])<frames&&(!match[3]||match[1]==='facets')&&
    (['layers','original'].includes(match[1])||Object.hasOwn(cues,match[1])||Object.hasOwn(details,match[1]));
  $('glitter').value=match?.[3]??'off';
  select(valid?match[1]:'edge');
  setRange(mode==='original'&&Number(match[2])===7?'trial':'all');
  fromStart=!valid;
  draw(valid?Number(match[2]):30);
  if(location.hash==='#edges'||location.hash==='#motion'){
    const section=$(location.hash.slice(1));
    section.open=true;
    section.scrollIntoView({block:'nearest'});
  }
}
const settings=new URLSearchParams(location.search);
if(['1','2','6'].includes(settings.get('zoom')))$('zoom').value=settings.get('zoom');
if(Object.hasOwn(backgrounds,settings.get('background')))$('background').value=settings.get('background');
diff.checked=$('zoom').value==='1'&&!narrow.matches;
window.addEventListener('hashchange',open);
open();
