import {composite} from '../../upstream/src/core/fx.js';
import {studyBackgrounds} from './analysis-display.js';
import {inspectSmoke,inspectProbe,probes,compareRGB,width,height,frames,fps,studySeed} from './smoke-analysis.js';

const $=id=>document.getElementById(id);
const read=inspectSmoke(),probe=inspectProbe(),blank=new Uint32Array(width*height);
const backgrounds=studyBackgrounds(width,height,156);
const ranges={0:[0,frames-1],23:[23,67],41:[41,67],intro:[0,40],growth:[41,83],84:[84,149]};
const cue=$('probe');
for(const [label,keys] of [['다섯 가지 단서',['surface','shade','order','radius','rim']],['추가 음영 세부 비교',['far','lower','late']]]){
  const group=document.createElement('optgroup');
  group.label=label;
  for(const key of keys)group.append(new Option(probes[key][0],key));
  cue.append(group);
}
const fmt=n=>n.toLocaleString('ko-KR');
const px=n=>n?fmt(n)+' px':'비어 있음';
const modes={
  original:{keys:['all'],hint:'아래 두 구간 버튼을 누르면 1배 정속으로 재생합니다. 전체 장면을 보려면 재생 구간에서 전체를 선택하세요.'},
  probe:{keys:['all','variant','diff']},
  tone:{keys:['all','cloud','flat'],hint:'‘연기 덩어리’와 ‘명암 제거’를 비교하세요. 외곽과 픽셀별 투명도를 유지하고 내부 색만 한 가지로 맞췄습니다.'},
  depth:{keys:['cloud','back','front'],hint:'뒤쪽부터 그리고 앞쪽을 덧씁니다. 같은 위치에서 앞 덩어리가 뒤의 어두운 면을 얼마나 가리는지 보세요.'},
  light:{keys:['all','color','light'],hint:'29번 섬광과 41번을 번갈아 보세요. ‘빛만’에는 검은 배경에 가산광만 표시합니다.'},
  fade:{keys:['all','cloud','mist'],hint:'84번부터 120번까지 보세요. 큰 덩어리가 옅어지면서 작은 잔연기가 남습니다. 초반에는 먼지도 함께 보입니다.'}
};
const titles={all:'원본 전체',cloud:'연기 덩어리',flat:'명암 제거',back:'뒤쪽만',front:'앞쪽만',color:'색만',light:'빛만',mist:'잔연기와 먼지'};
const panels=Array.from(document.querySelectorAll('#views figure'),figure=>{
  const canvas=figure.querySelector('canvas'),title=figure.querySelector('b'),value=figure.querySelector('span');
  canvas.width=width;
  canvas.height=height;
  const ctx=canvas.getContext('2d'),image=ctx.createImageData(width,height);
  return {figure,pixels:image.data,show(key,name,label){
    ctx.putImageData(image,0,0);
    title.textContent=name;
    value.textContent=label;
    figure.classList.toggle('light',key==='light');
    canvas.setAttribute('aria-label',name+' · '+label);
  }};
});

const time=$('time'),range=$('range'),speed=$('speed');
let mode='tone',frame=67,animation=null,fromStart=true;
const marks=[[23,'도화선'],[29,'섬광'],[41,'빛 꺼짐'],[67,'팽창'],[84,'불투명도 합 최대'],[90,'옅어짐'],[105,'면적 최대'],[120,'잔연기'],[145,'소멸']];
function phase(n){
  if(n<29)return '연막탄이 떨어지고 도화선에서 불티가 튑니다.';
  if(n<41)return '섬광이 잦아들면서 연기가 바닥을 따라 퍼집니다.';
  if(n<84)return '가산광이 꺼진 뒤에도 연기가 넓어지고 위로 부풉니다.';
  if(n<106)return '덩어리가 차지하는 면적은 커지지만 불투명도의 합은 줄어듭니다.';
  if(n<120)return '덩어리의 가장자리가 풀리고 뒤쪽이 비쳐 보입니다.';
  if(n<145)return '큰 덩어리가 사라진 자리에서 잔연기가 흩어집니다.';
  return '마지막 잔연기까지 사라졌습니다.';
}
function draw(n){
  frame=n;
  time.value=n;
  const data=read(n),s=data.stats;
  const opacity=s.ink?(100*s.area/s.ink).toFixed(1)+'%':'—';
  const size=s.bounds?s.bounds.w+' × '+s.bounds.h+'px':'비어 있음';
  const labels={all:n+'번',cloud:size,flat:s.ink?'같은 투명도':'비어 있음',back:px(s.far),front:px(s.near),mist:px(s.vapour),color:'가산광 끔',light:fmt(s.lit)+' px'};
  let delta;
  if(mode==='probe'){
    data.variant=probe(n,cue.value);
    titles.variant=probes[cue.value][0];
    labels.variant=n+'번';
  }
  const bg=backgrounds[$('background').value];
  modes[mode].keys.forEach((key,i)=>{
    const panel=panels[i];
    if(key==='diff'){
      delta=compareRGB(panels[0].pixels,panels[1].pixels,panel.pixels);
      panel.show(key,'색이 바뀐 위치',fmt(delta.changed)+' px');
      return;
    }
    const source=key==='light'?{...data.all,color:blank}:key==='color'?data.all:data[key];
    composite(source,panel.pixels,key==='light'?0:bg,key==='color'?0:1);
    panel.show(key,titles[key],labels[key]);
  });
  $('position').textContent=n+' / '+(frames-1)+' · '+(n/fps).toFixed(2)+'초';
  $('phase').textContent=phase(n);
  $('values').textContent='덩어리 '+fmt(s.ink)+' px　·　평균 불투명도 '+opacity+'　·　겹침 '+fmt(s.overlap)+' px　·　가산광 '+fmt(s.lit)+' px';
  const tone=s.tones.map(x=>x===null?'—':x.toFixed(1));
  const notes={
    probe:delta&&(!s.ink?'지금은 큰 연기 덩어리가 없습니다. 팽창 67번이나 면적 최대 105번을 선택하세요.':
      '색이 바뀐 칸 '+fmt(delta.changed)+'개　·　RGB 최대 차이 8 이상 '+fmt(delta.large)+'개'+($('diff').checked?'　·　연두색은 8 이상, 파란색은 1~7입니다.':'')),
    tone:s.ink?'평균 밝기 (0~255)　위 '+tone[0]+'　가운데 '+tone[1]+'　아래 '+tone[2]+'　·　높이별 평균에는 각 덩어리의 명암과 가림이 섞입니다.':'연기 덩어리는 29~119번에 보입니다.',
    depth:'뒤 '+fmt(s.far)+' + 앞 '+fmt(s.near)+' − 겹침 '+fmt(s.overlap)+' = '+fmt(s.ink)+' px　·　뒤만 있는 칸은 '+fmt(s.exposed)+'개입니다. 겹친 곳에서도 뒤가 비칠 수 있습니다.',
    light:s.lit?'가산광의 RGB 중 한 값이라도 0보다 큰 칸을 셉니다.':'가산광이 0이라 원본과 색만 남긴 화면이 같습니다.',
    fade:'덩어리의 불투명도를 모두 더한 면적은 '+fmt(Math.round(s.area))+' px입니다. 잔연기와 먼지는 이 합에서 제외합니다.'
  };
  $('note').textContent=notes[mode]??'';
  for(const b of $('marks').children)b.setAttribute('aria-pressed',Number(b.value)===n);
}
function remember(){
  history.replaceState(null,'','#'+(mode==='probe'?cue.value:mode)+'-'+frame);
}
function pause(){
  if(animation!==null)cancelAnimationFrame(animation);
  animation=null;
  $('play').textContent='▶ 재생';
}
function seek(n){
  pause();
  fromStart=false;
  draw(n);
  remember();
}
function select(key){
  if(Object.hasOwn(probes,key))cue.value=key;
  mode=Object.hasOwn(probes,key)?'probe':key;
  $('hint').textContent=mode==='probe'?probes[cue.value][1]:modes[mode].hint;
  $('probeLabel').hidden=mode!=='probe';
  $('diffLabel').hidden=mode!=='probe';
  for(const id of ['reading','marks'])$(id).hidden=mode==='original';
  for(const id of ['watch','review'])$(id).hidden=mode!=='original';
  layout();
  for(const b of $('modes').children)b.setAttribute('aria-pressed',b.value===mode);
}
const narrow=matchMedia('(max-width: 899px)');
function layout(){
  const views=$('views');
  panels.forEach((panel,i)=>{
    const key=modes[mode].keys[i];
    panel.figure.hidden=!key||(key==='diff'&&!$('diff').checked);
  });
  views.scrollLeft=(views.scrollWidth-views.clientWidth)/2;
}
function resize(){
  const zoom=$('zoom').value==='2';
  $('views').classList.toggle('zoom',zoom);
  $('diff').checked=!zoom&&!narrow.matches;
  layout();
  draw(frame);
}
function play(){
  pause();
  const min=Number(time.min),max=Number(time.max);
  const start=fromStart||frame===max?min:frame;
  const t0=performance.now(),rate=fps*Number(speed.value);
  fromStart=false;
  $('play').textContent='Ⅱ 정지';
  function tick(now){
    let n=start+Math.floor(Math.max(0,now-t0)*rate/1000);
    if(n>max&&!$('repeat').checked)return seek(max);
    if(n>max)n=min+(n-min)%(max-min+1);
    if(n!==frame)draw(n);
    animation=requestAnimationFrame(tick);
  }
  tick(t0);
}
function setRange(key){
  range.value=String(key);
  [time.min,time.max]=ranges[key];
  for(const b of $('watch').children)b.setAttribute('aria-pressed',b.value===range.value);
}
for(const [n,title] of marks){
  const b=document.createElement('button');
  b.value=n;
  b.textContent=title+' '+n;
  b.onclick=()=>{
    if(n<Number(time.min)||n>Number(time.max))setRange(0);
    seek(n);
  };
  $('marks').append(b);
}
for(const b of $('modes').children)b.onclick=()=>{
  select(b.value);
  draw(frame);
  remember();
};
range.onchange=()=>{setRange(range.value);seek(Number(time.min))};
cue.onchange=()=>{select(cue.value);draw(frame);remember()};
$('background').onchange=()=>draw(frame);
$('diff').onchange=()=>{layout();draw(frame)};
$('zoom').onchange=resize;
narrow.onchange=resize;
for(const b of $('watch').children)b.onclick=()=>{
  $('zoom').value='1';
  resize();
  speed.value='1';
  setRange(b.value);
  seek(Number(time.min));
  play();
};
$('review').querySelector('form').onsubmit=e=>{
  e.preventDefault();
  const record={study:'A-2',source:'explosions/smoke-bomb',seed:studySeed,fps,
    backgroundAtSave:$('background').value,answers:Object.fromEntries(new FormData(e.currentTarget))};
  const a=document.createElement('a');
  a.download='smoke-review.json';
  a.href=URL.createObjectURL(new Blob([JSON.stringify(record,null,2)],{type:'application/json'}));
  a.click();
  setTimeout(()=>URL.revokeObjectURL(a.href),1000);
};
time.oninput=()=>seek(Number(time.value));
$('prev').onclick=()=>seek(frame===Number(time.min)?Number(time.max):frame-1);
$('next').onclick=()=>seek(frame===Number(time.max)?Number(time.min):frame+1);
$('play').onclick=()=>animation===null?play():seek(frame);
speed.onchange=()=>{if(animation!==null)play()};
document.addEventListener('visibilitychange',()=>{if(document.hidden&&animation!==null)seek(frame)});
function open(){
  pause();
  const match=/^#([a-z]+)-(\d{1,3})$/.exec(location.hash);
  const valid=match&&Number(match[2])<frames&&(Object.hasOwn(modes,match[1])||Object.hasOwn(probes,match[1]));
  select(valid?match[1]:'tone');
  setRange(mode==='original'&&['23','84'].includes(match[2])?match[2]:0);
  fromStart=!valid;
  draw(valid?Number(match[2]):67);
}
window.addEventListener('hashchange',open);
$('diff').checked=!narrow.matches;
open();
