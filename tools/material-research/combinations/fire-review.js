import {screen} from '../../electric-study/playback.js';
import {width as w,height as h} from '../../style-scenes/brush.js';
import {descriptor,standalone,fps} from './forms.js';
import {firePair,versions} from './fire-study.js';
import {comparisons,structureFrame} from './fire-burst.js';

const probes={
  style:['불길이 겹치는 부분에 깊이가 느껴지나요?','오른쪽은 불길이 갈라지는 방향으로 빛줄기를 가늘게 그려 넣고, 겹치는 곳에 붉은 그늘을 넣었습니다. 두 그림의 외곽과 움직임은 같습니다. 이 비교는 원본 낙뢰를 기준으로 정하기 전의 실험입니다.'],
  body:['섬광이 꺼지기 전에 불덩어리가 커지나요?','왼쪽은 연기 안에서 열기가 퍼집니다. 오른쪽은 불꽃이 먼저 커지고 안쪽이 갈라지면서 연기가 드러납니다.'],
  edge:['불끝이 갈라지면 불로 더 잘 보이나요?','왼쪽은 둥근 부분까지만 그렸습니다. 겹치는 불꽃의 색과 움직임, 연기, 불티는 같습니다.'],
  timing:['연기가 늦게 보이면 타오르는 순간이 더 선명한가요?','불꽃은 똑같이 재생합니다. 오른쪽은 10번부터 연기가 드러나고 14번부터 두 화면이 같습니다.'],
  round:['왼쪽 가장자리를 둥글게 해도 불로 보이나요?','몸체의 크기 변화, 안쪽 무늬와 바깥 호는 그대로입니다. 가장자리의 작은 요철만 없앴습니다.'],
  tips:['왼쪽 끝이 타오르나요, 짧은 꼬리로 보이나요?','왼쪽 테두리와 그 안쪽 색 띠를 세 갈래로 늘렸습니다. 오른쪽 반원과 중심은 같습니다.'],
  bare:['회전하는 선이 없으면 무엇이 먼저 보이나요?','바깥 호 세 개와 호 끝의 점만 뺐습니다. 왼쪽으로 떨어지는 작은 불티는 그대로입니다.'],
  embers:['불티가 터져 나왔다가 자연스럽게 흩어지나요?','기존의 십자와 앞쪽으로 뻗던 선을 없앴습니다. 큰 불티는 지나온 길에 꼬리를 남기고 작은 불씨는 뒤늦게 떠오릅니다.'],
  dots:['점만 남겨도 불티처럼 보이나요?','입자에서 뻗는 선만 뺐습니다. 점과 십자, 고리, 섬광과 연기는 유지했습니다.'],
  rays:['선이 길면 불티로 보이나요, 날카로운 파편으로 보이나요?','선의 길이만 두 배로 했습니다. 입자의 출발점, 속도, 수명과 선의 밑변은 같습니다.'],
  thin:['연기를 옅게 하면 처음의 불티가 더 기억에 남나요?','5번부터 연기의 불투명도를 절반으로 낮췄습니다. 퍼지는 크기와 떠오르는 시간은 같습니다.'],
  heat:['하얀 섬광이 꺼진 뒤에도 타는 느낌이 남나요?','5~15번에 덩어리 안의 밝은 부분이 밖으로 퍼지며 식습니다. 테두리, 불투명도와 가산광은 그대로입니다.']
};
const layerHints={
  fire:'1~19번에 불꽃이 자라고 흩어집니다. 불꽃이 꺼진 뒤에는 화면이 비어 있습니다.',
  smoke:'연기 표면만 표시합니다. 왼쪽과 오른쪽의 시작 시점과 열기가 남는 위치를 비교하세요.',
  particles:'양쪽에 같은 불티를 넣었습니다. 불티가 모두 꺼진 뒤에는 화면이 비어 있습니다.',
  flash:'양쪽에 같은 섬광과 고리를 넣었습니다. 섬광은 7번, 고리는 13번까지입니다.'
};
const cases={
  structure:{initial:'style',preview:7,options:Object.fromEntries(Object.entries(comparisons).map(([key,item])=>[key,item.label])),
    ranges:[['섬광',0,4],['팽창',5,9],['갈라짐',10,19],['여운',20,33]],
    limit:'먼저 전체를 정속으로 보고, 분리 보기에서 불꽃과 연기를 따로 확인하세요.'},
  orb:{initial:'tips',preview:2,ranges:[['한 주기',0,17],['반복 확인',18,35]],
    limit:'0~17번과 18~35번이 같습니다. 두 번째 구간은 같은 움직임의 반복입니다.'},
  burst:{initial:'embers',preview:9,ranges:[['섬광',0,7],['전환',8,15],['후반',16,33]],
    limit:'중앙 섬광은 7번까지 보이고 연기는 5번에 시작합니다. 전체를 본 뒤 구간별로 비교하세요.'}
};
const $=id=>document.getElementById(id);
const time=$('time'),play=$('play');
const contexts=['base','variant'].map(id=>{
  const canvas=$(id);
  canvas.width=w;canvas.height=h;
  return canvas.getContext('2d');
});
const buffer=document.createElement('canvas');
const ctx=buffer.getContext('2d',{willReadFrequently:true});
const paint=screen(buffer,{size:{w,h}});
let shape,version,frames,images,counts,animation=null,preview;

function button(label,value,onClick){
  const b=document.createElement('button');
  b.textContent=label;
  b.value=value;
  b.onclick=onClick;
  return b;
}

function draw(n){
  time.value=n;
  for(const [i,c] of contexts.entries())c.putImageData(images[n][i],0,0);
  $('position').textContent=n+' / '+(frames-1)+' 프레임 · '+(n/fps).toFixed(2)+'초';
  $('count').textContent=counts[n]?counts[n].toLocaleString('ko-KR')+' px 차이':'같은 그림';
  for(const b of $('bars').children)b.classList.toggle('current',Number(b.value)===n);
}

// Cache the exact native pixels. Each column measures this pair at this
// setting, including the displayed background, before any CSS zoom.
function rebuild(){
  const mode=$('display').value;
  const study=shape==='structure'?comparisons[version]:null;
  const layer=$('layer').value;
  const sparks=version==='embers',isolated=sparks&&$('particles').checked;
  const hint=$('layerHint');
  hint.hidden=!study||layer==='all';
  hint.textContent=version==='body'&&layer==='fire'
    ?'기존 열기는 연기 안에 그려져 있어 왼쪽에는 분리할 불꽃이 없습니다. 오른쪽의 불꽃은 1~19번에 보입니다.'
    :version==='timing'&&layer==='fire'?'연기 시점만 달라서 양쪽 불꽃은 같습니다.'
    :version==='style'&&layer==='smoke'?'불꽃 안쪽만 다시 그려서 양쪽 연기는 같습니다.'
    :version==='edge'&&layer==='smoke'?'외곽만 달라서 양쪽 연기는 같습니다.'
    :layerHints[layer]??'';
  $('before').textContent=study?study.titles[0]:sparks?'기존 불티':'기준판 · 5-4 판별용 그림';
  $('caption').textContent=study?study.titles[1]:sparks?'새 불티':versions[shape][version];
  $('base').setAttribute('aria-label',$('before').textContent);
  $('variant').setAttribute('aria-label',$('caption').textContent);
  $('limit').textContent=sparks
    ?isolated?'섬광과 고리, 연기를 숨겼습니다. 불티가 모두 꺼지면 빈 화면이 됩니다.':'두 영상 모두 같은 섬광과 고리, 식어 가는 열기를 사용합니다. 불티만 보기를 켜면 궤적을 확인할 수 있습니다.'
    :cases[shape].limit;
  images=Array.from({length:frames},(_,n)=>{
    const part=standalone(study?'burst':shape,'fire',Number($('seed').value),n);
    const pair=study?study.pair.map(key=>structureFrame(part,key,layer)):firePair(part,version,isolated);
    return pair.map(frame=>{
      paint(frame,{mono:mode==='mono',unlit:mode!=='color',neutral:true});
      return ctx.getImageData(0,0,w,h);
    });
  });
  counts=images.map(([a,b])=>{
    const left=new Uint32Array(a.data.buffer),right=new Uint32Array(b.data.buffer);
    let count=0;
    for(let i=0;i<left.length;i++)if(left[i]!==right[i])count++;
    return count;
  });
  bars();
  draw(Number(time.value));
}

function bars(){
  const start=Number(time.min),shown=counts.slice(start,Number(time.max)+1);
  const max=Math.max(1,...shown);
  $('bars').replaceChildren(...shown.map((count,i)=>{
    const n=start+i;
    const b=button('',n,()=>seek(n));
    b.tabIndex=-1;
    b.title=n+'번 · '+count+' px 차이';
    b.setAttribute('aria-label',b.title);
    b.style.setProperty('--level',count/max*100+'%');
    return b;
  }));
}

function pause(){
  if(animation!==null)cancelAnimationFrame(animation);
  animation=null;
  play.textContent='▶ 재생';
}
function seek(n){
  pause();
  preview=false;
  time.value=n;
  draw(Number(time.value));
}
function start(){
  const first=Number(time.min),last=Number(time.max);
  let n=preview||Number(time.value)===last?first:Number(time.value);
  preview=false;
  const ms=1000/(fps*Number($('speed').value));
  let due=performance.now();
  function tick(t){
    if(t>=due){
      if(n>last){
        if(!$('loop').checked)return pause();
        n=first;
      }
      draw(n++);
      due=Math.max(t,due+ms);
    }
    animation=requestAnimationFrame(tick);
  }
  play.textContent='Ⅱ 정지';
  tick(due);
}
function range(index){
  const ranges=[['전체',0,frames-1],...cases[shape].ranges];
  const [,first,last]=ranges[index];
  // Update both limits before setting value, even when ranges are disjoint.
  time.min=first;time.max=last;
  for(const b of $('marks').children)b.setAttribute('aria-pressed',Number(b.value)===index);
  if(images){bars();seek(first)}
}
function choose(){
  const [name,key]=location.hash.slice(1).split('-');
  const next=Object.hasOwn(cases,name)?name:'orb';
  const spec=cases[next];
  const options=spec.options??versions[next];
  const selected=Object.hasOwn(options,key)&&key!=='base'?key:spec.initial;
  // A direct art review opens in colour. Keep the viewer's settings when
  // switching comparisons or stepping back through the other experiments.
  if(!shape&&selected==='style'){
    $('display').value='unlit';
    $('zoom').value='2';
    $('zoom').onchange();
  }
  if(shape!==next){
    pause();
    shape=next;
    frames=descriptor(shape==='structure'?'burst':shape,'fire').frames;
    $('layerChoice').hidden=shape!=='structure';
    $('layer').value='all';
    images=null;
    for(const b of $('shapes').children)b.setAttribute('aria-pressed',b.value===shape);
    $('versions').replaceChildren('비교할 시안',...Object.entries(options).filter(([id])=>id!=='base').map(([id,label])=>
      button(label,id,()=>{location.hash=shape+'-'+id})));
    $('marks').replaceChildren('재생 구간',button('전체',0,()=>range(0)),
      ...spec.ranges.map(([label,first,last],i)=>button(label+' '+first+'~'+last,i+1,()=>range(i+1))));
    range(0);
    time.value=selected==='embers'?4:spec.preview;
    preview=true;
  }
  version=selected;
  $('isolate').hidden=version!=='embers';
  if(version!=='embers')$('particles').checked=false;
  for(const b of $('versions').children)b.setAttribute('aria-pressed',b.value===version);
  [$('name').textContent,$('note').textContent]=probes[version];
  rebuild();
}

for(const b of $('shapes').children)b.onclick=()=>{if(b.value!==shape)location.hash=b.value};
$('prev').onclick=()=>seek(Number(time.value)===Number(time.min)?time.max:Number(time.value)-1);
$('next').onclick=()=>seek(Number(time.value)===Number(time.max)?time.min:Number(time.value)+1);
time.oninput=()=>seek(time.value);
play.onclick=()=>animation===null?start():pause();
$('speed').onchange=()=>{if(animation!==null){pause();start()}};
$('layer').onchange=$('particles').onchange=$('seed').onchange=$('display').onchange=rebuild;
$('zoom').onchange=()=>$('pair').classList.toggle('enlarged',$('zoom').value==='2');
window.addEventListener('hashchange',choose);
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});
choose();
