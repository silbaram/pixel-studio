import {composite} from '../../upstream/src/core/fx.js';
import {parseSeed} from '../../src/core/seed.js';
import {dummy} from '../../tools/style-scenes/battle.js';
import {fps,previewRoute} from '../../tools/material-research/combinations/forms.js';
import {names,catalog,sample,combinations,unchanged} from './catalog-model.js';

import {thumbnail} from './catalog-art.js';

const $=id=>document.getElementById(id);
const stage=$('scene'),other=$('other'),tile=document.createElement('canvas'),ink=tile.getContext('2d');
const options=['mode','backdrop','speed','zoom'];
const initial=new URLSearchParams(location.search);
let seed=parseSeed(initial.get('seed'))??53;
let entry,clip,n,playing,started,first,signal,peer,otherClip;
let total,frameMark;
const projects=()=>entry.projectile||peer?.projectile;
const entries=Object.values(catalog);
const entriesFor=group=>entries.filter(item=>item.group===group);
const href=(path,params={})=>{
  const u=new URL(path,location.href);
  for(const [key,value] of Object.entries(params))u.searchParams.set(key,value);
  return u.href;
};
function anchor(text,path){
  const a=document.createElement('a');
  a.textContent=text;
  if(path)a.href=path;
  return a;
}
function reference(id,title){
  const a=anchor(title);
  a.dataset.ref=id;
  return a;
}
for(const [group,name] of Object.entries(names)){
  const groupItems=entriesFor(group);
  const a=reference(groupItems[0].id,name);
  a.dataset.group=group;
  const count=document.createElement('small');
  count.textContent=groupItems.length;
  a.append(count,thumbnail(groupItems[0],true));
  $('groups').append(a);
  const options=document.createElement('optgroup');
  options.label=name;
  for(const item of groupItems)options.append(new Option(item.title+' · '+item.version,item.id));
  $('picker').append(options);
}
for(const select of [$('choiceA'),$('choiceB')]){
  for(const group of $('picker').children){
    const copy=group.cloneNode(true);
    for(const o of copy.children)o.textContent=group.label+' · '+catalog[o.value].title;
    select.append(copy);
  }
}
for(const pair of combinations){
  const tr=$('pairs').insertRow();
  tr.dataset.fire=pair.fire;
  const id='smoke.'+pair.smoke;
  tr.insertCell().append(reference('fire.'+pair.fire,pair.title+' ↗'));
  tr.insertCell().append(reference(id,catalog[id].title+' '+catalog[id].version+' ↗'));
  tr.insertCell().textContent=pair.rule;
  const link=anchor('당시와 비교 ↗');
  link.dataset.compare=pair.smoke;
  tr.insertCell().append(link);
}
const keep=$('keep').querySelector('span');
for(const key of unchanged){
  if(keep.childNodes.length)keep.append(' · ');
  const id='fire.'+key;
  keep.append(reference(id,key==='repeat'?'연사용 24장':catalog[id].title));
}

function settings(){
  const params={seed};
  if(projects()){
    params.route=$('route').value;
    if(signal)params.signal=signal;
  }
  for(const id of options)params[id]=$(id).value;
  return params;
}
function current(at){
  const q=new URLSearchParams({id:entry.id,...settings()});
  if(peer)q.set('vs',peer.id);
  if(at!==undefined)q.set('frame',at);
  if(!$('repeat').checked)q.set('repeat','0');
  if($('isolate').checked)q.set('layer',entry.group==='smoke'?'smoke':'wake');
  return '?'+q;
}
function detail(path){
  const u=new URL(path,location.href);
  const p=u.searchParams;
  const file=u.pathname.split('/').pop();
  p.set('seed',seed);
  const display={...settings()};
  if(display.zoom==='4')display.zoom='2'; // Study pages support 1× and 2×.
  if(file==='projectiles.html'){
    for(const [k,v] of Object.entries(display))p.set(k,v);
    if(!playing)p.set('frame',n);
    if(!$('repeat').checked)p.set('repeat',0);
    if($('isolate').checked)p.set('layer','trail');
  }
  if(['materials.html','fire-guide.html','ice-guide.html','smoke-study.html'].includes(file)){
    for(const id of options)p.set(file==='materials.html'&&id==='backdrop'?'bg':id,display[id]);
    if(!playing)p.set('frame',n);
    if($('isolate').checked)p.set('layer',entry.group==='smoke'?'smoke':'wake');
  }
  return u.href;
}
function roleLink(id,condition){
  return '?'+new URLSearchParams({id,...condition})+'#viewer';
}
function sync(){
  const {key,group,id}=entry;
  history.replaceState(null,'',current(playing?undefined:n)+location.hash);
  const condition=settings();
  if(condition.zoom==='4')condition.zoom='2';
  if(!$('repeat').checked)condition.repeat=0;
  for(const a of document.querySelectorAll('[data-ref]')){
    const link={...condition};
    if(a.closest('#items,#groups')){
      link.zoom=$('zoom').value;
      if(peer&&peer.id!==a.dataset.ref)link.vs=peer.id;
    }
    a.href=roleLink(a.dataset.ref,link);
  }
  for(const pair of combinations){
    const a=$('pairs').querySelector('[data-compare="'+pair.smoke+'"]');
    a.href=href('smoke-study.html',{view:pair.smoke,step:pair.step,...condition});
  }
  const links=[anchor('상세 가이드 ↗',detail(entry.guide)),anchor('시안 비교 ↗',detail(entry.compare))];
  const contrast={'lightning.orb':'orb','ice.spikes':'spikes','ice.block':'block','fire.floor':'floor'}[id];
  if(contrast){
    const params={view:contrast,...condition};
    if(!playing)params.frame=n;
    let label='이전판과 현행 기준작 ↗';
    if(contrast==='spikes'){
      params.step='adopted';
      params.angle=45;
    }else if(contrast==='floor'){
      params.step='second';
      label='불결 1차와 기준작 ↗';
    }
    links.push(anchor(label,href('contrast.html',params)));
    if(contrast==='spikes'){
      links.push(anchor('62° 구분선 채택 비교 ↗',href('contrast.html',{...params,step:'seam',angle:62})));
    }
  }
  const combined=combinations.find(c=>
    (group==='fire'&&c.fire===(key==='contact'?'single':key))||(group==='smoke'&&c.smoke===key));
  if(combined){
    const params={view:combined.smoke,step:combined.step,...condition};
    // The shot includes flight. Smoke frame zero is the moment of contact.
    if(!playing){
      const offset=group==='fire'&&combined.smoke==='burst'?36:0;
      if(combined.smoke!=='burst'||(n>=offset&&n-offset<60))params.frame=n-offset;
    }
    links.push(anchor('불과 연기 비교 ↗',href('smoke-study.html',params)),anchor('결합표 ↓','#combine'));
  }
  if(id==='ice.spikes')links.push(anchor('가시 5차 분해 ↗',detail('ice-guide.html#spikes')));
  if(id==='fire.cool')links.push(anchor('만료의 잔열 ↗',detail('fire-guide.html?view=drift')));
  if(id==='fire.drift')links.push(anchor('잔상만 보기 ↗',detail('fire-guide.html?view=cool&layer=wake')));
  if(id==='smoke.trail')links.push(anchor('충돌 후 감속 실험 ↗',detail('smoke-study.html?view=trail&step=reactive')));
  if(group==='ice'||group==='lightning'){
    links.push(anchor('세 종료 1차 ↗',href('projectiles.html',{view:group,...condition})));
    if(entry.projectile){
      for(const k of ['orb','trail'])links.push(anchor(catalog[group+'.'+k].title+' 기준작',roleLink(group+'.'+k,condition)));
    }else links.push(anchor('비행 기준작',roleLink(group+'.flight',condition)));
    if(group==='lightning'){
      if(key!=='hit')links.push(anchor('투사체 명중 기준작',roleLink('lightning.hit',condition)));
      links.push(anchor('명중 중심광 비교 ↗',key==='hit'?detail('projectiles.html?view=core'):href('projectiles.html',{view:'core',...condition})));
      if(key!=='hit')links.push(anchor('명중 1·2차 ↗',href('projectiles.html',{view:'bolt',...condition})));
      if(key!=='cancel')links.push(anchor('취소 2차 채택 비교 ↗',href('projectiles.html',{view:'recall',...condition})));
    }else if(key!=='hit')links.push(anchor('명중 2차 채택 비교 ↗',href('projectiles.html',{view:'shatter',...condition})));
  }
  $('links').replaceChildren(...links);
}
function size(){
  const zoom=+$('zoom').value;
  for(const canvas of peer?[stage,other]:[stage]){
    const surface=canvas.parentElement;
    canvas.style.width=canvas.width*zoom+'px';
    surface.classList.toggle('zoom',zoom>1);
    surface.scrollLeft=(surface.scrollWidth-surface.clientWidth)/2;
    surface.scrollTop=(surface.scrollHeight-surface.clientHeight)/2;
  }
  $('info').textContent=(stage.clientWidth<stage.width?'너비 맞춤':zoom+'배')+' · '+fps+' fps · '+total+'장';
}
function render(canvas,source){
  const f=source.read(n),ctx=canvas.getContext('2d');
  const width=source.x?536:f.w,height=source.height??f.h;
  if(canvas.width!==width||canvas.height!==height){canvas.width=width;canvas.height=height}
  if(tile.width!==f.w||tile.height!==f.h){tile.width=f.w;tile.height=f.h}
  const mono=$('mode').value==='mono',light=$('backdrop').value==='light';
  let bg=light?(mono?0xe6e6e6:0xdce5ec):(mono?0x161616:0x221710);
  ctx.fillStyle=light?(mono?'#e6e6e6':'#ece5dc'):(mono?'#161616':'#101722');
  canvas.parentElement.style.background=ctx.fillStyle;
  ctx.fillRect(0,0,width,height);
  if(source.target){
    ink.fillStyle=ctx.fillStyle;
    ink.fillRect(0,0,f.w,f.h);
    const {x,y}=source.target;
    dummy(ink,x??source.target[0],y??source.target[1]);
    bg=new Uint32Array(ink.getImageData(0,0,f.w,f.h).data.buffer);
  }
  const img=ink.createImageData(f.w,f.h),d=img.data;
  composite(f,d,bg,Number($('mode').value==='color'));
  if(mono)for(let i=0;i<d.length;i+=4)d[i]=d[i+1]=d[i+2]=Math.round(.2126*d[i]+.7152*d[i+1]+.0722*d[i+2]);
  ink.putImageData(img,0,0);
  ctx.drawImage(tile,Math.round((width-f.w)/2+(source.x?.(n)??0)),Math.round((height-f.h)/2+(source.y?.(n)??0)));
}

function draw(){
  render(stage,clip);
  if(peer)render(other,otherClip);
  $('frame').value=n;
  $('frame').style.setProperty('--played',(100*n/(total-1))+'%');
  $('counter').textContent=n+' / '+(total-1)+'장';
}
function seek(frame,active=false){
  n=first=frame;
  playing=active;
  $('message').textContent='';
  $('play').textContent=active?'일시정지':n===total-1?'다시 재생':'재생';
  $('play').classList.toggle('active',playing);
  draw();
  sync();
  started=performance.now();
}
function start(frame,active){
  const alone=$('isolate').checked,route=$('route').value;
  clip=sample(entry.id,seed,{wake:alone,only:alone,route,signal});
  otherClip=peer?sample(peer.id,seed,{route,signal}):null;
  // Compare only the shared interval. No stretching, looping early or empty tails.
  total=peer?Math.min(clip.length,otherClip.length):clip.length;
  $('frame').max=total-1;
  frameMark=entry.projectile?clip.mark:entry.mark;
  const outOfRange=frameMark>=total;
  $('focus').hidden=$('tick').hidden=outOfRange;
  $('focus').textContent=frameMark+'번 보기';
  $('tick').style.setProperty('--pos',(100*frameMark/(total-1))+'%');
  if(peer)$('duoNote').textContent='같은 시드로 두 기준작의 공통 구간 0~'+(total-1)+'번을 재생합니다. 아래 가이드는 왼쪽 기준작을 따릅니다.';
  $('scope').textContent=entry.projectile
    ?(entry.key==='flight'?clip.stop+'번 신호 직전까지 비행합니다.':clip.stop+'번에 신호가 도착합니다.')+
      ' 상세 가이드에서 신호를 앞당기거나 잔상만 볼 수 있습니다.'
    :conditions[entry.group];
  seek(frame<total?frame:outOfRange?total-1:frameMark,active);
  size();
}
const conditions={
  lightning:'구체·잔상·공중 폭발과 투사체 비행·명중·만료·취소가 기준작입니다. 투사체 명중은 표적 쪽의 빛과 가지를 줄인 2차입니다.',
  ice:'가시·지면 폭발·블록은 45°입니다. 상세 가이드에서 0°·45°·90°를 함께 봅니다.',
  fire:'불 기준작 선정 당시의 합성입니다. 새 효과를 만들 때의 연기는 아래 결합표를 따릅니다.',
  smoke:'새로 만들 때 쓰는 연기 기준작입니다. 합성에서 표적과 잔열을 보고 연기만 보기로 분리와 소멸을 확인합니다.'
};

function listing(){
  const clean=s=>s.toLowerCase().replace(/\s/g,'');
  const query=clean($('search').value);
  const found=query?entries.filter(e=>clean(names[e.group]+e.title+' '+e.id+' '+e.version).includes(query)):entriesFor(entry.group);
  $('listTitle').textContent=query?'검색 결과':names[entry.group]+' 기준작';
  $('resultCount').textContent=found.length+'종';
  $('empty').hidden=!!found.length;
  $('items').replaceChildren();
  $('items').parentElement.classList.toggle('filtered',!!query);
  for(const item of found){
    const a=reference(item.id,''),label=document.createElement('span'),v=document.createElement('small');
    a.href=roleLink(item.id,settings());
    if(item.id===entry.id)a.setAttribute('aria-current','page');
    label.textContent=(query?names[item.group]+' · ':'')+item.title;
    v.textContent=item.version;
    label.append(v);
    a.append(thumbnail(item),label);
    $('items').append(a);
  }
  const selected=$('items').querySelector('[aria-current]');
  $('items').scrollTop=selected&&!query?Math.max(0,selected.offsetTop-$('items').clientHeight+selected.offsetHeight+10):0;
}
function configurePair(){
  const dual=!!peer;
  $('compare').setAttribute('aria-pressed',dual);
  $('compare').querySelector('span').textContent=dual?'비교 닫기':'나란히 비교';
  $('duo').hidden=$('duoNote').hidden=other.parentElement.hidden=!dual;
  $('route').hidden=!projects();
  $('isolate').parentElement.hidden=dual||!(entry.group==='smoke'||entry.id==='fire.cool'||entry.projectile);
  if(dual){
    $('choiceA').value=entry.id;
    $('choiceB').value=peer.id;
    other.setAttribute('aria-label',names[peer.group]+' '+peer.title);
  }
}
function open(){
  const q=new URLSearchParams(location.search);
  const id=q.get('id'),vs=q.get('vs');
  entry=Object.hasOwn(catalog,id)?catalog[id]:catalog['lightning.orb'];
  peer=Object.hasOwn(catalog,vs)&&vs!==entry.id?catalog[vs]:null;
  seed=parseSeed(q.get('seed'))??53;
  $('seed').value=seed;
  $('seed').setCustomValidity('');
  for(const id of options){
    $(id).value=q.get(id);
    if($(id).selectedIndex<0)$(id).selectedIndex=0;
  }
  if(!q.size&&innerWidth>=375)$('zoom').value='4';
  $('repeat').checked=q.get('repeat')!=='0';
  const smoke=entry.group==='smoke';
  $('route').value=q.get('route')==='bend'?'bend':'normal';
  signal=projects()?parseSeed(q.get('signal'),previewRoute($('route').value).stop)||undefined:undefined;
  configurePair();
  $('layer').textContent=smoke?'연기만 보기':'잔상만 보기';
  $('isolate').checked=!$('isolate').parentElement.hidden&&q.get('layer')===(smoke?'smoke':'wake');
  document.body.dataset.group=entry.group;
  for(const a of $('groups').children){
    if(a.dataset.group===entry.group)a.setAttribute('aria-current','page');
    else a.removeAttribute('aria-current');
  }
  listing();
  $('picker').value=entry.id;
  stage.setAttribute('aria-label',names[entry.group]+' '+entry.title);
  $('title').textContent=names[entry.group]+' · '+entry.title;
  $('version').textContent=entry.version+' 기준작';
  $('purpose').textContent=entry.purpose;
  const frame=parseSeed(q.get('frame'));
  start(frame??0,frame==null);
}

function navigate(a,b,at){
  const params={...settings(),route:$('route').value};
  if(b)params.vs=b;
  if(at!=null)params.frame=at;
  if(!$('repeat').checked)params.repeat=0;
  // The 4× close-up suits small stationary orbs. Fit moving shots back into view.
  if(params.zoom==='4'){
    if([a,b].some(id=>id&&catalog[id].key!=='orb'))params.zoom='1';
    else if(b&&innerWidth<560)params.zoom='2';
  }
  history.pushState(null,'',roleLink(a,params));
  open();
}
function choose(id){
  const right=peer?.id===id?entry.id:peer?.id;
  navigate(id,right,playing?null:n);
}
$('picker').onchange=() => choose($('picker').value);
$('choiceA').onchange=() => choose($('choiceA').value);
$('choiceB').onchange=() => {
  if($('choiceB').value===entry.id)$('swap').click();
  else navigate(entry.id,$('choiceB').value,playing?null:n);
};
$('swap').onclick=()=>navigate(peer.id,entry.id,playing?null:n);
$('compare').onclick=()=>{
  const match=entries.find(e=>e.group!==entry.group&&e.key===entry.key)
    ??entriesFor(entry.group).find(e=>e.id!==entry.id);
  navigate(entry.id,peer?null:match.id,playing?null:n);
};
for(const menu of [$('items'),$('groups')]){
  menu.onclick=e=>{
    const a=e.target.closest('[data-ref]');
    if(!a||e.ctrlKey||e.metaKey||e.altKey||e.shiftKey||e.button)return;
    e.preventDefault();
    if(menu===$('groups')||matchMedia('(max-width: 820px)').matches)$('search').value='';
    choose(a.dataset.ref);
    if(menu===$('items')){
      if(matchMedia('(max-width:820px)').matches)$('picker').focus({preventScroll:true});
      else $('items').querySelector('[aria-current]')?.focus({preventScroll:true});
    }
  };
}
$('search').oninput=listing;
$('search').onkeydown=e=>{
  if(e.isComposing)return;
  if(e.key==='Enter')$('items').querySelector('a')?.click();
  if(e.key==='Escape')$('reset').click();
};
$('reset').onclick=()=>{$('search').value='';listing();$('search').focus()};
addEventListener('popstate',()=>{if(current(playing?undefined:n)!==location.search)open()});
$('shortcuts').onclick=()=>$('help').showModal();
const resources=$('resources');
document.addEventListener('click',e=>{
  if(!resources.contains(e.target)||e.target.closest('a'))resources.open=false;
});
const viewer=document.querySelector('.viewer');
$('expand').onclick=()=>{
  const active=document.body.classList.toggle('wide');
  $('expand').setAttribute('aria-pressed',active);
  $('expand').setAttribute('aria-label',active?'넓게 보기 닫기':'넓게 보기');
  $('expand').title=active?'넓게 보기 닫기 (Esc)':'넓게 보기 (F)';
  for(const node of document.querySelectorAll('header,.intro,#groups,.rail,.use,footer'))node.inert=active;
  viewer.scrollTop=0;
  size();
};
document.addEventListener('keydown',e=>{
  if(e.metaKey||e.altKey||e.ctrlKey||e.isComposing||$('help').open)return;
  if(e.key==='Escape'){
    if(resources.open)resources.open=false;
    else if(document.body.classList.contains('wide'))$('expand').click();
    return;
  }
  if(e.target.closest('input,select,textarea,[contenteditable]'))return;
  if(e.key==='/'&&!document.body.classList.contains('wide')){
    e.preventDefault();$('search').focus();$('search').select();
  }
  if(e.key.toLowerCase()==='f'&&!e.repeat){
    $('expand').click();$('expand').focus({preventScroll:true});
  }
  if(e.code==='Space'&&!e.target.closest('button,summary')){e.preventDefault();$('play').click()}
  if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
    e.preventDefault();
    $(e.key==='ArrowLeft'?'prev':'next').click();
  }
});
$('seeds').onsubmit=e=>{
  e.preventDefault();
  const next=parseSeed($('seed').value);
  if(next==null){$('seed').setCustomValidity('0부터 4294967295 사이의 정수를 입력하세요.');$('seed').reportValidity();return}
  seed=next;
  start(n,playing);
};
$('seed').oninput=()=>$('seed').setCustomValidity('');
$('isolate').onchange=()=>start(n,playing);
$('route').onchange=()=>{signal=undefined;start(0,playing)};
for(const id of [...options,'repeat'])$(id).onchange=()=>{seek(n,playing);size()};
$('focus').onclick=()=>seek(frameMark);
$('frame').oninput=()=>seek(+$('frame').value);
$('restart').onclick=()=>seek(0,true);
$('play').onclick=()=>seek(!playing&&n===total-1?0:n,!playing);
$('prev').onclick=()=>seek(n?n-1:total-1);
$('next').onclick=()=>seek((n+1)%total);
$('copy').onclick=async()=>{
  seek(n);
  const url=new URL(current(n)+'#viewer',location.href);
  try{await navigator.clipboard.writeText(url.href);$('message').textContent='복사했습니다.'}
  catch{$('message').textContent='주소창에서 링크를 복사하세요.'}
};
function tick(now){
  if(playing){
    const t=first+Math.floor(Math.max(0,now-started)*fps*Number($('speed').value)/1000);
    if(!$('repeat').checked&&t>=total-1)seek(total-1);
    else if(t%total!==n){n=t%total;draw()}
  }
  requestAnimationFrame(tick);
}
addEventListener('resize',size);
// Existing bookmarks for the former combat section now open its own guide.
function combatBookmark(){
  if(location.hash==='#combat')location.replace('../combat-research/index.html'+location.search+'#combat');
}
addEventListener('hashchange',combatBookmark);
const headings=[...document.querySelectorAll('#sections a')];
function updateSection(){
  const section=[...document.querySelectorAll('.use')].filter(el=>el.getBoundingClientRect().top<160).pop();
  const bottom=scrollY+innerHeight>=document.documentElement.scrollHeight-2;
  const id=bottom?'combine':section?.id??'viewer';
  for(const a of headings){
    if(a.hash==='#'+id)a.setAttribute('aria-current','location');
    else a.removeAttribute('aria-current');
  }
}
addEventListener('scroll',updateSection,{passive:true});
if(location.hash==='#combat')combatBookmark();
else{
  open();
  updateSection();
  requestAnimationFrame(tick);
}
