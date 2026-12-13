import {clearFrame,composite,createFx} from '../../upstream/src/core/fx.js';
import {createPart,createParts,materialSources,materialFrame} from '../../src/effects/material-parts/index.js';
import {splitResults} from './split-data.js';
import {categories} from '../../src/effects/material-parts/catalog.js';

const $=id=>document.getElementById(id);
const sources=new Map(materialSources.map(s=>[s.id,s]));
const modules=new Map();
const ramps={
  aqua:['#142346','#164b82','#00c2b8','#a5ffb2','#ffffff'],
  violet:['#230844','#723fe0','#cf4fda','#ffb6f3','#ffffff'],
  amber:['#32102b','#982c0c','#ed6f14','#ffdc6e','#ffffff']
};
const examples={
  'lightning/lightning-strike':['explosions/big-explosion','wave',23],
  'explosions/big-explosion':['lightning/lightning-strike','bolt',0],
  'fire/fireball':['ice/ice-lance','rings',0],
  'ice/ice-lance':['fire/fireball','embers',0],
  'impacts/hit-spark':['explosions/big-explosion','shell',0]
};
const start={'lightning/lightning-strike':23,'explosions/big-explosion':10,'fire/fireball':14,'ice/ice-lance':6,'impacts/hit-spark':0};
const readInt=(value,def,max,min=0)=>value!==null&&value!==''&&Number.isInteger(+value)&&+value>=min&&+value<=max?+value:def;
const format=n=>n.toLocaleString('ko-KR');
const views=[$('original'),$('mix')].map(canvas=>{
  const ctx=canvas.getContext('2d');
  let image;
  return {
    resize([w,h]){
      canvas.width=w;canvas.height=h;
      canvas.style.setProperty('--size',w+' / '+h);
      image=ctx.createImageData(w,h);
    },
    paint(frame){
      composite(frame,image.data);
      ctx.putImageData(image,0,0);
    }
  };
});

let source,report,options,keys,overlay,original,selected,refFrame,mixFrame,frame=0;
let timer=null,shownSolo=null;
const rows=new Map();
const count=materialSources.reduce((n,s)=>n+s.parts.length,0);
const soloCount=materialSources.reduce((n,s)=>n+s.parts.filter(p=>p.solo).length,0);
$('overview').textContent=materialSources.length+'개 원본 · '+count+'개 재료 · '+soloCount+'개 독립 실행';
for(const [category,title] of Object.entries(categories)){
  const group=document.createElement('optgroup');group.label=title;
  for(const s of materialSources.filter(m=>m.id.startsWith(category+'/')))
    group.append(new Option(s.title+' · '+s.parts.length+'개',s.id));
  $('all-sources').append(group);
}
$('all-sources').onchange=()=>load(sources.get($('all-sources').value));
for(const s of materialSources.slice(0,5)){
  const b=document.createElement('button');
  b.dataset.id=s.id;b.textContent=s.title;
  const total=document.createElement('small');total.textContent=s.parts.length;b.append(total);
  b.onclick=()=>load(s);
  $('tabs').append(b);
}

function stop(){
  cancelAnimationFrame(timer);timer=null;$('play').textContent='재생';
}
function play(){
  if(timer!==null){stop();return;}
  const offset=frame,from=performance.now(),fps=source.meta.fps*Number($('rate').value);
  $('play').textContent='정지';
  function step(now){
    const target=(offset+Math.floor(Math.max(0,now-from)*fps/1000))%report.frames;
    if(target!==frame)paint(target);
    timer=requestAnimationFrame(step);
  }
  timer=requestAnimationFrame(step);
}
function optionsFor(s){
  const ramp=ramps[$('palette').value];
  return {seed:readInt($('seed').value,s.meta.options.seed,999999),...(ramp?{palette:ramp}:{})};
}
// Replay in fixed frame-sized steps, including after a backwards seek. This
// matches both the native 120 Hz subdivisions and the reference frame clock.
function track(build,fps){
  let fx,current=-1;
  return (target,output)=>{
    if(current<0||target<current){fx=build();current=0;}
    while(current<target){fx.update(1/fps);current++;}
    fx.draw(output);
  };
}
function configure(){
  options=optionsFor(source);
  original=track(()=>createFx(modules.get(source.id),options),source.meta.fps);
  configureSelection();
  configureOverlay();
}
function configureSelection(){
  const one=keys.length===1&&source.parts.find(p=>p.key===keys[0]);
  shownSolo=one||null;
  $('libraryLink').href='../../pages/materials.html?'+(one?'part='+encodeURIComponent(source.id+'#'+one.key):'source='+source.id);
  selected=track(()=>one?createPart(source.id,one.key,options):createParts(source.id,options,keys),source.meta.fps);
  for(const [key,{box,solo}] of rows){
    box.checked=keys.includes(key);
    const active=one?.key===key;
    solo.setAttribute('aria-pressed',String(active));
    solo.textContent=active?'전체':'단독';
    solo.setAttribute('aria-label',active?'모든 재료 켜기':box.getAttribute('aria-label')+' 단독 재생');
  }
  $('count').textContent=keys.length+' / '+source.parts.length;
  $('caption').textContent=one?one.label:'선택한 재료 '+keys.length+'개';
}
function configureOverlay(){
  const value=$('extra').value;
  overlay=null;
  $('offset').disabled=!value;
  $('mixInfo').textContent='두 재료의 기준점을 맞춥니다. 현재 원본의 캔버스 밖은 잘립니다.';
  if(!value)return;
  const [id,key]=value.split('#'),s=sources.get(id),p=s.parts.find(v=>v.key===key);
  const offset=readInt($('offset').value,1,report.frames,1)-1;
  const stats=splitResults[id].layers.find(v=>v.key===key);
  overlay={id,key,offset,stats,draw:track(()=>createPart(id,key,optionsFor(s)),s.meta.fps)};
  const first=offset+stats.windows[0][0]+1;
  $('mixInfo').textContent=first>report.frames?'이 재료가 나타나기 전에 원본이 끝납니다. 시작 프레임을 앞당겨 보세요.':
    '기본값 기준 '+first+'프레임부터 표시 · 기준점을 맞추고 원본 캔버스 밖은 잘라냅니다.';
}
function paint(index){
  frame=index;
  original(frame,clearFrame(refFrame));
  selected(frame,clearFrame(mixFrame));
  if(overlay){
    const at=frame-overlay.offset;
    if(at>=0&&at<splitResults[overlay.id].frames)overlay.draw(at,mixFrame);
  }
  let changed=0;
  for(let i=0;i<refFrame.color.length;i++)
    if(refFrame.color[i]!==mixFrame.color[i]||refFrame.light[i]!==mixFrame.light[i])changed++;
  views[0].paint(refFrame);views[1].paint(mixFrame);
  $('compare').textContent=changed?'차이 '+format(changed)+' px':'색상·발광 일치';
  $('compare').classList.toggle('match',!changed);
  $('time').value=frame;
  $('position').textContent=(frame+1)+' / '+report.frames;
  $('parts').style.setProperty('--at',frame/(report.frames-1)*100+'%');
}

function serialize(){
  return {schema:'pixel-studio/material-selection@1',source:source.id,commit:source.commit,parts:keys,options,
    overlay:overlay?{source:overlay.id,key:overlay.key,start:overlay.offset,options:optionsFor(sources.get(overlay.id))}:null,frame};
}
function sync(){
  const query=new URLSearchParams({source:source.id});
  if(keys.length!==source.parts.length)query.set('parts',keys.join(','));
  if(options.seed!==source.meta.options.seed)query.set('seed',options.seed);
  if($('palette').value!=='native')query.set('palette',$('palette').value);
  if(overlay){query.set('extra',$('extra').value);query.set('offset',overlay.offset+1);}
  query.set('frame',frame+1);
  history.replaceState(null,'','?'+query);
}
function seek(index){
  stop();paint(Math.max(0,Math.min(report.frames-1,index)));sync();
}
function choose(next,target=frame){
  keys=next;configureSelection();seek(target);
}
function focusPart(key,peak){
  const active=shownSolo?.key===key;
  choose(active?source.parts.map(p=>p.key):[key],active?frame:peak);
  if(matchMedia('(max-width:880px)').matches)$('title').scrollIntoView({block:'start'});
}
function buildList(){
  $('parts').replaceChildren();rows.clear();
  for(const p of source.parts){
    const info=report.layers.find(l=>l.key===p.key);
    const row=document.createElement('div');
    row.className='layer';row.dataset.key=p.key;row.dataset.mode=p.solo?'solo':'shared';
    const box=document.createElement('input');box.type='checkbox';box.setAttribute('aria-label',p.label);
    box.onchange=()=>choose([...rows].filter(([,r])=>r.box.checked).map(([key])=>key));
    const name=document.createElement('button');name.className='name';name.textContent=p.label;
    name.title=(p.solo?'독립 실행':'계산 공유')+' · 대표 프레임 '+(info.peak+1)+'로 이동';
    name.onclick=()=>{if(!keys.includes(p.key))choose([...keys,p.key],info.peak);else seek(info.peak);};
    const track=document.createElement('div');track.className='track';
    track.title='기본 설정에서 '+info.visible+'프레임 표시';
    for(const [a,b] of info.windows){
      const run=document.createElement('i');
      run.style.left=a/report.frames*100+'%';run.style.width=(b-a+1)/report.frames*100+'%';
      track.append(run);
    }
    const solo=document.createElement('button');solo.className='solo';solo.onclick=()=>focusPart(p.key,info.peak);
    row.append(box,name,track,solo);$('parts').append(row);rows.set(p.key,{box,solo});
  }
  $('parts').scrollTop=0;
  $('extra').replaceChildren(new Option('추가 재료 없음',''));
  for(const s of materialSources){
    if(s===source)continue;
    const group=document.createElement('optgroup');group.label=s.title;
    for(const p of s.parts)group.append(new Option(s.title+' · '+p.label,s.id+'#'+p.key));
    $('extra').append(group);
  }
}
let revision=0;
async function load(next,query=new URLSearchParams()){
  const request=++revision;
  if(!modules.has(next.id)){
    try{modules.set(next.id,await import('../../upstream/src/fx/'+next.id+'.js'));}
    catch{
      if(request===revision){
        $('error').hidden=false;$('error').textContent='원본을 열 수 없습니다. 서버와 원본 파일을 확인하세요.';
        if(source)$('all-sources').value=source.id;
      }
      return;
    }
  }
  if(request!==revision)return;
  stop();$('error').hidden=true;source=next;report=splitResults[source.id];
  const {meta,parts}=source;
  document.title=source.title+' · 원본 재료 분해';
  $('title').textContent=source.title;
  $('dimensions').textContent=meta.size.join(' × ')+' px · '+meta.duration+'초 · '+meta.fps+' FPS';
  $('sourceName').textContent=source.title+' 분해 기록';
  $('sourceLink').href='index.html#'+source.id;
  $('relation').textContent=source.note;
  const solo=parts.filter(p=>p.solo).length;
  const matched=report.layers.reduce((n,l)=>n+l.exact,0);
  $('soloNote').textContent=solo+'개는 다른 재료 계산을 뺀 코드로 '+format(matched)+'프레임을 대조했습니다. 나머지 '+(parts.length-solo)+'개는 원본 계산을 유지한 채 따로 그립니다.';
  $('verified').textContent=report.variants.length+'가지 설정에서 모든 재료를 다시 켰을 때 '+format(report.exact)+'프레임의 색상과 발광이 원본과 일치했습니다. 미리보기는 반복 재생합니다.';
  if(!solo)$('soloNote').textContent='재료 '+parts.length+'개가 원본의 상태와 재생 시간을 공유합니다.';
  $('all-sources').value=source.id;
  for(const b of $('tabs').querySelectorAll('button'))b.setAttribute('aria-pressed',String(b.dataset.id===source.id));
  $('time').max=report.frames-1;
  $('offset').max=report.frames;
  $('offset').value=readInt(query.get('offset'),1,report.frames,1);
  $('seed').value=readInt(query.get('seed'),meta.options.seed,999999);
  $('palette').value=Object.hasOwn(ramps,query.get('palette'))?query.get('palette'):'native';
  const all=parts.map(p=>p.key);
  const requested=query.get('parts')?.split(',');
  keys=requested?all.filter(k=>requested.includes(k)):all;
  if(!keys.length&&query.get('parts'))keys=all;
  buildList();
  if(query.has('extra'))$('extra').value=query.get('extra');
  for(const view of views)view.resize(meta.size);
  refFrame=materialFrame(source.id);mixFrame=materialFrame(source.id);
  configure();
  const representative=shownSolo?report.layers.find(l=>l.key===shownSolo.key).peak:(start[source.id]??report.peak);
  seek(readInt(query.get('frame'),representative+1,report.frames,1)-1);
  if(shownSolo)$('parts').scrollTop=rows.get(shownSolo.key).box.closest('.layer').offsetTop-90;
}

$('all').onclick=()=>choose(source.parts.map(p=>p.key));
$('none').onclick=()=>choose([]);
$('time').oninput=()=>seek(Number($('time').value));
$('prev').onclick=()=>seek(frame-1);
$('next').onclick=()=>seek(frame+1);
$('play').onclick=()=>{play();if(timer===null)sync();};
$('rate').onchange=()=>{if(timer!==null){stop();play();}};
$('reset').onclick=()=>load(source);
$('seed').onchange=$('palette').onchange=()=>{
  $('seed').value=readInt($('seed').value,source.meta.options.seed,999999);
  configure();seek(frame);
};
function add(){
  $('offset').value=readInt($('offset').value,1,report.frames,1);
  configureOverlay();
  if(!overlay){seek(frame);return;}
  const fits=overlay.stats.windows.filter(([a])=>a+overlay.offset<report.frames);
  let target=overlay.offset+overlay.stats.peak;
  if(target>=report.frames)target=fits.length?overlay.offset+fits[0][0]:frame;
  seek(target);
}
$('extra').onchange=$('offset').onchange=add;
$('example').onclick=()=>{
  const [id,key,offset]=examples[source.id]??['impacts/hit-spark','cross',report.peak];
  $('extra').value=id+'#'+key;$('offset').value=offset+1;add();
};
function openSelection(state){
  const s=sources.get(state?.source),invalid=()=>{throw Error('분해 화면에서 저장한 JSON 파일과 원본 버전을 확인해 주세요.');};
  if(!s||state.schema!=='pixel-studio/material-selection@1'||state.commit!==s.commit)invalid();
  const {parts,frame,options,overlay}=state;
  const validFrame=i=>Number.isInteger(i)&&i>=0&&i<splitResults[s.id].frames;
  if(!Array.isArray(parts)||new Set(parts).size!==parts.length||
    !parts.every(k=>s.parts.some(p=>p.key===k))||!validFrame(frame))invalid();
  if(!Number.isInteger(options?.seed)||options.seed<0||options.seed>999999)invalid();
  const palette=options.palette===undefined?'native':Object.keys(ramps).find(k=>
    JSON.stringify(ramps[k])===JSON.stringify(options.palette));
  if(!palette)invalid();
  const query=new URLSearchParams({parts:parts.join(','),frame:frame+1,seed:options.seed,palette});
  if(overlay!==null){
    const other=sources.get(overlay?.source);
    if(!other||other===s||!other.parts.some(p=>p.key===overlay.key)||!validFrame(overlay.start)||
      overlay.options?.seed!==options.seed||JSON.stringify(overlay.options.palette)!==JSON.stringify(options.palette))invalid();
    query.set('extra',other.id+'#'+overlay.key);
    query.set('offset',overlay.start+1);
  }
  return load(s,query);
}
$('open').onclick=()=>$('file').click();
$('file').onchange=async()=>{
  const file=$('file').files[0];if(!file)return;
  try{
    if(file.size>65536)throw Error('선택 파일의 크기가 너무 큽니다.');
    await openSelection(JSON.parse(await file.text()));
  }catch(error){
    $('error').textContent=error instanceof SyntaxError?'JSON 형식을 확인해 주세요.':error.message;
    $('error').hidden=false;
  }finally{$('file').value='';}
};
$('save').onclick=()=>{
  stop();sync();
  const blob=new Blob([JSON.stringify(serialize(),null,2)],{type:'application/json'});
  const a=document.createElement('a');a.href=URL.createObjectURL(blob);
  a.download=source.id.split('/')[1]+'-parts.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),4000);
};
document.addEventListener('visibilitychange',()=>{if(document.hidden)stop();});

try{
  await Promise.all(materialSources.slice(0,5).map(async s=>{
    modules.set(s.id,await import('../../upstream/src/fx/'+s.id+'.js'));
  }));
  const query=new URLSearchParams(location.search);
  await load(sources.get(query.get('source'))??materialSources[0],query);
}catch(error){
  $('error').hidden=false;
  $('error').textContent='재료 분해 화면을 열 수 없습니다. 로컬 서버와 원본 파일을 확인해 주세요. '+error.message;
  throw error;
}
