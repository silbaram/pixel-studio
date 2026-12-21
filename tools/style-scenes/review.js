import {frameToRGBA} from '../../src/core/runtime.js';
import {sequence,cases,optionsFor,effects,fps} from './sequence.js';
import {renderStudy} from './render.js';
import {originalStrike} from './original.js';
import {battle,impactTile} from './battle.js';

const $=s=>document.querySelector(s);
const all=s=>[...document.querySelectorAll(s)];
const ids=Object.keys(effects);
const styles=['detail','retro'];
const sheets=['targets','targets-retro'].map(name=>picture('../../docs/archive/design-system/'+name+'.png'));
const actor=picture('../../studio/particles/character-guide.png');
const stage=all('#battle canvas').map(c=>c.getContext('2d'));
const pairs=all('#pairs canvas').map(c=>c.getContext('2d'));
const play=$('#play'),slider=$('#time'),speed=$('#speed');
const scenario=$('#scenario'),seed=$('#seed');
const notes={
  fireball:'발사 직후 꼬리가 자라고, 명중하면 그 자리에서 불꽃이 퍼집니다. 비행 중 밝은 중심선이 구체까지 이어지는지 살펴보세요.',
  ice:'큰 결정과 작은 결정의 성장 속도가 다릅니다. 파쇄 뒤에 남은 결정이 사라지고 파편이 떨어지는 순서를 확인하세요.',
  lightning:'접촉 전에는 번개와 지면 사이가 비어 있습니다. 첫 방전 6프레임 뒤 같은 지점에 더 가는 줄기가 닿습니다.',
  shield:'보호막 안쪽의 캐릭터를 보세요. 피격 때 오른쪽 위만 밝아지고, 반대편에는 기존 반사가 이어집니다.',
  smoke:'처음 4프레임은 가로로 퍼지고 이후 위로 말려 올라갑니다. 뒤쪽 덩어리와 앞쪽 그늘의 경계를 비교하세요.'
};
let clip,index=0,zoom=1,playing=false,raf=0,start=0;
const reference=new Map();
function picture(src){
  const img=new Image();
  img.src=src;
  return img;
}
function load(){
  const id=ids.includes(location.hash.slice(1))?location.hash.slice(1):'fireball';
  for(const a of all('nav a')){
    if(a.hash==='#'+id)a.setAttribute('aria-current','page');
    else a.removeAttribute('aria-current');
  }
  scenario.replaceChildren(...optionsFor(id).map(s=>new Option(cases[s],s)));
  prepare(id);
}
function prepare(id){
  clip=sequence(id,scenario.value,Number(seed.value));
  reference.clear();
  slider.max=clip.states.length-1;
  const buttons=[...clip.marks];
  const {contact,stop}=clip;
  if(clip.scenario==='cancel')buttons.push({label:'취소',at:stop});
  else if(clip.scenario==='miss')buttons.splice(2,0,{label:'빗나감',at:effects[id].contact});
  else if(contact!==undefined&&!buttons.some(b=>b.at===contact))
    buttons.splice(2,0,{label:'접촉',at:contact});
  $('#marks').replaceChildren(...buttons.map(m=>{
    const button=document.createElement('button'),time=document.createElement('small');
    button.textContent=m.label;
    button.dataset.at=m.at;
    time.textContent=m.at+'f';
    button.append(time);
    button.onclick=()=>seek(m.at);
    return button;
  }));
  $('#note').textContent=clip.scenario==='cancel'?'취소 프레임부터 효과가 사라집니다.':
    clip.scenario==='miss'?'빗나가면 명중 연출이 생기지 않습니다.'+(id==='shield'?' 보호막은 유지 시간이 끝나면 해제됩니다.':''):notes[id];
  const fire=id==='fireball',bolt=id==='lightning';
  $('#trial').hidden=!(fire||bolt)||clip.contact===undefined;
  const labels=fire?['A · 큰 섬광 2프레임','A · 작은 섬광 1프레임']:
    ['A · 시드별 갈래','A · 고정 경로와 수작업 섬광','기존 원본 · 낙뢰 (축소)'];
  $('#trialNote').textContent=fire?'비행 중에는 첫 접촉 장면을 표시합니다. 접촉 뒤에는 표적을 가리는 범위와 잔광을 비교하세요.':
    '첫 접촉 시점을 맞췄습니다. 기존 낙뢰는 240 × 264px 원본을 절반 크기로 보여 주며 자체 재방전 간격을 유지합니다.';
  $('#samples').replaceChildren(...labels.map((label,i)=>{
    const card=document.createElement('figure'),title=document.createElement('figcaption');
    const box=document.createElement('div'),c=document.createElement('canvas');
    title.textContent=label;
    c.setAttribute('aria-label',label);
    c.width=i===2?240:176;
    c.height=i===2?264:144;
    if(i===2)c.style.width='120px';
    box.append(c);
    card.append(title,box);
    return card;
  }));
  index=0;
  draw();
  if(playing)start=performance.now();
}
function status(s){
  if(index>=clip.finish)return ({cancel:'취소',miss:'빗나감'})[clip.scenario]??'종료';
  if(s.impact){
    return (s.impact.eventType==='end'?'해제':s.body?'피격':'접촉')+' +'+s.age+'f';
  }
  if(clip.id==='fireball')return '비행 중';
  if(clip.scenario==='miss'&&index>=effects[clip.id].contact)return '빗나감';
  if(clip.id==='shield')return '보호 중';
  if(clip.id==='smoke')return '연기';
  return '접촉 전';
}
function pixels(ctx,frame,bg,unlit){
  const rgba=frameToRGBA(frame,unlit?'color':'composite',bg);
  ctx.putImageData(new ImageData(rgba,frame.w,frame.h),0,0);
}
function draw(){
  const {id,marks,states}=clip,s=states[index];
  const bright=$('#bright').checked,unlit=$('#unlit').checked;
  const bg=bright?'#dde2eb':'#101721';
  document.body.style.setProperty('--back',bg);
  document.body.classList.toggle('mono',$('#mono').checked);
  // The first stroke is pose 1 for lightning. Pose 2 is its later discharge.
  const pose=marks.findLast(m=>{
    if(m.pose===2&&id!=='lightning'&&s.impact?.eventType==='contact')return true;
    return m.at<=index;
  })??marks[0];
  const samples=all('#samples canvas');
  for(const [i,style] of styles.entries()){
    const frame=renderStudy(s,style);
    battle(stage[i],s,frame,actor,bright,unlit);
    const goal=pairs[i*2];
    goal.clearRect(0,0,176,144);
    goal.drawImage(sheets[i],176*pose.pose,144*ids.indexOf(id),176,144,0,0,176,144);
    pixels(pairs[i*2+1],frame,bg,unlit);
    if(!i&&!$('#trial').hidden){
      if(id==='fireball'){
        const shot=states[Math.max(index,clip.contact)];
        if(!reference.has(shot.n))reference.set(shot.n,[
          shot===s?frame:renderStudy(shot,style),renderStudy(shot,style,{compact:true})]);
        reference.get(shot.n).forEach((tile,j)=>impactTile(samples[j].getContext('2d'),tile,bright,unlit));
      }else{
        pixels(samples[0].getContext('2d'),frame,bg,unlit);
        pixels(samples[1].getContext('2d'),renderStudy(s,style,{hand:true}),bg,unlit);
        if(!reference.has(index))reference.set(index,originalStrike(s.seed,23+index-clip.contact));
        pixels(samples[2].getContext('2d'),reference.get(index),bg,unlit);
      }
    }
  }
  for(const el of all('#pairs span'))el.textContent=pose.label;
  for(const button of all('#marks button'))button.setAttribute('aria-pressed',+button.dataset.at===index);
  const info=clip.contact===undefined?'':(id==='shield'?'피격 ':'접촉 ')+clip.contact+'f · ';
  $('#event').textContent=info+status(s)+' · '+(index/fps).toFixed(2)+'초';
  slider.value=index;
  $('output').textContent=index+' / '+slider.max+'f';
}
function tick(now){
  const next=Math.floor(Math.max(0,now-start)*fps*Number(speed.value)/1000)%clip.states.length;
  if(index!==next){index=next;draw();}
  raf=requestAnimationFrame(tick);
}
function playback(on){
  cancelAnimationFrame(raf);
  playing=on;
  play.textContent=on?'일시정지':'재생';
  if(on){
    start=performance.now()-index*1000/(fps*Number(speed.value));
    raf=requestAnimationFrame(tick);
  }
}
function seek(n){
  playback(false);
  index=(n+clip.states.length)%clip.states.length;
  draw();
}
function fit(){
  const w=$('#pairs').clientWidth;
  const columns=zoom===1&&w>=742?4:w>=366?2:1;
  const limit=Math.max(1,Math.floor(((w-10*(columns-1))/columns-2)/176));
  const active=Math.min(limit,zoom);
  $('#pairs').style.setProperty('--columns',columns);
  $('#pairs').style.setProperty('--zoom',active);
  for(const btn of all('[data-zoom]')){
    btn.setAttribute('aria-pressed',+btn.dataset.zoom===active);
    btn.disabled=Number(btn.dataset.zoom)>Math.max(1,Math.floor(((w-(w>=366?10:0))/(w>=366?2:1)-2)/176));
  }
}
async function init(){
  await Promise.all([...sheets,actor].map(img=>img.decode()));
  $('nav').replaceChildren(...ids.map(id=>{
    const a=document.createElement('a');
    a.href='#'+id;
    a.textContent=effects[id].name;
    return a;
  }));
  for(const btn of all('[data-zoom]'))btn.onclick=()=>{zoom=+btn.dataset.zoom;fit();};
  for(const input of all('input[type=checkbox]'))input.onchange=draw;
  seed.onchange=scenario.onchange=()=>prepare(clip.id);
  play.onclick=()=>playback(!playing);
  speed.onchange=()=>playback(playing);
  slider.oninput=()=>seek(+slider.value);
  $('#prev').onclick=()=>seek(index-1);
  $('#next').onclick=()=>seek(index+1);
  window.addEventListener('hashchange',load);
  new ResizeObserver(fit).observe($('#pairs'));
  fit();
  load();
  $('#loading').hidden=true;
  playback(!matchMedia('(prefers-reduced-motion: reduce)').matches);
}
init().catch(error=>{
  $('#loading').textContent='그림을 불러올 수 없습니다. Studio 서버에서 다시 열어 주세요.';
  console.error(error);
});
