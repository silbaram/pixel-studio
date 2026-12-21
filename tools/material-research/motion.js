import {screen} from '../electric-study/playback.js';
import {fps} from '../electric-study/bolt.js';
import {studies,motionClip,referenceClip} from './studies.js';
import {conditions} from './round4.js';
import {nativeSize} from './trials.js';

const $=s=>document.querySelector(s);
const round=new URLSearchParams(location.search).get('study');
const third=round==='4c';
const revision=third?await import('./take3.js'):round==='4b'?await import('./refinements.js'):null;
const panels=[...document.querySelectorAll('figure')].map(node=>{
  const canvas=node.querySelector('canvas');
  return {paint:screen(canvas,{size:nativeSize}),caption:node.querySelector('figcaption'),canvas};
});
const seed=$('#seed'),display=$('#display select'),speed=$('#speed'),time=$('#time');
const signals=['mono','color','game'];
let mode,material,s,clips,at,animation,started;

if(revision){
  const edition=third?'3차':'2차';
  document.title='불 · 얼음 · 연기 '+edition+' 비교 | Pixel VFX Studio';
  $('main').classList.add('second');
  $('h1').textContent='불 · 얼음 · 연기 비교';
  $('header small').textContent='PIXEL VFX STUDIO　/　재질 연구 04　·　'+edition;
  $('#trial').href='./blind.html?study='+round;
  $('#edition').textContent=third?'2차 비교 자료':'1차 비교와 원본 자료';
  $('#edition').href=third?'./motion.html?study=4b':'./motion.html';
  $('#modes button[value="color"]').remove();
  for(const b of $('#modes').children)b.textContent=revision.revisions[b.value].title;
  const zoom=$('#zoom'),wide=matchMedia('(min-width: 1240px)');
  let enlarge=wide.matches&&matchMedia('(min-height: 970px)').matches;
  function resize(){
    const on=wide.matches&&enlarge;
    zoom.hidden=!wide.matches;
    zoom.textContent=on?'1배로 보기':'2배로 보기';
    zoom.setAttribute('aria-pressed',on);
    $('main').classList.toggle('double',on);
    $('#resolution').textContent=(on?'2배':'1배')+' · 30fps';
  }
  zoom.onclick=()=>{enlarge=!enlarge;resize()};
  wide.onchange=resize;
  resize();
}

function draw(){
  const bright=$('#bright').checked;
  const game=mode!=='color'&&display.value==='game';
  $('#panels').classList.toggle('bright',bright);
  $('#panels').classList.toggle('game',game);
  panels.forEach(({paint,caption},i)=>{
    const name=mode==='color'?signals[i]:display.value;
    // The light-only comparison uses one neutral background in all three
    // panels. For the motion pairs, reproduce the blind trials' background.
    paint(clips[i][at],{...conditions[name],neutral:!game,bright});
    caption.querySelector('span').textContent=((!revision&&i===2&&mode!=='color'?s.refStart:s.start)+at)+'f';
  });
  time.value=at;
  $('output').textContent=(s.start+at)+' / '+(s.start+s.frames-1)+'f';
  for(const b of $('#marks').children)b.setAttribute('aria-pressed',+b.value===at);
}
function tick(now){
  const n=Math.floor(Math.max(0,now-started)*fps*Number(speed.value)/1000)%s.frames;
  if(at!==n){at=n;draw()}
  animation=requestAnimationFrame(tick);
}
function play(on){
  cancelAnimationFrame(animation);
  animation=0;
  $('#play').textContent=on?'일시정지':'재생';
  if(on){
    started=performance.now()-at*1000/(fps*Number(speed.value));
    animation=requestAnimationFrame(tick);
  }
}
function seek(i){
  play(false);
  at=(i+s.frames)%s.frames;
  draw();
}
function load(){
  play(false);
  let captions;
  if(revision){
    const data=revision.panelsFor(material,+seed.value);
    clips=data.clips;
    captions=data.titles;
  }else{
    const base=motionClip(material,+seed.value,'base');
    clips=mode==='color'?[base,base,base]:[base,motionClip(material,+seed.value,'change'),referenceClip(material)];
    captions=mode==='color'?['흑백 · 빛 끄기','색 복원 · 빛 끄기','색과 빛 복원']:[s.base,s.change,s.referenceName];
  }
  panels.forEach(({caption,canvas},i)=>{
    caption.replaceChildren(captions[i],document.createElement('span'));
    canvas.setAttribute('aria-label',captions[i]);
  });
  if(revision){
    const {w,h}=clips[0][0];
    $('#panels').style.setProperty('--native-width',w+'px');
    for(const p of panels)p.paint=screen(p.canvas,{size:{w,h}});
  }
  draw();
}
function select(key){
  mode=Object.hasOwn(studies,key)?key:revision?'fire':'color';
  const color=mode==='color';
  material=color?'fire':mode;
  s=studies[material];
  for(const b of $('#modes').children)b.setAttribute('aria-pressed',b.value===mode);
  seed.replaceChildren(...[s.seed,s.other].map(v=>new Option(v,v)));
  $('#display').hidden=color;
  const edit=revision?.revisions[material];
  $('#hint').textContent=edit?edit.hint:color?'첫 두 칸에서 색만 바꿨습니다. 두 번째와 세 번째 칸에서 빛 번짐의 영향을 확인하세요.':s.question;
  $('#source').textContent=third?'판별에 쓰는 두 영상은 왼쪽의 기준과 가운데 3차입니다. 오른쪽은 참고용입니다. 세 칸의 시드와 시간은 같습니다.':edit?'세 칸 모두 같은 시드와 시간입니다. 불은 원본, 얼음과 연기는 기존 실험 A가 기준입니다.':color?'시드 53의 17~61f는 3단계에서 판별한 화염 기둥과 같은 장면입니다. 모든 칸은 같은 프레임을 씁니다.':
    '첫 두 칸은 같은 시드와 시간입니다. 세 번째 칸은 별도 관찰용 원본으로 시드 '+s.refSeed+'에 고정됩니다.';
  const marks=edit?.marks??s.marks;
  at=marks[2]-s.start;
  time.max=s.frames-1;
  $('#marks').replaceChildren();
  for(const n of marks){
    const button=document.createElement('button');
    button.textContent=n+'f';
    button.value=n-s.start;
    button.onclick=()=>seek(n-s.start);
    $('#marks').append(button);
  }
  load();
}
for(const b of $('#modes').children)b.onclick=()=>{location.hash=b.value};
window.onhashchange=()=>select(location.hash.slice(1));
$('#play').onclick=()=>play(!animation);
$('#prev').onclick=()=>seek(at-1);
$('#next').onclick=()=>seek(at+1);
time.oninput=()=>seek(+time.value);
speed.onchange=()=>play(!!animation);
seed.onchange=load;
display.onchange=$('#bright').onchange=draw;
document.addEventListener('visibilitychange',()=>{if(document.hidden)play(false)});
select(location.hash.slice(1));
