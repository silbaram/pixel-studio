import {composite} from '../../upstream/src/core/fx.js';
import {parseSeed} from '../../src/core/seed.js';
import {fireZones,floorReference,hold,stop,last} from '../../tools/material-research/fire-zones.js';
import {bindStudyAngle,studyAngle} from './view-angle.js';

const wallReference='wall3';
const chosen=shape=>shape===floorReference||shape===wallReference;
const pages={
  standards:{
    tab:'기준작 함께 보기',title:'불바닥과 화염 장벽 · 면과 선',
    shapes:[floorReference,wallReference],labels:['불바닥 3차 · 불결 보완 2차','화염 장벽 · 3차'],
    question:'불바닥은 낮은 불결을 안쪽까지 잇고, 장벽은 좁은 밑동에서 높은 불끝을 교대로 세웁니다.',
    note:'측면에서는 높이를, 위에서 내려다볼 때는 폭과 명암을 비교하세요. 두 기준작 모두 90~179번이 유지 구간이고 180번부터 불이 꺼집니다.'
  },
  floorGuide:{
    tab:'불바닥 기준작',title:'불바닥 3차 · 불결 보완 2차',
    shapes:[floorReference],labels:['밝기 보완판 위로 흐르는 불결 · 점화부터 소멸까지'],
    question:'짧은 노란 결이 밑동에서 휘어진 불끝까지 오르고, 낮은 불길 사이로 숯이 비칩니다.',
    note:'45° 흑백으로 90~179번을 재생하세요. 30°에서는 겹침을 덜고 55~75°에서는 불결과 지면의 밝기를 함께 살렸습니다. 90°는 3차 밝기 보완판과 같습니다.'
  },
  guide:{
    tab:'장벽 기준작',title:'화염 장벽 · 3차',
    shapes:[wallReference],labels:['화염 장벽 3차 · 점화부터 소멸까지'],
    question:'밑동은 한 줄로 이어지고 불끝은 옆으로 흐릅니다. 불 공급을 끄면 위부터 낮아지고 잔열은 바닥에 남습니다.',
    note:'30°에서는 양끝의 높이 변화, 밝은 배경의 90°에서는 얇은 그늘과 불빛의 두께, 186~192번에서는 식어 가는 불결을 보세요.'
  },
  floorPlus:{
    tab:'이전 밝기 보완',title:'불바닥 안쪽의 밝기 분포',
    shapes:['floor3','floorPlus'],labels:['3차 · 기존 불결','이전 기준작 · 3차 밝기 보완'],
    question:'오른쪽은 높이와 가장자리를 유지하며 어두운 곳에 불결을 잇고 모여 있던 빛을 나눕니다.',
    note:'90°에서 시드 79의 왼쪽 위와 96~108번 중앙 오른쪽을 보세요. 시드 5와 비교한 뒤 45°에서 53을 확인하세요.'
  },
  floor3:{
    tab:'불바닥 2·3차',title:'낮게 흐르는 불빛',
    shapes:['floor2','floor3'],labels:['2차 · 숯과 낮은 불길','3차 · 불결을 따라 번지는 노란 빛'],
    question:'가운데가 불이 붙은 바닥으로 보이나요? 밝은 부분 사이로 숯이 보이나요?',
    note:'45°와 90°에서 안쪽 불길을 비교하세요. 밑동과 앞쪽 불끝은 같고, 낮은 불길의 명암만 바뀝니다.'
  },
  wall3:{
    tab:'장벽 2·3차',title:'양끝의 물결과 꺼지는 불빛',
    shapes:['wall2','wall3'],labels:['2차 · 불끝부터 낮아짐','3차 · 양끝 높이와 남은 열 조절'],
    question:'장벽이 양끝에서 갑자기 솟거나 떨어지나요? 꺼질 때도 불길 안의 밝기가 달라 보이나요?',
    note:'시드 17의 112~113번과 144~147번은 왼쪽, 53은 오른쪽을 보세요. 186~192번은 불길만 켜고 보세요. 밝은 배경의 90°에서는 선의 두께와 가장자리를 비교하세요.'
  },
  zones3:{
    tab:'3차 면과 선',title:'같은 불빛으로 구분한 면과 선',
    shapes:['floor3','wall3'],labels:['3차 불바닥 · 숯 사이의 낮은 불빛','3차 장벽 · 높낮이가 이어지는 선'],
    question:'시점을 높여도 불바닥과 막아선 장벽을 구분할 수 있나요?',
    note:'밝은 배경의 탑뷰에서 먼저 확인하고 측면으로 돌아오세요. 180번에 공급을 끄면 불길이 낮아지고 먼저 떨어진 입자만 떠오릅니다.'
  },
  floor2:{
    tab:'불바닥 1·2차',title:'불꽃 사이로 보이는 지면',
    shapes:['floor','floor2'],labels:['1차 · 높게 겹치는 불꽃','2차 · 낮은 불길과 불씨 바닥'],
    question:'안쪽에 불씨 바닥이 드러나면서도 가운데까지 계속 타고 있나요?',
    note:'30°와 45°에서는 앞쪽의 경계와 중앙의 낮은 불꽃을 살펴보세요. 90°에서는 불꽃과 불티의 높이도 시점에 맞춰 줄어듭니다.'
  },
  wall2:{
    tab:'장벽 1·2차',title:'장벽 양끝과 불이 꺼지는 순서',
    shapes:['wall','wall2'],labels:['1차 · 밑동부터 소화','2차 · 불끝부터 낮아짐'],
    question:'양끝의 높이가 안정되고, 꺼질 때 불길이 바닥의 잔열까지 이어지나요?',
    note:'시드 53은 오른쪽, 17은 왼쪽 끝을 보세요. 소화 전후 190~195번에 불길만 표시하면 불티와 연기를 제외하고 비교할 수 있습니다.'
  },
  zones2:{
    tab:'2차 면과 선',title:'시점에 따라 달라지는 높이와 깊이',
    shapes:['floor2','wall2'],labels:['2차 불바닥 · 안까지 타는 면','2차 장벽 · 이어지는 선'],
    question:'시점을 바꿔도 넓게 타는 바닥과 길을 막는 장벽을 구분할 수 있나요?',
    note:'0°에서는 불길의 높이, 90°에서는 밑동의 깊이를 비교하세요. 위에서 내려다볼 때도 솟는 불길의 두께를 조금 남겼습니다.'
  },
  zones:{
    tab:'1차 면과 선',title:'넓게 번지는 불과 길을 막는 불',
    shapes:['floor','wall'],labels:['불바닥 · 낮게 타는 면','화염 장벽 · 높게 타는 선'],
    question:'불바닥은 안쪽까지 타고, 장벽은 불끝이 갈라져도 밑동이 이어져 보이나요?',
    note:'가로 폭과 시드, 점화와 소화 시간은 같습니다. 접지만 켜고 시점을 바꾸면 밑동의 깊이가 어떻게 다른지 볼 수 있습니다.'
  },
  shape:{
    tab:'1차 밑동 깊이',title:'같은 불꽃을 좁은 띠에 모으기',
    shapes:['floor','strip'],labels:['원형 지면 · 앞뒤 128px','좁은 띠 · 앞뒤 12px'],
    question:'불길의 높이와 움직임이 같아도 타는 범위가 다르게 보이나요?',
    note:'발생점의 앞뒤 거리와 바닥 깊이만 바꿨습니다. 측면 0°에서는 두 그림이 같습니다. 30°와 60°에서 겹치는 부분을 보세요.'
  },
  wall:{
    tab:'1차 장벽 높이',title:'같은 선에 높은 불길 세우기',
    shapes:['strip','wall'],labels:['낮은 불길 · 각자 타오름','높은 장벽 · 옆으로 이어지는 물결'],
    question:'높은 불끝 사이에서도 불길이 하나의 장벽으로 이어져 보이나요?',
    note:'같은 좁은 바닥에서 불길의 높이와 결, 불티가 떨어져 나오는 높이를 바꿨습니다. 접지만 켜면 양쪽 바닥이 같습니다.'
  },
  ring:{
    tab:'원본 불 고리',title:'한 번 퍼지는 고리와 계속 타는 바닥',
    shapes:['ring','floor'],labels:['라이브러리 원본 · Fire ring','불바닥 1차 · 안쪽 유지'],
    question:'불이 가장자리에 닿은 뒤 가운데 어떤 흔적이 남나요?',
    note:'원본은 중심에서 바깥으로 한 번 퍼지는 3.9초 효과입니다. 두 그림은 용도와 수명이 다릅니다. 원본의 크기와 시점은 고정이며 각도 조절은 오른쪽에만 적용됩니다.'
  }
};
const $=id=>document.getElementById(id);
const query=new URLSearchParams(location.search);
const key=Object.hasOwn(pages,query.get('view'))?query.get('view'):'standards';
const page=pages[key],original=key==='ring';
const third=page.shapes.some(shape=>chosen(shape)||shape.endsWith('3'));
const isRevision=topic=>topic.shapes.some(shape=>chosen(shape)||/[23]$/.test(shape));
const revised=isRevision(page);
const controls=['mode','speed','backdrop','layer','segment'];
let seed=parseSeed(query.get('seed'))??53,study=fireZones(seed);
let n,start,time,playing,lo,hi;
const {slider,sync}=bindStudyAngle($('angles'),draw,save);
slider.value=studyAngle(query.get('angle'),original?12:30);
$('angles').querySelector('[role=group]').setAttribute('aria-label',original?'불바닥 시점':page.shapes.length===1?'기준작 시점':'두 장면의 공통 시점');
sync();
if(revised){
  $('status').textContent=third?'불 재질 연구 · 3차 시안':'불 재질 연구 · 2차 시안';
  $('tiltNote').textContent='2차부터 불길의 높이와 분리된 입자의 상승 거리도 시점에 맞춰 줄입니다.';
}
if(page.shapes.every(chosen))$('status').textContent='A 화풍 · 제작 기준';
else if(key==='floorPlus')$('status').textContent='불바닥 · 이전 기준작 비교 기록';
else if(page.shapes.includes(wallReference))$('status').textContent='화염 장벽 3차 확정';
$('title').textContent=page.title;
$('question').textContent=page.question;
$('reading').textContent=page.note;
page.labels.forEach((label,i)=>{
  const caption=$(i?'rightLabel':'leftLabel');
  caption.textContent=label;
  if(chosen(page.shapes[i])){
    const badge=document.createElement('strong');
    badge.className='chosen';
    badge.textContent='기준작';
    caption.prepend(badge);
  }
});
if(page.shapes.length===1){
  $('right').closest('figure').remove();
  $('left').closest('.pair').classList.add('single');
}
$('seed').value=seed;
$('loop').checked=query.get('loop')!=='0';
$('segment').hidden=$('layer').hidden=original;
if((key==='shape'||key==='wall')&&!query.has('frame'))$('segment').value='loop';
for(const id of controls){
  const el=$(id);
  if(!el.hidden&&Array.from(el.options).some(o=>o.value===query.get(id)))el.value=query.get(id);
}
for(const [name,info] of Object.entries(pages)){
  const a=document.createElement('a');
  a.textContent=info.tab;
  a.dataset.view=name;
  if(info.shapes.every(chosen))a.className='standard';
  if(key===name)a.setAttribute('aria-current','page');
  $('views').append(a);
}

function save(){
  const params=new URLSearchParams({view:key,seed,angle:slider.value});
  for(const id of controls)if(!$(id).hidden&&($(id).selectedIndex||id==='segment'))params.set(id,$(id).value);
  if(!$('loop').checked)params.set('loop',0);
  if(document.body.classList.contains('large'))params.set('zoom',2);
  if(!playing)params.set('frame',n);
  history.replaceState(null,'','?'+params);
  for(const a of $('views').children){
    const other=new URLSearchParams(params);
    other.set('view',a.dataset.view);
    if(original||a.dataset.view==='ring'){
      for(const id of ['segment','layer','angle','frame'])other.delete(id);
    }else if(playing&&!(revised&&isRevision(pages[a.dataset.view])))other.delete('segment');
    a.href='?'+other;
  }
  $('fireGuide').href='./fire-guide.html?view='+(key.startsWith('wall')||key==='guide'?'wall':'floor')+'&seed='+seed;
  const folds=new URLSearchParams({view:'floor',step:'second',seed,angle:slider.value,
    mode:$('mode').value,backdrop:$('backdrop').value,speed:$('speed').value});
  if(!playing)folds.set('frame',n);
  if($('segment').value==='loop')folds.set('range','focus');
  $('folds').href='./contrast.html?'+folds;
  $('hearth').href='./fire-hearth.html?view=still&seed='+seed;
  $('endLink').href='./fire-end.html?view=guide&seed='+seed;
  $('fire').href='./materials.html?seed='+seed+'#fire';
}

function range(){
  const segment=$('segment').value;
  lo=segment==='loop'?hold:segment==='end'?stop-12:0;
  hi=segment==='loop'?stop-1:last;
  $('frame').min=lo;
  $('frame').max=hi;
  $('marks').replaceChildren();
  const middle=(key==='floorPlus'||page.shapes.includes(floorReference))?[[96,'밝기'],[101,'중앙'],[108,'불결'],[120,'불끝'],[150,'흐름']]:
    page.shapes.includes(wallReference)?[[112,'양끝'],[113,'교체'],[120,'불끝'],[145,'물결']]:[[120,'불끝'],[150,'흐름']];
  const cooling=third?[[186,'냉각'],[190,'불끝'],[192,'밑동']]:revised?[[190,'불끝'],[193,'밑동'],[195,'바닥']]:[[stop+9,'냉각']];
  for(const [at,title] of [[0,'시작'],[8,'점화'],[20,'확산'],[32,'정착'],[hold,'유지 시작'],...middle,[stop-1,'반복 직전'],[stop,'공급 중단'],...cooling,[stop+22,'잔열'],[stop+30,'연기'],[last,'끝']]){
    if(at<lo||at>hi)continue;
    const b=document.createElement('button');
    b.textContent=at+' · '+title;
    b.dataset.frame=at;
    b.onclick=()=>seek(at);
    $('marks').append(b);
  }
}
function draw(){
  const mono=$('mode').value==='mono',bright=$('backdrop').value==='light';
  const bg=bright?(mono?0xe6e6e6:0xdce5ec):(mono?0x161616:0x221710);
  page.shapes.forEach((shape,i)=>{
    const f=study.read(n,slider.valueAsNumber,shape,$('layer').value);
    const canvas=$(i?'right':'left'),ctx=canvas.getContext('2d');
    const img=ctx.createImageData(f.w,f.h),rgba=img.data;
    composite(f,rgba,bg,Number($('mode').value==='color'));
    if(mono)for(let j=0;j<rgba.length;j+=4){
      const v=Math.round(.2126*rgba[j]+.7152*rgba[j+1]+.0722*rgba[j+2]);
      rgba[j]=rgba[j+1]=rgba[j+2]=v;
    }
    canvas.parentElement.style.background=bright?(mono?'#e6e6e6':'#ece5dc'):(mono?'#161616':'#101722');
    ctx.putImageData(img,0,0);
  });
  $('stage').textContent=n<8?'점화':n<32?'확산':n<stop?'유지':n===stop?'공급 중단':n<stop+24?'냉각':n===last?'종료':'잔열과 연기';
  $('frame').value=n;
  $('counter').textContent=n+' / '+hi+'장';
  $('play').textContent=playing?'일시정지':n===hi?'다시 재생':'재생';
  for(const b of $('marks').children)b.setAttribute('aria-pressed',String(!playing&&Number(b.dataset.frame)===n));
}
function seek(value,play=false){
  n=start=Math.max(lo,Math.min(hi,value));
  time=performance.now();
  playing=play;
  draw();
  save();
}
function tick(now){
  if(playing){
    const at=start+Math.floor(Math.max(0,now-time)*.03*Number($('speed').value));
    if(at>=hi&&!$('loop').checked)seek(hi);
    else{
      const next=lo+(at-lo)%(hi-lo+1);
      if(n!==next){n=next;draw()}
    }
  }
  requestAnimationFrame(tick);
}
function zoom(large){
  document.body.classList.toggle('large',large);
  $('zoom').setAttribute('aria-pressed',String(large));
  $('zoom').textContent=large?'1배 복귀':'2배 확대';
}
for(const id of [...controls,'loop'])$(id).onchange=()=>seek(n,playing);
$('segment').onchange=()=>{range();seek(lo,true)};
$('zoom').onclick=()=>{zoom(!document.body.classList.contains('large'));save()};
$('prev').onclick=()=>seek(n>lo?n-1:$('loop').checked?hi:lo);
$('next').onclick=()=>seek(n<hi?n+1:$('loop').checked?lo:hi);
$('play').onclick=()=>seek(!playing&&n===hi?lo:n,!playing);
$('restart').onclick=()=>seek(lo,true);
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
  study=fireZones(seed);
  seek(n,playing);
};
zoom(query.get('zoom')==='2');
range();
const mark=parseSeed(query.get('frame'));
seek(mark??lo,mark===null);
requestAnimationFrame(tick);
