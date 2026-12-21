import {composite} from '../../upstream/src/core/fx.js';
import {parseSeed} from '../../src/core/seed.js';
import {fireEndStudy,endings,wakeLife} from '../../tools/material-research/fire-end.js';
import {secondEndingStudy,cancelLife,heatLife} from '../../tools/material-research/fire-end-second.js';
import {fps,source} from '../../tools/material-research/combinations/forms.js';
import {thirdEndingStudy} from '../../tools/material-research/fire-end-third.js';
import {volleyStudy} from '../../tools/material-research/fire-volley.js';
import {dummy} from '../../tools/style-scenes/battle.js';
import {overview,references,selectedPanels,volleyComparison} from './fire-end-guide.js';

const $=id=>document.getElementById(id);
const query=new URLSearchParams(location.search);
const choices=['route','orb','reason','display','layer','mode','backdrop','speed','rate','pass'];
for(const [id,ref] of Object.entries(references)){
  const b=document.createElement('button');
  b.dataset.view=id;
  b.textContent=ref.title;
  $('standards').append(b);
}
const navigation=document.querySelectorAll('button[data-view]');
const topics={
  ...references,guide:overview,rapid:volleyComparison,
  seams:{
    third:true,reason:'hit',labels:['개선 24장 · 수정 전','연사용 개선 24장 · 수정 후'],layer:'all',
    question:'명중 후 +8~12장에서 불꽃 안쪽의 가는 가로 틈을 비교하세요.',
    note:'왼쪽은 칸마다 따로 떠오르고, 오른쪽은 같은 세로줄이 함께 떠오릅니다. 표적 중앙과 다음 탄이 오는 쪽은 두 그림 모두 의도적으로 비웁니다. 잔상만 보거나 끄고 각 층을 확인할 수 있습니다.'
  },
  cancel3:{
    reason:'cancel',third:true,labels:['1차 · 즉시 제거','2차 · 구체만 수축','3차 · 함께 수축'],layer:'all',
    question:'잔상이 안으로 접히면 구체의 수축이 정속에서도 더 잘 보이나요?',
    note:'1·2차는 잔상이 다섯 장 남습니다. 3차는 2차 구체를 그대로 두고 잔상만 경로를 따라 세 장 안에 거둡니다. 잔상을 끄면 가운데와 오른쪽이 같습니다.'
  },
  end3:{
    third:true,labels:['2차 만료 · 전진','3차 취소 · 수축'],layer:'all',
    question:'앞으로 흩어지는 만료와 즉시 접히는 취소가 구분되나요?',
    note:'같은 위치에서 끝냅니다. 왼쪽은 잔열이 감속하고 오른쪽은 구체와 잔상이 함께 사라집니다.'
  },
  quick3:{
    volley:true,reason:'hit',labels:['단발용 · 60장','기존 후보 · 24장','개선 24장 · 수정 전'],layer:'all',
    question:'표적이 다시 보이는 순간과 다음 탄이 닿기 직전, 남은 불길이 얼마나 가리나요?',
    note:'3차 당시의 기록입니다. 오른쪽에는 가로 틈을 고치기 전의 시안을 보존했습니다. 최종 기준은 단발·연사에서 확인하세요.'
  },
  end:{
    labels:['명중','만료','취소'], layer:'all',
    question:'충돌 없이 꺼지는 만료와 즉시 끊기는 취소가 구분되나요?',
    note:'세 구체는 같은 시드와 경로로 날아갑니다. 명중하면 공중 폭발이 생기고, 만료하면 중심의 열이 먼저 흩어집니다. 취소하면 구체가 즉시 사라집니다.'
  },
  wake:{
    labels:['즉시 제거','전체를 함께 흐리기','불끝부터 식히기'],layer:'wake',
    question:'지나온 길은 고정되고 불끝부터 자연스럽게 식나요?',
    note:'오른쪽은 오래된 불끝과 가장자리부터 식힙니다. 1차 비교에 포함된 취소는 당시 기록입니다. 현재 취소 기준은 구체와 함께 세 장 수축입니다.'
  },
  hit:{
    labels:['5-4 원본 · 34장','A-5 공중 폭발 · 60장'],layer:'all',
    question:'구체가 닿는 순간의 힘과 불씨가 연기로 이어지는 과정은 어느 쪽이 자연스러운가요?',
    note:'비행과 종료 뒤 잔상은 양쪽에 똑같이 남겼습니다. 폭발만 바뀝니다. 원래 길이를 유지하므로 왼쪽이 먼저 끝납니다.'
  },
  hit2:{
    reason:'hit',labels:['1차 · 작은 불꽃에서 시작','2차 · 흰 중심을 이어서 팽창'],layer:'all',
    question:'구체가 닿을 때 한 번에 터지나요? 접촉 순간 작아지거나 두 번 번쩍이는지 확인하세요.',
    note:'2차는 직전 구체의 흰 중심을 두 장 이어 줍니다. 접촉과 함께 불길을 펼치고, 일곱 장 뒤부터는 두 시안이 같은 A-5 불씨와 연기로 이어집니다.'
  },
  expire2:{
    reason:'expire',labels:['1차 · 제자리에서 식음','2차 · 감속하며 흩어짐'],layer:'all',
    question:'구체가 사거리 끝에 멈춰 붙는 느낌이 줄었나요?',
    note:'2차는 마지막 세 번의 이동에서 얻은 방향과 속도를 잔열에만 전달합니다. 잔상은 양쪽에서 같은 자리에 남습니다. 잔상 끄기로 열의 움직임만 볼 수 있습니다.'
  },
  cancel2:{
    reason:'cancel',labels:['1차 · 즉시 제거','2차 후보 · 세 장 수축'],layer:'all',
    question:'어느 쪽이 취소로 바로 읽히나요? 만료나 화면 끊김처럼 보이지 않는지 한쪽씩도 확인하세요.',
    note:'2차 후보는 구체가 사라진 자리에 세 장 동안 안쪽으로 모이는 열을 남깁니다. 두 쪽 모두 폭발 없이 같은 잔상을 다섯 장 이내에 끕니다.'
  },
  end2:{
    second:true,labels:['명중 · 팽창','만료 · 감속','취소 · 수축 후보'],layer:'all',
    question:'제자리에서 터지는 명중, 앞으로 풀리는 만료, 안으로 접히는 취소가 구분되나요?',
    note:'종료 시점과 위치는 세 장면이 같습니다. 다른 2차 탭에서 각 장면을 1차와 나란히 비교할 수 있습니다.'
  },
  quick:{
    reason:'hit',labels:['2차 기본안 · 60장','연사용 후보 · 24장'],layer:'all',
    question:'첫 타격은 같아도 불씨와 연기가 남는 길이에 따라 다음 공격이 얼마나 잘 보일까요?',
    note:'연사용 후보는 첫 불길을 유지하고 연기를 뺀 뒤 불씨가 식는 구간을 줄였습니다. 단발 비교이며 실제 연속 발사는 재현하지 않습니다.'
  }
};
let view=Object.hasOwn(topics,query.get('view'))?query.get('view'):'guide';
let seed=parseSeed(query.get('seed'))??53,zoom=false;
$('seed').value=seed;
$('layer').value=topics[view].layer??'all';
$('rate').value=String(topics[view].rate??0);
for(const id of choices)if(Array.from($(id).options).some(o=>o.value===query.get(id)))$(id).value=query.get(id);
$('loop').checked=query.get('loop')!=='0';
$('short').checked=query.get('short')==='1';
let study,panels,n,lo,hi,start,time,playing;
const tile=document.createElement('canvas'),ctx=tile.getContext('2d');
const flightWidth=384;
function save(){
  const params=new URLSearchParams({view,seed});
  for(const id of choices)if(!$(id).hidden&&($(id).selectedIndex||id==='layer'))params.set(id,$(id).value);
  if(!playing)params.set('frame',n);
  if($('short').checked)params.set('short',1);
  if(!$('loop').checked)params.set('loop',0);
  history.replaceState(null,'','?'+params);
  if(view==='cool'){
    const guide=new URLSearchParams({view,seed});
    if($('layer').value==='wake')guide.set('layer','wake');
    for(const id of ['mode','speed','backdrop'])if(params.has(id))guide.set(id,params.get(id));
    if(!playing&&study.path==='normal'&&study.orb==='flow'&&n<=study.stop+16)guide.set('frame',n);
    $('fireGuide').href='./fire-guide.html?'+guide;
  }
  const compare=topics[view].compare;
  $('compareLink').hidden=!compare;
  if(compare){
    params.set('view',compare);
    if(view==='cool')params.set('reason','expire');
    $('compareLink').href='?'+params;
  }
}
function range(){
  const short=$('short').checked;
  const reason=topics[view].reason;
  const tail=view==='end3'||view==='drift'||view==='pull'||$('layer').value==='wake'||(view==='wake'&&$('reason').value!=='hit')||
    (reason&&reason!=='hit');
  lo=short?Math.max(0,study.stop-6):0;
  hi=short||tail?study.stop+16:view==='seams'?study.stop+24:
    view==='repeat'?study.stop+study.starts.at(-1)+24:study.length-1;
  $('limit').hidden=!short||tail;
  $('frame').min=lo;
  $('frame').max=hi;
  $('marks').replaceChildren();
  const marks=topics[view].volley?volleyMarks():view==='seams'?
    [[0,'명중'],...[7,8,9,10,11,12,14,18].map(age=>[age,'+'+age+'장']),[24,'끝']]:
    [[-1,'직전'],[0,'종료 순간'],[1,'+1장'],[2,'+2장'],[3,'+3장'],[5,'+5장'],[11,'+11장'],[15,'+15장'],[24,view==='quick'?'연사용 종료':'불씨'],[34,'+34장'],[48,'연기'],[60,'끝']];
  for(const [at,text] of marks){
    const mark=study.stop+at;
    if(mark>hi)continue;
    const b=document.createElement('button');
    b.dataset.frame=mark;
    b.textContent=mark+' · '+text;
    b.onclick=()=>seek(mark);
    $('marks').append(b);
  }
}
function volleyMarks(){
  const last=study.starts.at(-1);
  const marks=[[0,last?'첫 명중':'명중']];
  if(last){
    study.starts.slice(1).forEach((at,i)=>marks.push([at-1,(i+2)+'탄 직전']));
    marks.push([last,'마지막 명중']);
  }
  for(const age of [6,9,10,12,14,18])marks.push([last+age,'+'+age+'장']);
  if(view!=='single')marks.push([last+24,'연사용 종료']);
  if(view!=='repeat')marks.push([study.length-1-study.stop,'끝']);
  return marks;
}
function build(){
  const topic=topics[view];
  $('rate').options[0].disabled=view==='repeat';
  if(view==='single')$('rate').value='0';
  if(view==='repeat'&&$('rate').value==='0')$('rate').value='3';
  const create=topic.volley?volleyStudy:topic.third||topic.reasons?thirdEndingStudy:topic.reason||topic.second?secondEndingStudy:fireEndStudy;
  study=create(seed,$('route').value,$('orb').value,Number($('rate').value));
  $('rate').hidden=!topic.volley||view==='single';
  $('pass').hidden=!topic.volley;
  $('layer').hidden=$('focus').hidden=!!topic.volley;
  if(topic.volley){$('short').checked=false;$('layer').value='all'}
  $('panels').classList.toggle('volley',!!topic.volley);
  $('question').textContent=topic.question;
  $('note').textContent=topic.note+(topic.volley?' 가림은 먼저 맞은 탄의 잔해가 불투명도 50% 이상으로 표적과 다음 구체에 겹친 비율입니다. 빛은 제외합니다. 확대하면 표적을 중심으로 보여 줍니다.':'');
  $('reason').hidden=view!=='wake';
  $('display').hidden=!topic.reason;
  if(topic.reason){
    const labels=topic.volley?['단발용','기존 24장',view==='rapid'?'개선 기준작':'수정 전']:
      view==='seams'?['수정 전','수정 후']:view==='quick'?['기본안','연사용 후보']:['1차','2차','3차'];
    const middle=$('display').querySelector('[value=middle]');
    middle.hidden=topic.labels.length!==3;
    if(middle.hidden&&$('display').value==='middle')$('display').value='pair';
    $('display').options[1].textContent=labels[0]+'만 보기';
    middle.textContent=labels[1]+'만 보기';
    $('display').options[3].textContent=labels[topic.labels.length-1]+'만 보기';
  }
  $('layer').querySelector('[value=wake]').disabled=view==='hit'||(!!topic.reason&&!topic.third);
  $('layer').querySelector('[value=effect]').disabled=view==='wake';
  if($('layer').selectedOptions[0].disabled)$('layer').value=topic.layer??'all';
  for(const b of navigation)b.setAttribute('aria-pressed',String(b.dataset.view===view));
  $('panels').replaceChildren();
  const solo=topic.reason&&$('display').value!=='pair';
  $('panels').classList.toggle('one',!!solo||topic.labels.length===1);
  $('panels').classList.toggle('two',!solo&&topic.labels.length===2);
  panels=[];
  const selected=selectedPanels(view,$('reason').value,$('layer').value);
  topic.labels.forEach((label,i)=>{
    const id=topic.labels.length===3?['left','middle','right'][i]:['left','right'][i];
    if(solo&&id!==$('display').value)return;
    const figure=document.createElement('figure'),cap=document.createElement('figcaption');
    const title=document.createElement('span'),state=document.createElement('small');
    title.textContent=label;
    if(selected.includes(i)){
      const badge=document.createElement('strong');
      badge.className='chosen';
      badge.textContent='기준작';
      title.prepend(badge);
    }
    cap.append(title,state);
    const canvas=document.createElement('canvas');
    canvas.id=id;
    canvas.setAttribute('aria-label',title.textContent);
    figure.append(cap,canvas);
    $('panels').append(figure);
    const reason=topic.reasons?topic.reasons[i]:view==='end3'?['expire','cancel'][i]:
      topic.reason??(view==='end'||topic.second?endings[i]:view==='hit'?'hit':$('reason').value);
    const style=view==='wake'?['cut','fade','cool'][i]:'cool';
    const third=topic.reasons?reason==='cancel':topic.third&&id==='right';
    const second=!!topic.reasons||topic.second||view==='end3'||third||view==='quick'||(topic.reason&&i===1);
    const kind=topic.kinds?.[i]??['long','old','new'][i];
    panels.push({canvas,state,reason,style,second,third,kind,quick:view==='quick'&&i===1,legacy:view==='hit'&&!i});
  });
  const route=['turn','bend'].includes(study.path)?'bend':'normal';
  let example='contact';
  if(Object.hasOwn(references,view))example=view;
  else if(view==='wake')example='cool';
  else if(topic.volley)example=$('rate').value==='0'?'single':'repeat';
  else if(view==='seams'||view==='quick')example='repeat';
  else if(topic.reason==='cancel')example='pull';
  else if(topic.reason==='expire')example='drift';
  $('fireGuide').href='./fire-guide.html?view='+example+'&seed='+seed;
  $('orbLink').href='./materials.html?seed='+seed+'#fire';
  $('trailLink').href='./materials.html?axis=trail2&route='+route+'&orb='+study.orb+'&seed='+seed+'#fire';
  $('hearthLink').href='./fire-hearth.html?view=move&seed='+seed;
  $('zonesLink').href='./fire-zones.html?view=standards&seed='+seed;
  $('zonesLink').hidden=false;
  $('burstLink').href='./study.html?axis=cooling&seed='+seed+'#fire';
  range();
}
function paint(canvas,f,position){
  const target=canvas.getContext('2d');
  const w=canvas.clientWidth,h=canvas.clientHeight;
  if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
  if(tile.width!==f.w||tile.height!==f.h){tile.width=f.w;tile.height=f.h}
  const img=ctx.createImageData(f.w,f.h),rgba=img.data;
  const mono=$('mode').value==='mono',bright=$('backdrop').value==='light';
  const background=bright?(mono?'#e6e6e6':'#ece5dc'):(mono?'#161616':'#101722');
  let bg=bright?(mono?0xe6e6e6:0xdce5ec):(mono?0x161616:0x221710);
  if(study.target){
    ctx.fillStyle=background;
    ctx.fillRect(0,0,f.w,f.h);
    dummy(ctx,study.target.x,study.target.y);
    bg=new Uint32Array(ctx.getImageData(0,0,f.w,f.h).data.buffer);
  }
  composite(f,rgba,bg,Number($('mode').value==='color'));
  if(mono)for(let j=0;j<rgba.length;j+=4){
    const value=Math.round(.2126*rgba[j]+.7152*rgba[j+1]+.0722*rgba[j+2]);
    rgba[j]=rgba[j+1]=rgba[j+2]=value;
  }
  ctx.putImageData(img,0,0);
  target.fillStyle=background;
  target.fillRect(0,0,w,h);
  target.imageSmoothingEnabled=false;
  if(study.target){
    const scale=zoom?2:Math.min(1,w/flightWidth);
    const x=zoom?w/2-2*study.target.x:Math.max(0,(w-f.w)/2);
    target.drawImage(tile,Math.round(x),Math.round((h-f.h*scale)/2),Math.round(f.w*scale),Math.round(f.h*scale));
    return;
  }
  // Fit the common path, never the changing bounding box of the burst.
  // Zoom follows the projectile and holds the termination point in place.
  const end=study.states.hit[study.stop],span=end.x-source.x;
  const delta=Math.min(span,Math.max(0,w-170));
  const x=zoom?w/2:Math.min(w-132,(w+delta)/2)-(end.x-position.x)*delta/span;
  const y=zoom?h/2:h/2+position.y-end.y;
  const scale=zoom?2:1;
  target.drawImage(tile,Math.round(x-scale*f.w/2),Math.round(y-scale*f.h/2),f.w*scale,f.h*scale);
}
function caption(panel,age,f){
  if(age<0)return '비행 중';
  if(!f.color.some(Boolean)&&!f.light.some(Boolean))return '소멸 완료';
  if($('layer').value==='wake')return '잔상 '+(age+1)+' / '+(panel.third&&panel.reason==='cancel'?cancelLife:wakeLife[panel.reason]);
  if(view==='seams'||panel.quick)return age<7?'충돌과 불길':age<19?'불끝 냉각':'불티';
  if(panel.reason==='hit')return panel.legacy?'폭발 '+(age+1)+' / 34':age<18?'충돌과 불길':age<34?'불씨와 연기':'남은 연기';
  if(panel.reason==='expire'&&age<heatLife)return panel.second?'감속하는 잔열':'잔열';
  if(panel.reason==='cancel'&&panel.second&&age<cancelLife)return '수축 '+(age+1)+' / '+cancelLife;
  return '남은 잔상';
}
function drawVolley(){
  const {fired,hits}=study.frames[n];
  const width=panels[0].canvas.clientWidth;
  $('phase').textContent='발사 '+fired+' / '+study.starts.length+' · 명중 '+hits+
    (hits?' · 최근 명중 후 '+(n-study.stop-study.starts[hits-1])+'장':'')+
    (!zoom&&width<flightWidth?' · 너비 맞춤 '+Math.round(100*width/flightWidth)+'%':'');
  for(const panel of panels){
    const {frame,stats:s}=study.sample(n,panel.kind,$('pass').value);
    const percent=(count,total)=>count&&100*count<total?'<1%':Math.round(100*count/total)+'%';
    const next=s.headArea?percent(s.overlap,s.headArea):'–';
    panel.state.textContent='가림 · 표적 '+percent(s.covered,s.disk)+' · 다음 탄 '+next;
    paint(panel.canvas,frame);
  }
}
function drawEnding(){
  const age=n-study.stop,position=study.states.hit[n];
  $('phase').textContent=(age<0?'종료 '+(-age)+'장 전':age?'종료 후 '+age+'장':'종료 순간')+
    ' · ('+position.x+', '+position.y+')';
  for(const panel of panels){
    const layer=$('layer').value;
    const f=view==='seams'?(panel.third?study.readRapid(n,layer):study.readThird(n,'hit',layer)):
      panel.third?study.readThird(n,panel.reason,layer):
      panel.second?study.readSecond(n,panel.reason,layer,panel.quick):
      study.read(n,panel.reason,layer,panel.style,panel.legacy);
    panel.state.textContent=caption(panel,age,f);
    paint(panel.canvas,f,position);
  }
}
function draw(){
  if(topics[view].volley)drawVolley();
  else drawEnding();
  $('frame').value=n;
  $('counter').textContent=n+'번 / '+hi+'번';
  $('play').textContent=playing?'일시정지':n===hi?'다시 재생':'재생';
  for(const b of $('marks').children)b.setAttribute('aria-pressed',String(!playing&&Number(b.dataset.frame)===n));
}
function seek(at,play=false){
  start=n=Math.min(hi,Math.max(lo,at));
  playing=play;
  time=performance.now();
  draw();
  save();
}
function tick(now){
  if(playing){
    const next=start+Math.floor(Math.max(0,now-time)*fps*Number($('speed').value)/1000);
    if(next>=hi&&!$('loop').checked)seek(hi);
    else{
      const current=lo+(next-lo)%(hi-lo+1);
      if(n!==current){n=current;draw()}
    }
  }
  requestAnimationFrame(tick);
}
for(const b of navigation)b.onclick=()=>{
  view=b.dataset.view;
  $('layer').value=topics[view].layer??'all';
  if(topics[view].rate!==undefined)$('rate').value=String(topics[view].rate);
  $('pass').value='all';
  $('display').value='pair';
  if(view==='quick'||topics[view].reasons)$('short').checked=false;
  build();
  seek(lo,true);
};
for(const id of ['route','orb','reason','display','rate'])$(id).onchange=()=>{
  const age=n-study.stop;
  build();
  if(id==='rate')seek(lo,true);
  else seek(study.stop+age,playing);
};
for(const id of ['mode','speed','backdrop','layer','loop','pass'])$(id).onchange=()=>{
  if(id==='layer'&&view==='wake')build();
  else range();
  seek(n,playing);
};
$('short').onchange=()=>{range();seek(lo,true)};
$('zoom').onclick=()=>{
  zoom=!zoom;
  $('panels').classList.toggle('zoom',zoom);
  $('zoom').textContent=zoom?'1배 복귀':'2배 확대';
  $('zoom').setAttribute('aria-pressed',String(zoom));
  draw();
};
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
  build();
  seek(n,playing);
};
$('frame').oninput=()=>seek($('frame').valueAsNumber);
$('restart').onclick=()=>seek(lo,true);
$('play').onclick=()=>seek(!playing&&n===hi?lo:n,!playing);
$('prev').onclick=()=>seek(n===lo?hi:n-1);
$('next').onclick=()=>seek(n===hi?lo:n+1);
build();
const mark=parseSeed(query.get('frame'),hi);
seek(mark??lo,mark===null);
new ResizeObserver(draw).observe($('panels'));
requestAnimationFrame(tick);
