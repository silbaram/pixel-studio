import {original,screen} from '../../electric-study/playback.js';
import {descriptor,fps,materials,shapes,standalone} from './forms.js';
import {render} from './render.js';
import {changedFrame,studyShape} from './contrasts.js';

const cases={
  fire:{
    question:'불길과 불티가 어느 쪽으로 흐르나요?',before:'A · 꼬리 쪽으로',after:'B · 전체 반전',
    note:'오른쪽 끝이 몸체가 붙는 자리입니다. 재생하면 A의 불티는 왼쪽으로 멀어지고 B의 불티는 몸체 쪽으로 모입니다.',
    limit:'불길의 외곽과 내부, 불티가 함께 반대로 움직입니다. 0번과 18번은 같습니다. 차이가 보이면 C로 바꿔 보세요.',
    inner:{
      question:'불길 안쪽만 뒤집어도 차이가 보이나요?',after:'C · 내부 반전',
      note:'밝은 띠가 지나는 방향을 비교하세요. 2~6번을 한 장씩 넘기거나 ¼ 속도로 재생할 수 있습니다.',
      limit:'외곽과 불티는 양쪽 모두 왼쪽으로 흐릅니다. 0번과 18번은 두 그림이 같습니다.'
    },
    marks:[0,2,4,6,18,35],start:4,thumb:4,
    source:'fire/fireball',keys:['tail'],offset:0,title:'파이어볼 · 불길 꼬리',
    context:'이동체 뒤에 남는 불길입니다. 제품에서는 꼬리와 불티가 별도 레이어입니다.'
  },
  ice:{
    question:'결정이 깨지지 않아도 얼음으로 보이나요?',before:'파편 이탈',after:'붙은 채 축소',
    note:'같은 첫 장에서 시작해 6~14번에 결정이 뿌리에서 떨어지는지 보세요.',
    limit:'바닥 고리와 첫 섬광은 같습니다. 변경판은 첫 장을 지나면 시드를 바꿔도 같은 결정이 남습니다.',
    marks:[0,1,6,9,14,20],start:9,thumb:0,
    source:'ice/ice-shatter',keys:['shape','line','bits-draw'],offset:21,title:'얼음 파쇄 · 면과 파편',
    context:'옆에서 맞은 얼음 블록이 깨지는 장면입니다. 바닥 결정과 출발 모양이 달라 파편 움직임만 참고하세요.',
    alternate:{
      source:'ice/ice-spikes',keys:['blade','shape','line','bits-draw'],offset:42,title:'지면 얼음 가시 · 동시 파쇄',
      context:'가시가 서 있는 마지막 장부터 봅니다. 지면 결정이 깨지지만 여러 곳에서 동시에 파편이 생깁니다.'
    }
  },
  electric:{
    question:'다시 번쩍이지 않아도 전기로 보이나요?',before:'여러 번 점멸',after:'한 번만 번쩍임',
    note:'6→7번과 11→12번을 한 장씩 넘겨 보세요. 양쪽 모두 한 번의 접촉에서 나온 전기입니다.',
    limit:'가지와 선 굵기, 별 크기는 같습니다. 흑백에서는 변경판의 밝기 합이 계속 줄어듭니다. 빛을 켜면 광채가 일부 다시 밝아집니다.',
    marks:[0,2,6,7,11,12,19],start:12,thumb:2,
    source:'lightning/thunderclap',keys:['stroke','crackle','ring','sim-spark','pixels'],offset:4,title:'천둥 충격 · 방사형 방전',
    context:'시전자 주위에서 바깥으로 퍼집니다. 긴 가지가 먼저 꺼지고 짧은 전류와 불꽃만 남습니다.'
  },
  smoke:{
    question:'위로 뜨지 않아도 연기로 보이나요?',before:'지속 상승',after:'상승 제거',
    note:'고리가 사라지는 14번 이후에 연기 덩어리의 아랫끝과 중심을 함께 보세요.',
    limit:'처음 부풀고 퍼지며 말리는 움직임은 같습니다. 상승을 빼도 팽창하면서 윗끝이 움직입니다.',
    marks:[0,5,14,20,28,36],start:20,thumb:14,
    source:'explosions/smoke-bomb',keys:['pixels'],offset:29,title:'연막탄 · 퍼지는 구름',
    context:'바닥에서 퍼져 오래 머무는 구름입니다. 비교 구간이 끝날 때도 제품의 구름은 커지는 중입니다. 작은 수증기는 제외했습니다.',
    alternate:{
      source:'spawn/poof',keys:['solid'],offset:0,title:'소멸 연기 · 둥근 구름',
      context:'사라지는 대상 주위로 퍼졌다가 떠오르는 연기입니다. 후반에는 연기가 먼저 사라지고 빈 장면이 남습니다.'
    }
  }
};
const $=selector=>document.querySelector(selector);
const time=$('#time'),play=$('#play'),reference=$('#reference');
const size={w:176,h:144};
const left=screen($('#base'),{size}),right=screen($('#variant'),{size});
let material,shape,frames,variant,readSource,drawSource,animation=null;
const track=()=>$('#track').value==='1'?cases[material].alternate:cases[material];
const seed=()=>Number($('#seed').value);

for(const [key,item] of Object.entries(cases)){
  const b=document.createElement('button'),icon=document.createElement('canvas');
  const title=document.createElement('div'),subtitle=document.createElement('span');
  b.dataset.material=key;
  b.onclick=()=>{location.hash=key};
  title.textContent=materials[key].name+' '+shapes[studyShape(key)];
  subtitle.textContent=key==='fire'?'전체 · 내부 반전':item.after;
  title.append(subtitle);
  const part=standalone(studyShape(key),key,53,item.thumb);
  const tile=document.createElement('canvas');
  screen(tile,{size})(render(part));
  icon.width=60;icon.height=48;
  const ctx=icon.getContext('2d');
  ctx.imageSmoothingEnabled=false;
  if(key==='fire')ctx.drawImage(tile,0,34,98,78,0,0,60,48);
  else ctx.drawImage(tile,0,0,60,48);
  b.append(icon,title);
  $('#cases').append(b);
}

function draw(){
  const f=Number(time.value),mode=$('#display').value;
  const options={mono:mode==='mono',unlit:mode!=='color',neutral:mode==='mono'};
  const part=standalone(shape,material,seed(),f);
  left(render(part),options);
  right(changedFrame(part,material,variant),options);
  $('#position').textContent=f+' / '+(frames-1)+' 프레임 · '+(f/fps).toFixed(2)+'초';
  for(const b of $('#marks').children)b.setAttribute('aria-pressed',Number(b.value)===f);
  if(reference.open){
    const item=track(),n=item.offset+f;
    readSource??=original(item.source,seed(),item.keys);
    const picture=readSource(n);
    drawSource??=screen($('#source'),{size:picture});
    drawSource(picture,options);
    $('#range').textContent='제품 '+n+'번 · '+item.offset+'번부터 같은 속도로 재생 · '+item.keys.join(' + ');
  }
}

function pause(){
  if(animation!==null)cancelAnimationFrame(animation);
  animation=null;
  play.textContent='▶ 재생';
}
function seek(n){
  pause();
  time.value=(n+frames)%frames;
  draw();
}
function start(){
  const initial=Number(time.value)===frames-1?0:Number(time.value);
  const t0=performance.now(),rate=fps*Number($('#speed').value);
  const tick=t=>{
    const n=initial+Math.floor(Math.max(0,t-t0)*rate/1000);
    if(n>=frames&&!$('#loop').checked)return seek(frames-1);
    if(n%frames!==Number(time.value)){
      time.value=n%frames;
      draw();
    }
    animation=requestAnimationFrame(tick);
  };
  play.textContent='Ⅱ 정지';
  tick(t0);
}

function selectSource(){
  const item=track();
  $('#sourceName').textContent=item.source;
  $('#counterpart').textContent=item.title;
  $('#context').textContent=item.context;
  $('#link').href='../index.html?part='+encodeURIComponent(item.source+'#'+item.keys[0]);
  readSource=drawSource=null;
}

function choose(){
  const hash=location.hash.slice(1);
  const next=Object.hasOwn(cases,hash)?hash:'fire';
  const sameFire=material==='fire'&&next==='fire';
  material=next;
  variant=hash==='fire-inner'?'inner':'primary';
  const item=cases[material];
  $('#fireModes').hidden=material!=='fire';
  $('#full').setAttribute('aria-pressed',variant==='primary');
  $('#inner').setAttribute('aria-pressed',variant==='inner');
  const info=variant==='inner'?item.inner:item;
  for(const field of ['question','after','note','limit'])$('#'+field).textContent=info[field];
  // Switching B/C must not change the playhead, display, seed or product track.
  if(sameFire)return draw();
  shape=studyShape(material);
  $('#before').textContent=item.before;
  for(const b of $('#cases').children)b.setAttribute('aria-pressed',b.dataset.material===material);
  $('#choice').hidden=!item.alternate;
  $('#track').replaceChildren(new Option(item.title,'0'));
  if(item.alternate)$('#track').add(new Option(item.alternate.title,'1'));
  $('#counterpart').hidden=!!item.alternate;
  selectSource();
  frames=descriptor(shape,material).frames;
  time.max=frames-1;
  $('#marks').replaceChildren('주요 장면');
  for(const n of item.marks){
    const b=document.createElement('button');
    b.textContent=n+'번';
    b.value=n;
    b.onclick=()=>seek(n);
    $('#marks').append(b);
  }
  seek(item.start);
}
$('#full').onclick=()=>{location.hash='fire'};
$('#inner').onclick=()=>{location.hash='fire-inner'};
$('#prev').onclick=()=>seek(Number(time.value)-1);
$('#next').onclick=()=>seek(Number(time.value)+1);
time.oninput=()=>seek(Number(time.value));
play.onclick=()=>animation===null?start():pause();
$('#speed').onchange=()=>{if(animation!==null){pause();start()}};
$('#seed').onchange=()=>{readSource=null;draw()};
$('#display').onchange=draw;
$('#zoom').onchange=()=>$('#pair').classList.toggle('enlarged',$('#zoom').value==='2');
$('#track').onchange=()=>{selectSource();draw()};
reference.ontoggle=()=>{if(reference.open)draw()};
window.addEventListener('hashchange',choose);
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});
choose();
