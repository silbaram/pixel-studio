import {scenes,layers} from '../../tools/material-research/combat-lab.js';
import {pair,pairDefaults,choices,jetKeys} from '../../tools/material-research/combat-pair.js';
import {commands,bends} from '../../tools/material-research/combat-input.js';
import {renderer,buffer} from './combat-render.js';

const next=document.body.dataset.study==='third';
const extra=next?await import('./combat-third-info.js'):null;
const model=next?await import('../../tools/material-research/combat-third.js'):null;
const $=id=>document.getElementById(id),query=new URLSearchParams(location.search);
const view=Object.hasOwn(scenes,query.get('view'))?query.get('view'):next?'signal':'volley';
const labels={
  seed:['시드',[5,17,53,79]],mode:['표시',{color:'컬러 · 빛 켬',ink:'컬러 · 빛 끔',mono:'흑백 · 빛 끔'}],
  backdrop:['배경',{dark:'어둡게',light:'밝게'}],route:['경로',{normal:'직선축',bend:'굽이'}],
  life:['폭발',{24:'개선 24장',60:'단발 60장'}],rate:['발사',{0:'한 발',2:'초당 2발 × 4',3:'초당 3발 × 4'}],
  fog:['연기',{off:'기본',ground:'지면 연막 추가',air:'공중 연기 추가'}],
  angle:['시점',[0,30,45,60,75,90]],wall:['장벽',{0:'끔',1:'켬'}],
  rank:['배치',{normal:'기존',cross:'장벽 앞뒤'}],
  aim:['경로',{free:'기본 이력',fixed:'고정 승인본',reverse:'180° 왕복',slide:'60px 이동',diagonal:'사선',edge:'화면 끝',custom:'입력 이력'}],
  material:['재질',{lightning:'번개',ice:'얼음',fire:'파이어볼'}],
  distance:['거리',[60,140,212]],speed:['속도',[180,240,360]],
  result:['신호',{auto:'접촉 판정',miss:'빗나감 · 만료',cancel:'중간 취소'}],
  delay:['지연',[0,2,4]],cadence:['갱신',{even:'매 장',jitter:'불규칙'}],
  moving:['표적',{0:'고정',1:'이동'}],count:['수',[1,2,3]],
  smoke:['이동 연기',{off:'끔',reactive:'수신 후 반응',planned:'도착 예측 2차'}],
  step:['오른쪽',choices(view)],layer:['양쪽 층',layers(view)]
};
delete labels.layer[1].behind;
const specific={flight:['route'],volley:['rate','life','fog'],zones:['angle','wall','rank'],
  hearth:['angle'],jet:['aim'],signal:['material','distance','speed','result','delay','cadence','moving','count','smoke']};
const notes=next?extra.prompts:{
  flight:['세 구체의 앞끝을 맞춥니다. 경로 분리는 선택 실험입니다.','직선축 18번과 굽이 21번에 겹칩니다. 경로 분리를 선택하면 교차 지점에서 상하 36px씩 벌어집니다.'],
  volley:['같은 발사 시각에 잔여 폭발과 다음 구체의 순서를 바꿉니다.','첫 36번에 세 재질이 함께 닿습니다. 2차는 불의 앞끝을 맞추고 다음 탄과 체력바를 위로 올립니다. 불투명한 탄 뒤의 빛은 가립니다. 연사 잔여 감쇠는 개선 24장 다중 발사에서만 +6~9장에 잔여 효과를 60%까지 줄이는 별도 실험입니다.'],
  zones:['발밑 위치에 따라 유닛과 지면 효과의 순서를 비교합니다.','불바닥은 뒤에 둡니다. 장벽 110, 가시 144, 블록 146, 지면 폭발 147보다 발이 앞에 있으면 해당 유닛을 위에 그립니다. 125·126번 예고와 127번 파쇄를 보세요.'],
  hearth:['같은 모닥불과 횃불에서 공격의 위치와 체력바 순서를 봅니다.','84번 파이어볼 명중, 108번 번개 폭발, 120번 환경 불 중단입니다. 시점은 모닥불에만 적용합니다.'],
  jet:['같은 방출 이력에서 급회전 구간의 결을 연결합니다.','13장에 걸쳐 새 방향으로 바뀝니다. 이전 방출 위치와 빛, 연기, 중단 시각은 유지합니다. 264번 이후 잔열을 확인하세요. 고정 경로는 양쪽 모두 승인본입니다.'],
  signal:['화면에서 관측한 첫 접촉과 실제 신호 수신을 분리합니다.','구체 반경은 16px입니다. 2차는 현재까지 관측한 표적에 앞끝이 닿으면 이동을 보류하고 신호 수신 뒤에만 종료합니다. 이동 연기 중 도착 예측 2차는 마지막 7장을 미리 압니다.']
};
if(next){
  labels.step[1]=model.choices3(view);
  labels.scenario=['입력',(await import('../../tools/material-research/combat-approach.js')).incidents];
  labels.delay[1]=[0,2,4,8];
  specific.signal.unshift('scenario');
}
const common=['seed','mode','backdrop'],inputs=[...common,...specific[view],'layer','step'];
const initial={...(next?model.options3:pairDefaults),layer:'all'};
let custom=commands(query.get('keys'));
if(view==='jet'&&query.has('keys'))query.set('aim','custom');
const drawTo=['left','right'].map(id=>$(id).getContext('2d',{willReadFrequently:true}));
$('prompt').textContent=notes[view][0];
for(const [j,[id,[label]]] of Object.entries(scenes).entries()){
  const link=document.createElement('a');
  link.dataset.view=id;link.textContent='0'+(j+1)+'  '+label;
  if(id===view)link.setAttribute('aria-current','page');
  $('chapters').append(link);
}
for(const id of inputs){
  const [name,items]=labels[id],label=document.createElement('label'),s=document.createElement('select');
  label.textContent=name;s.id=id;
  const opts=Array.isArray(items)?items.map(k=>[k,k+({speed:'px/s',distance:'px',delay:'장',angle:'°'}[id]??'')]):Object.entries(items);
  for(const [k,v] of opts)s.append(new Option(v,k));
  s.value=query.get(id);
  if(s.selectedIndex<0)s.value=typeof initial[id]==='boolean'?Number(initial[id]):initial[id];
  label.append(s);$(common.includes(id)?'common':'settings').append(label);
  s.onchange=()=>setup(n,running,id);
}
$('run').value=query.get('run')==='live'?'live':next&&query.get('run')!=='buffer'?'keys':'buffer';
$('ratePlay').value=['0.5','0.25'].includes(query.get('play'))?query.get('play'):'1';
$('repeat').checked=query.get('repeat')!=='0';
const percent=x=>Math.round(100*x)+'%';
const list=a=>a.map(percent).join(' / ');
const keyText=keys=>keys.map(k=>k.join(',')).join(';');
let study,draw,cache,hot,epoch=0,n=0,running=false,ready=false,start,from,prior,stats,prep=0;

function params(){
  const p=new URLSearchParams({view});
  for(const id of inputs)p.set(id,$(id).value);
  if(view==='jet'&&$('aim').value==='custom')p.set('keys',keyText(custom));
  if(!$('repeat').checked)p.set('repeat','0');
  if(next||$('run').value==='live')p.set('run',$('run').value);
  if($('ratePlay').value!=='1')p.set('play',$('ratePlay').value);
  if(!running)p.set('frame',n);
  return p;
}
function save(){
  const p=params();
  history.replaceState(null,'','?'+p);
  for(const a of $('chapters').children){
    const next=new URLSearchParams({view:a.dataset.view});
    for(const k of common)next.set(k,p.get(k));
    a.href='?'+(view===a.dataset.view?p:next);
  }
  const old=new URLSearchParams(p);
  for(const k of ['step','run','rank','layer'])old.delete(k);
  if(view==='jet'&&study.o.aim!=='fixed'){
    old.set('aim','free');old.set('keys',keyText(study.o.keys));
  }
  if(next){
    const ref=new URLSearchParams(p);
    for(const k of ['scenario','step','run'])ref.delete(k);
    if(study.o.step==='last')ref.set('step','reduce');
    if(study.o.step==='drift')ref.set('step','hold');
    $('original').href='combat-pair.html?'+(study.o.scenario==='normal'?ref:'view=signal');
    $('original').textContent=study.o.scenario==='normal'?'1·2차 비교':'기본 신호 1·2차';
  }else{
    $('original').href='combat-lab.html?'+old;
    const ref=new URLSearchParams(p);
    ref.delete('step');
    if(study.o.step==='reduce')ref.set('step','last');
    if(study.o.step==='hold')ref.set('step','drift');
    $('thirdLink').href='combat-third.html?'+ref;
  }
}
function details(){
  const box=$('detail'),{o,tape:t,path}=study;
  box.replaceChildren();
  function line(s){
    const p=document.createElement('p');p.textContent=s;box.append(p);
  }
  line(notes[view][1]);
  if(next&&view==='signal'){
    const info={late:'8장 지연 · 후보 기한이 끝나면 사거리 안에서 저속 전진합니다. 늦은 확인 때 앞끝이 조금 돌아갈 수 있습니다.',
      correct:'관측한 표적이 6px 가까웠던 경우입니다. 수신 시 확인한 위치로 바로잡습니다.',
      lost:'신호를 받지 못한 상황입니다. 발사 때 정한 사거리의 끝을 지난 뒤 9장을 더 두고 표시만 종료합니다.',
      dodge:'중간에 관측한 후보가 사선에서 벗어납니다. 실제 신호는 빗나감입니다.'};
    if(info[o.scenario])line(info[o.scenario]);
  }
  if(view==='zones')line('표적과 양옆 유닛의 발밑 Y　'+(o.rank==='cross'?'158 · 101 · 164':'158 · 140 · 140'));
  if(view==='volley'){
    line('파이어볼 도착　'+study.arrivals.join(' · ')+(o.fog==='ground'?'　연막 지면 Y 135 → 발밑 152 (접지 적용 시)':''));
  }
  if(t?.lost)line('모의 신호 유실 · 판정 수신 없음 · '+t.stop+'번에 화면에서만 만료 · 타격 0회');
  else if(t){
    const evt={hit:'명중',cancel:'취소',expire:'만료'}[t.reason];
    const contact=t.contact?' · 접촉 X '+t.contact.x:'';
    line(evt+' 발생 '+t.eventFrame.toFixed(2)+'번'+contact+' · 수신 '+t.stop+'번 · 경로 X '+t.at(t.stop).x+
      ' → 오른쪽 X '+(path?.poses[t.stop].x??t.at(t.stop).x)+' · 명중 '+t.hits+'회 · 중복 '+(t.duplicate.accepted?'허용':'거절'));
    if(!next&&path?.wait)line('오른쪽은 '+path.wait.n+'번 X '+path.wait.point.x+'에서 전진을 멈춥니다.');
  }
  if(next&&path){
    const w=path.wait,c=path.cleared;
    if(w)line('후보 '+w.n+'번 X '+w.point.x+(c?' · '+c.n+'번 해제 ('+(c.why==='departed'?'이탈':'6장 경과')+')':''));
    if(t.contact)line('수신 직전 → 확인된 앞끝 X　'+study.previous.poses[t.stop-1].x+' → '+t.contact.x+' / '+path.poses[t.stop-1].x+' → '+t.contact.x);
    if(o.step==='drift')line('이전 대기만 실험을 양쪽에 적용하고 오른쪽은 연기 방출점만 바로잡습니다.');
  }
  if(view==='jet'&&o.aim!=='fixed')line('입력　'+o.keys.map(k=>k[0]+'번 '+k[3]+'°').join(' · '));
  const links=next?extra.shortcuts:{
    flight:[['흑백 교차','seed=17&mode=mono&frame=18'],['굽이 분리','route=bend&step=lanes&frame=21']],
    volley:[['순서만','step=front&frame=45'],['이전 빛 전체','step=add&frame=45'],['2차 전체','frame=45'],['잔여 감쇠','step=reduce&frame=45'],['단발 +34','rate=0&life=60&frame=70'],['연막 접지','fog=ground&layer=fog&step=feet&frame=52']],
    zones:[['45°','angle=45&mode=mono&frame=125'],['탑뷰 장벽','angle=90&wall=1&mode=mono&frame=125'],['바닥만 뒤','angle=90&wall=1&step=floor&frame=125'],['장벽 앞뒤','angle=90&wall=1&rank=cross&frame=125']],
    hearth:[['명중','frame=84'],['후속 폭발','frame=118'],['열원만','layer=ambient&frame=84']],
    jet:[['180°','aim=reverse&frame=75'],['60px 이동','aim=slide&frame=69'],['화면 끝','aim=edge&frame=75'],['중단 뒤','aim=reverse&frame=278']],
    signal:[['얼음 접촉','material=ice&delay=4&frame=33'],['번개 접촉','delay=4&frame=33'],['불 앞끝','material=fire&step=align&delay=0&cadence=even&frame=27'],['짧은 거리','distance=60&frame=11']]
  };
  for(const [label,search] of links[view]){
    const a=document.createElement('a');a.textContent=label+' ↗';
    a.href='?view='+view+(next&&search.includes('seed=')?'':'&seed='+o.seed)+'&'+search;box.append(a);
  }
}
function setup(frame,play,changed){
  if(next)extra.adjust(view,changed,$);
  if(view==='volley'){
    if(!next&&$('step').value==='reduce'){
      if(changed==='life'||changed==='rate')$('step').value='full';
      else{$('life').value='24';if($('rate').value==='0')$('rate').value='3'}
    }
    if(changed==='fog'&&$('fog').value==='off'){
      if($('layer').value==='fog')$('layer').value='all';
      if($('step').value==='feet')$('step').value='full';
    }
    if($('step').value==='feet')$('fog').value='ground';
    if($('layer').value==='fog'&&$('fog').value==='off')$('fog').value='ground';
  }
  const o={view};
  for(const id of inputs){
    const s=$(id).value;
    o[id]=typeof initial[id]==='number'?Number(s):typeof initial[id]==='boolean'?s==='1':s;
  }
  if(view==='jet'){
    o.keys=o.aim==='custom'?custom:jetKeys[o.aim]??bends;
    $('aimEdit').hidden=o.aim==='fixed';
    $('keys').value=keyText(o.keys).replaceAll(';','\n');
  }
  study=next?model.third(o):pair(o);
  draw=renderer(study,o.layer);
  cache=buffer();ready=false;prep=0;
  hot=view==='zones'?[125,126,127]:study.arrivals.length?study.arrivals:[study.stop];
  $('frame').max=study.length-1;
  if(next)$('leftTitle').textContent=({last:'2차 + 기존 감쇠',drift:'2차 대기만'})[o.step]??'2차 전체';
  $('rightTitle').textContent=labels.step[1][o.step];
  $('marks').replaceChildren();
  for(const i of study.marks){
    const b=document.createElement('button');
    b.textContent=i;b.dataset.frame=i;b.onclick=()=>seek(i);
    if(hot.includes(i))b.classList.add('key');
    $('marks').append(b);
  }
  if(next&&view==='volley'){
    $('interval').hidden=!o.rate||o.layer!=='all';
    $('totals').replaceChildren();
    $('progress').textContent='';
    $('measure').disabled=false;
  }
  details();seek(Math.max(0,Math.min(frame,study.length-1)),play);
}
function show(i,{image,metrics:m}){
  drawTo[i].putImageData(image,0,0);
  const prefix=i?'right':'left',age=n-study.stop;
  $(prefix+'Age').textContent=(study.tape?.lost?'표시 만료':['zones','hearth','jet'].includes(view)?'중단':'신호')+(age>=0?' +':' ')+age+
    (m.hits!=null?' · 불 명중 '+m.hits+'/'+study.arrivals.length:'');
  const row=[['표적 잠재',percent(m.ink)],['바 잠재',percent(m.hp)],['무늬 대비',percent(m.rings)],
    ['바 대비',percent(m.bars[0])],['양옆 바',list(m.bars.slice(1))],['양옆 몸',list(m.side)]];
  if(next&&view==='signal')row.push(['앞끝 X',m.pole??'—'],['중심 X',m.body??'—']);
  if(next&&['volley','zones'].includes(view))row.push(['표적 휘도',Math.round(m.luma)]);
  if(view==='zones')row.push(['표적 앞',percent(m.visible)],['빛',percent(m.glare)]);
  if(view==='volley')for(const [k,v] of [['탄 자리',m.follow],['머리 위',m.blocked],['머리 변색',m.changed]])row.push([k,v==null?'—':percent(v)]);
  $(prefix+'Data').innerHTML=row.filter(([,v])=>v).map(([k,v])=>'<span>'+k+' <b>'+v+'</b></span>').join('');
}
function paint(){
  const t=performance.now();
  const frames=$('run').value!=='live'&&cache.has(n)?cache.load(n):draw(n);
  frames.forEach((pane,i)=>show(i,pane));
  $('frame').value=n;
  $('counter').textContent=n+' / '+(study.length-1)+'장';
  for(const b of $('marks').children)b.setAttribute('aria-pressed',String(+b.dataset.frame===n));
  if(hot.includes(n)&&!stats.seen.includes(n))stats.seen.push(n);
  const dt=performance.now()-t;
  stats.ms+=dt;stats.max=Math.max(stats.max,dt);stats.count++;
  $('scale').textContent=($('left').clientWidth<480?'너비 맞춤':'실제 크기')+' · 30fps'+
    (ready?' · 준비 '+Math.round(prep)+'ms · '+(cache.size()/1048576).toFixed(1)+'MB':'');
  const p=$('performance');
  p.textContent='평균 '+(stats.ms/stats.count).toFixed(1)+'ms · 건너뜀 '+stats.skip+'장 · 핵심 '+(stats.seen.join(' / ')||'—');
  p.dataset.report=JSON.stringify({...stats,prep,hot,bytes:cache.size()});
}
async function seek(index,play=false){
  const token=++epoch;
  n=(index+study.length)%study.length;
  running=play;
  start=null;
  const last=study.length-1;
  stats={ms:0,max:0,skip:0,seen:[],count:0,missed:[]};
  $('message').textContent='';
  save();
  if(play&&$('run').value!=='live'&&!ready){
    $('play').textContent='준비 중지';
    const t=performance.now();
    paint();
    let refresh=t;
    const keys=$('run').value==='keys';
    for(let i=0;i<=last;i++){
      if(keys&&!hot.some(h=>i>=h-2&&i<=h+1))continue;
      if(!cache.has(i))cache.save(i,draw(i));
      if(performance.now()-refresh>55){
        $('message').textContent=keys?'핵심 장 준비 중':'두 화면 준비 '+Math.round(100*(i+1)/study.length)+'%';
        await new Promise(requestAnimationFrame);
        if(token!==epoch)return;
        refresh=performance.now();
      }
    }
    prep=performance.now()-t;ready=true;
    stats={ms:0,max:0,skip:0,seen:[],count:0,missed:[]};
    $('message').textContent='';
  }
  $('play').textContent=play?'일시정지':n===last?'처음부터':'재생';
  from=prior=n;paint();
  if(play)start=performance.now();
}
if(next&&view==='volley')$('measure').onclick=async()=>{
  seek(n);
  const token=epoch,rows=[[],[]];
  const button=$('measure'),progress=$('progress');
  button.disabled=true;
  $('totals').replaceChildren();
  progress.textContent='현재 조건에서 집계 중…';
  const {summary}=await import('./combat-interval.js');
  for(let i=36;i<study.length;i++){
    if(token!==epoch){
      button.disabled=false;
      progress.textContent='';
      return;
    }
    const frames=cache.has(i)?cache.load(i):draw(i);
    frames.forEach(({metrics},j)=>rows[j].push(metrics));
    if(i%4===0&&i+1<study.length)await new Promise(requestAnimationFrame);
  }
  const end=study.arrivals.at(-1)+8;
  progress.textContent='36~'+end+'번 중 표적 알파 50% 이상 · 명중 사이 무늬 대비 50% 이상을 각각 셉니다.';
  for(const [j,r] of summary(study,rows).entries()){
    const box=document.createElement('div');
    for(const line of [$(j?'rightTitle':'leftTitle').textContent+' · 가림 '+r.span[0]+'/'+(end-35)+'장 · 최장 연속 '+r.span[1]+'장',
      '무늬 회복 '+r.recovery.join(' / ')+'장 · 사이 평균 대비 '+r.avg+'%',
      '머리 변색 최고 '+r.head+'% · 체력바 대비 최저 '+r.bar+'%',
      '도착 휘도 '+r.peaks.join(' / ')+' · 마지막 +6~14 평균 '+r.tail]){
      const p=document.createElement('p');p.textContent=line;box.append(p);
    }
    $('totals').append(box);
  }
  button.disabled=false;
};
function tick(t){
  if(start!=null&&running){
    const last=study.length-1,once=!$('repeat').checked;
    const due=from+Math.floor(Math.max(0,t-start)*30*Number($('ratePlay').value)/1000);
    const at=once?Math.min(last,due):due;
    if(at!==prior){
      stats.skip+=at-prior-1;
      for(let i=prior+1;i<at&&stats.missed.length<100;i++)stats.missed.push(i%study.length);
      prior=at;n=at%study.length;paint();
    }
    if(once&&at===last){running=false;start=null;$('play').textContent='처음부터';save()}
  }
  requestAnimationFrame(tick);
}
$('apply').onclick=()=>{
  const result=commands($('keys').value.trim().split(/\r?\n/).join(';'));
  if(result===bends){$('error').textContent='장, X(10~469), Y(10~245), 각도(−180~180)의 정수를 확인하세요.';return}
  $('error').textContent='';
  custom=result;$('aim').value='custom';setup(n,false);
};
$('play').onclick=()=>seek(!running&&n===study.length-1?0:n,!running);
$('prev').onclick=()=>seek(n-1);
$('next').onclick=()=>seek(n+1);
$('frame').oninput=()=>seek(+$('frame').value);
$('repeat').onchange=$('ratePlay').onchange=$('run').onchange=()=>seek(n,running);
$('copy').onclick=async()=>{
  seek(n);
  try{await navigator.clipboard.writeText(location.href);$('message').textContent='복사했습니다.'}
  catch{$('message').textContent='주소창의 현재 장 링크를 쓰세요.'}
};
setup(Number.isInteger(+query.get('frame'))?+query.get('frame'):0,!query.has('frame')&&!matchMedia('(prefers-reduced-motion: reduce)').matches);
requestAnimationFrame(tick);
