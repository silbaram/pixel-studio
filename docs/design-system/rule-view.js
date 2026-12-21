import {composite} from '../../upstream/src/core/fx.js';
import {rules,materials,clipFrames,fps} from './rules.js';
import {createRuleReader,placement} from './rule-samples.js';
import {guides} from './rule-guide.js';
import {sampleTiming,whiteMask,measureFlash} from './rule-timing.js';

const $=id=>document.getElementById(id);
const read=createRuleReader(),bg=$('bg'),speed=$('speed'),time=$('time');
const backgrounds={dark:0x221710,gray:0x808080,bright:0xe3dcd8};
const zoom=$('zoom'),mask=$('mask');
const beatButtons=[...$('beats').querySelectorAll('button')];
const format=n=>n.toLocaleString('ko-KR');
let tracks;

function chartFor(figure,material){
  const chart=figure.querySelector('.chart'),slider=chart.querySelector('input');
  const cursor=chart.querySelector('.cursor'),ticks=chart.querySelector('.ticks');
  const x=i=>308*i/(clipFrames-1);
  slider.max=clipFrames-1;
  slider.setAttribute('aria-label',material.name+' 정점 전후 탐색');
  slider.oninput=()=>seek(Number(slider.value));
  let track;
  return {
    set(data){
      track=data;
      chart.hidden=!data;
      if(!data)return;
      const {points,peak,maxWhite}=data;
      const line=(selector,key,max)=>chart.querySelector(selector).setAttribute('points',
        points.map((p,i)=>x(i)+','+(67-64*p[key]/Math.max(1,max))).join(' '));
      line('.glowLine','rgb',peak.rgb);
      line('.whiteLine','white',maxWhite);
      ticks.firstElementChild.textContent=points[0].n+'번';
      ticks.lastElementChild.textContent=points.at(-1).n+'번';
      ticks.querySelector('strong').textContent='빛의 정점 '+peak.n+'번';
      ticks.querySelector('strong').style.left=100*(peak.n-points[0].n)/(clipFrames-1)+'%';
    },
    show(n){
      if(!track)return;
      const i=n-track.points[0].n,{rgb,white}=track.points[i];
      slider.value=i;
      slider.setAttribute('aria-valuetext',n+'번');
      cursor.setAttribute('x1',x(i));
      cursor.setAttribute('x2',x(i));
      chart.querySelector('.energy').textContent='빛 '+format(Math.round(rgb/1000))+' · '+(100*rgb/track.peak.rgb).toFixed(1)+'%';
      chart.querySelector('.pure').textContent='순백 '+format(white)+'칸';
    }
  };
}
const panels=materials.map((material,i)=>{
  const figure=$('panel').content.firstElementChild.cloneNode(true);
  figure.querySelector('strong').textContent=material.name;
  figure.querySelector('span').textContent=material.role;
  const canvas=figure.querySelector('canvas'),ctx=canvas.getContext('2d');
  const label=figure.querySelector('b'),link=figure.querySelector('a'),art=figure.querySelector('.art');
  const chart=chartFor(figure,material);
  $('proofs').append(figure);
  let image;
  return {
    describe(entry,guide){
      link.href=material.url+'#'+entry.link;
      link.setAttribute('aria-label',material.name+' 분석 보기');
      figure.querySelector('p').textContent=entry.note;
      figure.querySelector('.focus').textContent=guide.focus[i];
      chart.set(rule.id==='timing'?tracks[i]:null);
    },
    center(){
      const z=Number(zoom.value);
      canvas.style.width=canvas.style.height=canvas.width*z+'px';
      art.classList.toggle('zoomed',z>1);
      const impact=['white','timing'].includes(rule.id);
      const targetTips=rule.id==='shape'||rule.id==='edge';
      const smokeFocus=impact?[119,220]:targetTips?[108,159]:[118,182];
      const [x,y]=[[132,119],smokeFocus,targetTips?[147,183]:[140,195]][i];
      art.scrollLeft=Math.round(x*z-art.clientWidth/2);
      art.scrollTop=Math.round(y*z-art.clientHeight/2);
    },
    show({n,pass,frame,label:caption}){
      if(!image)image=ctx.createImageData(frame.w,frame.h);
      const {left,top}=placement(frame);
      const color=backgrounds[bg.value];
      art.style.backgroundColor=ctx.fillStyle='rgb('+(color&255)+','+((color>>>8)&255)+','+(color>>>16)+')';
      ctx.fillRect(0,0,canvas.width,canvas.height);
      composite(mask.checked?whiteMask(frame):frame,image.data,color);
      ctx.putImageData(image,left,top);
      chart.show(n);
      // The original paints a darkening veil inside its own 240px viewport.
      const veil=material.key==='strike'&&pass==='full'&&n>=15&&n<=23;
      const note=mask.checked?' · 순백 '+format(measureFlash(frame).white)+'칸':veil?' · 배경 암전 포함':'';
      label.textContent=caption+' · '+n+'번'+note;
      canvas.setAttribute('aria-label',material.name+' · '+label.textContent);
    }
  };
});
const tabs=rules.map(({id,name},i)=>{
  const tab=document.createElement('a'),index=document.createElement('span');
  index.textContent=String(i+1).padStart(2,'0');
  tab.href='#'+id;
  tab.append(index,name);
  $('chapters').append(tab);
  return tab;
});
const buttons=[...$('sides').children];
let rule,side=0,offset=null,request=null;

function paint(){
  const samples=read(rule,side,offset);
  for(const [i,panel] of panels.entries())panel.show(samples[i]);
  if(rule.id==='timing'){
    const delta=samples[0].n-tracks[0].peak.n;
    for(const b of beatButtons)b.setAttribute('aria-pressed',Number(b.value)===delta);
  }
  if(offset!==null){
    time.value=offset;
    document.querySelector('output').textContent=(offset+1)+' / '+clipFrames;
  }
}
function controls(){
  const playing=request!==null,clip=offset!==null;
  $('scaleInfo').textContent='시드 5 · '+zoom.value+'배 · 원본 30fps'+
    (zoom.value==='1'&&speed.value==='1'&&!mask.checked?'':' · 판정은 1배 정속 전체 화면에서');
  $('play').textContent=playing?'Ⅱ 정지':!clip?'▶ 구간 재생':offset===clipFrames-1?'▶ 다시 재생':'▶ 이어 재생';
  document.querySelector('.timeline').hidden=!clip;
  $('status').textContent=mask.checked?'현재 장면에서 빛을 더하기 전 순백 위치만 표시합니다.':
    rule.id==='timing'?'각 원본의 가산광 정점을 맞춘 45장입니다.':
    clip?'원본 45장씩 · 시작점은 재질마다 다릅니다. 카드 설명은 비교 장면을 기준으로 합니다.':'두 장면을 전환해 비교하세요. 구간 재생은 원본만 보여 줍니다.';
  $('prev').disabled=offset===0;
  $('next').disabled=offset===clipFrames-1;
  buttons.forEach((button,i)=>button.setAttribute('aria-pressed',!clip&&side===i));
}
function pause(){
  if(request!==null)cancelAnimationFrame(request);
  request=null;
  controls();
}
function still(i){
  offset=null;
  side=i;
  pause();
  paint();
}
function seek(n){
  offset=Math.max(0,Math.min(clipFrames-1,n));
  pause();
  paint();
}
function play(){
  pause();
  const start=offset===null||offset===clipFrames-1?0:offset;
  const t0=performance.now(),rate=fps*Number(speed.value);
  function tick(now){
    const n=start+Math.floor(Math.max(0,now-t0)*rate/1000);
    if(n>=clipFrames)return seek(clipFrames-1);
    if(n!==offset){offset=n;paint()}
    request=requestAnimationFrame(tick);
  }
  tick(t0);
  controls();
}
function open(){
  const params=new URLSearchParams(location.search),selected=params.get('bg');
  bg.value=Object.hasOwn(backgrounds,selected)?selected:'dark';
  zoom.value=['2','6'].includes(params.get('zoom'))?params.get('zoom'):'1';
  rule=rules.find(r=>r.id===location.hash.slice(1))??rules[0];
  tabs.forEach((a,i)=>{
    if(rules[i]===rule)a.setAttribute('aria-current','page');
    else a.removeAttribute('aria-current');
  });
  for(const id of ['title','level','scope','exception','test'])$(id).textContent=rule[id];
  $('level').classList.toggle('hypothesis',rule.level==='가설');
  const guide=guides[rule.id],timing=rule.id==='timing';
  const trial={shape:'strike-detail',shade:'smoke-shade',edge:'ice-edge',white:'strike-core',
    hold:'smoke-hold',tail:'smoke-tail',timing:'strike-peak'}[rule.id];
  $('trialLink').href='./trials.html#'+trial;
  $('boundary').hidden=rule.id!=='edge';
  $('boundary').open=rule.id==='edge';
  $('luma').hidden=rule.id!=='shade';
  $('beats').hidden=$('chartNote').hidden=!timing;
  $('sides').hidden=timing;
  $('return').textContent=timing?'정점으로':'비교로 돌아가기';
  if(timing&&!tracks)tracks=sampleTiming(rule,read);
  $('maskTool').hidden=rule.id!=='white'&&!timing;
  mask.checked=false;
  $('styleA').textContent=guide.a;
  $('styleB').textContent=guide.b;
  $('starts').replaceChildren(...guide.rows.map((cells,i)=>{
    const tr=document.createElement('tr');
    for(const text of [materials[i].name.replace(/^원본 /,''),...cells]){
      const cell=document.createElement(tr.children.length?'td':'th');
      cell.textContent=text;
      tr.append(cell);
    }
    return tr;
  }));
  buttons.forEach((b,i)=>b.textContent=rule.labels[i]);
  panels.forEach((panel,i)=>panel.describe(rule.examples[i],guide));
  panels.forEach(panel=>panel.center());
  still(0);
}
for(const b of beatButtons)b.onclick=()=>seek(tracks[0].peak.n-tracks[0].points[0].n+Number(b.value));
buttons.forEach((b,i)=>b.onclick=()=>still(i));
$('play').onclick=()=>request===null?play():pause();
$('return').onclick=()=>still(rule.id==='timing'?0:side);
$('prev').onclick=()=>seek(offset-1);
$('next').onclick=()=>seek(offset+1);
time.max=clipFrames-1;
time.oninput=()=>seek(Number(time.value));
speed.onchange=()=>{if(request!==null)play();else controls()};
mask.onchange=()=>{controls();paint()};
zoom.onchange=bg.onchange=event=>{
  const url=new URL(location.href);
  if(bg.value==='dark')url.searchParams.delete('bg');
  else url.searchParams.set('bg',bg.value);
  if(zoom.value==='1')url.searchParams.delete('zoom');
  else url.searchParams.set('zoom',zoom.value);
  history.replaceState(null,'',url);
  if(event.target===zoom)panels.forEach(panel=>panel.center());
  controls();
  paint();
};
window.addEventListener('hashchange',open);
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});
open();
