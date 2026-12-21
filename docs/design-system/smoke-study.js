import {composite} from '../../upstream/src/core/fx.js';
import {parseSeed} from '../../src/core/seed.js';
import {dummy} from '../../tools/style-scenes/battle.js';
import {approvedColumn,defaultStep,selectionStep,smokeScenes,smokeStudy} from '../../tools/material-research/smoke-study.js';
import {bindStudyAngle,studyAngle} from './view-angle.js';

const scenes={
  ground:{
    title:'지면 연막',labels:['A-5 · 원래 농도','1차 · 농도 72%'],
    question:'연막의 부피를 유지하면서 표적을 얼마나 가려야 할까요?',
    note:'시차, 감속 팽창, 말림과 소멸은 같습니다. 전체 연기의 투명도만 조절한 실험입니다.',
    marks:[[0,'시작'],[5,'발생 시차'],[16,'팽창'],[25,'말림'],[32,'틈'],[39,'잔연기']],
    source:['A-5 지면 연기','study.html?axis=all#smoke']
  },
  air:{
    title:'공중 연기',labels:['기존 원형 붓 · 새 궤적','1차 · 공중에서 말리는 연기'],
    question:'밑면이 평평해지지 않고 위아래로 퍼진 뒤, 밝은 윗면과 어두운 안쪽이 보이나요?',
    note:'독립 공중 연기의 발생 위치와 이동은 양쪽 모두 새로 만든 동일한 조건입니다. 왼쪽은 원본 라이브러리의 반투명 원형 붓입니다.',
    marks:[[1,'발생'],[10,'발산'],[21,'부피'],[31,'상승'],[40,'갈라짐'],[51,'끝']],
    source:['말림의 출발점','study.html?axis=motion#smoke']
  },
  trail:{
    title:'이동 잔상',labels:['기존 5-4 · 경로에 붙은 연기','1차 · 분리 후 상승'],
    question:'꺾이고 멈출 때에도 먼저 나온 연기가 지나온 곳에 남아 식나요?',
    note:'같은 5-4 불 구체와 경로입니다. 명중 연출을 빼고 공급이 끊긴 뒤까지 봅니다. 직선은 36번, 굽이는 42번에 끝납니다.',
    marks:[[0,'발사'],[16,'경유'],[24,'경유'],[35,'비행'],[42,'중단'],[51,'분리'],[65,'끝']],
    source:['5-4 조합 도구 · 직접 선택','../../tools/material-research/combinations/index.html']
  },
  burst:{
    title:'폭발 후 연기',labels:['명중 2차 · 단발 60장','1차 · 잔열 뒤 농도 감쇠'],
    question:'불씨와 붉은 잔열을 가리지 않으면서 표적이 다시 보이는 시점이 자연스러운가요?',
    note:'명중을 0번으로 맞췄습니다. 17번까지 동일하고 18~32번에 연기의 농도만 기존의 52%까지 낮춥니다. 불꽃과 불씨는 같습니다.',
    marks:[[0,'명중'],[12,'초기 연기'],[17,'공통'],[22,'상승'],[24,'불씨'],[32,'표적'],[34,'겹침'],[36,'걷힘'],[38,'열림'],[44,'외곽'],[48,'잔연기'],[59,'끝']],
    source:['단발 명중 기준작','fire-guide.html?view=single']
  },
  camp:{
    title:'모닥불',labels:['불 기준작 · 2차 탑뷰 보완판','연기 1차 · 작은 말림과 틈'],
    question:'낮게 깔린 연기에서 둥근 자국이 줄고 숯의 잔열은 선명한가요?',
    note:'밑동과 투영, 불티는 고정했습니다. 90° 밝은 배경의 138번과 30°에서 남는 연기를 비교하세요.',
    marks:[[0,'시작'],[53,'유지'],[89,'반복 직전'],[90,'반복'],[120,'공급 중단'],[138,'숯'],[146,'연기'],[152,'여운'],[175,'끝']],
    source:['모닥불 기준작','fire-hearth.html?view=campGuideEnd']
  },
  torch:{
    title:'횃불',labels:['불 기준작 · 2차 원형 연기','연기 1차 · 작은 갈래'],
    question:'횃불이 멈춘 뒤 둥근 점들이 줄지어 보이나요? 불을 끄면 불티와 연기가 따로 읽히나요?',
    note:'각 입자의 발생·분리·속도·수명을 유지합니다. 57번 이동, 84번 정지, 130~146번의 연기를 밝은 배경에서 살펴보세요.',
    marks:[[0,'정지'],[30,'출발'],[57,'이동'],[72,'감속'],[84,'정지'],[120,'소화'],[130,'잔열'],[136,'분리'],[146,'연기'],[152,'여운'],[175,'끝']],
    source:['횃불 기준작','fire-hearth.html?view=guide']
  },
  jet:{
    title:'화염방사기',labels:['불 기준작 · 2차 옅은 갈래','1차 · 얇은 명암과 틈'],
    question:'기존의 옅은 갈래에 명암과 틈을 더했을 때 분사 방향과 불끝이 더 잘 보이나요?',
    note:'기존 조준 경로와 불길은 같습니다. 연기가 늦게 분리되므로 264번의 중단 이후에도 잠시 새 연기가 보입니다.',
    marks:[[30,'분출'],[96,'유지'],[191,'반복 직전'],[192,'전환 시작'],[239,'하향'],[264,'중단'],[278,'잔열'],[299,'연기'],[336,'끝']],
    source:['화염방사기 기준작','fire-jet.html?view=guide&segment=full']
  }
};
const steps={
  full:['기존과 1차'],
  guide:['기준작 보기'],
  second:['1차와 2차'],
  original:['기존과 2차'],
  third:['2차와 3차','2차 · 빠른 상승','3차 · 완만한 상승','22~36번에 연기가 한꺼번에 들리지 않고, 갈라진 틈으로 표적이 제때 드러나나요?'],
  baseline:['기존과 3차','불 기준작 · 단발 60장','3차 · 완만한 상승','불 기준작과 같은 0~17번 이후, 24번의 무게와 32~36번의 표적 재노출을 비교하세요.'],
  reactive:['충돌 신호 실험','2차 · 도착 시점 고정','실험 · 충돌 후 반응','도착 시점을 미리 모를 때에도 표적 무늬와 뒤쪽의 연기가 분리돼 보이나요?'],
  signal:['신호만 비교','공급 중단만','실험 · 중단과 충돌 신호','두 연기는 충돌한 장까지 같습니다. 이후 감속과 냉각이 빠른 쪽에서 꼬리가 끊겨 보이나요?'],
  fade:['소멸 곡선만','1차 · 기존 소멸','옅어짐과 틈을 늦춤','같은 모양과 속도입니다. 최고 농도를 높이지 않고 여운이 더 남는지 확인하세요.'],
  wind:['이동 모양만','소멸 보완 · 기존 모양','2차 · 속도에 따른 휨','양쪽 모두 소멸 곡선을 보완했습니다. 57~84번의 기울기와 간격을 봅니다.'],
  life:['수명만','1차 · 기존 수명','마지막 입자 수명 단축','궤적과 밝은 면은 같습니다. 중단 직전에 나온 입자가 더 일찍 갈라져 사라집니다.'],
  advance:['전진량만','1차 · 기존 전진량','마지막 입자 전진 완화','수명은 같습니다. 중단 직전의 입자가 분리 후 앞으로 밀리는 거리만 줄입니다.'],
  rim:['밝은 면만','1차 · 기존 색','밝은 면 강조','궤적과 알파는 같습니다. 밝은 네 색이 어두운 배경에서 더 잘 읽히나요?'],
  outline:['윤곽만','단순한 타원','큰 굴곡과 말린 가장자리','같은 단색, 이동, 수명에서 외곽의 굴곡과 가는 갈래를 비교합니다.'],
  shade:['명암만','같은 윤곽 · 단색','같은 윤곽 · 명암','외곽과 투명도는 같습니다. 작은 연기에는 네 단계, 큰 연기에는 여덟 단계의 명암을 씁니다.'],
  density:['겹침 농도만','그대로 겹침','진한 부분만 완화','같은 그림을 겹친 뒤 진해지는 부분만 부드럽게 제한합니다. 표적의 위치를 사용하지 않습니다.'],
  motion:['관성만','분리 속도 없음','이동 속도 일부 유지','두 쪽 모두 지나온 자리에 연기를 남깁니다. 분리 순간의 속도를 물려받는지만 바꿉니다.']
};
const guides={
  ground:['지면 연막 · A-5 원래 농도','중앙의 시야를 가리면서 지면 위로 퍼지고, 안쪽이 갈라지며 식는 순서를 봅니다.'],
  air:['공중 연기 · 1차','바닥 없이 팽창한 뒤 윗면이 빛을 받고 안쪽이 말려 올라갑니다.'],
  burst:['폭발 후 연기 · 3차','단발·강공격용입니다. 24번의 붉은 잔열과 양옆으로 갈라진 연기 사이로 표적이 드러나는 32~36번을 보세요.'],
  camp:['모닥불 연기 · 2차','숯의 앞뒤와 불티를 가리지 않게 가늘게 남깁니다. 90°의 138~152번에서 여운을 확인하세요.'],
  torch:['횃불 연기 · 2차','분리할 때의 속도로 기울기와 폭을 정합니다. 57~84번에 간격이 달라지고 소화 후에 옅은 말림이 남습니다.'],
  trail:['이동 연기 잔상 · 2차','도착 시점이 정해진 장면의 기준입니다. 마지막 7장 동안 나온 연기의 전진량과 수명을 미리 줄입니다.'],
  jet:['화염방사기 연기 · 1차','연기만 확정했습니다. 불 기준작은 2차 당시 연기를 유지합니다. 264번 중단 후에도 먼저 나간 불에서 연기가 분리됩니다.']
};
const roles={
  ground:['시야 차단 · 41장','12덩이를 시차를 두고 지면에서 밀어 올려 중심 농도를 지킵니다.'],
  air:['공중 확산 · 52장','아홉 덩이가 사방으로 퍼지고 겹침 농도는 75% 아래로 제한합니다.'],
  trail:['이동 경로 · 입자당 약 15~22장','겹침은 60% 이내로 두고 도착 직전에는 전진량과 수명을 줄입니다.'],
  burst:['단발·강공격 · 명중부터 60장','덩어리를 서서히 들어 올려 틈을 냅니다. 34번의 갈색 막과 양옆 가림은 남습니다.'],
  camp:['고정 열원 · 입자당 40~53장','겹침은 30% 이내로 두고 위에서 볼수록 숯 위의 연기를 옅게 합니다.'],
  torch:['이동 열원 · 입자당 40~53장','겹침은 30% 이내로 두고 이동 속도에 따라 갈래를 기울입니다.'],
  jet:['연속 분사 · 입자당 28~43장','겹침은 28% 이내로 두고 분사 중단 뒤에도 옅은 결을 남깁니다.']
};
const revisions={
  camp:['2차 · 옅은 말림 유지','소화 후 138~152번에 옅은 갈래가 숯과 분리돼 보이나요?','1차의 시점과 농도 상한을 유지하고 옅어지는 시점과 틈이 열리는 속도만 바꿨습니다.'],
  torch:['2차 · 여운과 이동','57~84번에 연기가 기울며 흩어지고 136~152번에 불티 뒤로 얇게 남나요?','소멸 곡선만, 이동 모양만을 차례로 보세요. 분리할 때의 속도로 기울기와 폭을 정합니다.'],
  trail:['2차 · 밝은 면과 분리','먼저 나온 연기는 남고 마지막 덩어리는 표적에서 자연스럽게 사라지나요?','직선 38~44번과 굽이 42~54번을 봅니다. 수명과 전진량, 밝은 면은 각각 따로 비교할 수 있습니다.'],
  burst:['2차 · 위로 걷히는 연기','초기 무게를 유지하고 연기 사이로 표적이 드러나나요?','명중이 0번입니다. 17번까지 같고 이후 2차는 농도를 유지한 채 안쪽부터 솟고 옆으로 갈라집니다.']
};
const $=id=>document.getElementById(id);
const q=new URLSearchParams(location.search);
const view=Object.hasOwn(scenes,q.get('view'))?q.get('view'):'ground';
const scene=scenes[view],spec=smokeScenes[view];
let seed=parseSeed(q.get('seed'))??(view==='torch'||view==='camp'?17:53);
const options=['step','mode','backdrop','layer','speed','zoom','route','phase'];
const allowed=(id,v)=>Array.from($(id).options).some(o=>o.value===v);
// Older ?view= links without a step open the original two-panel study.
// In the guide, every role link goes straight to its selected rendering.
const comparisons=['guide','full','second','original','third','baseline'].filter(key=>spec.steps.includes(key));
const experiments=spec.steps.filter(key=>!comparisons.includes(key));
for(const [label,keys] of [['기준작과 이전 시안',comparisons],['요소별 실험',experiments]]){
  if(!keys.length)continue;
  const group=document.createElement('optgroup');
  group.label=label;
  for(const key of keys)group.append(new Option(steps[key][0],key));
  $('step').append(group);
}
$('step').value=q.has('view')?'full':defaultStep(view);
if(view==='trail')$('layer').add(new Option('명중 효과 합성','impact'));
$('step').hidden=spec.steps.length===1;
$('phase').hidden=$('angles').hidden=view!=='camp';
$('route').hidden=view!=='trail';
for(const id of options)if(!$(id).hidden&&allowed(id,q.get(id)))$(id).value=q.get(id);
$('repeat').checked=q.get('repeat')!=='0';
$('title').textContent=scene.title;
$('seed').value=seed;
const {slider,sync}=bindStudyAngle($('angles'),draw,save);
slider.setAttribute('aria-describedby','note');
slider.value=studyAngle(q.get('angle'),30);
$('angleLabel').textContent='모닥불 시점';
$('angles').querySelector('[role=group]').setAttribute('aria-label','공통 시점');
sync();
for(const [id,entry] of Object.entries(scenes)){
  const a=document.createElement('a');
  a.dataset.view=id;
  a.textContent=entry.title;
  if(id===view)a.setAttribute('aria-current','page');
  $('scenes').append(a);
  const item=document.createElement('li'),reference=document.createElement('a');
  reference.dataset.guide=id;
  reference.textContent=guides[id][0]+' ↗';
  item.append(reference,roles[id].join('. '));

  $('guides').append(item);
}
const pair=selectionStep(view);
for(const id of new Set([defaultStep(view),pair,...comparisons,...experiments.slice(0,2)])){
  const a=document.createElement('a');
  a.dataset.step=id;
  a.textContent=steps[id][0];
  a.addEventListener('click',event=>{
    if(event.ctrlKey||event.metaKey||event.shiftKey||event.altKey)return;
    event.preventDefault();
    $('step').value=id;
    seek(n,playing);
  });
  $('links').append(a);
}
let study,n,last,start,time,playing;
const link=path=>{
  const u=new URL(path,location.href);
  u.searchParams.set('seed',seed);
  return u;
};
function save(){
  const params=new URLSearchParams({view,seed});
  for(const id of options)if(id==='step'||$(id).selectedIndex>0)params.set(id,$(id).value);
  if(view==='camp')params.set('angle',slider.value);
  if(!$('repeat').checked)params.set('repeat','0');
  if(!playing)params.set('frame',n);
  history.replaceState(null,'','?'+params);
  const atlas=new URLSearchParams({id:'smoke.'+view,seed,mode:$('mode').value,
    speed:$('speed').value,backdrop:$('backdrop').value,zoom:Math.min(2,+$('zoom').value)});
  if($('layer').value==='smoke')atlas.set('layer','smoke');
  if(!playing&&$('layer').value!=='impact'&&$('route').value==='bend')atlas.set('frame',n);
  $('atlas').href='./catalog.html?'+atlas;
  for(const a of $('scenes').children){
    const target=new URLSearchParams(params);
    target.set('view',a.dataset.view);
    for(const id of ['angle','phase','route','frame'])target.delete(id);
    target.set('step',defaultStep(a.dataset.view));
    if(target.get('layer')==='impact'&&a.dataset.view!=='trail')target.delete('layer');
    a.href='?'+target;
  }
  for(const a of $('links').children){
    const target=new URLSearchParams(params);
    target.set('step',a.dataset.step);
    a.href='?'+target;
    if(a.dataset.step===$('step').value)a.setAttribute('aria-current','page');
    else a.removeAttribute('aria-current');
  }
  for(const a of document.querySelectorAll('[data-guide],[data-example]')){
    if(a.dataset.guide===view&&$('step').value==='guide')a.setAttribute('aria-current','page');
    else a.removeAttribute('aria-current');
    const id=a.dataset.guide??a.dataset.example;
    const target=new URLSearchParams({view:id,step:a.dataset.step??defaultStep(id),seed});
    for(const key of ['mode','backdrop','speed','zoom'])if(params.has(key))target.set(key,params.get(key));
    a.href='?'+target;
  }
  $('materials').href=link('materials.html#smoke');
  $('groundLink').href=link('study.html#smoke');
  const guide=link('fire-guide.html?view='+({burst:'single',camp:'camp',torch:'torch',jet:'jet'}[view]??'contact'));
  const source=link(scene.source[1]);
  if(view==='camp'){
    source.searchParams.set('view',$('phase').value==='hold'?'campGuide':'campGuideEnd');
    source.searchParams.set('angle',slider.value);
    guide.searchParams.set('phase',$('phase').value);
    guide.searchParams.set('angle',slider.value);
  }
  if(['camp','torch','jet','burst'].includes(view)){
    for(const page of [source,guide]){
      for(const id of ['mode','backdrop','speed'])page.searchParams.set(id,$(id).value);
      if(!playing)page.searchParams.set('frame',view==='burst'?36+n:n);
    }
  }
  $('fireLink').href=guide;
  $('source').href=source;
  $('source').textContent=scene.source[0]+' ↗';
}
function draw(){
  const step=$('step').value,layer=$('layer').value;
  const mono=$('mode').value==='mono',light=$('backdrop').value==='light';
  const background=light?(mono?0xe6e6e6:0xdce5ec):(mono?0x161616:0x221710);
  const frames=study.read(n,step,layer,slider.valueAsNumber);
  const scale=Number($('zoom').value);
  const single=step==='guide';
  document.querySelector('.pair').classList.toggle('stack',single||frames[0].w*scale>490);
  $('right').closest('figure').hidden=single;
  for(const [i,f] of frames.entries()){
    const canvas=$(i?'right':'left'),ctx=canvas.getContext('2d');
    if(canvas.width!==f.w||canvas.height!==f.h){canvas.width=f.w;canvas.height=f.h}
    canvas.style.width=f.w*scale+'px';
    const bg=light?(mono?'#e6e6e6':'#ece5dc'):(mono?'#161616':'#101722');
    canvas.parentElement.style.background=bg;
    let back=background;
    if(layer!=='smoke'&&spec.target){
      ctx.fillStyle=bg;
      ctx.fillRect(0,0,f.w,f.h);
      dummy(ctx,...spec.target);
      back=new Uint32Array(ctx.getImageData(0,0,f.w,f.h).data.buffer);
    }
    const img=ctx.createImageData(f.w,f.h),data=img.data;
    composite(f,data,back,Number($('mode').value==='color'));
    if(mono)for(let j=0;j<data.length;j+=4){
      data[j]=data[j+1]=data[j+2]=Math.round(.2126*data[j]+.7152*data[j+1]+.0722*data[j+2]);
    }
    ctx.putImageData(img,0,0);
  }
  const revised=step==='second'||step==='original';
  const labels=single?[guides[view][0]]:step==='full'?scene.labels:revised?
    [scene.labels[Number(step==='second')],revisions[view][0]]:steps[step].slice(1,3);
  const chosen=approvedColumn(view,step);
  const experiment=step==='reactive'||step==='signal';
  const version={native:'A-5',study:'1차',second:'2차',third:'3차'}[spec.approved];
  $('status').textContent=experiment?'충돌 반응 · 별도 실험':chosen>=0?version+' 기준작':experiments.includes(step)?'요소별 실험':'이전 시안 비교';
  $('status').classList.toggle('approved',!experiment&&chosen>=0);
  for(const [i,id] of ['leftLabel','rightLabel'].entries()){
    $(id).textContent=single&&i===0?roles[view][0]:(i===chosen?'✓ 연기 기준작 · ':'')+(labels[i]??'');
    $(id).classList.toggle('chosen',i===chosen);
  }
  $('question').textContent=single?guides[view][1]:revised?revisions[view][1]:steps[step][3]??scene.question;
  const note=step==='third'?'0~17번은 동일합니다. 3차는 옆으로 갈라지는 거리와 각 덩어리의 농도를 유지하고 위로 움직이는 속도만 바꿨습니다.':
    experiment?'오른쪽은 현재까지의 위치와 충돌 신호만 사용합니다. 직선 36→41번과 굽이 42→47번을 확인하세요.':
    single?roles[view][1]:step==='baseline'?'왼쪽은 불 기준작 당시의 연기입니다. 오른쪽은 단발과 강공격의 연기 기준작입니다.':
    revised?revisions[view][2]:step==='full'?scene.note:'한 요소만 바꾼 연구용 비교입니다.';
  $('note').textContent=$('phase').value==='hold'?'90장 반복입니다. 89번에서 다음 장으로 넘기면 첫 장입니다.':
    layer==='impact'?'같은 명중 2차의 단발 효과 60장을 얹었습니다. 잔상의 차이는 연기만 보기에서도 확인하세요.':note;
  $('frame').value=n;
  $('counter').textContent=n+' / '+last+'장';
  $('play').textContent=playing?'일시정지':n===last?'다시 재생':'재생';
  for(const b of $('marks').children)b.setAttribute('aria-pressed',String(!playing&&+b.dataset.frame===n));
}
function seek(frame,play=false){
  n=start=frame;
  playing=play;
  time=performance.now();
  draw();save();
}
function setup(frame,play){
  const hold=$('phase').value==='hold',route=$('route').value;
  study=smokeStudy(view,seed,{route,hold});
  last=study.lengthFor($('layer').value)-1;
  $('frame').max=last;
  let marks=scene.marks;
  if(view==='trail'){
    const impact=$('layer').value==='impact';
    const at=route==='normal'?36:42;
    marks=route==='normal'?[[0,'발사'],[18,'이동'],[35,'비행']]:scene.marks.slice(0,4);
    marks.push([at,impact?'명중':'중단'],[at+2,'직후'],[at+5,'표적'],[at+8,'분리'],[at+12,'여운']);
    if(impact)marks.push([at+32,'폭발 연기']);
    marks.push([last,'끝']);
  }
  $('marks').replaceChildren(...marks.filter(([t])=>t<=last).map(([t,label])=>{
    const b=document.createElement('button');
    b.textContent=t+' · '+label;b.dataset.frame=t;
    b.onclick=()=>seek(t);
    return b;
  }));
  seek(Math.min(frame,last),play);
}
function tick(now){
  if(playing){
    const next=start+Math.floor(Math.max(0,now-time)*.03*Number($('speed').value));
    if(!$('repeat').checked&&next>=last)seek(last);
    else if(next%(last+1)!==n){n=next%(last+1);draw()}
  }
  requestAnimationFrame(tick);
}
for(const id of [...options,'repeat'])$(id).onchange=()=>seek(n,playing);
$('phase').onchange=$('route').onchange=()=>setup(n%($('phase').value==='hold'?90:study.length),playing);
if(view==='trail')$('layer').onchange=()=>setup(n,playing);
$('prev').onclick=()=>seek(n?n-1:last);
$('next').onclick=()=>seek(n===last?0:n+1);
$('restart').onclick=()=>seek(0,true);
$('play').onclick=()=>seek(n===last&&!playing?0:n,!playing);
$('frame').oninput=()=>seek($('frame').valueAsNumber);
$('seed').oninput=()=>$('seed').setCustomValidity('');
$('seeds').onsubmit=e=>{
  e.preventDefault();
  const v=parseSeed($('seed').value);
  if(v===null){$('seed').setCustomValidity('0부터 4294967295까지의 정수를 입력하세요.');$('seed').reportValidity();return}
  seed=v;setup(n,playing);
};
setup(parseSeed(q.get('frame'))??0,!q.has('frame'));
requestAnimationFrame(tick);
