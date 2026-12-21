import {arena,defaults,layers,scenes,bar} from '../../tools/material-research/combat-lab.js';
import {width,height,commands,bends} from '../../tools/material-research/combat-input.js';
import {stop as cutoff} from '../../tools/material-research/fire-jet.js';
import {fps} from '../../tools/material-research/combinations/forms.js';
import {floor,dummy} from '../../tools/style-scenes/battle.js';
import {composite} from '../../upstream/src/core/fx.js';
import {parseSeed} from '../../src/core/seed.js';

const $=id=>document.getElementById(id),q=new URLSearchParams(location.search);
const view=Object.hasOwn(scenes,q.get('view'))?q.get('view'):'flight';
const ctx=$('left').getContext('2d',{willReadFrequently:true});
const other=$('right').getContext('2d',{willReadFrequently:true});
const image=ctx.createImageData(width,height);
const actor=new Image();
actor.src='../../studio/particles/character-guide.png';
await actor.decode();
const choices={
  seed:['시드',[5,17,53,79]],mode:['표시',{color:'컬러 · 빛 켬',ink:'컬러 · 빛 끔',mono:'흑백 · 빛 끔'}],
  backdrop:['배경',{dark:'어둡게',light:'밝게'}],hud:['체력바',{under:'효과 아래',over:'효과 위'}],
  route:['경로',{normal:'직선축 교차',bend:'굽이 교차'}],life:['폭발',{60:'단발 60장',24:'연사 24장'}],
  rate:['발사',{0:'한 발',2:'초당 2발 × 4',3:'초당 3발 × 4'}],
  fog:['추가 연기',{off:'없음',ground:'지면 연막',air:'공중 연기'}],
  angle:['시점',[0,30,45,60,75,90]],wall:['장벽',{0:'끔',1:'켬'}],
  aim:['분사',{free:'조준 이력',fixed:'기존 고정 경로'}],
  material:['재질',{lightning:'번개',ice:'얼음',fire:'파이어볼'}],
  distance:['거리',[60,140,212]],speed:['속도',[180,240,360]],
  moving:['표적',{1:'이동',0:'고정'}],count:['수',[1,2,3]],
  result:['신호',{auto:'접촉 판정',miss:'빗나감 · 만료',cancel:'중간 취소'}],
  delay:['지연',[0,2,4]],cadence:['갱신',{even:'매 장',jitter:'불규칙'}],
  smoke:['이동 연기',{reactive:'수신 후 반응',planned:'도착 예측 2차',off:'끔'}]
};
const fields={
  flight:['route'],volley:['rate','life','fog'],zones:['angle','wall'],hearth:['angle'],jet:['aim'],
  signal:['material','distance','speed','result','delay','cadence','moving','count','smoke']
};
const compare={flight:'lightning',volley:'otherLife',zones:'behind',hearth:'ambient',jet:'otherAim',signal:'otherSmoke'};
const toggles={volley:{otherLife:'60장 ↔ 24장'},jet:{otherAim:'고정 ↔ 이력'},
  signal:{otherSmoke:'예측 ↔ 반응',smokePair:'연기만 · 예측 ↔ 반응',instant:'지연 없는 매 장 갱신'}};
choices.compare=['오른쪽',{...toggles[view],...layers(view)}];
const common=['seed','mode','backdrop','hud'];
const inputs=[...common,...fields[view],'compare'];
let keys=commands(q.get('keys'));
let o,n=0,left,right,playing=false,origin,at,lastTick,skips=0,draws=0,cost=0,peak=0;
const base={...defaults,mode:'color',backdrop:'dark',hud:'under',compare:compare[view]};
$('prompt').textContent=scenes[view][1];
for(const [i,[id,[name]]] of Object.entries(scenes).entries()){
  const link=document.createElement('a');
  link.dataset.view=id;link.textContent='0'+(i+1)+'  '+name;
  if(id===view)link.setAttribute('aria-current','page');
  $('chapters').append(link);
}
for(const id of inputs){
  const label=document.createElement('label'),s=document.createElement('select');
  const [name,items]=choices[id];
  label.textContent=name;
  s.id=id;
  const list=Array.isArray(items)?items.map(v=>[v,v+({angle:'°',delay:'장',distance:'px',speed:'px/s'}[id]??'')]):Object.entries(items);
  for(const [v,title] of list)s.append(new Option(title,v));
  s.value=q.get(id);
  if(s.selectedIndex<0)s.value=typeof base[id]==='boolean'?Number(base[id]):base[id];
  label.append(s);
  $(common.includes(id)?'common':'settings').append(label);
  s.onchange=()=>setup(n,playing);
}
$('ratePlay').value=['1','0.5','0.25'].includes(q.get('play'))?q.get('play'):'1';
$('repeat').checked=q.get('repeat')!=='0';

function params(){
  const p=new URLSearchParams({view});
  for(const id of inputs)p.set(id,$(id).value);
  if(view==='jet'&&keys!==bends)p.set('keys',keys.map(k=>k.join(',')).join(';'));
  if(!$('repeat').checked)p.set('repeat','0');
  if($('ratePlay').value!=='1')p.set('play',$('ratePlay').value);
  if(!playing)p.set('frame',n);
  return p;
}
function save(){
  const p=params();
  history.replaceState(null,'','?'+p);
  const nextPair=new URLSearchParams(p);
  nextPair.delete('compare');
  nextPair.delete('hud');
  $('second').href='combat-pair.html?'+nextPair;
  for(const a of $('chapters').children){
    const next=new URLSearchParams({view:a.dataset.view});
    for(const k of common)next.set(k,p.get(k));
    a.href='?'+(view===a.dataset.view?p:next);
  }
}
function runOptions(){
  const settings={view,keys};
  for(const id of inputs){
    const value=$(id).value;
    settings[id]=typeof base[id]==='boolean'?value==='1':typeof base[id]==='number'?Number(value):value;
  }
  return settings;
}
function alternative(){
  if(o.compare==='otherLife')return {life:o.life===60?24:60};
  if(o.compare==='otherAim')return {aim:o.aim==='free'?'fixed':'free'};
  if(['otherSmoke','smokePair'].includes(o.compare))return {smoke:o.smoke==='reactive'?'planned':'reactive'};
  if(o.compare==='instant')return {delay:0,cadence:'even'};
}
const title=(cfg)=>{
  if(view==='volley')return '전체 · '+cfg.life+'장 폭발';
  if(view==='jet')return choices.aim[1][cfg.aim];
  if(o.compare==='smokePair')return '연기만 · '+choices.smoke[1][cfg.smoke];
  if(view==='signal')return choices.material[1][cfg.material]+' · '+choices.smoke[1][cfg.smoke]+' · '+choices.cadence[1][cfg.cadence]+' +'+cfg.delay;
  return '전체 합성';
};
function detail(){
  const notes={
    flight:'세 발이 중간에서 교차한 뒤 한 지점으로 모입니다. 재질별로 분리해 같은 위치의 가려진 결을 확인하세요.',
    volley:'36번에 번개·얼음과 첫 불이 함께 닿습니다. 다음 불은 10장 또는 15장 간격입니다. 70번은 첫 폭발 후 34번입니다. 후속탄이 아래에 깔리는 순서로 겹칩니다.',
    zones:'불바닥과 장벽은 180번에 꺼지기 시작합니다. 가시는 84번, 블록은 102번, 지면 폭발은 110번에 시작합니다. 왼쪽은 모든 효과를 유닛 위에 그립니다. 불바닥을 유닛 뒤로 보내면 오른쪽 가림 수치에는 앞에 남은 효과만 잡힙니다.',
    hearth:'횃불은 30~84번에 움직이고 84번에 파이어볼이 닿습니다. 108번 공중 폭발 뒤 120번에 두 열원을 끕니다.',
    jet:'이력은 입력 이후 13장에 걸쳐 바뀝니다. 같은 시점의 입력은 교체하며 이후 명령은 유지합니다. 화면 가장자리에서 불길이 잘릴 수 있습니다. 고정 경로는 기존 승인 조합입니다.',
    signal:'진행 차이는 신호 발생부터 수신까지 이동한 경로의 길이입니다. 같은 경로점을 번개·얼음은 앞끝으로, 불은 중심으로 씁니다. 표적의 움직임과 신호 발생, 전송 지연은 모의 입력입니다. 판정 기록은 기존 이벤트 런타임을 사용합니다. 이미 지난 구간은 30fps로 보간합니다. 예측 연기는 도착 전 7장을 알고, 반응 실험은 명중 수신 후에만 감속합니다.'
  };
  $('detail').replaceChildren();
  const line=(text,tag='p')=>{
    const e=document.createElement(tag);e.textContent=text;$('detail').append(e);
  };
  if(left.tape){
    for(const [name,s] of left===right?[['공통',left]]:[['왼쪽',left],['오른쪽',right]]){
      const t=s.tape;
      line(name+' · '+({hit:'명중',expire:'만료',cancel:'취소'})[t.reason]+' '+t.eventFrame.toFixed(2)+'번 → 수신 '+t.stop+'번 · 진행 차이 '+t.gap.toFixed(1)+'px · 명중 '+t.hits+'회 · 중복 '+(t.duplicate.accepted?'허용':'거절')+
        (t.contact?' · 접촉 ('+t.contact.x+', '+t.contact.y+')':''),'p');
    }
  }
  line(notes[view]);
  if(view==='jet')line('입력 시점　'+keys.map(k=>k[0]+'번 '+k[3]+'°').join('　'));
}
function setup(requested,active){
  if(view==='signal'&&$('smoke').value==='off'&&['smoke','smokePair'].includes($('compare').value))$('compare').value='otherSmoke';
  if(view==='volley'&&$('fog').value==='off'&&$('compare').value==='fog'){
    if(o?.compare==='fog')$('compare').value='otherLife';
    else $('fog').value='ground';
  }
  const next=runOptions(),previous=o;
  o=next;
  const changed=!previous||['seed','keys',...fields[view]].some(k=>o[k]!==previous[k]);
  if(changed)left=arena(o);
  const alt=alternative(),cfg={...o,...alt};
  if(changed||o.compare!==previous.compare)right=alt?arena(cfg):left;
  $('leftTitle').textContent=title(o);
  $('rightTitle').textContent=alt?title(cfg):choices.compare[1][o.compare];
  $('aimEdit').hidden=view!=='jet'||o.aim==='fixed';
  $('left').classList.toggle('aiming',!$('aimEdit').hidden);
  const len=Math.max(left.length,right.length);
  $('frame').max=len-1;
  $('marks').replaceChildren();
  for(const i of [...new Set([...left.marks,...right.marks])].sort((a,b)=>a-b)){
    const b=document.createElement('button');
    b.textContent=i;b.dataset.frame=i;b.onclick=()=>seek(i);
    $('marks').append(b);
  }
  detail();seek(Math.min(requested,len-1),active);
}
function drawBars(c,units){
  for(const [i,p] of units.entries()){
    const x=p.x+bar.x,y=p.y+bar.y;
    c.fillStyle='#0d1524';c.fillRect(x-1,y-1,bar.w+2,bar.h+2);
    c.fillStyle='#69475a';c.fillRect(x,y,bar.w,bar.h);
    c.fillStyle=i?'#69d7c1':'#ffad72';c.fillRect(x,y,bar.w-5-3*i,bar.h);
  }
}
const pct=v=>Math.round(v*100)+'%';
function overlay(c,frame){
  const base=c.getImageData(0,0,width,height);
  composite(frame,image.data,new Uint32Array(base.data.buffer),Number(o.mode==='color'));
  c.putImageData(image,0,0);
}
function showPane(id,c,study,layer){
  const t=Math.min(n,study.length-1),done=n>=study.length;
  const {frame,units,stats,ground}=study.read(t,done?'clean':layer);
  const light=o.backdrop==='light';
  c.fillStyle=light?'#bbc0aa':'#223443';c.fillRect(0,0,width,height);
  floor(c,light);
  if(ground)overlay(c,ground);
  c.imageSmoothingEnabled=false;
  if(study.pose){
    const a=study.pose(n);
    c.drawImage(actor,Math.round(a.x-18*a.dx)-15,Math.round(a.y-18*a.dy)-25);
    c.strokeStyle='#65748c';c.lineWidth=4;c.beginPath();c.moveTo(a.x-18*a.dx,a.y-18*a.dy);c.lineTo(a.x,a.y);c.stroke();
  }else if(view==='flight'){
    for(const delta of [-44,0,44])c.drawImage(actor,50,110+delta);
  }else if(view!=='zones')c.drawImage(actor,50,110);
  for(let i=units.length-1;i>=0;i--){
    const p=units[i];
    if(i===0)dummy(c,p.x,p.y);
    else c.drawImage(actor,p.x-15,p.y-25);
  }
  if(o.hud==='under')drawBars(c,units);
  overlay(c,frame);
  if(o.hud==='over')drawBars(c,units);
  if(o.mode==='mono'){
    const bw=c.getImageData(0,0,width,height),d=bw.data;
    for(let i=0;i<d.length;i+=4)d[i]=d[i+1]=d[i+2]=Math.round(.2126*d[i]+.7152*d[i+1]+.0722*d[i+2]);
    c.putImageData(bw,0,0);
  }
  const age=n-study.stop;
  $(id+'Age').textContent=done?'종료':(view==='zones'||view==='hearth'||view==='jet'?'중단':'신호')+(age>=0?' +':' ')+age;
  if(stats.fired)$(id+'Age').textContent+=' · 불 명중 '+stats.hits+'/'+stats.fired;
  const metrics=stats.units.map(u=>u.ink),bars=stats.units.map(u=>u.hp);
  const fields=[['표적',metrics[0]],['빛',o.mode==='color'?stats.units[0].glare:0],
    ['체력바',bars[0]],['후속탄',stats.follow],['주변',...metrics.slice(1)],['주변 체력바',...bars.slice(1)]];
  $(id+'Data').innerHTML=fields.filter(f=>f[1]!=null).map(([k,...v])=>
    '<span>'+k+' <b class="'+(Math.max(...v)>=.5?'dense':'')+'">'+v.map(pct).join(' / ')+'</b></span>').join('');
}
function paint(){
  const start=performance.now();
  const layer=o.compare==='smokePair'?'smoke':'all';
  showPane('left',ctx,left,layer);
  showPane('right',other,right,right===left?o.compare:layer);
  $('frame').value=n;
  $('counter').textContent=n+' / '+$('frame').max+'장';
  for(const b of $('marks').children)b.setAttribute('aria-pressed',String(+b.dataset.frame===n));
  if(!$('aimEdit').hidden){
    const a=left.pose(n);
    for(const [id,v] of [['x',a.x],['y',a.y],['bearing',Math.atan2(a.dy,a.dx)*180/Math.PI]]){
      if(document.activeElement!==$(id))$(id).value=Math.round(v);
    }
    $('record').disabled=n>=cutoff;
  }
  const dt=performance.now()-start;
  cost+=dt;peak=Math.max(peak,dt);draws++;
  $('performance').textContent='그리기 평균 '+(cost/draws).toFixed(1)+'ms · 최대 '+peak.toFixed(1)+'ms · 건너뜀 '+skips+'장';
  $('scale').textContent=($('left').clientWidth<width?'너비 맞춤':'실제 크기')+' · 30fps · '+draws+'회';
}
function seek(i,active=false){
  const length=Number($('frame').max)+1;
  playing=active;
  n=origin=((i%length)+length)%length;
  $('play').textContent=active?'일시정지':n===length-1?'처음부터':'재생';
  $('message').textContent='';
  lastTick=origin;
  if(active)draws=cost=peak=skips=0;
  paint();save();at=performance.now();
}
function tick(now){
  if(playing){
    const last=Number($('frame').max);
    let index=origin+Math.floor(Math.max(0,now-at)*fps*Number($('ratePlay').value)/1000);
    const end=index>=last&&!$('repeat').checked;
    if(end)index=last;
    if(index!==lastTick||end){
      skips+=Math.max(0,index-lastTick-1);
      lastTick=index;
      if(end)seek(last);
      else if(n!==index%(last+1)){n=index%(last+1);paint()}
    }
  }
  requestAnimationFrame(tick);
}
$('play').onclick=()=>seek(!playing&&n===Number($('frame').max)?0:n,!playing);
$('prev').onclick=()=>seek(n-1);
$('next').onclick=()=>seek(n+1);
$('frame').oninput=()=>seek(+$('frame').value);
$('repeat').onchange=$('ratePlay').onchange=()=>seek(n,playing);
$('copy').onclick=async()=>{
  seek(n);
  try{await navigator.clipboard.writeText(location.href);$('message').textContent='링크를 복사했습니다.'}
  catch{$('message').textContent='주소창에서 현재 장 링크를 복사하세요.'}
};
function edit(x,y,a){
  if(n>=cutoff){$('message').textContent='분사 중인 0~263번에서 입력하세요.';return}
  const list=keys.filter(k=>k[0]!==n);
  if(list.length>=48){$('message').textContent='조준 이력은 48개까지 기록합니다.';return}
  keys=commands([...list,[n,x,y,a]].map(k=>k.join(',')).join(';'));
  setup(n,false);
}
$('record').onclick=()=>{
  const values=['x','y','bearing'].map($);
  if(values.every(el=>el.value!==''&&el.reportValidity()))edit(...values.map(el=>Number(el.value)));
};
$('reset').onclick=()=>{keys=bends;setup(n,false)};
$('left').onclick=e=>{
  if($('aimEdit').hidden)return;
  const r=$('left').getBoundingClientRect(),p=left.pose(n);
  const x=Math.round((e.clientX-r.left)*width/r.width),y=Math.round((e.clientY-r.top)*height/r.height);
  if(e.shiftKey)edit(Math.max(10,Math.min(width-11,x)),Math.max(10,Math.min(height-11,y)),Math.round(Math.atan2(p.dy,p.dx)*180/Math.PI));
  else edit(Math.round(p.x),Math.round(p.y),Math.round(Math.atan2(y-p.y,x-p.x)*180/Math.PI));
};
$('aimEdit').onfocusin=e=>{if(playing&&e.target.tagName==='INPUT')seek(n)};
const first=parseSeed(q.get('frame'));
setup(first??0,first===null&&!matchMedia('(prefers-reduced-motion: reduce)').matches);
requestAnimationFrame(tick);
