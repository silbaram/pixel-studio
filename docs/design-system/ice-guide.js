// Read-only drawing guide. All panels use the study's native pixel grid.
import {facetStudy} from '../../tools/material-research/ice-facet.js';
import {spikeFifth} from '../../tools/material-research/ice-spike-fifth.js';
import {iceImpact} from '../../tools/material-research/ice-impact.js';
import {contrastStudy,spikeReference} from '../../tools/material-research/contrast-study.js';
import {iceTrailStudy} from '../../tools/material-research/ice-trail.js';
import {cycle,fps} from '../../tools/material-research/combinations/forms.js';
import {composite} from '../../upstream/src/core/fx.js';
import {parseSeed} from '../../src/core/seed.js';

const topics={
  orb:{
    labels:['결정면','능선과 균열','이동 반사'],
    title:'결정면은 고정하고 빛만 옮기기',
    seed:53,start:0,end:cycle-1,centre:[88,72],width:38,maxScale:5,
    marks:[[9,'진입'],[15,'흰색 정점'],[17,'감쇠'],[30,'잔빛']],
    reading:'왼쪽은 외곽과 결정면, 가운데는 능선과 균열을 더한 고정 바탕입니다. 오른쪽에서만 빛이 움직입니다. 30번에 남는 윗면과 아래쪽 모서리를 보세요.',
    scope:'구체 3차 · 비대칭 결정면과 이동 반사',
    form:'큰 면이 만나는 각도를 먼저 정합니다. 빛을 받는 윗변 바로 안쪽은 밝게, 아래 그늘은 짙게 남깁니다.',
    motion:'반사는 면마다 다른 때에 들어옵니다. 주 반사가 지난 뒤에는 모서리 일부만 가볍게 밝힙니다.',
    risk:'반사가 지나가며 물체가 찌그러져 보이면 바탕을 확인합니다. 가장자리가 그물처럼 보이면 밝은 선을 줄입니다.'
  },
  spikes:{
    title:'자라는 방향과 앞뒤를 나누기',
    seed:5,start:3,end:66,centre:[121,64],width:202,maxScale:2,
    marks:[[7,'성장'],[22,'정지'],[30,'반사'],[40,'흔들림'],[41,'예고'],[43,'분리'],[51,'이탈']],
    reading:'예고 보완 전 5차에서 지면과 입자를 뺐습니다. 22번의 두 면과 30번의 반사를 확인하세요. 현행 예고는 가시 시점 탭에서 봅니다.',
    scope:'가시 5차 · 성장과 반사 분해',
    form:'가시의 밑동을 정하고 긴 변을 꼭짓점까지 잇습니다. 큰 가시와 앞뒤 가시가 겹치는 곳에 명도 차를 둡니다.',
    motion:'가시마다 솟는 시점을 달리합니다. 다 자라면 면을 고정하고, 빛을 밑동에서 끝까지 올린 뒤 끝에서 짧게 강조합니다.',
    risk:'흑백에서 밑면이 한 덩어리가 되면 뒤쪽 면을 낮춥니다. 가시마다 같은 굵기의 흰 선을 넣으면 깊이가 약해집니다.'
  },
  trail:{
    title:'결정 안쪽에는 반사를, 바깥에는 냉기를 흘리기',
    labels:['결정면','이동 반사','냉기와 서리'],
    seed:53,start:0,end:cycle-1,centre:[48,72],width:90,maxScale:3,
    marks:[[3,'앞쪽 반사'],[12,'꼬리 반사'],[17,'반사 쉼']],
    reading:'왼쪽은 결정면, 가운데는 반사를 더한 2차, 오른쪽은 냉기와 서리까지 더한 3차입니다. 17번에는 반사가 쉬어 바깥의 냉기만 차이 납니다.',
    scope:'잔상 3차 · 고정된 결정과 가장자리의 냉기',
    form:'오른쪽 부착점 가까이에서 두 면의 두께를 고정합니다. 왼쪽 꼬리 끝은 한 줄로 좁힙니다.',
    motion:'반사를 두 면 위로 보냅니다. 가장자리에서 피어난 옅은 냉기와 한두 칸의 서리는 꼬리를 따라 흐리게 사라집니다.',
    risk:'앞부분이 울렁이면 반사를 끄고 두께를 확인합니다. 서리가 파편처럼 보이면 위아래로 퍼지는 폭을 줄입니다.'
  },
  shatter:{
    title:'위에서 봐도 가시 끝을 뾰족하게 유지하기',
    seed:5,start:0,end:89,centre:[149,106],width:254,height:174,maxScale:2,
    comparison:'./ice-spikes.html?pair=view&angle=85#all',
    marks:[[7,'성장'],[22,'정지'],[30,'반사'],[41,'예고'],[42,'겹침'],[43,'분리'],[51,'이탈'],[61,'착지']],
    reading:'41·42번의 흰 면과 가시 사이 경계를 보세요. 43번에는 같은 가시가 갈라지고 61번에는 바닥에 닿습니다.',
    scope:'가시 5차 · 시점 3차 · 예고 구분선 보완',
    form:'윗면을 끝으로 갈수록 좁힙니다. 예고 때 외곽 한 칸을 남기고 45~75°에서 안쪽 능선 그늘을 덜면서 앞쪽 가시의 구분선을 짙게 합니다.',
    motion:'파쇄 직후 조각에도 같은 두께 보정을 이어 줍니다. 회전하면서 원래 두께로 돌아가고 가장 낮은 모서리부터 바닥에 닿습니다.',
    risk:'바닥만 바뀌어 보이면 옆면과 윗면의 비율을 확인합니다. 분리되는 순간에 파편이 갑자기 두꺼워지지 않는지 봅니다.'
  },
  burst:{
    title:'고리가 사라진 뒤에도 같은 바닥에 착지시키기',
    seed:53,start:0,end:53,centre:[88,106],width:140,height:196,maxScale:2,
    comparison:'./ice-impact.html?pair=view&angle=45#burst',
    marks:[[0,'가시'],[1,'섬광'],[2,'분리'],[8,'회전'],[17,'반동'],[25,'잔해'],[36,'서리']],
    reading:'0번에서 가운데 가시의 능선을 보고 2번에서 첫 파편을 찾으세요. 8번의 지면 고리와 25번에 남은 조각의 앞뒤 간격을 비교하세요.',
    scope:'지면 폭발 · 잔해 배치 3차 · 시점 2차',
    form:'서로 다른 방향으로 솟은 일곱 가시와 고리가 같은 원점을 씁니다. 위에서 볼 때 짧은 가시는 폭을 더 남깁니다.',
    motion:'가시가 있던 자리에서 부서지고 조각마다 다른 속도로 회전합니다. 가장 낮은 모서리가 닿은 자리에 잔조각과 냉기가 남습니다.',
    risk:'고리가 사라지고 잔해가 한 줄로 모이면 각 파편이 바닥의 앞뒤 거리를 유지하는지 확인합니다.'
  },
  block:{
    title:'금이 간 면을 따라 블록 깨뜨리기',
    seed:53,start:0,end:83,centre:[125,100],width:192,height:136,maxScale:2,
    comparison:'./ice-impact.html?block=view&blockAngle=45#shatter',
    marks:[[5,'반사'],[8,'피격'],[17,'균열'],[19,'예고'],[21,'분리'],[26,'회전'],[36,'반동'],[45,'잔해']],
    reading:'17번의 금을 따라가면 21번에 갈라질 면이 보입니다. 26번에는 조각에 남은 겉면과 새로 드러난 단면을, 45번에는 바닥에 남은 흔적을 비교하세요.',
    scope:'블록 파쇄 2차 · 예고 보완',
    form:'앞면과 윗면의 반사, 옆면과 밑동의 그늘을 구분합니다. 블록을 자를 면이 겉면과 만나는 선을 따라 균열을 냅니다.',
    motion:'왼쪽에서 맞은 자리를 시작으로 금을 퍼뜨립니다. 푸른 모서리를 남긴 두 장의 흰 예고 뒤 조각이 오른쪽으로 밀리며 돌고, 바닥에서 튀다 미끄러집니다.',
    risk:'파편이 납작해 보이면 회전 중 드러나는 단면과 밝은 모서리를 확인합니다. 조각이 선 채 멈추면 무게중심과 지지점을 봅니다.'
  }
};

const $=id=>document.getElementById(id);
const canvases=[...document.querySelectorAll('#pictures canvas')];
const links=[...document.querySelectorAll('#chapters a')];
const slider=$('frame'),tile=document.createElement('canvas');
const ctx=tile.getContext('2d');
let key,topic,read,n,origin,started,playing,scale;
let light=false,glow=false,mono=false,seed,zoom,autoScale;
const angles=[0,45,90];

// Keep a single sample's geometry alive while its timeline plays. The spike
// probe reuses its output buffer, so draw each read before requesting another.
function reader(){
  if(key==='shatter')return spikeReference(seed).read;
  if(key==='block'){
    const pair=contrastStudy('block',seed);
    return (i,angle)=>pair.read(i,angle)[1];
  }
  if(key==='burst'){
    const study=iceImpact('burstView',seed);
    return (i,angle)=>study.read(i,{angle})[1];
  }
  if(key==='orb'){
    const orb=facetStudy(seed);
    return i=>{
      const {planes,third}=orb.read(i);
      return [planes,{...third,color:orb.geometry.body},third];
    };
  }
  if(key==='trail'){
    const trail=iceTrailStudy(seed);
    return i=>{
      const {steadyPlanes,steady,frost}=trail.read(i);
      return [steadyPlanes,steady,frost];
    };
  }
  const spike=spikeFifth(seed);
  return i=>{
    const f=spike(i,'body').variant;
    return [f,f,f];
  };
}

function draw(f,column){
  const canvas=canvases[column],target=canvas.getContext('2d');
  const bg=light?(mono?0xe6e6e6:0xdce5ec):(mono?0x161616:0x221710);
  if(tile.width!==f.w||tile.height!==f.h){tile.width=f.w;tile.height=f.h}
  const image=ctx.createImageData(f.w,f.h);
  const showLight=Boolean(topic.comparison)||(key==='orb'&&column===2);
  composite(f,image.data,bg,Number(glow&&!mono&&showLight));
  if(key==='spikes'&&column<2){
    const rgba=image.data;
    for(let i=0;i<f.color.length;i++){
      const alpha=f.color[i]>>>24;
      if(!alpha)continue;
      const k=i*4;
      if(column===0){
        const ink=light?0x442613:0xf4c862;
        for(let c=0;c<3;c++){
          const shift=c*8;
          rgba[k+c]=((ink>>>shift)&255)*alpha/255+((bg>>>shift)&255)*(1-alpha/255);
        }
      }else{
        const grey=Math.round(rgba[k]*.2126+rgba[k+1]*.7152+rgba[k+2]*.0722);
        rgba[k]=rgba[k+1]=rgba[k+2]=grey;
      }
    }
  }
  if(mono){
    const d=image.data;
    for(let i=0;i<d.length;i+=4)d[i]=d[i+1]=d[i+2]=Math.round(.2126*d[i]+.7152*d[i+1]+.0722*d[i+2]);
  }
  ctx.putImageData(image,0,0);
  target.fillStyle=light?(mono?'#e6e6e6':'#ece5dc'):(mono?'#161616':'#101722');
  target.fillRect(0,0,canvas.width,canvas.height);
  target.imageSmoothingEnabled=false;
  const [x,y]=topic.centre;
  target.drawImage(tile,Math.round(canvas.width/2-x*scale),Math.round(canvas.height/2-y*scale),f.w*scale,f.h*scale);
}
function show(index,all=false){
  n=index;
  // The three cameras share one world step. Paint before the next
  // projection reuses the frame buffer.
  if(topic.comparison)angles.forEach((angle,i)=>draw(read(n,angle),i));
  else read(n).forEach((f,i)=>{if(all||key!=='orb'||i===2)draw(f,i)});
  slider.value=n;
  $('counter').textContent=n+'번';
  for(const b of $('marks').children)b.setAttribute('aria-pressed',String(!playing&&Number(b.dataset.frame)===n));
}
function fit(){
  const width=Math.min(...canvases.map(c=>c.clientWidth));
  const limit=Math.max(1,Math.min(topic.maxScale,Math.floor(width/topic.width)));
  autoScale=topic.comparison&&matchMedia('(max-width: 880px)').matches?1:limit;
  scale=Math.min(limit,zoom??autoScale);
  $('scale').hidden=limit===1;
  $('scale').textContent=scale===1?limit+'배 확대':'원본 크기';
  $('scale').setAttribute('aria-pressed',String(scale>1));
  $('settings').textContent='시드 '+seed+' · '+scale+'배 · '+topic.start+'~'+topic.end+'번';
  for(const c of canvases){
    c.width=c.clientWidth;
    c.height=key==='orb'?Math.max(112,scale*42):key==='trail'?Math.max(110,scale*44):(topic.height??96)*scale;
    c.style.height=c.height+'px';
  }
  show(n,true);
}
function play(active){
  playing=active;
  origin=n;
  started=performance.now();
  $('play').textContent=active?'일시정지':'재생';
}
function pauseAt(index){
  play(false);
  show(index);
  save();
}
function tick(now){
  if(playing){
    const elapsed=Math.floor(Math.max(0,now-started)*fps*Number($('speed').value)/1000);
    const length=topic.end-topic.start+1;
    const index=topic.start+(origin-topic.start+elapsed)%length;
    if(index!==n)show(index);
  }
  requestAnimationFrame(tick);
}
function syncGlow(){
  $('glow').hidden=!topic.comparison&&key!=='orb';
  $('glow').disabled=mono;
  $('glow').setAttribute('aria-pressed',String(glow&&!mono));
  $('light').setAttribute('aria-pressed',String(light));
  $('mono').setAttribute('aria-pressed',String(mono));
  $('display').textContent='얼음 작화 분석 · '+($('glow').hidden?'색면 분해':(key==='orb'?'오른쪽 ':'')+'가산광 '+(glow&&!mono?'켬':'끔'))+' · 30fps';
}
function save(){
  const q=new URLSearchParams();
  if(seed!==topic.seed||new URLSearchParams(location.search).has('seed'))q.set('seed',seed);
  if(zoom)q.set('zoom',zoom);
  if(light)q.set('backdrop','light');
  if(mono||glow)q.set('mode',mono?'mono':'color');
  if($('speed').value!=='1')q.set('speed',$('speed').value);
  if(!playing)q.set('frame',n);
  history.replaceState(null,'',location.pathname+(q.size?'?'+q:'')+location.hash);
  q.set('id','ice.'+(key==='shatter'?'spikes':key));
  q.set('seed',seed);
  if(!q.has('mode'))q.set('mode','ink');
  q.set('zoom',Math.min(scale,2));
  $('atlas').href='./catalog.html?'+q;
  $('warning').hidden=key!=='block'&&key!=='shatter';
  if(!$('warning').hidden){
    q.delete('id');
    q.set('backdrop',light?'light':'dark');
    q.set('view',key==='block'?'block':'spikes');
    if(key==='shatter'){
      q.set('step','seam');
      q.set('angle',62);
    }
    $('warning').href='./contrast.html?'+q;
    $('warning').textContent=key==='block'?'이전판과 기준작 예고 비교 ↗':'62° 구분선 채택 비교 ↗';
  }
  if(topic.comparison){
    const link=new URL(topic.comparison,location.href);
    link.searchParams.set('seed',seed);
    $('comparison').href=link.href;
  }
}
function openTopic(){
  const id=location.hash.slice(1);
  const q=new URLSearchParams(location.search);
  key=Object.hasOwn(topics,id)?id:'orb';
  topic=topics[key];
  const frame=parseSeed(q.get('frame'),topic.end);
  seed=parseSeed(q.get('seed'))??topic.seed;
  $('seed').value=seed;
  light=q.get('backdrop')==='light';
  mono=q.get('mode')==='mono';
  glow=q.get('mode')==='color';
  zoom=['1','2','3','4','5'].includes(q.get('zoom'))?Number(q.get('zoom')):undefined;
  $('speed').value=['0.5','0.25'].includes(q.get('speed'))?q.get('speed'):'1';
  read=reader();
  for(const a of links){
    if(a.hash==='#'+key)a.setAttribute('aria-current','page');
    else a.removeAttribute('aria-current');
  }
  for(const field of ['title','reading','scope','form','motion','risk'])$(field).textContent=topic[field];
  const labels=topic.comparison?['측면 0°','사선 45°','탑뷰 90°']:topic.labels??['실루엣','흑백','원색'];
  $('comparison').hidden=!topic.comparison;
  $('comparison').textContent=key==='shatter'?'예고 보완 전 시점 비교 ↗':'시점 조절과 비교 ↗';
  if(topic.comparison)$('comparison').href=topic.comparison;
  else $('comparison').removeAttribute('href');
  syncGlow();
  $('pictures').classList.toggle('wide',key==='spikes'||Boolean(topic.comparison));
  $('pictures').classList.toggle('long',key==='trail');
  canvases.forEach((c,i)=>c.previousElementSibling.textContent=labels[i]);
  slider.min=topic.start;
  slider.max=topic.end;
  $('marks').replaceChildren();
  for(const [index,label] of topic.marks){
    const b=document.createElement('button');
    b.textContent=label+' '+index;
    b.dataset.frame=index;
    b.onclick=()=>pauseAt(index);
    $('marks').append(b);
  }
  n=frame==null?topic.marks[0][0]:Math.max(frame,topic.start);
  play(frame==null&&!matchMedia('(prefers-reduced-motion: reduce)').matches);
  fit();
  save();
}
$('play').onclick=()=>{play(!playing);show(n);save()};
$('prev').onclick=()=>pauseAt(n===topic.start?topic.end:n-1);
$('next').onclick=()=>pauseAt(n===topic.end?topic.start:n+1);
$('speed').onchange=()=>{play(playing);save()};
$('seed').oninput=()=>$('seed').setCustomValidity('');
$('seeds').onsubmit=e=>{
  e.preventDefault();
  const value=parseSeed($('seed').value);
  if(value===null){$('seed').setCustomValidity('0부터 4294967295 사이의 정수를 입력하세요.');$('seed').reportValidity();return}
  seed=value;read=reader();play(playing);fit();save();
};
slider.oninput=()=>pauseAt(Number(slider.value));
$('scale').onclick=()=>{
  // Toggling back to the responsive size restores it across phone/desktop.
  const next=scale===1?topic.maxScale:1;
  zoom=scale===autoScale?next:undefined;
  fit();save();
};
for(const id of ['glow','light','mono'])$(id).onclick=()=>{
  if(id==='glow')glow=!glow;
  if(id==='light')light=!light;
  if(id==='mono')mono=!mono;
  syncGlow();show(n,true);save();
};
window.addEventListener('hashchange',openTopic);
openTopic();
new ResizeObserver(fit).observe(canvases[0]);
requestAnimationFrame(tick);
