import {composite} from '../../upstream/src/core/fx.js';
import {parseSeed} from '../../src/core/seed.js';
import {fps} from '../../tools/material-research/combinations/forms.js';
import {iceCases,crystalCases,facetCases,fourthCases,electricCases,fireCases,fireSteps,trailViews,fireTrailViews,materialStudy,materials} from './material-cases.js';

const $=id=>document.getElementById(id);
const mode=$('mode'),speed=$('speed'),frame=$('frame'),seedInput=$('seed');
const tabs=[...document.querySelectorAll('#tabs a')],backdrop=$('backdrop');
const tile=document.createElement('canvas'),ctx=tile.getContext('2d');
const rating=$('rating'),drafts=new Map();
let canvases=[],resume=false;
let key,axis,seed,study,n,first,started,playing,zoomed=false,scale=1,requestedZoom;
let route='solo',oneShot=false;
const withOrb=$('withOrb'),fireOrb=$('fireOrb'),compareEcho=$('compareEcho'),compareRing=$('compareRing');
const fireStep=$('fireStep');
for(const [id,item] of Object.entries(fireSteps))fireStep.add(new Option(item.label,id));
const allIceCases={...iceCases,...crystalCases,...facetCases,...fourthCases};
const studies={lightning:electricCases,fire:fireCases,ice:allIceCases};
const current=()=>key==='lightning'||key==='fire'?studies[key][axis]:materials[key];
const isGuide=()=>key==='lightning'&&axis==='guide';
const secondFire=()=>key==='fire'&&axis==='trail2';
const isTrail=()=>secondFire()||(axis==='trail'&&(key==='lightning'||key==='fire'));
function trailView(){
  if(key!=='fire')return trailViews[route];
  if(!secondFire())return fireTrailViews[route];
  const view={...fireTrailViews[route],...fireSteps[fireStep.value]};
  if(route!=='solo'&&['compare','finish'].includes(fireStep.value))view.right+=' · 잔상 기준작';
  else view.status='잔상 2차 · 과정 비교';
  if(fireStep.value==='flow'&&route==='solo'){
    view.question='제자리에서는 두 그림의 흐름이 같습니다.';
    view.note='속도 차이는 직선 이동이나 방향 전환에서 확인하세요. 제자리에서는 두 쪽 모두 장당 4px씩 흐릅니다.';
  }
  if(fireStep.value==='flow'&&route==='bend')view.note='양쪽 모두 같은 길을 꺾어 갑니다. 오른쪽은 각 구간에서 이동한 거리에 맞춰 결을 뒤로 보냅니다.';
  return view;
}
const trailHead=()=>key==='fire'?(fireOrb.value==='0'?false:fireOrb.value):withOrb.checked;
const motionSample=()=>isTrail()||(key==='lightning'&&axis!=='strike');
const isBurst=()=>key==='lightning'&&(axis==='burst'||axis==='burst2');
const burstOption=()=>isBurst()&&(axis==='burst2'?compareRing:compareEcho).checked;
const roundOf=id=>Object.hasOwn(fourthCases,id)?4:Object.hasOwn(facetCases,id)?3:Object.hasOwn(crystalCases,id)?2:1;
const roundNum=()=>key==='ice'?roundOf(axis):1;
const hasBackdrop=()=>motionSample()||(key==='ice'&&roundNum()>=2);
function example(){
  if(key==='ice')return allIceCases[axis];
  if(isTrail())return {...current(),...trailView()};
  if(burstOption())return {...current(),...(axis==='burst2'?current().ring:current().echo)};
  return current();
}
const condition=()=>({axis,seed,mode:mode.value,...(hasBackdrop()?{background:backdrop.value}:{})});
const version=()=>'v'+roundNum();
const prefix=()=>'pixel-studio.ice-orb.'+version()+'/';
const storageKey=()=>prefix()+Object.values(condition()).join('/');

function draw(canvas,f){
  const mono=mode.value==='mono';
  if(tile.width!==f.w||tile.height!==f.h){tile.width=f.w;tile.height=f.h}
  const img=ctx.createImageData(f.w,f.h),rgba=img.data;
  const bright=hasBackdrop()&&backdrop.value==='light';
  const bg=bright?(mono?0xe6e6e6:0xdce5ec):(mono?0x161616:0x221710);
  composite(f,rgba,bg,Number(mode.value==='color'));
  if(mono)for(let i=0;i<rgba.length;i+=4){
    const value=Math.round(.2126*rgba[i]+.7152*rgba[i+1]+.0722*rgba[i+2]);
    rgba[i]=rgba[i+1]=rgba[i+2]=value;
  }
  ctx.putImageData(img,0,0);
  const target=canvas.getContext('2d');
  target.fillStyle=bright?(mono?'#e6e6e6':'#ece5dc'):(mono?'#161616':'#101722');
  target.fillRect(0,0,canvas.width,canvas.height);
  target.imageSmoothingEnabled=false;
  let [cx,cy]=key==='smoke'?[144,106]:[f.w/2,f.h/2];
  const guideTrail=isGuide()&&canvas===$('middle');
  if(isTrail()||guideTrail){
    const path=guideTrail?'normal':route;
    // Fit both panels to the same world coordinates. At high zoom track the
    // head so the old section of the wake remains visible through a bend.
    if(path==='solo'||scale>1){
      cx-=(guideTrail||trailHead())?24:40;
    }else{
      const point=study.point(n);
      // Pan smoothly on narrow screens instead of stopping the head at
      // the edge for the first and last few frames. Sprites stay at 1x.
      const travel=Math.min(1,(canvas.width-80)/268);
      cx-=Math.round((point.x-213)*travel);
      cy-=point.y-(path==='bend'?107:135);
    }
  }
  target.drawImage(tile,Math.round(canvas.width/2-cx*scale),Math.round(canvas.height/2-cy*scale),f.w*scale,f.h*scale);
}
function panelsAt(index){
  if(secondFire())return study.read(index,axis,trailHead(),fireStep.value);
  return study.read(index,axis,isTrail()?trailHead():burstOption());
}
function show(index){
  n=index;
  const pair=panelsAt(n);
  pair.forEach((f,i)=>draw(canvases[i],f));
  frame.value=n;
  $('counter').textContent=n+'번 / '+study.length+'장';
  for(const b of $('marks').children)b.setAttribute('aria-pressed',String(!playing&&Number(b.dataset.frame)===n));
}
function resize(){
  const width=canvases[0].parentElement.clientWidth;
  const size=isBurst()||isGuide()?144:motionSample()?80:key==='ice'?48:62;
  let factor=current().zoom;
  if(isBurst()||isGuide())factor=Math.max(1,Math.min(factor,Math.floor(width/160)));
  else if(isTrail())factor=Math.max(1,Math.min(route==='bend'?3:4,Math.floor(width/126)));
  else if(factor===4&&width<4*size)factor=width<2*size?1:2;
  if(requestedZoom)factor=Math.min(factor,requestedZoom);
  if(factor===1&&zoomed){zoomed=false;review()}
  scale=zoomed?factor:1;
  $('zoom').hidden=factor===1;
  $('zoom').textContent=zoomed?'원본 크기':factor+'배 확대';
  $('zoom').setAttribute('aria-pressed',String(zoomed));
  for(const canvas of canvases){
    canvas.width=canvas.parentElement.clientWidth;
    canvas.height=motionSample()?Math.max(168,(isTrail()&&route==='bend'?120:size)*scale)
      :key==='lightning'?276:key==='smoke'?146*scale:scale===4?248:width<220?130:168;
  }
  if(isTrail())$('note').textContent=route!=='solo'&&scale>1
    ?'확대 중에는 구체가 붙는 지점을 따라갑니다. 실제 이동은 원본 크기에서 확인하세요.':trailView().note;
  if(isGuide())$('note').textContent=scale>1
    ?'확대 중에는 가운데 그림이 구체를 따라갑니다. 이동 거리와 속도는 원본 크기에서 확인하세요.':current().note;
  show(n);
}
function link(){
  const params=new URLSearchParams({seed,mode:mode.value});
  // This guide shows three timelines at once. Return to the role that opened it.
  const from=isGuide()&&new URLSearchParams(location.search).get('ref');
  if(['orb','trail','burst'].includes(from))params.set('ref',from);
  if(key==='ice'||motionSample())params.set('axis',axis);
  if(isTrail()){
    params.set('route',route);
    if(secondFire()&&fireStep.value!=='compare')params.set('step',fireStep.value);
    if(key==='fire')params.set('orb',fireOrb.value);
    else if(withOrb.checked)params.set('orb','1');
  }
  if(burstOption())params.set(axis==='burst2'?'ring':'echo','1');
  if(hasBackdrop())params.set('bg',backdrop.value);
  if(speed.value!=='1')params.set('speed',speed.value);
  if(zoomed)params.set('zoom',scale);
  if(!playing)params.set('frame',n);
  history.replaceState(null,'','?'+params+'#'+key);
  const ref=params.get('ref')??(key==='lightning'?(axis==='trail'?'trail':isBurst()?'burst':'orb'):
    key==='ice'?'orb':key==='smoke'?'ground':'flight');
  const state=new URLSearchParams({id:key+'.'+ref,seed,mode:mode.value,speed:speed.value,
    backdrop:hasBackdrop()?backdrop.value:'dark',zoom:zoomed?2:1});
  if(!playing&&(key!=='lightning'||['orb','trail','burst2'].includes(axis)||params.has('ref')&&(ref!=='burst'||n<22)))state.set('frame',n);
  $('atlas').href='./catalog.html?'+state;
  $('shotHit').hidden=!(isGuide()||isBurst());
  if(!$('shotHit').hidden){
    const shot=new URLSearchParams(state);
    shot.delete('id');
    shot.delete('frame');
    shot.set('view','guide');
    shot.set('ref','lightning.hit');
    $('shotHit').href='./projectiles.html?'+shot;
  }
  $('charge').hidden=key!=='lightning'||!(isGuide()||axis==='orb');
  if(!$('charge').hidden){
    state.delete('id');
    state.set('view','orb');
    if(!playing)state.set('frame',n);
    $('charge').href='./contrast.html?'+state;
  }
}
function run(active,once=false){
  playing=active&&!example().static;
  oneShot=playing&&once;
  started=performance.now();
  first=n;
  $('play').textContent=playing?'일시정지':'재생';
}
function tick(now){
  if(playing){
    const elapsed=first+Math.floor(Math.max(0,now-started)*fps*Number(speed.value)/1000);
    if(oneShot&&elapsed>=study.length)seek(study.length-1);
    else{
      // Hold the last frame between separate impacts without adding frames
      // to the study, timeline or exported links.
      const period=study.length+(isBurst()?12:0);
      const index=Math.min(study.length-1,elapsed%period);
      if(index!==n)show(index);
    }
  }
  requestAnimationFrame(tick);
}
function seek(index,saveLink=true){
  run(false);
  show((index+study.length)%study.length);
  if(saveLink)link();
}
function review(){
  $('observations').hidden=key!=='ice';
  if(key!=='ice')return;
  rating.hidden=zoomed||(!example().static&&speed.value!=='1');
  const bg=hasBackdrop()?' · '+backdrop.selectedOptions[0].text:'';
  $('condition').textContent=rating.hidden?'확대와 느린 재생은 세부 확인용입니다. 원본 크기와 정속에서 기록하세요.'
    :example().tab+' · 시드 '+seed+' · '+mode.selectedOptions[0].text+bg+' · 이 브라우저에 조건별로 저장합니다.';
  $('saved').textContent='';
  if(rating.hidden)return;
  rating.reset();
  try{
    const draft=drafts.get(storageKey());
    const answers=draft??JSON.parse(localStorage.getItem(storageKey()))?.answers;
    if(!answers)return;
    for(const field of rating.elements)if(field.name)field.value=answers[field.name]??'';
    $('saved').textContent=draft?'아직 저장하지 않은 기록입니다.':'저장한 관찰입니다. 다시 저장하면 현재 조건만 갱신합니다.';
  }catch{$('saved').textContent='저장된 기록을 읽을 수 없습니다.'}
}
rating.oninput=()=>{
  drafts.set(storageKey(),Object.fromEntries(new FormData(rating)));
  $('saved').textContent='아직 저장하지 않은 기록입니다.';
};
rating.onsubmit=e=>{
  e.preventDefault();
  if(key!=='ice'||rating.hidden)return;
  const answers=Object.fromEntries(new FormData(rating));
  const {left,middle,right}=example();
  try{
    localStorage.setItem(storageKey(),JSON.stringify({...condition(),left,middle,right,answers,saved:new Date().toISOString()}));
    drafts.delete(storageKey());
    $('saved').textContent='현재 조건의 관찰을 저장했습니다.';
  }catch{$('saved').textContent='저장하지 못했습니다. 브라우저 저장 공간을 확인하세요.'}
};
$('download').onclick=()=>{
  try{
    const records=Object.keys(localStorage).filter(k=>k.startsWith(prefix())).sort().map(k=>JSON.parse(localStorage.getItem(k)));
    if(!records.length){$('saved').textContent='저장한 관찰이 없습니다.';return}
    const a=document.createElement('a');
    a.download=roundNum()===1?'ice-orb-study.json':'ice-orb-study-'+version()+'.json';
    a.href=URL.createObjectURL(new Blob([JSON.stringify({study:'ice-orb-'+version(),records},null,2)],{type:'application/json'}));
    a.click();
    setTimeout(()=>URL.revokeObjectURL(a.href),5000);
  }catch{$('saved').textContent='기록을 내보내지 못했습니다.'}
};
function update(){
  const entry=current();
  $('title').textContent=entry.name+' · '+entry.title;
  for(const id of ['status','hold','motion','limit'])$(id).textContent=entry[id];
  $('source').href=entry.url;
  $('source').textContent=entry.source+' ↗';
  document.body.classList.toggle('wide',entry.zoom!==4||isTrail());
  $('trailTools').hidden=!isTrail();
  withOrb.parentElement.hidden=key!=='lightning';
  fireOrb.hidden=key!=='fire';
  fireStep.hidden=!secondFire();
  $('burstTools').hidden=!isBurst();
  compareEcho.parentElement.hidden=axis!=='burst';
  compareRing.parentElement.hidden=axis!=='burst2';
  for(const b of $('routes').children)b.setAttribute('aria-pressed',String(b.dataset.route===route));
  $('electricModes').hidden=key!=='lightning';
  for(const b of $('electricModes').children)b.setAttribute('aria-pressed',String(b.dataset.axis===axis));
  $('fireModes').hidden=key!=='fire';
  $('fireGuideLink').hidden=$('fireShortcuts').hidden=key!=='fire';
  $('smokeStudyLink').hidden=key!=='smoke';
  $('smokeStudyLink').href='./smoke-study.html?view=ground&step=guide&seed='+seed;
  $('fireGuideLink').href='./fire-guide.html?view='+(isTrail()?'flight':'orb')+'&seed='+seed+
    (isTrail()&&route==='bend'?'&route=bend':'');
  $('hearthLink').href='./fire-hearth.html?view=width&seed='+seed;
  $('floorGuideLink').href='./fire-zones.html?view=floorGuide&seed='+seed;
  $('wallGuideLink').href='./fire-zones.html?view=guide&seed='+seed;
  $('zonesLink').href='./fire-zones.html?view=standards&seed='+seed;
  $('jetGuideLink').href='./fire-jet.html?view=guide&segment=full&seed='+seed;
  $('jetExampleLink').href='./fire-jet.html?view=example&segment=full&seed='+seed;
  $('jetLink').href='./fire-jet.html?segment=full&seed='+seed;
  $('jetSecondLink').href='./fire-jet.html?view=second&segment=full&seed='+seed;
  $('fireEndLink').href='./fire-end.html?view=guide&seed='+seed+'&orb='+
    (fireOrb.value==='original'?'original':'flow')+'&route='+(route==='bend'?'bend':'normal');
  for(const b of $('fireModes').children)b.setAttribute('aria-pressed',String(b.dataset.fire===axis));
  const item=example();
  if(secondFire())$('status').textContent=item.status;
  const trio=!!item.middle;
  const r=roundNum();
  $('round').hidden=key!=='ice';
  $('round').value=String(r);
  $('status').hidden=false;
  $('backdrop').hidden=!hasBackdrop();
  for(const b of $('experiments').children){
    b.hidden=roundOf(b.dataset.axis)!==r;
    b.setAttribute('aria-pressed',String(b.dataset.axis===axis));
  }
  document.body.classList.toggle('trio',trio);
  $('middleView').hidden=!trio;
  canvases=(trio?['left','middle','right']:['left','right']).map($);
  $('playback').hidden=$('timeline').hidden=!!item.static;
  $('mark').hidden=hasBackdrop();
  $('marks').hidden=!item.marks;
  $('marks').replaceChildren();
  for(const [label,index] of item.marks??[]){
    const b=document.createElement('button');
    b.textContent=label+' '+index+'번';
    b.dataset.frame=index;
    b.onclick=()=>seek(index);
    $('marks').append(b);
  }
  const choices=trio?[item.left,item.middle,item.right]:['왼쪽','오른쪽'];
  for(const list of rating.querySelectorAll('[name=ice],[name=natural]')){
    list.replaceChildren(new Option('미판정',''),...[...choices,'비슷함','모르겠음'].map(value=>new Option(value,value)));
  }
  $('download').textContent=r+'차 기록 내보내기';
  $('leftLabel').textContent=item.left;
  $('middleLabel').textContent=item.middle??'';
  $('rightLabel').textContent=item.right;
  $('question').textContent=item.question;
  $('note').textContent=item.note;
  resize();
  review();
  link();
}
function refreshStudy(){
  study=materialStudy(key,seed,axis,route);
  frame.max=study.length-1;
}
function choose(id){
  if(axis===id)return;
  const active=example().static?resume:playing;
  const changeTimeline=key==='fire'||(key==='lightning'&&[axis,id].some(a=>['guide','strike','trail','burst','burst2'].includes(a)));
  if(isGuide()&&id==='burst2')compareRing.checked=true;
  if(isGuide()&&id==='trail'){
    route='normal';
    withOrb.checked=true;
  }
  axis=id;
  if(changeTimeline){
    refreshStudy();
    n=active?0:example().mark;
    zoomed=false;
  }
  // Keep the current frame when possible. On a paused tab change, a
  // resting or overlapping pair would hide the only difference under test.
  if(!active&&hasBackdrop()&&example().marks){
    const panels=panelsAt(n);
    if(panels.length===2&&panels[0].color.every((c,i)=>c===panels[1].color[i])){
      n=example().mark??example().marks[0][1];
    }
  }
  resume=active;
  run(active);
  update();
}
for(const [id,view] of Object.entries(trailViews)){
  const b=document.createElement('button');
  b.dataset.route=id;
  b.textContent=view.label;
  b.onclick=()=>{
    if(route===id)return;
    route=id;
    refreshStudy();
    n=playing?0:Math.min(n,study.length-1);
    run(playing);
    update();
  };
  $('routes').append(b);
}
fireStep.onchange=fireOrb.onchange=withOrb.onchange=update;
compareEcho.onchange=compareRing.onchange=()=>{
  if(!playing&&(burstOption()||axis==='burst2')){
    const [a,b]=panelsAt(n);
    if(a.color.every((c,i)=>c===b.color[i]))n=example().mark;
  }
  update();
};
$('playOnce').onclick=()=>{
  n=0;
  run(true,true);
  show(n);
  link();
};
for(const [group,cases] of [['experiments',allIceCases],['electricModes',electricCases],['fireModes',fireCases]]){
  for(const [id,item] of Object.entries(cases)){
    const b=document.createElement('button');
    b.dataset[group==='fireModes'?'fire':'axis']=id;
    b.textContent=item.tab;
    b.onclick=()=>choose(id);
    $(group).append(b);
  }
}
function load(){
  const query=new URLSearchParams(location.search);
  const hash=location.hash.slice(1);
  key=Object.hasOwn(materials,hash)?hash:'ice';
  const requested=query.get('axis');
  const cases=studies[key]??{};
  const defaults={lightning:'strike',fire:'orb',ice:'trio4'};
  axis=Object.hasOwn(cases,requested)?requested:defaults[key];
  route=Object.hasOwn(trailViews,query.get('route'))?query.get('route'):key==='fire'?'normal':'solo';
  withOrb.checked=query.get('orb')==='1';
  fireOrb.value=['0','original'].includes(query.get('orb'))?query.get('orb'):'flow';
  fireStep.value=Object.hasOwn(fireSteps,query.get('step'))?query.get('step'):'compare';
  compareEcho.checked=query.get('echo')==='1';
  compareRing.checked=query.get('ring')==='1';
  const entry=current();
  backdrop.value=query.get('bg')==='light'?'light':'dark';
  seed=parseSeed(query.get('seed'))??entry.seed;
  mode.value=['color','ink','mono'].includes(query.get('mode'))?query.get('mode'):'color';
  for(const a of tabs){
    if(a.hash==='#'+key)a.setAttribute('aria-current','page');
    else a.removeAttribute('aria-current');
  }
  $('experiments').hidden=key!=='ice';
  zoomed=Number(query.get('zoom'))>1;
  requestedZoom=zoomed&&['2','3','4'].includes(query.get('zoom'))?Number(query.get('zoom')):undefined;
  speed.value=['0.5','0.25'].includes(query.get('speed'))?query.get('speed'):'1';
  seedInput.value=seed;
  seedInput.setCustomValidity('');
  refreshStudy();
  const mark=parseSeed(query.get('frame'),study.length-1);
  n=mark??0;
  resume=mark===null||!!example().static;
  run(mark===null);
  update();
}
for(const a of tabs){
  a.href=location.pathname+a.hash;
  a.onclick=e=>{
    if(e.ctrlKey||e.metaKey||e.altKey||e.shiftKey||e.button!==0)return;
    e.preventDefault();
    if(a.hash==='#'+key)return;
    history.pushState(null,'',a.href);
    load();
  };
}
$('play').onclick=()=>{
  if(!playing&&isBurst()&&n===study.length-1)n=0;
  run(!playing);show(n);link();
};
$('prev').onclick=()=>seek(n-1);
$('next').onclick=()=>seek(n+1);
$('mark').onclick=()=>seek(current().mark);
$('zoom').onclick=()=>{requestedZoom=undefined;zoomed=!zoomed;resize();review();link()};
frame.oninput=()=>seek(Number(frame.value),false);
frame.onchange=link;
speed.onchange=()=>{run(playing,oneShot);review();link()};
mode.onchange=update;
backdrop.onchange=update;
$('round').onchange=()=>choose({4:'trio4',3:'trio3',2:'trio'}[$('round').value]??'whole');
seedInput.oninput=()=>seedInput.setCustomValidity('');
$('seeds').onsubmit=e=>{
  e.preventDefault();
  const value=parseSeed(seedInput.value);
  if(value===null){
    seedInput.setCustomValidity('0부터 4294967295까지의 정수를 입력하세요.');
    seedInput.reportValidity();
    return;
  }
  seed=value;
  refreshStudy();
  update();
};
window.addEventListener('popstate',load);
load();
new ResizeObserver(resize).observe(canvases[0].parentElement);
requestAnimationFrame(tick);
