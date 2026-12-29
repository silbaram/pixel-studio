import {ahead,LATE} from './ahead.js';
import {approvedSeries} from '../../src/effects/material-parts/approved-series.js';
import { entries, createPair } from './catalog.js';
const el = id => document.getElementById(id);
const viewer=el('viewer'), cards=el('cards'), seed=el('seed'), time=el('time');
const dark='#101622', bright='#e5e9f1';
let list=[], active, draw, frame, solo=false, lit=true, pale=false, running=false, raf, last, buffer, behind=0, calm;
const stats = el('stats');
for (const [name, count] of [['원본 효과',new Set(entries.map(e=>e.source)).size], ['확정판',entries.length]]) {
  const span=document.createElement('span');
  span.textContent=name;
  const n=document.createElement('strong');
  n.textContent=count;
  span.append(n); stats.append(span);
}
for(const f of [...new Set(entries.map(e=>e.family))].sort((a,b)=>a.localeCompare(b,'ko'))) {
  el('family').add(new Option(f,f));
}

function paint(canvas,pair,i,bg=dark) {
  const side=pair.sides[i];
  if(canvas.width!==pair.w || canvas.height!==pair.h) {canvas.width=pair.w;canvas.height=pair.h;}
  const ctx=canvas.getContext('2d');
  ctx.fillStyle=bg;ctx.fillRect(0,0,pair.w,pair.h);
  ctx.putImageData(new ImageData(side.pixels,side.w,side.h),side.x,side.y);
}
// Only the poster is cropped. Use a single rectangle for the two sides.
function crop(pair) {
  let l=pair.w,t=pair.h,r=-1,b=-1;
  for(const side of pair.sides) {
    const a=side.pixels;
    for(let i=0;i<a.length;i+=4){
      if(Math.abs(a[i]-16)+Math.abs(a[i+1]-22)+Math.abs(a[i+2]-34)<12)continue;
      const x=(i/4)%side.w+side.x, y=Math.floor(i/4/side.w)+side.y;
      l=Math.min(l,x);t=Math.min(t,y);r=Math.max(r,x);b=Math.max(b,y);
    }
  }
  if(r<l)return pair;
  return {w:r-l+7,h:b-t+7,sides:pair.sides.map(s=>({...s,x:s.x-l+3,y:s.y-t+3}))};
}
function fit(card) {
  const box=card.querySelector('.half');
  const first=box.querySelector('canvas');
  const scale=Math.min((box.clientWidth-20)/first.width,(box.clientHeight-45)/first.height,5);
  for(const c of card.querySelectorAll('canvas')){
    c.style.width=Math.max(1,Math.floor(c.width*scale))+'px'; c.style.height='auto';
  }
}
const visible=new Set();
let pending=false;
function schedule() {
  if(pending||viewer.open||document.hidden||!visible.size)return;
  pending=true;
  requestAnimationFrame(()=>{
    pending=false;
    if(viewer.open||document.hidden||!visible.size)return;
    const card=visible.values().next().value;
    visible.delete(card); observer.unobserve(card);
    try{
      const e=card.entry;
      const poster=crop(createPair(e)(e.poster));
      card.querySelectorAll('canvas').forEach((c,i)=>{if(poster.sides[i])paint(c,poster,i);});
      fit(card);card.classList.add('ready');
    }catch(err){card.querySelector('.card-foot span').textContent='그리기 실패 · '+err.message;console.error(err);}
    schedule();
  });
}
const observer=new IntersectionObserver(changes=>{
  for(const change of changes){
    const c=change.target;
    if(change.isIntersecting && !c.hidden && !c.classList.contains('ready'))visible.add(c);
    else visible.delete(c);
  }
  schedule();
});
const series=new Map(approvedSeries.map(r=>[r.id,r]));
import {effects as candidates,route as reviewLink} from '../remaining-review/catalog.js';
// Twelve effects have confirmed drawings in style A (remake-64 to 69). Three more have drafts that are in no list of the picker (remake-69).
import {byEdition,settledPair,links as studyLinks} from '../remake-64/catalog.js';
import {byEdition as fights,settledPair as fightPair,links as fightLinks} from '../remake-67/catalog.js';
import {trials as drafts,byEdition as blows,settledPair as blowPair,links as draftLinks} from '../remake-69/catalog.js';
const fresh=id=>series.get(id)?.folder>=64,ways=id=>byEdition.has(id)?studyLinks(byEdition.get(id)):fights.has(id)?fightLinks(fights.get(id)):blows.has(id)||drafts.has(id)?draftLinks(blows.get(id)??drafts.get(id)):[];
const reviewed=new Map(candidates.filter(c=>c.approved).map(c=>[c.approved,c]));
const batch={latestSf:'SF',latestMagic:'타격·마법·환경',latestWipe:'화면 전환',latestMove:'전투 동작'};
const twentySixth={'pickups/heart-pickup':'heart','pickups/power-star':'star','pickups/collect-burst':'burst'};
const twentyFifth={'pickups/gem-spin':'gem','pickups/key-glint':'key','pickups/loot-beam':'loot'};
const twentyFourth={'pickups/coin-spin':'spin','spawn/coin-drop':'drop','ui/coin-collect':'collect'};
const twentyThird={'pickups/crystal-shard':'shard','pickups/xp-orb':'xp','scifi/laser-grid':'grid'};
const twentySecond={'shadow/hex-sigil':'sigil','critters/wisp':'wisp','critters/flying-skull':'flying-skull'};
const twentyFirst={'critters/bird':'bird','critters/eyeball':'eyeball','scifi/hologram':'hologram'};
const twentieth={'fire/candle':'candle','critters/ghost':'ghost','shadow/curse':'curse'};
const nineteenth={'critters/bat':'bat','critters/snake':'snake','holy/heal-aoe':'heal'};
const eighteenth={'critters/frog':'frog','pickups/potion':'potion','explosions/implosion':'implosion'};
const seventeenth={'critters/fish-school':'fish','fire/torch':'torch','scifi/force-field':'shield'};
const sixteenth={'critters/slime':'slime','ice/snowflake-burst':'snowflake','shadow/void-orb':'orb'};
const fifteenth={'pickups/chest-open':'chest','critters/butterfly':'butterfly','ice/ice-crystal':'crystal'};
const fourteenth={'fire/campfire':'campfire','water/splash':'splash','shadow/soul-drain':'drain'};
const thirteenth={'critters/jellyfish':'jelly','spawn/egg-hatch':'hatch','holy/holy-pillar':'pillar'};
const twelfth={'nature/acid-splash':'acid','lightning/plasma-ball':'plasma','arcane/rune-circle':'rune'};
const eleventh={'nature/poison-cloud':'poison','fire/brazier':'brazier','scifi/tractor-beam':'tractor'};
const tenth={'water/water-orb':'orb','fire/spirit-flame':'flame','scifi/energy-core':'core'};
const ninth={'water/fountain':'fountain','nature/vine-whip':'vine','shadow/black-hole':'blackhole'};
const eighth={'holy/resurrection':'rebirth','arcane/star-fall':'starfall','arcane/time-stop':'clock'};
const seventh={'shadow/shadow-tendrils':'tendrils','holy/feather-burst':'feathers','shadow/eclipse':'eclipse'};
const sixth={'shadow/necro-skulls':'skulls','nature/toxic-puddle':'toxic','water/whirlpool':'whirlpool'};
const fifth={'water/waterfall':'waterfall','lightning/storm-cloud':'storm','arcane/portal':'portal'};
const archive=document.querySelector('.archive');
document.addEventListener('click',e=>{if(!archive.contains(e.target))archive.open=false;});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&archive.open){archive.open=false;archive.querySelector('summary').focus();}});
function filter(){
  const q=el('q').value.toLowerCase().replace(/\s/g,''), family=el('family').value, kind=el('kind').value;
  list=[];visible.clear();observer.disconnect();
  for(const c of cards.children) {
    const e=c.entry;
    c.hidden=!(e.search.includes(q) && (!family||family===e.family) &&
      (!kind || (kind==='draft'?drafts.has(e.id):kind==='added'?fresh(e.id):kind==='latest'?reviewed.has(e.id):batch[kind]?reviewed.get(e.id)?.section===batch[kind]:kind==='spirit'?series.get(e.id)?.folder===50:kind==='previous'?series.get(e.id)?.folder===49:kind==='ailment'?series.get(e.id)?.folder===48:kind==='emotion'?series.get(e.id)?.folder===47:kind==='speed'?series.get(e.id)?.folder===46:kind==='nightSky'?series.get(e.id)?.folder===45:kind==='sky'?series.get(e.id)?.folder===44:kind==='precipitation'?series.get(e.id)?.folder===43:kind==='seasons'?series.get(e.id)?.folder===42:kind==='growth'?series.get(e.id)?.folder===41:kind==='holy'?series.get(e.id)?.folder===40:kind==='refined'?series.get(e.id)?.folder===39:kind==='night'?series.get(e.id)?.folder<39:kind==='approved'||((kind==='parts')===Boolean(e.parts.length)))));
    if(c.hidden)continue;
    list.push(e);
    if(c.classList.contains('ready'))fit(c);else observer.observe(c);
  }
  el('count').textContent=list.length+'개 / 전체 '+entries.length+'개';
  el('empty').hidden=!!list.length;
}
for(const e of entries) {
  const card=el('card').content.firstElementChild.cloneNode(true);
  card.entry=e;card.dataset.id=e.id;
  card.querySelector('strong').textContent=e.title;
  card.querySelector('small').textContent=(fresh(e.id)?'새로 확정 · ':'')+(drafts.has(e.id)?'A 시안 있음 · ':reviewed.has(e.id)?'최근 확정 · ':'')+e.family;
  if(reviewed.has(e.id))card.classList.add('fresh');
  card.querySelector('.card-foot span').textContent=e.label;
  card.onclick=()=>{history.pushState({gallery:true},'',location.href);openEntry(e);};
  cards.append(card);
}
function filtersLink() {
  const params=new URLSearchParams();
  for(const k of ['q','family','kind'])if(el(k).value)params.set(k,el(k).value);
  return location.pathname+(params.size?'?'+params:'');
}
for(const k of ['q','family','kind'])el(k).oninput=()=>{
  filter();history.replaceState(null,'',filtersLink());
};
function reset(){for(const k of ['q','family','kind'])el(k).value='';filter();}
el('reset').onclick=()=>{reset();history.replaceState(null,'',filtersLink());};
function link(){
  const params=new URLSearchParams({id:active.id,seed:seed.value,frame});
  if(solo)params.set('mode','part');
  if(pale)params.set('bg','light');
  if(!lit)params.set('light','0');
  if(el('zoom').value!=='0')params.set('zoom',el('zoom').value);
  return location.pathname+'?'+params;
}
function save(){if(active && viewer.open)history.replaceState(history.state,'',link());aim();}
// The way to a draft keeps the seed, the frame and the ground of what is on show.
function aim(){
  if(!active)return;
  for(const a of el('drafts').querySelectorAll('a'))a.href=a.dataset.to+'&seed='+seed.value+'&frame='+frame+(pale?'&bg=light':'')+(lit?'':'&light=0');
}
function resize(){
  if(!buffer||!viewer.open)return;
  const p=document.querySelector('.pane');
  const scale=Number(el('zoom').value)||Math.min((p.clientWidth-10)/buffer.w,(p.clientHeight-10)/buffer.h,8);
  for(const c of [el('left'),el('right')]) {
    c.style.width=Math.max(1,Math.floor(buffer.w*scale))+'px';
    c.style.height=Math.max(1,Math.floor(buffer.h*scale))+'px';
  }
}
function center(){
  for(const pane of document.querySelectorAll('.pane')){
    pane.scrollLeft=(pane.scrollWidth-pane.clientWidth)/2;
    pane.scrollTop=(pane.scrollHeight-pane.clientHeight)/2;
  }
}
const panes=document.querySelectorAll('.pane');
panes.forEach((p,i)=>p.onscroll=()=>{
  const other=panes[1-i];
  if(other.scrollLeft!==p.scrollLeft)other.scrollLeft=p.scrollLeft;
  if(other.scrollTop!==p.scrollTop)other.scrollTop=p.scrollTop;
});
function stop(){
  running=false;behind=0;cancelAnimationFrame(raf);el('play').textContent='▶ 재생';save();
}
function update(n){
  if(!draw)return;
  frame=(n+active.frames)%active.frames;
  const bg=pale?bright:dark;
  try{
    const pair=ahead.take(frame)??draw(frame,bg,lit);
    const changed=!buffer || pair.w!==buffer.w || pair.h!==buffer.h;
    buffer=pair;
    paint(el('left'),pair,0,bg);paint(el('right'),pair,1,bg);
    if(changed){resize();center();}
    // Only its size is needed from here on, and thirty a second would pile up until the browser
    // clears them. Not while the page draws by itself: its next picture would take 30 ms longer.
    if(ahead.leads)for(const side of pair.sides)side.pixels.buffer.transfer?.(0);
    time.value=frame;el('frame').textContent='F'+frame+' / '+(active.frames-1);
    // While the picture stands still the first ones after it are drawn, so that it can go on
    // at once. Not while somebody drags through it.
    clearTimeout(calm);
    if(running)ahead.aim(frame,behind);
    else{save();calm=setTimeout(()=>{if(draw&&viewer.open&&!running)ahead.aim(frame,0,true);},80);}
  }catch(error){stop();el('notice').textContent='표시 실패 · '+error.message;console.error(error);}
}
function rebuild(){
  stop();
  seed.value=Math.max(0,Math.min(999999,Math.floor(seed.valueAsNumber||0)));
  el('notice').textContent='';
  el('part').disabled=!active.parts.length;
  el('all').setAttribute('aria-pressed',!solo);
  el('part').setAttribute('aria-pressed',solo);
  el('bg').setAttribute('aria-pressed',pale);
  el('light').setAttribute('aria-pressed',lit);
  el('light').textContent=lit?'빛 켬':'빛 끔';
  el('stage').style.setProperty('--back',pale?bright:dark);
  const added=series.get(active.id),confirmed=twentySixth[active.source]||twentyFifth[active.source]||twentyFourth[active.source]||twentyThird[active.source]||twentySecond[active.source]||twentyFirst[active.source]||twentieth[active.source]||nineteenth[active.source]||eighteenth[active.source]||seventeenth[active.source]||sixteenth[active.source]||fifteenth[active.source]||fourteenth[active.source]||thirteenth[active.source]||twelfth[active.source]||eleventh[active.source]||tenth[active.source]||ninth[active.source]||eighth[active.source]||seventh[active.source]||sixth[active.source]||fifth[active.source];
  const review={'shadow/grasping-hands':'hands','nature/spore-burst':'spore','nature/healing-bloom':'bloom'}[active.source];
  const preview={'water/geyser':'geyser','ice/icicle-fall':'icicle','shadow/dark-explosion':'dark'}[active.source];
  const remake={'nature/tornado':'tornado','impacts/ground-slam':'slam','arcane/magic-circle-cast':'magic'}[active.source];
  el('remake').hidden=!remake&&!preview&&!review&&!confirmed&&!added;
  el('remake').textContent=reviewed.get(active.id)?.revision?'원본 · 첫판 · 확정판 비교 ↗':added?'원본 · 확정판 확대 비교 ↗':confirmed==='rebirth'?'원본 인물 동작 포함 · 확정판 비교 ↗':confirmed?'원본 · 확정판 확대 비교 ↗':review==='bloom'?'치유의 꽃 확정판 확대 비교 ↗':review?'원본 · 첫판 · 확정판 비교 ↗':preview==='icicle'?'고드름 낙하 확정판 확대 비교 ↗':preview==='geyser'?'간헐천 원본 · 첫판 · 확정판 비교 ↗':preview?'어둠 폭발 네 판 비교 ↗':'원본 · 확정판 · 첫 재제작판 비교 ↗';
  if(confirmed)el('remake').href='../remake-'+(twentySixth[active.source]?26:twentyFifth[active.source]?25:twentyFourth[active.source]?24:twentyThird[active.source]?23:twentySecond[active.source]?22:twentyFirst[active.source]?21:twentieth[active.source]?20:nineteenth[active.source]?19:eighteenth[active.source]?18:seventeenth[active.source]?17:sixteenth[active.source]?16:fifteenth[active.source]?15:fourteenth[active.source]?14:thirteenth[active.source]?13:twelfth[active.source]?12:eleventh[active.source]?11:tenth[active.source]?10:ninth[active.source]?9:eighth[active.source]?8:seventh[active.source]?7:sixth[active.source]?6:5)+'/index.html?effect='+confirmed+
    (confirmed==='key'?'&pair=02&seed=7&frame=36':confirmed==='loot'?'&pair=02&seed=4&frame=21':confirmed==='spin'?'&pair=02&seed=3&frame=9':confirmed==='sigil'?'&pair=02&seed=7&frame=79':confirmed==='candle'?'&pair=02&seed=2&frame=50':confirmed==='implosion'?'&pair=02&seed=2&frame=13':confirmed==='campfire'?'&pair=02&seed=3&frame=44':active.source==='water/water-orb'?'&pair=02&seed=2&frame=16':confirmed==='eclipse'?'&pair=02&seed=3&frame=5':confirmed==='whirlpool'?'&pair=03&seed=5&frame=71':'');
  if(reviewed.has(active.id))el('remake').href=reviewLink(reviewed.get(active.id));
  else if(added)el('remake').href='../remake-'+(fights.has(added.id)?67:blows.has(added.id)?69:fresh(added.id)?64:added.folder)+'/index.html?effect='+added.key+'&seed='+added.seed+'&frame='+added.pose+(added.folder===39||added.id==='drifting-blossoms'||added.id==='flowing-curtains'?'&pair=02':fresh(added.id)?'&actor=1&pair='+(fights.has(added.id)?fightPair:blows.has(added.id)?blowPair:settledPair)(added.id):[41,46,47,48,49,50].includes(added.folder)?'&actor=1':'');
  if(review)el('remake').href='../remake-4/index.html?effect='+review+(review==='bloom'?'':'&pair=02');
  if(preview)el('remake').href='../remake-3/index.html?effect='+preview;
  if(remake)el('remake').href='../remake-2/index.html?effect='+remake;
  el('drafts').replaceChildren(...ways(active.id).map(({text,href})=>{
    const a=document.createElement('a');
    a.textContent=text+' ↗';a.target='_blank';a.rel='noopener';a.dataset.to=href;a.onpointerdown=a.onfocus=aim;
    return a;
  }));
  el('drafts').hidden=!ways(active.id).length;aim();
  const type=solo?'재료만 · '+active.parts.map(t=>t.label).join(' + '):
    !active.effect?'원본 시간으로 모든 재료 층을 합성했어.':
    !active.parts.length?'완성 효과에만 등록된 버전이야.':'완성 효과 · 재료만 따로 비교할 수도 있어.';
  el('scope').textContent=type+'　'+active.id;
  buffer=null;draw=null;
  for(const c of [el('left'),el('right')])c.width=1;
  el('play').disabled=true;
  time.value=frame;el('frame').textContent='F'+frame+' / '+(active.frames-1);
  clearTimeout(calm);
  ahead.open({id:active.id,seed:Number(seed.value),solo,background:pale?bright:dark,light:lit,frames:active.frames});
  try{
    draw=createPair(active,Number(seed.value),solo);
    el('play').disabled=false;update(frame);
  }catch(err){el('notice').textContent='원본을 열 수 없어. '+err.message;}
}
function openEntry(e,params=new URLSearchParams()){
  active=e;
  if(!viewer.open)viewer.showModal();
  el('kicker').textContent=e.family+'  /  '+e.kind;
  el('title').textContent=e.title;el('version').textContent=e.label;
  el('index').textContent=(list.indexOf(e)+1)+' / '+list.length;
  el('next').disabled=el('prev').disabled=list.length<2;
  el('hint').textContent=e.hint||'';
  seed.value=params.get('seed')??e.seed;
  time.max=e.frames-1;
  frame=Math.min(e.frames-1,Math.max(0,Math.floor(Number(params.get('frame')??e.poster)||0)));
  solo=params.get('mode')==='part'&&!!e.parts.length;
  rebuild();
}
function route(){
  const params=new URLSearchParams(location.search);
  const id=params.get('id');
  // Old links to cards that showed only the original open the version confirmed since.
  const e=entries.find(x=>x.id===id)||entries.find(x=>'original-'+x.source.replace('/','-')===id);
  if(!e){
    if(viewer.open)viewer.close();
    el('problem').hidden=!params.has('id');
    el('problem').textContent='목록에 없는 버전이야.';
    return;
  }
  if(!list.includes(e))reset();
  pale=params.get('bg')==='light';lit=params.get('light')!=='0';
  el('zoom').value=['1','2','4'].includes(params.get('zoom'))?params.get('zoom'):'0';
  openEntry(e,params);
}
function closeViewer(){
  if(history.state?.gallery)history.back();
  else {history.replaceState(null,'',filtersLink());viewer.close();}
}
viewer.oncancel=ev=>{ev.preventDefault();closeViewer();};
viewer.onclose=()=>{stop();clearTimeout(calm);ahead.open(null);draw=null;buffer=null;active=null;schedule();};
el('close').onclick=closeViewer;
el('prev').onclick=()=>openEntry(list[(list.indexOf(active)-1+list.length)%list.length]);
el('next').onclick=()=>openEntry(list[(list.indexOf(active)+1)%list.length]);
el('part').onclick=()=>{solo=true;rebuild();};
el('all').onclick=()=>{solo=false;rebuild();};
el('light').onclick=()=>{lit=!lit;rebuild();};
el('bg').onclick=()=>{pale=!pale;rebuild();};
el('zoom').onchange=()=>{resize();center();save();};
seed.onchange=rebuild;
el('random').onclick=()=>{seed.value=Math.floor(Math.random()*999999);rebuild();};
el('pose').onclick=()=>{seed.value=active.seed;frame=active.poster;rebuild();};
el('copy').onclick=async()=>{
  save();
  try {await navigator.clipboard.writeText(location.href);el('notice').textContent='현재 장면 링크를 복사했어.';}
  catch {el('notice').textContent='주소 표시줄에서 현재 장면 링크를 복사해 줘.';}
};
time.oninput=()=>{stop();update(Number(time.value));};
el('back').onclick=()=>{stop();update(frame-1);};
el('step').onclick=()=>{stop();update(frame+1);};
function tick(now) {
  if(!running)return;
  const dt=1000/(30*Number(el('speed').value));
  if(now-last>=dt){
    const n=Math.floor((now-last)/dt); last+=n*dt;
    behind+=n;
  }
  if(behind){
    // The clock is the real time. One picture with every refresh, the next in turn: the
    // worker has it already, or the page draws it. What is later than that is left out.
    const ready=ahead.next(frame,behind),step=ready<0?Math.max(1,behind-LATE):ready;
    if(step){behind-=step;update(frame+step);}
    else ahead.aim(frame,behind);
  }
  if(running)raf=requestAnimationFrame(tick);
}
el('play').onclick=()=>{
  if(!draw)return;
  if(running){stop();return;}
  el('play').textContent='Ⅱ 정지';running=true;behind=0;last=performance.now();raf=requestAnimationFrame(tick);
};
document.addEventListener('visibilitychange',()=>{if(document.hidden)stop();else schedule();});
window.onresize=()=>{resize();for(const c of cards.querySelectorAll('.ready:not([hidden])'))fit(c);};
window.onpopstate=route;
window.onkeydown=ev=>{
  if(!viewer.open||ev.altKey||ev.ctrlKey||ev.metaKey||/INPUT|SELECT/.test(ev.target.tagName))return;
  const k={ArrowLeft:'back',ArrowRight:'step',' ':'play'}[ev.key];
  if(k){ev.preventDefault();el(k).click();}
};
const start=new URLSearchParams(location.search);
for(const k of ['q','family','kind'])if(start.has(k))el(k).value=start.get(k);
filter();route();
