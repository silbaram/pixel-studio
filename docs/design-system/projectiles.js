import {projectileStudy,elements,endings,stage} from '../../tools/material-research/projectiles.js';
import {previewRoute,fps} from '../../tools/material-research/combinations/forms.js';
import {parseSeed} from '../../src/core/seed.js';
import {composite} from '../../upstream/src/core/fx.js';
import {dummy} from '../../tools/style-scenes/battle.js';
import {selectedShots,shotVersion} from './projectile-model.js';

const $=id=>document.getElementById(id),q=new URLSearchParams(location.search);
const tabs=[...document.querySelectorAll('[data-view]')];
const view=tabs.find(a=>a.dataset.view===q.get('view'))?.dataset.view??'hit';
const names={ice:'얼음',lightning:'번개',hit:'명중',expire:'만료',cancel:'취소',flight:'비행'};
const experiments={recall:['lightning','cancel'],bolt:['lightning','hit'],shatter:['ice','hit'],core:['lightning','hit']};
const study=experiments[view],guide=view==='guide',triple=elements.includes(view);
const ref=Object.hasOwn(selectedShots,q.get('ref'))?q.get('ref'):'lightning.flight';
const [material,role]=ref.split('.');
const flight=view==='flight'||guide&&role==='flight';
const factors=view==='bolt'||view==='shatter',mixCancel=view==='cancel'&&q.get('step')==='second';
const columns=guide?[[material,flight?'hit':role]]:study?[study,study]:
  triple?endings.map(end=>[view,end]):elements.map(m=>[m,flight?'hit':view]);
const factor=$('factor');
for(const [id,shot] of Object.entries(selectedShots)){
  $('ref').append(new Option(names[id.split('.')[0]]+' · '+shot.title+' '+(shotVersion(id)==='second'?'2차':'1차'),id));
}
$('ref').value=ref;
$('ref').hidden=!guide;
factor.hidden=!factors;
if(factors){
  factor.options[2].textContent=view==='bolt'?'가지 방향만 변경':'꼬리만 서리로 분산';
  factor.options[3].textContent=view==='bolt'?'빛 완화 후 가지 변경':'빛 완화 후 서리 추가';
  if([...factor.options].some(o=>o.value===q.get('factor')))factor.value=q.get('factor');
}
$('iceCancel').hidden=view!=='recall'&&!mixCancel;
if(mixCancel)$('iceCancel').textContent='취소 1차끼리 대조 ↗';
document.querySelector('main').classList.toggle('solo',guide);
function version(index){
  if(guide)return shotVersion(ref);
  if(view==='core')return index?'core':'second';
  if(mixCancel&&index===0)return 'second';
  if(!study)return 'first';
  if(!index)return factor.value==='after'?'glow':'first';
  return ['glow','shape'].includes(factor.value)?factor.value:'second';
}
function status(m,end,v){
  if(v==='glow')return '빛만 완화';
  if(v==='shape')return view==='bolt'?'가지만 변경':'서리만 변경';
  if(v==='core')return '중심광 보완 · 비교용';
  const id=m+'.'+(flight?'flight':end);
  const label=v==='second'?'2차':'1차';
  return selectedShots[id]&&shotVersion(id)===v?label+' · 기준작':label;
}
const notes={
  guide:selectedShots[ref].purpose,
  core:'왼쪽은 채택한 2차, 오른쪽은 중심광만 더한 비교안입니다. +1에서 어두운 배경의 중심을 보고, 밝은 배경에 표적을 켜 무늬가 남는지 확인하세요.',
  recall:'두 장과 세 장의 회수를 비교합니다. 신호 +1에 머리와 꼬리가 함께 줄어드는지 보세요.',
  bolt:'빛 번짐은 처음 세 장, 가지 방향은 재점등까지 바꿉니다. +1과 +5·+9에서 표적과 타격을 대조하세요.',
  shatter:'처음 두 장의 빛과 깨진 뒤 +2~5의 꼬리를 비교합니다. 잔상만 보면 서리가 흩어지는 시점이 보입니다.',
  hit:'구체 앞쪽 접촉점에서 시작합니다. 번개의 5·9장 뒤 재점등과 얼음 파편이 갈라지는 방향을 보세요.',
  expire:'타격 없이 전류가 가늘어지고 결정이 앞으로 조금 더 나아가며 흩어집니다.',
  cancel:mixCancel?'번개 2차는 세 장, 얼음 기준작은 네 장에 거둡니다.':'번개는 두 장, 얼음은 네 장에 구체와 잔상을 함께 안으로 거둡니다.',
  flight:'신호 직전까지 반복합니다. 굽이의 16번과 24번에서 구체 뒤의 꺾임과 결정면을 보세요.',
  lightning:'한 지점에서 다시 튀는 전류, 줄어드는 전하, 즉시 거둬지는 꼬리를 비교하세요.',
  ice:'명중의 빠른 파쇄, 만료의 느린 분리, 취소의 안쪽 수축을 비교하세요.'
};
const controls=['route','mode','backdrop','speed','zoom','layer','range'];
for(const id of controls){
  const select=$(id);
  if([...select.options].some(o=>o.value===q.get(id)))select.value=q.get(id);
}
const route=()=>$('route').value;
const signal=$('signal'),frame=$('frame');
signal.max=previewRoute(route()).stop;
signal.value=parseSeed(q.get('signal'),+signal.max)||signal.max;
let seed=parseSeed(q.get('seed'))??53,playing,n,start,origin,studies;
$('seed').value=seed;
$('repeat').checked=q.get('repeat')!=='0';
$('target').checked=q.get('target')==='1';
$('range').disabled=flight;
if(flight)$('range').value='full';
$('reading').textContent=notes[view];
document.querySelector('main').classList.toggle('triple',triple);
const panes=columns.map(([m,end])=>{
  const figure=document.createElement('figure'),caption=document.createElement('figcaption');
  const label=document.createElement('b'),detail=document.createElement('span');
  label.textContent=names[m]+(flight?' · 비행':' · '+names[end]);
  caption.append(label,detail);
  const box=document.createElement('div'),canvas=document.createElement('canvas');
  canvas.width=stage.width;canvas.height=stage.height;
  canvas.setAttribute('aria-label',label.textContent);
  box.append(canvas);figure.append(caption,box);$('panels').append(figure);
  const ctx=canvas.getContext('2d');
  return {m,end,label,detail,canvas,box,ctx,img:ctx.createImageData(stage.width,stage.height)};
});
function setup(){
  studies=new Map();
  for(const [m] of columns){
    if(!studies.has(m))studies.set(m,projectileStudy(m,seed,route(),+signal.value));
  }
  $('when').textContent=signal.value+'번';
}
function save(){
  const args=new URLSearchParams({view,seed,signal:signal.value});
  for(const id of controls)args.set(id,$(id).value);
  if($('target').checked)args.set('target',1);
  if(!$('repeat').checked)args.set('repeat',0);
  if(!playing)args.set('frame',n);
  const here=new URLSearchParams(args);
  if(guide)here.set('ref',ref);
  if(factors)here.set('factor',factor.value);
  if(mixCancel)here.set('step','second');
  history.replaceState(null,'','?'+here);
  const atlas=new URL('./catalog.html',location.href);
  if(guide){
    atlas.searchParams.set('id',ref);
    for(const k of ['seed','frame','route','mode','zoom','speed','backdrop','repeat'])
      if(args.has(k))atlas.searchParams.set(k,args.get(k));
    if(signal.value!==signal.max)atlas.searchParams.set('signal',signal.value);
    if(args.get('layer')==='trail')atlas.searchParams.set('layer','wake');
  }
  $('atlas').href=atlas.href;
  $('atlas').textContent=guide?'기준작 35종 · '+names[material]+' '+names[role]:'기준작 35종';
  $('related').replaceChildren();
  const ids=guide?[material+'.orb',material+'.trail']:columns.map(([m,end])=>m+'.'+(flight?'flight':end))
    .filter(id=>selectedShots[id]);
  for(const id of new Set(ids)){
    const [m,k]=id.split('.'),a=document.createElement('a');
    a.textContent=names[m]+' '+({orb:'구체',trail:'잔상'}[k]??names[k])+' 기준작 ↗';
    a.href=guide?'./catalog.html?id='+id+'&seed='+seed:'?'+new URLSearchParams({...Object.fromEntries(args),view:'guide',ref:id});
    $('related').append(a);
  }
  if(view==='core'||view==='bolt'){
    const a=document.createElement('a');
    a.textContent=view==='core'?'1차와 2차 · 요소별 비교 ↗':'2차와 중심광 보완 비교 ↗';
    a.href='?'+new URLSearchParams({...Object.fromEntries(args),view:view==='core'?'bolt':'core'});
    $('related').append(a);
  }
  $('iceCancel').href='?'+new URLSearchParams({...Object.fromEntries(args),view:'cancel',...(!mixCancel?{step:'second'}:{})});
  for(const a of tabs){
    const other=a.dataset.view;
    if(other===view)a.setAttribute('aria-current','page');
    const next=new URLSearchParams(args);
    next.set('view',other);
    if(other==='guide')next.set('ref',guide?ref:ids[0]??columns[0][0]+'.flight');
    if((other==='flight'||next.get('ref')?.endsWith('.flight'))&&!playing&&n>=+signal.value)
      next.set('frame',+signal.value-1);
    if(other===view){a.href='?'+here;continue}
    a.href='?'+next;
  }
}
function size(){
  const zoom=+$('zoom').value;
  for(const {canvas} of panes){
    canvas.style.width=stage.width*zoom+'px';
    canvas.style.maxWidth=zoom===1?'100%':'none';
  }
  $('scale').textContent=(panes[0].canvas.clientWidth<stage.width?'너비 맞춤':zoom+'배')+' · 30fps · '+
    frame.min+'~'+frame.max+'번';
}
function paint(){
  const age=n-Number(signal.value),layer=$('layer').value;
  const light=$('backdrop').value==='light',mode=$('mode').value,mono=mode==='mono';
  const paper=light?(mono?'#e6e6e6':'#ece5dc'):(mono?'#161616':'#101722');
  $('panels').style.setProperty('--bg',paper);
  const bg=light?(mono?0xe6e6e6:0xdce5ec):(mono?0x161616:0x221710);
  $('target').disabled=layer==='trail';
  for(const [index,{m,end,label,canvas,ctx,img,box,detail}] of panes.entries()){
    const v=version(index);
    const title=names[m]+' '+names[flight?'flight':end]+' · '+status(m,end,v);
    if(label.textContent!==title){label.textContent=title;canvas.setAttribute('aria-label',title)}
    const study=studies.get(m),f=study.read(n,end,layer,v);
    let base=bg;
    if($('target').checked&&layer!=='trail'){
      ctx.fillStyle=paper;ctx.fillRect(0,0,f.w,f.h);
      dummy(ctx,study.target.x,study.target.y);
      base=new Uint32Array(ctx.getImageData(0,0,f.w,f.h).data.buffer);
    }
    const d=img.data;
    composite(f,d,base,Number(mode==='color'));
    if(mono)for(let i=0;i<d.length;i+=4)d[i]=d[i+1]=d[i+2]=Math.round(.2126*d[i]+.7152*d[i+1]+.0722*d[i+2]);
    ctx.putImageData(img,0,0);
    const done=age>=0&&!f.color.some(c=>c>>>24)&&(mode!=='color'||!f.light.some(l=>l&0xffffff));
    detail.textContent=age<0?'비행 중':done?'소멸 완료':
      age===0?'신호 도착':'신호 +'+age;
    if($('zoom').value==='2'){
      const anchor=study.events.hit.samples[Math.min(n,study.stop)];
      box.scrollLeft=2*(anchor.x-18)-box.clientWidth/2;
    }
  }
  frame.value=n;
  $('counter').textContent=n+'번 · '+(age<0?'신호 '+age:age===0?'신호':'신호 +'+age);
  for(const b of $('marks').children)b.setAttribute('aria-pressed',String(!playing&&+b.dataset.frame===n));
}
function bounds(){
  const at=+signal.value,focus=$('range').value==='focus';
  frame.min=focus?Math.max(0,at-6):0;
  frame.max=flight?at-1:focus?at+14:studies.get(columns[0][0]).length-1;
  const marks=new Map([[+frame.min,'처음']]);
  if(route()==='bend')for(const j of [16,24])if(j<at)marks.set(j,'굽이');
  marks.set(at-1,'직전');
  if(!flight)for(const j of [0,1,3,5,9,14,22])marks.set(at+j,j?'+'+j:'신호');
  $('marks').replaceChildren();
  for(const [i,name] of marks){
    if(i<+frame.min||i>+frame.max)continue;
    const b=document.createElement('button');
    b.dataset.frame=i;b.textContent=name+' · '+i;
    b.onclick=()=>seek(i);
    $('marks').append(b);
  }
  size();
}
function seek(i,active=false){
  n=origin=i>=+frame.min&&i<=+frame.max?i:+frame.min;
  playing=active;
  $('play').textContent=playing?'일시정지':n===+frame.max?'처음부터':'재생';
  $('message').textContent='';
  paint();save();start=performance.now();
}
function tick(now){
  if(playing){
    const lo=+frame.min,hi=+frame.max;
    const t=origin+Math.floor(Math.max(0,now-start)*fps*Number($('speed').value)/1000);
    const index=lo+(t-lo)%(hi-lo+1);
    if(t>=hi&&!$('repeat').checked)seek(hi);
    else if(n!==index){n=index;paint()}
  }
  requestAnimationFrame(tick);
}
function changeStop(){
  const d=n-studies.get(columns[0][0]).stop;
  setup();bounds();seek(+signal.value+d,playing);
}
signal.oninput=changeStop;
$('ref').onchange=()=>{
  const url=new URL(location.href);
  url.searchParams.set('ref',$('ref').value);
  if($('ref').value.endsWith('.flight')&&!playing&&n>=+signal.value)url.searchParams.set('frame',+signal.value-1);
  location.assign(url);
};
factor.onchange=()=>seek(n,playing);
$('last').onclick=()=>{signal.value=signal.max;changeStop()};
$('route').onchange=()=>{signal.max=previewRoute(route()).stop;signal.value=signal.max;changeStop()};
$('seeds').onsubmit=e=>{
  e.preventDefault();
  const next=parseSeed($('seed').value);
  if(next===null){
    $('seed').setCustomValidity('0부터 4294967295까지 정수로 입력하세요.');$('seed').reportValidity();return;
  }
  seed=next;setup();seek(n,playing);
};
$('seed').oninput=()=>$('seed').setCustomValidity('');
$('play').onclick=()=>seek(!playing&&n===+frame.max?+frame.min:n,!playing);
frame.oninput=()=>seek(+frame.value);
$('prev').onclick=()=>seek(n===+frame.min?+frame.max:n-1);
$('next').onclick=()=>seek(n===+frame.max?+frame.min:n+1);
$('range').onchange=()=>{bounds();seek(+frame.min,true)};
for(const id of ['mode','backdrop','zoom','speed','layer','target','repeat']){
  $(id).onchange=()=>{if(id==='zoom')size();seek(n,playing)};
}
$('copy').onclick=async()=>{
  seek(n);
  try{await navigator.clipboard.writeText(location.href);$('message').textContent='복사했습니다.'}
  catch{$('message').textContent='주소 표시줄에서 현재 장 링크를 복사하세요.'}
};
setup();bounds();
const requested=parseSeed(q.get('frame'),+frame.max);
seek(requested??+frame.min,requested===null&&!matchMedia('(prefers-reduced-motion: reduce)').matches);
window.addEventListener('resize',size);
requestAnimationFrame(tick);
