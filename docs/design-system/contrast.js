import {contrastStudy} from '../../tools/material-research/contrast-study.js';
import {composite} from '../../upstream/src/core/fx.js';
import {parseSeed} from '../../src/core/seed.js';
import {catalog} from './catalog-model.js';
import {bindStudyAngle,studyAngle} from './view-angle.js';

const scenes={
  orb:{id:'lightning.orb',name:'번개 구체',title:'방전 사이에 남는 전류',after:'심과 가지의 잔광',
    seed:5,backdrop:'light',focus:[16,27],marks:[0,2,5,20,23,35],
    watch:['0번과 20번에 심 안의 전기선이 밝은 배경에서도 보이나요?',
      '2번 방전과 5번 재점등의 위치와 강도는 같습니다. 꺼진 사이에 같은 줄기의 가는 가지를 남깁니다.',
      '휴지기가 밝아져 강한 섬광과의 차이는 줄어듭니다. 어두운 배경과 35→0번도 보세요.']},
  spikes:{id:'ice.spikes',name:'얼음 가시',title:'파쇄 직전의 가시와 능선',after:'서늘한 모서리와 흰 예고',
    second:'안쪽 흰 면과 빛 복원',
    third:'고각에서 흰 면 확장',
    adopted:['41·42번에 흰 예고와 앞뒤 가시의 경계를 함께 보세요.',
      '오른쪽은 예고 외곽 한 칸을 남기고 45~75°에서 능선 그늘을 덜면서 겹친 가시의 구분선을 짙게 합니다.',
      '62° 밝은 배경과 90° 어두운 빛 끔을 비교하세요. 43번 분리부터 착지와 종료까지 같습니다.'],
    seam:['62° 밝은 배경에서 41·42번에 겹친 가시가 따로 보이나요?',
      '앞쪽 가시의 구분선이 짙어지는 범위만 60~90°에서 45~75°로 앞당겼습니다.',
      '어두운 배경에서 흰 예고가 약해지지 않는지 함께 보세요. 45° 이하와 90°, 43번 이후는 같습니다.'],
    high:['90°에서 40번과 41·42번을 이어 보세요. 가시 끝과 겹친 경계가 구분되나요?',
      '45°까지는 보완 2차와 같습니다. 위에서 볼수록 안쪽 능선 그늘을 덜고 외곽 한 칸을 밝힙니다.',
      '어두운 배경에서 빛을 끄고 예고를 본 뒤 밝은 배경에서 윤곽을 확인하세요. 43번부터는 모두 같습니다.'],
    check:['41·42번의 섬광이 40번보다 충분히 밝아지나요?',
      '보완 1차의 푸른 외곽을 남기고 안쪽 결정면을 희게 밝힙니다. 43번부터는 모두 같습니다.',
      '어두운 배경에서 0°와 90°를 번갈아 보세요. 빛을 껐을 때와 밝은 배경에서도 윤곽과 능선을 확인합니다.'],
    seed:5,backdrop:'light',focus:[36,49],marks:[22,40,41,42,43,61],
    watch:['41·42번에 여러 가시의 높이와 각진 면이 구별되나요?',
      '흰 예고에 원래 결정면의 명암을 옅게 되살립니다. 43번부터의 파편은 같습니다.',
      '빛을 끈 상태와 90°에서 비교하세요. 가는 끝에 남긴 파란색이 예고를 약하게 만드는지 봅니다.']},
  block:{id:'ice.block',name:'얼음 블록',title:'파쇄 직전의 블록과 모서리',after:'결정면을 남긴 흰 예고',
    seed:53,backdrop:'light',focus:[14,27],marks:[8,18,19,20,21,45],
    watch:['19·20번에 흰 섬광 속에서도 윗면과 옆면이 나뉘나요?',
      '깨지기 전의 면과 경사에 맞춰 얇은 푸른 변을 남깁니다. 21번의 분리와 이후 착지는 같습니다.',
      '어두운 배경에서 푸른 변이 진한 선처럼 보이거나 예고가 약해지는지 확인하세요.']},
  floor:{id:'fire.floor',name:'불바닥',title:'낮게 타는 불끝의 흐름',after:'휘어 오르는 불결',
    second:'밑동에서 불끝으로 흐르는 결',
    check:['45° 흑백에서 휘어진 불길을 따라 밝은 결이 위로 흐르나요?',
      '30°의 겹침을 줄이고 55~75°에서 바닥과 불끝이 함께 어두워지던 현상을 완화했습니다.',
      '유지 구간에서 시점을 바꿔 숯이 보이는지 확인하세요. 90°는 세 안이 같습니다.'],
    seed:17,backdrop:'dark',mode:'mono',focus:[90,179],marks:[21,90,102,120,179,193],
    watch:['45° 흑백에서 102번과 120번 전후에 불결이 밑동부터 위로 흐르나요?',
      '기존 불끝에서 한쪽을 따라 밝은 결이 올라갑니다. 같은 높이 안에서 작은 갈래가 뒤따릅니다.',
      '숯의 빈틈과 어두운 가장자리를 비교하세요. 위에서 볼수록 보완 강도를 줄여 90°는 같습니다.']}
};
const $=id=>document.getElementById(id);
const q=new URLSearchParams(location.search);
const key=Object.hasOwn(scenes,q.get('view'))?q.get('view'):'orb';
const scene=scenes[key],entry=catalog[scene.id];
const step=$('step');
const floor=key==='floor';
if(scene.third){
  step.options[0].textContent='이전 기준작과 보완 1차';
  step.options[2].textContent='이전 기준작과 보완 2차';
  step.add(new Option('보완 2차와 3차','third'));
  step.add(new Option('이전 기준작과 보완 3차','reference'));
  step.add(new Option('보완 3차와 현행 구분선','seam'));
  step.add(new Option('이전 기준작과 현행 기준작','adopted'));
}
if(floor){
  step.options[0].textContent='이전 기준작과 보완 1차';
  step.options[1].textContent='보완 1차와 현행 2차';
  step.options[2].textContent='이전 기준작과 현행 2차';
}
step.hidden=!scene.second;
if(!step.hidden&&Array.from(step.options).some(o=>o.value===q.get('step')))step.value=q.get('step');
let seed=parseSeed(q.get('seed'))??(step.value==='seam'?53:scene.seed),study=contrastStudy(key,seed);
const controls=['mode','backdrop','speed','zoom','range'];
for(const id of controls){
  $(id).value=q.get(id)??scene[id]??'';
  if($(id).selectedIndex<0)$(id).selectedIndex=0;
}
$('seed').value=seed;
$('repeat').checked=q.get('repeat')!=='0';
$('range').options[1].textContent=(key==='floor'?'유지 ':'핵심 ')+scene.focus.join('~');
for(const [id,s] of Object.entries(scenes)){
  const a=document.createElement('a');
  a.href='?view='+id+(s.third?'&step=seam&angle=62&range=focus':s.second?'&step=second':'');
  a.textContent=s.name;
  if(id===key)a.setAttribute('aria-current','page');
  $('chapters').append(a);
}
$('title').textContent=scene.title;
function describe(){
  const first='보완 1차 · '+scene.after,second='보완 2차 · '+scene.second;
  const base=scene.third?'이전 기준작 · 5차 · 시점 3차':floor?'이전 기준작 · 3차 밝기 보완':
    '이전 기준작 · '+entry.version.split(' · ')[0];
  const approved='기준작 · '+entry.version;
  const high=step.value==='third'||step.value==='reference',seam=step.value==='seam';
  const adopted=step.value==='adopted';
  $('status').textContent=scene.third&&!seam&&!adopted?'이전 비교 기록입니다. 현행 기준작은 보완 3차에 45~75° 구분선 조정을 적용했습니다.':
    floor&&step.value==='first'?'이전 비교 기록입니다. 현행 기준작은 불결 보완 2차입니다.':
    '오른쪽이 채택된 기준작입니다. 같은 시드와 시간으로 재생합니다.';
  $('before').textContent=seam?'보완 3차 · 구분선 60~90°':step.value==='third'?second:step.value==='second'?first:base;
  $('after').textContent=seam?'기준작 · 구분선 조정안 45~75°':!scene.second||adopted?approved:step.value==='first'?first:
    floor?approved:high?'보완 3차 · '+scene.third:second;
  const notes=adopted?scene.adopted:seam?scene.seam:step.value==='first'?scene.watch:high?scene.high:scene.check;
  $('reading').textContent=notes[0];
  $('watch').replaceChildren(...notes.map((note,i)=>{
    const li=document.createElement('li'),b=document.createElement('b');
    b.textContent=['먼저 1배 정속','바뀐 부분','함께 볼 점'][i];
    li.append(b,note);
    return li;
  }));
}
describe();
step.onchange=()=>{describe();seek(n,playing)};
const projected=key!=='orb';
$('angles').hidden=!projected;
const {slider,sync}=bindStudyAngle($('angles'),paint,save);
slider.value=studyAngle(q.get('angle'),step.value==='seam'?62:['third','reference'].includes(step.value)?90:45);
$('angles').querySelector('[role=group]').setAttribute('aria-label','양쪽 시점 선택');
sync();
const canvases=[$('left'),$('right')];
let n,playing,start,origin;
function save(){
  const params=new URLSearchParams({view:key,seed});
  if(step.value!=='first')params.set('step',step.value);
  for(const id of controls)params.set(id,$(id).value);
  if(projected)params.set('angle',slider.value);
  if(!$('repeat').checked)params.set('repeat','0');
  if(!playing)params.set('frame',n);
  history.replaceState(null,'','?'+params);
  const atlas=new URLSearchParams({id:scene.id,seed,mode:$('mode').value,backdrop:$('backdrop').value,
    speed:$('speed').value,zoom:Math.min(2,+$('zoom').value)});
  if(!playing)atlas.set('frame',n);
  $('atlas').href='./catalog.html?'+atlas;
  const link=new URL(entry.compare,location.href);
  link.searchParams.set('seed',seed);
  if(projected)link.searchParams.set(key==='block'?'blockAngle':'angle',slider.value);
  else link.searchParams.set('bg',$('backdrop').value);
  $('history').href=link.href;
}
function size(){
  for(const canvas of canvases){
    const wrap=canvas.parentElement;
    canvas.style.width=canvas.width*Number($('zoom').value)+'px';
    canvas.style.maxWidth=$('zoom').value==='1'?'100%':'none';
    wrap.scrollLeft=Math.max(0,(wrap.scrollWidth-wrap.clientWidth)/2);
  }
  $('scale').textContent=(canvases[0].clientWidth<canvases[0].width?'너비 맞춤':$('zoom').value+'배')+
    ' · '+study.length+'장 · 30fps';
}
for(const c of canvases)c.parentElement.onscroll=()=>{
  const other=canvases.find(v=>v!==c).parentElement;
  if(other.scrollLeft!==c.parentElement.scrollLeft)other.scrollLeft=c.parentElement.scrollLeft;
};
function paint(){
  const mono=$('mode').value==='mono',light=$('backdrop').value==='light';
  const bg=light?(mono?0xe6e6e6:0xdce5ec):(mono?0x161616:0x221710);
  $('left').closest('.pair').style.setProperty('--bg',light?(mono?'#e6e6e6':'#ece5dc'):(mono?'#161616':'#101722'));
  study.read(n,slider.valueAsNumber,step.value).forEach((f,i)=>{
    const c=canvases[i],ctx=c.getContext('2d');
    if(c.width!==f.w||c.height!==f.h){c.width=f.w;c.height=f.h}
    const image=ctx.createImageData(f.w,f.h),d=image.data;
    composite(f,d,bg,Number($('mode').value==='color'));
    if(mono)for(let j=0;j<d.length;j+=4)d[j]=d[j+1]=d[j+2]=Math.round(.2126*d[j]+.7152*d[j+1]+.0722*d[j+2]);
    ctx.putImageData(image,0,0);
  });
  $('frame').value=n;
  $('counter').textContent=n+' / '+$('frame').max+'장';
  for(const b of $('marks').children)b.setAttribute('aria-pressed',String(n===+b.dataset.frame&&!playing));
}
function seek(frame,active=false){
  const [lo,hi]=$('range').value==='focus'?scene.focus:[0,study.length-1];
  $('frame').min=lo;
  $('frame').max=hi;
  origin=n=frame>=lo&&frame<=hi?frame:lo;
  playing=active;
  $('play').textContent=active?'일시정지':n===hi?'다시 재생':'재생';
  $('message').textContent='';
  paint();
  save();
  start=performance.now();
}
function tick(now){
  if(playing){
    const lo=+$('frame').min,hi=+$('frame').max;
    const t=origin+Math.floor(Math.max(0,now-start)*.03*Number($('speed').value));
    const frame=lo+(t-lo)%(hi-lo+1);
    if(!$('repeat').checked&&t>=hi)seek(hi);
    else if(frame!==n){n=frame;paint()}
  }
  requestAnimationFrame(tick);
}
for(const i of scene.marks){
  const b=document.createElement('button');
  b.textContent=i+'번';
  b.dataset.frame=i;
  b.onclick=()=>{
    if(i<+$('frame').min||i>+$('frame').max)$('range').value='full';
    seek(i);
  };
  $('marks').append(b);
}
$('seeds').onsubmit=e=>{
  e.preventDefault();
  const value=parseSeed($('seed').value);
  if(value==null){$('seed').setCustomValidity('0부터 4294967295까지의 정수를 입력하세요.');$('seed').reportValidity();return}
  seed=value;
  study=contrastStudy(key,seed);
  seek(n,playing);
};
$('seed').oninput=()=>$('seed').setCustomValidity('');
$('frame').oninput=()=>seek(+$('frame').value);
$('prev').onclick=()=>seek(n===+$('frame').min?+$('frame').max:n-1);
$('next').onclick=()=>seek(n+1);
$('play').onclick=()=>seek(!playing&&n===+$('frame').max?+$('frame').min:n,!playing);
for(const id of [...controls,'repeat'])$(id).onchange=()=>{
  seek(id==='range'?0:n,id==='range'||playing);
  if(id==='zoom')size();
};
$('copy').onclick=async()=>{
  seek(n);
  try{await navigator.clipboard.writeText(location.href);$('message').textContent='복사했습니다.'}
  catch{$('message').textContent='주소창에서 링크를 복사하세요.'}
};
const at=parseSeed(q.get('frame'),study.length-1);
if(at!==null&&(at<scene.focus[0]||at>scene.focus[1]))$('range').value='full';
seek(at??0,at===null);
size();
addEventListener('resize',size);
requestAnimationFrame(tick);
