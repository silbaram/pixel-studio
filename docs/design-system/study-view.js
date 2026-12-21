import {session,studies,axes,axisNames,width,height,ground,fireLayers,softReveal,originalReveal,validReveal,isCombination,fireOnlyAxis,validCut,smokeGroups,flameVariants,flameGroups,isFlameVariant} from './study-model.js';
import {seedControls} from './study-seeds.js';
import {reviews} from './study-review.js';
import {qualityChecks} from './check-view.js';
import {composite} from '../../upstream/src/core/fx.js';
import {studyBackgrounds} from '../../tools/material-research/analysis-display.js';
const $=id=>document.getElementById(id);
const {bg,zoom,align,speed,time}=Object.fromEntries(['bg','zoom','align','speed','time'].map(k=>[k,$(k)]));
const query=new URLSearchParams(location.search);
for(const select of [bg,zoom,align])if([...select.options].some(o=>o.value===query.get(select.id)))select.value=query.get(select.id);
const seed=seedControls(query,changeSeed,sync);
const init=location.hash.slice(1);
let key=Object.hasOwn(studies,init)?init:'smoke';
const requestedAxis=query.get('axis');
let axis=validCut(key,requestedAxis)||(key==='fire'&&fireOnlyAxis(requestedAxis))?requestedAxis:'all';
let layer=isCombination(axis)&&fireLayers.includes(query.get('layer'))?query.get('layer'):'all';
const requested={delay:Number(query.get('delay')??softReveal.delay),rise:Number(query.get('rise')??softReveal.rise)};
let values=validReveal(requested)?requested:softReveal;
let tuning=axis==='cooling'||(axis==='combine'&&query.get('tune')==='1');
function reveal(){return tuning?values:undefined}
let single=query.has('single')?query.get('single')==='1':innerWidth<876;
let study,panes,backgrounds,index=0,n=0,request=null,eligible=false,resume=false;
const seen=new Set();
const checks=qualityChecks({enabled:query.get('checks')==='1',sync,inspect(i,key,frame){
  seek(frame);
  if(single)choose(i);
  $('guide').checked=key==='space';
  selectLayer(key==='transition'?'all':'smoke');
  $('art').scrollIntoView({block:'center'});
}});
const notes=reviews(record=>{
  key=record.key;axis=record.axis;seed.restore(record.seed);bg.value=record.bg;
  tuning=!!record.reveal;
  if(tuning)values=record.reveal;
  align.value=record.align;zoom.value='1';speed.value='1';layer='all';$('guide').checked=false;openStudy();
  $('question').scrollIntoView({block:'start'});
});
function button(title,action){
  const b=document.createElement('button');b.textContent=title;b.onclick=action;return b;
}
function pressed(b,value){b.setAttribute('aria-pressed',String(value))}
function range(){return key==='smoke'&&axis==='all'?align.value:'start'}
function sync(){
  $('fireGuide').hidden=key!=='fire';
  $('smokeRoles').hidden=key!=='smoke';
  $('smokeRoles').href='./smoke-study.html?view=ground&step=guide&seed='+seed.value;
  if(key==='fire')$('fireGuide').href='./fire-guide.html?view='+(isCombination(axis)||study.full?'burst':'flame')+'&seed='+seed.value;
  const url=new URL(location.href);
  url.hash=key;
  seed.write(url);
  checks.write(url);
  for(const [k,v,d] of [['bg',bg.value,'dark'],['zoom',zoom.value,'1'],['axis',axis,'all'],['align',range(),'start'],['layer',layer,'all']]){
    if(v===d)url.searchParams.delete(k);else url.searchParams.set(k,v);
  }
  url.searchParams.set('single',single?'1':'0');
  for(const [k,v] of Object.entries({tune:1,delay:values.delay,rise:values.rise})){
    if(tuning)url.searchParams.set(k,v);else url.searchParams.delete(k);
  }
  history.replaceState(null,'',url);
}
function setupReview(){
  seen.clear();eligible=false;
  const context={key,axis,align:range(),seed:seed.value,bg:bg.value,reveal:reveal()};
  notes.setup(context);
  checks.update({...context,titles:study.titles});
}
function refreshSample(){
  study=session(key,axis,range(),seed.value,reveal());
  setupReview();sync();
}
function changeSeed(){
  const playing=request!==null;
  if(playing){resume=false;stop()}
  refreshSample();
  if(playing)run();
  else paint(n===study.len-1?study.mark:n);
}
function createPane(title,i){
  const el=$('pane').content.firstElementChild.cloneNode(true),stage=el.querySelector('.stage');
  el.querySelector('b').textContent=title;
  if(tuning?i===1:study.headings[i]==='신규'||study.headings[i]==='기준')el.classList.add('primary');
  el.querySelector('span').textContent=study.headings[i];
  const canvas=el.querySelector('canvas'),tick=el.querySelector('small');
  canvas.width=width;canvas.height=height;canvas.setAttribute('aria-label',title);
  canvas.onclick=()=>{if(single)choose(index+1)};
  const ctx=canvas.getContext('2d'),image=ctx.createImageData(width,height);
  $('art').append(el);
  return {el,stage,
    center(){
      const z=Number(zoom.value);
      canvas.style.width=width*z+'px';
      stage.style.height=(z===1?height:350)+'px';
      if(el.hidden)return;
      stage.scrollLeft=(width*z-stage.clientWidth)/2;
      stage.scrollTop=(key==='smoke'?115:119)*z-stage.clientHeight/2;
    },
    draw(frame,t){
      const back=backgrounds[bg.value];
      stage.style.backgroundColor=typeof back==='number'?'rgb('+(back&255)+','+(back>>>8&255)+','+(back>>>16&255)+')':'#182336';
      composite(frame,image.data,back);
      ctx.putImageData(image,0,0);
      if(isCombination(axis)&&$('guide').checked){
        ctx.fillStyle='rgba(136,215,255,.72)';
        for(let x=0;x<width;x+=6)ctx.fillRect(x,ground.fire,3,1);
        ctx.fillRect(width/2,ground.fire-3,1,7);
      }
      tick.textContent=t===null?'재생 종료':t+'번';
      el.classList.toggle('finished',t===null);
    }
  };
}
function paint(frame){
  n=frame;
  const {frames,ticks}=study.read(n,layer);
  panes.forEach((pane,i)=>{if(!pane.el.hidden)pane.draw(frames[i],ticks[i])});
  time.value=n;
  $('position').textContent=n+'번　/　'+(study.len-1)+'번　·　'+(n/30).toFixed(2)+'초';
  $('prev').disabled=n===0;$('next').disabled=n===study.len-1;
  [...$('events').children].forEach(b=>pressed(b,Number(b.value)===n));
}
function diagnostic(){return isCombination(axis)&&(layer!=='all'||$('guide').checked)}
function native(){return speed.value==='1'&&zoom.value==='1'&&range()!=='phase'&&!diagnostic()}
function mode(){
  $('mode').textContent=diagnostic()?'분리·중심선 확인용':range()==='phase'?'연막 시간 압축 · 형태 확인용':
    native()?'1배 정속 · 30fps':'확대 또는 느린 재생 · 원인 확인용';
}
function layout(){
  $('art').className=single?'one':panes.length===2?'two':'';
  pressed($('side'),!single);pressed($('single'),single);
  $('switch').hidden=!single;
  panes.forEach((p,i)=>{
    p.el.hidden=single&&i!==index;
    pressed($('choices').children[i],i===index);
  });
  panes.forEach(p=>p.center());
  mode();sync();paint(n);
}
function choose(i){
  index=(i+panes.length)%panes.length;
  eligible=false;layout();
}
function stop(){
  if(request!==null)cancelAnimationFrame(request);
  request=null;$('run').textContent=resume?'▶ 이어 재생':'▶ 재생';
}
function seek(t){
  resume=true;stop();paint(Math.max(0,Math.min(study.len-1,t)));
}
function run(){
  if(request!==null){resume=true;stop();return}
  const start=resume&&n<study.len-1?n:0;
  const period=1000/(30*Number(speed.value));
  eligible=start===0&&native();
  $('run').textContent='Ⅱ 일시 정지';
  paint(start);
  let nextAt=performance.now()+period;
  function tick(now){
    if(now>=nextAt){
      if(now-nextAt>period)eligible=false;
      if(n===study.len-1){
        if(eligible){
          panes.forEach((p,i)=>{if(!p.el.hidden)seen.add(i)});
          if(seen.has(panes.length-1)&&seen.has(panes.length-2))notes.watched();
        }
        if(!$('loop').checked){resume=false;stop();return}
        if(seed.advance())refreshSample();
        eligible=native();paint(0);
      }else paint(n+1);
      nextAt=Math.max(now,nextAt+period);
    }
    request=requestAnimationFrame(tick);
  }
  request=requestAnimationFrame(tick);
}
function selectLayer(value){
  layer=value;eligible=false;
  [...$('views').children].forEach((b,i)=>pressed(b,fireLayers[i]===layer));
  $('hint').textContent=study.layers[layer][1];
  $('reveal').hidden=!tuning||layer==='fire'||layer==='embers';
  mode();sync();paint(n);
}
function showTiming(){
  for(const id of ['delay','rise']){
    const t=values[id],text=t+'장 · '+(t/30).toFixed(2)+'초';
    $(id).value=t;$(id+'Value').textContent=text;
    $(id).setAttribute('aria-valuetext',text);
  }
}
function changeTiming(next){
  if(!tuning||!validReveal(next))return;
  values=next;
  refreshSample();
  showTiming();
  if(single&&index===0)choose(1);
  else paint(n);
}
function openStudy(){
  resume=false;stop();
  const spec=studies[key];
  const combined=isCombination(axis);
  if(!combined){layer='all';tuning=false}
  study=session(key,axis,range(),seed.value,reveal());
  index=axis==='all'?2:combined||axis==='flame'?1:0;
  n=study.mark;
  time.max=study.len-1;
  backgrounds=studyBackgrounds(width,height,ground[key]+(combined||study.full?64:0));
  for(const k of [...Object.keys(studies),'combine'])pressed($('show-'+k),k===(combined?'combine':key));
  const smokeShape=key==='smoke'&&(axis==='contour'||axis==='shape');
  $('flatLabel').hidden=!smokeShape;
  $('flat').checked=smokeShape&&axis==='shape';
  let activeTab=smokeShape?'contour':axis;
  const choices=flameGroups.find(row=>row.includes(axis));
  $('flameLabel').hidden=!choices||choices.length===1;
  if(choices?.length>1){
    activeTab=choices[0];
    $('flameCut').replaceChildren(...choices.map(id=>new Option(flameVariants[id].scene,id)));
    $('flameCut').value=axis;
  }
  for(const [group,cuts] of Object.entries(smokeGroups)){
    const active=key==='smoke'&&(axis===group||Object.hasOwn(cuts,axis));
    $(group+'Label').hidden=!active;
    if(active){
      $(group+'Cut').value=axis;
      activeTab=Object.keys(cuts)[0];
    }
  }
  $('guideLabel').hidden=!combined;
  $('tune').hidden=!combined;pressed($('tune'),tuning);
  $('tune').textContent=tuning?'34장 비교로 돌아가기':'연기 전환 조절';
  $('cooling').hidden=!combined;pressed($('cooling'),axis==='cooling');
  $('cooling').textContent=axis==='cooling'?'전환 조절로 돌아가기':'불씨와 잔열 비교';
  $('reveal').hidden=!tuning||layer==='fire'||layer==='embers';
  if(tuning)showTiming();
  $('views').setAttribute('aria-label',combined?'표시할 레이어':'비교할 요소');
  if(combined)$('views').replaceChildren(...fireLayers.map(id=>{
    const b=button(study.layers[id][0],()=>selectLayer(id));
    b.dataset.layer=id;pressed(b,id===layer);return b;
  }));
  else {
    const isolated=axis==='flame'||isFlameVariant(axis);
    const views=[['all',isolated?'기존 폭발 실험':'세 결과 비교']];
    views.push(key==='fire'?['flame',isolated?'이전 불꽃과 비교':'불길만 비교']:['dissolve','소멸만 비교']);
    if(isolated){
      for(const [a] of flameGroups)views.push([a,flameVariants[a].label+' 비교']);
    }else axes.forEach((a,i)=>{
      if(key==='smoke'&&a==='shape')views.push(['contour','실루엣 비교']);
      else if(key==='smoke'&&Object.hasOwn(smokeGroups,a))views.push([Object.keys(smokeGroups[a])[0],axisNames[i]+' 비교']);
      else views.push([a,axisNames[i]+' 줄이기']);
    });
    $('views').replaceChildren(...views.map(([a,title])=>{
      const b=button(title,()=>{if(a===activeTab&&choices)return;axis=a;openStudy()});
      b.dataset.axis=a;
      pressed(b,a===activeTab);
      return b;
    }));
  }
  $('question').textContent=study.question;
  $('hint').textContent=combined?study.layers[layer][1]:study.help;
  $('alignLabel').hidden=axis!=='all'||key!=='smoke';
  $('about').textContent=axis==='cooling'?'두 시안 모두 60장 · 지연과 전환 시간은 양쪽에 함께 적용':tuning?'두 시안 모두 60장 · 개선판은 지연 0장, 진해지는 시간 6장':combined?'공중 폭발 · 2번 섬광 · 이전 0~33번 / 보완 0~59번':key==='smoke'&&axis==='all'?{
    start:'연막 29~69번 · 두 연기 0~40번 · 발생 시점부터 같은 속도',
    end:'연막 104~144번 · 두 연기 0~40번 · 마지막 장면 정렬',
    phase:'연막 29~144번을 41장에 맞춤 · 두 연기 0~40번'
  }[range()]:key==='smoke'?'뭉게연기와 같은 길이 · 1.35초':axis==='flame'?
    '0~33번 · 오른쪽은 불씨와 잔열 시안의 불길 · 왼쪽은 19번 뒤에 꺼짐':study.full?
    '왼쪽은 선택한 불씨와 잔열 조합 · 0~59번 · 연기 지연 0장, 진해지는 시간 14장':isFlameVariant(axis)?
    '왼쪽은 선택한 새 불길과 불씨 · 0~33번 · 연기, 섬광, 날아가는 불티 제외':'34장 실험 · 새 불 폭발은 2번에 섬광';
  $('art').replaceChildren();panes=study.titles.map(createPane);
  $('choices').replaceChildren(...study.titles.map((name,i)=>button(name,()=>choose(i))));
  $('events').replaceChildren(...(study.events??spec.events).map(([label,f])=>{
    const b=button(label,()=>seek(f));b.value=f;return b;
  }));
  setupReview();layout();
}
for(const k of Object.keys(studies))$('show-'+k).onclick=()=>{key=k;axis='all';openStudy()};
$('show-combine').onclick=()=>{key='fire';axis='combine';layer='all';tuning=false;openStudy()};
$('tune').onclick=()=>{
  axis='combine';
  tuning=!tuning;
  if(layer!=='smoke')layer='all';
  openStudy();
};
$('cooling').onclick=()=>{
  axis=axis==='cooling'?'combine':'cooling';
  tuning=true;
  openStudy();
};
for(const id of ['delay','rise'])$(id).oninput=()=>changeTiming({delay:Number($('delay').value),rise:Number($('rise').value)});
$('soft').onclick=()=>changeTiming(softReveal);
$('resetReveal').onclick=()=>changeTiming(originalReveal);
$('guide').onchange=()=>{eligible=false;mode();paint(n)};
function switchCut(next){
  const frame=n,selected=index,ended=n===study.len-1;
  axis=next;
  openStudy();
  if(single)choose(selected);
  paint(isFlameVariant(next)&&(ended||frame>=study.len-1)?study.mark:frame);
}
$('flameCut').onchange=()=>switchCut($('flameCut').value);
$('flat').onchange=()=>switchCut($('flat').checked?'shape':'contour');
for(const [group,cuts] of Object.entries(smokeGroups)){
  const select=$(group+'Cut');
  for(const [id,cut] of Object.entries(cuts))select.add(new Option(cut.label,id));
  select.add(new Option(group==='detail'?'둘 다 제거 · 이전 실험':'둘 다 변경 · 이전 실험',group));
  select.onchange=()=>switchCut(select.value);
}
$('run').onclick=run;
$('checkPlay').onclick=()=>{
  resume=false;stop();
  zoom.value='1';speed.value='1';$('guide').checked=false;
  selectLayer('all');layout();
  $('art').scrollIntoView({block:'center'});
  run();
};
$('prev').onclick=()=>seek(n-1);$('next').onclick=()=>seek(n+1);
$('side').onclick=()=>{single=false;eligible=false;layout()};
$('single').onclick=()=>{single=true;eligible=false;layout()};
time.oninput=()=>seek(Number(time.value));
align.onchange=openStudy;
bg.onchange=()=>{setupReview();sync();paint(n)};
zoom.onchange=()=>{eligible=false;layout()};
speed.onchange=()=>{mode();if(request!==null){resume=true;stop();run()}};
document.addEventListener('keydown',e=>{
  if(!single||!['ArrowLeft','ArrowRight'].includes(e.key)||e.altKey||e.ctrlKey||e.metaKey||
    e.target.matches('input,select,textarea'))return;
  e.preventDefault();choose(index+(e.key==='ArrowLeft'?-1:1));
});
window.addEventListener('resize',()=>panes.forEach(p=>p.center()));
window.addEventListener('hashchange',()=>{
  key=location.hash==='#fire'?'fire':'smoke';axis='all';openStudy();
});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&request!==null){resume=true;stop()}});
openStudy();
