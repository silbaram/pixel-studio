import {composite} from '../../upstream/src/core/fx.js';
import {parseSeed} from '../../src/core/seed.js';
import {hearthStudy,loop,stop,travel} from '../../tools/material-research/fire-hearth.js';
import {bindStudyAngle,studyAngle} from './view-angle.js';

const contrast={
  title:'배경의 불과 전투의 불',ground:true,
  question:'같은 불로 보이면서 전투 중에는 구체가 먼저 눈에 들어오나요?',
  note:'시점은 왼쪽 모닥불에만 적용합니다. 오른쪽은 구체를 따라가며 직선 비행 36장을 다섯 번 재생합니다.',
  marks:[[0,'발사'],[12,'잔상 형성'],[24,'비행'],[35,'마지막 장']]
};
const campMarks=[[0,'시작'],[46,'불길'],[53,'밑동'],[58,'숯'],[89,'반복 직전']];
const endMarks=[[0,'시작'],[90,'반복'],[120,'공급 중단'],[130,'밑동'],[138,'숯'],[141,'연기'],[175,'종료']];
const pages={
  guide:{
    tab:'횃불 기준작',title:'움직이는 횃불 2차',labels:['횃불 2차 · 기준작'],
    question:'9px 밑동은 움직임을 따라가고 불끝은 뒤로 휘었다가 다시 섭니다.',
    note:'120번에 불을 끄면 불끝이 먼저 낮아지고 밑동에 마지막 열이 남습니다. 분리된 불티와 연기는 각자의 속도로 움직이며 사라집니다.',
    once:true,single:true
  },
  campGuide:{
    tab:'모닥불 유지',title:'모닥불 2차 · 탑뷰 보완판',labels:['모닥불 기준작 · 90장 반복'],
    question:'27px 밑동은 지면에 고정되고, 위에서 볼수록 불길이 낮아집니다.',
    note:'60°까지는 2차와 같습니다. 90°에서 53번을 흑백으로 보면 불길이 숯의 둥근 면을 따라 퍼집니다.',
    ground:true,single:true,marks:campMarks
  },
  campGuideEnd:{
    tab:'모닥불 소화',title:'모닥불 2차 · 탑뷰 보완판',labels:['모닥불 기준작 · 소화와 잔열'],
    question:'120번에 공급이 끊기면 불끝부터 낮아지고 숯이 마지막까지 열을 머금습니다.',
    note:'밝은 배경에서 138번의 숯과 옅게 퍼지는 연기를 살펴보세요. 141번부터는 분리된 입자만 남습니다.',
    ground:true,single:true,once:true,marks:endMarks
  },
  campPlus:{
    tab:'탑뷰 보완 전후',title:'숯을 따라 퍼지는 불길',labels:['2차 · 기존','2차 탑뷰 보완판 · 기준작'],
    question:'90°에서 밝은 선이 숯을 가르지 않고, 중심에서 앞쪽으로 열기가 이어지나요?',
    note:'60°까지 두 그림은 같습니다. 90°에서 46~58번을 흑백으로 보고, 밝은 배경에서 연기가 퍼지는 위치를 확인하세요.',
    ground:true,latest:true,marks:campMarks
  },
  campPlusEnd:{
    tab:'소화 보완 전후',title:'불이 꺼진 뒤의 숯과 연기',labels:['2차 · 기존','2차 탑뷰 보완판 · 기준작'],
    question:'138번에서 숯의 잔열이 보이고, 연기가 위쪽으로 옅게 흩어지나요?',
    note:'120번에 공급이 끊깁니다. 불길만 보기로 숯이 식는 순서를 확인하고 불티와 연기만 보기로 남은 입자를 비교하세요.',
    ground:true,once:true,latest:true,marks:endMarks
  },
  contrast:{
    ...contrast,tab:'파이어볼 대비',labels:['모닥불 · 2차 탑뷰 보완판 · 기준작','파이어볼 · 구체 2차와 잔상 2차'],latest:true
  },
  torch2:{
    tab:'횃불 이동·소화',title:'공급을 끊은 횃불',labels:['1차 · 밑동부터 식음','2차 · 불끝부터 낮아짐 · 기준작'],
    question:'130번 전후에 작은 불티만 떨어져 남고, 마지막 불길은 밑동에 붙어 있나요?',
    note:'120번까지 두 횃불의 움직임은 같습니다. 불길만 보기로 밑동을 확인하고, 불티와 연기만 보기로 분리된 입자를 비교하세요.',
    once:true,revised:true,marks:[[0,'정지'],[30,'출발'],[57,'이동'],[84,'정지 직후'],[99,'회복'],[120,'공급 중단'],[126,'불끝'],[130,'밑동'],[136,'잔열'],[142,'불티'],[146,'연기'],[175,'종료']]
  },
  camp2:{
    tab:'모닥불 시점·접지',title:'지면에 붙은 모닥불',labels:['1차 · 접지와 반사광만 투영','2차 · 불길과 입자도 투영'],
    question:'낮은 시점에서 앞쪽 숯이 보이나요? 위에서 내려다보면 밑동이 차지하는 범위가 느껴지나요?',
    note:'같은 27px 밑동과 90장 주기입니다. 0°에서 앞쪽 가장자리를, 60°와 90°에서 불길의 높이와 숯 사이의 밝기를 비교하세요.',
    ground:true,revised:true
  },
  campEnd:{
    tab:'모닥불 소화',title:'불길에서 숯으로 남는 열',labels:['1차 불길 · 소화 실험','2차 · 불끝부터 낮아짐'],
    question:'위쪽 불길이 먼저 사그라지고 지면에 남은 열이 자연스럽게 식나요?',
    note:'기존 모닥불은 계속 타는 장면입니다. 왼쪽에는 1차 횃불 소화 방식을 적용했습니다. 두 쪽 모두 120번에 공급을 끊고 숯을 21장에 걸쳐 식힙니다.',
    ground:true,once:true,revised:true,marks:[[0,'시작'],[89,'반복 직전'],[90,'반복'],[120,'공급 중단'],[126,'불끝'],[130,'밑동'],[136,'숯'],[142,'불티'],[146,'연기'],[175,'종료']]
  },
  width:{
    tab:'① 밑동 폭',title:'같은 불꽃에서 폭만 바꾸기',labels:['넓은 밑동 · 27px','좁은 밑동 · 9px'],
    question:'바닥에 퍼지는 불과 한 점에서 피는 불이 폭만으로 구분되나요?',
    note:'높이, 색 단계, 불끝의 움직임과 빛은 같습니다. 접지, 소품, 불티와 연기는 뺐습니다.'
  },
  still:{
    tab:'② 정지',title:'지면과 발생점',labels:['모닥불 · 지면 고정','정지 횃불 · 한 점에 고정'],
    question:'모닥불의 바닥이 고정되고 두 불꽃이 위로 피어오르나요?',
    note:'각도는 왼쪽의 바닥과 반사광 깊이만 바꿉니다. 두 불의 높이와 화면에서 위로 피는 방향은 유지합니다.',ground:true
  },
  move:{
    tab:'③ 이동과 소화',title:'같은 횃불의 출발과 정지',labels:['정지 횃불 · 계속 켜짐','이동 횃불 · 120번에서 소화'],
    question:'멈춘 뒤 위로 돌아오나요? 떨어진 불티와 연기가 횃불에 끌려오지 않는지 확인하세요.',
    note:'왼쪽은 계속 타는 기준입니다. 오른쪽은 새 불을 끈 뒤 남은 열까지 식으면 멈춥니다. 구간 버튼을 누르면 해당 장에서 정지합니다.',
    once:true,marks:[[0,'정지'],[30,'출발'],[57,'이동'],[84,'정지 직후'],[99,'회복'],[120,'소화'],[130,'잔열'],[146,'연기'],[175,'종료']]
  },
  contrast1:{
    ...contrast,tab:'④ 이전 파이어볼 대비',labels:['모닥불 · 1차','파이어볼 · 구체 2차와 잔상 2차']
  },
  camp:{
    tab:'원본 모닥불',title:'모닥불 원본과 비교',labels:['원본 · 장작과 불꽃','연구 1차 · 불꽃과 접지'],
    question:'장작이 없어도 지면에 붙어 타는 불로 보이나요?',
    note:'왼쪽은 원본의 소품, 크기, 색과 3초 주기를 유지했습니다. 접지 각도는 오른쪽만 바뀝니다.',ground:true
  },
  torch:{
    tab:'원본 횃불',title:'횃불 원본과 비교',labels:['원본 · 벽걸이 횃불','연구 1차 · 불꽃만'],
    question:'손잡이 없이도 좁은 지점에서 타오르는 느낌이 남나요?',
    note:'원본 2초와 연구 시안 3초의 속도를 그대로 두고 6초마다 함께 반복합니다.'
  }
};
const $=id=>document.getElementById(id);
const query=new URLSearchParams(location.search);
const view=Object.hasOwn(pages,query.get('view'))?query.get('view'):'guide';
const page=pages[view],once=page.once;
const single=!!page.single,torchRef=view==='guide'||view==='torch2';
const topStudy=id=>id==='campPlus'||id==='campPlusEnd';
const hasLayers=id=>pages[id].single||pages[id].once||pages[id].revised||topStudy(id);
let seed=parseSeed(query.get('seed'))??53,study=hearthStudy(seed,view);
const last=study.length-1;
let n=Math.min(last,parseSeed(query.get('frame'))??0);
let playing=!query.has('frame'),start=n,time=performance.now();
const {slider,sync}=bindStudyAngle($('angles'),draw,save);
slider.value=studyAngle(query.get('angle'),topStudy(view)?90:30);
$('angleLabel').textContent=single||page.revised||page.latest?'모닥불 시점':'모닥불 접지';
$('angles').hidden=!page.ground;
$('angles').querySelector('[role=group]').setAttribute('aria-label','모닥불 접지 시점');
sync();
$('layer').hidden=!hasLayers(view);
if(single||torchRef||page.latest){
  const onLeft=single||view==='contrast';
  if(torchRef)$('status').textContent=single?'횃불 2차 · 기준작':'1·2차 비교 · 오른쪽 기준작';
  else $('status').textContent=single?'모닥불 기준작':(onLeft?'왼쪽':'오른쪽')+' 모닥불 기준작';
  $('status').classList.add('selected');
  $(onLeft?'leftLabel':'rightLabel').classList.add('selected');
}else if(page.revised)$('status').textContent='1·2차 비교 · 이전 시안';
$('seed').value=seed;
$('title').textContent=page.title;
$('question').textContent=page.question;
$('reading').textContent=page.note;
$('leftLabel').textContent=page.labels[0];
$('rightLabel').textContent=page.labels[1]??'';
$('right').closest('figure').hidden=single;
$('left').closest('.pair').classList.toggle('single',single);
if(single)$('left').setAttribute('aria-label',page.labels[0]);
$('frame').max=last;
for(const [key,info] of Object.entries(pages)){
  const a=document.createElement('a');
  a.textContent=info.tab;
  a.dataset.view=key;
  if(key===view)a.setAttribute('aria-current','page');
  $(info.single?'guideViews':info.latest?'latestViews':info.revised?'secondViews':'firstViews').append(a);
}
const marks=view==='guide'?pages.torch2.marks:page.marks;
for(const [mark,text] of marks??[[0,'첫 장'],[24,'불끝'],[57,'상승'],[last,'반복 직전']]){
  const b=document.createElement('button');
  b.dataset.frame=mark;
  b.textContent=mark+' · '+text;
  b.onclick=()=>seek(mark);
  $('marks').append(b);
}

function save(){
  const params=new URLSearchParams({view,seed});
  for(const id of ['mode','backdrop','speed','layer'])if($(id).selectedIndex>0)params.set(id,$(id).value);
  if(page.ground||slider.value!=='30')params.set('angle',slider.value);
  if(!playing)params.set('frame',n);
  history.replaceState(null,'','?'+params);
  for(const a of $('views').querySelectorAll('a')){
    const target=a.dataset.view,link=new URLSearchParams(params);
    link.set('view',target);
    const dest=pages[target];
    if(!hasLayers(target))link.delete('layer');
    const sameTimeline=hasLayers(view)&&hasLayers(target)||view.startsWith('contrast')&&target.startsWith('contrast');
    if(!sameTimeline)link.delete('frame');
    else if(!playing&&!dest.once&&hasLayers(target))link.set('frame',n%loop);
    a.href='?'+link;
  }
  const guide=new URLSearchParams({view:torchRef||view==='move'||view==='torch'?'torch':'camp',seed});
  if(single&&page.ground||topStudy(view)){
    if(once)guide.set('phase','end');
    for(const key of ['angle','mode','backdrop','frame','speed'])if(params.has(key))guide.set(key,params.get(key));
  }
  $('fireGuide').href='./fire-guide.html?'+guide;
  $('orb').href='./materials.html?seed='+seed+'#fire';
  $('endLink').href='./fire-end.html?view=guide&seed='+seed;
  $('trail').href='./materials.html?axis=trail2&route=normal&orb=flow&seed='+seed+'#fire';
  $('burst').href='./study.html?axis=cooling&seed='+seed+'#fire';
}

function draw(){
  const mono=$('mode').value==='mono',bright=$('backdrop').value==='light';
  const bg=bright?(mono?0xe6e6e6:0xdce5ec):(mono?0x161616:0x221710);
  const pair=study.read(n,slider.valueAsNumber,$('layer').value);
  for(const [i,f] of pair.entries()){
    const canvas=$(i?'right':'left'),ctx=canvas.getContext('2d');
    const img=ctx.createImageData(f.w,f.h),rgba=img.data;
    composite(f,rgba,bg,Number($('mode').value==='color'));
    if(mono)for(let j=0;j<rgba.length;j+=4){
      const v=Math.round(.2126*rgba[j]+.7152*rgba[j+1]+.0722*rgba[j+2]);
      rgba[j]=rgba[j+1]=rgba[j+2]=v;
    }
    canvas.parentElement.style.background=bright?(mono?'#e6e6e6':'#ece5dc'):(mono?'#161616':'#101722');
    ctx.putImageData(img,0,0);
  }
  const active=page.ground?'유지':n<travel[0]?'정지':n<travel[1]?'가속과 감속':'재정지';
  $('stage').textContent=once?(n<stop?active:n<stop+22?'소화와 잔열':n===last?'종료':'불티와 연기')
    :study.length+'장 반복 · 30fps';
  for(const b of $('marks').children)b.setAttribute('aria-pressed',String(!playing&&Number(b.dataset.frame)===n));
  $('frame').value=n;
  $('counter').textContent=n+' / '+last+'장';
  $('play').textContent=playing?'일시정지':once&&n===last?'다시 재생':'재생';
}
function seek(value,play=false){
  n=start=value;
  time=performance.now();
  playing=play;
  draw();
  save();
}
function tick(now){
  if(playing){
    const next=start+Math.floor(Math.max(0,now-time)*.03*Number($('speed').value));
    if(once&&next>=last)seek(last);
    else if(n!==next%study.length){n=next%study.length;draw()}
  }
  requestAnimationFrame(tick);
}
for(const id of ['mode','backdrop','speed','layer']){
  if(!$(id).hidden&&Array.from($(id).options).some(o=>o.value===query.get(id)))$(id).value=query.get(id);
  $(id).onchange=()=>seek(n,playing);
}
$('zoom').onclick=()=>{
  const large=document.body.classList.toggle('large');
  $('zoom').setAttribute('aria-pressed',String(large));
  $('zoom').textContent=large?'1배 복귀':'2배 확대';
};
$('prev').onclick=()=>seek(n?n-1:once?0:last);
$('next').onclick=()=>seek(n===last?(once?last:0):n+1);
$('play').onclick=()=>seek(!playing&&once&&n===last?0:n,!playing);
$('restart').onclick=()=>seek(0,true);
$('frame').oninput=()=>seek($('frame').valueAsNumber);
$('seed').oninput=()=>$('seed').setCustomValidity('');
$('seeds').onsubmit=e=>{
  e.preventDefault();
  const value=parseSeed($('seed').value);
  if(value===null){
    $('seed').setCustomValidity('0부터 4294967295까지의 정수를 입력하세요.');
    $('seed').reportValidity();
    return;
  }
  seed=value;
  study=hearthStudy(seed,view);
  seek(n,playing);
};
seek(n,playing);
requestAnimationFrame(tick);
